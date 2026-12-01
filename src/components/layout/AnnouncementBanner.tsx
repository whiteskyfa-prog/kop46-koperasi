import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Megaphone, X, Bell } from 'lucide-react';

export const AnnouncementBanner: React.FC = () => {
  const { headerConfig } = useApp();
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    return sessionStorage.getItem('kop46_announcement_dismissed') === 'true';
  });

  // If announcement text changes, un-dismiss so user sees new announcements
  useEffect(() => {
    sessionStorage.removeItem('kop46_announcement_dismissed');
    setIsDismissed(false);
  }, [headerConfig.announcementText]);

  if (!headerConfig.showAnnouncement || !headerConfig.announcementText || isDismissed) {
    return null;
  }

  const handleDismiss = () => {
    setIsDismissed(true);
    sessionStorage.setItem('kop46_announcement_dismissed', 'true');
  };

  return (
    <div className="relative z-40 w-full bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 text-white shadow-xs border-b border-amber-600/30">
      <div className="relative flex items-center gap-2 pl-3 pr-10 py-1.5 sm:py-2 text-xs font-medium overflow-hidden">
        {/* Left Badge: Static icon & label */}
        <div className="flex items-center gap-1.5 pl-1.5 pr-2.5 bg-amber-700/60 backdrop-blur-xs rounded-lg py-0.5 shrink-0 z-10 shadow-xs border border-amber-400/30">
          <Megaphone className="w-3.5 h-3.5 text-amber-200 animate-pulse shrink-0" />
          <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-amber-100 whitespace-nowrap">
            Pengumuman
          </span>
        </div>

        {/* Marquee Content */}
        <div className="flex-1 min-w-0 overflow-hidden relative cursor-default select-none py-0.5 pr-2">
          <div className="animate-marquee flex items-center gap-12 font-medium tracking-wide text-xs sm:text-[13px] text-white">
            <span className="flex items-center gap-2">
              {headerConfig.announcementText}
            </span>
            <span className="text-amber-200 font-bold opacity-60">•</span>
            <span className="flex items-center gap-2">
              {headerConfig.announcementText}
            </span>
            <span className="text-amber-200 font-bold opacity-60">•</span>
            <span className="flex items-center gap-2">
              {headerConfig.announcementText}
            </span>
          </div>
        </div>

        {/* Dismiss Button */}
        <button
          onClick={handleDismiss}
          className="absolute right-2 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-lg bg-amber-700/80 hover:bg-amber-800 text-amber-100 hover:text-white transition active:scale-95 flex items-center justify-center border border-amber-400/20 w-7 h-7 shrink-0"
          title="Tutup banner pengumuman untuk sesi ini"
          aria-label="Tutup Pengumuman"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
