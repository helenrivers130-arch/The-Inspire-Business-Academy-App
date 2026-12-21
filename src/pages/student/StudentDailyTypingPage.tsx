import React, { useEffect, useRef, useState } from 'react';
import { StudentShell } from '../../components/StudentShell';
import { TypingEngine, type TypingMetricsSnapshot } from '../../components/TypingEngine';
import { TypingAssessmentPanel } from '../../components/TypingAssessmentPanel';
import { useAcademy } from '../../context/AcademyContext';
import { supabase } from '../../lib/supabase';
import {
  DAILY_TYPING_MIN_ACTIVE_SECONDS,
  DAILY_TYPING_SLOT_SECONDS,
} from '../../lib/domain';
import { evaluateTypingMilestones } from '../../lib/intelligence';

type TabKey = 'today' | 'lessons' | 'history';

interface TypingSlotStatus {
  ok: boolean;
  today?: string;
  timezone?: string;
  batchNumber?: number;
  slotStart?: string;
  slotEnd?: string;
  canStart: boolean;
  canResume: boolean;
  reason?: string;
  attendanceStatus?: string;
  completedLessons: number;
  lesson?: {
    id: string;
    lessonNumber: number;
    language: 'en' | 'ur';
    title: string;
    content: string;
    targetWpm: number;
  } | null;
  session?: {
    id: string;
    status: 'in_progress' | 'completed' | 'incomplete';
    activeSeconds: number;
    wpm: number;
    accuracy: number;
    errors: number;
    lastSequence?: number;
  } | null;
}

export const StudentDailyTypingPage: React.FC = () => {
  const {
    activeStudent,
    typingLessons,
    typingSessions,
    wpmConfig,
    refreshTypingData,
  } = useAcademy();
  const student = activeStudent;
  const [tab, setTab] = useState<TabKey>('today');
  const [selectedAssessmentLessonId, setSelectedAssessmentLessonId] = useState<string | null>(null);
  const [slotStatus, setSlotStatus] = useState<TypingSlotStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [liveActiveSec, setLiveActiveSec] = useState(0);
  const [slotDurationSeconds, setSlotDurationSeconds] = useState(DAILY_TYPING_SLOT_SECONDS);
  const startedThisMountRef = useRef(false);
  const sequenceRef = useRef(0);
  const finalMetricsRef = useRef<TypingMetricsSnapshot | null>(null);

  useEffect(() => {
    let mounted = true;
    startedThisMountRef.current = false;
    sequenceRef.current = 0;
    finalMetricsRef.current = null;
    const loadStatus = async () => {
      if (!student || !supabase) {
        if (mounted) {
          setSlotStatus(null);
          setStatusLoading(false);
        }
        return;
      }
      setStatusLoading(true);
      const { data, error } = await supabase.rpc('get_student_typing_status');
      if (!mounted) return;
      if (error || !data?.ok) {
        setActionError(data?.reason || error?.message || 'Typing slot status could not be loaded.');
        setSlotStatus(data?.ok ? data as TypingSlotStatus : null);
        setStatusLoading(false);
        return;
      }
      const next = data as TypingSlotStatus;
      setSlotStatus(next);
      setSessionId(next.session?.id ?? null);
      setLiveActiveSec(next.session?.activeSeconds ?? 0);
      if (next.slotEnd) setSlotDurationSeconds(Math.max(1, Math.min(DAILY_TYPING_SLOT_SECONDS, Math.floor((new Date(next.slotEnd).getTime() - Date.now()) / 1000))));
      sequenceRef.current = Number(next.session?.lastSequence ?? 0);
      if (next.session && next.session.status !== 'in_progress') {
        try { localStorage.removeItem(`iba_typing_autosave_${next.session.id}`); } catch { /* ignore storage errors */ }
      }
      setStatusLoading(false);
    };
    void loadStatus();
    return () => { mounted = false; };
  }, [student?.id]);

  const currentLesson = slotStatus?.lesson
    ? { ...slotStatus.lesson, questionCount: 0 }
    : typingLessons.find((lesson) => lesson.lessonNumber === Math.min((slotStatus?.completedLessons ?? 0) + 1, 10));
  const todaysLanguage = currentLesson?.language ?? 'en';
  const isAbsentOrLeaveToday = ['absent', 'leave', 'holiday'].includes(slotStatus?.attendanceStatus ?? '');

  const mySessions = student ? typingSessions.filter((session) => session.studentId === student.id) : [];
  const validCompletedCount = mySessions.filter((session) => session.status === 'completed' && session.activeSeconds >= DAILY_TYPING_MIN_ACTIVE_SECONDS).length;
  const milestoneSummary = evaluateTypingMilestones(validCompletedCount);
  const thresholdPct = Math.min(100, Math.round((liveActiveSec / DAILY_TYPING_MIN_ACTIVE_SECONDS) * 100));
  const minBenchmarkWpm = currentLesson?.targetWpm ?? (todaysLanguage === 'en' ? wpmConfig.enMinWpm : wpmConfig.urMinWpm);
  const selectedAssessmentLesson = typingLessons.find((lesson) => lesson.id === selectedAssessmentLessonId);
  const selectedAssessmentSession = selectedAssessmentLesson
    ? mySessions.find((session) => session.lessonNumber === selectedAssessmentLesson.lessonNumber && session.status === 'completed' && session.activeSeconds >= DAILY_TYPING_MIN_ACTIVE_SECONDS)
    : undefined;
  const refreshSlotStatus = async () => {
    if (!supabase || !student) return;
    setStatusLoading(true);
    setActionError('');
    const { data, error } = await supabase.rpc('get_student_typing_status');
    if (error || !data?.ok) {
      setActionError(data?.reason || error?.message || 'Typing slot status could not be refreshed.');
    } else {
      const next = data as TypingSlotStatus;
      setSlotStatus(next);
      setSessionId(next.session?.id ?? null);
      setLiveActiveSec(next.session?.activeSeconds ?? 0);
      sequenceRef.current = Number(next.session?.lastSequence ?? 0);
      if (next.slotEnd) setSlotDurationSeconds(Math.max(1, Math.min(DAILY_TYPING_SLOT_SECONDS, Math.floor((new Date(next.slotEnd).getTime() - Date.now()) / 1000))));
    }
    setStatusLoading(false);
  };

  const handleStart = async (): Promise<boolean> => {
    if (!supabase) {
      setActionError('Secure connection is unavailable. Please retry when online.');
      return false;
    }
    setActionError('');
    const { data, error } = await supabase.rpc('start_student_typing_session');
    if (error || !data?.ok || !data?.session?.id) {
      setActionError(data?.reason || error?.message || 'Typing session could not be started.');
      if (data?.ok) setSlotStatus(data as TypingSlotStatus);
      return false;
    }
    const id = data.session.id as string;
    setSessionId(id);
    setLiveActiveSec(Number(data.session.activeSeconds ?? 0));
    if (!startedThisMountRef.current && data.slotEnd) {
      setSlotDurationSeconds(Math.max(1, Math.min(DAILY_TYPING_SLOT_SECONDS, Math.floor((new Date(data.slotEnd).getTime() - Date.now()) / 1000))));
      startedThisMountRef.current = true;
    }
    sequenceRef.current = Number(data.session.lastSequence ?? 0);
    setSlotStatus((previous) => previous ? {
      ...previous,
      canStart: false,
      canResume: true,
      lesson: data.lesson ?? previous.lesson,
      session: {
        id,
        status: 'in_progress',
        activeSeconds: Number(data.session.activeSeconds ?? 0),
        wpm: 0,
        accuracy: 0,
        errors: 0,
      },
    } : previous);
    return true;
  };

  const handleHeartbeat = async (metrics: TypingMetricsSnapshot, finish = false) => {
    if (!supabase || !sessionId) return;
    const sequence = ++sequenceRef.current;
    const { data, error } = await supabase.rpc('heartbeat_student_typing_session', {
      p_session_id: sessionId,
      p_sequence: sequence,
      p_typed_text: metrics.typedText,
      p_finish: finish,
      p_weak_keys: metrics.weakKeys,
      p_weak_fingers: metrics.weakFingers,
      p_layout_confusion_count: metrics.layoutConfusionCount,
    });
    if (error || !data?.ok) {
      setActionError(data?.reason || error?.message || 'Typing progress could not be saved.');
      if (data?.code === 'SLOT_EXPIRED' || data?.code === 'SLOT_BLOCKED' || data?.code === 'SESSION_CLOSED') {
        finalMetricsRef.current = null;
        try { localStorage.removeItem(`iba_typing_autosave_${sessionId}`); } catch { /* ignore storage errors */ }
        setSlotStatus((previous) => previous ? {
          ...previous,
          canStart: false,
          canResume: false,
          session: previous.session ? { ...previous.session, status: data?.status ?? 'incomplete', activeSeconds: Number(data?.activeSeconds ?? previous.session.activeSeconds) } : previous.session,
        } : previous);
        await refreshTypingData();
      }
      return;
    }
    setActionError('');
    setLiveActiveSec(Number(data.activeSeconds ?? 0));
    if (finish) {
      finalMetricsRef.current = null;
      try { localStorage.removeItem(`iba_typing_autosave_${sessionId}`); } catch { /* ignore storage errors */ }
      setSlotStatus((previous) => previous ? {
        ...previous,
        canStart: false,
        canResume: false,
        session: {
          id: sessionId,
          status: data.status,
          activeSeconds: Number(data.activeSeconds ?? 0),
          wpm: Number(data.wpm ?? 0),
          accuracy: Number(data.accuracy ?? 0),
          errors: Number(data.errors ?? 0),
        },
      } : previous);
      await refreshTypingData();
    }
  };

  const handleComplete = (metrics: TypingMetricsSnapshot) => {
    finalMetricsRef.current = metrics;
    void handleHeartbeat(metrics, true);
  };

  if (!student) {
    return (
      <StudentShell compact title="Daily Typing" subtitle="Student account required">
        <div className="rounded-xl border border-light-outline-variant bg-light-surface p-6 text-midnight-navy">
          Active student profile load nahi hua. Please sign out karke dobara sign in karein.
        </div>
      </StudentShell>
    );
  }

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
                  Pause-on-Absence Notice ({slotStatus?.attendanceStatus === 'leave' ? 'Approved Leave' : slotStatus?.attendanceStatus === 'holiday' ? 'Academy Holiday' : 'Marked Absent'})
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Attendance on {slotStatus?.today} is marked <strong>{slotStatus?.attendanceStatus}</strong>. Aaj typing backlog accrue nahi hoga.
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
                {currentLesson?.title ?? 'Daily Typing'}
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

          <div className="flex items-center gap-2 rounded-sm border border-light-outline-variant bg-light-surface px-2.5 py-1">
            <span className="font-label text-[11.5px] text-midnight-navy">Batch {slotStatus?.batchNumber ?? '—'}</span>
            <span className="font-label text-[11.5px] text-light-on-surface-variant">
              {slotStatus?.slotStart ? new Intl.DateTimeFormat('en-PK', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(slotStatus.slotStart)) : '—'}
              {' – '}
              {slotStatus?.slotEnd ? new Intl.DateTimeFormat('en-PK', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(slotStatus.slotEnd)) : '—'}
            </span>
          </div>
        </div>

        {/* TAB 1: TODAY */}
        {tab === 'today' && (
          <>
            {statusLoading ? (
              <div className="bg-light-surface border border-light-outline-variant rounded-xl p-8 text-center text-midnight-navy">
                Daily Typing slot status load ho raha hai...
              </div>
            ) : actionError && !slotStatus ? (
              <div className="bg-danger-soft/40 border border-danger/40 rounded-xl p-6 text-center text-midnight-navy">
                {actionError}
                <button
                  type="button"
                  onClick={() => { void refreshSlotStatus(); }}
                  disabled={statusLoading}
                  className="mt-3 min-h-[34px] px-4 rounded-md bg-light-primary text-light-on-primary font-label text-label-sm disabled:opacity-50"
                >
                  Retry
                </button>
              </div>
            ) : slotStatus?.session?.status === 'completed' ? (
              <div className="p-6 rounded-xl bg-success-soft text-success border border-success/30 font-label text-label-md">
                Aaj ka Daily Typing slot database mein complete aur record ho chuka hai.
                <div className="mt-2 text-midnight-navy tabular-nums">
                  {slotStatus.session.activeSeconds} active seconds · {slotStatus.session.wpm} WPM · {slotStatus.session.accuracy}% accuracy
                </div>
                {slotStatus.lesson?.id && slotStatus.session.id && (
                  <TypingAssessmentPanel
                    lessonId={slotStatus.lesson.id}
                    typingSessionId={slotStatus.session.id}
                    lessonTitle={slotStatus.lesson.title}
                  />
                )}
              </div>
            ) : slotStatus?.session?.status === 'incomplete' ? (
              <div className="p-6 rounded-xl bg-warning-soft text-midnight-navy border border-warning/40 font-label text-label-md">
                Aaj ka session incomplete record hua. 12-minute active threshold poora nahi hua ya slot expire ho gaya.
              </div>
            ) : slotStatus?.canStart || slotStatus?.canResume ? (
              currentLesson ? (
                <>
                  {actionError && (
                    <div className="p-3 rounded-lg bg-danger-soft/40 border border-danger/40 text-midnight-navy font-label text-label-sm flex flex-wrap items-center justify-between gap-2">
                      <span>{actionError}</span>
                      {finalMetricsRef.current && (
                        <button
                          type="button"
                          onClick={() => {
                            const pendingMetrics = finalMetricsRef.current;
                            if (pendingMetrics) void handleHeartbeat(pendingMetrics, true);
                          }}
                          className="underline font-bold"
                        >
                          Retry Save
                        </button>
                      )}
                    </div>
                  )}
                  <TypingEngine
                    mode="student"
                    initialLanguage={todaysLanguage}
                    lockLanguage
                    passageOverride={currentLesson?.content ?? ''}
                    autosaveKey={sessionId ?? undefined}
                    durationSeconds={slotDurationSeconds}
                    onStart={handleStart}
                    onHeartbeat={(metrics) => { void handleHeartbeat(metrics); }}
                    onComplete={handleComplete}
                  />
                </>
              ) : (
                <div className="bg-light-surface border border-light-outline-variant rounded-xl p-8 text-center text-midnight-navy">
                  Typing curriculum abhi publish nahi hua.
                </div>
              )
            ) : (
              <div className="bg-light-surface border border-light-outline-variant rounded-xl p-8 text-center flex flex-col items-center gap-3">
                <span className="material-symbols-outlined text-[40px] text-light-tertiary">lock_clock</span>
                <h3 className="font-headline text-headline-sm text-midnight-navy">
                  Daily Typing Slot Locked
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-lg">
                  {slotStatus?.reason || 'Aaj ka typing slot available nahi hai.'}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Typing sirf assigned batch ki class ke pehle 20 minutes mein hoti hai (Monday–Friday, Pakistan time).
                </p>
                <button
                  type="button"
                  onClick={() => { void refreshSlotStatus(); }}
                  disabled={statusLoading}
                  className="min-h-[34px] px-4 rounded-md bg-light-primary text-light-on-primary font-label text-label-sm disabled:opacity-50"
                >
                  Refresh Slot Status
                </button>
              </div>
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
                  Completed 12-minute sessions are recorded from the server. Badge/certificate issuance is handled separately when enabled.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm">
                {validCompletedCount} / {typingLessons.length} Verified (Level {milestoneSummary.currentLevel})
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {typingLessons.map((lesson) => {
                const lessonAttempt = mySessions.find((s) => s.lessonNumber === lesson.lessonNumber);
                const done = lessonAttempt?.status === 'completed' && lessonAttempt.activeSeconds >= DAILY_TYPING_MIN_ACTIVE_SECONDS ? lessonAttempt : null;
                const isToday = lesson.lessonNumber === currentLesson?.lessonNumber;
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
                        <>
                          <span className="font-label text-label-sm text-success tabular-nums block">
                            {done.wpm} WPM • {done.accuracy}%
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedAssessmentLessonId(lesson.id)}
                            className="mt-2 rounded-md border border-light-primary px-2.5 py-1 text-label-xs font-semibold text-light-primary"
                          >
                            Open Assessment
                          </button>
                        </>
                      ) : lessonAttempt?.status === 'in_progress' ? (
                        <span className="font-label text-label-sm text-light-primary block">In Progress</span>
                      ) : lessonAttempt ? (
                        <span className="font-label text-label-sm text-warning block">Incomplete</span>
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
            {selectedAssessmentLesson && selectedAssessmentSession && (
              <TypingAssessmentPanel
                lessonId={selectedAssessmentLesson.id}
                typingSessionId={selectedAssessmentSession.id}
                lessonTitle={selectedAssessmentLesson.title}
              />
            )}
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
              {mySessions.length > 0 ? (
                <div className="rounded-lg border border-light-outline-variant p-3">
                  <div className="font-label text-label-sm text-light-on-surface-variant mb-2">
                    Persisted sessions: {mySessions.length}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-midnight-navy">
                    <div className="rounded-md bg-mist p-3">
                      <div className="font-label text-label-xs text-light-on-surface-variant">English average</div>
                      <div className="font-display text-title-lg tabular-nums">
                        {Math.round(mySessions.filter((item) => item.language === 'en').reduce((sum, item) => sum + item.wpm, 0) / Math.max(1, mySessions.filter((item) => item.language === 'en').length))} WPM
                      </div>
                    </div>
                    <div className="rounded-md bg-mist p-3">
                      <div className="font-label text-label-xs text-light-on-surface-variant">Urdu average</div>
                      <div className="font-display text-title-lg tabular-nums">
                        {Math.round(mySessions.filter((item) => item.language === 'ur').reduce((sum, item) => sum + item.wpm, 0) / Math.max(1, mySessions.filter((item) => item.language === 'ur').length))} WPM
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-40 rounded-lg border border-dashed border-light-outline-variant flex items-center justify-center text-light-on-surface-variant font-body text-body-sm">
                  Verified typing history abhi available nahi.
                </div>
              )}
              <div className="p-3.5 rounded-lg bg-mist border border-light-outline-variant text-body-sm">
                <div className="font-label text-label-sm text-midnight-navy">Saved Keystroke Diagnostics</div>
                {mySessions[0] ? (
                  <div className="text-light-on-surface-variant mt-1 flex flex-col gap-1">
                    <div>Latest session: {mySessions[0].date}</div>
                    <div>Weak keys: {mySessions[0].weakKeys?.length ? mySessions[0].weakKeys.join(', ') : 'No weak keys recorded'}</div>
                    <div>Finger zones: {mySessions[0].weakFingers?.length ? mySessions[0].weakFingers.join(', ') : 'No weak finger zones recorded'}</div>
                    <div>Layout confusion: {mySessions[0].layoutConfusionCount ?? 0}</div>
                    <div className="text-label-xs">Coaching telemetry only; official score and ranking remain server-calculated.</div>
                  </div>
                ) : (
                  <div className="text-light-on-surface-variant mt-1">Verified typing session abhi available nahi.</div>
                )}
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
                          {s.status === 'completed' ? 'Verified Complete' : s.status === 'in_progress' ? 'In Progress' : 'Incomplete (<12m)'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </StudentShell>
  );
};
