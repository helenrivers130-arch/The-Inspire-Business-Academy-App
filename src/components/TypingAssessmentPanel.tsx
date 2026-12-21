import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

type AssessmentQuestion = {
  id: string;
  questionType: 'mcq' | 'short' | 'long';
  prompt: string;
  options?: Array<{ key: string; text: string }>;
  maxScore: number;
  displayOrder: number;
};

type AssessmentAttempt = {
  id: string;
  answers: Record<string, string>;
  mcqScore: number;
  mcqMaxScore: number;
  manualScore: number | null;
  manualMaxScore: number;
  totalScore: number | null;
  status: 'pending_review' | 'auto_graded' | 'reviewed';
  teacherFeedback?: string | null;
  submittedAt: string;
  reviewedAt?: string | null;
};

type AssessmentPayload = {
  ok: boolean;
  questions: AssessmentQuestion[];
  attempt: AssessmentAttempt | null;
};

interface Props {
  lessonId: string;
  typingSessionId: string;
  lessonTitle: string;
}

export const TypingAssessmentPanel: React.FC<Props> = ({ lessonId, typingSessionId, lessonTitle }) => {
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [attempt, setAttempt] = useState<AssessmentAttempt | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAssessment = useCallback(async () => {
    if (!supabase) {
      setError('Secure connection unavailable. Please try again later.');
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error: loadError } = await supabase.rpc('get_student_typing_assessment', {
      p_lesson_id: lessonId,
    });
    if (loadError || !data?.ok) {
      setError(loadError?.message || 'Assessment is not available yet.');
      setLoading(false);
      return;
    }
    const payload = data as AssessmentPayload;
    setQuestions(payload.questions ?? []);
    setAttempt(payload.attempt ?? null);
    setAnswers(payload.attempt?.answers ?? {});
    setError('');
    setLoading(false);
  }, [lessonId]);

  useEffect(() => {
    void loadAssessment();
  }, [loadAssessment]);

  const handleSubmit = async () => {
    if (!supabase || questions.length !== 10) return;
    const unanswered = questions.find((question) => !answers[question.id]?.trim());
    if (unanswered) {
      setError('Please answer all 10 questions before submitting.');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccess('');
    const { data, error: submitError } = await supabase.rpc('submit_student_typing_assessment', {
      p_lesson_id: lessonId,
      p_typing_session_id: typingSessionId,
      p_answers: answers,
    });
    if (submitError || !data?.ok) {
      setError(submitError?.message || 'Assessment could not be submitted.');
      setSubmitting(false);
      return;
    }
    setSuccess('Assessment submitted successfully.');
    await loadAssessment();
    setSubmitting(false);
  };

  return (
    <section className="mt-5 rounded-xl border border-light-outline-variant bg-light-surface p-5 flex flex-col gap-4">
      <div>
        <div className="font-headline text-title-lg text-midnight-navy">Lesson {lessonTitle} Assessment</div>
        <p className="mt-1 text-body-sm text-light-on-surface-variant">
          Typing WPM aur accuracy is assessment se separate hain. MCQs automatically mark honge; written answers teacher review karega.
        </p>
      </div>

      {loading ? (
        <p className="text-body-sm text-light-on-surface-variant">Assessment load ho raha hai...</p>
      ) : error && questions.length === 0 ? (
        <div role="alert" className="rounded-lg border border-warning/40 bg-warning-soft p-3 text-body-sm text-midnight-navy">{error}</div>
      ) : attempt ? (
        <div className="rounded-lg border border-light-outline-variant bg-mist p-4 flex flex-col gap-2">
          <div className="font-label text-label-md text-midnight-navy">
            {attempt.status === 'pending_review' ? 'Submitted — Teacher Review Pending' : 'Assessment Result'}
          </div>
          <div className="text-body-sm text-midnight-navy">
            Automatic MCQ score: <strong>{attempt.mcqScore} / {attempt.mcqMaxScore}</strong>
          </div>
          {attempt.status === 'pending_review' ? (
            <p className="text-body-sm text-light-on-surface-variant">Short/long answers teacher review ke baad final total score show hoga.</p>
          ) : (
            <div className="text-body-sm text-midnight-navy">
              Final score: <strong>{attempt.totalScore ?? attempt.mcqScore} / {attempt.mcqMaxScore + attempt.manualMaxScore}</strong>
            </div>
          )}
          {attempt.teacherFeedback && <p className="text-body-sm text-midnight-navy">Teacher feedback: {attempt.teacherFeedback}</p>}
        </div>
      ) : (
        <>
          {questions.map((question, index) => (
            <div key={question.id} className="rounded-lg border border-light-outline-variant p-4 flex flex-col gap-3">
              <div className="font-label text-label-md text-midnight-navy">Q{index + 1}. {question.prompt}</div>
              {question.questionType === 'mcq' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(question.options ?? []).map((option) => (
                    <label key={option.key} className={`flex items-center gap-2 rounded-lg border p-3 text-body-sm cursor-pointer ${answers[question.id] === option.key ? 'border-light-primary bg-light-primary-container' : 'border-light-outline-variant'}`}>
                      <input
                        type="radio"
                        name={question.id}
                        value={option.key}
                        checked={answers[question.id] === option.key}
                        onChange={() => setAnswers((current) => ({ ...current, [question.id]: option.key }))}
                      />
                      <span><strong>{option.key}.</strong> {option.text}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  rows={question.questionType === 'long' ? 5 : 2}
                  value={answers[question.id] ?? ''}
                  onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
                  placeholder={question.questionType === 'long' ? 'Apna tafseeli jawab likhein...' : 'Mukhtasar jawab likhein...'}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface p-3 text-body-sm text-midnight-navy"
                />
              )}
              <div className="text-label-xs text-light-on-surface-variant">Maximum marks: {question.maxScore}</div>
            </div>
          ))}
          {error && <p role="alert" className="text-body-sm text-danger">{error}</p>}
          <button
            type="button"
            onClick={() => { void handleSubmit(); }}
            disabled={submitting || questions.length !== 10}
            className="min-h-[44px] rounded-lg bg-midnight-navy px-5 font-label text-label-md text-pure-white disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit 10-Question Assessment'}
          </button>
        </>
      )}
      {success && <p className="text-body-sm text-success">{success}</p>}
    </section>
  );
};
