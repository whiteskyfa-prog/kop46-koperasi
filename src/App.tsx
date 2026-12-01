import React, { useState, useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/layout/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { POSPage } from './pages/POSPage';
import { PreOrderCatalogPage } from './pages/PreOrderCatalogPage';
import { InventoryPage } from './pages/InventoryPage';
import { AuditLedgerPage } from './pages/AuditLedgerPage';
import { ReportsPage } from './pages/ReportsPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { StudentPickupPassPage } from './pages/StudentPickupPassPage';
import { CashierTransactionsPage } from './pages/CashierTransactionsPage';
import { PreOrderVerificationPage } from './pages/PreOrderVerificationPage';
import { TreasurerCashPage } from './pages/TreasurerCashPage';
import { LockScreenWallpaper } from './components/auth/LockScreenWallpaper';
import { ThemeModal } from './components/common/ThemeModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ensureSafeData, isTreasurerCashier } from './utils/safeDataUtils';
import { ShieldAlert, LogOut } from 'lucide-react';

const ForbiddenAccessCard: React.FC<{
  title: string;
  message: string;
  allowedRoleName: string;
  currentUserRole: string;
  onBackToDashboard: () => void;
  onLogout: () => void;
}> = ({ title, message, allowedRoleName, currentUserRole, onBackToDashboard, onLogout }) => (
  <div className="p-8 rounded-3xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-center space-y-4 my-8 max-w-xl mx-auto shadow-md animate-in fade-in">
    <div className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-900/80 text-rose-700 dark:text-rose-300 font-mono text-[11px] font-bold">
      403 FORBIDDEN - AKSES DITOLAK
    </div>
    <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 flex items-center justify-center mx-auto">
      <ShieldAlert className="w-8 h-8" />
    </div>
    <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
    <div className="p-3 rounded-2xl bg-white/70 dark:bg-slate-900/70 border border-rose-200/60 dark:border-rose-800 text-[11px] text-slate-500 space-y-1 text-left max-w-md mx-auto">
      <div>
        <strong>Role Anda Saat Ini:</strong>{' '}
        <span className="font-mono text-rose-600 font-bold">{currentUserRole}</span>
      </div>
      <div>
        <strong>Hak Akses Diperlukan:</strong>{' '}
        <span className="font-mono text-emerald-600 font-bold">{allowedRoleName}</span>
      </div>
    </div>
    <div className="flex items-center justify-center gap-3 pt-2">
      <button
        onClick={onBackToDashboard}
        className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-primary transition"
      >
        Kembali ke Dashboard Saya
      </button>
      <button
        onClick={onLogout}
        className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-xs font-semibold transition flex items-center gap-1.5"
      >
        <LogOut className="w-3.5 h-3.5 text-rose-500" />
        <span>Ganti Akun (Logout)</span>
      </button>
    </div>
  </div>
);

const AppContent: React.FC = () => {
  const { currentUser, isAuthenticated, logout } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [lockScreenDismissed, setLockScreenDismissed] = useState<boolean>(false);

  const isPembeli = currentUser?.role === 'ROLE_PEMBELI' || currentUser?.role === 'ROLE_SISWA';
  const isKasir = currentUser?.role === 'ROLE_KASIR';
  const isAdmin = currentUser?.role === 'ROLE_ADMIN';
  const isKepsek = currentUser?.role === 'ROLE_KEPSEK' || currentUser?.role === 'ROLE_OWNER';
  const isBendaharaKasir = isTreasurerCashier(currentUser);

  // Sync default tab automatically when user logs in or role changes
  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.role === 'ROLE_KEPSEK' || currentUser.role === 'ROLE_OWNER') {
      setCurrentTab('dashboard');
    } else if (currentUser.role === 'ROLE_ADMIN') {
      setCurrentTab('dashboard');
    } else if (currentUser.role === 'ROLE_KASIR') {
      setCurrentTab('pos');
    } else {
      setCurrentTab('catalog'); // Web App Siswa PWA
    }
  }, [currentUser?.role, currentUser?.id]);

  // Redirect away from treasurer page if logged-in cashier loses Bendahara status
  useEffect(() => {
    if (!currentUser) return;
    if (currentTab === 'treasurer' && !isBendaharaKasir) {
      setCurrentTab(isKasir ? 'pos' : 'dashboard');
    }
  }, [currentUser, currentTab, isBendaharaKasir, isKasir]);

  // Initial State: When not authenticated, show Lock Screen Wallpaper first before Login Page
  if (!isAuthenticated || !currentUser) {
    return (
      <>
        <LoginPage
          onLoginSuccess={(role) => {
            setLockScreenDismissed(true);
            if (role === 'ROLE_KEPSEK' || role === 'ROLE_OWNER' || role === 'ROLE_ADMIN') {
              setCurrentTab('dashboard');
            } else if (role === 'ROLE_KASIR') {
              setCurrentTab('pos');
            } else {
              setCurrentTab('catalog'); // Web App Siswa PWA
            }
          }}
        />
        {!lockScreenDismissed && (
          <LockScreenWallpaper onUnlockComplete={() => setLockScreenDismissed(true)} />
        )}
      </>
    );
  }

  const renderCurrentPage = () => {
    switch (currentTab) {
      case 'dashboard':
        return <DashboardPage />;

      case 'users':
        if (!isAdmin) {
          return (
            <ForbiddenAccessCard
              title="Akses Master User Control Ditolak"
              message="Halaman tata kelola akun dan kredensial pengguna terproteksi secara ketat dan hanya diizinkan untuk Administrator Koperasi."
              allowedRoleName="ROLE_ADMIN"
              currentUserRole={currentUser.role}
              onBackToDashboard={() => setCurrentTab('dashboard')}
              onLogout={logout}
            />
          );
        }
        return <UserManagementPage />;


      case 'treasurer':
        if (!isKasir || !isBendaharaKasir) {
          return (
            <ForbiddenAccessCard
              title="Akses Kas & Bendahara Koperasi Ditolak"
              message="Halaman Kas & Bendahara hanya dapat diakses oleh akun Kasir yang ditetapkan berstatus sebagai Kasir Bendahara oleh Admin."
              allowedRoleName="ROLE_KASIR (Bendahara)"
              currentUserRole={currentUser.role}
              onBackToDashboard={() => setCurrentTab(isKasir ? 'pos' : 'dashboard')}
              onLogout={logout}
            />
          );
        }
        return <TreasurerCashPage />;

      case 'pos':
        if (!isKasir) {
          return (
            <ForbiddenAccessCard
              title={
                isAdmin
                  ? 'Akses Dibatasi: Prinsip Separation of Duties'
                  : 'Akses Operasional Kasir Ditolak'
              }
              message={
                isAdmin
                  ? 'Administrator Koperasi berfokus murni pada Executive Monitoring, Audit Trail, dan Security tanpa fitur penjualan. Operasional POS kasir hanya boleh dijalankan oleh Kasir.'
                  : 'Operasional loket penjualan langsung, top-up tunai, dan serah terima pesanan hanya dapat diakses oleh Kasir Koperasi berwenang.'
              }
              allowedRoleName="ROLE_KASIR"
              currentUserRole={currentUser.role}
              onBackToDashboard={() => setCurrentTab('dashboard')}
              onLogout={logout}
            />
          );
        }
        return <POSPage />;

      case 'pickup':
        if (!isKasir) {
          return (
            <ForbiddenAccessCard
              title={
                isAdmin
                  ? 'Akses Dibatasi: Prinsip Separation of Duties'
                  : 'Akses Verifikasi Pre-Order Ditolak'
              }
              message={
                isAdmin
                  ? 'Administrator Koperasi berfokus murni pada Executive Monitoring, Audit Trail, dan Security tanpa fitur operasional loket. Verifikasi pengambilan pesanan hanya boleh dijalankan oleh Kasir.'
                  : 'Verifikasi QR dan serah terima pesanan Pre-Order hanya dapat diakses oleh Kasir Koperasi berwenang.'
              }
              allowedRoleName="ROLE_KASIR"
              currentUserRole={currentUser.role}
              onBackToDashboard={() => setCurrentTab('dashboard')}
              onLogout={logout}
            />
          );
        }
        return <PreOrderVerificationPage />;

      case 'transactions':
      case 'topup':
        if (!isKasir) {
          return (
            <ForbiddenAccessCard
              title="Akses Riwayat Transaksi Kasir Ditolak"
              message="Catatan riwayat transaksi loket dan pencetakan struk transaksi hanya dapat diakses oleh Kasir Koperasi."
              allowedRoleName="ROLE_KASIR"
              currentUserRole={currentUser.role}
              onBackToDashboard={() => setCurrentTab('dashboard')}
              onLogout={logout}
            />
          );
        }
        return <CashierTransactionsPage />;

      case 'catalog':
      case 'pickup-pass':
      case 'wallet':
        if (!isPembeli) {
          return (
            <ForbiddenAccessCard
              title="Area Khusus Akun Pembeli"
              message="Katalog Belanja, Pre-Order, dan QR Pass pengambilan barang dikhususkan untuk akun Pembeli (Siswa / Guru)."
              allowedRoleName="ROLE_PEMBELI"
              currentUserRole={currentUser.role}
              onBackToDashboard={() => setCurrentTab('dashboard')}
              onLogout={logout}
            />
          );
        }
        if (currentTab === 'pickup-pass') {
          return <StudentPickupPassPage />;
        }
        return <PreOrderCatalogPage onOpenOrders={() => setCurrentTab('pickup-pass')} />;

      case 'inventory':
        if (isPembeli) {
          return (
            <ForbiddenAccessCard
              title="Akses Master Inventaris Ditolak"
              message="Data persediaan gudang, harga beli (HPP), dan master stok hanya dapat dikelola oleh Admin dan Kasir. Siswa/Guru silakan melihat produk melalui Katalog Belanja."
              allowedRoleName="ROLE_ADMIN, ROLE_KASIR"
              currentUserRole={currentUser.role}
              onBackToDashboard={() => setCurrentTab('dashboard')}
              onLogout={logout}
            />
          );
        }
        return <InventoryPage />;

      case 'reports':
        if (!isAdmin && !isKepsek) {
          return (
            <ForbiddenAccessCard
              title="Laporan Akuntansi & SHU Terproteksi"
              message="Rekapitulasi keuangan laba kotor, beban operasional, dan alokasi SHU merupakan dokumen internal yang hanya boleh diakses oleh Administrator & Kepala Sekolah."
              allowedRoleName="ROLE_ADMIN, ROLE_KEPSEK"
              currentUserRole={currentUser.role}
              onBackToDashboard={() => setCurrentTab('dashboard')}
              onLogout={logout}
            />
          );
        }
        return <ReportsPage />;

      case 'audit':
        if (isPembeli) {
          return <StudentPickupPassPage />;
        }
        return <AuditLedgerPage />;

      default:
        return <DashboardPage />;
    }
  };

  return (
    <ErrorBoundary
      onRecover={() => {
        if (isPembeli) {
          setCurrentTab('catalog');
        } else if (isKasir) {
          setCurrentTab('pos');
        } else {
          setCurrentTab('dashboard');
        }
      }}
    >
      <Layout currentTab={currentTab} onSelectTab={(tab) => setCurrentTab(tab)}>
        {renderCurrentPage()}
      </Layout>
    </ErrorBoundary>
  );
};

export default function App() {
  useEffect(() => {
    const report = ensureSafeData();
    if (!report.healthy) {
      console.info('[Kop46 Self-Healing] Memulihkan data storage rusak:', report.repairedKeys);
    }
  }, []);

  return (
    <AuthProvider>
      <ThemeProvider>
        <AppProvider>
          <AppContent />
          <ThemeModal />
        </AppProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
