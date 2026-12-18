import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { StudentShell } from '../../components/StudentShell';
import { TypingEngine, type TypingMetricsSnapshot } from '../../components/TypingEngine';
import { useAcademy } from '../../context/AcademyContext';
import {
  DAILY_TYPING_MIN_ACTIVE_SECONDS,
  DAILY_TYPING_SLOT_SECONDS,
  getDailyTypingLanguage,
  isDailyTypingComplete,
} from '../../lib/domain';
import { checkTypingSlotStartEligibility, evaluateTypingMilestones } from '../../lib/intelligence';

type TabKey = 'today' | 'lessons' | 'history';
type SlotStatePreview = 'active' | 'ready' | 'minimum' | 'under12' | 'late_locked' | 'locked' | 'completed';

export const StudentDailyTypingPage: React.FC = () => {
  const {
    activeStudent,
    students,
    typingLessons,
    typingSessions,
    attendance,
    certificates,
    wpmConfig,
    recordTypingSession,
  } = useAcademy();
  const student = activeStudent ?? students[0];
  const [tab, setTab] = useState<TabKey>('today');
  const [slotState, setSlotState] = useState<SlotStatePreview>('active');
  const [liveActiveSec, setLiveActiveSec] = useState(580);
  const [unlockedLevelModal, setUnlockedLevelModal] = useState<{
    levelTitle: string;
    wpm: number;
    accuracy: number;
    certNumber: string;
  } | null>(null);

  const instructionalDayIndex = 7;
  const todaysLanguage = getDailyTypingLanguage(instructionalDayIndex);
  const currentLesson = typingLessons.find((l) => l.lessonNumber === 7) ?? typingLessons[0];

  const todayAtt = attendance.find((a) => a.studentId === student.id && a.date === '2026-12-18');
  const isAbsentOrLeaveToday = todayAtt?.status === 'absent' || todayAtt?.status === 'leave';

  const slotEligibility = checkTypingSlotStartEligibility(slotState === 'late_locked' ? 600 : 1080);

  const mySessions = typingSessions.filter((s) => s.studentId === student.id);
  const validCompletedCount = mySessions.filter((s) => s.status === 'completed' && s.activeSeconds >= 720).length;
  const milestoneSummary = evaluateTypingMilestones(validCompletedCount);
  const thresholdPct = Math.min(100, Math.round((liveActiveSec / DAILY_TYPING_MIN_ACTIVE_SECONDS) * 100));
  const slotPct = Math.min(100, Math.round((liveActiveSec / DAILY_TYPING_SLOT_SECONDS) * 100));
  const minBenchmarkWpm = todaysLanguage === 'en' ? wpmConfig.enMinWpm : wpmConfig.urMinWpm;

  const handleComplete = (metrics: TypingMetricsSnapshot) => {
    const verifiedActive = Math.max(liveActiveSec, metrics.activeSeconds);
    const complete = isDailyTypingComplete(verifiedActive);
    const prevCertCount = certificates.filter((c) => c.studentId === student.id).length;
    recordTypingSession({
      studentId: student.id,
      batchId: student.batchId,
      lessonNumber: currentLesson.lessonNumber,
      language: todaysLanguage,
      date: '2026-12-18',
      activeSeconds: verifiedActive,
      tabFocusSeconds: metrics.activeSeconds,
      status: complete ? 'completed' : 'incomplete',
      wpm: metrics.wpm,
      accuracy: metrics.accuracy,
      errors: metrics.errors,
      weakKeys: metrics.weakKeys,
      weakFingers: metrics.weakFingers,
      layoutConfusionCount: metrics.layoutConfusionCount,
    });
    setSlotState(complete ? 'completed' : 'under12');

    const nextValidCount = complete ? validCompletedCount + 1 : validCompletedCount;
    const nextMilestones = evaluateTypingMilestones(nextValidCount);
    if (complete && nextMilestones.currentLevel > milestoneSummary.currentLevel) {
      const top = nextMilestones.milestones.filter((m) => m.unlocked).slice(-1)[0];
      setUnlockedLevelModal({
        levelTitle: top?.title ?? 'Typing Level Milestone',
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
        certNumber: `IBA-TYP-L${top?.level ?? 1}-${student.studentCode.slice(-3)}`,
      });
    } else if (complete && nextValidCount >= 10 && prevCertCount === 0) {
      setUnlockedLevelModal({
        levelTitle: 'Typing Level 1 – Foundation',
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
        certNumber: `IBA-TYP-L1-${student.studentCode.slice(-3)}`,
      });
    }
  };

  return (
    <StudentShell
      compact
      title={`Daily Typing — ${student.fullName}`}
      subtitle={`ID: ${student.studentCode} • 20 min slot mein 12 min lazmi typing`}
    >
      <div className="flex flex-col gap-2">
        {isAbsentOrLeaveToday && (
          <div className="p-4 rounded-xl bg-soft-cream border border-warm-amber/60 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-light-tertiary text-[22px]" aria-hidden="true">
                event_busy
              </span>
              <div>
                <div className="font-headline text-title-md text-midnight-navy">
                  Pause-on-Absence Notice ({todayAtt?.status === 'leave' ? 'Approved Leave' : 'Marked Absent'})
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Attendance on 2026-12-18 is marked <strong>{todayAtt?.status}</strong>. Zero backlog accrues today—you will resume directly from Lesson #{currentLesson.lessonNumber} on your next active class day.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Ultra-Compact Daily Session Toolbar (Single Row on Desktop) */}
        <section className="bg-midnight-navy text-pure-white rounded-xl px-3 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-label text-[10.5px] uppercase px-2 py-0.5 rounded-xs bg-warm-amber text-midnight-navy font-bold shrink-0">
              {todaysLanguage === 'en' ? 'English QWERTY' : 'Urdu Phonetic'}
            </span>
            <div className="min-w-0">
              <h2 className="font-headline text-[13.5px] text-pure-white leading-tight font-bold truncate">
                {currentLesson.title}
              </h2>
              <p className="font-body text-[11px] text-dark-on-surface-variant leading-tight truncate">
                Rozana 12-minute active typing mukammal karein • Target: {minBenchmarkWpm} WPM ({wpmConfig.minAccuracy}% Accuracy)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-dark-surface-container border border-dark-outline-variant rounded-sm px-2.5 py-1 shrink-0">
            <span className="font-label text-[10px] text-dark-on-surface-variant uppercase hidden sm:inline">Active</span>
            <div className="font-display text-[13px] text-pure-white tabular-nums font-bold whitespace-nowrap">
              {String(Math.floor(liveActiveSec / 60)).padStart(2, '0')}:
              {String(liveActiveSec % 60).padStart(2, '0')}{' '}
              <span className="text-[10.5px] text-warm-amber font-normal">/ 12:00</span>
            </div>
            <div className="w-16 sm:w-20 h-1.5 rounded-full bg-dark-outline-variant overflow-hidden" title="12m compulsory threshold progress">
              <div className="h-full bg-inspire-teal transition-all" style={{ width: `${thresholdPct}%` }} />
            </div>
          </div>
        </section>

        {/* Compact Tabs & Slot State Preview */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Daily Typing views">
            {(
              [
                ['today', 'Today'],
                ['lessons', 'Lesson Progress (10)'],
                ['history', 'History & Diagnostics'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={`min-h-[30px] px-3 rounded-sm font-label text-[11.5px] transition-colors ${
                  tab === k
                    ? 'bg-light-primary text-light-on-primary font-bold'
                    : 'bg-light-surface border border-light-outline-variant text-midnight-navy hover:bg-mist'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="typing-state-preview" className="font-label text-[11.5px] text-midnight-navy">
              Slot State:
            </label>
            <select
              id="typing-state-preview"
              value={slotState}
              onChange={(e) => {
                const v = e.target.value as SlotStatePreview;
                setSlotState(v);
                if (v === 'minimum') setLiveActiveSec(725);
                else if (v === 'under12') setLiveActiveSec(420);
                else if (v === 'completed') setLiveActiveSec(900);
                else setLiveActiveSec(580);
              }}
              className="min-h-[30px] rounded-sm border border-light-outline-variant bg-light-surface px-2.5 font-label text-[11.5px] text-midnight-navy"
            >
              <option value="active">Active (09:40 / 12:00)</option>
              <option value="ready">Ready to Start</option>
              <option value="minimum">Minimum Reached (12:05)</option>
              <option value="under12">Under 12m Active (Incomplete)</option>
              <option value="late_locked">&lt; 12m Remaining (LOCKED_LATE_ARRIVAL)</option>
              <option value="locked">Outside Class Hours (Locked)</option>
              <option value="completed">Completed &amp; Verified</option>
            </select>
          </div>
        </div>

        {/* TAB 1: TODAY */}
        {tab === 'today' && (
          <>
            {!slotEligibility.allowed ? (
              <div className="bg-danger-soft/40 border border-danger/40 rounded-xl p-8 text-center flex flex-col items-center gap-3">
                <span className="material-symbols-outlined text-[42px] text-danger">timer_off</span>
                <h3 className="font-headline text-headline-sm text-midnight-navy">
                  Session Locked — Late Arrival (LOCKED_LATE_ARRIVAL)
                </h3>
                <p className="font-body text-body-md text-midnight-navy max-w-lg">
                  {slotEligibility.reason}
                </p>
              </div>
            ) : slotState === 'locked' ? (
              <div className="bg-light-surface border border-light-outline-variant rounded-xl p-8 text-center flex flex-col items-center gap-3">
                <span className="material-symbols-outlined text-[40px] text-light-tertiary">lock_clock</span>
                <h3 className="font-headline text-headline-sm text-midnight-navy">
                  Daily Typing Locked Outside Class Hours
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-lg">
                  Official Daily Typing opens only during your assigned batch's 20-minute typing window (Mon–Fri PKT). Lesson progress and past history remain viewable 24/7.
                </p>
              </div>
            ) : (
              <>
                {slotState === 'under12' && (
                  <div className="p-4 rounded-xl bg-warning-soft text-midnight-navy border border-warning/40 font-label text-label-md">
                    Active typing time is below the 12-minute compulsory threshold and is marked Incomplete.
                  </div>
                )}
                {slotState === 'completed' && (
                  <div className="p-4 rounded-xl bg-success-soft text-success border border-success/30 font-label text-label-md flex flex-wrap items-center justify-between gap-2">
                    <span>Daily Typing slot verified and recorded toward your 35% ranking weight.</span>
                    <button
                      type="button"
                      onClick={() =>
                        setUnlockedLevelModal({
                          levelTitle: 'Typing Level 1 – Foundation',
                          wpm: mySessions[0]?.wpm ?? 46,
                          accuracy: mySessions[0]?.accuracy ?? 97,
                          certNumber: `IBA-TYP-L1-${student.studentCode.slice(-3)}`,
                        })
                      }
                      className="underline font-label text-label-sm text-midnight-navy"
                    >
                      Preview 10-Lesson Milestone Unlock
                    </button>
                  </div>
                )}
                <TypingEngine
                  mode="student"
                  initialLanguage={todaysLanguage}
                  lockLanguage
                  passageOverride={currentLesson.content}
                  durationSeconds={DAILY_TYPING_SLOT_SECONDS}
                  onHeartbeat={(m) => setLiveActiveSec((prev) => Math.max(prev, m.activeSeconds))}
                  onComplete={handleComplete}
                />
              </>
            )}
          </>
        )}

        {/* TAB 2: LESSON PROGRESS (10 PROGRESSIVE LESSONS) */}
        {tab === 'lessons' && (
          <div className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-headline text-title-lg text-midnight-navy">
                  10-Lesson Bilingual Progression
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Every 10 completed 12m+ valid lessons automatically unlock a Level Milestone Badge &amp; Digital Certificate.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm">
                {validCompletedCount} / {typingLessons.length} Verified (Level {milestoneSummary.currentLevel})
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {typingLessons.map((lesson) => {
                const done = mySessions.find((s) => s.lessonNumber === lesson.lessonNumber);
                const isToday = lesson.lessonNumber === currentLesson.lessonNumber;
                return (
                  <div
                    key={lesson.id}
                    className={`p-4 rounded-xl flex items-start justify-between gap-4 border ${
                      isToday
                        ? 'border-2 border-light-primary bg-light-primary-container/25'
                        : 'border-light-outline-variant bg-mist'
                    }`}
                  >
                    <div>
                      <div className="font-label text-label-sm text-light-primary">
                        Round {String(lesson.lessonNumber).padStart(2, '0')} · {lesson.language === 'en' ? 'English QWERTY' : 'Urdu Phonetic'} · Target {lesson.targetWpm} WPM
                      </div>
                      <div className="font-headline text-title-md text-midnight-navy mt-1">{lesson.title}</div>
                      <p className="font-body text-body-sm text-light-on-surface-variant mt-1 line-clamp-2">
                        {lesson.content}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {done ? (
                        <span className="font-label text-label-sm text-success tabular-nums block">
                          {done.wpm} WPM • {done.accuracy}%
                        </span>
                      ) : isToday ? (
                        <span className="font-label text-label-sm text-light-primary block">Active Today</span>
                      ) : (
                        <span className="font-label text-label-sm text-light-on-surface-variant block">Upcoming</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: HISTORY & ERROR DIAGNOSTICS */}
        {tab === 'history' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col justify-between gap-4">
              <div>
                <h3 className="font-headline text-title-md text-midnight-navy">
                  WPM Trend &amp; Keystroke Diagnostics
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  35% unified ranking weight split 50/50 between English &amp; Urdu.
                </p>
              </div>
              <svg viewBox="0 0 400 160" className="w-full h-40" aria-label="WPM trend chart">
                <line x1="20" y1="130" x2="380" y2="130" stroke="#E5EAF2" strokeWidth="1" />
                <line x1="20" y1="80" x2="380" y2="80" stroke="#E5EAF2" strokeDasharray="4 4" strokeWidth="1" />
                <line x1="20" y1="30" x2="380" y2="30" stroke="#E5EAF2" strokeDasharray="4 4" strokeWidth="1" />
                <polyline
                  fill="none"
                  stroke="#3949AB"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points="30,110 95,95 160,102 225,74 295,60 365,45"
                />
                <circle cx="30" cy="110" r="4" fill="#3949AB" />
                <circle cx="160" cy="102" r="4" fill="#14B8A6" />
                <circle cx="295" cy="60" r="4" fill="#3949AB" />
                <circle cx="365" cy="45" r="5" fill="#F4B544" />
              </svg>
              <div className="p-3.5 rounded-lg bg-mist border border-light-outline-variant text-body-sm">
                <div className="font-label text-label-sm text-midnight-navy">Weak Keys &amp; Fingers Telemetry</div>
                <div className="text-light-on-surface-variant mt-1">
                  Keys: <strong>{Array.from(new Set(mySessions.flatMap((s) => s.weakKeys ?? []))).join(', ') || 'None logged'}</strong>
                  {' · '}
                  Fingers: <strong>{Array.from(new Set(mySessions.flatMap((s) => s.weakFingers ?? []))).join(', ') || 'Balanced'}</strong>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-xl p-6 overflow-x-auto">
              <h3 className="font-headline text-title-lg text-midnight-navy mb-4">Recent Verified Sessions</h3>
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant text-left font-label text-label-sm text-light-on-surface-variant">
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Lesson</th>
                    <th className="py-3 px-3">Language</th>
                    <th className="py-3 px-3">Active Time</th>
                    <th className="py-3 px-3">Speed</th>
                    <th className="py-3 px-3">Accuracy</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="font-body text-body-sm">
                  {mySessions.map((s) => (
                    <tr key={s.id} className="border-b border-light-outline-variant/60">
                      <td className="py-3 px-3 tabular-nums ltr-isolate">{s.date}</td>
                      <td className="py-3 px-3">Lesson {s.lessonNumber}</td>
                      <td className="py-3 px-3">{s.language === 'en' ? 'English' : 'Urdu'}</td>
                      <td className="py-3 px-3 tabular-nums">{Math.round(s.activeSeconds / 60)} min</td>
                      <td className="py-3 px-3 tabular-nums font-semibold">{s.wpm} WPM</td>
                      <td className="py-3 px-3 tabular-nums">{s.accuracy}%</td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-label text-label-sm ${
                            s.status === 'completed' ? 'text-success' : 'text-warning'
                          }`}
                        >
                          {s.status === 'completed' ? 'Verified Complete' : 'Incomplete (<12m)'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Celebratory 10-Lesson Milestone Unlock Modal */}
        {unlockedLevelModal && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-midnight-navy/70 flex items-center justify-center p-4"
          >
            <div className="bg-light-surface border-2 border-warm-amber rounded-2xl max-w-md w-full p-6 flex flex-col gap-4 text-center shadow-xl">
              <div className="w-14 h-14 rounded-full bg-soft-cream border border-warm-amber text-light-tertiary flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[32px]">workspace_premium</span>
              </div>
              <div className="font-label text-label-sm text-inspire-teal uppercase tracking-wider">
                10-Lesson Milestone Unlocked
              </div>
              <h3 className="font-headline text-headline-sm text-midnight-navy">
                {unlockedLevelModal.levelTitle}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Congratulations, <strong>{student.fullName}</strong>! Both your Level Milestone Badge and official Digital Certificate ({unlockedLevelModal.certNumber}) are now unlocked.
              </p>
              <div className="p-3 rounded-lg bg-mist border border-light-outline-variant font-label text-label-md text-midnight-navy tabular-nums">
                Verified: {unlockedLevelModal.wpm} WPM • {unlockedLevelModal.accuracy}% Accuracy
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link
                  to="/student/progress"
                  className="min-h-[42px] px-4 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md inline-flex items-center"
                >
                  Open Certificates Gallery
                </Link>
                <button
                  type="button"
                  onClick={() => setUnlockedLevelModal(null)}
                  className="min-h-[42px] px-4 rounded-lg border border-light-outline-variant text-midnight-navy font-label text-label-md"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  );
};
