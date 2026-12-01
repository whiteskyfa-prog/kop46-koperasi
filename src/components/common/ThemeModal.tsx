import React, { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useApp } from '../../context/AppContext';
import { ThemePreset } from '../../types';
import { ThemeScope } from '../../utils/themePresets';
import {
  Palette,
  X,
  Check,
  Sparkles,
  Sun,
  Moon,
  Layers,
  Orbit,
  Globe,
  RotateCcw,
  Lock,
  Shield,
  Store,
  GraduationCap,
  Crown,
} from 'lucide-react';
import { Kop46Monogram } from './Kop46Logo';

const SCOPE_LABELS: Record<ThemeScope, string> = {
  login: 'Halaman Login (Global Default)',
  pembeli: 'Role Pembeli',
  kasir: 'Role Kasir',
  admin: 'Role Admin',
  kepsek: 'Role Kepala Sekolah',
};

const SCOPE_BADGE_ICONS: Record<ThemeScope, React.ComponentType<{ className?: string }>> = {
  login: Lock,
  pembeli: GraduationCap,
  kasir: Store,
  admin: Shield,
  kepsek: Crown,
};

export const ThemeModal: React.FC = () => {
  const {
    mode,
    currentTheme,
    activeScope,
    hasRoleOverride,
    setThemeById,
    resetRoleOverride,
    isThemeModalOpen,
    closeThemeModal,
    availableThemes,
  } = useTheme();
  const { addToast } = useApp();
  const [filterTab, setFilterTab] = useState<'all' | 'role' | 'light' | 'dark'>('all');

  if (!isThemeModalOpen) return null;

  const ScopeIcon = SCOPE_BADGE_ICONS[activeScope] || Globe;

  const isPresetRecommendedForScope = (preset: ThemePreset) => {
    if (activeScope === 'kepsek') {
      return preset.scope === 'admin' || preset.scope === 'kepsek';
    }
    return preset.scope === activeScope;
  };

  const handleSelectTheme = (theme: ThemePreset) => {
    setThemeById(theme.id);
    if (activeScope === 'login') {
      addToast({
        type: 'success',
        title: 'Tema Global Default Diperbarui!',
        message: `Tema "${theme.name}" (${theme.mode === 'dark' ? 'Gelap' : 'Terang'}) diterapkan ke halaman Login & semua role yang belum diatur khusus.`,
      });
    } else {
      addToast({
        type: 'success',
        title: `Tema Khusus ${SCOPE_LABELS[activeScope]} Disimpan!`,
        message: `Tema "${theme.name}" (${theme.mode === 'dark' ? 'Gelap' : 'Terang'}) menetap khusus untuk ${SCOPE_LABELS[activeScope]} tanpa mengubah tema Login atau role lain.`,
      });
    }
  };

  const handleResetToGlobal = () => {
    resetRoleOverride();
    addToast({
      type: 'info',
      title: 'Kembali Mengikuti Tema Global',
      message: `${SCOPE_LABELS[activeScope]} sekarang otomatis mengikuti tema global dari halaman Login.`,
    });
  };

  const roleSpecificCount = availableThemes.filter(isPresetRecommendedForScope).length;

  const filteredThemes = availableThemes.filter((t) => {
    if (filterTab === 'role') return isPresetRecommendedForScope(t);
    if (filterTab === 'light') return t.mode === 'light';
    if (filterTab === 'dark') return t.mode === 'dark';
    return true;
  });

  return (
    /* 1. OVERLAY PEMBUNGKUS UTAMA: RESPONSIF & AMAN DARI TERPOTONG DI SISI KANAN */
    <div className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-2xl flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      {/* Click outside backdrop overlay listener */}
      <div className="absolute inset-0 -z-10" onClick={closeThemeModal} />

      {/* KOTAK MODAL UTAMA */}
      <div className="relative max-w-4xl w-[95vw] mx-auto max-h-[90vh] rounded-3xl overflow-hidden shadow-2xl border border-white/20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl flex flex-col transition-all duration-300">
        {/* HEADER MODAL */}
        <div className="p-4 sm:p-6 border-b border-slate-200/80 dark:border-slate-800 flex items-start sm:items-center justify-between gap-3 shrink-0 bg-slate-50/70 dark:bg-slate-800/40">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 text-white flex items-center justify-center shadow-lg shadow-purple-500/25 shrink-0">
              <Palette className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Pengaturan Tampilan &amp; Tema Kop46
                </h2>
                {/* Active Theme Status Badge */}
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-primary-light text-primary border border-primary/20 shadow-xs max-w-full truncate">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    Aktif: {currentTheme.name} ({mode === 'dark' ? 'Gelap' : 'Terang'})
                  </span>
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {activeScope === 'login'
                  ? 'Tema yang dipilih di sini menjadi tema utama untuk halaman Login dan semua akun yang belum diatur khusus.'
                  : `Perubahan tema pada ${SCOPE_LABELS[activeScope]} hanya berlaku untuk peran ini tanpa mengubah halaman Login atau peran lain.`}
              </p>
            </div>
          </div>

          {/* Tombol Tutup / Selesai */}
          <button
            type="button"
            onClick={closeThemeModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition active:scale-95 border border-slate-200/80 dark:border-slate-700 shrink-0"
            title="Tutup Modal"
          >
            <X className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Tutup</span>
          </button>
        </div>

        {/* SCOPE INHERITANCE / OVERRIDE BANNER & FILTER TABS */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-100/70 dark:bg-slate-800/60 border-b border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary text-white font-extrabold text-[10px] uppercase tracking-wider shadow-xs shrink-0">
              <ScopeIcon className="w-3 h-3 shrink-0" />
              <span>{SCOPE_LABELS[activeScope]}</span>
            </span>

            {activeScope === 'login' ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <Globe className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>Pewarisan Global Aktif</span>
              </span>
            ) : hasRoleOverride ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-bold">
                  Tema Khusus Role (Mandiri)
                </span>
                <button
                  type="button"
                  onClick={handleResetToGlobal}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-[10px] font-bold transition active:scale-95"
                  title="Hapus pengaturan khusus role ini agar kembali mengikuti Tema Global Login"
                >
                  <RotateCcw className="w-3 h-3 shrink-0" />
                  <span>Ikuti Tema Global</span>
                </button>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                <Globe className="w-3 h-3 shrink-0" />
                <span>Mengikuti Tema Global Login</span>
              </span>
            )}
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0">
            {[
              { id: 'all', label: `Semua (${availableThemes.length})` },
              { id: 'role', label: `Khusus Role (${roleSpecificCount})` },
              { id: 'light', label: '☀️ Terang' },
              { id: 'dark', label: '🌙 Gelap' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id as 'all' | 'role' | 'light' | 'dark')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  filterTab === tab.id
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* AREA LIST TEMA */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 custom-scrollbar space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredThemes.map((preset) => {
              const isActive = currentTheme.id === preset.id;
              const isDarkTheme = preset.mode === 'dark';
              const isGalaxy = preset.isGalaxy;
              const isFloating = preset.isFloating;
              const isForCurrentScope = isPresetRecommendedForScope(preset);

              return (
                <div
                  key={preset.id}
                  onClick={() => handleSelectTheme(preset)}
                  className={`group relative p-4 rounded-3xl border-2 cursor-pointer transition-all duration-300 flex flex-col justify-between space-y-3.5 min-w-0 ${
                    isActive
                      ? 'border-primary ring-3 ring-primary/25 shadow-xl bg-slate-50/90 dark:bg-slate-800/80'
                      : isGalaxy
                      ? 'border-purple-500/50 hover:border-purple-400 bg-gradient-to-b from-slate-900 to-purple-950 hover:shadow-purple-500/20 hover:shadow-xl text-white'
                      : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 bg-white dark:bg-slate-900/80 hover:shadow-lg'
                  }`}
                >
                  {/* Top Card Header */}
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-2xl sm:text-3xl shrink-0 group-hover:scale-110 transition-transform">
                          {preset.icon}
                        </span>
                        <div className="min-w-0">
                          <h3
                            className={`text-sm sm:text-base font-extrabold leading-tight truncate ${
                              isGalaxy && !isActive
                                ? 'text-white'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {preset.name}
                          </h3>
                          <span
                            className={`text-[10px] font-semibold block mt-0.5 truncate ${
                              isGalaxy && !isActive ? 'text-purple-200/80' : 'text-slate-400'
                            }`}
                          >
                            {preset.tagline}
                          </span>
                        </div>
                      </div>

                      {/* Status Badges */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-emerald-500 text-white shadow-xs">
                            <Check className="w-3 h-3" />
                            <span>Digunakan</span>
                          </span>
                        ) : isForCurrentScope ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                            Rekomendasi
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Tag Indicator Pills (Light / Dark / Galaxy / Animated / Floating) */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {/* Mode Badge */}
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          isDarkTheme
                            ? 'bg-slate-800 text-slate-200 border border-slate-700'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {isDarkTheme ? (
                          <>
                            <Moon className="w-3 h-3 text-cyan-400" />
                            <span>Gelap</span>
                          </>
                        ) : (
                          <>
                            <Sun className="w-3 h-3 text-amber-500" />
                            <span>Terang</span>
                          </>
                        )}
                      </span>

                      {/* Custom Tags */}
                      {preset.tags?.map((tag) => {
                        if (tag === 'Light' || tag === 'Dark' || tag === 'Terang' || tag === 'Gelap')
                          return null;
                        return (
                          <span
                            key={tag}
                            className={`px-1.5 py-0.5 rounded-md text-[9px] font-semibold border ${
                              isGalaxy && !isActive
                                ? 'bg-purple-900/50 text-purple-100 border-purple-700/60'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/60 dark:border-slate-700/60'
                            }`}
                          >
                            {tag}
                          </span>
                        );
                      })}
                    </div>

                    <p
                      className={`text-xs leading-relaxed pt-0.5 ${
                        isGalaxy && !isActive ? 'text-slate-200/80' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {preset.subtitle}
                    </p>
                  </div>

                  {/* VISUAL LIVE MINIATURE PREVIEW CARD */}
                  <div
                    className={`p-3 rounded-2xl border transition-all duration-300 space-y-2.5 shadow-inner ${
                      isFloating ? 'animate-floating-card' : ''
                    } ${isGalaxy ? 'animate-galaxy-glow' : ''}`}
                    style={{
                      backgroundColor: preset.colors.bg,
                      borderColor: preset.colors.border,
                      color: preset.colors.text,
                    }}
                  >
                    {/* Mini Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Kop46Monogram
                          variant={preset.mode === 'dark' ? 'dark' : 'light'}
                          className="w-4 h-4 shrink-0"
                        />
                        <span className="text-[10px] font-bold tracking-tight">Koperasi 46</span>
                      </div>
                      <div
                        className="px-1.5 py-0.5 rounded-md text-[9px] font-bold"
                        style={{
                          backgroundColor: preset.colors.primaryLight,
                          color: preset.colors.primary,
                        }}
                      >
                        {preset.mode === 'dark' ? 'Mode Gelap' : 'Mode Terang'}
                      </div>
                    </div>

                    {/* Mini Card & Balance Component */}
                    <div
                      className="p-2.5 rounded-xl border flex items-center justify-between backdrop-blur-xs"
                      style={{
                        backgroundColor: preset.colors.card,
                        borderColor: preset.colors.border,
                      }}
                    >
                      <div>
                        <span className="text-[9px] opacity-70 block leading-none">Saldo Digital</span>
                        <span className="text-xs font-black">Rp 85.000</span>
                      </div>
                      <div
                        className="px-2 py-1 rounded-lg text-[10px] font-bold text-white shadow-xs"
                        style={{ backgroundColor: preset.colors.primary }}
                      >
                        Aksi
                      </div>
                    </div>
                  </div>

                  {/* CARD BOTTOM: 3 COLOR DOTS PALETTE & ACTION BUTTON */}
                  <div
                    className={`pt-2 border-t flex items-center justify-between ${
                      isGalaxy && !isActive ? 'border-purple-800/60' : 'border-slate-100 dark:border-slate-800'
                    }`}
                  >
                    {/* 3 Bulatan Warna Utama (Primary, Accent, Background/Card) */}
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-semibold ${
                          isGalaxy && !isActive ? 'text-purple-200/80' : 'text-slate-400'
                        }`}
                      >
                        Palet:
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-4 h-4 rounded-full ring-2 ring-white dark:ring-slate-900 shadow-sm transition-transform hover:scale-125"
                          style={{ backgroundColor: preset.colors.primary }}
                          title={`Primary: ${preset.colors.primary}`}
                        />
                        <span
                          className="w-4 h-4 rounded-full ring-2 ring-white dark:ring-slate-900 shadow-sm transition-transform hover:scale-125"
                          style={{ backgroundColor: preset.colors.accent }}
                          title={`Accent: ${preset.colors.accent}`}
                        />
                        <span
                          className="w-4 h-4 rounded-full ring-2 ring-white dark:ring-slate-900 shadow-sm transition-transform hover:scale-125"
                          style={{ backgroundColor: preset.colors.card }}
                          title={`Card/Bg: ${preset.colors.card}`}
                        />
                      </div>
                    </div>

                    {/* Tombol Terapkan / Badge Digunakan */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectTheme(preset);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 shrink-0 ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-emerald-600/25'
                          : 'bg-primary text-white hover:bg-primary-hover active:scale-95 shadow-primary'
                      }`}
                    >
                      {isActive ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Digunakan</span>
                        </>
                      ) : (
                        <span>Terapkan</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* MODAL FOOTER NOTE */}
        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="truncate">
              Tema aktif ({SCOPE_LABELS[activeScope]}):{' '}
              <strong className="text-slate-900 dark:text-white font-bold">
                {currentTheme.name}
              </strong>{' '}
              ({mode === 'dark' ? 'Mode Gelap' : 'Mode Terang'})
            </span>
          </div>

          <button
            type="button"
            onClick={closeThemeModal}
            className="w-full sm:w-auto px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-bold text-xs transition active:scale-95 shrink-0"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};

export const ThemeSwitcherModal = ThemeModal;
