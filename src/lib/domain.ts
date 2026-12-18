export type Role = 'super_admin' | 'batch_admin' | 'student' | 'public';
export type BatchNumber = 1 | 2 | 3 | 4;
export type LanguageCode = 'en' | 'ur';
export type AttendanceStatus = 'present' | 'absent' | 'leave' | 'holiday';

export interface BatchDefinition {
  id: string;
  batchNumber: BatchNumber;
  label: string;
  groupType: 'girls' | 'boys';
  startTime: string; // HH:MM 24h PKT
  endTime: string;   // HH:MM 24h PKT
  displayWindow: string;
}

export const BATCHES: BatchDefinition[] = [
  {
    id: 'batch-1',
    batchNumber: 1,
    label: 'Batch 1 • Girls',
    groupType: 'girls',
    startTime: '10:00',
    endTime: '12:00',
    displayWindow: '10:00 AM – 12:00 PM PKT',
  },
  {
    id: 'batch-2',
    batchNumber: 2,
    label: 'Batch 2 • Boys',
    groupType: 'boys',
    startTime: '12:00',
    endTime: '14:00',
    displayWindow: '12:00 PM – 02:00 PM PKT',
  },
  {
    id: 'batch-3',
    batchNumber: 3,
    label: 'Batch 3 • Girls',
    groupType: 'girls',
    startTime: '14:00',
    endTime: '16:00',
    displayWindow: '02:00 PM – 04:00 PM PKT',
  },
  {
    id: 'batch-4',
    batchNumber: 4,
    label: 'Batch 4 • Boys',
    groupType: 'boys',
    startTime: '17:00',
    endTime: '19:00',
    displayWindow: '05:00 PM – 07:00 PM PKT',
  },
];

export interface CurriculumModule {
  order: number;
  code: string;
  name: string;
  nameUr: string;
  summary: string;
  summaryUr: string;
  submodules?: string[];
  icon: string;
  track: 'office' | 'creative' | 'web_ai' | 'typing';
}

export const ALL_IN_ONE_MODULES: CurriculumModule[] = [
  {
    order: 1,
    code: 'COMP_BASICS',
    name: 'Computer Basics',
    nameUr: 'کمپیوٹر بیسکس',
    summary: 'Operating systems, file management, hardware literacy, and safe internet fundamentals.',
    summaryUr: 'آپریٹنگ سسٹم، فائل مینجمنٹ، ہارڈویئر کی سمجھ اور محفوظ انٹرنیٹ کا استعمال۔',
    icon: 'computer',
    track: 'office',
  },
  {
    order: 2,
    code: 'MS_OFFICE',
    name: 'MS Office Suite',
    nameUr: 'ایم ایس آفس سوٹ',
    summary: 'Complete workplace automation across Word, Excel, and PowerPoint.',
    summaryUr: 'ورڈ، ایکسل اور پاورپوائنٹ میں مکمل دفتری مہارت اور آٹومیشن۔',
    submodules: ['MS Word', 'MS Excel', 'MS PowerPoint'],
    icon: 'description',
    track: 'office',
  },
  {
    order: 3,
    code: 'GRAPHIC_DESIGN',
    name: 'Graphic Design',
    nameUr: 'گرافک ڈیزائننگ',
    summary: 'Branding, social media creatives, print layouts, typography, and visual composition.',
    summaryUr: 'برانڈنگ، سوشل میڈیا پوسٹس، پرنٹ لے آؤٹ، ٹائپوگرافی اور بصری ڈیزائن۔',
    icon: 'brush',
    track: 'creative',
  },
  {
    order: 4,
    code: 'VIDEO_EDITING',
    name: 'Video Editing',
    nameUr: 'ویڈیو ایڈیٹنگ',
    summary: 'Timeline storytelling, audio cleanup, color balance, reels, and YouTube production.',
    summaryUr: 'ٹائم لائن ایڈیٹنگ، آڈیو صفائی، کلر بیلنس، ریلز اور یوٹیوب ویڈیو پروڈکشن۔',
    icon: 'movie_edit',
    track: 'creative',
  },
  {
    order: 5,
    code: 'WEB_DEV',
    name: 'Web Development',
    nameUr: 'ویب ڈویلپمنٹ',
    summary: 'Responsive HTML, CSS, JavaScript, and modern client-ready website engineering.',
    summaryUr: 'رِسپانسو ایچ ٹی ایم ایل، سی ایس ایس، جاوا اسکرپٹ اور جدید ویب سائٹ تیاری۔',
    icon: 'code',
    track: 'web_ai',
  },
  {
    order: 6,
    code: 'BILINGUAL_TYPING',
    name: 'Bilingual Typing & Office Automation',
    nameUr: 'دو لسانی ٹائپنگ اور آفس آٹومیشن',
    summary: 'English QWERTY and Urdu Phonetic touch typing with 10 progressive lessons.',
    summaryUr: 'انگریزی اور اردو فونیٹک ٹائپنگ کی 10 مرحلہ وار مشقیں اور دفتری کام۔',
    icon: 'keyboard',
    track: 'typing',
  },
  {
    order: 7,
    code: 'YOUTUBE',
    name: 'YouTube',
    nameUr: 'یوٹیوب',
    summary: 'Channel architecture, thumbnails, retention pacing, SEO, and monetization rules.',
    summaryUr: 'چینل سیٹ اپ، تھمب نیل، ویڈیو ایس ای او اور مونیٹائزیشن کے اصول۔',
    icon: 'smart_display',
    track: 'creative',
  },
  {
    order: 8,
    code: 'FACEBOOK',
    name: 'Facebook',
    nameUr: 'فیس بک',
    summary: 'Business page growth, content calendars, Meta Suite publishing, and audience insights.',
    summaryUr: 'بزنس پیج مینجمنٹ، کونٹینٹ کیلنڈر اور میٹا بزنس سوٹ کا عملی استعمال۔',
    icon: 'campaign',
    track: 'creative',
  },
  {
    order: 9,
    code: 'AI_WEB_DEV',
    name: 'AI Website Development',
    nameUr: 'اے آئی ویب سائٹ ڈویلپمنٹ',
    summary: 'Prompt-driven architecture, rapid UI prototyping, verification, and deployment.',
    summaryUr: 'اے آئی کی مدد سے جدید ویب ایپس کی منصوبہ بندی، جانچ اور ڈیپلائمنٹ۔',
    icon: 'auto_awesome',
    track: 'web_ai',
  },
  {
    order: 10,
    code: 'ANDROID_DEV',
    name: 'Android App Development',
    nameUr: 'اینڈرائیڈ ایپ ڈویلپمنٹ',
    summary: 'Mobile interface architecture, screens, local data persistence, and APK packaging.',
    summaryUr: 'موبائل ایپ انٹرفیس، اسکرین فلو، ڈیٹا اسٹوریج اور ایپ کی تیاری۔',
    icon: 'android',
    track: 'web_ai',
  },
];

export const DAILY_TYPING_SLOT_SECONDS = 20 * 60; // 1200 seconds
export const DAILY_TYPING_MIN_ACTIVE_SECONDS = 12 * 60; // 720 seconds
export const DAILY_TEST_DURATION_SECONDS = 25 * 60; // 1500 seconds
export const ANSWER_KEY_RELEASE_HOUR_PKT = 19; // 7:00 PM PKT

export const RANKING_WEIGHTS = {
  typing: 0.35,
  typingEnglish: 0.175,
  typingUrdu: 0.175,
  dailyTest: 0.3,
  diary: 0.1,
  attendance: 0.15,
  punctuality: 0.1,
} as const;

export function formatPKR(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const absFormatted = Math.abs(rounded).toLocaleString('en-US');
  return rounded < 0 ? `-Rs. ${absFormatted}/-` : `Rs. ${absFormatted}/-`;
}

export interface InstallmentCalculationInput {
  totalFee: number;
  admissionFee: number;
  durationMonths: number;
  feeIncludesAdmission: boolean;
}

export interface InstallmentCalculationResult {
  tuitionTotal: number;
  admissionFee: number;
  totalPayable: number;
  durationMonths: number;
  monthlyInstallment: number;
  formulaDescription: string;
}

export function calculateMonthlyInstallment(
  input: InstallmentCalculationInput
): InstallmentCalculationResult {
  const durationMonths = Math.max(1, Math.floor(input.durationMonths));
  const totalFee = Math.max(0, input.totalFee);
  const admissionFee = Math.max(0, input.admissionFee);

  if (input.feeIncludesAdmission) {
    const tuitionTotal = Math.max(0, totalFee - admissionFee);
    const monthlyInstallment = Math.round((tuitionTotal / durationMonths) * 100) / 100;
    return {
      tuitionTotal,
      admissionFee,
      totalPayable: totalFee,
      durationMonths,
      monthlyInstallment,
      formulaDescription: `(${formatPKR(totalFee)} − ${formatPKR(admissionFee)}) ÷ ${durationMonths} months`,
    };
  }

  const monthlyInstallment = Math.round((totalFee / durationMonths) * 100) / 100;
  return {
    tuitionTotal: totalFee,
    admissionFee,
    totalPayable: totalFee + admissionFee,
    durationMonths,
    monthlyInstallment,
    formulaDescription: `${formatPKR(totalFee)} ÷ ${durationMonths} months (+ ${formatPKR(admissionFee)} admission fee)`,
  };
}

export function calculateNetCashPosition(collectedFees: number, recordedExpenses: number): number {
  return Math.round((collectedFees - recordedExpenses) * 100) / 100;
}

export interface OverallScoreInput {
  englishTypingScore: number; // 0..100
  urduTypingScore: number;    // 0..100
  dailyTestScore: number;     // 0..100
  diaryScore: number;         // 0..100
  attendanceScore: number;    // 0..100
  punctualityScore: number;   // 0..100
}

export function calculateUnifiedOverallScore(input: OverallScoreInput): number {
  const clamp = (v: number) => Math.max(0, Math.min(100, v));
  const weighted =
    clamp(input.englishTypingScore) * RANKING_WEIGHTS.typingEnglish +
    clamp(input.urduTypingScore) * RANKING_WEIGHTS.typingUrdu +
    clamp(input.dailyTestScore) * RANKING_WEIGHTS.dailyTest +
    clamp(input.diaryScore) * RANKING_WEIGHTS.diary +
    clamp(input.attendanceScore) * RANKING_WEIGHTS.attendance +
    clamp(input.punctualityScore) * RANKING_WEIGHTS.punctuality;

  return Math.round(weighted * 100) / 100;
}

/**
 * English and Urdu alternate on instructional days (Mon-Fri), starting English on day 1.
 */
export function getDailyTypingLanguage(instructionalDayIndex: number): LanguageCode {
  const day = Math.max(1, Math.floor(instructionalDayIndex));
  return day % 2 === 1 ? 'en' : 'ur';
}

export function isDailyTypingComplete(activeSeconds: number): boolean {
  return activeSeconds >= DAILY_TYPING_MIN_ACTIVE_SECONDS;
}

/**
 * Answer key remains hidden until the final batch closes at 19:00 PKT.
 */
export function isAnswerKeyReleased(pktHour: number, pktMinute = 0): boolean {
  return pktHour > ANSWER_KEY_RELEASE_HOUR_PKT || (pktHour === ANSWER_KEY_RELEASE_HOUR_PKT && pktMinute >= 0);
}

export interface ClassTimelineBlock {
  code: 'typing' | 'revision' | 'daily_test' | 'lecture' | 'diary';
  label: string;
  labelUr: string;
  durationMinutes: number;
  startOffsetMinutes: number;
  route?: string;
}

export function getClassTimelineForBatch(batchNumber: BatchNumber): ClassTimelineBlock[] {
  const isBatch4 = batchNumber === 4;
  return [
    {
      code: 'typing',
      label: 'Daily Typing',
      labelUr: 'روزانہ ٹائپنگ',
      durationMinutes: 20,
      startOffsetMinutes: 0,
      route: '/student/daily-typing',
    },
    {
      code: 'revision',
      label: isBatch4 ? 'Maghrib Prayer' : 'Revision',
      labelUr: isBatch4 ? 'نمازِ مغرب' : 'دہرائی',
      durationMinutes: 25,
      startOffsetMinutes: 20,
    },
    {
      code: 'daily_test',
      label: 'Daily Test',
      labelUr: 'روزانہ ٹیسٹ',
      durationMinutes: 25,
      startOffsetMinutes: 45,
      route: '/student/daily-test',
    },
    {
      code: 'lecture',
      label: 'Teacher Lecture',
      labelUr: 'استاد کا لیکچر',
      durationMinutes: 35,
      startOffsetMinutes: 70,
    },
    {
      code: 'diary',
      label: 'Daily Diary',
      labelUr: 'روزانہ ڈائری',
      durationMinutes: 15,
      startOffsetMinutes: 105,
      route: '/student/daily-diary',
    },
  ];
}

export function canAdminAccessBatch(
  role: Role,
  assignedBatchId: string | null,
  targetBatchId: string
): boolean {
  if (role === 'super_admin') return true;
  if (role === 'batch_admin') {
    return Boolean(assignedBatchId && assignedBatchId === targetBatchId);
  }
  return false;
}

export function canStudentAccessRecord(actorStudentId: string, recordStudentId: string): boolean {
  return Boolean(actorStudentId && actorStudentId === recordStudentId);
}

export function calculateLateMinutes(batchStartHHMM: string, checkInHHMM: string): number {
  const [bh, bm] = batchStartHHMM.split(':').map(Number);
  const [ch, cm] = checkInHHMM.split(':').map(Number);
  if ([bh, bm, ch, cm].some((n) => Number.isNaN(n))) return 0;
  const diff = ch * 60 + cm - (bh * 60 + bm);
  return Math.max(0, diff);
}

export function validateDiaryImageFile(sizeBytes: number, mimeType: string): { valid: boolean; reason?: string } {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(mimeType)) {
    return { valid: false, reason: 'Only JPG, PNG, or WebP images are supported.' };
  }
  const maxBytes = 20 * 1024 * 1024;
  if (sizeBytes <= 0 || sizeBytes > maxBytes) {
    return { valid: false, reason: 'Original diary image must be 20 MB or smaller before compression.' };
  }
  return { valid: true };
}

export function validatePortfolioImageFile(sizeBytes: number, mimeType: string): { valid: boolean; reason?: string } {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(mimeType)) {
    return { valid: false, reason: 'Only JPG, PNG, or WebP images are supported.' };
  }
  const maxBytes = 5 * 1024 * 1024;
  if (sizeBytes > maxBytes) {
    return { valid: false, reason: 'Portfolio image must be 5 MB or smaller.' };
  }
  return { valid: true };
}

export function buildWhatsAppReportDraftUrl(phoneE164Digits: string, summaryText: string): string {
  const cleanDigits = phoneE164Digits.replace(/\D/g, '');
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(summaryText)}`;
}

export function getPKTClockNow(): { dateStr: string; timeStr: string; hour: number; minute: number; weekday: number } {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  const hour = Number(get('hour')) % 24;
  const minute = Number(get('minute'));
  const dateStr = `${get('year')}-${get('month')}-${get('day')}`;
  const weekdayFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', weekday: 'short' }).format(now);
  const weekdayMap: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  return {
    dateStr,
    timeStr: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} PKT`,
    hour,
    minute,
    weekday: weekdayMap[weekdayFmt] ?? 1,
  };
}

export type TypingFingerId =
  | 'L_PINKY'
  | 'L_RING'
  | 'L_MIDDLE'
  | 'L_INDEX'
  | 'L_THUMB'
  | 'R_THUMB'
  | 'R_INDEX'
  | 'R_MIDDLE'
  | 'R_RING'
  | 'R_PINKY';

export interface TypingFingerGuide {
  keyChar: string;
  baseKey: string;
  hand: 'left' | 'right' | 'both';
  finger: TypingFingerId;
  shiftHand: 'left' | 'right' | null;
  fingerNameEn: string;
  fingerNameUr: string;
  homeAnchor: string;
}

const FINGER_NAMES: Record<TypingFingerId, { en: string; ur: string; anchor: string }> = {
  L_PINKY: { en: 'Left Pinky Finger', ur: 'بائیں ہاتھ کی چھوٹی انگلی', anchor: 'A' },
  L_RING: { en: 'Left Ring Finger', ur: 'بائیں ہاتھ کی انگوٹھی والی انگلی', anchor: 'S' },
  L_MIDDLE: { en: 'Left Middle Finger', ur: 'بائیں ہاتھ کی درمیانی انگلی', anchor: 'D' },
  L_INDEX: { en: 'Left Index Finger', ur: 'بائیں ہاتھ کی شہادت کی انگلی', anchor: 'F' },
  L_THUMB: { en: 'Left / Right Thumb', ur: 'انگوٹھا (اسپیس بار)', anchor: 'Space' },
  R_THUMB: { en: 'Right / Left Thumb', ur: 'انگوٹھا (اسپیس بار)', anchor: 'Space' },
  R_INDEX: { en: 'Right Index Finger', ur: 'دائیں ہاتھ کی شہادت کی انگلی', anchor: 'J' },
  R_MIDDLE: { en: 'Right Middle Finger', ur: 'دائیں ہاتھ کی درمیانی انگلی', anchor: 'K' },
  R_RING: { en: 'Right Ring Finger', ur: 'دائیں ہاتھ کی انگوٹھی والی انگلی', anchor: 'L' },
  R_PINKY: { en: 'Right Pinky Finger', ur: 'دائیں ہاتھ کی چھوٹی انگلی', anchor: ';' },
};

const EN_KEY_FINGER_MAP: Record<string, { finger: TypingFingerId; hand: 'left' | 'right'; baseKey: string; shifted?: boolean }> = {
  // Number row
  '1': { finger: 'L_PINKY', hand: 'left', baseKey: '1' },
  '!': { finger: 'L_PINKY', hand: 'left', baseKey: '1', shifted: true },
  '2': { finger: 'L_RING', hand: 'left', baseKey: '2' },
  '@': { finger: 'L_RING', hand: 'left', baseKey: '2', shifted: true },
  '3': { finger: 'L_MIDDLE', hand: 'left', baseKey: '3' },
  '#': { finger: 'L_MIDDLE', hand: 'left', baseKey: '3', shifted: true },
  '4': { finger: 'L_INDEX', hand: 'left', baseKey: '4' },
  '$': { finger: 'L_INDEX', hand: 'left', baseKey: '4', shifted: true },
  '5': { finger: 'L_INDEX', hand: 'left', baseKey: '5' },
  '%': { finger: 'L_INDEX', hand: 'left', baseKey: '5', shifted: true },
  '6': { finger: 'R_INDEX', hand: 'right', baseKey: '6' },
  '^': { finger: 'R_INDEX', hand: 'right', baseKey: '6', shifted: true },
  '7': { finger: 'R_INDEX', hand: 'right', baseKey: '7' },
  '&': { finger: 'R_INDEX', hand: 'right', baseKey: '7', shifted: true },
  '8': { finger: 'R_MIDDLE', hand: 'right', baseKey: '8' },
  '*': { finger: 'R_MIDDLE', hand: 'right', baseKey: '8', shifted: true },
  '9': { finger: 'R_RING', hand: 'right', baseKey: '9' },
  '(': { finger: 'R_RING', hand: 'right', baseKey: '9', shifted: true },
  '0': { finger: 'R_PINKY', hand: 'right', baseKey: '0' },
  ')': { finger: 'R_PINKY', hand: 'right', baseKey: '0', shifted: true },
  '-': { finger: 'R_PINKY', hand: 'right', baseKey: '-' },
  '_': { finger: 'R_PINKY', hand: 'right', baseKey: '-', shifted: true },
  '=': { finger: 'R_PINKY', hand: 'right', baseKey: '=' },
  '+': { finger: 'R_PINKY', hand: 'right', baseKey: '=', shifted: true },
  // Top row
  q: { finger: 'L_PINKY', hand: 'left', baseKey: 'Q' },
  w: { finger: 'L_RING', hand: 'left', baseKey: 'W' },
  e: { finger: 'L_MIDDLE', hand: 'left', baseKey: 'E' },
  r: { finger: 'L_INDEX', hand: 'left', baseKey: 'R' },
  t: { finger: 'L_INDEX', hand: 'left', baseKey: 'T' },
  y: { finger: 'R_INDEX', hand: 'right', baseKey: 'Y' },
  u: { finger: 'R_INDEX', hand: 'right', baseKey: 'U' },
  i: { finger: 'R_MIDDLE', hand: 'right', baseKey: 'I' },
  o: { finger: 'R_RING', hand: 'right', baseKey: 'O' },
  p: { finger: 'R_PINKY', hand: 'right', baseKey: 'P' },
  // Home row
  a: { finger: 'L_PINKY', hand: 'left', baseKey: 'A' },
  s: { finger: 'L_RING', hand: 'left', baseKey: 'S' },
  d: { finger: 'L_MIDDLE', hand: 'left', baseKey: 'D' },
  f: { finger: 'L_INDEX', hand: 'left', baseKey: 'F' },
  g: { finger: 'L_INDEX', hand: 'left', baseKey: 'G' },
  h: { finger: 'R_INDEX', hand: 'right', baseKey: 'H' },
  j: { finger: 'R_INDEX', hand: 'right', baseKey: 'J' },
  k: { finger: 'R_MIDDLE', hand: 'right', baseKey: 'K' },
  l: { finger: 'R_RING', hand: 'right', baseKey: 'L' },
  ';': { finger: 'R_PINKY', hand: 'right', baseKey: ';' },
  ':': { finger: 'R_PINKY', hand: 'right', baseKey: ';', shifted: true },
  "'": { finger: 'R_PINKY', hand: 'right', baseKey: "'" },
  '"': { finger: 'R_PINKY', hand: 'right', baseKey: "'", shifted: true },
  // Bottom row
  z: { finger: 'L_PINKY', hand: 'left', baseKey: 'Z' },
  x: { finger: 'L_RING', hand: 'left', baseKey: 'X' },
  c: { finger: 'L_MIDDLE', hand: 'left', baseKey: 'C' },
  v: { finger: 'L_INDEX', hand: 'left', baseKey: 'V' },
  b: { finger: 'L_INDEX', hand: 'left', baseKey: 'B' },
  n: { finger: 'R_INDEX', hand: 'right', baseKey: 'N' },
  m: { finger: 'R_INDEX', hand: 'right', baseKey: 'M' },
  ',': { finger: 'R_MIDDLE', hand: 'right', baseKey: ',' },
  '.': { finger: 'R_RING', hand: 'right', baseKey: '.' },
  '/': { finger: 'R_PINKY', hand: 'right', baseKey: '/' },
  '?': { finger: 'R_PINKY', hand: 'right', baseKey: '/', shifted: true },
};

const UR_TO_EN_PHONETIC: Record<string, { enKey: string; shifted?: boolean }> = {
  'ق': { enKey: 'q' },
  'و': { enKey: 'w' },
  'ع': { enKey: 'e' },
  'ر': { enKey: 'r' },
  'ڑ': { enKey: 'r', shifted: true },
  'ت': { enKey: 't' },
  'ٹ': { enKey: 't', shifted: true },
  'ے': { enKey: 'y' },
  'ء': { enKey: 'u' },
  'ی': { enKey: 'i' },
  'ہ': { enKey: 'o' },
  'ھ': { enKey: 'h' },
  'پ': { enKey: 'p' },
  'ا': { enKey: 'a' },
  'آ': { enKey: 'a', shifted: true },
  'س': { enKey: 's' },
  'ص': { enKey: 's', shifted: true },
  'د': { enKey: 'd' },
  'ڈ': { enKey: 'd', shifted: true },
  'ف': { enKey: 'f' },
  'گ': { enKey: 'g' },
  'غ': { enKey: 'g', shifted: true },
  'ح': { enKey: 'h', shifted: true },
  'ج': { enKey: 'j' },
  'ض': { enKey: 'j', shifted: true },
  'ک': { enKey: 'k' },
  'خ': { enKey: 'k', shifted: true },
  'ل': { enKey: 'l' },
  '؛': { enKey: ';' },
  'ز': { enKey: 'z' },
  'ذ': { enKey: 'z', shifted: true },
  'ش': { enKey: 'x' },
  'ژ': { enKey: 'x', shifted: true },
  'چ': { enKey: 'c' },
  'ث': { enKey: 'c', shifted: true },
  'ط': { enKey: 'v' },
  'ظ': { enKey: 'v', shifted: true },
  'ب': { enKey: 'b' },
  'ن': { enKey: 'n' },
  'ں': { enKey: 'n', shifted: true },
  'م': { enKey: 'm' },
  '،': { enKey: ',' },
  '۔': { enKey: '.' },
  '؟': { enKey: '/', shifted: true },
};

export function getTypingFingerGuide(targetChar: string, language: LanguageCode): TypingFingerGuide {
  if (!targetChar || targetChar === ' ') {
    return {
      keyChar: 'Space',
      baseKey: 'SPACE',
      hand: 'both',
      finger: 'R_THUMB',
      shiftHand: null,
      fingerNameEn: FINGER_NAMES.R_THUMB.en,
      fingerNameUr: FINGER_NAMES.R_THUMB.ur,
      homeAnchor: 'Spacebar',
    };
  }

  if (language === 'ur') {
    const urMapped = UR_TO_EN_PHONETIC[targetChar];
    if (urMapped) {
      const enInfo = EN_KEY_FINGER_MAP[urMapped.enKey] ?? EN_KEY_FINGER_MAP.a;
      const shiftHand = urMapped.shifted ? (enInfo.hand === 'left' ? 'right' : 'left') : null;
      return {
        keyChar: targetChar,
        baseKey: targetChar,
        hand: enInfo.hand,
        finger: enInfo.finger,
        shiftHand,
        fingerNameEn: FINGER_NAMES[enInfo.finger].en,
        fingerNameUr: FINGER_NAMES[enInfo.finger].ur,
        homeAnchor: FINGER_NAMES[enInfo.finger].anchor,
      };
    }
  }

  const lower = targetChar.toLowerCase();
  const mapped = EN_KEY_FINGER_MAP[targetChar] ?? EN_KEY_FINGER_MAP[lower];
  if (mapped) {
    const isUpperAlpha = targetChar !== lower && targetChar === targetChar.toUpperCase();
    const needsShift = Boolean(mapped.shifted || isUpperAlpha);
    const shiftHand = needsShift ? (mapped.hand === 'left' ? 'right' : 'left') : null;
    return {
      keyChar: targetChar,
      baseKey: mapped.baseKey,
      hand: mapped.hand,
      finger: mapped.finger,
      shiftHand,
      fingerNameEn: FINGER_NAMES[mapped.finger].en,
      fingerNameUr: FINGER_NAMES[mapped.finger].ur,
      homeAnchor: FINGER_NAMES[mapped.finger].anchor,
    };
  }

  return {
    keyChar: targetChar,
    baseKey: targetChar.toUpperCase(),
    hand: 'right',
    finger: 'R_INDEX',
    shiftHand: null,
    fingerNameEn: FINGER_NAMES.R_INDEX.en,
    fingerNameUr: FINGER_NAMES.R_INDEX.ur,
    homeAnchor: 'J',
  };
}

export type RecordOrigin = 'admin_manual' | 'system_generated' | 'student_authored';

export function canAdminModifyStudentSubrecord(
  origin: RecordOrigin,
  action: 'edit' | 'delete',
  actorRole: Role
): { allowed: boolean; reason: string } {
  if (actorRole !== 'super_admin' && actorRole !== 'batch_admin') {
    return { allowed: false, reason: 'Only authenticated academy administrators can modify manual records.' };
  }
  if (origin === 'system_generated') {
    return {
      allowed: false,
      reason: `System-recorded performance data cannot be ${action === 'edit' ? 'edited' : 'deleted'}.`,
    };
  }
  if (origin === 'student_authored') {
    return {
      allowed: false,
      reason: `Student-authored work cannot be ${action === 'edit' ? 'edited' : 'deleted'} by administrators.`,
    };
  }
  return {
    allowed: true,
    reason: 'Admin-created manual entry is eligible for audited modification.',
  };
}

export interface MonthlyInstallmentDueInput {
  status: 'active' | 'left' | 'inactive';
  admissionDate: string;
  durationMonths: number;
  totalFee: number;
  admissionFee: number;
  feeIncludesAdmission: boolean;
  monthlyInstallment: number;
  paidTotal: number;
  currentDateStr?: string;
  installmentRows?: {
    id: string;
    label: string;
    amount: number;
    dueDate: string;
    status: 'pending' | 'paid' | 'waived';
  }[];
}

export interface MonthlyInstallmentDueResult {
  dueDate: string;
  currentMonthAmount: number;
  previousUnpaidAmount: number;
  totalDueWithArrears: number;
  unpaidInstallmentsCount: number;
  overdueInstallmentsCount: number;
  isOverdue: boolean;
  remainingLifetimeFee: number;
}

function addMonthsYYYYMM(yyyyMm: string, offsetMonths: number): string {
  const [y, m] = yyyyMm.split('-').map(Number);
  if (!y || !m) return yyyyMm;
  const d = new Date(Date.UTC(y, m - 1 + offsetMonths, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function calculateCurrentMonthInstallmentDue(
  input: MonthlyInstallmentDueInput
): MonthlyInstallmentDueResult {
  const today = input.currentDateStr || getAcademyToday();
  const currentMonth = today.slice(0, 7);
  const remainingLifetimeFee = Math.max(0, Math.round(input.totalFee - input.paidTotal));

  if (input.status !== 'active' || remainingLifetimeFee <= 0) {
    return {
      dueDate: '',
      currentMonthAmount: 0,
      previousUnpaidAmount: 0,
      totalDueWithArrears: 0,
      unpaidInstallmentsCount: 0,
      overdueInstallmentsCount: 0,
      isOverdue: false,
      remainingLifetimeFee,
    };
  }

  // Case 1: Student has a custom installment plan
  if (input.installmentRows && input.installmentRows.length > 0) {
    const dueRows = input.installmentRows
      .filter((r) => r.status === 'pending' && r.dueDate.slice(0, 7) <= currentMonth)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    if (dueRows.length === 0) {
      return {
        dueDate: '',
        currentMonthAmount: 0,
        previousUnpaidAmount: 0,
        totalDueWithArrears: 0,
        unpaidInstallmentsCount: 0,
        overdueInstallmentsCount: 0,
        isOverdue: false,
        remainingLifetimeFee,
      };
    }

    const previousRows = dueRows.filter((r) => r.dueDate.slice(0, 7) < currentMonth);
    const currentRows = dueRows.filter((r) => r.dueDate.slice(0, 7) === currentMonth);
    const rawPrev = previousRows.reduce((s, r) => s + Math.max(0, r.amount), 0);
    const rawCurr = currentRows.reduce((s, r) => s + Math.max(0, r.amount), 0);
    const totalDueWithArrears = Math.min(remainingLifetimeFee, Math.round(rawPrev + rawCurr));
    const earliestDueDate = dueRows[0].dueDate;
    const isOverdue = earliestDueDate < today;

    return {
      dueDate: earliestDueDate,
      currentMonthAmount: Math.min(totalDueWithArrears, Math.round(rawCurr)),
      previousUnpaidAmount: Math.min(totalDueWithArrears, Math.round(rawPrev)),
      totalDueWithArrears,
      unpaidInstallmentsCount: dueRows.length,
      overdueInstallmentsCount: dueRows.filter((r) => r.dueDate < today).length,
      isOverdue,
      remainingLifetimeFee,
    };
  }

  // Case 2: Derive standard monthly schedule from admission date + monthly installment
  const startMonth = (input.admissionDate || getAcademyToday()).slice(0, 7);
  const dueDayRaw = Number((input.admissionDate || getAcademyToday()).slice(8, 10)) || 5;
  const dueDay = String(Math.min(28, Math.max(1, dueDayRaw))).padStart(2, '0');
  const duration = Math.max(1, input.durationMonths || 5);
  const monthly =
    input.monthlyInstallment > 0
      ? Math.round(input.monthlyInstallment)
      : Math.round(
          calculateMonthlyInstallment({
            totalFee: input.totalFee,
            admissionFee: input.admissionFee,
            durationMonths: duration,
            feeIncludesAdmission: input.feeIncludesAdmission,
          }).monthlyInstallment
        );

  // Build expected installment slots (Month 0 includes admissionFee + month 1 installment or admission separately)
  const slots: { dueDate: string; amount: number; monthKey: string }[] = [];
  if (input.admissionFee > 0) {
    slots.push({
      dueDate: `${startMonth}-${dueDay}`,
      amount: Math.round(input.admissionFee),
      monthKey: startMonth,
    });
  }
  for (let i = 0; i < duration; i += 1) {
    const mk = addMonthsYYYYMM(startMonth, i);
    slots.push({
      dueDate: `${mk}-${dueDay}`,
      amount: monthly,
      monthKey: mk,
    });
  }

  // Allocate already paid amount chronologically (FIFO)
  let remainingPaid = Math.max(0, Math.round(input.paidTotal));
  const unpaidDueSlots: { dueDate: string; remaining: number; monthKey: string }[] = [];

  for (const slot of slots) {
    const covered = Math.min(slot.amount, remainingPaid);
    remainingPaid -= covered;
    const unpaid = slot.amount - covered;
    if (unpaid > 0 && slot.monthKey <= currentMonth) {
      unpaidDueSlots.push({ dueDate: slot.dueDate, remaining: unpaid, monthKey: slot.monthKey });
    }
  }

  if (unpaidDueSlots.length === 0) {
    return {
      dueDate: '',
      currentMonthAmount: 0,
      previousUnpaidAmount: 0,
      totalDueWithArrears: 0,
      unpaidInstallmentsCount: 0,
      overdueInstallmentsCount: 0,
      isOverdue: false,
      remainingLifetimeFee,
    };
  }

  const prevAmt = unpaidDueSlots
    .filter((s) => s.monthKey < currentMonth)
    .reduce((sum, s) => sum + s.remaining, 0);
  const currAmt = unpaidDueSlots
    .filter((s) => s.monthKey === currentMonth)
    .reduce((sum, s) => sum + s.remaining, 0);

  const totalDueWithArrears = Math.min(remainingLifetimeFee, Math.round(prevAmt + currAmt));
  const earliestDueDate = unpaidDueSlots[0].dueDate;
  const distinctMonths = new Set(unpaidDueSlots.map((s) => s.monthKey));
  const overdueMonths = new Set(
    unpaidDueSlots.filter((s) => s.dueDate < today).map((s) => s.monthKey)
  );

  return {
    dueDate: earliestDueDate,
    currentMonthAmount: Math.min(totalDueWithArrears, Math.round(currAmt)),
    previousUnpaidAmount: Math.min(totalDueWithArrears, Math.round(prevAmt)),
    totalDueWithArrears,
    unpaidInstallmentsCount: distinctMonths.size,
    overdueInstallmentsCount: overdueMonths.size,
    isOverdue: earliestDueDate < today,
    remainingLifetimeFee,
  };
}



export function getAcademyToday(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === 'year')?.value ?? String(new Date().getUTCFullYear());
  const month = parts.find((part) => part.type === 'month')?.value ?? '01';
  const day = parts.find((part) => part.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}


export function getAcademyDateISO(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}
