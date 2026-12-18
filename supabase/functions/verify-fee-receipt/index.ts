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

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const receiptNumber = typeof body.receiptNumber === "string" ? body.receiptNumber.trim() : "";
  const nonce = typeof body.nonce === "string" ? body.nonce.trim() : "";
  const hash = typeof body.hash === "string" ? body.hash.trim().toLowerCase() : "";

  if (
    !/^IBA-RCP-\d{4}-\d{6}$/.test(receiptNumber) ||
    !/^[0-9a-f-]{36}$/i.test(nonce) ||
    !/^[0-9a-f]{64}$/.test(hash)
  ) {
    return json({ valid: false });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: "Receipt verification is temporarily unavailable." }, 503);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: payment, error } = await admin
    .from("fee_payments")
    .select("receipt_number,student_id,amount,paid_at,payment_method,installment_label,verification_nonce,verification_hash,reversed_at")
    .eq("receipt_number", receiptNumber)
    .maybeSingle();

  if (error) return json({ error: "Receipt verification is temporarily unavailable." }, 503);
  if (
    !payment ||
    payment.verification_nonce !== nonce ||
    payment.verification_hash?.toLowerCase() !== hash
  ) {
    return json({ valid: false });
  }

  const { data: student, error: studentError } = await admin
    .from("students")
    .select("student_code")
    .eq("id", payment.student_id)
    .maybeSingle();

  if (studentError || !student) return json({ valid: false });

  return json({
    valid: true,
    status: payment.reversed_at ? "reversed" : "valid",
    receiptNumber: payment.receipt_number,
    studentCode: student.student_code,
    amount: Number(payment.amount),
    paidAt: payment.paid_at,
    paymentMethod: payment.payment_method,
    installmentLabel: payment.installment_label,
    reversedAt: payment.reversed_at,
  });
});
