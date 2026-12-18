import React, { useState } from 'react';
import { TOP_BAR_GRADIENTS } from './ColorfulStatCard';
import { ACADEMY_ASSETS } from '../lib/assets';
import { BATCHES } from '../lib/domain';
import {
  getSpotlightHighlightLine,
  type ScoredSpotlightStudent,
} from '../lib/intelligence';

interface SpotlightHonorShowcaseProps {
  weekWinners: ScoredSpotlightStudent[];
  monthWinners: ScoredSpotlightStudent[];
  weekNote?: string;
  monthNote?: string;
  showEmptySpotlight: boolean;
}

const getInitials = (name: string): string => {
  const cleaned = name.replace(/\([^)]*\)/g, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const LaurelCrestSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M9.5 24.5C6.5 21.5 5 17 6 12.2M7.2 19.2C5.4 17.5 4.8 14.5 5.4 12M11 22.8C8.5 21.2 7.5 18.4 8 15.8M22.5 24.5C25.5 21.5 27 17 26 12.2M24.8 19.2C26.6 17.5 27.2 14.5 26.6 12M21 22.8C23.5 21.2 24.5 18.4 24 15.8"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M16 6.5L18.1 10.8L22.8 11.5L19.4 14.8L20.2 19.5L16 17.3L11.8 19.5L12.6 14.8L9.2 11.5L13.9 10.8L16 6.5Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M11.5 26.5H20.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

const RoyalShieldCrestSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M16 4.5L25.5 8.2V15.4C25.5 21.1 21.4 25.8 16 27.8C10.6 25.8 6.5 21.1 6.5 15.4V8.2L16 4.5Z"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M16 10.2L17.6 13.5L21.2 14L18.6 16.5L19.2 20.1L16 18.4L12.8 20.1L13.4 16.5L10.8 14L14.4 13.5L16 10.2Z"
      fill="currentColor"
    />
  </svg>
);

const getResponsiveGridClasses = (count: number): string => {
  if (count <= 1) return 'grid grid-cols-1 gap-5';
  if (count === 2) return 'grid grid-cols-1 md:grid-cols-2 gap-5';
  if (count === 3) return 'grid grid-cols-1 md:grid-cols-3 gap-4';
  return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4';
};

export const SpotlightHonorShowcase: React.FC<SpotlightHonorShowcaseProps> = ({
  weekWinners,
  monthWinners,
  weekNote,
  monthNote,
  showEmptySpotlight,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  if (showEmptySpotlight) {
    return (
      <div className="bg-light-surface border border-light-outline-variant rounded-xl p-8 sm:p-10 text-center flex flex-col items-center gap-3 shadow-sm">
        <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center">
          <LaurelCrestSvg className="w-7 h-7" />
        </div>
        <h3 className="font-headline text-title-lg text-midnight-navy">
          Agla Award Jald Elan Hoga
        </h3>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
          Weekly aur monthly top students ke naam academy administration ki manzoori aur student ijazat ke baad yahan shaya hotay hain.
        </p>
      </div>
    );
  }

  const renderWinnerCard = (
    variant: 'week' | 'month',
    item: ScoredSpotlightStudent,
    idx: number,
    totalInGroup: number
  ) => {
    const { student, metrics } = item;
    const batchDef = BATCHES.find((b) => b.batchNumber === student.batchNumber) || BATCHES[0];
    const isConsent = student.publicShowcaseConsent;
    const displayName = isConsent
      ? student.fullName
      : `Scholar #${student.studentCode.slice(-3)} (Privacy Protected)`;
    const imageKey = `${variant}-${student.id}`;
    const rawPhoto = student.photoUrl || '';
    const isGenericDemoAvatar = rawPhoto === ACADEMY_ASSETS.avatarPortrait;
    const shouldUseMonogramForMaleDemo = student.gender === 'male' && (!rawPhoto || isGenericDemoAvatar);
    const photoSrc = rawPhoto || ACADEMY_ASSETS.avatarPortrait;
    const showFallback = !isConsent || shouldUseMonogramForMaleDemo || failedImages[imageKey];
    const initials = isConsent ? getInitials(student.fullName) : 'PR';
    const highlightLine = getSpotlightHighlightLine(metrics);
    const isSingleFeatured = totalInGroup === 1;
    const isCompactThree = totalInGroup === 3;

    if (variant === 'week') {
      return (
        <article
          key={imageKey}
          className="relative overflow-hidden rounded-xl border border-amber-300/80 bg-gradient-to-br from-[#FFFDF7] via-[#FFFBEB] to-[#FEF3C7]/60 shadow-[0_14px_34px_-16px_rgba(180,83,9,0.28)] hover:shadow-[0_20px_42px_-16px_rgba(180,83,9,0.36)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between"
        >
          <div className={`h-1.5 w-full bg-gradient-to-r ${TOP_BAR_GRADIENTS.amber}`} />
          <div
            className={`p-5 sm:p-6 flex flex-col ${
              isSingleFeatured ? 'md:flex-row md:items-center md:justify-between md:gap-8' : 'gap-4'
            } flex-1`}
          >
            <div
              className={`flex ${
                isSingleFeatured ? 'flex-col sm:flex-row sm:items-center gap-5' : 'items-center gap-4'
              } min-w-0`}
            >
              <div className="relative shrink-0 self-start sm:self-auto">
                {showFallback ? (
                  <div
                    className={`${
                      isSingleFeatured ? 'w-24 h-24 sm:w-28 sm:h-28 text-2xl' : 'w-20 h-20 text-xl'
                    } rounded-xl bg-gradient-to-br from-midnight-navy to-[#1E3A5F] text-amber-300 font-headline font-bold flex items-center justify-center ring-2 ring-amber-400/70 shadow-md`}
                    aria-label={displayName}
                  >
                    {initials}
                  </div>
                ) : (
                  <img
                    src={photoSrc}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [imageKey]: true }))
                    }
                    className={`${
                      isSingleFeatured ? 'w-24 h-24 sm:w-28 sm:h-28' : 'w-20 h-20'
                    } rounded-xl object-cover ring-2 ring-amber-400/80 shadow-md bg-soft-cream`}
                  />
                )}
              </div>

              <div className="min-w-0 flex-1 flex flex-col gap-1">
                <div className="flex items-center gap-1.5 text-[#92400E]">
                  <LaurelCrestSvg className="w-4 h-4 shrink-0 text-[#B45309]" />
                  <span className="font-label text-[11px] font-bold uppercase tracking-[0.1em]">
                    Week Star {totalInGroup > 1 ? `#${idx + 1}` : '· Haftawar Ezaaz'}
                  </span>
                </div>
                <h4
                  className={`font-headline font-bold text-midnight-navy leading-snug ${
                    isSingleFeatured
                      ? 'text-[22px] sm:text-[26px]'
                      : isCompactThree
                        ? 'text-[18px]'
                        : 'text-[20px]'
                  }`}
                >
                  {displayName}
                </h4>
                <p className="font-label text-[12px] text-[#78350F]/90">
                  {batchDef.label} · {batchDef.groupType === 'girls' ? 'Girls Wing' : 'Boys Wing'} ·{' '}
                  <span className="ltr-isolate">{student.studentCode}</span>
                </p>
                <p className="font-body text-[13px] text-[#57534E] leading-relaxed mt-1">
                  {highlightLine}
                </p>
              </div>
            </div>

            <div
              className={`grid grid-cols-3 divide-x divide-amber-300/60 border-t border-amber-300/60 pt-3.5 ${
                isSingleFeatured
                  ? 'md:border-t-0 md:border-l md:pt-0 md:pl-6 md:min-w-[300px]'
                  : 'mt-auto'
              }`}
            >
              <div className="pr-3">
                <div className="font-label text-[10.5px] uppercase tracking-wider text-[#92400E]/80">
                  Overall Score
                </div>
                <div className="font-headline text-[19px] sm:text-[21px] font-bold text-midnight-navy tabular-nums">
                  {metrics.compositeScore}%
                </div>
              </div>
              <div className="px-3">
                <div className="font-label text-[10.5px] uppercase tracking-wider text-[#92400E]/80">
                  Typing EN/UR
                </div>
                <div className="font-headline text-[15px] sm:text-[17px] font-bold text-[#92400E] tabular-nums leading-tight mt-0.5">
                  {metrics.avgEnWpm} / {metrics.avgUrWpm}
                </div>
              </div>
              <div className="pl-3">
                <div className="font-label text-[10.5px] uppercase tracking-wider text-[#92400E]/80">
                  Hazri
                </div>
                <div className="font-headline text-[19px] sm:text-[21px] font-bold text-midnight-navy tabular-nums">
                  {metrics.attendanceConsistency}%
                </div>
              </div>
            </div>
          </div>
        </article>
      );
    }

    return (
      <article
        key={imageKey}
        className="relative overflow-hidden rounded-xl border border-[#1E3A5F] bg-gradient-to-br from-[#0B1633] via-[#14213D] to-[#0F4C5C] text-pure-white shadow-[0_18px_40px_-16px_rgba(11,22,51,0.58)] hover:shadow-[0_24px_48px_-16px_rgba(15,76,92,0.65)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#2DD4BF] via-[#F4B544] to-[#38BDF8]" />
        <div
          className={`p-5 sm:p-6 flex flex-col ${
            isSingleFeatured ? 'md:flex-row md:items-center md:justify-between md:gap-8' : 'gap-4'
          } flex-1`}
        >
          <div
            className={`flex ${
              isSingleFeatured ? 'flex-col sm:flex-row sm:items-center gap-5' : 'items-center gap-4'
            } min-w-0`}
          >
            <div className="relative shrink-0 self-start sm:self-auto">
              {showFallback ? (
                <div
                  className={`${
                    isSingleFeatured ? 'w-24 h-24 sm:w-28 sm:h-28 text-2xl' : 'w-20 h-20 text-xl'
                  } rounded-xl bg-gradient-to-br from-[#0F4C5C] to-[#0B1633] text-[#F4B544] font-headline font-bold flex items-center justify-center ring-2 ring-[#F4B544]/75 shadow-lg`}
                  aria-label={displayName}
                >
                  {initials}
                </div>
              ) : (
                <img
                  src={photoSrc}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [imageKey]: true }))
                  }
                  className={`${
                    isSingleFeatured ? 'w-24 h-24 sm:w-28 sm:h-28' : 'w-20 h-20'
                  } rounded-xl object-cover ring-2 ring-[#F4B544]/85 shadow-lg bg-dark-surface-container`}
                />
              )}
            </div>

            <div className="min-w-0 flex-1 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-[#F4B544]">
                <RoyalShieldCrestSvg className="w-4 h-4 shrink-0" />
                <span className="font-label text-[11px] font-bold uppercase tracking-[0.1em]">
                  Elite Scholar {totalInGroup > 1 ? `#${idx + 1}` : '· Mahana Ezaaz'}
                </span>
              </div>
              <h4
                className={`font-headline font-bold text-pure-white leading-snug ${
                  isSingleFeatured
                    ? 'text-[22px] sm:text-[26px]'
                    : isCompactThree
                      ? 'text-[18px]'
                      : 'text-[20px]'
                }`}
              >
                {displayName}
              </h4>
              <p className="font-label text-[12px] text-[#CBD5E1]">
                {batchDef.label} · {batchDef.groupType === 'girls' ? 'Girls Wing' : 'Boys Wing'} ·{' '}
                <span className="ltr-isolate">{student.studentCode}</span>
              </p>
              <p className="font-body text-[13px] text-[#E2E8F0] leading-relaxed mt-1">
                {highlightLine}
              </p>
            </div>
          </div>

          <div
            className={`grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-3.5 ${
              isSingleFeatured
                ? 'md:border-t-0 md:border-l md:pt-0 md:pl-6 md:min-w-[300px]'
                : 'mt-auto'
            }`}
          >
            <div className="pr-3">
              <div className="font-label text-[10.5px] uppercase tracking-wider text-[#94A3B8]">
                Overall Score
              </div>
              <div className="font-headline text-[19px] sm:text-[21px] font-bold text-[#F4B544] tabular-nums">
                {metrics.compositeScore}%
              </div>
            </div>
            <div className="px-3">
              <div className="font-label text-[10.5px] uppercase tracking-wider text-[#94A3B8]">
                Typing EN/UR
              </div>
              <div className="font-headline text-[15px] sm:text-[17px] font-bold text-[#5EEAD4] tabular-nums leading-tight mt-0.5">
                {metrics.avgEnWpm} / {metrics.avgUrWpm}
              </div>
            </div>
            <div className="pl-3">
              <div className="font-label text-[10.5px] uppercase tracking-wider text-[#94A3B8]">
                Hazri
              </div>
              <div className="font-headline text-[19px] sm:text-[21px] font-bold text-pure-white tabular-nums">
                {metrics.attendanceConsistency}%
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="flex flex-col gap-9">
      {/* Student(s) of the Week — Champagne Gold Honor Showcase */}
      <section aria-label="Student of the Week Honor Roll" className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-amber-300/70 pb-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#F59E0B] to-[#B45309] text-pure-white flex items-center justify-center shadow-sm shrink-0">
              <LaurelCrestSvg className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-headline text-[20px] sm:text-[23px] font-bold text-midnight-navy leading-tight">
                {weekWinners.length > 1 ? 'Students of the Week' : 'Student of the Week'}
              </h3>
              <p className="font-body text-[13px] text-light-on-surface-variant">
                Haftawar behtareen karkardagi aur rozana lab hazri (PKT Rollover)
                {weekNote ? ` — ${weekNote}` : ''}
              </p>
            </div>
          </div>
          <span className="font-label text-[12px] font-bold uppercase tracking-wider text-[#92400E] tabular-nums shrink-0">
            {weekWinners.length} {weekWinners.length === 1 ? 'Muntakhib Student' : 'Muntakhib Talba'}
          </span>
        </div>

        <div className={getResponsiveGridClasses(weekWinners.length)}>
          {weekWinners.map((item, idx) =>
            renderWinnerCard('week', item, idx, weekWinners.length)
          )}
        </div>
      </section>

      {/* Student(s) of the Month — Midnight Navy & Gold Imperial Showcase */}
      <section aria-label="Student of the Month Honor Roll" className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#1E3A5F]/25 pb-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#0B1633] to-[#0F4C5C] text-[#F4B544] flex items-center justify-center shadow-sm shrink-0">
              <RoyalShieldCrestSvg className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-headline text-[20px] sm:text-[23px] font-bold text-midnight-navy leading-tight">
                {monthWinners.length > 1 ? 'Students of the Month' : 'Student of the Month'}
              </h3>
              <p className="font-body text-[13px] text-light-on-surface-variant">
                Mahana Elite Scholar ezaaz — tests, typing speed aur musalsal mehnat ki bunyad par
                {monthNote ? ` — ${monthNote}` : ''}
              </p>
            </div>
          </div>
          <span className="font-label text-[12px] font-bold uppercase tracking-wider text-[#0F4C5C] tabular-nums shrink-0">
            {monthWinners.length} {monthWinners.length === 1 ? 'Muntakhib Scholar' : 'Muntakhib Scholars'}
          </span>
        </div>

        <div className={getResponsiveGridClasses(monthWinners.length)}>
          {monthWinners.map((item, idx) =>
            renderWinnerCard('month', item, idx, monthWinners.length)
          )}
        </div>
      </section>
    </div>
  );
};
