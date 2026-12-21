import React, { useEffect, useState } from 'react';
import type { TypingLesson, TypingQuestion } from '../types/academy';

interface Props {
  lessons: TypingLesson[];
  onSave: (lesson: TypingLesson) => Promise<void>;
}

export const TypingLessonInlineEditor: React.FC<Props> = ({ lessons, onSave }) => {
  const [lessonId, setLessonId] = useState(lessons[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetWpm, setTargetWpm] = useState('25');
  const [questionsJson, setQuestionsJson] = useState('[]');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const selected = lessons.find((lesson) => lesson.id === lessonId);

  useEffect(() => {
    if (!lessonId && lessons[0]) setLessonId(lessons[0].id);
  }, [lessonId, lessons]);

  useEffect(() => {
    if (!selected) return;
    setTitle(selected.title);
    setContent(selected.content);
    setTargetWpm(String(selected.targetWpm));
    setQuestionsJson(JSON.stringify(selected.questions ?? [], null, 2));
    setMessage('');
  }, [lessonId, lessons]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    let questions: TypingQuestion[];
    try {
      questions = JSON.parse(questionsJson) as TypingQuestion[];
      if (!Array.isArray(questions) || questions.length !== 10) {
        setMessage('Har lesson ke exactly 10 questions honay chahiye.');
        return;
      }
      const wpm = Number(targetWpm);
      if (!title.trim() || !content.trim() || !Number.isInteger(wpm) || wpm < 1 || wpm > 200) {
        setMessage('Title, passage aur 1–200 ke darmiyan valid target WPM required hai.');
        return;
      }
      setBusy(true);
      await onSave({ ...selected, title: title.trim(), content: content.trim(), targetWpm: wpm, questions });
      setMessage('Lesson aur 10 assessment questions save ho gaye.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Questions JSON valid nahi hai.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="mt-4 rounded-xl border border-light-outline-variant bg-light-surface p-4 flex flex-col gap-3">
      <div>
        <h3 className="font-headline text-title-md text-midnight-navy">Inline Lesson Editor</h3>
        <p className="text-body-xs text-light-on-surface-variant">Lesson content aur assessment questions yahin edit karein. Save par selected lesson ke 10 questions replace honge.</p>
      </div>
      <select value={lessonId} onChange={(event) => setLessonId(event.target.value)} className="min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm">
        {lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>Lesson {lesson.lessonNumber} · {lesson.language.toUpperCase()} · {lesson.title}</option>)}
      </select>
      {selected ? (
        <>
          <label className="text-label-sm text-midnight-navy">Lesson title
            <input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 w-full rounded-lg border border-light-outline-variant p-2 text-body-sm" />
          </label>
          <label className="text-label-sm text-midnight-navy">Target WPM
            <input type="number" min="1" max="200" value={targetWpm} onChange={(event) => setTargetWpm(event.target.value)} className="mt-1 w-full rounded-lg border border-light-outline-variant p-2 text-body-sm" />
          </label>
          <label className="text-label-sm text-midnight-navy">Typing passage
            <textarea rows={4} value={content} onChange={(event) => setContent(event.target.value)} className="mt-1 w-full rounded-lg border border-light-outline-variant p-2 text-body-sm" />
          </label>
          <label className="text-label-sm text-midnight-navy">10 assessment questions (JSON)
            <textarea rows={12} value={questionsJson} onChange={(event) => setQuestionsJson(event.target.value)} spellCheck={false} className="mt-1 w-full rounded-lg border border-light-outline-variant p-3 font-mono text-xs" />
          </label>
          <p className="text-body-xs text-light-on-surface-variant">MCQ answerKey: {"{ correctKey: 'A' }"}. Short/long answers mein answerKey.expected ya answerKey.rubric use karein. Correct answers student ko kabhi expose nahi hotay.</p>
          {message && <p role="status" className="text-body-sm text-midnight-navy">{message}</p>}
          <button type="submit" disabled={busy} className="min-h-[42px] rounded-lg bg-midnight-navy px-4 font-label text-label-md text-pure-white disabled:opacity-50">{busy ? 'Saving...' : 'Save Lesson & Questions'}</button>
        </>
      ) : <p className="text-body-sm text-light-on-surface-variant">No published typing lessons found.</p>}
    </form>
  );
};
