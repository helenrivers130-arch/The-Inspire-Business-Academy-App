import React from 'react';
import { Link } from 'react-router-dom';

export type StatCardTone =
  | 'indigo'
  | 'teal'
  | 'amber'
  | 'blue'
  | 'rose'
  | 'emerald'
  | 'violet'
  | 'slate';

const TONE_CLASSES: Record<StatCardTone, { bg: string; iconColor: string; glow: string }> = {
  indigo: {
    bg: 'bg-gradient-to-br from-[#14213D] via-[#1E3261] to-[#3949AB]',
    iconColor: 'text-[#F4B544]',
    glow: 'bg-pure-white/10',
  },
  teal: {
    bg: 'bg-gradient-to-br from-[#0F766E] via-[#0D9488] to-[#14B8A6]',
    iconColor: 'text-pure-white',
    glow: 'bg-pure-white/12',
  },
  amber: {
    bg: 'bg-gradient-to-br from-[#B45309] via-[#D97706] to-[#F59E0B]',
    iconColor: 'text-pure-white',
    glow: 'bg-pure-white/15',
  },
  blue: {
    bg: 'bg-gradient-to-br from-[#1E3A8A] via-[#2563EB] to-[#4F7CFF]',
    iconColor: 'text-[#FDE68A]',
    glow: 'bg-pure-white/12',
  },
  rose: {
    bg: 'bg-gradient-to-br from-[#881337] via-[#BE123C] to-[#F43F5E]',
    iconColor: 'text-pure-white',
    glow: 'bg-pure-white/12',
  },
  emerald: {
    bg: 'bg-gradient-to-br from-[#065F46] via-[#059669] to-[#10B981]',
    iconColor: 'text-pure-white',
    glow: 'bg-pure-white/12',
  },
  violet: {
    bg: 'bg-gradient-to-br from-[#3B0764] via-[#6D28D9] to-[#8B5CF6]',
    iconColor: 'text-[#FDE68A]',
    glow: 'bg-pure-white/12',
  },
  slate: {
    bg: 'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#334155]',
    iconColor: 'text-[#5EEAD4]',
    glow: 'bg-pure-white/10',
  },
};

export const TOP_BAR_GRADIENTS: Record<StatCardTone, string> = {
  indigo: 'from-[#14213D] to-[#3949AB]',
  teal: 'from-[#0F766E] to-[#14B8A6]',
  amber: 'from-[#B45309] to-[#F4B544]',
  blue: 'from-[#1E3A8A] to-[#4F7CFF]',
  rose: 'from-[#9F1239] to-[#E11D48]',
  emerald: 'from-[#065F46] to-[#10B981]',
  violet: 'from-[#4C1D95] to-[#7C3AED]',
  slate: 'from-[#14213D] to-[#475569]',
};

interface ColorfulStatCardProps {
  label: string;
  value: React.ReactNode;
  subtext?: React.ReactNode;
  icon: string;
  tone: StatCardTone;
  to?: string;
  onClick?: () => void;
  compact?: boolean;
  className?: string;
}

export const ColorfulStatCard: React.FC<ColorfulStatCardProps> = ({
  label,
  value,
  subtext,
  icon,
  tone,
  to,
  onClick,
  compact = false,
  className = '',
}) => {
  const palette = TONE_CLASSES[tone];
  const baseClass = `group relative overflow-hidden rounded-md ${
    compact ? 'p-2.5 sm:p-3' : 'p-3.5 sm:p-4'
  } ${palette.bg} text-pure-white shadow-sm hover:shadow-md transition-all ${
    to || onClick ? 'hover:-translate-y-0.5 cursor-pointer' : ''
  } flex flex-col justify-between min-w-0 ${className}`;

  const content = (
    <>
      <div
        className={`absolute -right-5 -bottom-5 ${
          compact ? 'w-14 h-14' : 'w-20 h-20'
        } rounded-full ${palette.glow} pointer-events-none transition-transform duration-300 group-hover:scale-110`}
      />
      <div className="flex items-center justify-between gap-2 relative z-10 min-w-0">
        <span
          className={`font-label ${
            compact ? 'text-[10.5px] sm:text-[11px]' : 'text-[11px] sm:text-[11.5px]'
          } text-pure-white/85 leading-tight truncate`}
        >
          {label}
        </span>
        <span
          className={`material-symbols-outlined ${
            compact ? 'text-[17px]' : 'text-[19px] sm:text-[20px]'
          } ${palette.iconColor} shrink-0`}
        >
          {icon}
        </span>
      </div>
      <div
        className={`font-headline ${
          compact
            ? 'text-[19px] sm:text-[22px] mt-0.5'
            : 'text-[22px] sm:text-[26px] mt-1'
        } font-bold leading-tight tabular-nums relative z-10 truncate`}
      >
        {value}
      </div>
      {subtext && (
        <div
          className={`font-body ${
            compact ? 'text-[10.5px]' : 'text-[11px] sm:text-[11.5px]'
          } text-pure-white/85 mt-0.5 relative z-10 truncate`}
        >
          {subtext}
        </div>
      )}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={baseClass}>
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${baseClass} text-left w-full`}>
        {content}
      </button>
    );
  }
  return <div className={baseClass}>{content}</div>;
};
