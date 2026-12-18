import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AdminShell } from '../../components/AdminShell';
import { useAcademy } from '../../context/AcademyContext';
import {
  ALL_IN_ONE_MODULES,
  BATCHES,
  calculateMonthlyInstallment,
  formatPKR,
  getAcademyToday,
  type BatchNumber,
} from '../../lib/domain';
import type { AdmissionInquiry, StudentRecord } from '../../types/academy';

export const AdminAddStudentPage: React.FC = () => {
  const { session, addStudent } = useAcademy();
  const location = useLocation();
  const prefillInquiry = (location.state as { inquiry?: AdmissionInquiry } | null)?.inquiry;
  const isBatchAdmin = session?.role === 'batch_admin';
  const defaultBatch = (
    isBatchAdmin
      ? session?.assignedBatchNumber ?? 1
      : prefillInquiry?.preferredBatch ?? 1
  ) as BatchNumber;

  const [fullName, setFullName] = useState(prefillInquiry?.fullName ?? '');
  const [fatherName, setFatherName] = useState(prefillInquiry?.fatherName ?? '');
  const [dateOfBirth, setDateOfBirth] = useState('2004-06-15');
  const [cnic, setCnic] = useState('');
  const [phone, setPhone] = useState(prefillInquiry?.phone ?? '+92 300 ');
  const [guardianPhone, setGuardianPhone] = useState(prefillInquiry?.fatherPhone ?? '+92 300 ');
  const [address, setAddress] = useState('Sadiqabad, District Rahim Yar Khan');
  const [gender, setGender] = useState<'female' | 'male' | 'other'>(
    defaultBatch === 1 || defaultBatch === 3 ? 'female' : 'male'
  );
  const [qualification, setQualification] = useState(
    prefillInquiry?.qualification || 'Intermediate (FA/ICS)'
  );
  const [email, setEmail] = useState(prefillInquiry?.email ?? '');
  const [batchNumber, setBatchNumber] = useState<BatchNumber>(defaultBatch);
  const [courseTrack, setCourseTrack] = useState(
    prefillInquiry?.courseTrack ?? '6-Month All-in-One Business & Digital Skills'
  );
  const [admissionDate, setAdmissionDate] = useState(getAcademyToday());
  const [durationMonths, setDurationMonths] = useState(6);
  const [totalFee, setTotalFee] = useState(30000);
  const [admissionFee, setAdmissionFee] = useState(5000);
  const [feeIncludesAdmission, setFeeIncludesAdmission] = useState(true);

  const [createdStudent, setCreatedStudent] = useState<StudentRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const calc = calculateMonthlyInstallment({
    totalFee,
    admissionFee,
    durationMonths,
    feeIncludesAdmission,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const record = await addStudent({
        fullName: fullName.trim(),
        fatherName: fatherName.trim(),
        dateOfBirth,
        cnic: cnic.trim(),
        phone: phone.trim(),
        guardianPhone: guardianPhone.trim(),
        address: address.trim(),
        gender,
        qualification: qualification.trim(),
        email: email.trim(),
        batchNumber: isBatchAdmin ? defaultBatch : batchNumber,
        courseTrack,
        admissionDate,
        durationMonths,
        totalFee,
        admissionFee,
        feeIncludesAdmission,
      });
      setCreatedStudent(record);
      setCopied(false);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Student enrollment could not be completed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyActivationLink = async () => {
    if (!createdStudent?.activationLink) return;
    const fullUrl = createdStudent.activationLink.startsWith('http')
      ? createdStudent.activationLink
      : `${window.location.origin}${createdStudent.activationLink}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AdminShell title="Add New Student (All-in-One Program)">
      <div className="max-w-5xl mx-auto flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-md text-midnight-navy">
              Enroll New Student — All-in-One Program
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Students cannot self-register. Admin enrollment creates a single-use account activation link with zero visible passwords.
            </p>
          </div>
          <Link
            to="/admin/students"
            className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant font-label text-label-sm text-midnight-navy inline-flex items-center"
          >
            ← Back to Directory
          </Link>
        </div>

        {createdStudent && (
          <section className="bg-midnight-navy text-pure-white rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-inspire-teal font-label text-label-md">
              <span className="material-symbols-outlined text-[20px]">check_circle</span>
              <span>Student Enrolled: {createdStudent.fullName} ({createdStudent.studentCode})</span>
            </div>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              Share this single-use activation link with the student so they can set their own password. Administrators never generate or see plaintext student passwords.
            </p>
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg bg-dark-surface-container border border-dark-outline-variant">
              <code className="font-mono text-body-sm text-warm-amber break-all flex-1">
                {createdStudent.activationLink}
              </code>
              <button
                type="button"
                onClick={copyActivationLink}
                className="min-h-[38px] px-4 rounded bg-warm-amber text-midnight-navy font-label text-label-sm"
              >
                {copied ? 'Copied Link' : 'Copy Activation Link'}
              </button>
            </div>
            <div className="flex gap-3">
              <Link
                to={`/admin/students/${createdStudent.id}`}
                className="min-h-[40px] px-4 rounded-lg bg-inspire-teal text-midnight-navy font-label text-label-sm inline-flex items-center"
              >
                Open Student Profile
              </Link>
              <button
                type="button"
                onClick={() => setCreatedStudent(null)}
                className="min-h-[40px] px-4 rounded-lg border border-dark-outline-variant font-label text-label-sm"
              >
                Dismiss Notice
              </button>
            </div>
          </section>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Form Columns */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <section className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4">
              <h2 className="font-headline text-title-lg text-midnight-navy">Personal & Guardian Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-name" className="font-label text-label-md text-midnight-navy">Full Name</label>
                  <input id="stu-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-father" className="font-label text-label-md text-midnight-navy">Father's Name</label>
                  <input id="stu-father" required value={fatherName} onChange={(e) => setFatherName(e.target.value)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-dob" className="font-label text-label-md text-midnight-navy">Date of Birth</label>
                  <input id="stu-dob" type="date" required value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-cnic" className="font-label text-label-md text-midnight-navy">CNIC / B-Form Number</label>
                  <input id="stu-cnic" required value={cnic} onChange={(e) => setCnic(e.target.value)} placeholder="31304-XXXXXXX-X" className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-phone" className="font-label text-label-md text-midnight-navy">Student Phone / WhatsApp</label>
                  <input id="stu-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-gphone" className="font-label text-label-md text-midnight-navy">Parent / Guardian Phone</label>
                  <input id="stu-gphone" required value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-email" className="font-label text-label-md text-midnight-navy">Portal Email Address</label>
                  <input id="stu-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@example.com" className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-gender" className="font-label text-label-md text-midnight-navy">Gender</label>
                  <select id="stu-gender" value={gender} onChange={(e) => setGender(e.target.value as typeof gender)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 bg-light-surface text-midnight-navy">
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-qual" className="font-label text-label-md text-midnight-navy">Qualification</label>
                  <input id="stu-qual" required value={qualification} onChange={(e) => setQualification(e.target.value)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-batch" className="font-label text-label-md text-midnight-navy">Assigned Batch</label>
                  <select
                    id="stu-batch"
                    disabled={isBatchAdmin}
                    value={isBatchAdmin ? defaultBatch : batchNumber}
                    onChange={(e) => setBatchNumber(Number(e.target.value) as BatchNumber)}
                    className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 bg-light-surface text-midnight-navy"
                  >
                    {BATCHES.map((b) => (
                      <option key={b.id} value={b.batchNumber}>
                        {b.label} ({b.displayWindow})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label htmlFor="stu-track" className="font-label text-label-md text-midnight-navy">Course Track</label>
                  <select
                    id="stu-track"
                    value={courseTrack}
                    onChange={(e) => setCourseTrack(e.target.value)}
                    className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 bg-light-surface text-midnight-navy"
                  >
                    <option value="6-Month All-in-One Business & Digital Skills">6-Month All-in-One Business &amp; Digital Skills</option>
                    <option value="Graphic Design">Graphic Design</option>
                    <option value="Video Editing">Video Editing</option>
                    <option value="Web Development">Web Development</option>
                    <option value="Bilingual Typing & Office Automation">Bilingual Typing &amp; Office Automation</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label htmlFor="stu-addr" className="font-label text-label-md text-midnight-navy">Home Address</label>
                  <input id="stu-addr" required value={address} onChange={(e) => setAddress(e.target.value)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy" />
                </div>
              </div>
            </section>

            <section className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4">
              <h2 className="font-headline text-title-lg text-midnight-navy">Fee & Installment Structure (PKR)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-adm-date" className="font-label text-label-md text-midnight-navy">Admission Date</label>
                  <input id="stu-adm-date" type="date" required value={admissionDate} onChange={(e) => setAdmissionDate(e.target.value)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-dur" className="font-label text-label-md text-midnight-navy">Program Duration (Months)</label>
                  <input id="stu-dur" type="number" min={1} max={12} required value={durationMonths} onChange={(e) => setDurationMonths(Number(e.target.value) || 1)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy tabular-nums" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-total-fee" className="font-label text-label-md text-midnight-navy">Total Program Fee (PKR)</label>
                  <input id="stu-total-fee" type="number" min={0} step={500} required value={totalFee} onChange={(e) => setTotalFee(Number(e.target.value) || 0)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy tabular-nums" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stu-adm-fee" className="font-label text-label-md text-midnight-navy">Admission Fee (PKR)</label>
                  <input id="stu-adm-fee" type="number" min={0} step={500} required value={admissionFee} onChange={(e) => setAdmissionFee(Number(e.target.value) || 0)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy tabular-nums" />
                </div>
                <label className="sm:col-span-2 flex items-center gap-3 p-3.5 rounded-lg bg-mist border border-light-outline-variant cursor-pointer">
                  <input
                    type="checkbox"
                    checked={feeIncludesAdmission}
                    onChange={(e) => setFeeIncludesAdmission(e.target.checked)}
                    className="w-5 h-5 accent-light-primary"
                  />
                  <span className="font-label text-label-md text-midnight-navy">
                    Total Program Fee already includes Admission Fee (deduct Admission Fee before splitting monthly installments)
                  </span>
                </label>
              </div>
            </section>
          </div>

          {/* Right Summary Column: All-in-One Modules + Live Fee Calculation */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <section className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3">
              <div className="font-label text-label-sm text-inspire-teal">Single Program Selection</div>
              <h2 className="font-headline text-title-lg text-midnight-navy">
                All-in-One Program (Auto-Included)
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Enrolling a student automatically activates all {ALL_IN_ONE_MODULES.length} curriculum modules (with Word, Excel & PowerPoint inside MS Office):
              </p>
              <ul className="flex flex-col gap-1.5 font-body text-body-sm text-midnight-navy">
                {ALL_IN_ONE_MODULES.map((m) => (
                  <li key={m.code} className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-inspire-teal text-[16px] mt-0.5" aria-hidden="true">check_circle</span>
                    <span>
                      {m.name}
                      {m.submodules ? ` (${m.submodules.join(', ')})` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-soft-cream border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3">
              <h2 className="font-headline text-title-md text-midnight-navy">Live Installment Preview</h2>
              <div className="text-body-sm flex justify-between">
                <span className="text-light-on-surface-variant">Total Payable</span>
                <span className="font-medium text-midnight-navy tabular-nums">{formatPKR(calc.totalPayable)}</span>
              </div>
              <div className="text-body-sm flex justify-between">
                <span className="text-light-on-surface-variant">Tuition Pool</span>
                <span className="font-medium text-midnight-navy tabular-nums">{formatPKR(calc.tuitionTotal)}</span>
              </div>
              <div className="pt-2 border-t border-light-outline-variant">
                <div className="font-label text-label-sm text-light-on-surface-variant">Monthly Installment</div>
                <div className="font-display text-headline-lg text-light-primary tabular-nums">
                  {formatPKR(calc.monthlyInstallment)}
                </div>
                <div className="font-body text-body-sm text-light-on-surface-variant mt-1">
                  {calc.formulaDescription}
                </div>
              </div>

              {errorMsg && (
                <div role="alert" className="rounded-lg bg-danger-soft text-danger p-3 font-label text-label-sm">
                  {errorMsg}
                </div>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[46px] mt-2 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md hover:bg-midnight-navy transition-colors disabled:opacity-60"
              >
                {isSubmitting ? 'Creating secure student account…' : 'Create Student & Activation Link'}
              </button>
            </section>
          </div>
        </form>
      </div>
    </AdminShell>
  );
};
