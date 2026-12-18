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

const REDIRECT_URL = "https://the-inspire-business-academy-app.pages.dev/student/login?type=invite";
const admin = createClient(SUPABASE_URL, SERVICE_KEY ?? "", {
  auth: { autoRefreshToken: false, persistSession: false },
});

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

function randomStudentCode() {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return `IBA-${new Date().getFullYear()}-${value[0].toString(36).slice(0, 6).toUpperCase()}`;
}

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return json({ ok: false, error: "Method not allowed." }, 405);
  if (!SERVICE_KEY) return json({ ok: false, error: "Server-side Supabase secret is not configured." }, 500);

  const authorization = request.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return json({ ok: false, error: "Authentication required." }, 401);
  const callerToken = authorization.slice(7);

  const { data: callerResult, error: callerError } = await admin.auth.getUser(callerToken);
  const caller = callerResult.user;
  if (callerError || !caller) return json({ ok: false, error: "Invalid session." }, 401);

  const { data: roleRows, error: roleError } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", caller.id);
  if (roleError) return json({ ok: false, error: "Could not verify administrator role." }, 500);

  const roles = (roleRows ?? []).map((row) => row.role);
  const isSuperAdmin = roles.includes("super_admin");
  const isBatchAdmin = roles.includes("batch_admin");
  if (!isSuperAdmin && !isBatchAdmin) return json({ ok: false, error: "Admin permission required." }, 403);

  let payload: Record<string, unknown>;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid JSON payload." }, 400);
  }

  const fullName = String(payload.fullName ?? "").trim();
  const fatherName = String(payload.fatherName ?? "").trim();
  const email = String(payload.email ?? "").trim().toLowerCase();
  const cnic = String(payload.cnic ?? "").trim();
  const phone = String(payload.phone ?? "").trim();
  const guardianPhone = String(payload.guardianPhone ?? "").trim();
  const address = String(payload.address ?? "").trim();
  const gender = String(payload.gender ?? "");
  const qualification = String(payload.qualification ?? "").trim();
  const batchNumber = Number(payload.batchNumber);
  const admissionDate = String(payload.admissionDate ?? "");
  const dateOfBirth = String(payload.dateOfBirth ?? "");
  const durationMonths = Number(payload.durationMonths);
  const totalFee = Number(payload.totalFee);
  const admissionFee = Number(payload.admissionFee);
  const clientMonthlyInstallment = payload.monthlyInstallment;
  const feeIncludesAdmission = payload.feeIncludesAdmission === true;

  if (
    fullName.length < 2 || fatherName.length < 2 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    cnic.length < 5 || phone.length < 5 || guardianPhone.length < 5 ||
    address.length < 5 || qualification.length < 2 ||
    !["female", "male", "other"].includes(gender) ||
    ![1, 2, 3, 4].includes(batchNumber) ||
    !validDate(admissionDate) || !validDate(dateOfBirth) ||
    !Number.isInteger(durationMonths) || durationMonths < 1 || durationMonths > 60 ||
    !Number.isFinite(totalFee) || totalFee < 0 ||
    !Number.isFinite(admissionFee) || admissionFee < 0 ||
    (feeIncludesAdmission && admissionFee > totalFee)
  ) {
    return json({ ok: false, error: "Please check all student and fee fields." }, 422);
  }

  const { data: batch, error: batchError } = await admin
    .from("batches")
    .select("id,batch_number,group_type")
    .eq("batch_number", batchNumber)
    .single();
  if (batchError || !batch) return json({ ok: false, error: "Selected batch was not found." }, 422);
  if ((gender === "female" && batch.group_type !== "girls") || (gender === "male" && batch.group_type !== "boys")) {
    return json({ ok: false, error: "Selected batch does not match the student's gender." }, 422);
  }

  const tuitionTotal = feeIncludesAdmission ? totalFee - admissionFee : totalFee;
  const monthlyInstallment = Math.round((tuitionTotal / durationMonths) * 100) / 100;
  if (clientMonthlyInstallment !== undefined && Number.isFinite(Number(clientMonthlyInstallment)) &&
      Math.abs(Number(clientMonthlyInstallment) - monthlyInstallment) > 0.01) {
    // The server calculation is authoritative; client value is ignored.
  }

  if (isBatchAdmin && !isSuperAdmin) {
    const { data: assignment, error: assignmentError } = await admin
      .from("batch_admin_assignments")
      .select("batch_id")
      .eq("admin_user_id", caller.id)
      .is("revoked_at", null)
      .maybeSingle();
    if (assignmentError || !assignment || assignment.batch_id !== batch.id) {
      return json({ ok: false, error: "You can only enroll students in your assigned batch." }, 403);
    }
  }

  const { data: program, error: programError } = await admin
    .from("programs")
    .select("id")
    .eq("code", "ALL_IN_ONE")
    .single();
  if (programError || !program) return json({ ok: false, error: "All-in-One Program configuration is missing." }, 500);

  const { data: invite, error: inviteError } = await admin.auth.admin.generateLink({
    type: "invite",
    email,
    options: { redirectTo: REDIRECT_URL },
  });
  if (inviteError || !invite.user || !invite.properties?.action_link) {
    return json({
      ok: false,
      error: inviteError?.message ?? "Could not generate the single-use activation link. Check Supabase Auth redirect and email configuration.",
    }, 409);
  }

  const userId = invite.user.id;
  const studentCode = randomStudentCode();
  let studentId: string | null = null;
  let feeAccountId: string | null = null;

  const rollback = async () => {
    if (feeAccountId) await admin.from("student_fee_accounts").delete().eq("id", feeAccountId);
    if (studentId) {
      await admin.from("student_enrollments").delete().eq("student_id", studentId);
      await admin.from("students").delete().eq("id", studentId);
    }
    await admin.from("user_roles").delete().eq("user_id", userId);
    await admin.from("profiles").delete().eq("id", userId);
    await admin.auth.admin.deleteUser(userId);
  };

  const profileInsert = await admin.from("profiles").insert({
    id: userId,
    display_name: fullName,
    email,
    preferred_language: "en",
    is_active: true,
  });
  if (profileInsert.error) {
    await rollback();
    return json({ ok: false, error: "Could not create the student profile." }, 500);
  }

  const roleInsert = await admin.from("user_roles").insert({
    user_id: userId,
    role: "student",
    created_by: caller.id,
  });
  if (roleInsert.error) {
    await rollback();
    return json({ ok: false, error: "Could not assign the student role." }, 500);
  }

  const studentInsert = await admin.from("students").insert({
    user_id: userId,
    student_code: studentCode,
    full_name: fullName,
    father_name: fatherName,
    date_of_birth: dateOfBirth,
    cnic,
    phone,
    guardian_phone: guardianPhone,
    address,
    gender,
    qualification,
    batch_id: batch.id,
    admission_date: admissionDate,
    status: "active",
  }).select("id").single();
  if (studentInsert.error || !studentInsert.data) {
    await rollback();
    return json({ ok: false, error: "Could not create the student record." }, 500);
  }
  studentId = studentInsert.data.id;

  const feeInsert = await admin.from("student_fee_accounts").insert({
    student_id: studentId,
    total_fee: totalFee,
    admission_fee: admissionFee,
    fee_includes_admission: feeIncludesAdmission,
    duration_months: durationMonths,
    installment_amount: monthlyInstallment,
  }).select("id").single();
  if (feeInsert.error || !feeInsert.data) {
    await rollback();
    return json({ ok: false, error: "Could not create the student fee account." }, 500);
  }
  feeAccountId = feeInsert.data.id;

  const enrollmentInsert = await admin.from("student_enrollments").insert({
    student_id: studentId,
    program_id: program.id,
    status: "active",
    start_date: admissionDate,
    duration_months: durationMonths,
    total_fee: totalFee,
    admission_fee: admissionFee,
    fee_includes_admission: feeIncludesAdmission,
    created_by: caller.id,
  });
  if (enrollmentInsert.error) {
    await rollback();
    return json({ ok: false, error: "Could not create the All-in-One enrollment." }, 500);
  }

  const installmentRows = Array.from({ length: durationMonths }, (_, index) => {
    const base = new Date(`${admissionDate}T12:00:00.000Z`);
    const monthIndex = base.getUTCMonth() + index + 1;
    const targetYear = base.getUTCFullYear() + Math.floor(monthIndex / 12);
    const targetMonth = monthIndex % 12;
    const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
    const due = new Date(Date.UTC(targetYear, targetMonth, Math.min(base.getUTCDate(), lastDay)));
    return {
      fee_account_id: feeAccountId,
      installment_number: index + 1,
      due_date: due.toISOString().slice(0, 10),
      amount_due: index === durationMonths - 1
        ? Math.round((tuitionTotal - monthlyInstallment * (durationMonths - 1)) * 100) / 100
        : monthlyInstallment,
      status: "scheduled",
    };
  }).filter((row) => row.amount_due > 0);

  if (installmentRows.length) {
    const installmentInsert = await admin.from("fee_installments").insert(installmentRows);
    if (installmentInsert.error) {
      await rollback();
      return json({ ok: false, error: "Could not schedule fee installments." }, 500);
    }
  }

  return json({
    ok: true,
    student: {
      id: studentId,
      studentCode,
      fullName,
      fatherName,
      dateOfBirth,
      cnic,
      phone,
      guardianPhone,
      address,
      gender,
      qualification,
      email,
      batchNumber,
      batchId: batch.id,
      admissionDate,
      courseTrack: String(payload.courseTrack ?? "All-in-One Program"),
      status: "active",
      photoUrl: "",
      durationMonths,
      totalFee,
      admissionFee,
      feeIncludesAdmission,
      monthlyInstallment,
      activationStatus: "pending",
      activationLink: invite.properties.action_link,
      publicShowcaseConsent: false,
      parentDigestEnabled: false,
      isDemo: false,
      origin: "admin_manual",
    },
  }, 201);
});
