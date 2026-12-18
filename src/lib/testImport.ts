import type { BatchNumber } from './domain';
import type { DailyTestQuestion } from '../types/academy';

export interface ParsedDailyTestDraft {
  title: string;
  date: string;
  durationMinutes: number;
  targetAllBatches: boolean;
  batchNumber: BatchNumber;
  questions: DailyTestQuestion[];
}

export type ParseDailyTestResult =
  | { ok: true; test: ParsedDailyTestDraft }
  | { ok: false; errors: string[] };

const KEYS: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];

export const SAMPLE_DAILY_TEST_JSON = JSON.stringify(
  {
    title: 'MS Excel, AI Tools & Web Basics (Sample 5 MCQs)',
    date: '2026-12-18',
    durationMinutes: 25,
    batchNumber: 'all',
    questions: [
      {
        prompt: 'MS Excel mein kisi table ke pehle column se value dhoondh kar doosre column se result lane ke liye kaunsa formula istemal hota hai?',
        options: ['VLOOKUP', 'SUMIF', 'CONCAT', 'TRIM'],
        correctKey: 'A',
        moduleCode: 'MS_OFFICE',
      },
      {
        prompt: 'Responsive website layout banane ke liye mobile aur desktop dono par kaunsa CSS layout sab se behtareen hai?',
        options: ['Fixed pixels', 'Flexbox & CSS Grid', 'HTML Table', 'Float only'],
        correctKey: 'B',
        moduleCode: 'WEB_DEV',
      },
      {
        prompt: 'AI website prompt likhte waqt sab se zaroori cheez kya hai?',
        options: [
          'Sirf 1 lafz likhna',
          'Clear goal, audience aur features ki tafseel dena',
          'Screen brightness badhana',
          'Random emoji paste karna',
        ],
        correctKey: 'B',
        moduleCode: 'AI_WEB_DEV',
      },
      {
        prompt: 'Daily Typing mein 12-minute active practice rule ka maqsad kya hai?',
        options: [
          'Timer band karna',
          'Rozana genuine typing speed aur accuracy behtar banana',
          'Sirf Spacebar dabana',
          'Keyboard chhupana',
        ],
        correctKey: 'B',
        moduleCode: 'BILINGUAL_TYPING',
      },
      {
        prompt: 'Academy ke official answer keys kis waqt (PKT) students ke liye release hotay hain?',
        options: ['Subah 8:00 AM', 'Dopehr 12:00 PM', 'Sham 7:00 PM (19:00 PKT)', 'Raat 12:00 AM'],
        correctKey: 'C',
        moduleCode: 'COMP_BASICS',
      },
    ],
  },
  null,
  2
);

function normalizeOptions(raw: unknown): { ok: true; options: { key: 'A' | 'B' | 'C' | 'D'; text: string }[] } | { ok: false; error: string } {
  if (!Array.isArray(raw) || raw.length !== 4) {
    return { ok: false, error: 'Har sawal mein bilkul 4 options (A, B, C, D) honay chahiyen.' };
  }

  const normalized: { key: 'A' | 'B' | 'C' | 'D'; text: string }[] = [];
  for (let i = 0; i < 4; i += 1) {
    const item = raw[i];
    if (typeof item === 'string' && item.trim()) {
      normalized.push({ key: KEYS[i], text: item.trim() });
    } else if (item && typeof item === 'object' && 'text' in item && typeof (item as { text: unknown }).text === 'string') {
      const obj = item as { key?: string; text: string };
      const k = obj.key && KEYS.includes(obj.key.toUpperCase() as 'A' | 'B' | 'C' | 'D')
        ? (obj.key.toUpperCase() as 'A' | 'B' | 'C' | 'D')
        : KEYS[i];
      if (!obj.text.trim()) {
        return { ok: false, error: `Option ${k} khali nahi ho sakta.` };
      }
      normalized.push({ key: k, text: obj.text.trim() });
    } else {
      return { ok: false, error: `Option ${KEYS[i]} ka format ghalat ya khali hai.` };
    }
  }
  return { ok: true, options: normalized };
}

function normalizeCorrectKey(q: Record<string, unknown>): 'A' | 'B' | 'C' | 'D' | null {
  const rawKey = q.correctKey ?? q.correctAnswer ?? q.answer;
  if (typeof rawKey === 'string') {
    const up = rawKey.trim().toUpperCase();
    if (KEYS.includes(up as 'A' | 'B' | 'C' | 'D')) return up as 'A' | 'B' | 'C' | 'D';
  }
  if (typeof q.correctIndex === 'number' && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3) {
    return KEYS[q.correctIndex];
  }
  return null;
}

export function parseDailyTestJson(jsonText: string): ParseDailyTestResult {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    return { ok: false, errors: ['Pehle .json file select karein ya JSON text paste karein.'] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      errors: ['JSON format ghalat hai. Braces { }, quotes " " aur commas check karein.'],
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      errors: ['Root JSON object { "title": "...", "questions": [...] } hona chahiye.'],
    };
  }

  const obj = parsed as Record<string, unknown>;
  const errors: string[] = [];

  const title = typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : '';
  if (!title) {
    errors.push('Test ka "title" lazmi darj karein.');
  }

  const date =
    typeof obj.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.date.trim())
      ? obj.date.trim()
      : '2026-12-18';

  const durationRaw = Number(obj.durationMinutes ?? (typeof obj.durationSeconds === 'number' ? obj.durationSeconds / 60 : 25));
  const durationMinutes =
    Number.isFinite(durationRaw) && durationRaw >= 5 && durationRaw <= 120
      ? Math.round(durationRaw)
      : 25;

  let targetAllBatches = true;
  let batchNumber: BatchNumber = 1;
  if (obj.batchNumber === 1 || obj.batchNumber === 2 || obj.batchNumber === 3 || obj.batchNumber === 4) {
    targetAllBatches = false;
    batchNumber = obj.batchNumber;
  } else if (typeof obj.batchNumber === 'string' && obj.batchNumber.toLowerCase() !== 'all') {
    const num = Number(obj.batchNumber);
    if (num === 1 || num === 2 || num === 3 || num === 4) {
      targetAllBatches = false;
      batchNumber = num;
    }
  }

  if (!Array.isArray(obj.questions) || obj.questions.length === 0) {
    errors.push('"questions" array mein kam az kam 1 MCQ sawal hona chahiye.');
    return { ok: false, errors };
  }

  const questions: DailyTestQuestion[] = [];
  obj.questions.forEach((rawQ, idx) => {
    const qNum = idx + 1;
    if (!rawQ || typeof rawQ !== 'object' || Array.isArray(rawQ)) {
      errors.push(`Sawal #${qNum}: Object format ghalat hai.`);
      return;
    }
    const q = rawQ as Record<string, unknown>;
    const prompt = String(q.prompt ?? q.question ?? '').trim();
    if (!prompt) {
      errors.push(`Sawal #${qNum}: "prompt" (sawal ka text) khali hai.`);
    }

    const optRes = normalizeOptions(q.options);
    if (!optRes.ok) {
      errors.push(`Sawal #${qNum}: ${optRes.error}`);
      return;
    }

    const correctKey = normalizeCorrectKey(q);
    if (!correctKey) {
      errors.push(`Sawal #${qNum}: "correctKey" (A, B, C ya D) ya "correctIndex" (0–3) zaroori hai.`);
      return;
    }

    if (prompt) {
      questions.push({
        id: typeof q.id === 'string' && q.id.trim() ? q.id.trim() : `json-q-${Date.now()}-${qNum}`,
        prompt,
        options: optRes.options,
        correctKey,
        moduleCode: typeof q.moduleCode === 'string' && q.moduleCode.trim() ? q.moduleCode.trim() : undefined,
      });
    }
  });

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    test: {
      title,
      date,
      durationMinutes,
      targetAllBatches,
      batchNumber,
      questions,
    },
  };
}

export function downloadSampleDailyTestJson(): void {
  const blob = new Blob([SAMPLE_DAILY_TEST_JSON], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'inspire-academy-daily-test-sample.json';
  a.click();
  URL.revokeObjectURL(url);
}
