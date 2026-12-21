import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

type ReviewQuestion = {
  id: string;
  questionType: 'short' | 'long';
  prompt: string;
  maxScore: number;
  studentAnswer: string;
  answerKey?: string | { expected?: string; acceptableAnswers?: string[]; rubric?: string };
};

type ReviewAttempt = {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  batchNumber: number;
  lessonNumber: number;
  lessonTitle: string;
  answers: Record<string, string>;
  mcqScore: number;
  mcqMaxScore: number;
  manualMaxScore: number;
  manualQuestions: ReviewQuestion[];
  submittedAt: string;
};

export const TypingAssessmentReviewQueue: React.FC = () => {
  const [attempts, setAttempts] = useState<ReviewAttempt[]>([]);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    if (!supabase) {
      setMessage('Secure database connection unavailable.');
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.rpc('get_admin_typing_assessment_review_queue');
    if (error || !data?.ok) {
      setMessage(error?.message || 'Review queue load nahi ho saki.');
      setAttempts([]);
    } else {
      const rows = (data.attempts ?? []) as ReviewAttempt[];
      setMessage('');
      setAttempts(rows);
      setScores((current) => {
        const next = { ...current };
        rows.forEach((row) => { if (next[row.id] === undefined) next[row.id] = ''; });
        return next;
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const review = async (attempt: ReviewAttempt) => {
    const scoreText = scores[attempt.id] ?? '';
    const manualScore = Number(scoreText);
    if (!scoreText.trim() || !Number.isFinite(manualScore) || manualScore < 0 || manualScore > attempt.manualMaxScore) {
      setMessage(`Manual score 0 se ${attempt.manualMaxScore} ke darmiyan enter karein.`);
      return;
    }
    if (!supabase) return;
    setBusyId(attempt.id);
    setMessage('');
    const { data, error } = await supabase.rpc('review_typing_assessment', {
      p_attempt_id: attempt.id,
      p_manual_score: manualScore,
      p_teacher_feedback: feedback[attempt.id] ?? '',
    });
    if (error || !data?.ok) {
      setMessage(error?.message || 'Assessment review save nahi ho saka.');
    } else {
      setMessage(`${attempt.studentName} ka assessment review ho gaya. Final score: ${data.totalScore} / ${attempt.mcqMaxScore + attempt.manualMaxScore}`);
      await load();
    }
    setBusyId(null);
  };

  return (
    <section className="mt-5 rounded-xl border border-light-outline-variant bg-light-surface p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline text-title-lg text-midnight-navy">Typing Assessment Review Queue</h3>
          <p className="text-body-sm text-light-on-surface-variant">Short aur long answers ko batch scope ke andar manually mark karein. MCQ marks already server par calculate ho chukay hain.</p>
        </div>
        <button type="button" onClick={() => { void load(); }} disabled={loading} className="min-h-[36px] rounded-lg border border-light-outline-variant px-3 text-label-sm text-midnight-navy">Refresh</button>
      </div>
      {message && <p role="status" className="text-body-sm text-midnight-navy">{message}</p>}
      {loading ? <p className="text-body-sm text-light-on-surface-variant">Review queue load ho rahi hai...</p> : attempts.length === 0 ? (
        <p className="rounded-lg bg-mist p-4 text-body-sm text-light-on-surface-variant">Abhi koi written assessment pending nahi.</p>
      ) : attempts.map((attempt) => (
        <article key={attempt.id} className="rounded-xl border border-light-outline-variant p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="font-label text-label-md text-midnight-navy">{attempt.studentName} · {attempt.studentCode}</div>
              <div className="text-body-xs text-light-on-surface-variant">Batch {attempt.batchNumber} · Lesson {attempt.lessonNumber}: {attempt.lessonTitle}</div>
            </div>
            <div className="rounded-lg bg-mist px-3 py-2 text-body-sm text-midnight-navy">MCQ: <strong>{attempt.mcqScore} / {attempt.mcqMaxScore}</strong></div>
          </div>
          {attempt.manualQuestions.map((question, index) => (
            <div key={question.id} className="rounded-lg bg-mist p-3">
              <div className="font-label text-label-sm text-midnight-navy">Q{index + 1}. {question.prompt} ({question.maxScore} marks)</div>
              <p className="mt-2 whitespace-pre-wrap text-body-sm text-midnight-navy"><strong>Student answer:</strong> {question.studentAnswer}</p>
              {question.answerKey && (
                <p className="mt-2 whitespace-pre-wrap text-body-xs text-light-on-surface-variant">
                  <strong>Marking guide:</strong> {typeof question.answerKey === 'string' ? question.answerKey : question.answerKey.rubric ?? question.answerKey.expected ?? question.answerKey.acceptableAnswers?.join(' / ') ?? 'Use instructor judgement.'}
                </p>
              )}
            </div>
          ))}
          <label className="text-label-sm text-midnight-navy">Manual marks (out of {attempt.manualMaxScore})
            <input type="number" min="0" max={attempt.manualMaxScore} step="0.5" value={scores[attempt.id] ?? ''} onChange={(event) => setScores((current) => ({ ...current, [attempt.id]: event.target.value }))} className="mt-1 w-full rounded-lg border border-light-outline-variant p-2 text-body-sm" />
          </label>
          <label className="text-label-sm text-midnight-navy">Teacher feedback (optional)
            <textarea rows={2} value={feedback[attempt.id] ?? ''} onChange={(event) => setFeedback((current) => ({ ...current, [attempt.id]: event.target.value }))} className="mt-1 w-full rounded-lg border border-light-outline-variant p-2 text-body-sm" />
          </label>
          <button type="button" onClick={() => { void review(attempt); }} disabled={busyId === attempt.id} className="min-h-[42px] rounded-lg bg-midnight-navy px-4 font-label text-label-md text-pure-white disabled:opacity-50">{busyId === attempt.id ? 'Saving review...' : 'Save Review & Final Score'}</button>
        </article>
      ))}
    </section>
  );
};
