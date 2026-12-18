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

const admin = createClient(SUPABASE_URL, SERVICE_KEY ?? "", {
  auth: { autoRefreshToken: false, persistSession: false },
});

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

function makeReferenceCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return `IBA-INQ-${Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("")}`;
}

function digits(value: unknown): string {
  return String(value ?? "").replace(/[^0-9]/g, "");
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return json({ ok: false, error: { message: "Method not allowed." } }, 405);
  if (!SERVICE_KEY) return json({ ok: false, error: { message: "Server-side database secret is not configured." } }, 500);

  const rawBody = await request.text();
  if (rawBody.length > 8192) return json({ ok: false, error: { message: "Submission is too large." } }, 413);

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ ok: false, error: { message: "Invalid inquiry form." } }, 400);
  }

  const referenceCode = makeReferenceCode();
  if (String(payload.website ?? "").trim()) {
    return json({
      ok: true,
      inquiry: { id: null, reference_code: referenceCode, created_at: new Date().toISOString() },
    }, 201);
  }

  const phone = digits(payload.phone);
  const fatherPhone = digits(payload.fatherPhone);
  const email = String(payload.email ?? "").trim().toLowerCase();
  if (phone.length < 10 || fatherPhone.length < 10) {
    return json({ ok: false, error: { message: "Please enter valid phone numbers." } }, 422);
  }

  // This is a server-computed contact fingerprint, never accepted from the public request.
  const identity = `${phone}:${fatherPhone}:${email}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identity));
  const identityHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");

  const rpcPayload = {
    p_ip_hash: identityHash,
    p_reference_code: referenceCode,
    p_full_name: payload.fullName,
    p_father_name: payload.fatherName,
    p_phone: payload.phone,
    p_father_phone: payload.fatherPhone,
    p_email: email || null,
    p_gender: payload.gender,
    p_preferred_batch_number: payload.preferredBatch,
    p_course_track: payload.courseTrack,
    p_qualification: payload.qualification || null,
    p_message: payload.message || null,
  };

  const { data, error } = await admin.rpc("submit_admission_inquiry", rpcPayload);
  if (error) {
    const status = error.code === "P0001" ? 429 : error.code === "22023" ? 422 : 500;
    return json({
      ok: false,
      error: {
        message: status === 429
          ? "Too many submissions. Please try again later."
          : status === 422
            ? error.message
            : "Inquiry could not be saved. Please try again.",
      },
    }, status);
  }

  const inquiry = Array.isArray(data) ? data[0] : data;
  if (!inquiry?.reference_code) return json({ ok: false, error: { message: "Inquiry response was incomplete." } }, 500);
  return json({ ok: true, inquiry }, 201);
});
