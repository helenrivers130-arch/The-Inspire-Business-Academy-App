import { createClient } from "npm:@supabase/supabase-js@2.120.1";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  (() => {
    try {
      const parsed = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
      return parsed.default ?? parsed.service_role ?? null;
    } catch {
      return null;
    }
  })();

const REDIRECT_URL = "https://the-inspire-business-academy-app.pages.dev/admin/login?type=invite";
const admin = createClient(SUPABASE_URL, SERVICE_KEY ?? "", {
  auth: { autoRefreshToken: false, persistSession: false },
});

const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
});

const json = (data: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('Origin');
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(origin) });
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405, origin);
  if (!SERVICE_KEY) return json({ ok: false, error: 'Server-side Supabase secret is not configured.' }, 500, origin);

  const authorization = request.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return json({ ok: false, error: "Authentication required." }, 401, origin);
  const callerToken = authorization.slice(7);
  const { data: callerResult, error: callerError } = await admin.auth.getUser(callerToken);
  const caller = callerResult.user;
  if (callerError || !caller) return json({ ok: false, error: "Invalid session." }, 401, origin);

  const { data: roleRows, error: roleError } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", caller.id);
  if (roleError) return json({ ok: false, error: "Could not verify administrator role." }, 500, origin);
  if (!(roleRows ?? []).some((row) => row.role === "super_admin")) {
    return json({ ok: false, error: "Only the Super Admin can invite Batch Admins." }, 403, origin);
  }

  let payload: Record<string, unknown>;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid JSON payload." }, 400, origin);
  }

  const displayName = String(payload.displayName ?? "").trim();
  const email = String(payload.email ?? "").trim().toLowerCase();
  const batchNumber = Number(payload.batchNumber);
  if (
    displayName.length < 2 || displayName.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    ![1, 2, 3, 4].includes(batchNumber)
  ) {
    return json({ ok: false, error: "Please provide a valid staff name, email and batch." }, 422, origin);
  }
  if (caller.email?.toLowerCase() === email) {
    return json({ ok: false, error: "The Super Admin account cannot be assigned as a Batch Admin." }, 422, origin);
  }

  const { data: batch, error: batchError } = await admin
    .from("batches")
    .select("id,batch_number,is_active")
    .eq("batch_number", batchNumber)
    .single();
  if (batchError || !batch || !batch.is_active) return json({ ok: false, error: "Selected batch is not active." }, 422, origin);

  let userId: string;
  let invited = false;
  const { data: existingProfile, error: profileLookupError } = await admin
    .from("profiles")
    .select("id,email,is_active")
    .eq("email", email)
    .maybeSingle();
  if (profileLookupError) return json({ ok: false, error: "Could not check existing staff account." }, 500, origin);

  if (existingProfile) {
    if (!existingProfile.is_active) return json({ ok: false, error: "This profile is disabled." }, 409, origin);
    userId = existingProfile.id;
  } else {
    const { data: invite, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { display_name: displayName },
      redirectTo: REDIRECT_URL,
    });
    if (inviteError || !invite.user) {
      return json({ ok: false, error: inviteError?.message ?? "Could not send the staff invitation. Check Auth email and redirect settings." }, 409, origin);
    }
    userId = invite.user.id;
    invited = true;
    const { error: profileInsertError } = await admin.from("profiles").upsert({
      id: userId,
      display_name: displayName,
      email,
      preferred_language: "en",
      is_active: true,
    }, { onConflict: "id" });
    if (profileInsertError) {
      await admin.auth.admin.deleteUser(userId);
      return json({ ok: false, error: "Staff profile creation failed; the incomplete invite was rolled back. Check Auth configuration and retry." }, 500, origin);
    }
  }

  const { data: studentProfile, error: studentLookupError } = await admin
    .from("students").select("id").eq("user_id", userId).maybeSingle();
  if (studentLookupError) return json({ ok: false, error: "Could not verify whether this account is a student." }, 500, origin);
  if (studentProfile) return json({ ok: false, error: "A student account cannot be assigned as a Batch Admin." }, 409, origin);

  const { data: existingRoles, error: existingRoleError } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  if (existingRoleError) return json({ ok: false, error: "Could not verify staff role." }, 500, origin);
  if ((existingRoles ?? []).some((row) => row.role !== "batch_admin")) {
    if (invited) {
      await admin.from("profiles").delete().eq("id", userId);
      await admin.auth.admin.deleteUser(userId);
    }
    return json({ ok: false, error: "This account already has another academy role." }, 409, origin);
  }
  const alreadyHasBatchAdminRole = (existingRoles ?? []).some((row) => row.role === "batch_admin");

  const { data: activeAssignment, error: assignmentLookupError } = await admin
    .from("batch_admin_assignments")
    .select("id")
    .eq("admin_user_id", userId)
    .is("revoked_at", null)
    .maybeSingle();
  if (assignmentLookupError) return json({ ok: false, error: "Could not verify existing batch assignment." }, 500, origin);
  if (activeAssignment) return json({ ok: false, error: "This staff account already has an active batch assignment." }, 409, origin);

  const { error: roleInsertError } = await admin.from("user_roles").upsert({
    user_id: userId,
    role: "batch_admin",
    created_by: caller.id,
  }, { onConflict: "user_id,role" });
  if (roleInsertError) {
    if (invited) {
      await admin.from("profiles").delete().eq("id", userId);
      await admin.auth.admin.deleteUser(userId);
    }
    return json({ ok: false, error: "Could not assign the Batch Admin role." }, 500, origin);
  }

  const { data: assignment, error: assignmentInsertError } = await admin
    .from("batch_admin_assignments")
    .insert({ admin_user_id: userId, batch_id: batch.id, assigned_by: caller.id })
    .select("id")
    .single();
  if (assignmentInsertError || !assignment) {
    if (!alreadyHasBatchAdminRole) await admin.from("user_roles").delete().eq("user_id", userId).eq("role", "batch_admin");
    if (invited) {
      await admin.from("profiles").delete().eq("id", userId);
      await admin.auth.admin.deleteUser(userId);
    }
    return json({ ok: false, error: "Could not create the batch assignment. Any new incomplete invite was rolled back." }, 500, origin);
  }

  return json({
    ok: true,
    invited,
    assignmentId: assignment.id,
    displayName,
    email,
    batchNumber,
    message: invited ? "Invitation email sent and Batch Admin assignment created." : "Existing staff account assigned as Batch Admin.",
  }, 200, origin);
});
