import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ColorfulStatCard, type StatCardTone } from '../../components/ColorfulStatCard';
import { PrintableBadgeModal } from '../../components/PrintableBadgeModal';
import { PrintableCertificateModal } from '../../components/PrintableCertificateModal';
import { StudentShell } from '../../components/StudentShell';
import { useAcademy } from '../../context/AcademyContext';
import { BATCHES } from '../../lib/domain';
import {
  compareEvaluationsWithTieBreaker,
  evaluateMasteryTierAndRoles,
  evaluateStudentCompositeMetrics,
  evaluateSyllabusNodeStatus,
  evaluateTypingMilestones,
  generateProactiveCoaching,
} from '../../lib/intelligence';
import type { SyllabusNode } from '../../types/academy';

type TimeframeKey = 'all' | 'monthly' | 'weekly';

type BadgeModalState = {
  title: string;
  subtitle?: string;
  criteria?: string;
  icon?: string;
  tierLabel?: string;
  badgeCode?: string;
  issuedAt?: string;
  unlocked?: boolean;
  progressPercent?: number;
  accent?: 'gold' | 'teal' | 'indigo';
};

export const StudentProgressPage: React.FC = () => {
  const {
    activeStudent,
    students,
    typingSessions,
    testAttempts,
    diaryEntries,
    attendance,
    holidays,
    wpmConfig,
    certificates,
    studentBadges,
    syllabusNodes,
    lectureArchive,
    resources,
    portfolioProjects,
  } = useAcademy();
  const student = activeStudent ?? students[0];
  const [scope, setScope] = useState<'batch' | 'academy'>('batch');
  const [timeframe, setTimeframe] = useState<TimeframeKey>('all');
  const [activeTopicNode, setActiveTopicNode] = useState<SyllabusNode | null>(null);
  const [selectedBadgeModal, setSelectedBadgeModal] = useState<BadgeModalState | null>(null);
  const [selectedCertModal, setSelectedCertModal] = useState<{
    credentialTitle: string;
    certificateNumber?: string;
    verificationNonce?: string;
    metricsSummary?: string;
    issuedAt?: string;
  } | null>(null);

  const filterByTimeframe = <T extends { date?: string; submittedAt?: string }>(items: T[]): T[] => {
    if (timeframe === 'all') return items;
    const today = getAcademyToday();
    const cutoffDate = new Date(today + 'T12:00:00+05:00');
    cutoffDate.setDate(cutoffDate.getDate() - (timeframe === 'weekly' ? 6 : 29));
    const cutoff = cutoffDate.toISOString().slice(0, 10);
    return items.filter((item) => {
      const d = item.date ?? (item.submittedAt ? item.submittedAt.slice(0, 10) : today);
      return d >= cutoff;
    });
  };

  const scopedTyping = useMemo(() => filterByTimeframe(typingSessions), [typingSessions, timeframe]);
  const scopedTests = useMemo(() => filterByTimeframe(testAttempts), [testAttempts, timeframe]);
  const scopedDiaries = useMemo(() => filterByTimeframe(diaryEntries), [diaryEntries, timeframe]);
  const scopedAtt = useMemo(() => filterByTimeframe(attendance), [attendance, timeframe]);

  const computeFor = (stu: typeof student) =>
    evaluateStudentCompositeMetrics({
      student: stu,
      attendance: scopedAtt,
      typingSessions: scopedTyping,
      testAttempts: scopedTests,
      diaryEntries: scopedDiaries,
      holidays,
      wpmConfig,
    });

  const myMetrics = useMemo(
    () => computeFor(student),
    [student, scopedAtt, scopedTyping, scopedTests, scopedDiaries, holidays, wpmConfig]
  );
  const mastery = useMemo(() => evaluateMasteryTierAndRoles(myMetrics), [myMetrics]);

  const rankedPeers = useMemo(() => {
    const activePeers = students.filter(
      (s) => s.status === 'active' && (scope === 'academy' || s.batchNumber === student.batchNumber)
    );
    return activePeers
      .map((s) => ({
        student: s,
        metrics: computeFor(s),
      }))
      .sort((a, b) => compareEvaluationsWithTieBreaker(a.metrics, b.metrics));
  }, [students, scope, student.batchNumber, scopedTyping, scopedTests, scopedDiaries, scopedAtt, holidays, wpmConfig]);

  const myRank = rankedPeers.findIndex((r) => r.student.id === student.id) + 1;
  const batch = BATCHES.find((b) => b.batchNumber === student.batchNumber) ?? BATCHES[0];
  const myCerts = certificates.filter((c) => c.studentId === student.id);
  const myBadges = studentBadges.filter((b) => b.studentId === student.id);
  const typingMilestones = evaluateTypingMilestones(myMetrics.completedTypingCount);
  const todayAtt = attendance.find((a) => a.studentId === student.id && a.date === '2026-12-18');
  const coachingRecs = useMemo(
    () => generateProactiveCoaching({ student, typingSessions, testAttempts, resources }),
    [student, typingSessions, testAttempts, resources]
  );

  const orderedNodes = useMemo(
    () => [...syllabusNodes].filter((n) => !n.archived).sort((a, b) => a.order - b.order),
    [syllabusNodes]
  );

  const nodeStatuses = useMemo(() => {
    const result: Record<string, ReturnType<typeof evaluateSyllabusNodeStatus>> = {};
    let prevDone = true;
    for (const node of orderedNodes) {
      const st = evaluateSyllabusNodeStatus({
        node,
        prevNodeCompleted: prevDone,
        student,
        evalMetrics: myMetrics,
        portfolioProjects,
        todayAttendanceStatus: todayAtt?.status,
      });
      result[node.id] = st;
      prevDone = st === 'Completed';
    }
    return result;
  }, [orderedNodes, student, myMetrics, portfolioProjects, todayAtt?.status]);

  const completedNodesCount = Object.values(nodeStatuses).filter((s) => s === 'Completed').length;
  const roadmapPct =
    orderedNodes.length > 0 ? Math.round((completedNodesCount / orderedNodes.length) * 100) : 0;

  const handleExportRoadmapCsv = () => {
    const rows = [
      ['Order', 'Phase', 'Module', 'Topic Title', 'Estimated Days', 'Status'].join(','),
      ...orderedNodes.map((n) =>
        [
          n.order,
          `"${n.phaseLabel}"`,
          `"${n.moduleName}"`,
          `"${n.title}"`,
          n.estimatedDays,
          `"${nodeStatuses[n.id]}"`,
        ].join(',')
      ),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `syllabus-roadmap-${student.studentCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getRoleAccent = (idx: number): 'gold' | 'teal' | 'indigo' => {
    if (idx % 3 === 0) return 'gold';
    if (idx % 3 === 1) return 'teal';
    return 'indigo';
  };

  return (
    <StudentShell
      title="Progress, Mastery Tiers & Syllabus Roadmap"
      subtitle={`${student.studentCode} • ${batch.label} • Apni karkardagi aur printable badges dekhein`}
    >
      <div className="flex flex-col gap-3.5">
        {/* Top Banner (Vibrant Gradient) */}
        <section className="bg-gradient-to-r from-[#14213D] via-[#243A6B] to-[#0F766E] text-pure-white rounded-md p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="min-w-0">
            <span className="font-label text-[11px] text-warm-amber uppercase tracking-wide">
              Unified Ranking Score (100-Point Formula)
            </span>
            <div className="font-display text-title-lg sm:text-headline-md text-pure-white tabular-nums mt-0.5 leading-tight">
              {myMetrics.compositeScore}% • Rank #{myRank || 1} ({scope === 'batch' ? batch.label : 'All 4 Batches'})
            </div>
            <p className="font-body text-[12px] text-dark-on-surface-variant mt-0.5">
              35% Typing + 30% Daily Tests (bina integrity flag) + 10% Diary + 15% Hazri + 10% Waqt ki Pabandi.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <select
              aria-label="Leaderboard timeframe filter"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as TimeframeKey)}
              className="min-h-[34px] px-2.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-pure-white font-label text-[11px]"
            >
              <option value="all">All-Time</option>
              <option value="monthly">Is Maah (This Month)</option>
              <option value="weekly">Is Haftay (This Week)</option>
            </select>
            <button
              type="button"
              onClick={() => setScope('batch')}
              className={`min-h-[34px] px-3 rounded-sm font-label text-[11px] ${
                scope === 'batch'
                  ? 'bg-warm-amber text-midnight-navy font-bold'
                  : 'border border-dark-outline-variant text-pure-white'
              }`}
            >
              My Batch
            </button>
            <button
              type="button"
              onClick={() => setScope('academy')}
              className={`min-h-[34px] px-3 rounded-sm font-label text-[11px] ${
                scope === 'academy'
                  ? 'bg-warm-amber text-midnight-navy font-bold'
                  : 'border border-dark-outline-variant text-pure-white'
              }`}
            >
              Entire Academy
            </button>
            <button
              type="button"
              onClick={() =>
                setSelectedCertModal({
                  credentialTitle: 'Certificate of Digital Mastery',
                  certificateNumber: myCerts[0]?.certificateNumber,
                  verificationNonce: myCerts[0]?.verificationNonce,
                  metricsSummary: `${myMetrics.compositeScore}% Composite Score • ${mastery.tier} Tier • ${myMetrics.avgEnWpm} WPM EN / ${myMetrics.avgUrWpm} WPM UR`,
                })
              }
              className="min-h-[34px] px-3 rounded-sm bg-inspire-teal text-midnight-navy font-label text-[11px] font-bold inline-flex items-center gap-1 hover:bg-inspire-teal/90 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]">workspace_premium</span>
              <span>Certificate Preview</span>
            </button>
          </div>
        </section>

        {/* Component Score Breakdown — Colorful 6-card row */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {(
            [
              { label: 'EN Typing (17.5%)', value: `${myMetrics.englishTypingScore}%`, note: `${myMetrics.avgEnWpm} WPM avg`, icon: 'keyboard', tone: 'indigo' },
              { label: 'UR Typing (17.5%)', value: `${myMetrics.urduTypingScore}%`, note: `${myMetrics.avgUrWpm} WPM avg`, icon: 'translate', tone: 'violet' },
              { label: 'Daily Tests (30%)', value: `${myMetrics.dailyTestAverage}%`, note: `${myMetrics.integrityViolationsCount} flags`, icon: 'quiz', tone: 'blue' },
              { label: 'Daily Diary (10%)', value: `${myMetrics.diaryCompletionRate}%`, note: `${myMetrics.validDiaryCount} uploads`, icon: 'edit_note', tone: 'amber' },
              { label: 'Attendance (15%)', value: `${myMetrics.attendanceConsistency}%`, note: `${myMetrics.presentDays}P/${myMetrics.absentDays}A/${myMetrics.leaveDays}L`, icon: 'fact_check', tone: 'teal' },
              { label: 'Punctuality (10%)', value: `${myMetrics.punctualityScore}%`, note: `${myMetrics.totalLateMinutes}m late`, icon: 'schedule', tone: 'emerald' },
            ] as { label: string; value: string; note: string; icon: string; tone: StatCardTone }[]
          ).map((item) => (
            <ColorfulStatCard
              key={item.label}
              label={item.label}
              value={item.value}
              subtext={item.note}
              icon={item.icon}
              tone={item.tone}
              compact
            />
          ))}
        </section>

        {/* Mastery Tier + Printable Achievement Badges */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <div className="lg:col-span-4 bg-light-surface border border-light-outline-variant rounded-md p-3.5 flex flex-col justify-between gap-2.5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[11px] text-light-primary uppercase font-bold">Holistic Mastery Tier</span>
                <span className="px-2 py-0.5 rounded-sm bg-midnight-navy text-warm-amber font-label text-[11px] font-bold">
                  {mastery.tier} Tier
                </span>
              </div>
              <div className="font-display text-2xl text-midnight-navy tabular-nums font-extrabold mt-1 leading-tight">
                {myMetrics.compositeScore}% Index
              </div>
              <p className="font-body text-[12px] text-light-on-surface-variant mt-1 leading-snug">
                {mastery.actionableTip}
              </p>
            </div>
            <div>
              <div className="flex justify-between font-label text-[11px] text-midnight-navy mb-1 tabular-nums">
                <span>Agla level: {mastery.nextTier ?? 'Platinum Max'}</span>
                <span>{mastery.progressToNextTier}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-mist overflow-hidden">
                <div
                  className="h-full bg-inspire-teal rounded-full transition-all"
                  style={{ width: `${mastery.progressToNextTier}%` }}
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 bg-light-surface border border-light-outline-variant rounded-md p-3.5 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-title-md text-midnight-navy leading-tight">
                  Achievement Badges (Print Ready)
                </h2>
                <p className="font-body text-[11.5px] text-light-on-surface-variant">
                  Kisi bhi badge par click kar ke khoobsoorat color print nikaalein
                </p>
              </div>
              <span className="font-label text-[11px] text-light-primary font-semibold tabular-nums">
                {mastery.roleBadges.filter((b) => b.unlocked).length} / {mastery.roleBadges.length} Unlocked
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {mastery.roleBadges.map((rb, idx) => {
                const accent = getRoleAccent(idx);
                const borderCls = rb.unlocked
                  ? accent === 'gold'
                    ? 'border-warm-amber bg-[#FFFBEB]'
                    : accent === 'teal'
                    ? 'border-inspire-teal bg-[#F0FDFA]'
                    : 'border-royal-indigo bg-[#EEF2FF]'
                  : 'border-light-outline-variant bg-mist/70';
                const medallionCls = rb.unlocked
                  ? accent === 'gold'
                    ? 'bg-midnight-navy text-warm-amber border-warm-amber'
                    : accent === 'teal'
                    ? 'bg-[#134E4A] text-inspire-teal border-inspire-teal'
                    : 'bg-midnight-navy text-[#98A5FF] border-royal-indigo'
                  : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant';
                return (
                  <button
                    key={rb.id}
                    type="button"
                    onClick={() =>
                      setSelectedBadgeModal({
                        title: rb.title,
                        subtitle: 'Performance Role Achievement Badge',
                        criteria: rb.criteria,
                        icon: rb.icon,
                        tierLabel: `${mastery.tier} Honor`,
                        unlocked: rb.unlocked,
                        progressPercent: rb.progressPercent,
                        accent,
                      })
                    }
                    className={`text-left p-2.5 rounded border-2 flex items-start gap-2.5 hover:shadow-sm transition-all cursor-pointer ${borderCls}`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 shadow-xs ${medallionCls}`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{rb.icon}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-label text-[12px] font-bold text-midnight-navy truncate">
                          {rb.title}
                        </span>
                        <span
                          className={`font-label text-[10px] px-1.5 py-0.5 rounded-sm shrink-0 font-bold ${
                            rb.unlocked ? 'bg-success text-pure-white' : 'bg-light-surface text-light-on-surface-variant'
                          }`}
                        >
                          {rb.unlocked ? 'Unlocked' : `${rb.progressPercent}%`}
                        </span>
                      </div>
                      <div className="font-body text-[11px] text-light-on-surface-variant leading-snug line-clamp-2 mt-0.5">
                        {rb.criteria}
                      </div>
                      <div className="font-label text-[10px] text-light-primary font-semibold mt-1 inline-flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[12px]">print</span>
                        <span>Print Badge</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Top-3 Podium + Unified Leaderboard & Milestone Badges/Certificates */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <section className="lg:col-span-8 bg-light-surface border border-light-outline-variant rounded-md overflow-hidden flex flex-col">
            <div className="px-3.5 py-2.5 border-b border-light-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-title-md text-midnight-navy">
                {scope === 'batch' ? `${batch.label} Leaderboard` : 'Academy-Wide Leaderboard'}
              </h2>
              <span className="font-label text-[11px] text-light-on-surface-variant">
                {rankedPeers.length} Active Students ({timeframe})
              </span>
            </div>

            {rankedPeers.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 bg-mist border-b border-light-outline-variant">
                {rankedPeers.slice(0, 3).map((row, idx) => {
                  const isMe = row.student.id === student.id;
                  const displayName =
                    isMe || row.student.publicShowcaseConsent
                      ? row.student.fullName
                      : `Scholar #${row.student.studentCode.slice(-3)}`;
                  return (
                    <div
                      key={row.student.id}
                      className={`p-2.5 rounded border ${
                        idx === 0 ? 'bg-soft-cream border-warm-amber' : 'bg-light-surface border-light-outline-variant'
                      }`}
                    >
                      <div className="font-label text-[11px] text-light-primary tabular-nums font-semibold">
                        #{idx + 1} Podium • Batch {row.student.batchNumber}
                      </div>
                      <div className="font-headline text-title-sm text-midnight-navy mt-0.5 truncate">
                        {displayName} {isMe ? '(Aap)' : ''}
                      </div>
                      <div className="font-display text-xl text-inspire-teal tabular-nums font-bold">
                        {row.metrics.compositeScore}%
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-mist border-b border-light-outline-variant font-label text-[11px] text-light-on-surface-variant">
                    <th className="py-2 px-3">Rank</th>
                    <th className="py-2 px-3">Student</th>
                    <th className="py-2 px-3">Batch</th>
                    <th className="py-2 px-3">Typing (35%)</th>
                    <th className="py-2 px-3">Tests (30%)</th>
                    <th className="py-2 px-3">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant font-body text-[12.5px]">
                  {rankedPeers.map((row, idx) => {
                    const isMe = row.student.id === student.id;
                    const displayName =
                      isMe || row.student.publicShowcaseConsent
                        ? row.student.fullName
                        : `Scholar #${row.student.studentCode.slice(-3)}`;
                    return (
                      <tr key={row.student.id} className={isMe ? 'bg-soft-cream' : ''}>
                        <td className="py-2 px-3 font-headline text-title-sm text-midnight-navy tabular-nums">
                          #{idx + 1}
                        </td>
                        <td className="py-2 px-3 font-medium text-midnight-navy">
                          {displayName} {isMe ? '(Aap)' : ''}
                        </td>
                        <td className="py-2 px-3 tabular-nums">Batch {row.student.batchNumber}</td>
                        <td className="py-2 px-3 tabular-nums">{row.metrics.unifiedTypingScore}%</td>
                        <td className="py-2 px-3 tabular-nums">{row.metrics.dailyTestAverage}%</td>
                        <td className="py-2 px-3 font-headline text-title-sm text-inspire-teal tabular-nums font-bold">
                          {row.metrics.compositeScore}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Typing Milestones Badges & Digital Certificates Gallery */}
          <section className="lg:col-span-4 bg-light-surface border border-light-outline-variant rounded-md p-3.5 flex flex-col gap-2.5">
            <div>
              <h2 className="font-headline text-title-md text-midnight-navy leading-tight">
                Milestone Badges &amp; Certificates
              </h2>
              <p className="font-body text-[11.5px] text-light-on-surface-variant">
                Har 10 lessons par printable badge aur official certificate milta hai
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              {typingMilestones.milestones.slice(0, 3).map((m, idx) => (
                <button
                  key={m.level}
                  type="button"
                  onClick={() =>
                    setSelectedBadgeModal({
                      title: m.title,
                      subtitle: 'Typing Lesson Milestone Badge',
                      criteria: `${m.requiredLessons} typing lessons mukammal karnay ka shandaar record (Mojooda: ${m.progressLessons}/${m.requiredLessons}).`,
                      icon: 'military_tech',
                      tierLabel: `Level ${m.level}`,
                      unlocked: m.unlocked,
                      progressPercent: Math.min(100, Math.round((m.progressLessons / m.requiredLessons) * 100)),
                      accent: getRoleAccent(idx),
                    })
                  }
                  className="p-2 rounded border border-light-outline-variant bg-mist flex items-center justify-between text-[12px] font-label cursor-pointer hover:border-warm-amber transition-colors text-left"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-midnight-navy text-warm-amber flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[15px]">military_tech</span>
                    </span>
                    <span className="text-midnight-navy font-semibold truncate">{m.title}</span>
                  </div>
                  <span className={`shrink-0 ml-2 text-[11px] ${m.unlocked ? 'text-success font-bold' : 'text-light-on-surface-variant tabular-nums'}`}>
                    {m.unlocked ? 'Print Badge' : `${m.progressLessons}/${m.requiredLessons}`}
                  </span>
                </button>
              ))}
            </div>

            <div className="border-t border-light-outline-variant pt-2.5 flex flex-col gap-1.5">
              <div className="font-label text-[11px] text-midnight-navy uppercase font-bold">
                Earned Badges ({myBadges.length})
              </div>
              {myBadges.length === 0 && (
                <p className="font-body text-[11.5px] text-light-on-surface-variant">
                  Abhi koi extra academy badge assign nahi hua.
                </p>
              )}
              {myBadges.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() =>
                    setSelectedBadgeModal({
                      title: b.title,
                      subtitle: 'Academy Honor Badge',
                      criteria: b.description,
                      icon: 'award_star',
                      tierLabel: 'Verified Award',
                      issuedAt: b.awardedAt ?? '2026-12-18',
                      unlocked: true,
                      progressPercent: 100,
                      accent: getRoleAccent(idx),
                    })
                  }
                  className="text-left p-2 rounded border border-warm-amber/60 bg-soft-cream cursor-pointer hover:border-warm-amber transition-colors"
                >
                  <div className="font-label text-[12px] text-midnight-navy font-bold flex items-center justify-between gap-1.5">
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="material-symbols-outlined text-[16px] text-warm-amber">award_star</span>
                      <span className="truncate">{b.title}</span>
                    </span>
                    <span className="text-[10px] text-light-primary shrink-0">Print</span>
                  </div>
                  <p className="font-body text-[11px] text-light-on-surface-variant mt-0.5 line-clamp-2">{b.description}</p>
                </button>
              ))}
            </div>

            <div className="border-t border-light-outline-variant pt-2.5 flex flex-col gap-1.5">
              <div className="font-label text-[11px] text-midnight-navy uppercase font-bold">
                Issued Certificates ({myCerts.length})
              </div>
              {myCerts.map((cert) => (
                <div key={cert.id} className="p-2.5 rounded bg-soft-cream border border-warm-amber/60 flex flex-col gap-1">
                  <div className="font-label text-[12px] text-midnight-navy font-bold">{cert.credentialTitle}</div>
                  <div className="font-mono text-[10.5px] text-light-on-surface-variant ltr-isolate">
                    ID: {cert.certificateNumber} • {cert.verificationNonce ? 'Verification code available' : 'Use the code on your originally issued certificate'}
                  </div>
                  <div className="flex justify-between items-center pt-0.5">
                    <span className="font-label text-[11px] text-inspire-teal">{cert.issuedAt}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCertModal({
                          credentialTitle: cert.credentialTitle,
                          certificateNumber: cert.certificateNumber,
                          verificationNonce: cert.verificationNonce,
                          metricsSummary: cert.metricsSummary,
                          issuedAt: cert.issuedAt,
                        })
                      }
                      disabled={!cert.verificationNonce}
                      className="font-label text-[11px] text-light-primary hover:underline font-bold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <span className="material-symbols-outlined text-[14px]">print</span>
                      <span>Print Certificate</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Interactive Student Syllabus Roadmap */}
        <section className="bg-light-surface border border-light-outline-variant rounded-md p-3.5 sm:p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-2.5">
            <div>
              <span className="font-label text-[11px] text-light-primary font-semibold">
                24/7 Interactive Curriculum Roadmap
              </span>
              <h2 className="font-headline text-title-md sm:text-title-lg text-midnight-navy mt-0.5">
                Student Syllabus Roadmap ({completedNodesCount} / {orderedNodes.length} Modules Mukammal • {roadmapPct}%)
              </h2>
            </div>
            <div className="flex flex-wrap gap-2 no-print">
              <button
                type="button"
                onClick={handleExportRoadmapCsv}
                className="min-h-[34px] px-3 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-[11px] hover:bg-mist"
              >
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[34px] px-3 rounded-sm bg-midnight-navy text-pure-white font-label text-[11px]"
              >
                Print PDF Roadmap
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {orderedNodes.map((node) => {
              const st = nodeStatuses[node.id];
              const badgeCls =
                st === 'Completed'
                  ? 'bg-success-soft text-success'
                  : st === 'Paused (Absent/Leave)'
                  ? 'bg-soft-cream text-light-tertiary border border-warm-amber/50'
                  : st === 'Locked'
                  ? 'bg-mist text-light-on-surface-variant'
                  : 'bg-light-primary-container text-light-primary';
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setActiveTopicNode(node)}
                  className="text-left p-3 rounded bg-mist border border-light-outline-variant hover:border-light-primary transition-colors flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-label text-[11px] text-light-primary truncate">
                      {node.phaseLabel} • {node.moduleName}
                    </span>
                    <span className={`px-2 py-0.5 rounded-sm font-label text-[10px] shrink-0 ${badgeCls}`}>
                      {st}
                    </span>
                  </div>
                  <div className="font-headline text-title-sm text-midnight-navy leading-snug">{node.title}</div>
                  <div className="font-body text-[11.5px] text-light-on-surface-variant line-clamp-2">
                    {node.subTopics.join(' • ')}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Topic Drawer Modal */}
        {activeTopicNode && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-midnight-navy/70 flex items-center justify-center p-4"
          >
            <div className="bg-light-surface border border-light-outline-variant rounded-md max-w-2xl w-full p-5 flex flex-col gap-3 max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-3 border-b border-light-outline-variant pb-2.5">
                <div>
                  <span className="font-label text-[11px] text-inspire-teal font-semibold">
                    {activeTopicNode.phaseLabel} • {nodeStatuses[activeTopicNode.id]}
                  </span>
                  <h3 className="font-headline text-title-lg text-midnight-navy mt-0.5">
                    {activeTopicNode.moduleName} — {activeTopicNode.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTopicNode(null)}
                  className="min-h-[34px] px-3 rounded-sm border border-light-outline-variant font-label text-[12px]"
                >
                  Close
                </button>
              </div>

              <div className="p-3.5 rounded bg-mist border border-light-outline-variant">
                <div className="font-label text-[12px] text-midnight-navy mb-1.5 font-bold">
                  Checkpoint ki Sharaait (Unlock Criteria)
                </div>
                <ul className="text-[12.5px] text-light-on-surface-variant flex flex-col gap-1">
                  {activeTopicNode.checkpointRule.minTestPercent && (
                    <li>
                      • Kam az kam Daily Test Average: <strong>{activeTopicNode.checkpointRule.minTestPercent}%</strong> (Aap ka:{' '}
                      {myMetrics.dailyTestAverage}%)
                    </li>
                  )}
                  {activeTopicNode.checkpointRule.minTypingWpmEn && (
                    <li>
                      • Kam az kam English Speed: <strong>{activeTopicNode.checkpointRule.minTypingWpmEn} WPM</strong> (Aap ki:{' '}
                      {myMetrics.avgEnWpm} WPM)
                    </li>
                  )}
                  {activeTopicNode.checkpointRule.minTypingWpmUr && (
                    <li>
                      • Kam az kam Urdu Speed: <strong>{activeTopicNode.checkpointRule.minTypingWpmUr} WPM</strong> (Aap ki:{' '}
                      {myMetrics.avgUrWpm} WPM)
                    </li>
                  )}
                  {activeTopicNode.checkpointRule.requirePortfolioDeliverable && (
                    <li>
                      • Portfolio Project Upload zaroori hai ({portfolioProjects.filter((p) => p.studentId === student.id).length} uploaded)
                    </li>
                  )}
                  {activeTopicNode.checkpointRule.requireManualAdminSignOff && (
                    <li>
                      • Admin Sign-Off:{' '}
                      <strong>
                        {activeTopicNode.signedOffStudentIds.includes(student.id) ? 'Approved' : 'Jaanch jaari hai'}
                      </strong>
                    </li>
                  )}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Link
                  to="/student/learning"
                  className="p-3 rounded border border-light-outline-variant hover:bg-mist flex flex-col gap-0.5"
                >
                  <span className="font-label text-[12px] text-light-primary font-bold">Learning Hub Archive</span>
                  <span className="font-body text-[12px] text-midnight-navy">
                    {lectureArchive.find((l) => l.syllabusTopicId === activeTopicNode.id || l.moduleCode === activeTopicNode.moduleCode)?.title ??
                      'Lecture recordings aur notes dekhein'}
                  </span>
                </Link>
                <Link
                  to="/student/daily-diary"
                  className="p-3 rounded border border-light-outline-variant hover:bg-mist flex flex-col gap-0.5"
                >
                  <span className="font-label text-[12px] text-inspire-teal font-bold">Daily Diary &amp; Practice</span>
                  <span className="font-body text-[12px] text-midnight-navy">
                    {coachingRecs[0]?.title ?? 'Daily Diary aur practice open karein'}
                  </span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Gorgeous Printable Achievement Badge Modal */}
        {selectedBadgeModal && (
          <PrintableBadgeModal
            student={student}
            title={selectedBadgeModal.title}
            subtitle={selectedBadgeModal.subtitle}
            criteria={selectedBadgeModal.criteria}
            icon={selectedBadgeModal.icon}
            tierLabel={selectedBadgeModal.tierLabel}
            badgeCode={selectedBadgeModal.badgeCode}
            issuedAt={selectedBadgeModal.issuedAt}
            unlocked={selectedBadgeModal.unlocked}
            progressPercent={selectedBadgeModal.progressPercent}
            accent={selectedBadgeModal.accent}
            onClose={() => setSelectedBadgeModal(null)}
          />
        )}

        {/* Official Printable Certificate Modal */}
        {selectedCertModal && (
          <PrintableCertificateModal
            student={student}
            credentialTitle={selectedCertModal.credentialTitle}
            certificateNumber={selectedCertModal.certificateNumber}
            verificationNonce={selectedCertModal.verificationNonce}
            metricsSummary={selectedCertModal.metricsSummary}
            issuedAt={selectedCertModal.issuedAt}
            onClose={() => setSelectedCertModal(null)}
          />
        )}
      </div>
    </StudentShell>
  );
};
