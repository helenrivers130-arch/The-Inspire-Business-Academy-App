import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const sha256Hex = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
};

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ found: false, valid: false }, 400);
  }

  const certificateNumber = typeof body.certificateNumber === "string" ? body.certificateNumber.trim() : "";
  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (!certificateNumber || certificateNumber.length > 80 || !token || token.length < 32 || token.length > 256) {
    return json({ found: false, valid: false });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: "Certificate verification is temporarily unavailable." }, 503);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const tokenHash = await sha256Hex(token);

  const { data: certificate, error } = await admin
    .from("certificates")
    .select("certificate_number,student_id,credential_title,issued_at,status,revoked_at,verification_token_hash")
    .eq("certificate_number", certificateNumber)
    .maybeSingle();

  if (error) return json({ error: "Certificate verification is temporarily unavailable." }, 503);
  if (!certificate || certificate.verification_token_hash?.toLowerCase() !== tokenHash) {
    return json({ found: false, valid: false });
  }

  const { data: student, error: studentError } = await admin
    .from("students")
    .select("full_name")
    .eq("id", certificate.student_id)
    .maybeSingle();

  if (studentError || !student) return json({ found: false, valid: false });

  const revoked = certificate.status !== "valid" || Boolean(certificate.revoked_at);
  return json({
    found: true,
    valid: !revoked,
    status: revoked ? "revoked" : "valid",
    studentName: student.full_name,
    credentialTitle: certificate.credential_title,
    issuedAt: certificate.issued_at,
  });
});
