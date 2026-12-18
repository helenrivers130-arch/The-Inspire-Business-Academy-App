import { getAcademyToday, type BatchNumber } from './domain';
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
    title: 'Daily Test Sample Template (20 MCQs)',
    date: '2026-12-19',
    durationMinutes: 25,
    batchNumber: 'all',
    questions: [
      { prompt: 'MS Excel mein numbers ka total nikalne ke liye kaunsa formula use hota hai?', options: ['SUM', 'COUNT', 'TRIM', 'LEFT'], correctKey: 'A', moduleCode: 'MS_OFFICE' },
      { prompt: 'MS Word mein document ke headings ko consistent format dene ke liye kya use hota hai?', options: ['Styles', 'WordArt', 'Mail Merge', 'Track Changes'], correctKey: 'A', moduleCode: 'MS_OFFICE' },
      { prompt: 'PowerPoint mein tamam slides ka common layout ek jagah se badalne ke liye kya use hota hai?', options: ['Slide Master', 'Presenter View', 'Animation Pane', 'Notes Page'], correctKey: 'A', moduleCode: 'MS_OFFICE' },
      { prompt: 'CSS Grid ka bunyadi maqsad kya hai?', options: ['Two-dimensional page layout', 'Audio editing', 'Database backup', 'Email sending'], correctKey: 'A', moduleCode: 'WEB_DEV' },
      { prompt: 'HTML mein doosre page ka link banane ke liye kaunsa element use hota hai?', options: ['<a>', '<p>', '<img>', '<table>'], correctKey: 'A', moduleCode: 'WEB_DEV' },
      { prompt: 'JavaScript mein block-scoped variable declare karne ke liye kaunsa keyword use hota hai?', options: ['let', 'goto', 'define', 'style'], correctKey: 'A', moduleCode: 'WEB_DEV' },
      { prompt: 'AI website prompt ko behtar banane ke liye kya shamil karna chahiye?', options: ['Goal, audience aur required features', 'Sirf random emojis', 'Unrelated paragraphs', 'Koi context nahi'], correctKey: 'A', moduleCode: 'AI_WEB_DEV' },
      { prompt: 'Phishing email ki aam nishani kya hoti hai?', options: ['Urgent pressure aur suspicious link', 'Known sender aur expected attachment', 'Correct official domain', 'No request for information'], correctKey: 'A', moduleCode: 'COMP_BASICS' },
      { prompt: 'Canva design ko print ke liye export karte waqt aam tor par kaunsa format munasib hota hai?', options: ['PDF Print', 'MP3', 'EXE', 'CSV'], correctKey: 'A', moduleCode: 'GRAPHIC_DESIGN' },
      { prompt: 'Video editor mein clips ko arrange karne wali horizontal workspace ko kya kehte hain?', options: ['Timeline', 'Formula bar', 'Slide sorter', 'Address bar'], correctKey: 'A', moduleCode: 'VIDEO_EDITING' },
      { prompt: 'Typing accuracy ka behtareen matlab kya hai?', options: ['Sahi type kiye gaye characters ka ratio', 'Sirf keyboard ki speed', 'Screen brightness', 'Mouse clicks per minute'], correctKey: 'A', moduleCode: 'BILINGUAL_TYPING' },
      { prompt: 'Urdu phonetic typing mein letters aam tor par kis bunyaad par map hotay hain?', options: ['Roman keyboard sounds', 'Random number order', 'Mouse position', 'Screen size'], correctKey: 'A', moduleCode: 'BILINGUAL_TYPING' },
      { prompt: 'Windows mein file save karne ka common keyboard shortcut kya hai?', options: ['Ctrl + S', 'Ctrl + P', 'Alt + F4', 'Ctrl + W'], correctKey: 'A', moduleCode: 'COMP_BASICS' },
      { prompt: 'Browser cache ka bunyadi faida kya hai?', options: ['Frequently used resources ko dobara jaldi load karna', 'Password sab ko dikhana', 'Internet disconnect karna', 'Files ko permanently delete karna'], correctKey: 'A', moduleCode: 'COMP_BASICS' },
      { prompt: 'Spreadsheet mein absolute cell reference ki misaal kaunsi hai?', options: ['$A$1', 'A1', 'A:A', '1A'], correctKey: 'A', moduleCode: 'MS_OFFICE' },
      { prompt: 'Social media account ko secure rakhne ke liye kya karna chahiye?', options: ['Strong unique password aur two-factor authentication', 'Password public post karna', 'Unknown links par login karna', 'Same password har jagah use karna'], correctKey: 'A', moduleCode: 'SOCIAL_MEDIA' },
      { prompt: 'Responsive website ke liye viewport meta tag ka maqsad kya hai?', options: ['Mobile viewport ko device width ke mutabiq set karna', 'Audio volume set karna', 'Database connect karna', 'Images ko delete karna'], correctKey: 'A', moduleCode: 'WEB_DEV' },
      { prompt: 'Android app ko camera use karne ke liye aam tor par kya darkar hota hai?', options: ['Relevant permission', 'A spreadsheet formula', 'A slide transition', 'A CSS selector'], correctKey: 'A', moduleCode: 'ANDROID_APP' },
      { prompt: 'Database table mein primary key ka kaam kya hai?', options: ['Har record ko uniquely identify karna', 'Text ko bold karna', 'Image crop karna', 'Video render karna'], correctKey: 'A', moduleCode: 'COMP_BASICS' },
      { prompt: 'Portable document ko share karne ke liye kaunsa common file format use hota hai?', options: ['PDF', 'MP4', 'MP3', 'EXE'], correctKey: 'A', moduleCode: 'COMP_BASICS' },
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
      : getAcademyToday();

  const durationRaw = Number(obj.durationMinutes ?? (typeof obj.durationSeconds === 'number' ? obj.durationSeconds / 60 : 25));
  if (durationRaw !== 25) errors.push('Daily Test ki duration fixed 25 minutes hai.');
  const durationMinutes = 25;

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

  if (!Array.isArray(obj.questions) || obj.questions.length < 20 || obj.questions.length > 40) {
    errors.push('"questions" array mein 20 se 40 MCQs honay chahiyen.');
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
  const sample = JSON.parse(SAMPLE_DAILY_TEST_JSON) as Record<string, unknown>;
  sample.date = getAcademyToday();
  const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'inspire-academy-daily-test-sample.json';
  a.click();
  URL.revokeObjectURL(url);
}
