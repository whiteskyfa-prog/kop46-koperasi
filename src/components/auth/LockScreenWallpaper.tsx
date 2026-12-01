import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Unlock } from 'lucide-react';
import { Kop46Monogram } from '../common/Kop46Logo';
import { useApp } from '../../context/AppContext';
import { SafeImage } from '../common/SafeImage';

interface LockScreenWallpaperProps {
  onUnlockComplete: () => void;
}

const STAR_ROWS = 8;
const STAR_COLS = 10;

const PASTEL_STAR_COLORS = [
  'text-sky-400',
  'text-violet-400',
  'text-pink-400',
  'text-amber-400',
  'text-teal-400',
];

const STAR_MOTION_CLASSES = [
  'animate-pulse',
  'animate-kop-float-1',
  'animate-pulse',
  'animate-kop-float-2',
  'animate-kop-float-3',
  'animate-pulse',
  'animate-kop-float-4',
  'animate-kop-float-5',
];

export const LockScreenWallpaper: React.FC<LockScreenWallpaperProps> = ({
  onUnlockComplete,
}) => {
  const { headerConfig } = useApp();
  const [now, setNow] = useState<Date>(() => new Date());
  const [isUnlocking, setIsUnlocking] = useState<boolean>(false);
  const unlockTimerRef = useRef<number | null>(null);

  // Real-time digital clock & date ticker
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    return () => {
      if (unlockTimerRef.current !== null) {
        window.clearTimeout(unlockTimerRef.current);
      }
    };
  }, []);

  const triggerUnlock = useCallback(() => {
    if (isUnlocking) return;
    setIsUnlocking(true);
    unlockTimerRef.current = window.setTimeout(() => {
      onUnlockComplete();
    }, 180);
  }, [isUnlocking, onUnlockComplete]);

  // Keyboard support: Enter or Space unlocks the screen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        triggerUnlock();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [triggerUnlock]);

  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const timeText = `${hours}:${minutes}`;

  const indonesianDateText = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={triggerUnlock}
      aria-label="Klik di mana saja atau tekan Enter/Spasi untuk membuka halaman Login Kop46"
      className={`fixed inset-0 z-50 h-dvh w-screen overflow-hidden select-none cursor-pointer flex flex-col items-center justify-between px-6 py-10 sm:py-14 bg-[#FAFAFF] text-slate-800 focus:outline-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        isUnlocking
          ? '-translate-y-full opacity-0 scale-[1.02] pointer-events-none'
          : 'translate-y-0 opacity-100 scale-100'
      }`}
    >
      {/* Background Layer 1: Bright White + Soft Pastel Mesh Gradient (Sky Blue, Lavender, Blush Pink/Peach, Soft Mint) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_12%_14%,_#E0F2FE_0%,_transparent_54%),radial-gradient(ellipse_at_88%_16%,_#EDE9FE_0%,_transparent_52%),radial-gradient(ellipse_at_85%_82%,_#FCE7F3_0%,_transparent_54%),radial-gradient(ellipse_at_15%_86%,_#ECFDF5_0%,_transparent_50%),radial-gradient(circle_at_50%_52%,_#FFEDD5_0%,_transparent_48%),linear-gradient(160deg,_#FFFFFF_0%,_#FAFAFF_50%,_#F8FAFC_100%)]"
      />

      {/* Background Layer 2: Soft Pastel Glowing Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-20 w-[26rem] h-[26rem] rounded-full bg-[#E0F2FE]/80 blur-3xl animate-kop-float-3 motion-reduce:animate-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 -right-24 w-[24rem] h-[24rem] rounded-full bg-[#EDE9FE]/80 blur-3xl animate-kop-float-2 motion-reduce:animate-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/4 w-[28rem] h-[28rem] rounded-full bg-[#FCE7F3]/75 blur-3xl animate-kop-float-1 motion-reduce:animate-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1/4 right-1/3 w-[22rem] h-[22rem] rounded-full bg-[#ECFDF5]/80 blur-3xl animate-kop-float-4 motion-reduce:animate-none"
      />

      {/* Background Layer 3: Seamless Aligned Star Rows Pattern (Top to Bottom) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <defs>
          <pattern
            id="kop46-pastel-star-rows"
            width="128"
            height="112"
            patternUnits="userSpaceOnUse"
          >
            {/* Row 1 */}
            {/* 4-point sparkle (Sky Blue) */}
            <path
              d="M24 12 L27 21 L36 24 L27 27 L24 36 L21 27 L12 24 L21 21 Z"
              fill="#38BDF8"
              fillOpacity="0.30"
            />
            {/* 5-point star (Lavender) */}
            <path
              d="M88 14 L90.8 20.4 L97.6 21 L92.4 25.5 L94 32.2 L88 28.6 L82 32.2 L83.6 25.5 L78.4 21 L85.2 20.4 Z"
              fill="#A78BFA"
              fillOpacity="0.28"
            />

            {/* Row 2 (Staggered diagonal alignment) */}
            {/* 5-point star (Blush Pink) */}
            <path
              d="M56 64 L58.6 69.8 L64.8 70.4 L60.1 74.5 L61.5 80.6 L56 77.3 L50.5 80.6 L51.9 74.5 L47.2 70.4 L53.4 69.8 Z"
              fill="#F472B6"
              fillOpacity="0.30"
            />
            {/* 4-point sparkle (Soft Pastel Gold) */}
            <path
              d="M114 62 L116.4 69.6 L124 72 L116.4 74.4 L114 82 L111.6 74.4 L104 72 L111.6 69.6 Z"
              fill="#FBBF24"
              fillOpacity="0.34"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#kop46-pastel-star-rows)" />
      </svg>

      {/* Background Layer 4: Full-Screen Lined-Up Twinkling & Floating Pastel Stars Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid grid-rows-8 gap-y-2 py-4 px-3 sm:px-6 overflow-hidden"
      >
        {Array.from({ length: STAR_ROWS }).map((_, rowIdx) => {
          const isStaggeredRow = rowIdx % 2 === 1;
          return (
            <div
              key={`star-row-${rowIdx}`}
              className={`grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 items-center justify-items-center ${
                isStaggeredRow ? 'translate-x-4 sm:translate-x-7' : '-translate-x-2'
              }`}
            >
              {Array.from({ length: STAR_COLS }).map((__, colIdx) => {
                const index = rowIdx * STAR_COLS + colIdx;
                const colorClass = PASTEL_STAR_COLORS[index % PASTEL_STAR_COLORS.length];
                const motionClass = STAR_MOTION_CLASSES[index % STAR_MOTION_CLASSES.length];
                const isFourPoint = (rowIdx + colIdx) % 2 === 0;
                const sizeClass =
                  index % 3 === 0
                    ? 'w-5 h-5 sm:w-6 sm:h-6'
                    : index % 3 === 1
                    ? 'w-4 h-4 sm:w-5 sm:h-5'
                    : 'w-3.5 h-3.5 sm:w-4 sm:h-4';
                const opacityClass =
                  index % 3 === 0
                    ? 'opacity-40'
                    : index % 3 === 1
                    ? 'opacity-30'
                    : 'opacity-45';
                const responsiveVisibility =
                  colIdx >= 8
                    ? 'hidden md:block'
                    : colIdx >= 6
                    ? 'hidden sm:block'
                    : '';

                return (
                  <div
                    key={`star-${rowIdx}-${colIdx}`}
                    className={`${responsiveVisibility} ${colorClass} ${opacityClass} ${motionClass} motion-reduce:animate-none`}
                  >
                    {isFourPoint ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className={sizeClass}
                      >
                        <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className={sizeClass}
                      >
                        <path d="M12 2.5L14.85 8.55L21.5 9.4L16.65 14L17.9 20.6L12 17.35L6.1 20.6L7.35 14L2.5 9.4L9.15 8.55L12 2.5Z" />
                      </svg>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* TOP SECTION: Digital Clock (HH:MM) + Full Indonesian Date */}
      <div className="relative z-10 flex flex-col items-center text-center pt-2 sm:pt-4">
        <time
          dateTime={now.toISOString()}
          className="text-[4.5rem] sm:text-[6.25rem] md:text-[7rem] font-extrabold tracking-tight leading-none tabular-nums text-[#1E293B] drop-shadow-[0_6px_18px_rgba(255,255,255,0.9)]"
        >
          {timeText}
        </time>
        <p className="mt-2.5 text-sm sm:text-lg font-bold tracking-wide text-[#312E81]">
          {indonesianDateText}
        </p>
      </div>

      {/* CENTER SECTION: White Frosted Glass Kop46 Branding Card */}
      <div className="relative z-10 w-full max-w-md px-2 my-auto">
        <div className="relative rounded-3xl bg-white/70 backdrop-blur-md border border-white shadow-[0_20px_60px_rgba(49,46,129,0.10)] px-7 py-8 sm:px-10 sm:py-9 text-center flex flex-col items-center gap-4">
          <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl bg-gradient-to-br from-[#E0F2FE]/80 via-white to-[#EDE9FE]/80 border border-white shadow-sm flex items-center justify-center p-3">
            {headerConfig?.logoUrl ? (
              <SafeImage
                src={headerConfig.logoUrl}
                alt="Logo Kop46"
                type="logo"
                className="w-full h-full object-contain rounded-xl"
              />
            ) : (
              <Kop46Monogram variant="light" className="w-13 h-13 sm:w-14 sm:h-14" />
            )}
          </div>

          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1E293B] text-balance">
              Kop46 • Sistem Koperasi Sekolah
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-slate-600 leading-relaxed">
              Melayani Kebutuhan Sekolah dengan Rapi dan Transparan
            </p>
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: Interactive Unlock Prompt */}
      <div className="relative z-10 flex flex-col items-center gap-2.5 pb-2 sm:pb-3 text-center">
        <div className="w-11 h-11 rounded-full bg-white/80 backdrop-blur-md border border-white shadow-md shadow-indigo-950/10 flex items-center justify-center">
          <Unlock className="w-5 h-5 text-[#312E81]" />
        </div>
        <p className="text-sm sm:text-base font-extrabold tracking-wide text-[#1E293B] animate-pulse motion-reduce:animate-none">
          Klik di mana saja untuk membuka
        </p>
        <p className="text-[11px] font-semibold text-slate-600">
          Ketuk layar atau tekan Enter / Spasi
        </p>
      </div>
    </div>
  );
};
