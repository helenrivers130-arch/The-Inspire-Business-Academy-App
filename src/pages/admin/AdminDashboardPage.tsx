import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminShell } from '../../components/AdminShell';
import { ColorfulStatCard } from '../../components/ColorfulStatCard';
import { useAcademy } from '../../context/AcademyContext';
import {
  BATCHES,
  calculateCurrentMonthInstallmentDue,
  calculateNetCashPosition,
  formatPKR,
  getAcademyToday,
  getPKTClockNow,
} from '../../lib/domain';
import {
  calculatePredictiveRisk,
  compareEvaluationsWithTieBreaker,
  evaluateStudentCompositeMetrics,
  generateMorningDigest,
} from '../../lib/intelligence';

export const AdminDashboardPage: React.FC = () => {
  const {
    session,
    visibleStudents,
    attendance,
    payments,
    installmentPlans,
    expenses,
    diaryEntries,
    typingSessions,
    testAttempts,
    holidays,
    wpmConfig,
  } = useAcademy();

  const [period, setPeriod] = useState<string>(() => getAcademyToday().slice(0, 7));
  const [search, setSearch] = useState('');
  const pktNow = useMemo(() => getPKTClockNow(), []);
  const today = getAcademyToday();
  const currentMonth = today.slice(0, 7);
  const previousMonth = (() => {
    const date = new Date(`${currentMonth}-01T00:00:00.000Z`);
    date.setUTCMonth(date.getUTCMonth() - 1);
    return date.toISOString().slice(0, 7);
  })();
  const monthLabel = (month: string) => new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${month}-01T00:00:00.000Z`));

  const isSuperAdmin = session?.role === 'super_admin';
  const visibleIds = useMemo(() => new Set(visibleStudents.map((s) => s.id)), [visibleStudents]);

  const scopedActiveStudents = visibleStudents.filter((s) => s.status === 'active');
  const scopedLeftStudents = visibleStudents.filter((s) => s.status === 'left');

  const scopedPayments = useMemo(
    () =>
      payments.filter((p) => {
        if (!visibleIds.has(p.studentId) || p.reversedAt) return false;
        return period === 'all' || p.paidAt.startsWith(period);
      }),
    [payments, visibleIds, period]
  );

  const allValidScopedPayments = useMemo(
    () => payments.filter((p) => visibleIds.has(p.studentId) && !p.reversedAt),
    [payments, visibleIds]
  );

  // Expected fees are scheduled installments in the selected period.
  const expectedFees = scopedActiveStudents.reduce((sum, student) => {
    const rows = installmentPlans.find((plan) => plan.studentId === student.id)?.rows ?? [];
    return sum + rows
      .filter((row) => row.status !== 'waived' && (period === 'all' || row.dueDate.startsWith(period)))
      .reduce((rowSum, row) => rowSum + row.amount, 0);
  }, 0);
  const periodCollected = scopedPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const totalLiability = scopedActiveStudents.reduce((sum, student) =>
    sum + student.totalFee
      + (student.feeIncludesAdmission ? 0 : student.admissionFee)
      + (student.adjustmentTotal ?? 0), 0);
  const remainingFees = Math.max(0, totalLiability - allValidScopedPayments.reduce((sum, payment) => sum + payment.amount, 0));

  // Separate Expense Totals (voided entries are excluded from financial reporting).
  const expensesToday = expenses
    .filter((expense) => expense.date === today && !expense.voidedAt)
    .reduce((sum, expense) => sum + expense.amount, 0);
  const expensesThisMonth = expenses
    .filter((expense) => expense.date.startsWith(currentMonth) && !expense.voidedAt)
    .reduce((sum, expense) => sum + expense.amount, 0);
  const expensesForPeriod = expenses
    .filter((expense) => !expense.voidedAt && (period === 'all' || expense.date.startsWith(period)))
    .reduce((sum, expense) => sum + expense.amount, 0);

  const netCashPosition = calculateNetCashPosition(periodCollected, expensesForPeriod);

  // Operational metrics
  const todayAtt = attendance.filter(
    (a) => a.date === today && visibleIds.has(a.studentId)
  );
  const todayPresent = todayAtt.filter((a) => a.status === 'present').length;
  const attendancePct = todayAtt.length > 0 ? Math.round((todayPresent / todayAtt.length) * 100) : null;

  const pendingDiaries = diaryEntries.filter(
    (d) => d.status === 'pending' && visibleIds.has(d.studentId)
  ).length;

  const remainingFeeStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedActiveStudents
      .map((s) => {
        const paid = allValidScopedPayments
          .filter((p) => p.studentId === s.id)
          .reduce((sum, p) => sum + p.amount, 0);
        const plan = installmentPlans.find((pl) => pl.studentId === s.id);
        const due = calculateCurrentMonthInstallmentDue({
          status: s.status,
          admissionDate: s.admissionDate,
          durationMonths: s.durationMonths,
          totalFee: s.totalFee,
          admissionFee: s.admissionFee,
          feeIncludesAdmission: s.feeIncludesAdmission,
          monthlyInstallment: s.monthlyInstallment,
          paidTotal: paid,
          currentDateStr: today,
          installmentRows: plan?.rows,
        });
        return { student: s, paid, due };
      })
      .filter(
        (r) =>
          r.due.totalDueWithArrears > 0 &&
          (!q ||
            r.student.fullName.toLowerCase().includes(q) ||
            r.student.studentCode.toLowerCase().includes(q) ||
            r.student.phone.toLowerCase().includes(q))
      )
      .sort(
        (a, b) =>
          a.due.dueDate.localeCompare(b.due.dueDate) ||
          b.due.totalDueWithArrears - a.due.totalDueWithArrears
      );
  }, [scopedActiveStudents, allValidScopedPayments, installmentPlans, search, today]);

  const totalCurrentMonthDue = useMemo(
    () => remainingFeeStudents.reduce((sum, r) => sum + r.due.totalDueWithArrears, 0),
    [remainingFeeStudents]
  );

  const evaluations = useMemo(() => {
    return scopedActiveStudents.map((s) => ({
      student: s,
      metrics: evaluateStudentCompositeMetrics({
        student: s,
        attendance,
        typingSessions,
        testAttempts,
        diaryEntries,
        holidays,
        wpmConfig,
      }),
    }));
  }, [scopedActiveStudents, attendance, typingSessions, testAttempts, diaryEntries, holidays, wpmConfig]);

  const topPerformers = useMemo(() => {
    return [...evaluations]
      .sort((a, b) => compareEvaluationsWithTieBreaker(a.metrics, b.metrics))
      .slice(0, 4)
      .map((e) => ({ student: e.student, score: e.metrics.compositeScore }));
  }, [evaluations]);

  const predictiveRiskAlerts = useMemo(() => {
    return scopedActiveStudents
      .map((student) => ({
        student,
        risk: calculatePredictiveRisk({
          student,
          attendance,
          typingSessions,
          testAttempts,
          wpmConfig,
        }),
      }))
      .sort((a, b) => b.risk.riskScore - a.risk.riskScore)
      .slice(0, 4);
  }, [scopedActiveStudents, attendance, typingSessions, testAttempts, wpmConfig]);

  const morningDigest = useMemo(
    () =>
      generateMorningDigest({
        dateStr: pktNow.dateStr,
        students: visibleStudents,
        payments,
        installmentPlans,
        attendance,
        typingSessions,
        testAttempts,
        diaryEntries,
        holidays,
        wpmConfig,
      }),
    [
      pktNow.dateStr,
      visibleStudents,
      payments,
      installmentPlans,
      attendance,
      typingSessions,
      testAttempts,
      diaryEntries,
      holidays,
      wpmConfig,
    ]
  );

  const batchComparisons = useMemo(() => {
    return BATCHES.filter((b) => isSuperAdmin || b.batchNumber === session?.assignedBatchNumber).map((b) => {
      const batchEvals = evaluations.filter((e) => e.student.batchNumber === b.batchNumber);
      const count = batchEvals.length;
      const avgComposite =
        count > 0 ? Math.round(batchEvals.reduce((s, e) => s + e.metrics.compositeScore, 0) / count) : 0;
      const avgEnWpm =
        count > 0 ? Math.round(batchEvals.reduce((s, e) => s + e.metrics.avgEnWpm, 0) / count) : 0;
      const avgUrWpm =
        count > 0 ? Math.round(batchEvals.reduce((s, e) => s + e.metrics.avgUrWpm, 0) / count) : 0;
      const avgAtt =
        count > 0 ? Math.round(batchEvals.reduce((s, e) => s + e.metrics.attendanceConsistency, 0) / count) : 0;
      return { batch: b, count, avgComposite, avgEnWpm, avgUrWpm, avgAtt };
    });
  }, [evaluations, isSuperAdmin, session?.assignedBatchNumber]);

  const trendBars = [
    { month: 'Sep', collected: 30000, expense: 42000 },
    { month: 'Oct', collected: 55000, expense: 48000 },
    { month: 'Nov', collected: 68000, expense: 52000 },
    { month: 'Dec', collected: periodCollected || 45000, expense: expensesThisMonth },
  ];
  const maxTrend = Math.max(...trendBars.flatMap((t) => [t.collected, t.expense]), 1);

  return (
    <AdminShell
      title={isSuperAdmin ? 'Academy Overview' : `Batch ${session?.assignedBatchNumber ?? 1} Overview`}
      searchQuery={search}
      onSearchChange={setSearch}
    >
      <div className="flex flex-col gap-3.5">
        {/* Compact Header & Period Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-headline text-title-lg sm:text-headline-md text-midnight-navy leading-tight">
              {isSuperAdmin
                ? 'Executive Academy Dashboard'
                : `Batch ${session?.assignedBatchNumber ?? 1} Operations`}
            </h1>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              {isSuperAdmin
                ? 'Tamam 4 batches • Expected, Collected, Remaining Fees aur Expenses alag alag track hotay hain.'
                : 'Sirf aap ke batch ka record yahan dikh raha hai — doosre batches ka data chhupa hua hai.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="dash-period" className="font-label text-[11.5px] text-light-on-surface-variant">
              Muddat:
            </label>
            <select
              id="dash-period"
              value={period}
              onChange={(e) => setPeriod(e.target.value as typeof period)}
              className="min-h-[34px] rounded-sm border border-light-outline-variant bg-light-surface px-2.5 font-label text-[12px] text-midnight-navy"
            >
              <option value={currentMonth}>{monthLabel(currentMonth)}</option>
              <option value={previousMonth}>{monthLabel(previousMonth)}</option>
              <option value="all">Full Term</option>
            </select>
          </div>
        </div>

        {/* Quick Actions + Morning Digest (Compact) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-md p-3 flex flex-col justify-between gap-2">
            <span className="font-label text-[11px] text-light-on-surface-variant uppercase font-bold">
              Quick Actions
            </span>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              <Link
                to="/admin/attendance"
                className="min-h-[42px] sm:min-h-[36px] px-1.5 sm:px-2 py-1 rounded-sm bg-midnight-navy text-pure-white font-label text-[10.5px] sm:text-[11px] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 hover:bg-light-primary transition-colors text-center leading-tight"
              >
                <span className="material-symbols-outlined text-[16px] sm:text-[15px] shrink-0" aria-hidden="true">fact_check</span>
                <span className="whitespace-nowrap">Attendance</span>
              </Link>
              <Link
                to="/admin/fees"
                className="min-h-[42px] sm:min-h-[36px] px-1.5 sm:px-2 py-1 rounded-sm bg-inspire-teal text-midnight-navy font-label text-[10.5px] sm:text-[11px] font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 text-center leading-tight"
              >
                <span className="material-symbols-outlined text-[16px] sm:text-[15px] shrink-0" aria-hidden="true">payments</span>
                <span className="whitespace-nowrap">Record Fee</span>
              </Link>
              <Link
                to="/admin/learning-operations"
                className="min-h-[42px] sm:min-h-[36px] px-1.5 sm:px-2 py-1 rounded-sm bg-soft-cream border border-light-outline-variant text-midnight-navy font-label text-[10.5px] sm:text-[11px] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 text-center leading-tight hover:bg-mist"
              >
                <span className="material-symbols-outlined text-[16px] sm:text-[15px] shrink-0" aria-hidden="true">quiz</span>
                <span className="whitespace-nowrap">Create Test</span>
              </Link>
            </div>
          </div>

          <div
            className="lg:col-span-7 bg-gradient-to-r from-[#14213D] via-[#243A6B] to-[#0F766E] text-pure-white rounded-md p-3.5 sm:px-4 flex flex-wrap items-center justify-between gap-3 shadow-sm"
            data-testid="morning-digest-banner"
          >
            <div className="flex flex-col gap-0.5 min-w-0 flex-1">
              <span className="font-label text-[10.5px] text-warm-amber uppercase font-bold">
                Morning Digest • {morningDigest.dateStr} (PKT)
              </span>
              <div className="font-body text-[12px] text-pure-white leading-snug">
                {morningDigest.isInstructionalDay
                  ? `${morningDigest.overdueBalancesCount} baqaya (${formatPKR(morningDigest.totalReceivablePkr)}) • ${morningDigest.priorAbsencesCount} ghair hazri • ${morningDigest.highRiskCount} risk alerts • Top: ${morningDigest.topPerformerName} (${morningDigest.topPerformerScore}%)`
                  : `${morningDigest.skipReason} — Aaj typing aur test timers khud band hain.`}
              </div>
            </div>
            <Link
              to="/admin/reports"
              className="min-h-[34px] px-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-warm-amber font-label text-[11.5px] inline-flex items-center whitespace-nowrap hover:bg-dark-surface-container-low"
            >
              14-Section Report →
            </Link>
          </div>
        </section>

        {/* 3 SEPARATE Colorful Financial Fee Cards */}
        <section aria-label="Fee summary cards" className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <ColorfulStatCard
            label="Expected Fees (Scheduled Due)"
            value={formatPKR(expectedFees)}
            subtext={period === 'all' ? 'Full-term scheduled installments' : `${monthLabel(period)} mein due installments`}
            icon="account_balance_wallet"
            tone="indigo"
            to="/admin/fees"
          />
          <ColorfulStatCard
            label="Collected Fees (Selected Period)"
            value={formatPKR(periodCollected)}
            subtext="Verified payments received in this period"
            icon="check_circle"
            tone="teal"
            to="/admin/fees"
          />
          <ColorfulStatCard
            label="Remaining Fees (Outstanding)"
            value={formatPKR(remainingFees)}
            subtext={
              remainingFeeStudents.length > 0
                ? `${remainingFeeStudents.length} students ki is maah ki qist: ${formatPKR(totalCurrentMonthDue)}`
                : 'Is maah ki koi qist baqaya nahi'
            }
            icon="pending_actions"
            tone="amber"
            to="/admin/fees"
          />
        </section>

        {/* 6 Colorful Compact Operational Cards */}
        <section aria-label="Operational metrics" className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3">
          <ColorfulStatCard
            label="Active Students"
            value={scopedActiveStudents.length}
            subtext="All-in-One dakhil"
            icon="groups"
            tone="blue"
            to="/admin/students"
            compact
          />
          <ColorfulStatCard
            label="Left Students"
            value={scopedLeftStudents.length}
            subtext="Record mehfooz"
            icon="person_off"
            tone="slate"
            to="/admin/students"
            compact
          />
          <ColorfulStatCard
            label="Today Attendance"
            value={attendancePct === null ? '—' : `${attendancePct}%`}
            subtext={todayAtt.length > 0 ? `${todayPresent} aaj hazir` : 'Aaj attendance record nahi hui'}
            icon="fact_check"
            tone="emerald"
            to="/admin/attendance"
            compact
          />
          <ColorfulStatCard
            label="Pending Diaries"
            value={pendingDiaries}
            subtext="Check honay wali"
            icon="edit_note"
            tone="violet"
            to="/admin/students"
            compact
          />
          <ColorfulStatCard
            label="Expenses Today"
            value={isSuperAdmin ? formatPKR(expensesToday) : 'Super Only'}
            subtext="Alag khata"
            icon="receipt"
            tone="rose"
            to="/admin/expenses"
            compact
          />
          <ColorfulStatCard
            label="Expenses This Month"
            value={isSuperAdmin ? formatPKR(expensesThisMonth) : 'Super Only'}
            subtext={isSuperAdmin ? `Net: ${formatPKR(netCashPosition)}` : 'Academy khata'}
            icon="analytics"
            tone="amber"
            to="/admin/expenses"
            compact
          />
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Fee Collection vs Expense Trend */}
          <section className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-md p-3.5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-title-md text-midnight-navy">
                  Fee Collections vs Operating Expenses
                </h2>
                <p className="font-body text-[11.5px] text-light-on-surface-variant">
                  Net Cash Position (Wasool shuda fees manfi kharch) — alag track kiya jata hai
                </p>
              </div>
              <Link
                to="/admin/reports"
                className="font-label text-[11.5px] text-light-primary hover:underline"
              >
                14-Section Report →
              </Link>
            </div>

            <div className="grid grid-cols-4 gap-3 items-end h-36 pt-2">
              {trendBars.map((bar) => (
                <div key={bar.month} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="flex items-end gap-1.5 w-full justify-center h-28">
                    <div
                      title={`Collected: ${formatPKR(bar.collected)}`}
                      style={{ height: `${Math.max(12, Math.round((bar.collected / maxTrend) * 100))}%` }}
                      className="w-5 rounded-t-sm bg-inspire-teal"
                    />
                    <div
                      title={`Expenses: ${formatPKR(bar.expense)}`}
                      style={{ height: `${Math.max(12, Math.round((bar.expense / maxTrend) * 100))}%` }}
                      className="w-5 rounded-t-sm bg-warm-amber"
                    />
                  </div>
                  <span className="font-label text-[11.5px] text-midnight-navy">{bar.month}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-light-outline-variant text-[12px]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-midnight-navy">
                  <span className="w-2.5 h-2.5 rounded-sm bg-inspire-teal inline-block" /> Collected Fees
                </span>
                <span className="inline-flex items-center gap-1.5 text-midnight-navy">
                  <span className="w-2.5 h-2.5 rounded-sm bg-warm-amber inline-block" /> Operating Expenses
                </span>
              </div>
              <span className="font-label text-[12px] font-bold text-midnight-navy tabular-nums">
                Net Cash (Dec): {formatPKR(netCashPosition)}
              </span>
            </div>
          </section>

          {/* Batch Enrollment Distribution */}
          <section className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-md p-3.5 flex flex-col gap-2">
            <h2 className="font-headline text-title-md text-midnight-navy">Batch Enrollment Breakdown</h2>
            <div className="flex flex-col gap-2">
              {BATCHES.filter(
                (b) => isSuperAdmin || b.batchNumber === session?.assignedBatchNumber
              ).map((b) => {
                const count = scopedActiveStudents.filter((s) => s.batchNumber === b.batchNumber).length;
                const pct = Math.min(100, Math.round((count / Math.max(1, scopedActiveStudents.length)) * 100));
                return (
                  <div key={b.id} className="p-2.5 rounded bg-mist border border-light-outline-variant">
                    <div className="flex items-center justify-between font-label text-[12px] text-midnight-navy font-semibold">
                      <span>{b.label}</span>
                      <span className="tabular-nums">{count} active</span>
                    </div>
                    <div className="font-body text-[11px] text-light-on-surface-variant ltr-isolate mb-1">
                      {b.displayWindow}
                    </div>
                    <div className="h-1.5 rounded-full bg-light-outline-variant/60 overflow-hidden">
                      <div className="h-full bg-light-primary rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Bottom Tables: Remaining Fees (Full Width 3-Column Table) + Top Unified Performers */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <section
            className="lg:col-span-12 bg-light-surface border border-light-outline-variant rounded-md overflow-hidden shadow-xs"
            data-testid="remaining-installments-section"
          >
            <div className="h-1 w-full bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#E11D48]" />
            <div className="px-3.5 py-2.5 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#FFFBEB] to-pure-white">
              <div>
                <h2 className="font-headline text-title-md text-midnight-navy">
                  Remaining Fees (This Month)
                </h2>
                <p className="font-body text-[11px] text-light-on-surface-variant">
                  Is maah ki qist aur pichli ghair ada shuda iqsaat mila kar — {remainingFeeStudents.length} students
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-headline text-[13px] font-bold text-midnight-navy tabular-nums">
                  Total Due: {formatPKR(totalCurrentMonthDue)}
                </span>
                <Link to="/admin/fees" className="font-label text-[11.5px] font-semibold text-light-primary hover:underline shrink-0">
                  Record Payment →
                </Link>
              </div>
            </div>

            {remainingFeeStudents.length === 0 ? (
              <div className="p-4 font-body text-[12px] text-light-on-surface-variant">
                Is mahine kisi active student ki qist baqaya nahi hai.
              </div>
            ) : (
              <table className="w-full table-fixed sm:table-auto text-left border-collapse">
                <thead>
                  <tr className="bg-mist border-b border-light-outline-variant font-label text-[10px] sm:text-[11px] uppercase text-light-on-surface-variant">
                    <th className="w-[46%] sm:w-auto px-2.5 sm:px-4 py-2 font-bold">Student</th>
                    <th className="w-[24%] sm:w-auto px-2 sm:px-3 py-2 font-bold">Due Date</th>
                    <th className="w-[30%] sm:w-auto px-2.5 sm:px-4 py-2 font-bold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {remainingFeeStudents.map(({ student: stu, due }) => (
                    <tr key={stu.id} className="hover:bg-soft-cream/50 transition-colors">
                      <td className="px-2.5 sm:px-4 py-2.5 align-top">
                        <Link
                          to={`/admin/students/${stu.id}`}
                          className="group flex flex-col gap-0.5 min-w-0"
                        >
                          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
                            <span className="font-mono text-[9.5px] sm:text-[10.5px] font-semibold text-light-on-surface-variant bg-mist border border-light-outline-variant/70 px-1 py-0.5 rounded shrink-0 tabular-nums leading-none">
                              {stu.studentCode}
                            </span>
                            <span className="font-label text-[11.5px] sm:text-[13px] font-bold text-midnight-navy group-hover:text-light-primary leading-tight">
                              {stu.fullName}
                            </span>
                          </div>
                          <span className="font-body text-[10.5px] sm:text-[11.5px] text-light-on-surface-variant/85 tabular-nums leading-tight">
                            {stu.phone}
                          </span>
                        </Link>
                      </td>
                      <td className="px-2 sm:px-3 py-2.5 align-top">
                        <div className="font-label text-[11px] sm:text-[12.5px] font-semibold text-midnight-navy tabular-nums whitespace-nowrap">
                          {due.dueDate}
                        </div>
                        <div
                          className={`font-label text-[9.5px] sm:text-[10.5px] font-semibold ${
                            due.isOverdue ? 'text-danger' : 'text-warm-amber'
                          }`}
                        >
                          {due.isOverdue ? 'Overdue' : 'This Month'}
                        </div>
                      </td>
                      <td className="px-2.5 sm:px-4 py-2.5 align-top text-right">
                        <div className="font-headline text-[12px] sm:text-[14px] font-bold text-midnight-navy tabular-nums whitespace-nowrap">
                          {formatPKR(due.totalDueWithArrears)}
                        </div>
                        {due.previousUnpaidAmount > 0 ? (
                          <div className="font-body text-[9.5px] sm:text-[11px] text-danger tabular-nums leading-tight mt-0.5">
                            <span className="sm:hidden">
                              Is: {formatPKR(due.currentMonthAmount)} + Pichli: {formatPKR(due.previousUnpaidAmount)}
                            </span>
                            <span className="hidden sm:inline">
                              Is maah {formatPKR(due.currentMonthAmount)} + Pichli {formatPKR(due.previousUnpaidAmount)}
                            </span>
                          </div>
                        ) : (
                          <div className="font-body text-[9.5px] sm:text-[11px] text-light-on-surface-variant leading-tight mt-0.5">
                            Current qist
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="lg:col-span-6 bg-light-surface border border-light-outline-variant rounded-md overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-light-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-title-md text-midnight-navy">Top Unified Performers</h2>
              <Link to="/admin/reports" className="font-label text-[11.5px] text-light-primary hover:underline">
                Full Rankings
              </Link>
            </div>
            <div className="divide-y divide-light-outline-variant">
              {topPerformers.map((item, idx) => (
                <div key={item.student.id} className="px-3.5 py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-label text-[12.5px] font-semibold text-midnight-navy truncate">
                      #{idx + 1} {item.student.fullName}
                    </div>
                    <div className="font-body text-[11px] text-light-on-surface-variant tabular-nums">
                      {item.student.studentCode} • Batch {item.student.batchNumber}
                    </div>
                  </div>
                  <span className="font-headline text-title-sm font-bold text-inspire-teal tabular-nums shrink-0">
                    {item.score}%
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section
            className="lg:col-span-6 bg-light-surface border border-light-outline-variant rounded-md overflow-hidden"
            data-testid="predictive-risk-section"
          >
            <div className="px-3.5 py-2.5 border-b border-light-outline-variant flex items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-title-md text-midnight-navy">Predictive Risk Alerts</h2>
                <p className="font-body text-[11px] text-light-on-surface-variant">
                  Kamzor typing, kam test marks ya ghair hazri walay students ki fori nishandahi
                </p>
              </div>
              <Link to="/admin/students" className="font-label text-[11.5px] text-light-primary hover:underline shrink-0">
                360° Profiles →
              </Link>
            </div>
            <div className="divide-y divide-light-outline-variant">
              {predictiveRiskAlerts.map(({ student, risk }) => {
                const badgeClass =
                  risk.tier === 'high'
                    ? 'bg-danger/15 text-danger border border-danger/30'
                    : risk.tier === 'moderate'
                    ? 'bg-warning-soft text-warning border border-warning/30'
                    : 'bg-success-soft text-success border border-success/30';
                return (
                  <Link
                    key={student.id}
                    to={`/admin/students/${student.id}`}
                    className="px-3.5 py-2.5 flex flex-col gap-0.5 hover:bg-soft-cream/60 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-label text-[12.5px] font-semibold text-midnight-navy">
                        {student.fullName} (Batch {student.batchNumber})
                      </span>
                      <span className={`px-2 py-0.5 rounded-sm font-label text-[10px] uppercase font-bold tabular-nums ${badgeClass}`}>
                        {risk.tier} Risk • {risk.riskScore}/100
                      </span>
                    </div>
                    <div className="font-body text-[11.5px] text-light-on-surface-variant">
                      {risk.drivers.length > 0
                        ? risk.drivers.join(' • ')
                        : 'Hazri, test aur typing ki raftar musalsal behtareen hai.'}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        {/* Batch-Wise Performance Comparison */}
        <section
          className="bg-light-surface border border-light-outline-variant rounded-md overflow-hidden"
          data-testid="batch-comparison-section"
        >
          <div className="px-3.5 py-2.5 border-b border-light-outline-variant">
            <h2 className="font-headline text-title-md text-midnight-navy">
              Batch-Wise Performance Comparison
            </h2>
            <p className="font-body text-[11px] text-light-on-surface-variant">
              Har batch ka ausat score, bilingual typing speed aur hazri ka muwazna
            </p>
          </div>
          <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {batchComparisons.map((row) => (
              <div key={row.batch.id} className="p-2.5 rounded bg-mist border border-light-outline-variant flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-label text-[12px] font-bold text-midnight-navy">
                      {row.batch.label} ({row.count} active)
                    </div>
                    <div className="font-body text-[11px] text-light-on-surface-variant ltr-isolate">
                      {row.batch.displayWindow}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-headline text-title-sm font-bold text-inspire-teal">
                      {row.avgComposite}% Composite
                    </div>
                    <div className="font-body text-[11px] text-light-on-surface-variant">
                      {row.avgEnWpm} EN / {row.avgUrWpm} UR WPM • {row.avgAtt}% Att
                    </div>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-light-outline-variant/60 overflow-hidden">
                  <div className="h-full bg-inspire-teal rounded-full" style={{ width: `${row.avgComposite}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AdminShell>
  );
};
