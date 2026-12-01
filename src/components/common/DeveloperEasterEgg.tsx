import React, { useState, useEffect, useRef } from 'react';

interface DeveloperEasterEggProps {
  className?: string;
}

export const DeveloperEasterEgg: React.FC<DeveloperEasterEggProps> = ({ className = '' }) => {
  const [isRevealed, setIsRevealed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isRevealed) return;

    const handleOutsidePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsRevealed(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
    };
  }, [isRevealed]);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsRevealed(true)}
      onMouseLeave={() => setIsRevealed(false)}
      onClick={(e) => {
        e.stopPropagation();
        setIsRevealed((prev) => !prev);
      }}
      role="button"
      tabIndex={0}
      aria-label="Easter egg"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setIsRevealed((prev) => !prev);
        } else if (e.key === 'Escape') {
          setIsRevealed(false);
        }
      }}
      className={`relative w-12 h-12 flex items-center justify-center cursor-pointer select-none focus:outline-hidden ${className}`}
    >
      {/* Faint subtle dot trigger at rest */}
      <span
        className={`w-2 h-2 rounded-full bg-slate-400/35 dark:bg-slate-500/35 ring-1 ring-slate-400/20 dark:ring-slate-500/20 transition-all duration-300 ${
          isRevealed ? 'opacity-0 scale-50' : 'opacity-100 scale-100 hover:bg-slate-400/50'
        }`}
      />

      {/* Round photo only (no text, label, or caption) */}
      <img
        src="/developer.jpg"
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`absolute inset-0 w-12 h-12 rounded-full object-cover object-top shadow-lg border-2 border-white dark:border-slate-700 bg-white transition-all duration-300 ease-out ${
          isRevealed
            ? 'opacity-100 scale-100 pointer-events-auto'
            : 'opacity-0 scale-75 pointer-events-none'
        }`}
      />
    </div>
  );
};
