import React from 'react';
import type { TypingFingerGuide, TypingFingerId } from '../lib/domain';

interface HandProps {
  side: 'left' | 'right';
  guide: TypingFingerGuide;
}

const FINGER_ACTIVE_STYLE = {
  fill: '#F4B544',
  stroke: '#14213D',
  ring: 'rgba(244, 181, 68, 0.38)',
};

const SHIFT_ACTIVE_STYLE = {
  fill: '#4F7CFF',
  stroke: '#14213D',
  ring: 'rgba(79, 124, 255, 0.35)',
};

const RESTING_FINGER_COLOR: Record<string, string> = {
  pinky: '#E8ECFF',
  ring: '#E2F5F3',
  middle: '#EEF2FF',
  index: '#FEF3C7',
  thumb: '#F1F5F9',
};

export const TypingHandSVG: React.FC<HandProps> = ({ side, guide }) => {
  const isLeft = side === 'left';

  const isFingerActive = (fingerId: TypingFingerId) => {
    if (guide.hand === 'both' && (fingerId === 'L_THUMB' || fingerId === 'R_THUMB')) {
      return true;
    }
    return guide.finger === fingerId;
  };

  const isShiftPinky =
    (isLeft && guide.shiftHand === 'left') || (!isLeft && guide.shiftHand === 'right');

  const getColors = (fingerId: TypingFingerId, kind: 'pinky' | 'ring' | 'middle' | 'index' | 'thumb') => {
    if (isFingerActive(fingerId)) {
      return {
        fill: FINGER_ACTIVE_STYLE.fill,
        stroke: FINGER_ACTIVE_STYLE.stroke,
        active: true,
        isShift: false,
      };
    }
    if ((kind === 'pinky') && isShiftPinky) {
      return {
        fill: SHIFT_ACTIVE_STYLE.fill,
        stroke: SHIFT_ACTIVE_STYLE.stroke,
        active: true,
        isShift: true,
      };
    }
    return {
      fill: RESTING_FINGER_COLOR[kind],
      stroke: '#94A3B8',
      active: false,
      isShift: false,
    };
  };

  // Coordinates designed cleanly on a 150x170 viewBox for dorsal hand silhouette
  // For Left hand: Pinky is left (x=18), Index is right-center (x=90), Thumb extends right (x=114..138)
  // For Right hand: Mirror horizontally via transform="translate(150,0) scale(-1,1)" on the geometry!
  const pinkyId: TypingFingerId = isLeft ? 'L_PINKY' : 'R_PINKY';
  const ringId: TypingFingerId = isLeft ? 'L_RING' : 'R_RING';
  const middleId: TypingFingerId = isLeft ? 'L_MIDDLE' : 'R_MIDDLE';
  const indexId: TypingFingerId = isLeft ? 'L_INDEX' : 'R_INDEX';
  const thumbId: TypingFingerId = isLeft ? 'L_THUMB' : 'R_THUMB';

  const pinky = getColors(pinkyId, 'pinky');
  const ring = getColors(ringId, 'ring');
  const middle = getColors(middleId, 'middle');
  const index = getColors(indexId, 'index');
  const thumb = getColors(thumbId, 'thumb');

  const activeAny =
    pinky.active || ring.active || middle.active || index.active || thumb.active;

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border p-1 sm:p-1.5 transition-colors ${
        activeAny
          ? 'bg-soft-cream/90 border-warm-amber/70'
          : 'bg-mist/70 border-light-outline-variant'
      }`}
      data-testid={`typing-hand-${side}`}
      data-active-finger={
        pinky.active
          ? pinkyId
          : ring.active
          ? ringId
          : middle.active
          ? middleId
          : index.active
          ? indexId
          : thumb.active
          ? thumbId
          : 'none'
      }
    >
      <svg
        viewBox="0 0 150 168"
        className="w-[74px] h-[82px] sm:w-[82px] sm:h-[92px] select-none"
        role="img"
        aria-label={`${isLeft ? 'Left' : 'Right'} hand finger placement diagram`}
      >
        <g transform={isLeft ? undefined : 'translate(150, 0) scale(-1, 1)'}>
          {/* Wrist & Palm */}
          <path
            d="M32 162 L30 132 C24 114 22 92 26 80 L98 80 C106 86 112 104 110 128 L104 162 Z"
            fill="#FFFFFF"
            stroke="#64748B"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Pinky Finger */}
          <g>
            {pinky.active && (
              <rect
                x="14"
                y="34"
                width="20"
                height="54"
                rx="10"
                fill="none"
                stroke={pinky.isShift ? SHIFT_ACTIVE_STYLE.ring : FINGER_ACTIVE_STYLE.ring}
                strokeWidth="6"
              />
            )}
            <rect
              x="16"
              y="36"
              width="16"
              height="50"
              rx="8"
              fill={pinky.fill}
              stroke={pinky.stroke}
              strokeWidth={pinky.active ? '2.4' : '1.6'}
            />
            <rect x="20" y="40" width="8" height="7" rx="3.5" fill="#FFFFFF" fillOpacity="0.65" />
            {pinky.active && (
              <circle cx="24" cy="48" r="3" fill="#14213D" />
            )}
          </g>

          {/* Ring Finger */}
          <g>
            {ring.active && (
              <rect
                x="35"
                y="18"
                width="21"
                height="68"
                rx="10.5"
                fill="none"
                stroke={FINGER_ACTIVE_STYLE.ring}
                strokeWidth="6"
              />
            )}
            <rect
              x="37"
              y="20"
              width="17"
              height="64"
              rx="8.5"
              fill={ring.fill}
              stroke={ring.stroke}
              strokeWidth={ring.active ? '2.4' : '1.6'}
            />
            <rect x="41.5" y="24" width="8" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.65" />
            {ring.active && (
              <circle cx="45.5" cy="33" r="3" fill="#14213D" />
            )}
          </g>

          {/* Middle Finger */}
          <g>
            {middle.active && (
              <rect
                x="57"
                y="10"
                width="22"
                height="75"
                rx="11"
                fill="none"
                stroke={FINGER_ACTIVE_STYLE.ring}
                strokeWidth="6"
              />
            )}
            <rect
              x="59"
              y="12"
              width="18"
              height="71"
              rx="9"
              fill={middle.fill}
              stroke={middle.stroke}
              strokeWidth={middle.active ? '2.4' : '1.6'}
            />
            <rect x="64" y="16" width="8" height="8.5" rx="4" fill="#FFFFFF" fillOpacity="0.65" />
            {middle.active && (
              <circle cx="68" cy="25" r="3" fill="#14213D" />
            )}
          </g>

          {/* Index Finger */}
          <g>
            {index.active && (
              <rect
                x="80"
                y="20"
                width="21"
                height="66"
                rx="10.5"
                fill="none"
                stroke={FINGER_ACTIVE_STYLE.ring}
                strokeWidth="6"
              />
            )}
            <rect
              x="82"
              y="22"
              width="17"
              height="62"
              rx="8.5"
              fill={index.fill}
              stroke={index.stroke}
              strokeWidth={index.active ? '2.4' : '1.6'}
            />
            <rect x="86.5" y="26" width="8" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.65" />
            {index.active && (
              <circle cx="90.5" cy="35" r="3" fill="#14213D" />
            )}
          </g>

          {/* Thumb */}
          <g transform="rotate(26 108 118)">
            {thumb.active && (
              <rect
                x="104"
                y="78"
                width="22"
                height="50"
                rx="11"
                fill="none"
                stroke={FINGER_ACTIVE_STYLE.ring}
                strokeWidth="6"
              />
            )}
            <rect
              x="106"
              y="80"
              width="18"
              height="46"
              rx="9"
              fill={thumb.fill}
              stroke={thumb.stroke}
              strokeWidth={thumb.active ? '2.4' : '1.6'}
            />
            <rect x="111" y="84" width="8" height="7" rx="3.5" fill="#FFFFFF" fillOpacity="0.65" />
            {thumb.active && (
              <circle cx="115" cy="92" r="3" fill="#14213D" />
            )}
          </g>

          {/* Subtle Palm Knuckle Arc */}
          <path
            d="M32 90 Q62 84 94 90"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      </svg>

      <div className="mt-0.5 text-center leading-tight">
        <div className="font-label text-[10.5px] text-midnight-navy font-bold">
          {isLeft ? 'Left Hand (Bayan)' : 'Right Hand (Dayan)'}
        </div>
        <div className="font-body text-[9.5px] text-light-on-surface-variant">
          {isShiftPinky
            ? 'SHIFT dabaye rakhein'
            : activeAny
            ? `Ungli: ${
                pinky.active
                  ? 'Pinky'
                  : ring.active
                  ? 'Ring'
                  : middle.active
                  ? 'Middle'
                  : index.active
                  ? 'Index'
                  : 'Thumb'
              }`
            : isLeft
            ? 'Home: A S D F'
            : 'Home: J K L ;'}
        </div>
      </div>
    </div>
  );
};
