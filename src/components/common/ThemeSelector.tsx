import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { Sun, Moon, Palette } from 'lucide-react';

export const ThemeSelector: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { mode, toggleMode, openThemeModal, currentTheme, currentPrimaryColor } = useTheme();

  return (
    <div className="relative inline-flex items-center gap-1.5">
      {/* Quick Light / Dark Mode Toggle */}
      <button
        onClick={toggleMode}
        className="touch-target p-2 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/90 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/60 transition active:scale-95 cursor-pointer flex items-center justify-center shadow-xs"
        title={`Beralih ke mode ${mode === 'light' ? 'Gelap (Dark Mode)' : 'Terang (Light Mode)'}`}
        aria-label="Toggle Dark/Light Mode"
      >
        {mode === 'light' ? (
          <Moon className="w-4 h-4 text-indigo-600" />
        ) : (
          <Sun className="w-4 h-4 text-amber-400" />
        )}
      </button>

      {/* Modal Palette Switcher Button (Ikon Palet Warna 🎨) */}
      <button
        onClick={openThemeModal}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-slate-700 dark:text-slate-200 hover:text-primary dark:hover:text-primary bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 transition hover:scale-105 active:scale-95 group shadow-2xs cursor-pointer"
        title={`Pilih Tema Estetik Kop46 (Aktif: ${currentTheme.name})`}
        aria-label="Pilih Tema Estetik Kop46"
      >
        <Palette className="w-4 h-4 text-primary group-hover:rotate-12 transition-transform duration-300" />
        
        <div className="flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 shadow-xs transition-colors duration-300"
            style={{ backgroundColor: currentPrimaryColor }}
          />
          <span className="hidden xl:inline text-xs font-semibold max-w-[110px] truncate">
            {currentTheme.name}
          </span>
        </div>
      </button>
    </div>
  );
};
