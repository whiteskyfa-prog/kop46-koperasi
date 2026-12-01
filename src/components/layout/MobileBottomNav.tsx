import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import {
  Home,
  ShoppingBag,
  ShoppingCart,
  User,
  X,
  QrCode,
  LogOut,
  Sparkles,
  ChevronRight,
  Receipt,
} from 'lucide-react';
import { SafeImage } from '../common/SafeImage';
import { HelpCenterModal } from '../common/HelpCenterModal';

interface MobileBottomNavProps {
  currentTab: string;
  onSelectTab: (tabId: string) => void;
  cartCount?: number;
  onOpenCart?: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentTab,
  onSelectTab,
  cartCount = 0,
  onOpenCart,
}) => {
  const { currentUser, logout } = useAuth();
  const { addToast } = useApp();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const handleTabClick = (tabId: string) => {
    if (tabId === 'cart') {
      if (onOpenCart) {
        onOpenCart();
      } else {
        onSelectTab('catalog');
      }
      return;
    }
    if (tabId === 'profile') {
      setShowProfileModal(true);
      return;
    }
    onSelectTab(tabId);
  };

  const navItems = [
    {
      id: 'dashboard',
      label: 'Beranda',
      icon: Home,
      isActive: currentTab === 'dashboard',
    },
    {
      id: 'catalog',
      label: 'Katalog',
      icon: ShoppingBag,
      isActive: currentTab === 'catalog',
    },
    {
      id: 'cart',
      label: 'Keranjang',
      icon: ShoppingCart,
      badge: cartCount > 0 ? cartCount : undefined,
      isActive: false, // Cart opens modal/drawer or jumps to catalog
    },
    {
      id: 'pickup-pass',
      label: 'Pesanan',
      icon: QrCode,
      isActive: currentTab === 'pickup-pass',
    },
    {
      id: 'profile',
      label: 'Profil',
      icon: User,
      isActive: showProfileModal,
    },
  ];

  return (
    <>
      {/* Mobile Bottom Floating Navigation Bar */}
      <nav
        aria-label="Navigasi Bawah Siswa"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200/90 dark:border-slate-800 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] dark:shadow-[0_-8px_24px_rgba(0,0,0,0.4)] pb-safe transition-all"
      >
        <div className="flex items-center justify-around px-2 py-1.5 max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.isActive;

            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={`touch-target flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-2xl transition-all duration-200 relative group active:scale-90 ${
                  active
                    ? 'text-primary'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {/* Active Indicator Top Pill */}
                {active && (
                  <span className="absolute -top-1.5 w-7 h-1 rounded-full bg-primary shadow-xs transition-all animate-in fade-in" />
                )}

                {/* Icon Container with Badge */}
                <div className="relative flex items-center justify-center w-7 h-7">
                  <Icon
                    className={`w-5 h-5 transition-transform duration-200 ${
                      active ? 'scale-110 stroke-[2.4]' : 'scale-100 stroke-[1.8]'
                    }`}
                  />

                  {/* Quantity Badge */}
                  {item.badge !== undefined && (
                    <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-xs animate-pulse">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </div>

                {/* Text Label */}
                <span
                  className={`text-[10px] font-bold tracking-tight mt-0.5 leading-none transition-all ${
                    active ? 'font-black text-primary' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Interactive Mobile Profile Sheet / Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in">
          <div
            className="w-full sm:max-w-md min-w-0 bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xl flex flex-col max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-2rem)] overflow-hidden animate-in slide-in-from-bottom duration-200"
            role="dialog"
            aria-modal="true"
          >
            {/* Header / Grab Bar */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Profil Akun Siswa / Pembeli
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Kop46 SMKN 46 Jakarta
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowProfileModal(false)}
                className="touch-target p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
              {/* User Identity Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-indigo-50/30 dark:from-slate-800/80 dark:to-indigo-950/20 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-3.5">
                <SafeImage
                  src={currentUser?.avatarUrl}
                  alt={currentUser?.fullName || 'Avatar Siswa'}
                  type="avatar"
                  className="w-14 h-14 rounded-2xl object-cover ring-2 ring-primary/30 shrink-0 shadow-xs"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {currentUser?.fullName}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono">
                    @{currentUser?.username}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                      Pembeli (Siswa)
                    </span>
                    {currentUser?.nisn && (
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        NISN: {currentUser.nisn}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Navigation Shortcuts for Pembeli */}
              <div className="space-y-1.5">
                <button
                  onClick={() => {
                    setShowProfileModal(false);
                    onSelectTab('catalog');
                  }}
                  className="touch-target w-full flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/60 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                    <span>Katalog Belanja & Pre-Order</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>

                <button
                  onClick={() => {
                    setShowProfileModal(false);
                    onSelectTab('pickup-pass');
                  }}
                  className="touch-target w-full flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/60 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <span>Riwayat Pesanan, QR Pass & Struk Digital</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>

                <button
                  onClick={() => {
                    setShowProfileModal(false);
                    setShowHelpModal(true);
                  }}
                  className="touch-target w-full flex items-center justify-between p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/60 text-xs font-bold text-emerald-800 dark:text-emerald-200 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <span>❓ Panduan & Bantuan (CS WhatsApp)</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-emerald-500" />
                </button>
              </div>
            </div>

            {/* Pinned Footer with Logout */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 shrink-0 flex items-center gap-3">
              <button
                onClick={() => {
                  setShowProfileModal(false);
                  logout();
                  addToast({
                    type: 'info',
                    title: 'Sesi Diakhiri',
                    message: 'Sampai jumpa kembali di Kop46 SMKN 46!',
                  });
                }}
                className="touch-target flex-1 py-2.5 px-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-900/50 font-bold text-xs flex items-center justify-center gap-2 transition active:scale-95"
              >
                <LogOut className="w-4 h-4" />
                <span>Ganti Akun (Logout)</span>
              </button>
              <button
                onClick={() => setShowProfileModal(false)}
                className="touch-target py-2.5 px-5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-300 dark:hover:bg-slate-700 transition"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help & WhatsApp CS Modal */}
      <HelpCenterModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
      />
    </>
  );
};
