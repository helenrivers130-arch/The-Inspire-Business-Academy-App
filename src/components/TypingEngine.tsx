import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getTypingFingerGuide,
  type LanguageCode,
} from '../lib/domain';
import { TypingHandSVG } from './TypingHandGuide';

const EN_PASSAGES = [
  'Digital skills open doors to modern careers. Practice daily with focus on accuracy before speed.',
  'Consistent daily typing builds workplace accuracy. Clear formatting in Word and Excel helps teams deliver reliable client reports every afternoon without rushed errors.',
  'The Inspire Business Academy prepares students in Sadiqabad for office automation, web design, video production, and AI website engineering.',
];

const UR_PASSAGES = [
  'ڈیجیٹل مہارتیں سیکھ کر آپ اپنا روشن مستقبل بنا سکتے ہیں۔ روزانہ مشق کریں اور رفتار کے ساتھ درستگی پر توجہ دیں۔',
  'انسپائر بزنس اکیڈمی صادق آباد میں طلبہ انگریزی اور اردو دونوں زبانوں میں پیشہ ورانہ مہارت حاصل کرتے ہیں۔',
];

interface KeyDef {
  label: string;
  sub?: string;
  zone: 'L_PINKY' | 'L_RING' | 'L_MIDDLE' | 'L_INDEX' | 'R_INDEX' | 'R_MIDDLE' | 'R_RING' | 'R_PINKY';
  isHomeAnchor?: boolean;
}

const EN_KEYBOARD_ROWS: KeyDef[][] = [
  [
    { label: '1', zone: 'L_PINKY' },
    { label: '2', zone: 'L_RING' },
    { label: '3', zone: 'L_MIDDLE' },
    { label: '4', zone: 'L_INDEX' },
    { label: '5', zone: 'L_INDEX' },
    { label: '6', zone: 'R_INDEX' },
    { label: '7', zone: 'R_INDEX' },
    { label: '8', zone: 'R_MIDDLE' },
    { label: '9', zone: 'R_RING' },
    { label: '0', zone: 'R_PINKY' },
    { label: '-', zone: 'R_PINKY' },
    { label: '=', zone: 'R_PINKY' },
  ],
  [
    { label: 'Q', zone: 'L_PINKY' },
    { label: 'W', zone: 'L_RING' },
    { label: 'E', zone: 'L_MIDDLE' },
    { label: 'R', zone: 'L_INDEX' },
    { label: 'T', zone: 'L_INDEX' },
    { label: 'Y', zone: 'R_INDEX' },
    { label: 'U', zone: 'R_INDEX' },
    { label: 'I', zone: 'R_MIDDLE' },
    { label: 'O', zone: 'R_RING' },
    { label: 'P', zone: 'R_PINKY' },
  ],
  [
    { label: 'A', zone: 'L_PINKY' },
    { label: 'S', zone: 'L_RING' },
    { label: 'D', zone: 'L_MIDDLE' },
    { label: 'F', zone: 'L_INDEX', isHomeAnchor: true },
    { label: 'G', zone: 'L_INDEX' },
    { label: 'H', zone: 'R_INDEX' },
    { label: 'J', zone: 'R_INDEX', isHomeAnchor: true },
    { label: 'K', zone: 'R_MIDDLE' },
    { label: 'L', zone: 'R_RING' },
    { label: ';', zone: 'R_PINKY' },
    { label: "'", zone: 'R_PINKY' },
  ],
  [
    { label: 'Z', zone: 'L_PINKY' },
    { label: 'X', zone: 'L_RING' },
    { label: 'C', zone: 'L_MIDDLE' },
    { label: 'V', zone: 'L_INDEX' },
    { label: 'B', zone: 'L_INDEX' },
    { label: 'N', zone: 'R_INDEX' },
    { label: 'M', zone: 'R_INDEX' },
    { label: ',', zone: 'R_MIDDLE' },
    { label: '.', zone: 'R_RING' },
    { label: '/', zone: 'R_PINKY' },
  ],
];

const UR_KEYBOARD_ROWS: KeyDef[][] = [
  [
    { label: '۱', sub: '1', zone: 'L_PINKY' },
    { label: '۲', sub: '2', zone: 'L_RING' },
    { label: '۳', sub: '3', zone: 'L_MIDDLE' },
    { label: '۴', sub: '4', zone: 'L_INDEX' },
    { label: '۵', sub: '5', zone: 'L_INDEX' },
    { label: '۶', sub: '6', zone: 'R_INDEX' },
    { label: '۷', sub: '7', zone: 'R_INDEX' },
    { label: '۸', sub: '8', zone: 'R_MIDDLE' },
    { label: '۹', sub: '9', zone: 'R_RING' },
    { label: '۰', sub: '0', zone: 'R_PINKY' },
  ],
  [
    { label: 'ق', sub: 'Q', zone: 'L_PINKY' },
    { label: 'و', sub: 'W', zone: 'L_RING' },
    { label: 'ع', sub: 'E', zone: 'L_MIDDLE' },
    { label: 'ر', sub: 'R', zone: 'L_INDEX' },
    { label: 'ت', sub: 'T', zone: 'L_INDEX' },
    { label: 'ے', sub: 'Y', zone: 'R_INDEX' },
    { label: 'ء', sub: 'U', zone: 'R_INDEX' },
    { label: 'ی', sub: 'I', zone: 'R_MIDDLE' },
    { label: 'ہ', sub: 'O', zone: 'R_RING' },
    { label: 'پ', sub: 'P', zone: 'R_PINKY' },
  ],
  [
    { label: 'ا', sub: 'A', zone: 'L_PINKY' },
    { label: 'س', sub: 'S', zone: 'L_RING' },
    { label: 'د', sub: 'D', zone: 'L_MIDDLE' },
    { label: 'ف', sub: 'F', zone: 'L_INDEX', isHomeAnchor: true },
    { label: 'گ', sub: 'G', zone: 'L_INDEX' },
    { label: 'ح', sub: 'H', zone: 'R_INDEX' },
    { label: 'ج', sub: 'J', zone: 'R_INDEX', isHomeAnchor: true },
    { label: 'ک', sub: 'K', zone: 'R_MIDDLE' },
    { label: 'ل', sub: 'L', zone: 'R_RING' },
    { label: '؛', sub: ';', zone: 'R_PINKY' },
  ],
  [
    { label: 'ز', sub: 'Z', zone: 'L_PINKY' },
    { label: 'ش', sub: 'X', zone: 'L_RING' },
    { label: 'چ', sub: 'C', zone: 'L_MIDDLE' },
    { label: 'ط', sub: 'V', zone: 'L_INDEX' },
    { label: 'ب', sub: 'B', zone: 'L_INDEX' },
    { label: 'ن', sub: 'N', zone: 'R_INDEX' },
    { label: 'م', sub: 'M', zone: 'R_INDEX' },
    { label: '،', sub: ',', zone: 'R_MIDDLE' },
    { label: '۔', sub: '.', zone: 'R_RING' },
    { label: '/', sub: '/', zone: 'R_PINKY' },
  ],
];

const ZONE_BOTTOM_BORDER: Record<KeyDef['zone'], string> = {
  L_PINKY: 'border-b-royal-indigo/60',
  L_RING: 'border-b-inspire-teal/70',
  L_MIDDLE: 'border-b-electric-blue/70',
  L_INDEX: 'border-b-warm-amber/90',
  R_INDEX: 'border-b-warm-amber/90',
  R_MIDDLE: 'border-b-electric-blue/70',
  R_RING: 'border-b-inspire-teal/70',
  R_PINKY: 'border-b-royal-indigo/60',
};

export interface TypingMetricsSnapshot {
  wpm: number;
  accuracy: number;
  correctChars: number;
  errors: number;
  typedText: string;
  elapsedSeconds: number;
  activeSeconds: number;
  weakKeys: string[];
  weakFingers: string[];
  layoutConfusionCount: number;
}

interface Props {
  mode: 'public' | 'student';
  initialLanguage?: LanguageCode;
  lockLanguage?: boolean;
  passageOverride?: string;
  durationSeconds?: number; // 0 = free practice
  onDurationChange?: (seconds: number) => void;
  onLanguageChange?: (lang: LanguageCode) => void;
  onComplete?: (metrics: TypingMetricsSnapshot) => void;
  onHeartbeat?: (metrics: TypingMetricsSnapshot) => void;
  onStart?: () => Promise<boolean> | boolean;
  autosaveKey?: string;
}

export const TypingEngine: React.FC<Props> = ({
  mode,
  initialLanguage = 'en',
  lockLanguage = false,
  passageOverride,
  durationSeconds: controlledDuration,
  onDurationChange,
  onLanguageChange,
  onComplete,
  onHeartbeat,
  onStart,
  autosaveKey,
}) => {
  const [typingLang, setTypingLang] = useState<LanguageCode>(initialLanguage);
  const [durationSec, setDurationSec] = useState<number>(controlledDuration ?? 60);
  const [passageIdx, setPassageIdx] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [status, setStatus] = useState<'ready' | 'running' | 'paused' | 'finished'>('ready');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const lastKeystrokeAt = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const weakKeyCountsRef = useRef<Record<string, number>>({});
  const weakFingerCountsRef = useRef<Record<string, number>>({});
  const layoutConfusionCountRef = useRef<number>(0);

  useEffect(() => {
    setTypingLang(initialLanguage);
  }, [initialLanguage]);

  useEffect(() => {
    if (controlledDuration !== undefined) {
      setDurationSec(controlledDuration);
    }
  }, [controlledDuration]);

  useEffect(() => {
    if (mode !== 'student' || !autosaveKey) return;
    try {
      const saved = localStorage.getItem(`iba_typing_autosave_${autosaveKey}`);
      if (!saved) return;
      const parsed = JSON.parse(saved) as { typedText?: string; elapsedSeconds?: number };
      if (typeof parsed.typedText === 'string') setTypedText(parsed.typedText);
      setElapsedSeconds(0);
      setActiveSeconds(0);
    } catch {
      // Ignore malformed or unavailable local autosave; the database session remains authoritative.
    }
  }, [autosaveKey, mode]);

  const passage = useMemo(() => {
    if (passageOverride) return passageOverride;
    const pool = typingLang === 'ur' ? UR_PASSAGES : EN_PASSAGES;
    return pool[passageIdx % pool.length];
  }, [passageOverride, typingLang, passageIdx]);

  const stats = useMemo(() => {
    let correct = 0;
    let errors = 0;
    for (let i = 0; i < typedText.length; i++) {
      if (typedText[i] === passage[i]) correct += 1;
      else errors += 1;
    }
    const accuracy = typedText.length > 0 ? Math.round((correct / typedText.length) * 100) : 100;
    const minutes = Math.max(elapsedSeconds / 60, 1 / 60);
    const wpm = typedText.length > 0 ? Math.round(correct / 5 / minutes) : 0;
    return { correctChars: correct, errors, accuracy, wpm };
  }, [typedText, passage, elapsedSeconds]);

  const buildSnapshot = (): TypingMetricsSnapshot => {
    const weakKeys = Object.entries(weakKeyCountsRef.current)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([k]) => k);
    const weakFingers = Object.entries(weakFingerCountsRef.current)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([f]) => f);
    return {
      ...stats,
      typedText,
      elapsedSeconds,
      activeSeconds,
      weakKeys,
      weakFingers,
      layoutConfusionCount: layoutConfusionCountRef.current,
    };
  };

  useEffect(() => {
    if (status !== 'running' && !(mode === 'student' && status === 'paused')) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (durationSec > 0 && next >= durationSec) {
          setStatus('finished');
        }
        return next;
      });
      const now = Date.now();
      if (status === 'running' && now - lastKeystrokeAt.current <= 5000) {
        setActiveSeconds((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status, durationSec, mode]);

  useEffect(() => {
    if (status === 'finished' && onComplete) {
      onComplete(buildSnapshot());
    }
  }, [status]);

  useEffect(() => {
    if (status === 'running' && onHeartbeat && elapsedSeconds > 0 && elapsedSeconds % 5 === 0) {
      onHeartbeat(buildSnapshot());
    }
  }, [elapsedSeconds, status]);

  const playKeyClick = (isError: boolean) => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const Ctx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isError ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(isError ? 210 : 520, ctx.currentTime);
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {
      // Ignore audio errors on restricted environments
    }
  };

  const handleRestart = () => {
    setTypedText('');
    setElapsedSeconds(0);
    setActiveSeconds(0);
    weakKeyCountsRef.current = {};
    weakFingerCountsRef.current = {};
    layoutConfusionCountRef.current = 0;
    if (mode === 'student') {
      try {
        if (autosaveKey) localStorage.removeItem(`iba_typing_autosave_${autosaveKey}`);
      } catch {
        // ignore storage errors
      }
    }
    setStatus('ready');
    setPassageIdx((p) => p + 1);
  };

  const handleInputChange = (val: string) => {
    if (status === 'ready' && mode === 'student') return;
    lastKeystrokeAt.current = Date.now();
    if (status === 'ready') setStatus('running');
    if (status === 'finished') return;
    if (val.length > typedText.length) {
      const lastIdx = val.length - 1;
      const typedChar = val[lastIdx] ?? '';
      const expectedChar = passage[lastIdx] ?? '';
      const isErr = typedChar !== expectedChar;
      playKeyClick(isErr);

      if (isErr && expectedChar) {
        const keyLabel = expectedChar === ' ' ? 'SPACE' : expectedChar.toUpperCase();
        weakKeyCountsRef.current[keyLabel] = (weakKeyCountsRef.current[keyLabel] ?? 0) + 1;
        const fingerInfo = getTypingFingerGuide(expectedChar, typingLang);
        weakFingerCountsRef.current[fingerInfo.fingerNameEn] =
          (weakFingerCountsRef.current[fingerInfo.fingerNameEn] ?? 0) + 1;

        const isArabicScript = /[\u0600-\u06FF]/.test(typedChar);
        const isLatinAlpha = /[a-zA-Z]/.test(typedChar);
        if ((typingLang === 'en' && isArabicScript) || (typingLang === 'ur' && isLatinAlpha)) {
          layoutConfusionCountRef.current += 1;
        }
      }
    }
    setTypedText(val);
    if (mode === 'student') {
      try {
        if (autosaveKey) {
          localStorage.setItem(
            `iba_typing_autosave_${autosaveKey}`,
            JSON.stringify({ typedText: val, elapsedSeconds, savedAt: Date.now() })
          );
        }
      } catch {
        // ignore storage quota errors
      }
    }
    if (val.length >= passage.length) {
      setStatus('finished');
    }
  };

  const remaining = durationSec > 0 ? Math.max(0, durationSec - elapsedSeconds) : elapsedSeconds;
  const formatClock = (s: number) => {
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  const nextChar = passage[typedText.length] ?? '';
  const fingerGuide = useMemo(() => getTypingFingerGuide(nextChar, typingLang), [nextChar, typingLang]);
  const rows = typingLang === 'ur' ? UR_KEYBOARD_ROWS : EN_KEYBOARD_ROWS;
  const progressPct = passage.length > 0 ? Math.min(100, Math.round((typedText.length / passage.length) * 100)) : 0;

  return (
    <div className="flex flex-col gap-2">
      {/* Compact Controls + Metrics Combined Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 min-w-0">
        {mode === 'public' && (
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-1.5 bg-light-surface border border-light-outline-variant rounded-xl p-1 w-full lg:w-auto lg:shrink-0">
            <div className="flex w-full sm:w-auto rounded-sm border border-light-outline-variant bg-mist p-0.5">
              <button
                type="button"
                disabled={lockLanguage}
                onClick={() => {
                  setTypingLang('en');
                  setTypedText('');
                  setStatus('ready');
                  onLanguageChange?.('en');
                }}
                className={`flex-1 sm:flex-initial min-h-[32px] sm:min-h-[30px] px-2.5 rounded-sm font-label text-[11px] transition-colors whitespace-nowrap ${
                  typingLang === 'en'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-midnight-navy hover:bg-light-surface'
                }`}
              >
                English QWERTY
              </button>
              <button
                type="button"
                disabled={lockLanguage}
                onClick={() => {
                  setTypingLang('ur');
                  setTypedText('');
                  setStatus('ready');
                  onLanguageChange?.('ur');
                }}
                className={`flex-1 sm:flex-initial min-h-[32px] sm:min-h-[30px] px-2.5 rounded-sm font-label text-[11px] transition-colors whitespace-nowrap ${
                  typingLang === 'ur'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-midnight-navy hover:bg-light-surface'
                }`}
              >
                Urdu Phonetic
              </button>
            </div>

            <div className="flex w-full sm:w-auto rounded-sm border border-light-outline-variant bg-mist p-0.5">
              {[
                { label: '1 min', sec: 60 },
                { label: '3 min', sec: 180 },
                { label: '5 min', sec: 300 },
                { label: 'Free', sec: 0 },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    setDurationSec(opt.sec);
                    onDurationChange?.(opt.sec);
                    setElapsedSeconds(0);
                    setTypedText('');
                    setStatus('ready');
                  }}
                  className={`flex-1 sm:flex-initial min-h-[32px] sm:min-h-[30px] px-2 rounded-sm font-label text-[11px] transition-colors whitespace-nowrap ${
                    durationSec === opt.sec
                      ? 'bg-midnight-navy text-pure-white'
                      : 'text-midnight-navy hover:bg-light-surface'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Live Metrics Ribbon (Responsive grid on mobile, single slim row on sm+/desktop) */}
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 flex-1 min-w-0">
          <div className="bg-light-surface border border-light-outline-variant rounded-sm py-1.5 sm:py-1 px-1.5 sm:px-2 flex flex-col sm:flex-row items-center justify-between gap-0.5 sm:gap-1">
            <span className="font-label text-[9.5px] sm:text-[10px] text-light-on-surface-variant uppercase">WPM</span>
            <span className="font-display text-[15px] text-light-primary tabular-nums font-extrabold leading-none">
              {stats.wpm}
            </span>
          </div>
          <div className="bg-light-surface border border-light-outline-variant rounded-sm py-1.5 sm:py-1 px-1.5 sm:px-2 flex flex-col sm:flex-row items-center justify-between gap-0.5 sm:gap-1">
            <span className="font-label text-[9.5px] sm:text-[10px] text-light-on-surface-variant uppercase">
              <span className="sm:hidden">Acc</span>
              <span className="hidden sm:inline">Accuracy</span>
            </span>
            <span className="font-display text-[15px] text-inspire-teal tabular-nums font-extrabold leading-none">
              {stats.accuracy}%
            </span>
          </div>
          <div className="bg-light-surface border border-light-outline-variant rounded-sm py-1.5 sm:py-1 px-1.5 sm:px-2 flex flex-col sm:flex-row items-center justify-between gap-0.5 sm:gap-1">
            <span className="font-label text-[9.5px] sm:text-[10px] text-light-on-surface-variant uppercase">
              <span className="sm:hidden">OK</span>
              <span className="hidden sm:inline">Correct</span>
            </span>
            <span className="font-display text-[15px] text-midnight-navy tabular-nums font-extrabold leading-none">
              {stats.correctChars}
            </span>
          </div>
          <div className="bg-light-surface border border-light-outline-variant rounded-sm py-1.5 sm:py-1 px-1.5 sm:px-2 flex flex-col sm:flex-row items-center justify-between gap-0.5 sm:gap-1">
            <span className="font-label text-[9.5px] sm:text-[10px] text-light-on-surface-variant uppercase">Errors</span>
            <span className="font-display text-[15px] text-danger tabular-nums font-extrabold leading-none">
              {stats.errors}
            </span>
          </div>
          <div className="col-span-4 sm:col-span-1 bg-midnight-navy rounded-sm py-1.5 sm:py-1 px-3 sm:px-2 text-pure-white flex items-center justify-between gap-1">
            <span className="font-label text-[10px] text-warm-amber uppercase">
              {durationSec === 0 ? 'Elapsed Time' : 'Timer'}
            </span>
            <span className="font-display text-[15px] text-pure-white tabular-nums font-extrabold leading-none">
              {formatClock(remaining)}
            </span>
          </div>
        </div>
      </div>

      {/* Passage & Input Card (Always Visible Above Virtual Keyboard on 1280x720) */}
      <div className="bg-light-surface border border-light-outline-variant rounded-xl p-2.5 flex flex-col gap-1.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="font-label text-[11px] text-light-on-surface-variant">
            Progress ({progressPct}%) • <span className="text-midnight-navy font-medium">Neeche diye box mein upar wali ibarat dekh kar type karein</span>
          </span>
          <div className="w-28 sm:w-40 h-1.5 rounded-full bg-mist overflow-hidden">
            <div className="h-full bg-inspire-teal transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {/* Target Passage Prompt Box */}
        <div
          dir={typingLang === 'ur' ? 'rtl' : 'ltr'}
          className={`px-2.5 py-2 rounded-sm bg-soft-cream border border-light-outline-variant select-none max-h-[68px] overflow-y-auto ${
            typingLang === 'ur' ? 'font-urdu text-[16px] leading-[1.9]' : 'text-[14px] leading-snug'
          }`}
        >
          {passage.split('').map((ch, idx) => {
            let cls = 'text-light-on-surface-variant';
            if (idx < typedText.length) {
              cls =
                typedText[idx] === ch
                  ? 'text-success font-medium'
                  : 'bg-danger-soft text-danger underline';
            } else if (idx === typedText.length) {
              cls = 'bg-warm-amber/50 text-midnight-navy px-0.5 rounded-xs font-bold ring-1 ring-warm-amber';
            }
            return (
              <span key={idx} className={cls}>
                {ch}
              </span>
            );
          })}
        </div>

        <label htmlFor="typing-engine-input" className="sr-only">
          Type the passage above
        </label>
        <textarea
          id="typing-engine-input"
          rows={2}
          dir={typingLang === 'ur' ? 'rtl' : 'ltr'}
          value={typedText}
          maxLength={passage.length}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder={
            typingLang === 'ur'
              ? 'Yahan click kar ke upar di gayi Urdu ibarat type karein...'
              : 'Yahan click kar ke upar di gayi ibarat type karna shuru karein...'
          }
          className={`w-full px-2.5 py-1.5 h-[48px] resize-none rounded-sm border-2 border-light-primary bg-light-surface text-midnight-navy focus:ring-2 focus:ring-electric-blue/30 focus:outline-none ${
            typingLang === 'ur' ? 'font-urdu text-[14px] leading-[1.6]' : 'text-[13.5px] leading-snug'
          }`}
        />

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={async () => {
                const allowed = await onStart?.();
                if (allowed === false) return;
                if (status === 'ready') setElapsedSeconds(0);
                lastKeystrokeAt.current = 0;
                setStatus('running');
              }}
              disabled={status === 'running' || status === 'finished'}
              className="min-h-[30px] px-3 rounded-sm bg-light-primary text-light-on-primary font-label text-[11.5px] inline-flex items-center gap-1 hover:bg-midnight-navy transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">play_arrow</span>
              <span>{status === 'paused' ? 'Resume' : 'Start'}</span>
            </button>
            <button
              type="button"
              onClick={() => setStatus((s) => (s === 'running' ? 'paused' : s))}
              disabled={status !== 'running'}
              className="min-h-[30px] px-2.5 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-[11.5px] inline-flex items-center gap-1 hover:bg-mist transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">pause</span>
              <span>Pause</span>
            </button>
            <button
              type="button"
              onClick={handleRestart}
              disabled={mode === 'student' && (status !== 'ready' || Boolean(autosaveKey))}
              className="min-h-[30px] px-2.5 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-[11.5px] inline-flex items-center gap-1 hover:bg-mist transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">refresh</span>
              <span>Restart</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className={`min-h-[30px] px-2.5 rounded-sm border font-label text-[11px] inline-flex items-center gap-1 transition-colors ${
                soundEnabled
                  ? 'bg-midnight-navy text-pure-white border-midnight-navy'
                  : 'border-light-outline-variant text-midnight-navy hover:bg-mist'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {soundEnabled ? 'volume_up' : 'volume_off'}
              </span>
              <span>{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowKeyboard((v) => !v)}
              className="min-h-[30px] px-2.5 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-[11px] inline-flex items-center gap-1 hover:bg-mist"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {showKeyboard ? 'keyboard_hide' : 'keyboard'}
              </span>
              <span>{showKeyboard ? 'Hide Keyboard' : 'Show Keyboard'}</span>
            </button>
            {mode === 'student' && (
              <button
                type="button"
                onClick={() => {
                  setStatus('finished');
                }}
                disabled={status === 'ready' || status === 'finished'}
                className="min-h-[30px] px-3 rounded-sm bg-midnight-navy text-pure-white font-label text-[11px] hover:bg-light-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Save &amp; End Slot
              </button>
            )}
          </div>
        </div>

        {status === 'finished' && (
          <div className="rounded-sm bg-light-secondary-container border border-inspire-teal/40 p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-headline text-[13px] text-midnight-navy font-bold">
                {mode === 'student'
                  ? 'Session submit ho gaya; server result confirm ho raha hai.'
                  : 'Practice Mukammal — Nateeja'}
              </div>
              <p className="font-body text-[12px] text-midnight-navy tabular-nums">
                {mode === 'student' ? 'Live preview:' : 'Speed:'} <strong>{stats.wpm} WPM</strong> • Accuracy: <strong>{stats.accuracy}%</strong> • Errors:{' '}
                <strong>{stats.errors}</strong> • Active Time: <strong>{formatClock(activeSeconds)}</strong>
              </p>
            </div>
            {mode === 'public' && (
              <button
                type="button"
                onClick={handleRestart}
                className="min-h-[30px] px-3 rounded-sm bg-midnight-navy text-pure-white font-label text-[11.5px]"
              >
                Next Passage
              </button>
            )}
          </div>
        )}
      </div>

      {/* Sculpted Visual Keyboard + Left & Right Illustrated Hand Diagrams (Fits 100% on Desktop) */}
      {showKeyboard && (
        <section
          aria-label="Visual Keyboard and Hand Finger Placement Guide"
          className="bg-light-surface border border-light-outline-variant rounded-xl px-2.5 py-2 shadow-xs flex flex-col gap-1.5"
        >
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 pb-1 border-b border-light-outline-variant">
            <div className="flex flex-wrap items-baseline gap-x-2 min-w-0">
              <h2 className="font-headline text-[13px] text-midnight-navy font-bold whitespace-nowrap">
                Virtual Keyboard &amp; Hand Guide ({typingLang === 'ur' ? 'Urdu Phonetic' : 'English QWERTY'})
              </h2>
              <p className="font-body text-[11px] text-light-on-surface-variant truncate">
                {typingLang === 'ur'
                  ? 'Home Row: ا س د ف — ج ک ل ؛ • Highlighted ungli se dabayein'
                  : 'Home Row: A S D F — J K L ; • Highlighted ungli se dabayein'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-midnight-navy text-pure-white rounded-sm px-2 py-1 shrink-0">
              <div className="w-5 h-5 rounded-xs bg-warm-amber text-midnight-navy font-headline text-[12px] font-extrabold flex items-center justify-center shrink-0">
                {fingerGuide.keyChar === 'Space' ? '␣' : fingerGuide.keyChar}
              </div>
              <div className="flex items-center gap-1.5 text-[10.5px] leading-tight whitespace-nowrap">
                <span className="font-label text-pure-white">
                  {fingerGuide.fingerNameEn}
                  {fingerGuide.shiftHand ? ` + ${fingerGuide.shiftHand === 'left' ? 'L' : 'R'} Shift` : ''}
                </span>
                <span className="font-urdu text-warm-amber hidden xl:inline">
                  {fingerGuide.fingerNameUr}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row items-center justify-between gap-2">
            <div className="hidden lg:flex lg:w-[98px] shrink-0 items-center justify-center">
              <TypingHandSVG side="left" guide={fingerGuide} />
            </div>

            <div className="w-full flex-1 bg-midnight-navy rounded-xl p-1.5 border border-dark-outline-variant shadow-inner flex flex-col gap-1">
              {rows.map((row, rIdx) => (
                <div key={rIdx} className="flex items-center justify-center gap-0.5 sm:gap-1 w-full">
                  {rIdx === 3 && (
                    <div
                      className={`hidden sm:flex h-[26px] px-2 rounded-xs border text-[9px] font-label items-center justify-center transition-all ${
                        fingerGuide.shiftHand === 'left'
                          ? 'bg-electric-blue text-pure-white border-pure-white ring-1 ring-electric-blue/60 font-bold'
                          : 'bg-dark-surface-container text-dark-on-surface-variant border-dark-outline-variant'
                      }`}
                    >
                      Shift
                    </div>
                  )}

                  {row.map((keyDef) => {
                    const isTarget =
                      fingerGuide.baseKey.toUpperCase() === keyDef.label.toUpperCase() ||
                      nextChar === keyDef.label;

                    return (
                      <div
                        key={keyDef.label + (keyDef.sub ?? '')}
                        className={`relative flex-1 min-w-0 max-w-[44px] h-[26px] rounded-xs border border-b-[2px] flex flex-col items-center justify-center transition-all select-none ${
                          isTarget
                            ? 'bg-warm-amber text-midnight-navy border-pure-white border-b-midnight-navy ring-2 ring-warm-amber/70 -translate-y-0.5 shadow-xs font-bold'
                            : `bg-light-surface text-midnight-navy border-light-outline-variant ${ZONE_BOTTOM_BORDER[keyDef.zone]}`
                        }`}
                      >
                        <span className="font-label text-[10.5px] leading-none">
                          {keyDef.label}
                        </span>
                        {keyDef.sub && (
                          <span className="text-[7px] text-light-on-surface-variant leading-none hidden sm:block">
                            {keyDef.sub}
                          </span>
                        )}
                        {keyDef.isHomeAnchor && (
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-[2px] rounded-full mt-0.5 ${
                              isTarget ? 'bg-midnight-navy' : 'bg-light-primary'
                            }`}
                          />
                        )}
                      </div>
                    );
                  })}

                  {rIdx === 3 && (
                    <div
                      className={`hidden sm:flex h-[26px] px-2 rounded-xs border text-[9px] font-label items-center justify-center transition-all ${
                        fingerGuide.shiftHand === 'right'
                          ? 'bg-electric-blue text-pure-white border-pure-white ring-1 ring-electric-blue/60 font-bold'
                          : 'bg-dark-surface-container text-dark-on-surface-variant border-dark-outline-variant'
                      }`}
                    >
                      Shift
                    </div>
                  )}
                </div>
              ))}

              <div className="flex justify-center pt-0.5">
                <div
                  className={`w-4/5 sm:w-3/5 max-w-[260px] h-[22px] rounded-xs border border-b-[2px] flex items-center justify-center font-label text-[10px] transition-all whitespace-nowrap ${
                    nextChar === ' '
                      ? 'bg-warm-amber text-midnight-navy border-pure-white ring-2 ring-warm-amber/70 font-bold'
                      : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant border-b-slate-300'
                  }`}
                >
                  Spacebar (Dono Angoothay)
                </div>
              </div>
            </div>

            <div className="hidden lg:flex lg:w-[98px] shrink-0 items-center justify-center">
              <TypingHandSVG side="right" guide={fingerGuide} />
            </div>

            <div className="grid grid-cols-2 gap-2 w-full lg:hidden">
              <TypingHandSVG side="left" guide={fingerGuide} />
              <TypingHandSVG side="right" guide={fingerGuide} />
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
