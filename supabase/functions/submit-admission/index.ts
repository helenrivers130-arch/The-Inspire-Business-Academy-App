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

const PUBLIC_SIGNING_KEY = {
  kty: "OKP",
  crv: "Ed25519",
  x: "jls_9OkHiwc2JHhrp3tyCChfz-laPLp4TlpoUyC_9ao",
  use: "sig",
  alg: "EdDSA",
  ext: true,
  key_ops: ["verify"],
};

const admin = createClient(SUPABASE_URL, SERVICE_KEY ?? "", {
  auth: { autoRefreshToken: false, persistSession: false },
});

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

function decodeBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function makeReferenceCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return `IBA-INQ-${Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("")}`;
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return json({ ok: false, error: { message: "Method not allowed." } }, 405);
  if (!SERVICE_KEY) return json({ ok: false, error: { message: "Server-side database secret is not configured." } }, 500);

  const timestamp = request.headers.get("X-IBA-Timestamp") ?? "";
  const signature = request.headers.get("X-IBA-Signature") ?? "";
  const timestampNumber = Number(timestamp);
  if (!/^\d{13}$/.test(timestamp) || !Number.isFinite(timestampNumber) || Math.abs(Date.now() - timestampNumber) > 5 * 60 * 1000) {
    return json({ ok: false, error: { message: "Request signature expired." } }, 401);
  }
  if (!signature || signature.length > 256) {
    return json({ ok: false, error: { message: "Request signature missing." } }, 401);
  }

  const rawBody = await request.text();
  if (rawBody.length > 8192) return json({ ok: false, error: { message: "Submission is too large." } }, 413);

  let validSignature = false;
  try {
    const publicKey = await crypto.subtle.importKey(
      "jwk",
      PUBLIC_SIGNING_KEY,
      { name: "Ed25519" },
      false,
      ["verify"],
    );
    validSignature = await crypto.subtle.verify(
      "Ed25519",
      publicKey,
      decodeBase64Url(signature),
      new TextEncoder().encode(`${timestamp}.${rawBody}`),
    );
  } catch {
    validSignature = false;
  }
  if (!validSignature) return json({ ok: false, error: { message: "Request authentication failed." } }, 401);

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ ok: false, error: { message: "Invalid request body." } }, 400);
  }

  const referenceCode = String(payload.p_reference_code ?? "");
  if (payload.website && String(payload.website).trim()) {
    return json({
      ok: true,
      inquiry: { id: null, reference_code: referenceCode || makeReferenceCode(), created_at: new Date().toISOString() },
    }, 201);
  }

  const rpcPayload = {
    p_ip_hash: payload.p_ip_hash,
    p_reference_code: referenceCode,
    p_full_name: payload.p_full_name,
    p_father_name: payload.p_father_name,
    p_phone: payload.p_phone,
    p_father_phone: payload.p_father_phone,
    p_email: payload.p_email || null,
    p_gender: payload.p_gender,
    p_preferred_batch_number: payload.p_preferred_batch_number,
    p_course_track: payload.p_course_track,
    p_qualification: payload.p_qualification || null,
    p_message: payload.p_message || null,
  };

  const { data, error } = await admin.rpc("submit_admission_inquiry", rpcPayload);
  if (error) {
    const status = error.code === "P0001" ? 429 : error.code === "22023" ? 422 : 500;
    return json({ ok: false, error: { message: status === 429 ? "Too many submissions. Please try again later." : status === 422 ? error.message : "Inquiry could not be saved. Please try again." } }, status);
  }

  const inquiry = Array.isArray(data) ? data[0] : data;
  if (!inquiry?.reference_code) return json({ ok: false, error: { message: "Inquiry response was incomplete." } }, 500);
  return json({ ok: true, inquiry }, 201);
});
