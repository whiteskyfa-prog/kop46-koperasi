import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  useAuth,
  SAVED_ACCOUNTS_STORAGE_KEY,
  SavedDeviceAccount,
  saveAccountToDeviceHistory,
} from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { ThemeSelector } from '../components/common/ThemeSelector';
import { FloatingProductCards } from '../components/auth/FloatingProductCards';
import {
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  ArrowRight,
  KeyRound,
  AlertCircle,
  Shield,
  Store,
  Crown,
  GraduationCap,
  X,
  History,
} from 'lucide-react';
import { UserRole } from '../types';
import { SafeImage } from '../components/common/SafeImage';
import { Kop46FullLogo } from '../components/common/Kop46Logo';
import { MinimalEasterEggAvatar } from '../components/common/MinimalEasterEggAvatar';
import { isPlainObject, safeJsonParse } from '../utils/safeDataUtils';

function loadSavedAccountsFromStorage(): SavedDeviceAccount[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(SAVED_ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = safeJsonParse<unknown[]>(raw, [], (v): v is unknown[] => Array.isArray(v));
    const normalized: SavedDeviceAccount[] = [];
    for (const item of parsed) {
      if (!isPlainObject(item)) continue;
      const username = typeof item.username === 'string' ? item.username.trim() : '';
      const password = typeof item.password === 'string' ? item.password : '';
      const rawName =
        typeof item.name === 'string' && item.name.trim()
          ? item.name.trim()
          : typeof item.fullName === 'string' && item.fullName.trim()
          ? item.fullName.trim()
          : username;
      const role = (typeof item.role === 'string' ? item.role : 'ROLE_PEMBELI') as UserRole;
      if (username && password) {
        normalized.push({
          username,
          password,
          name: rawName,
          role,
          savedAt: typeof item.savedAt === 'string' ? item.savedAt : undefined,
        });
      }
    }
    return normalized;
  } catch {
    return [];
  }
}

function getSavedRoleMeta(role: UserRole) {
  switch (role) {
    case 'ROLE_ADMIN':
      return {
        label: 'Admin',
        icon: Shield,
        chipClass:
          'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
        iconBg: 'bg-indigo-600 text-white',
      };
    case 'ROLE_KASIR':
      return {
        label: 'Kasir',
        icon: Store,
        chipClass:
          'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
        iconBg: 'bg-emerald-600 text-white',
      };
    case 'ROLE_KEPSEK':
    case 'ROLE_OWNER':
      return {
        label: 'Kepsek',
        icon: Crown,
        chipClass:
          'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
        iconBg: 'bg-amber-500 text-white',
      };
    default:
      return {
        label: 'Pembeli',
        icon: GraduationCap,
        chipClass:
          'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800',
        iconBg: 'bg-cyan-600 text-white',
      };
  }
}

interface AutofillPopupProps {
  accounts: SavedDeviceAccount[];
  onSelect: (acc: SavedDeviceAccount) => void;
  onRemove: (username: string) => void;
}

const SavedAutofillPopup: React.FC<AutofillPopupProps> = ({ accounts, onSelect, onRemove }) => {
  if (accounts.length === 0) return null;

  return (
    <div
      className="absolute top-full left-0 right-0 mt-1.5 z-50 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl shadow-slate-900/15 dark:shadow-black/60 overflow-hidden animate-in fade-in duration-150"
      role="listbox"
      aria-label="Akun Tersimpan di Perangkat Ini"
    >
      <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          <History className="w-3 h-3 text-primary" />
          <span>Akun Tersimpan di Perangkat Ini</span>
        </span>
        <span className="text-[10px] font-semibold text-slate-400">Pilih untuk isi otomatis</span>
      </div>

      <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 custom-scrollbar">
        {accounts.map((acc) => {
          const meta = getSavedRoleMeta(acc.role);
          const RoleIcon = meta.icon;
          return (
            <div
              key={acc.username}
              role="option"
              aria-selected={false}
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(acc);
              }}
              className="flex items-center justify-between gap-2.5 px-3 py-2.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-xs ${meta.iconBg}`}
                >
                  <RoleIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {acc.name}
                    </span>
                    <span
                      className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md border shrink-0 ${meta.chipClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono">
                    @{acc.username}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onRemove(acc.username);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition shrink-0"
                aria-label={`Hapus ${acc.username} dari perangkat ini`}
                title="Hapus akun tersimpan ini"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface LoginPageProps {
  onLoginSuccess?: (role: UserRole) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const { login } = useAuth();
  const { addToast, headerConfig } = useApp();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [savedAccounts, setSavedAccounts] = useState<SavedDeviceAccount[]>(() =>
    loadSavedAccountsFromStorage()
  );
  const [showUsernameAutofill, setShowUsernameAutofill] = useState(false);

  const usernameBoxRef = useRef<HTMLDivElement>(null);

  // Selalu baca ulang localStorage('kop46_saved_accounts') setiap kali halaman login muncul / fokus
  useEffect(() => {
    const refreshSaved = () => {
      setSavedAccounts(loadSavedAccountsFromStorage());
    };
    refreshSaved();
    window.addEventListener('storage', refreshSaved);
    window.addEventListener('focus', refreshSaved);
    return () => {
      window.removeEventListener('storage', refreshSaved);
      window.removeEventListener('focus', refreshSaved);
    };
  }, []);

  // Tutup pop-up autofill saat klik di luar form input atau tekan Escape
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      const inUsername = usernameBoxRef.current?.contains(target);
      if (!inUsername) {
        setShowUsernameAutofill(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowUsernameAutofill(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const filteredUsernameAccounts = useMemo(() => {
    if (savedAccounts.length === 0) return [];
    const q = username.trim().toLowerCase();
    if (!q) return savedAccounts;
    return savedAccounts.filter(
      (acc) =>
        acc.username.toLowerCase().includes(q) || acc.name.toLowerCase().includes(q)
    );
  }, [savedAccounts, username]);

  const handleRemoveSavedAccount = (targetUsername: string) => {
    setSavedAccounts((prev) => {
      const next = prev.filter(
        (acc) => acc.username.toLowerCase() !== targetUsername.toLowerCase()
      );
      try {
        if (next.length === 0) {
          window.localStorage.removeItem(SAVED_ACCOUNTS_STORAGE_KEY);
        } else {
          window.localStorage.setItem(SAVED_ACCOUNTS_STORAGE_KEY, JSON.stringify(next));
        }
      } catch {
        // ignore storage errors
      }
      return next;
    });
    addToast({
      type: 'info',
      title: 'Akun Dihapus dari Perangkat',
      message: `Riwayat login @${targetUsername} telah dihapus dari browser ini.`,
    });
  };

  const handleSelectSavedAccount = (acc: SavedDeviceAccount) => {
    setUsername(acc.username);
    setPassword(acc.password);
    setErrorMessage('');
    setShowUsernameAutofill(false);
  };

  const performLogin = async (rawUser: string, rawPass: string) => {
    setErrorMessage('');
    setShowUsernameAutofill(false);
    const cleanUser = rawUser.trim();
    const cleanPass = rawPass.trim();

    if (!cleanUser) {
      setErrorMessage('Harap isi username akun Anda.');
      return;
    }
    if (!cleanPass) {
      setErrorMessage('Harap isi password akun Anda.');
      return;
    }

    setLoading(true);
    const result = await login(cleanUser, cleanPass);
    setLoading(false);

    if (result.success && result.user) {
      saveAccountToDeviceHistory({
        username: result.user.username,
        password: cleanPass,
        name: result.user.fullName || result.user.username,
        role: result.user.role,
      });
      setSavedAccounts(loadSavedAccountsFromStorage());

      addToast({
        type: 'success',
        title: 'Login Berhasil!',
        message: `Selamat datang, ${result.user.fullName} (${result.user.role.replace('ROLE_', '')})`,
      });
      if (onLoginSuccess) {
        onLoginSuccess(result.user.role);
      }
    } else {
      setErrorMessage(result.message || 'Login gagal. Periksa username dan password.');
      addToast({
        type: 'error',
        title: 'Autentikasi Gagal',
        message: result.message || 'Login gagal.',
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(username, password);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 relative overflow-x-clip overflow-y-auto font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Decorative Glow Elements */}
      <div
        className="absolute top-0 -left-20 w-96 h-96 rounded-full blur-3xl pointer-events-none opacity-15"
        style={{ backgroundColor: 'var(--primary)' }}
      />
      <div
        className="absolute bottom-0 -right-20 w-96 h-96 rounded-full blur-3xl pointer-events-none opacity-15"
        style={{ backgroundColor: 'var(--primary)' }}
      />

      {/* Floating Koperasi Physical Commodities Background Elements */}
      <FloatingProductCards />

      {/* Top Bar with Theme Selector */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-3">
        <ThemeSelector />
      </div>

      {/* Main Login Card with Glassmorphism */}
      <div className="w-full max-w-md z-10 my-4">
        <div className="bg-white/85 dark:bg-slate-900/85 border border-slate-200/90 dark:border-slate-800/90 rounded-3xl shadow-2xl shadow-slate-200/70 dark:shadow-black/50 p-6 sm:p-8 backdrop-blur-xl transition-all duration-300">
          {/* Header Brand */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center mb-3">
              {headerConfig?.logoUrl ? (
                <SafeImage
                  src={headerConfig.logoUrl}
                  alt={headerConfig.coopName}
                  type="logo"
                  className="w-16 h-16 rounded-2xl object-contain bg-white dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 shadow-md"
                />
              ) : (
                <Kop46FullLogo />
              )}
            </div>

            <div className="flex items-center justify-center gap-2 mb-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {headerConfig?.coopName || 'Kop46 Jakarta'}
              </h1>
            </div>

            {/* Operational Status Badge */}
            <div className="flex items-center justify-center gap-2 mb-2">
              {headerConfig?.coopStatus === 'CLOSED' ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/80 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  <span>KOPERASI TUTUP SEMENTARA</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>KOPERASI BUKA & AKTIF</span>
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {headerConfig?.slogan || 'Koperasi Sekolah Modern SMKN 46 Jakarta'} • Masuk ke Akun Anda
            </p>
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username Field with Smart Autofill Popup */}
            <div ref={usernameBoxRef} className="relative">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Username Akun
              </label>
              <div className="relative">
                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onFocus={() => setShowUsernameAutofill(true)}
                  onClick={() => setShowUsernameAutofill(true)}
                  onBlur={() => setShowUsernameAutofill(false)}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setShowUsernameAutofill(true);
                  }}
                  placeholder="Ketik username Anda (contoh: admin_kop46 / siswa_arya)"
                  autoComplete={savedAccounts.length > 0 ? 'off' : 'username'}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-primary focus:ring-primary transition"
                  required
                />

                {showUsernameAutofill && filteredUsernameAccounts.length > 0 && (
                  <SavedAutofillPopup
                    accounts={filteredUsernameAccounts}
                    onSelect={handleSelectSavedAccount}
                    onRemove={handleRemoveSavedAccount}
                  />
                )}
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Password Akun
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onFocus={() => setShowUsernameAutofill(false)}
                  onClick={() => setShowUsernameAutofill(false)}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ketik password akun Anda"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-primary focus:ring-primary transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-hover active:scale-98 text-white font-semibold text-sm shadow-primary transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Masuk ke Sistem</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Easter Egg Profil Minimalis di bagian bawah kartu Login */}
          <div className="mt-4 flex justify-center">
            <MinimalEasterEggAvatar />
          </div>
        </div>

        {/* Footer Note */}
        <div className="mt-4 text-center">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Sistem Informasi Koperasi • SMKN 46 Jakarta</span>
          </span>
        </div>
      </div>
    </div>
  );
};
