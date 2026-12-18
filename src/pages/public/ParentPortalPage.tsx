import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FeeReceiptModal } from '../../components/FeeReceiptModal';
import { useAcademy } from '../../context/AcademyContext';
import { ACADEMY_ASSETS } from '../../lib/assets';
import { BATCHES, formatPKR } from '../../lib/domain';
import {
  evaluateMasteryTierAndRoles,
  evaluateStudentCompositeMetrics,
  evaluateSyllabusNodeStatus,
  validateParentMagicToken,
} from '../../lib/intelligence';
import type { FeePayment } from '../../types/academy';

export const ParentPortalPage: React.FC = () => {
  const { token } = useParams<{ token?: string }>();
  const navigate = useNavigate();
  const {
    students,
    attendance,
    typingSessions,
    testAttempts,
    diaryEntries,
    holidays,
    wpmConfig,
    payments,
    installmentPlans,
    certificates,
    portfolioProjects,
    syllabusNodes,
    parentMagicTokens,
  } = useAcademy();

  const [manualTokenInput, setManualTokenInput] = useState(token ?? '');
  const [activeTab, setActiveTab] = useState<'progress' | 'certificates' | 'fees'>('progress');
  const [selectedReceipt, setSelectedReceipt] = useState<FeePayment | null>(null);

  // Step-Up Father's Phone OTP Verification for Fee Ledger & Receipts
  const [otpRequested, setOtpRequested] = useState(false);
  const [simulatedOtpCode, setSimulatedOtpCode] = useState<string>('');
  const [otpInput, setOtpInput] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpError, setOtpError] = useState('');

  const validation = useMemo(() => {
    if (!token) return { valid: false, reason: 'Enter or open a valid 24-hour tokenized Parent View link.' };
    return validateParentMagicToken(parentMagicTokens, token);
  }, [token, parentMagicTokens]);

  const student = useMemo(() => {
    if (!validation.valid || !validation.tokenRecord) return null;
    return students.find((s) => s.id === validation.tokenRecord!.studentId) ?? null;
  }, [validation, students]);

  const metrics = useMemo(() => {
    if (!student) return null;
    const evalMetrics = evaluateStudentCompositeMetrics({
      student,
      attendance,
      typingSessions,
      testAttempts,
      diaryEntries,
      holidays,
      wpmConfig,
    });
    const mastery = evaluateMasteryTierAndRoles(evalMetrics);
    return { evalMetrics, mastery };
  }, [student, attendance, typingSessions, testAttempts, diaryEntries, holidays, wpmConfig]);

  const studentAtt = useMemo(
    () =>
      student
        ? attendance
            .filter((a) => a.studentId === student.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [student, attendance]
  );

  const studentCerts = useMemo(
    () => (student ? certificates.filter((c) => c.studentId === student.id && c.status === 'valid') : []),
    [student, certificates]
  );

  const studentPayments = useMemo(
    () =>
      student
        ? payments
            .filter((p) => p.studentId === student.id && !p.reversedAt)
            .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
        : [],
    [student, payments]
  );

  const studentPlan = useMemo(
    () => (student ? installmentPlans.find((pl) => pl.studentId === student.id) ?? null : null),
    [student, installmentPlans]
  );

  const maskedGuardianPhone = useMemo(() => {
    const raw = student?.guardianPhone || student?.phone || '';
    if (raw.length <= 6) return raw;
    return `${raw.slice(0, 6)}••••${raw.slice(-3)}`;
  }, [student]);

  const handleRequestOtp = () => {
    const code = String(Math.floor(100000 + Math.random() * 899999));
    setSimulatedOtpCode(code);
    setOtpRequested(true);
    setOtpError('');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simulatedOtpCode || otpInput.trim() !== simulatedOtpCode) {
      setOtpError('Invalid 6-digit OTP code. Please check the verification code sent to the Father’s registered number.');
      return;
    }
    setOtpVerified(true);
    setOtpError('');
  };

  // Token entry or expired/invalid landing state
  if (!token || !validation.valid || !student || !metrics) {
    return (
      <div className="min-h-screen bg-mist flex flex-col justify-between p-4 sm:p-8">
        <header className="max-w-xl w-full mx-auto flex items-center justify-between py-2">
          <Link to="/" className="font-headline text-title-md text-midnight-navy hover:text-light-primary">
            ← Back to Academy Home
          </Link>
          <span className="font-label text-label-sm text-inspire-teal">Parent Portal (24h Token)</span>
        </header>

        <main className="max-w-xl w-full mx-auto my-8 bg-light-surface border border-light-outline-variant rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-midnight-navy text-warm-amber flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">family_restroom</span>
            </div>
            <div>
              <h1 className="font-headline text-headline-sm text-midnight-navy">
                Parent Portal View (Read-Only)
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Passwordless tokenized access with 24-hour TTL and Step-Up Father’s Phone OTP for financial records.
              </p>
            </div>
          </div>

          {token && !validation.valid && (
            <div
              className="p-4 rounded-xl bg-danger-soft border border-danger/40 font-body text-body-sm text-danger"
              data-testid="parent-token-error"
            >
              {validation.reason}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (manualTokenInput.trim()) {
                navigate(`/parent/${manualTokenInput.trim()}`);
              }
            }}
            className="flex flex-col gap-3"
          >
            <label htmlFor="parent-tok-input" className="font-label text-label-md text-midnight-navy">
              Enter Parent Magic Link Token
            </label>
            <input
              id="parent-tok-input"
              value={manualTokenInput}
              onChange={(e) => setManualTokenInput(e.target.value)}
              placeholder="e.g., demo-parent-hira-104"
              className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy"
            />
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-light-primary text-light-on-primary font-label text-label-md hover:bg-midnight-navy transition-colors"
            >
              Open Read-Only Parent Dashboard
            </button>
          </form>

          <div className="p-4 rounded-xl bg-soft-cream border border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
            <div className="font-body text-body-sm text-midnight-navy">
              Demo preview available for guardian of <strong>Hira Nawaz</strong>:
            </div>
            <Link
              to="/parent/demo-parent-hira-104"
              className="min-h-[38px] px-4 rounded-lg bg-midnight-navy text-pure-white font-label text-label-sm inline-flex items-center"
            >
              Open Hira’s Parent View →
            </Link>
          </div>
        </main>

        <footer className="max-w-xl w-full mx-auto text-center font-body text-body-sm text-light-on-surface-variant">
          The Inspire Business Academy • Sadiqabad • Strictly Read-Only Parent Summary
        </footer>
      </div>
    );
  }

  const batchInfo = BATCHES.find((b) => b.batchNumber === student.batchNumber) ?? BATCHES[0];
  const totalPaid = studentPayments.reduce((s, p) => s + p.amount, 0);
  const remainingBalance = Math.max(0, student.totalFee - totalPaid);

  const syllabusCompletedCount = syllabusNodes.filter(
    (node, idx) =>
      evaluateSyllabusNodeStatus({
        node,
        prevNodeCompleted: idx === 0 || syllabusNodes[idx - 1].completedBatchIds.includes(student.batchId),
        student,
        evalMetrics: metrics.evalMetrics,
        portfolioProjects,
      }) === 'Completed'
  ).length;

  return (
    <div className="min-h-screen bg-mist text-midnight-navy">
      {/* Header */}
      <header className="bg-midnight-navy text-pure-white py-5 px-4 sm:px-8 no-print">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={student.publicShowcaseConsent ? student.photoUrl : ACADEMY_ASSETS.avatarPortrait}
              alt={student.fullName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border-2 border-warm-amber shrink-0"
            />
            <div>
              <span className="font-label text-label-sm text-inspire-teal uppercase">
                Parent Portal View (Read-Only) • TTL ≤ 24h
              </span>
              <h1 className="font-headline text-headline-sm text-pure-white">{student.fullName}</h1>
              <div className="font-body text-body-sm text-dark-on-surface-variant">
                Guardian: {student.fatherName} • {batchInfo.label} ({batchInfo.displayWindow})
              </div>
            </div>
          </div>

          <Link
            to="/"
            className="min-h-[40px] px-4 rounded-lg border border-dark-outline-variant text-pure-white font-label text-label-sm inline-flex items-center hover:bg-dark-surface-container"
          >
            Academy Home
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 sm:p-8 flex flex-col gap-6">
        {/* Focused 3 Tabs */}
        <div className="flex flex-wrap gap-2 no-print" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'progress'}
            onClick={() => setActiveTab('progress')}
            className={`min-h-[44px] px-5 rounded-xl font-label text-label-md ${
              activeTab === 'progress'
                ? 'bg-midnight-navy text-pure-white'
                : 'bg-light-surface border border-light-outline-variant text-midnight-navy'
            }`}
          >
            1. Attendance &amp; Daily Progress
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'certificates'}
            onClick={() => setActiveTab('certificates')}
            className={`min-h-[44px] px-5 rounded-xl font-label text-label-md ${
              activeTab === 'certificates'
                ? 'bg-midnight-navy text-pure-white'
                : 'bg-light-surface border border-light-outline-variant text-midnight-navy'
            }`}
          >
            2. Certificates &amp; Achievements ({studentCerts.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'fees'}
            onClick={() => setActiveTab('fees')}
            data-testid="parent-fees-tab"
            className={`min-h-[44px] px-5 rounded-xl font-label text-label-md inline-flex items-center gap-1.5 ${
              activeTab === 'fees'
                ? 'bg-midnight-navy text-pure-white'
                : 'bg-light-surface border border-light-outline-variant text-midnight-navy'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {otpVerified ? 'lock_open' : 'lock'}
            </span>
            <span>3. Fee Ledger &amp; Receipts</span>
          </button>
        </div>

        {/* TAB 1: Attendance & Daily Progress */}
        {activeTab === 'progress' && (
          <div className="flex flex-col gap-5">
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-light-surface border border-light-outline-variant rounded-xl p-5">
                <div className="font-label text-label-sm text-light-on-surface-variant">Holistic Composite Score</div>
                <div className="font-display text-headline-lg text-inspire-teal tabular-nums mt-1">
                  {metrics.evalMetrics.compositeScore}%
                </div>
                <div className="font-label text-label-sm text-midnight-navy mt-1">
                  Tier: {metrics.mastery.tier}
                </div>
              </div>

              <div className="bg-light-surface border border-light-outline-variant rounded-xl p-5">
                <div className="font-label text-label-sm text-light-on-surface-variant">Attendance Consistency</div>
                <div className="font-display text-headline-lg text-midnight-navy tabular-nums mt-1">
                  {metrics.evalMetrics.attendanceConsistency}%
                </div>
                <div className="font-body text-[12px] text-light-on-surface-variant tabular-nums mt-1">
                  {metrics.evalMetrics.presentDays}P • {metrics.evalMetrics.absentDays}A • {metrics.evalMetrics.leaveDays}L
                </div>
              </div>

              <div className="bg-light-surface border border-light-outline-variant rounded-xl p-5">
                <div className="font-label text-label-sm text-light-on-surface-variant">Accumulated Late Mins</div>
                <div className="font-display text-headline-lg text-warm-amber tabular-nums mt-1">
                  {metrics.evalMetrics.totalLateMinutes}m
                </div>
                <div className="font-body text-[12px] text-light-on-surface-variant mt-1">
                  Punctuality: {metrics.evalMetrics.punctualityScore}%
                </div>
              </div>

              <div className="bg-light-surface border border-light-outline-variant rounded-xl p-5">
                <div className="font-label text-label-sm text-light-on-surface-variant">Syllabus &amp; Diary</div>
                <div className="font-display text-headline-lg text-light-primary tabular-nums mt-1">
                  {syllabusCompletedCount}/{syllabusNodes.length} Modules
                </div>
                <div className="font-body text-[12px] text-light-on-surface-variant tabular-nums mt-1">
                  {metrics.evalMetrics.validDiaryCount} verified daily diaries
                </div>
              </div>
            </section>

            <section className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
              <div className="p-5 border-b border-light-outline-variant">
                <h2 className="font-headline text-title-lg text-midnight-navy">
                  Daily Attendance &amp; Punctuality Log
                </h2>
              </div>
              <div className="divide-y divide-light-outline-variant">
                {studentAtt.length === 0 ? (
                  <div className="p-5 font-body text-body-sm text-light-on-surface-variant">
                    No attendance logs recorded yet.
                  </div>
                ) : (
                  studentAtt.map((a) => (
                    <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-body-sm">
                      <div>
                        <div className="font-medium text-midnight-navy tabular-nums">
                          {a.date} • <span className="capitalize">{a.status}</span>
                        </div>
                        <div className="text-light-on-surface-variant tabular-nums">
                          Clock-In: {a.checkIn || '—'} • Clock-Out: {a.checkOut || '—'}
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded font-label text-label-sm tabular-nums ${
                          a.lateMinutes > 0
                            ? 'bg-warning-soft text-midnight-navy'
                            : 'bg-success-soft text-midnight-navy'
                        }`}
                      >
                        {a.lateMinutes > 0 ? `${a.lateMinutes}m late` : 'On Time'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: Certificates & Achievements */}
        {activeTab === 'certificates' && (
          <div className="flex flex-col gap-5">
            <section className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4">
              <h2 className="font-headline text-title-lg text-midnight-navy">
                Mastery Tier &amp; Performance Role Badges
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {metrics.mastery.roleBadges.map((rb) => (
                  <div
                    key={rb.id}
                    className={`p-4 rounded-xl border ${
                      rb.unlocked ? 'bg-soft-cream border-warm-amber' : 'bg-mist border-light-outline-variant opacity-80'
                    }`}
                  >
                    <div className="font-headline text-title-md text-midnight-navy">{rb.title}</div>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-1">{rb.criteria}</p>
                    <div className="font-label text-label-sm mt-2 text-inspire-teal tabular-nums">
                      {rb.unlocked ? 'Unlocked' : `${rb.progressPercent}% Progress`}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4">
              <h2 className="font-headline text-title-lg text-midnight-navy">
                Verified Digital Certificates ({studentCerts.length})
              </h2>
              {studentCerts.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No certificates issued yet. Completing 10 valid typing lessons automatically awards Level 1 certification.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {studentCerts.map((cert) => (
                    <div
                      key={cert.id}
                      className="p-5 rounded-xl bg-mist border border-light-outline-variant flex flex-col gap-2"
                    >
                      <div className="font-label text-label-sm text-inspire-teal tabular-nums">
                        {cert.certificateNumber} • Issued {cert.issuedAt}
                      </div>
                      <h3 className="font-headline text-title-md text-midnight-navy">{cert.credentialTitle}</h3>
                      {cert.metricsSummary && (
                        <div className="font-body text-body-sm text-light-on-surface-variant">
                          {cert.metricsSummary}
                        </div>
                      )}
                      {cert.verificationNonce && (
                        <div className="font-mono text-[12px] text-midnight-navy ltr-isolate break-all">
                          QR Verification Nonce: {cert.verificationNonce}
                        </div>
                      )}
                      <div className="pt-2 flex gap-2">
                        <Link
                          to={`/programs/all-in-one#verify-certificate`}
                          className="min-h-[34px] px-3 rounded-lg bg-midnight-navy text-pure-white font-label text-label-sm inline-flex items-center"
                        >
                          Verify Authenticity →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: Fee Ledger & Receipts (STRICTLY OTP GATED) */}
        {activeTab === 'fees' && (
          <div className="flex flex-col gap-5">
            {!otpVerified ? (
              <section
                className="bg-light-surface border border-light-outline-variant rounded-2xl p-6 sm:p-8 max-w-xl mx-auto w-full flex flex-col gap-4"
                data-testid="parent-otp-gate"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-lg bg-warning-soft text-midnight-navy flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]">verified_user</span>
                  </div>
                  <div>
                    <h2 className="font-headline text-title-lg text-midnight-navy">
                      Father’s Phone OTP Verification Required
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Security Audit Rule (§1.2): Fee balances, installment schedules, and downloadable receipts are locked behind SMS/WhatsApp OTP on the registered Father’s number (<span className="ltr-isolate font-medium">{maskedGuardianPhone}</span>).
                    </p>
                  </div>
                </div>

                {!otpRequested ? (
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    className="min-h-[44px] px-5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md hover:bg-midnight-navy transition-colors"
                  >
                    Send 6-Digit Verification OTP
                  </button>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="flex flex-col gap-3">
                    <div
                      className="p-3.5 rounded-lg bg-soft-cream border border-warm-amber font-body text-body-sm text-midnight-navy"
                      data-testid="parent-otp-preview"
                    >
                      <strong>Simulated WhatsApp/SMS OTP Preview:</strong> Your verification code for{' '}
                      <span className="ltr-isolate">{maskedGuardianPhone}</span> is{' '}
                      <code className="font-mono font-bold text-light-primary tabular-nums">{simulatedOtpCode}</code>
                    </div>
                    <label htmlFor="parent-otp-input" className="font-label text-label-sm text-midnight-navy">
                      Enter 6-Digit OTP Code
                    </label>
                    <input
                      id="parent-otp-input"
                      required
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="6-digit code"
                      className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy tabular-nums"
                    />
                    {otpError && (
                      <div className="font-body text-body-sm text-danger">{otpError}</div>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="min-h-[44px] px-5 rounded-lg bg-inspire-teal text-midnight-navy font-label text-label-md"
                      >
                        Verify &amp; Unlock Fee Ledger
                      </button>
                      <button
                        type="button"
                        onClick={handleRequestOtp}
                        className="min-h-[44px] px-4 rounded-lg border border-light-outline-variant font-label text-label-sm text-midnight-navy"
                      >
                        Resend OTP
                      </button>
                    </div>
                  </form>
                )}
              </section>
            ) : (
              <>
                <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" data-testid="parent-fee-unlocked">
                  <div className="bg-light-surface border border-light-outline-variant rounded-xl p-3.5">
                    <div className="font-label text-label-xs text-light-on-surface-variant uppercase">Net Payable Fee</div>
                    <div className="font-display text-title-lg sm:text-headline-md text-midnight-navy tabular-nums mt-0.5">
                      {formatPKR(student.totalFee)}
                    </div>
                    <span className="font-body text-[12px] text-light-on-surface-variant block mt-0.5">
                      Kul course package fees
                    </span>
                  </div>
                  <div className="bg-light-surface border border-light-outline-variant rounded-xl p-3.5">
                    <div className="font-label text-label-xs text-light-on-surface-variant uppercase">Total Paid</div>
                    <div className="font-display text-title-lg sm:text-headline-md text-inspire-teal tabular-nums mt-0.5">
                      {formatPKR(totalPaid)}
                    </div>
                    <span className="font-body text-[12px] text-light-on-surface-variant block mt-0.5">
                      Ab tak jama shuda raqam
                    </span>
                  </div>
                  <div className="bg-light-surface border border-light-outline-variant rounded-xl p-3.5">
                    <div className="font-label text-label-xs text-light-on-surface-variant uppercase">Remaining Balance</div>
                    <div className="font-display text-title-lg sm:text-headline-md text-warm-amber tabular-nums mt-0.5">
                      {formatPKR(remainingBalance)}
                    </div>
                    <span className="font-body text-[12px] text-light-on-surface-variant block mt-0.5">
                      {remainingBalance === 0 ? 'Baqi raqam nil' : 'Agli aqsaat mein waja-ul-ada'}
                    </span>
                  </div>
                </section>

                {studentPlan && (
                  <section className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
                    <div className="p-4 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-headline text-title-md text-midnight-navy">Custom Installment Schedule</h2>
                      <span className="font-label text-label-xs text-inspire-teal bg-mist px-2.5 py-1 rounded">
                        {studentPlan.remindersActive ? 'WhatsApp Reminders Active' : 'Schedule Paused'}
                      </span>
                    </div>
                    <div className="divide-y divide-light-outline-variant">
                      {studentPlan.rows.map((row) => (
                        <div key={row.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-body-sm">
                          <div>
                            <div className="font-medium text-midnight-navy">{row.label}</div>
                            <div className="text-light-on-surface-variant tabular-nums text-[12px]">Due Date: {row.dueDate}</div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-headline text-title-sm text-midnight-navy tabular-nums">
                              {formatPKR(row.amount)}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded font-label text-label-xs uppercase ${
                                row.status === 'paid'
                                  ? 'bg-success-soft text-midnight-navy'
                                  : 'bg-warning-soft text-midnight-navy'
                              }`}
                            >
                              {row.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <section className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
                  <div className="p-4 border-b border-light-outline-variant flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-headline text-title-md text-midnight-navy">Official Fee Receipts</h2>
                      <p className="font-body text-[12px] text-light-on-surface-variant">
                        Jama shuda fees ki verified receipts aur record
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="min-h-[36px] px-3.5 rounded-lg bg-midnight-navy text-pure-white font-label text-label-xs no-print hover:bg-light-primary transition-colors"
                    >
                      Print Receipt Ledger
                    </button>
                  </div>
                  <div className="divide-y divide-light-outline-variant">
                    {studentPayments.map((pay) => (
                      <div key={pay.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-body-sm">
                        <div>
                          <div className="font-headline text-title-sm text-midnight-navy tabular-nums">
                            {pay.receiptNumber} • {pay.paidAt}
                          </div>
                          <div className="text-light-on-surface-variant capitalize text-[12px]">
                            {pay.installmentLabel || pay.notes || 'Installment'} • {pay.method.replace('_', ' ')}
                          </div>
                          {pay.verificationNonce && (
                            <div className="font-mono text-[11px] text-light-on-surface-variant ltr-isolate">
                              QR Nonce: {pay.verificationNonce}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-headline text-title-md text-inspire-teal tabular-nums">
                            {formatPKR(pay.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedReceipt(pay)}
                            className="min-h-[32px] px-2.5 rounded border border-light-outline-variant text-midnight-navy font-label text-label-xs hover:bg-mist transition-colors inline-flex items-center gap-1 no-print"
                          >
                            <span className="material-symbols-outlined text-[14px]">receipt_long</span>
                            <span>View Receipt</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {selectedReceipt && (
                  <FeeReceiptModal
                    receipt={selectedReceipt}
                    student={student}
                    totalFee={student.totalFee}
                    paidTotal={totalPaid}
                    remainingBalance={remainingBalance}
                    onClose={() => setSelectedReceipt(null)}
                  />
                )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
