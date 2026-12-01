import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  ShoppingCart,
  WalletCards,
  QrCode,
  Package,
  ScrollText,
  FileSpreadsheet,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ShoppingBag,
  ShieldCheck,
  CheckCircle2,
  Users,
  Crown,
  X,
} from 'lucide-react';
import { SafeImage } from '../common/SafeImage';
import { Kop46Monogram } from '../common/Kop46Logo';
import { isTreasurerCashier } from '../../utils/safeDataUtils';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tabId: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { currentUser, logout, hasRole } = useAuth();
  const { accentColors } = useTheme();
  const { addToast, headerConfig } = useApp();

  const getNavItems = () => {
    if (!currentUser) return [];

    if (currentUser.role === 'ROLE_KEPSEK' || currentUser.role === 'ROLE_OWNER') {
      return [
        { id: 'dashboard', label: 'Beranda Kepala Sekolah', icon: Crown, badge: 'Kepsek' },
        { id: 'reports', label: 'Persetujuan & Laporan SHU', icon: FileSpreadsheet, badge: 'SHU' },
        { id: 'inventory', label: 'Monitoring Inventaris & Aset', icon: Package },
        { id: 'audit', label: 'Riwayat Aktivitas Koperasi', icon: ScrollText },
      ];
    }

    if (currentUser.role === 'ROLE_ADMIN') {
      return [
        { id: 'dashboard', label: 'Beranda Admin', icon: LayoutDashboard, badge: 'Utama' },
        { id: 'users', label: 'Manajemen Pengguna', icon: Users, badge: 'Akun' },
        { id: 'inventory', label: 'Inventaris & Stok Barang', icon: Package },
        { id: 'reports', label: 'Laporan Keuangan & SHU', icon: FileSpreadsheet },
        { id: 'audit', label: 'Catatan Aktivitas & Audit', icon: ScrollText },
      ];
    }

    if (currentUser.role === 'ROLE_KASIR') {
      const isBendahara = isTreasurerCashier(currentUser);
      return [
        { id: 'dashboard', label: 'Beranda Kasir', icon: LayoutDashboard, badge: 'Shift' },
        ...(isBendahara
          ? [
              {
                id: 'treasurer',
                label: 'Kas & Bendahara',
                icon: WalletCards,
                badge: 'Bendahara',
              },
            ]
          : []),
        { id: 'pos', label: 'Kasir Penjualan (POS)', icon: ShoppingCart },
        { id: 'pickup', label: 'Verifikasi QR Pre-Order', icon: QrCode },
        { id: 'transactions', label: 'Riwayat Transaksi', icon: ScrollText },
        { id: 'inventory', label: 'Cek Stok Barang', icon: Package },
      ];
    }

    // ROLE_PEMBELI / ROLE_SISWA
    return [
      { id: 'dashboard', label: 'Beranda Pembeli', icon: LayoutDashboard, badge: 'Akun' },
      { id: 'catalog', label: 'Katalog & Belanja', icon: ShoppingBag, badge: 'Belanja' },
      { id: 'pickup-pass', label: 'Riwayat Pesanan & Struk', icon: QrCode },
    ];
  };

  const navItems = getNavItems();

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'ROLE_KEPSEK':
      case 'ROLE_OWNER':
        return { label: 'Kepala Sekolah', color: 'bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border-amber-300 dark:border-amber-700 shadow-xs font-black' };
      case 'ROLE_ADMIN':
        return { label: 'Admin Koperasi', color: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800' };
      case 'ROLE_KASIR': {
        const isBendahara = isTreasurerCashier(currentUser);
        return {
          label: isBendahara ? 'Kasir & Bendahara' : 'Kasir Piket',
          color: isBendahara
            ? 'bg-gradient-to-r from-amber-100 via-yellow-50 to-emerald-100 text-amber-900 dark:from-amber-950/80 dark:to-emerald-950/80 dark:text-amber-200 border-amber-400 dark:border-amber-600 shadow-xs font-extrabold'
            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        };
      }
      case 'ROLE_SISWA':
      case 'ROLE_PEMBELI':
        return { label: 'Pembeli (Siswa/Guru)', color: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800' };
      default:
        return { label: 'Pembeli', color: 'bg-slate-100 text-slate-700' };
    }
  };

  const roleBadge = getRoleBadge(currentUser?.role);
  const showFullContent = !collapsed || mobileOpen;

  return (
    <>
      {/* Mobile / Split-Screen Backdrop for Drawer (< lg) */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden animate-in fade-in"
          aria-hidden="true"
        />
      )}

      {/* Main Sidebar: Fixed drawer on < lg, Pinned full-height sidebar on >= lg */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 h-full lg:static lg:top-0 lg:h-full lg:shrink-0 flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-300 ease-in-out ${
          mobileOpen
            ? 'translate-x-0 visible pointer-events-auto w-72 sm:w-64 shadow-2xl'
            : '-translate-x-full invisible pointer-events-none w-72 sm:w-64 lg:translate-x-0 lg:visible lg:pointer-events-auto lg:shadow-none'
        } ${collapsed ? 'lg:w-20' : 'lg:w-64'}`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3 overflow-hidden min-w-0">
            {headerConfig?.logoUrl ? (
              <SafeImage
                src={headerConfig.logoUrl}
                alt={headerConfig.coopName}
                type="logo"
                className="w-10 h-10 rounded-xl object-contain bg-white dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700 shadow-xs shrink-0"
              />
            ) : (
              <Kop46Monogram className="w-10 h-10 shrink-0" />
            )}
            {showFullContent && (
              <div className="flex flex-col min-w-0">
                <span className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5 leading-none truncate">
                  {headerConfig?.coopName?.split(' - ')[0] || 'Kop46'}
                </span>
                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-400 truncate mt-1">
                  {headerConfig?.slogan || 'SMKN 46 Jakarta'}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {/* Mobile Close Button for Drawer */}
            <button
              onClick={onCloseMobile}
              className="lg:hidden touch-target p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="Tutup Menu"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Desktop Collapse Toggle */}
            <button
              onClick={onToggleCollapse}
              className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title={collapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Navigation Links (Independently scrollable only when nav overflows short viewports) */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar py-4 px-3 space-y-1">
          <div className={`px-2 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider ${!showFullContent ? 'text-center' : ''}`}>
            {!showFullContent ? '•••' : 'Menu Utama'}
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group relative ${
                  isActive
                    ? 'bg-primary text-white shadow-primary font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                } ${!showFullContent ? 'justify-center' : ''}`}
                title={!showFullContent ? item.label : undefined}
              >
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200'}`} />
                
                {showFullContent && (
                  <span className="truncate text-left flex-1">{item.label}</span>
                )}

                {showFullContent && item.badge && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-primary border border-primary'
                  }`}>
                    {item.badge}
                  </span>
                )}

                {/* Floating tooltip when collapsed */}
                {!showFullContent && (
                  <div className="absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition z-50 shadow-xl">
                    {item.label}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* User Profile Card at Bottom */}
        <div className="p-3 border-t border-slate-200/80 dark:border-slate-800 shrink-0">
          {showFullContent ? (
            <div className="flex flex-col gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60">
              <div className="flex items-center gap-3">
                <img
                  src={currentUser?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                  alt={currentUser?.fullName}
                  className="w-10 h-10 rounded-xl object-cover ring-2 ring-white dark:ring-slate-700 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {currentUser?.fullName}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    @{currentUser?.username}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${roleBadge.color}`}>
                  {roleBadge.label}
                </span>

                <button
                  onClick={() => {
                    logout();
                    addToast({
                      type: 'info',
                      title: 'Logout Berhasil',
                      message: 'Sesi Anda telah ditutup. Silakan masuk kembali.',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200/80 dark:border-rose-900/50 transition active:scale-95"
                  title="Keluar dari Aplikasi (Logout)"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <img
                src={currentUser?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                alt={currentUser?.fullName}
                className="w-9 h-9 rounded-xl object-cover ring-2 ring-white dark:ring-slate-700"
                title={`${currentUser?.fullName} (${roleBadge.label})`}
              />
              <button
                onClick={() => {
                  logout();
                  addToast({
                    type: 'info',
                    title: 'Logout Berhasil',
                    message: 'Sesi Anda telah ditutup.',
                  });
                }}
                className="p-2 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-800 transition"
                title="Keluar dari Aplikasi (Logout)"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
