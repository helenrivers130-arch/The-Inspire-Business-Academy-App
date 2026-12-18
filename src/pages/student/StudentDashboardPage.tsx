import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ColorfulStatCard, TOP_BAR_GRADIENTS } from '../../components/ColorfulStatCard';
import { StudentShell } from '../../components/StudentShell';
import { useAcademy } from '../../context/AcademyContext';
import { BATCHES, formatPKR, getAcademyToday, getClassTimelineForBatch } from '../../lib/domain';
import {
  evaluateMasteryTierAndRoles,
  evaluateStudentCompositeMetrics,
  generateProactiveCoaching,
} from '../../lib/intelligence';

export const StudentDashboardPage: React.FC = () => {
  const {
    activeStudent,
    students,
    attendance,
    typingSessions,
    testAttempts,
    diaryEntries,
    payments,
    announcements,
    holidays,
    resources,
    wpmConfig,
  } = useAcademy();
  const student = activeStudent ?? students[0];
  const batch = BATCHES.find((b) => b.batchNumber === student.batchNumber) ?? BATCHES[0];
  const timeline = getClassTimelineForBatch(student.batchNumber);

  const todayAtt = attendance.find((a) => a.studentId === student.id && a.date === getAcademyToday());
  const isAbsentOrLeaveToday = todayAtt?.status === 'absent' || todayAtt?.status === 'leave';

  const evalMetrics = useMemo(
    () =>
      evaluateStudentCompositeMetrics({
        student,
        attendance,
        typingSessions,
        testAttempts,
        diaryEntries,
        holidays,
        wpmConfig,
      }),
    [student, attendance, typingSessions, testAttempts, diaryEntries, holidays, wpmConfig]
  );

  const mastery = useMemo(() => evaluateMasteryTierAndRoles(evalMetrics), [evalMetrics]);
  const coachingRecs = useMemo(
    () => generateProactiveCoaching({ student, typingSessions, testAttempts, resources }),
    [student, typingSessions, testAttempts, resources]
  );

  const myTyping = typingSessions.filter((s) => s.studentId === student.id);
  const latestWpm = myTyping[0]?.wpm ?? 0;

  const paidTotal = payments
    .filter((p) => p.studentId === student.id && !p.reversedAt)
    .reduce((sum, p) => sum + p.amount, 0);
  const remainingFee = Math.max(0, student.totalFee - paidTotal);

  const scopedAnnouncements = announcements
    .filter((a) => a.scope === 'academy' || a.batchNumber === student.batchNumber)
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.publishAt.localeCompare(a.publishAt));

  return (
    <StudentShell
      title={`Khush Aamdeed, ${student.fullName}`}
      subtitle={`${student.studentCode} • ${batch.label} • Aaj ki class aur progress ka khulasa`}
    >
      <div className="flex flex-col gap-3.5">
        {isAbsentOrLeaveToday && (
          <div className="p-3 rounded bg-soft-cream border border-warm-amber/60 flex items-start gap-2.5">
            <span className="material-symbols-outlined text-light-tertiary text-[20px] shrink-0" aria-hidden="true">
              event_busy
            </span>
            <div>
              <div className="font-headline text-title-sm text-midnight-navy">
                Pause-on-Absence Active ({todayAtt?.status === 'leave' ? 'Chutti Manzoor' : 'Aaj Ghair Hazir'})
              </div>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                Absent ya Leave par koi extra backlog nahi banta. Agli class mein wahin se shuru karein aur miss hua 35-minute lecture Learning Hub se dekhein.
              </p>
            </div>
          </div>
        )}

        {/* Class Window Notice + Mastery Tier Pill */}
        <div className="bg-gradient-to-r from-[#14213D] via-[#1E3261] to-[#0F766E] text-pure-white rounded-md p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-warm-amber text-[24px] shrink-0" aria-hidden="true">
              schedule
            </span>
            <div className="min-w-0">
              <div className="font-headline text-title-sm sm:text-title-md leading-tight">
                {batch.label} · Class Time: <span className="ltr-isolate">{batch.displayWindow}</span>
              </div>
              <div className="font-body text-[12px] text-pure-white/80">
                Class ke waqt ke ilawa Daily Typing aur Daily Test agli Mon–Fri class tak khud lock rehte hain.
              </div>
            </div>
          </div>
          <Link
            to="/student/progress"
            className="px-3.5 py-1.5 rounded-sm bg-[#0B1224]/35 backdrop-blur-xs border border-warm-amber/60 text-warm-amber font-label text-[12px] hover:bg-[#0B1224]/50 whitespace-nowrap transition-colors"
          >
            {mastery.tier} Tier · {evalMetrics.compositeScore}% Score
          </Link>
        </div>

        {/* 4 Colorful Gradient Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          <ColorfulStatCard
            label="Attendance"
            value={`${evalMetrics.attendanceConsistency}%`}
            subtext={`${evalMetrics.totalLateMinutes}m late · Read-only`}
            icon="calendar_month"
            tone="teal"
            to="/student/attendance"
          />
          <ColorfulStatCard
            label="Latest Typing"
            value={`${latestWpm} WPM`}
            subtext={myTyping[0] ? `${myTyping[0].accuracy}% accuracy · 12m` : 'Abhi session darj nahi'}
            icon="keyboard"
            tone="indigo"
            to="/student/daily-typing"
          />
          <ColorfulStatCard
            label="Daily Test Avg"
            value={`${evalMetrics.dailyTestAverage}%`}
            subtext="Answer key 7:00 PM PKT"
            icon="quiz"
            tone="blue"
            to="/student/daily-test"
          />
          <ColorfulStatCard
            label="Remaining Fee"
            value={formatPKR(remainingFee)}
            subtext={`Ada: ${formatPKR(paidTotal)} / ${formatPKR(student.totalFee)}`}
            icon="receipt_long"
            tone={remainingFee === 0 ? 'emerald' : 'amber'}
            to="/student/fees"
          />
        </div>

        {/* Personalized Coaching: Recommended Next Steps */}
        <section className="bg-light-surface border border-light-outline-variant rounded-md overflow-hidden shadow-xs">
          <div className={`h-1 bg-gradient-to-r ${TOP_BAR_GRADIENTS.indigo}`} />
          <div className="p-3.5 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-title-md text-midnight-navy leading-tight">
                Recommended Next Steps
              </h2>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                {mastery.actionableTip}
              </p>
            </div>
            <span className="font-label text-[11px] text-light-primary font-semibold tabular-nums">
              {mastery.progressToNextTier}% • Agla Tier: {mastery.nextTier ?? 'Max'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {coachingRecs.map((rec) => (
              <div
                key={rec.id}
                className="p-3 rounded bg-mist border border-light-outline-variant flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-label text-[10.5px] text-inspire-teal uppercase font-bold">{rec.category}</div>
                  <div className="font-headline text-title-sm text-midnight-navy mt-0.5 leading-snug">{rec.title}</div>
                  <p className="font-body text-[12px] text-light-on-surface-variant mt-0.5 line-clamp-2">
                    {rec.description}
                  </p>
                </div>
                <Link
                  to={rec.targetRoute}
                  className="min-h-[34px] px-3 rounded-sm bg-light-primary text-light-on-primary font-label text-[12px] inline-flex items-center shrink-0 hover:bg-midnight-navy transition-colors"
                >
                  Open
                </Link>
              </div>
            ))}
          </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Today's Class Timeline */}
          <section className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-md p-3.5">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div>
                <h2 className="font-headline text-title-md text-midnight-navy leading-tight">
                  Today's Class Timeline (2 Ghantay)
                </h2>
                <p className="font-body text-[11.5px] text-light-on-surface-variant">
                  Aaj ke session ki tarteeb is tarah hogi
                </p>
              </div>
              <span className="font-label text-[11px] text-light-on-surface-variant font-semibold">{batch.label}</span>
            </div>

            <div className="flex flex-col gap-2">
              {timeline.map((block, idx) => (
                <div
                  key={block.code}
                  className={`p-2.5 px-3 rounded border flex items-center justify-between gap-3 ${
                    idx === 0
                      ? 'bg-light-primary-container/50 border-light-primary'
                      : 'bg-mist border-light-outline-variant'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-midnight-navy text-pure-white font-label text-[12px] flex items-center justify-center tabular-nums shrink-0 font-bold">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-headline text-title-sm text-midnight-navy leading-tight truncate">
                        {block.label}
                      </div>
                      <div className="font-body text-[11.5px] text-light-on-surface-variant tabular-nums">
                        {block.durationMinutes} minutes {idx === 0 ? '• 12 min practice lazmi' : ''}
                      </div>
                    </div>
                  </div>
                  {block.route ? (
                    <Link
                      to={block.route}
                      className="min-h-[32px] px-3 rounded-sm bg-light-primary text-light-on-primary font-label text-[11.5px] inline-flex items-center hover:bg-midnight-navy transition-colors shrink-0"
                    >
                      Open
                    </Link>
                  ) : (
                    <Link
                      to="/student/learning"
                      className="font-label text-[11.5px] text-light-primary hover:underline shrink-0"
                    >
                      {block.code === 'lecture' ? 'Lecture Archive' : 'Class Session'}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Announcements & Quick Links */}
          <div className="lg:col-span-5 flex flex-col gap-3.5">
            <section className="bg-light-surface border border-light-outline-variant rounded-md p-3.5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-headline text-title-md text-midnight-navy">Announcements</h2>
                <Link to="/student/learning" className="font-label text-[11.5px] text-light-primary hover:underline">
                  All Notices
                </Link>
              </div>
              <div className="flex flex-col gap-2">
                {scopedAnnouncements.slice(0, 3).map((ann) => (
                  <div key={ann.id} className="p-2.5 rounded bg-soft-cream border border-light-outline-variant">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-label text-[12px] text-midnight-navy font-bold truncate">{ann.title}</div>
                      {ann.pinned && (
                        <span className="px-1.5 py-0.5 rounded-sm bg-warm-amber text-midnight-navy font-label text-[10px] shrink-0 font-bold">
                          PINNED
                        </span>
                      )}
                    </div>
                    <p className="font-body text-[12px] text-light-on-surface-variant mt-0.5 line-clamp-2">{ann.body}</p>
                    <div className="font-label text-[10.5px] text-light-on-surface-variant mt-1 tabular-nums">
                      {ann.publishAt}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-light-surface border border-light-outline-variant rounded-md p-3.5">
              <h2 className="font-headline text-title-md text-midnight-navy mb-2">Quick Links</h2>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/student/daily-typing"
                  className="min-h-[38px] px-2.5 rounded-sm bg-light-primary text-light-on-primary font-label text-[12px] flex items-center justify-center gap-1.5 hover:bg-midnight-navy transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">keyboard</span>
                  <span>Daily Typing</span>
                </Link>
                <Link
                  to="/student/learning"
                  className="min-h-[38px] px-2.5 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-[12px] flex items-center justify-center gap-1.5 hover:bg-mist transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">menu_book</span>
                  <span>Learning Hub</span>
                </Link>
                <Link
                  to="/student/fees"
                  className="min-h-[38px] px-2.5 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-[12px] flex items-center justify-center gap-1.5 hover:bg-mist transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">receipt_long</span>
                  <span>Fee Ledger</span>
                </Link>
                <Link
                  to="/student/progress"
                  className="min-h-[38px] px-2.5 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-[12px] flex items-center justify-center gap-1.5 hover:bg-mist transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">emoji_events</span>
                  <span>Badges &amp; Rank</span>
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudentShell>
  );
};
