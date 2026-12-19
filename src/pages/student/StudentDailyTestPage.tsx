import React, { useEffect, useMemo, useState } from 'react';
import { StudentShell } from '../../components/StudentShell';
import { useAcademy } from '../../context/AcademyContext';
import { getAcademyToday, getPKTClockNow, isAnswerKeyReleased } from '../../lib/domain';
import { deterministicShuffleForBatch, evaluateTestIntegrity } from '../../lib/intelligence';

type TestViewMode = 'active' | 'locked' | 'submitted_before_release' | 'historical';

export const StudentDailyTestPage: React.FC = () => {
  const { activeStudent, students, dailyTests, testAttempts, attendance, startDailyTestAttempt, saveDailyTestAttemptAnswers, submitDailyTestAttempt } = useAcademy();
  const student = activeStudent ?? students[0];

  const availablePublishedTests = useMemo(
    () =>
      dailyTests.filter(
        (t) =>
          t.status === 'published' &&
          (t.targetAllBatches || t.batchNumber === student.batchNumber)
      ),
    [dailyTests, student.batchNumber]
  );

  const [selectedTestId, setSelectedTestId] = useState<string>(
    () => availablePublishedTests[0]?.id ?? dailyTests[0]?.id ?? ''
  );

  const activeTest =
    availablePublishedTests.find((t) => t.id === selectedTestId) ??
    availablePublishedTests[0] ??
    dailyTests.find((t) => t.status === 'published') ??
    dailyTests[0];
  const historicalTests = dailyTests.filter((test) => test.status === 'closed' || testAttempts.some((attempt) => attempt.testId === test.id && attempt.status === 'expired'));

  const currentAttempt = testAttempts.find(
    (a) => a.testId === activeTest?.id && a.studentId === student.id
  );
  const existingAttempt = currentAttempt?.status === 'submitted' ? currentAttempt : undefined;

  const todayAtt = attendance.find((a) => a.studentId === student.id && a.date === getAcademyToday());
  const isAbsentOrLeaveToday = todayAtt?.status === 'absent' || todayAtt?.status === 'leave';

  const [viewMode, setViewMode] = useState<TestViewMode>(
    existingAttempt ? 'submitted_before_release' : 'active'
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [secondsLeft, setSecondsLeft] = useState(activeTest?.durationSeconds ?? 1500);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Sync the test timer and in-memory answers with the server attempt.
  useEffect(() => {
    if (!activeTest) return;
    setCurrentIdx(0);
    setAnswers(currentAttempt?.answers ?? {});
    if (currentAttempt?.startedAt && currentAttempt.status === 'in_progress') {
      const elapsed = Math.floor((Date.now() - new Date(currentAttempt.startedAt).getTime()) / 1000);
      setSecondsLeft(Math.max(0, (activeTest.durationSeconds ?? 1500) - elapsed));
    } else {
      setSecondsLeft(activeTest.durationSeconds ?? 1500);
    }
    if (currentAttempt?.status === 'submitted') {
      setViewMode('submitted_before_release');
    } else if (currentAttempt?.status === 'expired' || activeTest.status === 'closed') {
      setViewMode('historical');
    } else {
      setViewMode('active');
    }
  }, [activeTest?.id, activeTest?.status, currentAttempt?.id, currentAttempt?.startedAt, student.id]);

  // Anti-cheating & Offline Resilience telemetry
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [offlineDropCount, setOfflineDropCount] = useState(0);
  const [offlineSeconds, setOfflineSeconds] = useState(0);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    if (!activeTest || activeTest.status !== 'published' || currentAttempt || !isOnline) return;
    void startDailyTestAttempt(activeTest.id).catch((error) => {
      setSubmitError(error instanceof Error ? error.message : 'Test start nahi ho saka.');
    });
  }, [activeTest?.id, activeTest?.status, currentAttempt?.id, student.id, isOnline]);

  useEffect(() => {
    if (!activeTest || currentAttempt?.status !== 'in_progress' || !Object.keys(answers).length || !isOnline) return;
    const saveTimer = window.setTimeout(() => {
      void saveDailyTestAttemptAnswers(activeTest.id, answers, {
        tabSwitchCount,
        offlineSeconds,
        offlineDropCount,
      }).then((saved) => {
        if (!saved) setSubmitError('Test ka waqt khatam ho chuka hai.');
      }).catch((error) => {
        setSubmitError(error instanceof Error ? error.message : 'Answers save nahi ho sakay.');
      });
    }, 450);
    return () => window.clearTimeout(saveTimer);
  }, [activeTest?.id, currentAttempt?.id, currentAttempt?.status, answers, isOnline, tabSwitchCount, offlineSeconds, offlineDropCount]);

  const shuffledQuestions = useMemo(() => {
    if (!activeTest) return [];
    return deterministicShuffleForBatch(
      activeTest.questions,
      `${activeTest.id}:${student.batchId}:${student.id}`
    );
  }, [activeTest?.id, student.batchId, student.id]);

  // Countdown timer
  useEffect(() => {
    if (viewMode !== 'active' || currentAttempt?.status !== 'in_progress') return;
    const t = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [viewMode, currentAttempt?.id, currentAttempt?.status]);

  // Tab switch / focus-loss tracking during active test
  useEffect(() => {
    if (viewMode !== 'active' || currentAttempt?.status !== 'in_progress') return;
    const handleVisibility = () => {
      if (document.hidden) setTabSwitchCount((c) => c + 1);
    };
    const handleBlur = () => {
      setTabSwitchCount((c) => c + 1);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
    };
  }, [viewMode, currentAttempt?.id, currentAttempt?.status]);

  // Offline drop count & cumulative offline seconds tracking
  useEffect(() => {
    if (viewMode !== 'active' || existingAttempt) return;
    const onOffline = () => {
      setIsOnline(false);
      setOfflineDropCount((d) => d + 1);
    };
    const onOnline = () => setIsOnline(true);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [viewMode, existingAttempt]);

  useEffect(() => {
    if (isOnline || viewMode !== 'active' || currentAttempt?.status !== 'in_progress') return;
    const tick = window.setInterval(() => {
      setOfflineSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(tick);
  }, [isOnline, viewMode, currentAttempt?.id, currentAttempt?.status]);

  const currentQuestion = shuffledQuestions[currentIdx];

  const handleSubmit = async () => {
    if (!activeTest || currentAttempt?.status !== 'in_progress' || isSubmitting) return;
    if (!isOnline) {
      setSubmitError('Internet connection restore hone ke baad hi test submit ho sakta hai.');
      return;
    }
    setIsSubmitting(true);
    setSubmitError('');
    try {
      const attempt = await submitDailyTestAttempt(activeTest.id, answers, {
        tabSwitchCount,
        offlineSeconds,
        offlineDropCount,
      });
      setConfirmOpen(false);
      if (attempt.status === 'expired') {
        setSubmitError('Test ka waqt khatam ho gaya. Ab attempt lock hai.');
        setViewMode('historical');
      } else {
        setViewMode('submitted_before_release');
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Test submit nahi ho saka. Dobara koshish karein.');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (secondsLeft !== 0 || currentAttempt?.status !== 'in_progress' || !isOnline || isSubmitting) return;
    void handleSubmit();
  }, [secondsLeft, currentAttempt?.id, currentAttempt?.status, isOnline, isSubmitting]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const pktNow = getPKTClockNow();
  const answerKeyReleasedNow = activeTest?.answerKeyReleased ?? isAnswerKeyReleased(pktNow.hour, pktNow.minute);

  const liveIntegrity = evaluateTestIntegrity({ tabSwitchCount, offlineSeconds, offlineDropCount });

  // Prevent retakes if attempt already exists and user clicks Active Test
  const effectiveView: TestViewMode =
    viewMode === 'active' && existingAttempt ? 'submitted_before_release' : viewMode;

  return (
    <StudentShell title={`Daily Test — ${activeTest?.date || 'Today'}`} subtitle="Rozana ka test — answer key sham 7:00 PM PKT par release hoti hai.">
      <div className="flex flex-col gap-3.5">
        {submitError && (
          <div role="alert" className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-label-sm text-danger">
            {submitError}
          </div>
        )}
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
                Ghair hazri ya chutti par test miss honay se koi backlog nahi banta. Purane released tests 24/7 parhnay ke liye open hain.
              </p>
            </div>
          </div>
        )}

        {/* Published Tests Switcher (when multiple tests are live) */}
        {availablePublishedTests.length > 1 && (
          <div className="bg-gradient-to-r from-[#EEF2FF] via-[#F0FDFA] to-[#FFFBEB] border border-light-outline-variant rounded-md p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-indigo-700 text-[20px]" aria-hidden="true">
                quiz
              </span>
              <span className="font-label text-[12px] font-bold text-midnight-navy">
                Available Live Tests ({availablePublishedTests.length}):
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {availablePublishedTests.map((t) => {
                const isSelected = activeTest?.id === t.id;
                const done = testAttempts.some(
                  (a) => a.testId === t.id && a.studentId === student.id && a.status === 'submitted'
                );
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTestId(t.id)}
                    className={`min-h-[34px] px-3 rounded-sm font-label text-[11.5px] transition-colors flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-midnight-navy text-pure-white'
                        : 'bg-pure-white border border-light-outline-variant text-midnight-navy hover:bg-mist'
                    }`}
                  >
                    <span className="max-w-[200px] truncate">{t.title}</span>
                    <span className="text-[10px] opacity-80 shrink-0 tabular-nums">
                      ({t.questions.length} Qs{done ? ' • Done' : ''})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* State Switcher Bar */}
        <div className="bg-light-surface border border-light-outline-variant rounded-md p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['active', existingAttempt ? 'Active Test (Submitted)' : 'Active Test (25m)'],
                ['locked', 'Outside Class (Locked)'],
                ['submitted_before_release', 'My Submission Status'],
                ['historical', 'Historical Tests (24/7)'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setViewMode(k)}
                className={`min-h-[34px] px-3 rounded-sm font-label text-[11.5px] transition-colors ${
                  effectiveView === k
                    ? 'bg-midnight-navy text-pure-white'
                    : 'bg-mist text-midnight-navy border border-light-outline-variant'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

        </div>

        {/* STATE 1: LOCKED */}
        {effectiveView === 'locked' && (
          <div className="bg-light-surface border border-light-outline-variant rounded-md p-8 text-center flex flex-col items-center gap-2.5">
            <span className="material-symbols-outlined text-[38px] text-light-tertiary">lock</span>
            <h2 className="font-headline text-title-lg text-midnight-navy">Daily Test Class Ke Waqt Ke Ilawa Band Hai</h2>
            <p className="font-body text-[13px] text-light-on-surface-variant max-w-lg">
              Aap ka 25-minute Daily Test sirf aap ke batch timing mein khulta hai. Purane released tests kisi bhi waqt Historical Tests mein dekh saktay hain.
            </p>
          </div>
        )}

        {/* STATE 2: ACTIVE TEST */}
        {effectiveView === 'active' && activeTest && currentQuestion && (
          <div className="flex flex-col gap-3">
            <div
              className={`p-2.5 px-3.5 rounded border flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-label ${
                liveIntegrity.integrityFlagged
                  ? 'bg-danger-soft text-danger border-danger/40'
                  : 'bg-mist text-midnight-navy border-light-outline-variant'
              }`}
            >
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  {isOnline ? 'Auto-Save Active • Mehfooz' : `Offline Grace Active (${offlineSeconds}s / 30s max)`}
                </span>
                <span className="tabular-nums">
                  Batch {student.batchNumber} Alag Tarteeb • Tab Switches: {tabSwitchCount}
                </span>
              </div>
              {liveIntegrity.integrityFlagged && (
                <span className="font-semibold">Integrity Flag Lag Gaya (Ranking se alag)</span>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
              <div className="lg:col-span-8 bg-light-surface border border-light-outline-variant rounded-md p-4 sm:p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-light-outline-variant">
                  <div>
                    <span className="font-label text-[11.5px] text-light-primary">{activeTest.title}</span>
                    <div className="font-body text-[12px] text-light-on-surface-variant mt-0.5 tabular-nums">
                      Sawal {currentIdx + 1} / {shuffledQuestions.length}
                    </div>
                  </div>
                  <div className="bg-midnight-navy text-pure-white px-4 py-2 rounded-lg font-display text-title-md tabular-nums">
                    {mm}:{ss}
                  </div>
                </div>

                <h2 className="font-headline text-headline-sm text-midnight-navy">{currentQuestion.prompt}</h2>

                <div className="flex flex-col gap-3">
                  {currentQuestion.options.map((opt) => {
                    const selected = answers[currentQuestion.id] === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt.key }))}
                        className={`min-h-[52px] px-4 py-3 rounded-lg border text-start flex items-center gap-3 transition-colors ${
                          selected
                            ? 'bg-light-primary-container border-light-primary text-midnight-navy font-medium'
                            : 'bg-light-surface border-light-outline-variant text-midnight-navy hover:bg-mist'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-label text-label-sm shrink-0 ${
                            selected ? 'bg-light-primary text-light-on-primary' : 'bg-mist text-midnight-navy'
                          }`}
                        >
                          {opt.key}
                        </span>
                        <span className="font-body text-body-md">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-light-outline-variant">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="min-h-[44px] px-4 rounded border border-light-outline-variant font-label text-label-md text-midnight-navy disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <div className="flex gap-3">
                    {currentIdx < shuffledQuestions.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setCurrentIdx((i) => i + 1)}
                        className="min-h-[44px] px-5 rounded bg-light-primary text-light-on-primary font-label text-label-md"
                      >
                        Save &amp; Next
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => { setSubmitError(''); setConfirmOpen(true); }}
                        disabled={!isOnline || isSubmitting || currentAttempt?.status !== 'in_progress' || (secondsLeft <= 0 && !submitError)}
                        className="min-h-[44px] px-5 rounded bg-midnight-navy text-pure-white font-label text-label-md disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Submit Test
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <aside className="lg:col-span-4 bg-light-surface border border-light-outline-variant rounded-xl p-5 flex flex-col gap-4">
                <h3 className="font-headline text-title-md text-midnight-navy">
                  Question Navigator ({shuffledQuestions.length})
                </h3>
                <div className="grid grid-cols-5 gap-2">
                  {shuffledQuestions.map((q, idx) => {
                    const isAnswered = Boolean(answers[q.id]);
                    const isCurrent = idx === currentIdx;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentIdx(idx)}
                        className={`h-10 rounded font-label text-label-sm tabular-nums border ${
                          isCurrent
                            ? 'bg-midnight-navy text-pure-white border-midnight-navy'
                            : isAnswered
                            ? 'bg-light-secondary-container text-light-secondary border-inspire-teal/40'
                            : 'bg-mist text-midnight-navy border-light-outline-variant'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="min-h-[44px] rounded bg-midnight-navy text-pure-white font-label text-label-md mt-2"
                >
                  Finish &amp; Submit Test
                </button>
              </aside>
            </div>
          </div>
        )}

        {/* STATE 3: SUBMITTED (SINGLE-ATTEMPT LOCKED + 19:00 PKT GATE) */}
        {effectiveView === 'submitted_before_release' && (
          <div className="bg-light-surface border border-light-outline-variant rounded-xl p-8 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 text-light-secondary">
                <span className="material-symbols-outlined text-[28px]">check_circle</span>
                <h2 className="font-headline text-headline-md text-midnight-navy">
                  {existingAttempt ? 'Daily Test Submitted & Locked (Single Attempt)' : currentAttempt?.status === 'expired' ? 'Test Time Expired — Attempt Locked' : 'No Submission Recorded Yet'}
                </h2>
              </div>
              {existingAttempt?.integrityFlagged && (
                <span className="px-3 py-1 rounded bg-danger-soft text-danger font-label text-label-sm">
                  Integrity Flagged: {existingAttempt.integrityReason}
                </span>
              )}
            </div>

            {existingAttempt ? (
              <>
                <p className="font-body text-body-md text-midnight-navy">
                  Your answers are graded server-side and locked against duplicate retakes. Official Score:{' '}
                  <strong className="tabular-nums">{existingAttempt.scorePercent ?? 0}%</strong>.
                </p>

                {!answerKeyReleasedNow ? (
                  <div className="p-4 rounded-lg bg-light-tertiary-container text-midnight-navy font-body text-body-sm">
                    <strong>Answer Key Locked Until 7:00 PM (19:00 PKT):</strong> To prevent sequential batch leakage across Batches 1–4, itemized question breakdowns are withheld until 19:00 PKT.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 pt-2">
                    <div className="font-headline text-title-md text-midnight-navy">
                      Post-19:00 PKT Released Answer Breakdown
                    </div>
                    {activeTest?.questions.map((q, idx) => {
                      const picked = existingAttempt.answers[q.id];
                      const isRight = picked === q.correctKey;
                      return (
                        <div
                          key={q.id}
                          className={`p-3.5 rounded-lg border ${
                            isRight ? 'bg-success-soft/50 border-success/40' : 'bg-danger-soft/40 border-danger/30'
                          }`}
                        >
                          <div className="font-body text-body-sm font-medium text-midnight-navy">
                            {idx + 1}. {q.prompt}
                          </div>
                          <div className="font-label text-label-sm mt-1">
                            Your Choice: <strong>{picked ?? 'Unanswered'}</strong> · Verified Key:{' '}
                            <strong className="text-success">
                              {q.correctKey} ({q.options.find((o) => o.key === q.correctKey)?.text})
                            </strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {currentAttempt?.status === 'expired' ? 'The 25-minute attempt has expired and cannot be restarted.' : 'Switch to Active Test (25m) above when ready to start your single attempt.'}
              </p>
            )}
          </div>
        )}

        {/* STATE 4: HISTORICAL TESTS (24/7 READ-ONLY AFTER RELEASE) */}
        {effectiveView === 'historical' && (
          <div className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4">
            <h2 className="font-headline text-title-lg text-midnight-navy">
              Historical Daily Tests (Read-Only 24/7)
            </h2>
            {historicalTests.map((ht) => (
              <div key={ht.id} className="p-5 rounded-lg bg-mist border border-light-outline-variant flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-headline text-title-md text-midnight-navy">{ht.title}</div>
                  <span className="font-label text-label-sm text-light-secondary tabular-nums">
                    {ht.date} · Released After 19:00 PKT
                  </span>
                </div>
                {ht.answerKeyReleased ? (
                  <div className="flex flex-col gap-2">
                    {ht.questions.map((q, idx) => (
                      <div key={q.id} className="p-3 rounded bg-light-surface border border-light-outline-variant">
                        <div className="font-body text-body-sm text-midnight-navy font-medium">
                          {idx + 1}. {q.prompt}
                        </div>
                        <div className="font-label text-label-sm text-success mt-1">
                          Verified Answer: Option {q.correctKey} (
                          {q.options.find((o) => o.key === q.correctKey)?.text})
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg bg-light-tertiary-container px-3 py-2 text-label-sm text-midnight-navy">
                    Answer key release time tak yeh questions read-only hain; correct answers abhi locked hain.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Confirm Modal */}
        {confirmOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-midnight-navy/70 flex items-center justify-center p-4"
          >
            <div className="bg-light-surface rounded-xl border border-light-outline-variant max-w-md w-full p-6 flex flex-col gap-4">
              <h3 className="font-headline text-title-lg text-midnight-navy">Submit Daily Test?</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                You have answered {Object.keys(answers).length} of {shuffledQuestions.length} questions. Once submitted, this test is permanently locked against retakes.
              </p>
              {!isOnline && <p className="text-label-sm text-danger">Internet connection ke baghair submission possible nahi. Aapke answers sirf is active session mein rahenge.</p>}
              {submitError && <p role="alert" className="text-label-sm text-danger">{submitError}</p>}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="min-h-[44px] px-4 rounded border border-light-outline-variant font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => { void handleSubmit(); }}
                  disabled={!isOnline || isSubmitting || currentAttempt?.status !== 'in_progress' || secondsLeft <= 0}
                  className="min-h-[44px] px-5 rounded bg-light-primary text-light-on-primary font-label text-label-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Submitting…' : 'Confirm Submit'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  );
};
