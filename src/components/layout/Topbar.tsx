import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { ThemeSelector } from '../common/ThemeSelector';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { HelpCenterModal } from '../common/HelpCenterModal';
import {
  Menu,
  RefreshCw,
  Shield,
  Store,
  GraduationCap,
  Crown,
  HelpCircle,
  AlertTriangle,
  X,
} from 'lucide-react';
import { normalizeTicketRole } from '../../context/AppContext';
import { SafeImage } from '../common/SafeImage';
import { Kop46Monogram } from '../common/Kop46Logo';
import { isTreasurerCashier } from '../../utils/safeDataUtils';

interface TopbarProps {
  onOpenMobile: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobile }) => {
  const { currentUser } = useAuth();
  const {
    resetToFactoryData,
    headerConfig,
    supportTickets,
    isQrisVoiceMuted,
    toggleQrisVoiceMute,
  } = useApp();
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showResetDemoModal, setShowResetDemoModal] = useState(false);

  const showVoiceToggle =
    currentUser?.role === 'ROLE_KASIR' ||
    currentUser?.role === 'ROLE_PEMBELI' ||
    currentUser?.role === 'ROLE_SISWA';

  const myCanonicalRole = normalizeTicketRole(currentUser?.role);
  const pendingTicketsCount = (supportTickets || []).filter(
    (t) =>
      t.status === 'WAITING' &&
      normalizeTicketRole(t.targetRole || 'ROLE_ADMIN') === myCanonicalRole &&
      t.senderId !== currentUser?.id
  ).length;

  const getRoleBadge = () => {
    if (!currentUser) return null;
    if (currentUser.role === 'ROLE_KEPSEK' || currentUser.role === 'ROLE_OWNER') {
      return {
        label: 'Kepala Sekolah',
        icon: Crown,
        color: 'bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border-amber-300 shadow-xs font-black',
      };
    }
    if (currentUser.role === 'ROLE_ADMIN') {
      return {
        label: 'Admin Koperasi',
        icon: Shield,
        color: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200',
      };
    }
    if (currentUser.role === 'ROLE_KASIR') {
      const isBendahara = isTreasurerCashier(currentUser);
      return {
        label: isBendahara ? 'Kasir & Bendahara' : 'Kasir Piket',
        icon: Store,
        color: isBendahara
          ? 'bg-gradient-to-r from-amber-100 via-yellow-50 to-emerald-100 text-amber-900 dark:from-amber-950/80 dark:to-emerald-950/80 dark:text-amber-200 border-amber-400 dark:border-amber-600 shadow-xs font-extrabold'
          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 font-bold',
      };
    }
    return {
      label: 'Pembeli (Siswa/Guru)',
      icon: GraduationCap,
      color: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-200',
    };
  };

  const roleInfo = getRoleBadge();
  const RoleIcon = roleInfo?.icon;

  const isCoopOpen = headerConfig?.coopStatus !== 'CLOSED';

  return (
    <header className="sticky top-0 z-30 w-full min-w-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-3 sm:px-4 lg:px-6 py-2.5 transition-all">
      <div className="w-full min-w-0 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        {/* Left section: mobile hamburger & Dynamic Header Branding (Logo, Name, Slogan) */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-[235px] sm:min-w-[270px] flex-1">
          <button
            onClick={onOpenMobile}
            className="touch-target p-2 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden transition shrink-0 flex items-center justify-center"
            aria-label="Buka Menu Navigasi"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Dynamic Logo */}
          <div className="shrink-0 flex items-center">
            {headerConfig?.logoUrl ? (
              <SafeImage
                src={headerConfig.logoUrl}
                alt={headerConfig.coopName}
                type="logo"
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl object-contain bg-white dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700 shadow-xs"
              />
            ) : (
              <Kop46Monogram className="w-8 h-8 sm:w-10 sm:h-10 shrink-0" />
            )}
          </div>

          {/* Dynamic Name & Slogan */}
          <div className="flex flex-col min-w-0 flex-1 justify-center">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-extrabold text-xs sm:text-sm md:text-base tracking-tight text-slate-900 dark:text-white truncate min-w-0">
                <span className="sm:hidden">{headerConfig?.coopName?.split(' - ')[0] || 'Kop46'}</span>
                <span className="hidden sm:inline">{headerConfig?.coopName || 'Kop46 - Koperasi SMKN 46 Jakarta'}</span>
              </span>

              {/* Dynamic Status Badge (Koperasi Buka / Tutup) */}
              <div className="shrink-0">
                {isCoopOpen ? (
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-[10px] sm:text-[11px] font-bold shadow-xs whitespace-nowrap shrink-0"
                    title="Loket Koperasi Buka"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    <span>BUKA</span>
                  </span>
                ) : (
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 text-[10px] sm:text-[11px] font-bold shadow-xs whitespace-nowrap shrink-0"
                    title="Loket Koperasi Tutup"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                    <span>TUTUP</span>
                  </span>
                )}
              </div>
            </div>

            <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 truncate hidden sm:block">
              {headerConfig?.slogan || 'Sistem Koperasi Sekolah Modern & Transparan'}
            </span>
          </div>
        </div>

        {/* Right Section: Role Info, Help, Reset, PWA, Voice, Theme Switcher */}
        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0 max-w-full">
          {/* Active Role Badge */}
          {currentUser && roleInfo && (
            currentUser.role === 'ROLE_KASIR' ? (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[10px] sm:text-xs whitespace-nowrap shrink-0 ${roleInfo.color}`}
              >
                <span>{roleInfo.label}</span>
              </span>
            ) : (
              <div className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0">
                {RoleIcon && <RoleIcon className="w-3.5 h-3.5 text-primary shrink-0" />}
                <span>{roleInfo.label}</span>
              </div>
            )
          )}

          {/* Help Center Cross-Role Inbox & Send */}
          <button
            type="button"
            onClick={() => setShowHelpModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold transition active:scale-95 whitespace-nowrap shrink-0"
            title="Pusat Bantuan Lintas Role (Kotak Masuk & Kirim Bantuan)"
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">Bantuan</span>
            {pendingTicketsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black leading-none shrink-0">
                {pendingTicketsCount}
              </span>
            )}
          </button>

          {/* Reset Data Demo button (Khusus Role Admin dengan Konfirmasi) */}
          {currentUser?.role === 'ROLE_ADMIN' && (
            <button
              type="button"
              onClick={() => setShowResetDemoModal(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
              title="Kembalikan seluruh data produk, stok, kas, dan transaksi ke data awal demo"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Reset Data Demo</span>
              <span className="sm:hidden">Reset</span>
            </button>
          )}

          {/* PWA Install Button */}
          <div className="shrink-0">
            <PWAInstallButton compact />
          </div>

          {/* Transaction Voice Notification Mute/Unmute Toggle (Khusus Kasir & Pembeli) */}
          {showVoiceToggle && (
            <button
              type="button"
              onClick={toggleQrisVoiceMute}
              className={`p-2 rounded-xl border text-sm leading-none transition active:scale-95 shrink-0 ${
                isQrisVoiceMuted
                  ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
              }`}
              title={
                isQrisVoiceMuted
                  ? 'Suara Notifikasi Transaksi Dimatikan (Klik untuk Nyalakan 🔊)'
                  : 'Suara Notifikasi Transaksi Aktif (Klik untuk Matikan 🔇)'
              }
              aria-label={
                isQrisVoiceMuted
                  ? 'Nyalakan suara notifikasi transaksi'
                  : 'Matikan suara notifikasi transaksi'
              }
            >
              <span aria-hidden="true">{isQrisVoiceMuted ? '🔇' : '🔊'}</span>
            </button>
          )}

          {/* Theme & Accent Selector */}
          <div className="shrink-0">
            <ThemeSelector />
          </div>
        </div>
      </div>

      {/* Pusat Bantuan Modal */}
      <HelpCenterModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
      />

      {/* Modal Konfirmasi Reset Data Demo (Admin Only) */}
      {showResetDemoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-150">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    🔄 Reset Data Demo Kop46?
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Pemulihan Kondisi Awal Presentasi
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResetDemoModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              Tindakan ini akan mengembalikan seluruh data <strong>produk, stok gudang, saldo kas, pesanan, dan riwayat transaksi</strong> ke data awal default dalam 1 klik.
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowResetDemoModal(false)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  resetToFactoryData();
                  setShowResetDemoModal(false);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Ya, Reset Data Demo</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
