import React, { useId } from 'react';
import { KOP46_LOGO_PATH } from '../../utils/kopSuratLogo';

interface Kop46MonogramProps {
  className?: string;
  /**
   * 'auto' = adapts automatically via Tailwind `.dark` class (blue+gold on light, white+orange on dark)
   * 'light' = always blue circuit + gold/amber padlock (for light backgrounds)
   * 'dark' = always white circuit + orange padlock (for dark backgrounds)
   */
  variant?: 'auto' | 'light' | 'dark';
}

const MonogramSvg: React.FC<{
  mode: 'light' | 'dark';
  className?: string;
  uid: string;
}> = ({ mode, className = 'w-10 h-10', uid }) => {
  const isDark = mode === 'dark';
  const kGradId = `kop46-k-${mode}-${uid}`;
  const lockGradId = `kop46-lock-${mode}-${uid}`;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Koperasi 46 Monogram"
    >
      <defs>
        <linearGradient id={kGradId} x1="15" y1="88" x2="88" y2="10" gradientUnits="userSpaceOnUse">
          {isDark ? (
            <>
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="55%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#F8FAFC" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#1E3A8A" />
              <stop offset="55%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#38BDF8" />
            </>
          )}
        </linearGradient>

        <linearGradient id={lockGradId} x1="56" y1="74" x2="80" y2="34" gradientUnits="userSpaceOnUse">
          {isDark ? (
            <>
              <stop offset="0%" stopColor="#EA580C" />
              <stop offset="55%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#FBBF24" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#D97706" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#FACC15" />
            </>
          )}
        </linearGradient>
      </defs>

      {/* Outer Circuit "K" Silhouette */}
      <path
        d="M17 12 H37 V43 L66 12 H88 L50 51 L86 88 H63 L37 61 V88 H17 V12 Z"
        stroke={`url(#${kGradId})`}
        strokeWidth="5.2"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />

      {/* Internal Circuit Trace: Upper Left Stem + Node */}
      <path
        d="M27 42 V24"
        stroke={`url(#${kGradId})`}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle
        cx="27"
        cy="20"
        r="3.2"
        stroke={`url(#${kGradId})`}
        strokeWidth="2.4"
        fill="none"
      />

      {/* Left Mid External Circuit Pin + Node */}
      <path
        d="M17 44 H11"
        stroke={`url(#${kGradId})`}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle
        cx="8.5"
        cy="44"
        r="2.8"
        stroke={`url(#${kGradId})`}
        strokeWidth="2.3"
        fill="none"
      />

      {/* Internal Circuit Trace: Lower Left Stem + Node */}
      <path
        d="M27 88 V76"
        stroke={`url(#${kGradId})`}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle
        cx="27"
        cy="72"
        r="3.2"
        stroke={`url(#${kGradId})`}
        strokeWidth="2.4"
        fill="none"
      />

      {/* Internal Circuit Trace: Diagonal Upper Arm + Node */}
      <path
        d="M27 52 L66 23"
        stroke={`url(#${kGradId})`}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle
        cx="69"
        cy="21"
        r="3"
        stroke={`url(#${kGradId})`}
        strokeWidth="2.2"
        fill="none"
      />

      {/* Internal Circuit Trace: Diagonal Lower Leg + Node */}
      <path
        d="M44 59 L66 78"
        stroke={`url(#${kGradId})`}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle
        cx="69"
        cy="80"
        r="3"
        stroke={`url(#${kGradId})`}
        strokeWidth="2.2"
        fill="none"
      />

      {/* Unlocked Padlock Shackle */}
      <path
        d="M61 48 V41 C61 36.2 64.8 33 69 33 C72.6 33 75.5 35.2 76.4 38.5"
        stroke={`url(#${lockGradId})`}
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Padlock Body */}
      <rect
        x="57"
        y="48"
        width="24"
        height="21"
        rx="5"
        fill={`url(#${lockGradId})`}
      />

      {/* Keyhole */}
      <circle
        cx="69"
        cy="56.5"
        r="2.4"
        fill={isDark ? '#0F172A' : '#FFFFFF'}
      />
      <path
        d="M67.8 58 L70.2 58 L70.7 63.5 H67.3 Z"
        fill={isDark ? '#0F172A' : '#FFFFFF'}
      />
    </svg>
  );
};

export const Kop46Monogram: React.FC<Kop46MonogramProps> = ({
  className = 'w-10 h-10',
  variant = 'auto',
}) => {
  const uid = useId().replace(/:/g, '');

  if (variant === 'light') {
    return <MonogramSvg mode="light" className={className} uid={uid} />;
  }

  if (variant === 'dark') {
    return <MonogramSvg mode="dark" className={className} uid={uid} />;
  }

  return (
    <>
      <MonogramSvg mode="light" className={`${className} block dark:hidden`} uid={uid} />
      <MonogramSvg mode="dark" className={`${className} hidden dark:block`} uid={uid} />
    </>
  );
};

interface Kop46FullLogoProps {
  className?: string;
  containerClassName?: string;
}

export const Kop46FullLogo: React.FC<Kop46FullLogoProps> = ({
  className = 'h-20 sm:h-24 w-auto object-contain',
  containerClassName = 'inline-flex items-center justify-center rounded-2xl bg-white px-4 py-2.5 border border-slate-200/80 shadow-sm',
}) => {
  return (
    <div className={containerClassName}>
      <img
        src={KOP46_LOGO_PATH}
        alt="Koperasi 46 – SMKN 46 Jakarta"
        className={className}
      />
    </div>
  );
};
