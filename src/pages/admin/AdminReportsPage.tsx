import React, { useMemo, useState } from 'react';
import { AdminShell } from '../../components/AdminShell';
import { ColorfulStatCard } from '../../components/ColorfulStatCard';
import { useAcademy } from '../../context/AcademyContext';
import {
  BATCHES,
  buildWhatsAppReportDraftUrl,
  calculateNetCashPosition,
  formatPKR,
  getAcademyToday,
} from '../../lib/domain';
import {
  compareEvaluationsWithTieBreaker,
  evaluateStudentCompositeMetrics,
} from '../../lib/intelligence';

export const AdminReportsPage: React.FC = () => {
  const {
    session,
    visibleStudents,
    payments,
    expenses,
    attendance,
    typingSessions,
    testAttempts,
    diaryEntries,
    holidays,
    wpmConfig,
    installmentPlans,
    saveReportAndRankingSnapshot,
  } = useAcademy();

  const [selectedMonth, setSelectedMonth] = useState<string>(() => getAcademyToday().slice(0, 7));
  const [snapshotSaving, setSnapshotSaving] = useState(false);
  const [snapshotMessage, setSnapshotMessage] = useState('');
  const monthOptions = useMemo(() => {
    const current = getAcademyToday().slice(0, 7);
    const base = new Date(`${current}-01T00:00:00.000Z`);
    return Array.from({ length: 12 }, (_, offset) => {
      const date = new Date(base);
      date.setUTCMonth(date.getUTCMonth() - offset);
      const id = date.toISOString().slice(0, 7);
      return {
        id,
        label: new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date),
      };
    });
  }, []);
  const isSuperAdmin = session?.role === 'super_admin';

  const visibleIds = useMemo(() => new Set(visibleStudents.map((s) => s.id)), [visibleStudents]);
  const activeStudents = visibleStudents.filter((s) => s.status === 'active');
  const leftStudents = visibleStudents.filter((s) => s.status === 'left');

  const expectedFees = activeStudents.reduce((sum, student) => {
    const rows = installmentPlans.find((plan) => plan.studentId === student.id)?.rows ?? [];
    return sum + rows
      .filter((row) => row.status !== 'waived' && row.dueDate.startsWith(selectedMonth))
      .reduce((rowSum, row) => rowSum + row.amount, 0);
  }, 0);
  const collectedTotal = payments
    .filter((p) => visibleIds.has(p.studentId) && !p.reversedAt && p.paidAt.startsWith(selectedMonth))
    .reduce((sum, p) => sum + p.amount, 0);
  const cumulativeCollected = payments
    .filter((p) => visibleIds.has(p.studentId) && !p.reversedAt)
    .reduce((sum, p) => sum + p.amount, 0);
  const totalLiability = activeStudents.reduce((sum, student) =>
    sum + student.totalFee
      + (student.feeIncludesAdmission ? 0 : student.admissionFee)
      + (student.adjustmentTotal ?? 0), 0);
  const remainingFees = Math.max(0, totalLiability - cumulativeCollected);
  const monthExpenses = isSuperAdmin
    ? expenses
        .filter((e) => e.date.startsWith(selectedMonth) && !e.voidedAt)
        .reduce((sum, e) => sum + e.amount, 0)
    : 0;
  const netCashPosition = calculateNetCashPosition(collectedTotal, monthExpenses);

  const ranked = useMemo(() => {
    return activeStudents
      .map((s) => ({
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
      }))
      .sort((a, b) => compareEvaluationsWithTieBreaker(a.metrics, b.metrics))
      .map((item) => ({
        student: item.student,
        score: item.metrics.compositeScore,
        metrics: item.metrics,
      }));
  }, [activeStudents, attendance, typingSessions, testAttempts, diaryEntries, holidays, wpmConfig]);

  const avgDailyTestPercent =
    ranked.length > 0
      ? Math.round(ranked.reduce((s, r) => s + r.metrics.dailyTestAverage, 0) / ranked.length)
      : 0;
  const avgEnWpm =
    ranked.length > 0
      ? Math.round(ranked.reduce((s, r) => s + r.metrics.avgEnWpm, 0) / ranked.length)
      : 0;
  const avgUrWpm =
    ranked.length > 0
      ? Math.round(ranked.reduce((s, r) => s + r.metrics.avgUrWpm, 0) / ranked.length)
      : 0;

  const studentOfMonth = ranked[0];
  const monthLabel = monthOptions.find((month) => month.id === selectedMonth)?.label ?? selectedMonth;

  const whatsappSummary = `The Inspire Business Academy (${monthLabel} Report)\nActive Students: ${activeStudents.length}\nExpected Fees: ${formatPKR(expectedFees)}\nCollected (${monthLabel}): ${formatPKR(collectedTotal)}\nRemaining Fees: ${formatPKR(remainingFees)}\nExpenses: ${formatPKR(monthExpenses)}\nNet Cash Position: ${formatPKR(netCashPosition)}\nStudent of the Month: ${studentOfMonth?.student.fullName ?? 'N/A'} (${studentOfMonth?.score ?? 0}%)`;
  const whatsappUrl = buildWhatsAppReportDraftUrl('923093534289', whatsappSummary);

  const saveSnapshot = async () => {
    if (ranked.length === 0) {
      setSnapshotMessage('Verified student ranking data nahi; empty snapshot save nahi kiya ja sakta.');
      return;
    }
    const [year, month] = selectedMonth.split('-').map(Number);
    const periodStart = `${selectedMonth}-01`;
    const periodEnd = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
    const scopeType = isSuperAdmin ? 'academy' as const : 'batch' as const;
    const batchId = isSuperAdmin ? null : session?.assignedBatchId ?? null;
    setSnapshotSaving(true);
    setSnapshotMessage('');
    try {
      const result = await saveReportAndRankingSnapshot({
        periodMonth: selectedMonth,
        periodStart,
        periodEnd,
        scopeType,
        batchId,
        reportPayload: {
          monthLabel,
          activeStudentCount: activeStudents.length,
          leftStudentCount: leftStudents.length,
          expectedFees,
          collectedTotal,
          remainingFees,
          monthExpenses,
          netCashPosition,
          avgDailyTestPercent,
          avgEnWpm,
          avgUrWpm,
          studentOfMonth: studentOfMonth ? {
            studentId: studentOfMonth.student.id,
            studentName: studentOfMonth.student.fullName,
            score: studentOfMonth.score,
          } : null,
        },
        rankings: ranked.map((item, index) => ({
          studentId: item.student.id,
          rank: index + 1,
          typingScore: item.metrics.unifiedTypingScore,
          testScore: item.metrics.dailyTestAverage,
          diaryScore: item.metrics.diaryCompletionRate,
          attendanceScore: item.metrics.attendanceConsistency,
          punctualityScore: item.metrics.punctualityScore,
          overallScore: item.metrics.compositeScore,
        })),
      });
      setSnapshotMessage(`Report snapshot saved. ${result.rankingRowsSaved} ranking rows archived.`);
    } catch (error) {
      setSnapshotMessage(error instanceof Error ? error.message : 'Snapshot save nahi hua.');
    } finally {
      setSnapshotSaving(false);
    }
  };

  const exportCsv = () => {
    const rows = [
      ['Report Month', monthLabel],
      ['Expected Fees', String(expectedFees)],
      ['Collected This Month', String(collectedTotal)],
      ['Remaining Fees', String(remainingFees)],
      ['Operating Expenses', String(monthExpenses)],
      ['Net Cash Position', String(netCashPosition)],
      ['Active Students', String(activeStudents.length)],
      ['Left Students', String(leftStudents.length)],
    ];
    const csv = rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inspire-academy-report-${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const pendingDiariesCount = diaryEntries.filter(
    (d) => d.status === 'pending' && visibleIds.has(d.studentId)
  ).length;
  const pendingActivations = visibleStudents.filter((s) => s.activationStatus === 'pending').length;

  return (
    <AdminShell title="Monthly Academy Reports (14 Sections)">
      <div className="flex flex-col gap-4">
        {/* 4 Colorful Executive Snapshot Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 no-print">
          <ColorfulStatCard label={`Collected (${monthLabel})`} value={formatPKR(collectedTotal)} subtext={`Expected: ${formatPKR(expectedFees)}`} icon="payments" tone="teal" />
          <ColorfulStatCard label="Remaining Fees" value={formatPKR(remainingFees)} subtext="Receivable balance" icon="pending_actions" tone="amber" />
          <ColorfulStatCard label="Net Cash Position" value={formatPKR(netCashPosition)} subtext={`Expenses: ${formatPKR(monthExpenses)}`} icon="account_balance" tone="indigo" />
          <ColorfulStatCard label="Active Students" value={activeStudents.length} subtext={`Avg EN ${avgEnWpm} · UR ${avgUrWpm} WPM`} icon="groups" tone="blue" />
        </div>

        {/* Archive Selector + Export Actions */}
        <section className="bg-light-surface border border-light-outline-variant rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="flex flex-wrap items-center gap-2">
            {monthOptions.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMonth(m.id)}
                className={`min-h-[40px] px-4 rounded-lg font-label text-label-sm ${
                  selectedMonth === m.id
                    ? 'bg-midnight-navy text-pure-white'
                    : 'bg-mist border border-light-outline-variant text-midnight-navy'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant text-midnight-navy font-label text-label-sm inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">print</span>
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={() => void saveSnapshot()}
              disabled={snapshotSaving || ranked.length === 0 || (!isSuperAdmin && !session?.assignedBatchId)}
              className="min-h-[40px] px-4 rounded-lg bg-midnight-navy text-pure-white font-label text-label-sm inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">archive</span>
              <span>{snapshotSaving ? 'Saving…' : 'Save Snapshot'}</span>
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant text-midnight-navy font-label text-label-sm inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>Export CSV</span>
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-4 rounded-lg bg-inspire-teal text-midnight-navy font-label text-label-sm inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">chat</span>
              <span>WhatsApp Summary Draft</span>
            </a>
          </div>
          {snapshotMessage && <p role="status" className="w-full text-body-sm text-midnight-navy">{snapshotMessage}</p>}
        </section>

        {/* 14-Section Official Report Document */}
        <article className="bg-light-surface border border-light-outline-variant rounded-xl p-6 lg:p-8 flex flex-col gap-6">
          <header className="border-b border-light-outline-variant pb-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-label text-label-sm text-inspire-teal uppercase tracking-wider">
                The Inspire Business Academy • Sadiqabad
              </span>
              <h2 className="font-display text-headline-lg text-midnight-navy mt-1">
                {monthLabel} Monthly Operations & Academic Report
              </h2>
            </div>
            <div className="text-right font-body text-body-sm text-light-on-surface-variant">
              <div>Scope: {isSuperAdmin ? 'All 4 Batches' : `Batch ${session?.assignedBatchNumber ?? 1}`}</div>
              <div>Prepared for: Mr Adeel Bhatti</div>
            </div>
          </header>

          {/* Sections 1, 2, 3 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-mist border border-light-outline-variant">
              <h3 className="font-headline text-title-md text-midnight-navy">1. Fee Finance Summary</h3>
              <div className="mt-2 flex flex-col gap-1 text-body-sm">
                <div className="flex justify-between"><span>Expected Fees</span><strong className="tabular-nums">{formatPKR(expectedFees)}</strong></div>
                <div className="flex justify-between"><span>Collected ({monthLabel})</span><strong className="text-inspire-teal tabular-nums">{formatPKR(collectedTotal)}</strong></div>
                <div className="flex justify-between"><span>Remaining Receivable</span><strong className="text-warm-amber tabular-nums">{formatPKR(remainingFees)}</strong></div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-mist border border-light-outline-variant">
              <h3 className="font-headline text-title-md text-midnight-navy">2. Operating Expenses</h3>
              <div className="mt-2 flex flex-col gap-1 text-body-sm">
                <div className="flex justify-between"><span>Total Expenses</span><strong className="text-danger tabular-nums">{formatPKR(monthExpenses)}</strong></div>
                <div className="text-light-on-surface-variant mt-1">Tracked separately from student tuition receipts.</div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-soft-cream border border-light-outline-variant">
              <h3 className="font-headline text-title-md text-midnight-navy">3. Net Cash Position</h3>
              <div className="font-display text-headline-md text-midnight-navy tabular-nums mt-2">
                {formatPKR(netCashPosition)}
              </div>
              <div className="font-body text-body-sm text-light-on-surface-variant mt-1">
                Collected Fees minus Operating Expenses (cash-flow figure, not accounting profit).
              </div>
            </div>
          </div>

          {/* Sections 4–8 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-4 rounded-lg border border-light-outline-variant">
              <div className="font-label text-label-sm text-light-on-surface-variant">4. Student Movement</div>
              <div className="font-headline text-title-md text-midnight-navy mt-1 tabular-nums">
                {activeStudents.length} Active • {leftStudents.length} Left
              </div>
            </div>
            <div className="p-4 rounded-lg border border-light-outline-variant">
              <div className="font-label text-label-sm text-light-on-surface-variant">5. Attendance & Punctuality</div>
              <div className="font-headline text-title-md text-midnight-navy mt-1 tabular-nums">
                {attendance.filter((a) => visibleIds.has(a.studentId) && a.status === 'present').length} Verified Check-Ins
              </div>
            </div>
            <div className="p-4 rounded-lg border border-light-outline-variant">
              <div className="font-label text-label-sm text-light-on-surface-variant">6. Daily Tests</div>
              <div className="font-headline text-title-md text-midnight-navy mt-1 tabular-nums">
                {avgDailyTestPercent}% Avg MCQ Score
              </div>
            </div>
            <div className="p-4 rounded-lg border border-light-outline-variant">
              <div className="font-label text-label-sm text-light-on-surface-variant">7. Bilingual Typing</div>
              <div className="font-headline text-title-md text-midnight-navy mt-1 tabular-nums">
                {avgEnWpm} EN / {avgUrWpm} UR WPM
              </div>
            </div>
            <div className="p-4 rounded-lg border border-light-outline-variant">
              <div className="font-label text-label-sm text-light-on-surface-variant">8. Daily Diary</div>
              <div className="font-headline text-title-md text-midnight-navy mt-1 tabular-nums">
                {diaryEntries.filter((d) => visibleIds.has(d.studentId)).length} Entries Logged
              </div>
            </div>
          </div>

          {/* Sections 9–12 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="p-5 rounded-lg bg-mist border border-light-outline-variant">
              <h3 className="font-headline text-title-md text-midnight-navy mb-2">
                9. Students of the Week & 10. Student of the Month
              </h3>
              <p className="font-body text-body-sm text-midnight-navy">
                <strong>Student of the Month:</strong> {studentOfMonth ? `${studentOfMonth.student.fullName} — Unified Score ` : 'No verified student performance data for this period.'}
                {studentOfMonth && <span className="tabular-nums text-inspire-teal font-semibold">{studentOfMonth.score}%</span>}
              </p>
              <div className="mt-2 flex flex-col gap-1 text-body-sm text-light-on-surface-variant">
                {ranked.slice(0, 4).map((r) => (
                  <div key={r.student.id} className="flex justify-between">
                    <span>Batch {r.student.batchNumber}: {r.student.fullName}</span>
                    <span className="tabular-nums font-medium text-midnight-navy">{r.score}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-lg bg-mist border border-light-outline-variant">
              <h3 className="font-headline text-title-md text-midnight-navy mb-2">
                11. Batch Comparison & 12. Awards
              </h3>
              <div className="flex flex-col gap-1.5 text-body-sm">
                {BATCHES.filter((b) => isSuperAdmin || b.batchNumber === session?.assignedBatchNumber).map((b) => {
                  const count = activeStudents.filter((s) => s.batchNumber === b.batchNumber).length;
                  return (
                    <div key={b.id} className="flex justify-between">
                      <span>{b.label} ({b.displayWindow})</span>
                      <span className="font-medium text-midnight-navy tabular-nums">{count} active</span>
                    </div>
                  );
                })}
                <div className="pt-2 text-light-on-surface-variant">
                  Awards Highlight: Bilingual Typing Consistency & Zero-Late Attendance Recognition.
                </div>
              </div>
            </div>
          </div>

          {/* Sections 13 & 14 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-light-outline-variant text-body-sm">
            <div>
              <h3 className="font-headline text-title-md text-midnight-navy">13. Data Gaps & Quality Checks</h3>
              <ul className="mt-1 text-light-on-surface-variant list-disc pl-5">
                <li>Pending student portal activations: {pendingActivations}</li>
                <li>Pending daily diary reviews: {pendingDiariesCount}</li>
              </ul>
            </div>
            <div>
              <h3 className="font-headline text-title-md text-midnight-navy">14. Director Verification</h3>
              <p className="mt-1 text-light-on-surface-variant">
                Verified for The Inspire Business Academy (Sadiqabad) operational archive. Mon–Fri PKT schedule.
              </p>
            </div>
          </div>
        </article>
      </div>
    </AdminShell>
  );
};
