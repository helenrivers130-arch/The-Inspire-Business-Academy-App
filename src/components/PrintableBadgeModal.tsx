import React, { useEffect } from 'react';
import { ACADEMY_ASSETS } from '../lib/assets';
import { getAcademyToday } from '../lib/domain';
import type { StudentRecord } from '../types/academy';

interface PrintableBadgeModalProps {
  student: StudentRecord;
  title: string;
  subtitle?: string;
  criteria?: string;
  icon?: string;
  tierLabel?: string;
  badgeCode?: string;
  issuedAt?: string;
  unlocked?: boolean;
  progressPercent?: number;
  accent?: 'gold' | 'teal' | 'indigo';
  onClose: () => void;
}

const ACCENT_MAP = {
  gold: {
    ring: '#F4B544',
    ringDark: '#B45309',
    ribbon: '#F4B544',
    ribbonText: '#14213D',
    border: 'border-warm-amber',
    topBar: 'from-[#14213D] via-[#B45309] to-[#F4B544]',
  },
  teal: {
    ring: '#14B8A6',
    ringDark: '#0F766E',
    ribbon: '#14B8A6',
    ribbonText: '#FFFFFF',
    border: 'border-inspire-teal',
    topBar: 'from-[#134E4A] via-[#0F766E] to-[#14B8A6]',
  },
  indigo: {
    ring: '#4F7CFF',
    ringDark: '#3949AB',
    ribbon: '#4F7CFF',
    ribbonText: '#FFFFFF',
    border: 'border-royal-indigo',
    topBar: 'from-[#14213D] via-[#3949AB] to-[#4F7CFF]',
  },
};

export const PrintableBadgeModal: React.FC<PrintableBadgeModalProps> = ({
  student,
  title,
  subtitle = 'Official Achievement Badge',
  criteria,
  icon = 'military_tech',
  tierLabel = 'Honor Roll',
  badgeCode,
  issuedAt = getAcademyToday(),
  unlocked = true,
  progressPercent = 100,
  accent = 'gold',
  onClose,
}) => {
  const palette = ACCENT_MAP[accent];
  const refId =
    badgeCode ||
    `IBA-BDG-${student.studentCode.slice(-3)}-${title
      .slice(0, 3)
      .toUpperCase()
      .replace(/[^A-Z]/g, 'X')}`;

  useEffect(() => {
    document.body.classList.add('modal-print-active');
    return () => {
      document.body.classList.remove('modal-print-active');
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} Achievement Badge`}
      className="fixed inset-0 z-[70] bg-midnight-navy/85 backdrop-blur-xs flex flex-col items-center justify-start p-2.5 sm:p-5 overflow-y-auto gap-2.5"
    >
      {/* Pure Document Canvas: Mobile 9:16 | Desktop 8.5:11 */}
      <div
        className={`printable-document bg-[#FFFDF8] border-[5px] sm:border-[8px] border-double ${palette.border} rounded-xl sm:rounded-2xl w-full max-w-[360px] sm:max-w-[620px] aspect-[9/16] sm:aspect-[8.5/11] flex flex-col justify-between items-center text-center shadow-2xl relative text-midnight-navy overflow-hidden shrink-0`}
      >
        {/* Top Accent Strip */}
        <div className={`w-full h-2 sm:h-3 bg-gradient-to-r ${palette.topBar} shrink-0`} />

        {/* Corner Ornamental Frames */}
        <span aria-hidden="true" className="absolute top-4 left-3 sm:top-6 sm:left-5 w-6 h-6 sm:w-9 sm:h-9 border-t-[3px] border-l-[3px] border-midnight-navy/25 rounded-tl-sm pointer-events-none" />
        <span aria-hidden="true" className="absolute top-4 right-3 sm:top-6 sm:right-5 w-6 h-6 sm:w-9 sm:h-9 border-t-[3px] border-r-[3px] border-midnight-navy/25 rounded-tr-sm pointer-events-none" />
        <span aria-hidden="true" className="absolute bottom-4 left-3 sm:bottom-5 sm:left-5 w-6 h-6 sm:w-9 sm:h-9 border-b-[3px] border-l-[3px] border-midnight-navy/25 rounded-bl-sm pointer-events-none" />
        <span aria-hidden="true" className="absolute bottom-4 right-3 sm:bottom-5 sm:right-5 w-6 h-6 sm:w-9 sm:h-9 border-b-[3px] border-r-[3px] border-midnight-navy/25 rounded-br-sm pointer-events-none" />

        {/* Subtle Watermark */}
        <img
          src={ACADEMY_ASSETS.logo}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 m-auto w-56 h-56 sm:w-80 sm:h-80 object-contain opacity-[0.04] pointer-events-none"
        />

        {/* Inner Content Column */}
        <div className="relative z-10 flex-1 min-h-0 w-full px-4 py-3 sm:px-9 sm:py-6 flex flex-col items-center justify-between">
          {/* Academy Header */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 pb-2.5 sm:pb-4 border-b border-midnight-navy/15 w-full justify-center">
            <img
              src={ACADEMY_ASSETS.logo}
              alt="The Inspire Business Academy Logo"
              referrerPolicy="no-referrer"
              className="w-10 h-10 sm:w-14 sm:h-14 object-contain rounded-md border border-midnight-navy/15 bg-pure-white p-0.5 sm:p-1 shrink-0"
            />
            <div className="text-left min-w-0">
              <div className="font-headline text-[12px] sm:text-[18px] text-midnight-navy uppercase tracking-wide font-extrabold leading-tight">
                The Inspire Business Academy
              </div>
              <div className="font-body text-[9.5px] sm:text-[12px] text-light-on-surface-variant leading-tight">
                Sadiqabad, Punjab · Digital Skills Achievement Crest
              </div>
            </div>
          </div>

          {/* Ornamental SVG Medal Emblem + Title */}
          <div className="flex flex-col items-center my-1">
            <div className="relative w-28 h-28 sm:w-44 sm:h-44 flex items-center justify-center">
              <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md" aria-hidden="true">
                <circle cx="70" cy="64" r="52" fill={palette.ring} fillOpacity="0.16" />
                <circle cx="70" cy="64" r="45" fill="none" stroke={palette.ring} strokeWidth="2.5" strokeDasharray="5 3" />
                <path d="M48 96 L38 134 L56 124 L66 135 L68 104 Z" fill={palette.ringDark} />
                <path d="M92 96 L102 134 L84 124 L74 135 L72 104 Z" fill={palette.ring} />
                <path d="M34 86 C18 72, 18 46, 36 30" fill="none" stroke={palette.ring} strokeWidth="3.2" strokeLinecap="round" />
                <path d="M106 86 C122 72, 122 46, 104 30" fill="none" stroke={palette.ring} strokeWidth="3.2" strokeLinecap="round" />
                <circle cx="70" cy="64" r="36" fill="#14213D" stroke={palette.ring} strokeWidth="4" />
                <circle cx="70" cy="64" r="29" fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
                <polygon
                  points="70,8 72.2,13.5 78,13.5 73.3,17 75.1,22.5 70,19 64.9,22.5 66.7,17 62,13.5 67.8,13.5"
                  fill={palette.ring}
                />
              </svg>
              <div
                className="absolute left-1/2 flex items-center justify-center pointer-events-none"
                style={{ top: '45.7%', transform: 'translate(-50%, -50%)' }}
                aria-hidden="true"
              >
                <span
                  className="material-symbols-outlined text-[34px] sm:text-[50px] select-none leading-none"
                  style={{ color: palette.ring }}
                >
                  {icon}
                </span>
              </div>
            </div>

            <span
              className="mt-1.5 px-3.5 py-0.5 sm:px-5 sm:py-1 rounded-full font-label text-[9.5px] sm:text-[12px] uppercase tracking-widest font-bold shadow-xs"
              style={{ backgroundColor: palette.ribbon, color: palette.ribbonText }}
            >
              {unlocked ? tierLabel : `In Progress · ${progressPercent}%`}
            </span>

            <span className="mt-2.5 sm:mt-4 font-label text-[9px] sm:text-[11.5px] uppercase tracking-widest text-light-on-surface-variant">
              {subtitle}
            </span>
            <h2 className="mt-0.5 font-headline text-[19px] sm:text-[28px] text-midnight-navy font-extrabold leading-tight max-w-md">
              {title}
            </h2>
          </div>

          {/* Awarded To Box */}
          <div className="w-full flex flex-col gap-2 sm:gap-3.5">
            <div className="w-full py-2.5 px-3 sm:py-4 sm:px-6 rounded-xl bg-mist/90 border border-midnight-navy/10">
              <p className="font-body text-[9.5px] sm:text-[12.5px] text-light-on-surface-variant">
                {unlocked
                  ? 'Yeh shandaar badge faqar ke sath ata kiya jata hai:'
                  : 'Yeh badge haasil karnay ke liye aap ki mehnat jaari hai:'}
              </p>
              <div className="font-headline text-[18px] sm:text-[26px] text-midnight-navy font-extrabold mt-0.5 leading-tight">
                {student.fullName}
              </div>
              <div className="font-body text-[9.5px] sm:text-[12px] text-light-on-surface-variant mt-1 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
                <span>
                  Walid: <strong className="text-midnight-navy">{student.fatherName}</strong>
                </span>
                <span>·</span>
                <span className="whitespace-nowrap">
                  Roll: <strong className="font-mono text-midnight-navy ltr-isolate">{student.studentCode}</strong>
                </span>
                <span>·</span>
                <span className="whitespace-nowrap">Batch {student.batchNumber}</span>
              </div>
            </div>

            {criteria && (
              <p className="font-body text-[10px] sm:text-[13px] text-midnight-navy/90 leading-snug max-w-md mx-auto">
                {criteria}
              </p>
            )}

            <div className="px-3 py-2 sm:px-5 sm:py-3 rounded-lg bg-soft-cream border border-warm-amber/50 w-full text-[9.5px] sm:text-[12px] text-midnight-navy leading-snug">
              {unlocked
                ? 'Mubarak ho! Aap ki lagan aur rozana ki mehnat ka yeh official aitraaf hai. Is badge ko color print kar ke apnay record mein mehfooz rakhein.'
                : 'Himmat na haarein! Rozana ki hazri, typing aur test mein behtari la kar yeh badge jald unlock karein.'}
            </div>
          </div>

          {/* Footer ID & CEO Line (zero overlap normal flow) */}
          <div className="pt-2.5 sm:pt-4 border-t border-dashed border-midnight-navy/20 w-full flex items-end justify-between text-[9.5px] sm:text-[11.5px] gap-3">
            <div className="text-left leading-tight">
              <div className="font-mono font-bold text-midnight-navy ltr-isolate">ID: {refId}</div>
              <div className="text-light-on-surface-variant tabular-nums mt-0.5">Date: {issuedAt}</div>
            </div>
            <div className="text-right leading-tight">
              <div className="font-serif italic text-[14px] sm:text-[19px] text-midnight-navy mb-1">
                Adeel Bhatti
              </div>
              <div className="border-t border-midnight-navy/40 pt-0.5 font-label text-[9px] sm:text-[11px] text-midnight-navy font-bold">
                Mr Adeel Bhatti · CEO
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* External Action Toolbar (Never overlaps badge & hidden on print) */}
      <div className="no-print w-full max-w-[360px] sm:max-w-[620px] flex items-center justify-center sm:justify-end gap-2 shrink-0 pb-2">
        <button
          type="button"
          onClick={() => window.print()}
          className="flex-1 sm:flex-initial min-h-[42px] px-5 rounded-lg bg-pure-white text-midnight-navy font-label text-label-sm inline-flex items-center justify-center gap-1.5 hover:bg-soft-cream font-bold shadow-md"
        >
          <span className="material-symbols-outlined text-[18px]">print</span>
          <span>Print Badge</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[42px] px-5 rounded-lg bg-pure-white/15 border border-pure-white/40 text-pure-white font-label text-label-sm hover:bg-pure-white/25"
        >
          Close
        </button>
      </div>
    </div>
  );
};
