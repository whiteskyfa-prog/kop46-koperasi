import React, { useState, useEffect, useRef } from 'react';

interface MinimalEasterEggAvatarProps {
  className?: string;
}

export const MinimalEasterEggAvatar: React.FC<MinimalEasterEggAvatarProps> = ({ className = '' }) => {
  const [revealed, setRevealed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!revealed) return;

    const handleOutsidePointer = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setRevealed(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointer);
    return () => document.removeEventListener('pointerdown', handleOutsidePointer);
  }, [revealed]);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setRevealed(true)}
      onMouseLeave={() => setRevealed(false)}
      onTouchStart={() => setRevealed((prev) => !prev)}
      onClick={(e) => {
        // Allow keyboard / non-touch tap toggle without double-toggling on touch
        if (e.detail === 0) {
          setRevealed((prev) => !prev);
        }
      }}
      className={`group relative inline-flex items-center justify-center w-11 h-11 select-none cursor-pointer touch-manipulation ${className}`}
      aria-label="Profil"
      tabIndex={0}
      onFocus={() => setRevealed(true)}
      onBlur={() => setRevealed(false)}
    >
      {/* Titik kecil samar saat diam */}
      <span
        className={`w-2 h-2 rounded-full bg-slate-400/35 dark:bg-slate-500/35 transition-all duration-300 ${
          revealed
            ? 'opacity-0 scale-0'
            : 'opacity-100 scale-100 group-hover:opacity-0 group-hover:scale-0'
        }`}
      />

      {/* Foto profil bulat kecil saat hover / disentuh (tanpa teks nama) */}
      <div
        className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ease-out pointer-events-none ${
          revealed
            ? 'opacity-100 scale-100'
            : 'opacity-0 scale-50 group-hover:opacity-100 group-hover:scale-100'
        }`}
      >
        <div className="w-11 h-11 rounded-full overflow-hidden bg-white shadow-lg ring-2 ring-white/90 dark:ring-slate-700/90">
          <img
            src="/assets/aistudio/Desain_tanpa_judul_9eea6a07.png"
            alt=""
            draggable={false}
            className="w-full h-full object-cover object-[50%_46%] scale-[1.8]"
          />
        </div>
      </div>
    </div>
  );
};
