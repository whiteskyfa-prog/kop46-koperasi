import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { User, UserRole } from '../types';
import { isPlainObject, safeArray, safeJsonParse, safeNonNegativeNumber, safeStorageSet } from '../utils/safeDataUtils';
import { apiRequest, getApiAuthToken, setApiAuthToken } from '../utils/apiClient';

interface AuthContextType {
  currentUser: User | null;
  token: string | null;
  login: (
    username: string,
    password: string
  ) => Promise<{ success: boolean; user?: User; message?: string; needsAdminSetup?: boolean }>;
  checkAdminSetupStatus: () => Promise<{ needsAdminSetup: boolean; adminUsername: string }>;
  claimAdminPassword: (password: string) => Promise<{ success: boolean; user?: User; message?: string }>;
  logout: () => void;
  isAuthenticated: boolean;
  hasRole: (roles: UserRole | UserRole[]) => boolean;
  allUsers: User[];
  syncUsersFromServer: (serverUsers: User[]) => void;
  toggleUserFreeze: (userId: string) => void;
  resetUserPassword: (userId: string, newPass: string) => Promise<{ success: boolean; message?: string }>;
  updateUserRole: (userId: string, newRole: UserRole) => void;
  createUser: (
    newUser: Omit<User, 'id'> & { password?: string; initialBalance?: number }
  ) => Promise<{ success: boolean; user?: User; message?: string }>;
  updateUser: (userId: string, updatedFields: Partial<User>) => Promise<{ success: boolean; message?: string }>;
  deleteUser: (userId: string) => Promise<{ success: boolean; message?: string }>;
  deleteUsersBatch: (userIds: string[]) => Promise<{ success: boolean; count: number; message?: string }>;
  restoreUsers: (users: User[]) => void;
  bulkImportUsers: (
    incomingUsers: Array<Omit<User, 'id'> & { password?: string; initialBalance?: number }>
  ) => Promise<{
    success: boolean;
    addedCount: number;
    updatedCount: number;
    message: string;
    importedUsers: User[];
  }>;
}

const AUTH_SEED_VERSION = 'v5_smkn46_natural';
export const SAVED_ACCOUNTS_STORAGE_KEY = 'kop46_saved_accounts';

export interface SavedDeviceAccount {
  username: string;
  password: string;
  name: string;
  role: UserRole;
  savedAt?: string;
}

export function saveAccountToDeviceHistory(account: SavedDeviceAccount): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const raw = window.localStorage.getItem(SAVED_ACCOUNTS_STORAGE_KEY);
    const parsed = safeJsonParse<unknown[]>(raw, [], (v): v is unknown[] => Array.isArray(v));
    const existing = parsed.filter(
      (item): item is SavedDeviceAccount =>
        isPlainObject(item) && typeof item.username === 'string' && typeof item.password === 'string'
    );
    const filtered = existing.filter(
      (item) => item.username.trim().toLowerCase() !== account.username.trim().toLowerCase()
    );
    const next: SavedDeviceAccount[] = [
      {
        username: account.username,
        password: account.password,
        name: account.name,
        role: account.role,
        savedAt: new Date().toISOString(),
      },
      ...filtered,
    ].slice(0, 8);
    window.localStorage.setItem(SAVED_ACCOUNTS_STORAGE_KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('[Kop46] Gagal menyimpan riwayat akun di perangkat:', err);
  }
}

// Pure-JS UTF-8 SHA-256 helper so password verification works even on non-HTTPS origins where crypto.subtle is unavailable
function sha256HexSync(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

async function hashLocalPassword(plainPassword: string): Promise<string> {
  const saltBytes = new Uint8Array(16);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(saltBytes);
  } else {
    for (let i = 0; i < saltBytes.length; i++) {
      saltBytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const salt = Array.from(saltBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(`${salt}:${plainPassword}`);
    const digest = await window.crypto.subtle.digest('SHA-256', encoded);
    const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    return `sha256:${salt}:${hex}`;
  }
  return `sha256:${salt}:${sha256HexSync(`${salt}:${plainPassword}`)}`;
}

async function verifyLocalPassword(plainPassword: string, storedHash?: string): Promise<boolean> {
  if (!plainPassword || !storedHash || storedHash === 'PENDING_SETUP') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'sha256') return false;
  const [, salt, expected] = parts;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(`${salt}:${plainPassword}`);
    const digest = await window.crypto.subtle.digest('SHA-256', encoded);
    const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    return hex === expected;
  }
  return sha256HexSync(`${salt}:${plainPassword}`) === expected;
}

// 4 akun utama Kop46 (terenkripsi salted SHA-256 untuk mode fallback preview lokal)
export const SEED_USERS: (User & { passwordHash: string })[] = [
  {
    id: 'usr_admin_01',
    username: 'admin_kop46',
    fullName: 'M. Rizky Ramadhan, S.Kom.',
    email: 'admin@smkn46jkt.sch.id',
    role: 'ROLE_ADMIN',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    passwordHash: 'sha256:f4ab46ed3a2c30d0c812d6a31a7a4e86:61d17cf102083138e462f4723accf3728fc9162e945d6720fdeda1cbe8a35a41',
    transactionPin: '201208',
    status: 'ACTIVE',
    lastLoginIp: '192.168.46.1',
    lastLoginAt: new Date().toISOString(),
  },
  {
    id: 'usr_kasir_01',
    username: 'kasir_kop46',
    fullName: 'Siti Rahmawati, S.E.',
    email: 'siti.kasir@smkn46jkt.sch.id',
    role: 'ROLE_KASIR',
    jabatan: 'Kasir & Bendahara Koperasi',
    isBendahara: true,
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    passwordHash: 'sha256:fb2b1074e9ced34521c5f3994c02dfb0:eefa2ae051e53f211392f4dfa5026ae7bc28fc1990aba69eb940d070c600bd5a',
    transactionPin: '201208',
    status: 'ACTIVE',
    lastLoginIp: '192.168.46.15',
    lastLoginAt: new Date().toISOString(),
  },
  {
    id: 'usr_siswa_01',
    username: 'siswa_arya',
    fullName: 'Arya Pradana Putra',
    email: 'arya.pradana@siswa.smkn46jkt.sch.id',
    role: 'ROLE_PEMBELI',
    nisn: '20241001',
    kelas: 'XII PPLG 1',
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    passwordHash: 'sha256:fbf57baa925b74dce71404c9abb63971:90c3960374c5c44fe5edb95eafc7dcfeea8d068698af10d2d47e19844a5f2c4e',
    spendingLimit: 50000,
    transactionPin: '201208',
    status: 'ACTIVE',
    lastLoginIp: '172.16.2.88',
    lastLoginAt: new Date().toISOString(),
  },
  {
    id: 'usr_kepsek_01',
    username: 'kepsek_kop46',
    fullName: 'Drs. H. Bambang Subagyo, M.Pd.',
    email: 'bambang.kepsek@smkn46jkt.sch.id',
    role: 'ROLE_KEPSEK',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    passwordHash: 'sha256:642bef686f0d835a5bfd0c0a058991df:e0fa44394c3733fad49091a66bce495c53d3202090a9ccb729cb06a988fb691c',
    transactionPin: '201208',
    status: 'ACTIVE',
    lastLoginIp: '192.168.46.2',
    lastLoginAt: new Date().toISOString(),
  },
];

// Single Source of Truth Helper for LocalStorage + in-memory fallback sync
export const getUsersFromStorage = (): User[] => {
  try {
    const seedVersion = localStorage.getItem('kop46_auth_seed_version');
    const needsSeedRefresh = seedVersion !== AUTH_SEED_VERSION;
    const stored = localStorage.getItem('kop46_users_db');
    if (stored) {
      const parsed = safeJsonParse<unknown[]>(stored, [], (v): v is unknown[] => Array.isArray(v));
      const validObjects = parsed.filter((item): item is User => isPlainObject(item));
      if (validObjects.length > 0) {
        const merged: User[] = validObjects.map((u, idx) => ({
          ...u,
          id: typeof u.id === 'string' && u.id ? u.id : `usr_auto_${idx}`,
          username: typeof u.username === 'string' && u.username ? u.username : `user_${idx}`,
          fullName: typeof u.fullName === 'string' && u.fullName ? u.fullName : 'Anggota Koperasi',
          email: typeof u.email === 'string' ? u.email : '',
          role: u.role || 'ROLE_PEMBELI',
          transactionPin: u.transactionPin || '201208',
          status: u.status === 'FROZEN' ? 'FROZEN' : 'ACTIVE',
        }));

        for (const seed of SEED_USERS) {
          const idx = merged.findIndex(
            (u) => u.id === seed.id || (u.username && u.username.toLowerCase() === seed.username.toLowerCase())
          );
          if (idx === -1) {
            merged.push({ ...seed });
          } else {
            const existingHash = merged[idx].passwordHash || '';
            const hasValidLocalHash = existingHash.startsWith('sha256:');
            merged[idx] = {
              ...seed,
              ...merged[idx],
              id: seed.id,
              username: seed.username,
              fullName: seed.fullName,
              email: seed.email,
              role: seed.role,
              jabatan: merged[idx].jabatan || seed.jabatan,
              isBendahara:
                typeof merged[idx].isBendahara === 'boolean'
                  ? merged[idx].isBendahara
                  : seed.isBendahara,
              nisn: seed.nisn,
              kelas: seed.kelas,
              passwordHash: !needsSeedRefresh && hasValidLocalHash ? existingHash : seed.passwordHash,
              transactionPin: merged[idx].transactionPin || seed.transactionPin || '201208',
              status: merged[idx].status || 'ACTIVE',
            };
          }
        }

        safeStorageSet('kop46_users_db', merged);
        try {
          localStorage.setItem('kop46_auth_seed_version', AUTH_SEED_VERSION);
        } catch {
          // ignore storage write errors
        }
        return merged;
      }
    }
  } catch (err) {
    console.error('Error reading kop46_users_db from localStorage', err);
  }

  const seeded = SEED_USERS.map((u) => ({ ...u }));
  safeStorageSet('kop46_users_db', seeded);
  try {
    localStorage.setItem('kop46_auth_seed_version', AUTH_SEED_VERSION);
  } catch {
    // ignore storage write errors
  }
  return seeded;
};

const dispatchUsersSync = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('kop46:users-sync'));
  }
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [usersList, setUsersList] = useState<User[]>(() => getUsersFromStorage());

  const syncUsersFromServer = useCallback((serverUsers: User[]) => {
    const clean = safeArray(serverUsers);
    if (clean.length > 0) {
      setUsersList(clean);
      safeStorageSet('kop46_users_db', clean);
      dispatchUsersSync();
    }
  }, []);

  // Real-time sync with kop46_users_db across tabs and window focus
  useEffect(() => {
    const refreshFromStorage = () => {
      const fresh = getUsersFromStorage();
      setUsersList(fresh);
      setCurrentUser((prev) => {
        if (!prev) return prev;
        const match = fresh.find((u) => u.id === prev.id);
        return match ? { ...prev, ...match } : prev;
      });
    };
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === 'kop46_users_db') {
        refreshFromStorage();
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', refreshFromStorage);
    window.addEventListener('kop46:users-sync', refreshFromStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', refreshFromStorage);
      window.removeEventListener('kop46:users-sync', refreshFromStorage);
    };
  }, []);

  const checkAdminSetupStatus = useCallback(async (): Promise<{
    needsAdminSetup: boolean;
    adminUsername: string;
  }> => {
    const apiRes = await apiRequest<{
      success: boolean;
      needsAdminSetup?: boolean;
      adminUsername?: string;
    }>('/api/auth/setup-status');

    if (apiRes.available && apiRes.ok && apiRes.data?.success) {
      return {
        needsAdminSetup: Boolean(apiRes.data.needsAdminSetup),
        adminUsername: apiRes.data.adminUsername || 'admin_kop46',
      };
    }

    return {
      needsAdminSetup: false,
      adminUsername: 'admin_kop46',
    };
  }, []);

  const claimAdminPassword = async (
    passwordInput: string
  ): Promise<{ success: boolean; user?: User; message?: string }> => {
    const cleanPass = (passwordInput || '').trim();
    if (cleanPass.length < 6) {
      return { success: false, message: 'Password admin minimal 6 karakter.' };
    }

    const apiRes = await apiRequest<{
      success: boolean;
      token?: string;
      user?: User;
      message?: string;
    }>('/api/auth/claim-admin', {
      method: 'POST',
      body: JSON.stringify({ password: cleanPass }),
    });

    if (apiRes.available) {
      if (apiRes.ok && apiRes.data?.success && apiRes.data.user && apiRes.data.token) {
        const claimedUser = apiRes.data.user;
        setApiAuthToken(apiRes.data.token);
        setToken(apiRes.data.token);
        setCurrentUser(claimedUser);
        saveAccountToDeviceHistory({
          username: claimedUser.username,
          password: cleanPass,
          name: claimedUser.fullName || claimedUser.username,
          role: claimedUser.role,
        });
        setUsersList((prev) => {
          const exists = safeArray(prev).some((u) => u.id === claimedUser.id);
          const next = exists
            ? safeArray(prev).map((u) => (u.id === claimedUser.id ? { ...u, ...claimedUser } : u))
            : [claimedUser, ...safeArray(prev)];
          safeStorageSet('kop46_users_db', next);
          return next;
        });
        dispatchUsersSync();
        return { success: true, user: claimedUser, message: apiRes.data.message };
      }
      return {
        success: false,
        message: apiRes.data?.message || 'Gagal mengaktivasi akun admin.',
      };
    }

    return { success: false, message: 'Akun admin sudah aktif dan siap digunakan.' };
  };

  const login = async (
    usernameInput: string,
    passInput: string
  ): Promise<{ success: boolean; user?: User; message?: string; needsAdminSetup?: boolean }> => {
    const inputUser = (usernameInput || '').trim().replace(/^@/, '');
    const inputPassword = (passInput || '').trim();

    if (!inputUser) {
      return { success: false, message: 'Username atau NISN wajib diisi.' };
    }
    if (!inputPassword) {
      return { success: false, message: 'Password wajib diisi.' };
    }

    // 1. Try real MySQL backend API first (automatically used when backend & MySQL are active)
    const apiRes = await apiRequest<{
      success: boolean;
      token?: string;
      user?: User;
      message?: string;
      needsAdminSetup?: boolean;
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: inputUser, password: inputPassword }),
    });

    if (apiRes.available) {
      if (apiRes.ok && apiRes.data?.success && apiRes.data.user && apiRes.data.token) {
        const loggedUser = apiRes.data.user;
        setApiAuthToken(apiRes.data.token);
        setToken(apiRes.data.token);
        setCurrentUser(loggedUser);
        saveAccountToDeviceHistory({
          username: loggedUser.username,
          password: inputPassword,
          name: loggedUser.fullName || loggedUser.username,
          role: loggedUser.role,
        });
        setUsersList((prev) => {
          const exists = safeArray(prev).some((u) => u.id === loggedUser.id);
          const next = exists
            ? safeArray(prev).map((u) => (u.id === loggedUser.id ? { ...u, ...loggedUser } : u))
            : [loggedUser, ...safeArray(prev)];
          safeStorageSet('kop46_users_db', next);
          return next;
        });
        dispatchUsersSync();
        return { success: true, user: loggedUser };
      }
      return {
        success: false,
        needsAdminSetup: Boolean(apiRes.data?.needsAdminSetup),
        message: apiRes.data?.message || 'Username atau password tidak sesuai.',
      };
    }

    // 2. Fallback for standalone preview mode (instant local/in-memory auth)
    const storageUsers = getUsersFromStorage();
    const currentUsers = storageUsers.length > 0 ? storageUsers : usersList.length > 0 ? usersList : SEED_USERS;
    const q = inputUser.toLowerCase();
    const foundUser =
      currentUsers.find((u) => {
        const uUsername = (u.username || '').toLowerCase();
        const uNisn = (u.nisn || '').toLowerCase();
        return uUsername === q || (uNisn !== '' && uNisn === q);
      }) ||
      SEED_USERS.find((u) => {
        const uUsername = (u.username || '').toLowerCase();
        const uNisn = (u.nisn || '').toLowerCase();
        return uUsername === q || (uNisn !== '' && uNisn === q);
      });

    if (!foundUser) {
      return {
        success: false,
        message: 'Username atau NISN tidak terdaftar di Koperasi SMKN 46',
      };
    }

    if (foundUser.status === 'FROZEN') {
      return {
        success: false,
        message: 'Akses Ditolak: Akun ini DIBEKUKAN sementara oleh Administrator Koperasi. Hubungi pengurus.',
      };
    }

    const verified = await verifyLocalPassword(inputPassword, foundUser.passwordHash);
    if (!verified) {
      return {
        success: false,
        message: 'Password yang Anda masukkan salah!',
      };
    }

    const updatedUser: User = {
      ...foundUser,
      lastLoginAt: new Date().toISOString(),
      lastLoginIp: '192.168.46.' + Math.floor(10 + Math.random() * 80),
    };

    const updatedUsers = safeArray(currentUsers).map((u) => (u.id === updatedUser.id ? updatedUser : u));
    setUsersList(updatedUsers);
    safeStorageSet('kop46_users_db', updatedUsers);

    const memToken = `local_session_${updatedUser.id}_${Date.now()}`;
    setApiAuthToken(null);
    setToken(memToken);
    setCurrentUser(updatedUser);
    saveAccountToDeviceHistory({
      username: updatedUser.username,
      password: inputPassword,
      name: updatedUser.fullName || updatedUser.username,
      role: updatedUser.role,
    });

    return {
      success: true,
      user: updatedUser,
    };
  };

  const toggleUserFreeze = (userId: string) => {
    const latestUsers = safeArray(usersList).length > 0 ? usersList : getUsersFromStorage();

    const updated: User[] = latestUsers.map((u) => {
      if (u.id === userId || u.username === userId) {
        const nextStatus: 'ACTIVE' | 'FROZEN' = u.status === 'FROZEN' ? 'ACTIVE' : 'FROZEN';
        return { ...u, status: nextStatus };
      }
      return u;
    });
    safeStorageSet('kop46_users_db', updated);
    setUsersList(updated);
    dispatchUsersSync();

    if (getApiAuthToken()) {
      void apiRequest(`/api/users/${encodeURIComponent(userId)}/toggle-freeze`, { method: 'PUT' });
    }
  };

  const resetUserPassword = async (
    userId: string,
    newPass: string
  ): Promise<{ success: boolean; message?: string }> => {
    if (getApiAuthToken()) {
      const apiRes = await apiRequest<{ success: boolean; message?: string }>(
        `/api/users/${encodeURIComponent(userId)}/reset-password`,
        {
          method: 'PUT',
          body: JSON.stringify({ newPass }),
        }
      );
      if (apiRes.available) {
        if (!apiRes.ok) {
          return { success: false, message: apiRes.data?.message || 'Gagal mereset password.' };
        }
        return { success: true, message: apiRes.data?.message || 'Password berhasil diperbarui!' };
      }
    }

    const hashed = await hashLocalPassword(newPass);
    const currentData = getUsersFromStorage();

    let targetUser: User | null = null;
    const updated = currentData.map((u) => {
      if (u.id === userId || u.username === userId) {
        targetUser = {
          ...u,
          passwordHash: hashed,
        };
        return targetUser;
      }
      return u;
    });

    safeStorageSet('kop46_users_db', updated);
    setUsersList(updated);

    if (currentUser && (currentUser.id === userId || currentUser.username === userId)) {
      setCurrentUser({ ...currentUser, passwordHash: hashed });
    }

    return {
      success: true,
      message: targetUser
        ? `Password untuk akun @${(targetUser as User).username} berhasil diperbarui!`
        : `Password berhasil diperbarui!`,
    };
  };

  const updateUserRole = (userId: string, newRole: UserRole) => {
    const latestUsers = safeArray(usersList).length > 0 ? usersList : getUsersFromStorage();
    const updated = latestUsers.map((u) => {
      if (u.id === userId || u.username === userId) {
        return { ...u, role: newRole };
      }
      return u;
    });
    safeStorageSet('kop46_users_db', updated);
    setUsersList(updated);
    dispatchUsersSync();

    if (getApiAuthToken()) {
      void apiRequest(`/api/users/${encodeURIComponent(userId)}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role: newRole }),
      });
    }
  };

  const createUser = async (
    newUser: Omit<User, 'id'> & { password?: string; initialBalance?: number }
  ): Promise<{ success: boolean; user?: User; message?: string }> => {
    if (getApiAuthToken()) {
      const apiRes = await apiRequest<{ success: boolean; user?: User; wallet?: unknown; message?: string }>(
        '/api/users',
        {
          method: 'POST',
          body: JSON.stringify(newUser),
        }
      );
      if (apiRes.available) {
        if (!apiRes.ok || !apiRes.data?.user) {
          return { success: false, message: apiRes.data?.message || 'Gagal menambah akun pengguna.' };
        }
        const created = apiRes.data.user;
        setUsersList((prev) => {
          const next = [created, ...safeArray(prev)];
          safeStorageSet('kop46_users_db', next);
          return next;
        });
        dispatchUsersSync();
        if (apiRes.data.wallet && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('kop46:wallet-sync', { detail: apiRes.data.wallet }));
        }
        return { success: true, user: created, message: apiRes.data.message };
      }
    }

    const latestUsers = getUsersFromStorage();

    const cleanUsername = newUser.username.trim().toLowerCase();
    if (latestUsers.some((u) => u.username.toLowerCase() === cleanUsername)) {
      return { success: false, message: `Username / NISN @${newUser.username} sudah terdaftar di sistem!` };
    }
    if (newUser.nisn && newUser.nisn.trim()) {
      const cleanNisn = newUser.nisn.trim();
      if (latestUsers.some((u) => u.nisn && u.nisn.trim() === cleanNisn)) {
        return { success: false, message: `NISN ${cleanNisn} sudah terdaftar pada akun lain!` };
      }
    }
    if (newUser.email && latestUsers.some((u) => u.email.toLowerCase() === newUser.email.trim().toLowerCase())) {
      return { success: false, message: `Email ${newUser.email} sudah terdaftar!` };
    }

    const chosenPass = newUser.password?.trim() || '';
    if (chosenPass.length < 4) {
      return { success: false, message: 'Password akun baru minimal 4 karakter.' };
    }
    const hashed = await hashLocalPassword(chosenPass);
    const newUserId = `usr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const effectiveEmail = newUser.email?.trim() || `${cleanUsername}@siswa.smkn46jkt.sch.id`;

    const userToCreate: User = {
      ...newUser,
      id: newUserId,
      username: newUser.username.trim(),
      email: effectiveEmail,
      password: undefined,
      plainPassHint: undefined,
      passwordHash: hashed,
      transactionPin: newUser.transactionPin || '201208',
      status: newUser.status || 'ACTIVE',
      lastLoginIp: '192.168.46.' + Math.floor(10 + Math.random() * 80),
      lastLoginAt: undefined,
    };

    const updated = [userToCreate, ...latestUsers];
    safeStorageSet('kop46_users_db', updated);
    setUsersList(updated);
    dispatchUsersSync();

    try {
      const storedWallets = localStorage.getItem('kop46_wallets');
      const parsedWallets = safeJsonParse<Record<string, unknown>>(
        storedWallets,
        {},
        (v): v is Record<string, unknown> => isPlainObject(v)
      );
      parsedWallets[newUserId] = {
        id: `wal_${newUserId}`,
        userId: newUserId,
        balance: safeNonNegativeNumber(newUser.initialBalance, 0),
        dailySpent: 0,
        dailyLimit: safeNonNegativeNumber(newUser.spendingLimit, 50000) || 50000,
        lastSpentDate: new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString(),
      };
      safeStorageSet('kop46_wallets', parsedWallets);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('kop46:wallet-sync', { detail: parsedWallets[newUserId] }));
      }
    } catch (e) {
      console.error('Error creating wallet for new user', e);
    }

    return {
      success: true,
      user: userToCreate,
      message: `Akun ${userToCreate.fullName} (@${userToCreate.username}) berhasil ditambahkan dan siap digunakan!`,
    };
  };

  const updateUser = async (
    userId: string,
    updatedFields: Partial<User>
  ): Promise<{ success: boolean; message?: string }> => {
    if (getApiAuthToken()) {
      const apiRes = await apiRequest<{ success: boolean; user?: User; message?: string }>(
        `/api/users/${encodeURIComponent(userId)}`,
        {
          method: 'PUT',
          body: JSON.stringify(updatedFields),
        }
      );
      if (apiRes.available) {
        if (!apiRes.ok || !apiRes.data?.user) {
          return { success: false, message: apiRes.data?.message || 'Gagal memperbarui akun pengguna.' };
        }
        const savedUser = apiRes.data.user;
        setUsersList((prev) => {
          const next = safeArray(prev).map((u) => (u.id === savedUser.id ? { ...u, ...savedUser } : u));
          safeStorageSet('kop46_users_db', next);
          return next;
        });
        dispatchUsersSync();
        if (currentUser && (currentUser.id === userId || currentUser.username === userId)) {
          setCurrentUser((prev) => (prev ? { ...prev, ...savedUser } : savedUser));
        }
        return { success: true, message: apiRes.data.message };
      }
    }

    const latestUsers = getUsersFromStorage();

    let foundUser: User | null = null;
    const updated = latestUsers.map((u) => {
      if (u.id === userId || u.username === userId) {
        foundUser = { ...u, ...updatedFields };
        return foundUser;
      }
      return u;
    });

    if (!foundUser) {
      return { success: false, message: 'Pengguna tidak ditemukan.' };
    }

    safeStorageSet('kop46_users_db', updated);
    setUsersList(updated);
    dispatchUsersSync();

    if (currentUser && (currentUser.id === userId || currentUser.username === userId)) {
      const refreshed = { ...currentUser, ...updatedFields };
      setCurrentUser(refreshed);
    }

    return { success: true, message: `Data akun ${(foundUser as User).fullName} berhasil diperbarui!` };
  };

  const deleteUser = async (userId: string): Promise<{ success: boolean; message?: string }> => {
    if (getApiAuthToken()) {
      const apiRes = await apiRequest<{ success: boolean; message?: string }>(
        `/api/users/${encodeURIComponent(userId)}`,
        { method: 'DELETE' }
      );
      if (apiRes.available) {
        if (!apiRes.ok) {
          return { success: false, message: apiRes.data?.message || 'Gagal menghapus pengguna.' };
        }
        setUsersList((prev) => {
          const next = safeArray(prev).filter((u) => u.id !== userId);
          safeStorageSet('kop46_users_db', next);
          return next;
        });
        dispatchUsersSync();
        return { success: true, message: apiRes.data?.message };
      }
    }

    const latestUsers = getUsersFromStorage();

    const target = latestUsers.find((u) => u.id === userId);
    if (!target) {
      return { success: false, message: 'Pengguna tidak ditemukan.' };
    }
    if (target.username === 'admin_kop46') {
      return { success: false, message: 'Super Admin utama tidak dapat dihapus demi integritas sistem.' };
    }
    if (currentUser && currentUser.id === userId) {
      return { success: false, message: 'Tidak dapat menghapus akun yang sedang aktif digunakan login.' };
    }

    const updated = latestUsers.filter((u) => u.id !== userId);
    safeStorageSet('kop46_users_db', updated);
    setUsersList(updated);
    dispatchUsersSync();

    return { success: true, message: `Akun ${target.fullName} (@${target.username}) berhasil dihapus!` };
  };

  const deleteUsersBatch = async (
    userIds: string[]
  ): Promise<{ success: boolean; count: number; message?: string }> => {
    if (getApiAuthToken()) {
      const apiRes = await apiRequest<{ success: boolean; count?: number; message?: string }>(
        '/api/users/delete-batch',
        {
          method: 'POST',
          body: JSON.stringify({ userIds }),
        }
      );
      if (apiRes.available) {
        if (!apiRes.ok || !apiRes.data?.success) {
          return {
            success: false,
            count: 0,
            message: apiRes.data?.message || 'Tidak ada akun yang dapat dihapus.',
          };
        }
        const delSet = new Set(userIds);
        setUsersList((prev) => {
          const next = safeArray(prev).filter((u) => u.username === 'admin_kop46' || u.id === currentUser?.id || !delSet.has(u.id));
          safeStorageSet('kop46_users_db', next);
          return next;
        });
        dispatchUsersSync();
        return {
          success: true,
          count: apiRes.data.count || 0,
          message: apiRes.data.message,
        };
      }
    }

    const latestUsers = getUsersFromStorage();

    const toDelete = userIds.filter((id) => {
      const u = latestUsers.find((user) => user.id === id);
      if (!u) return false;
      if (u.username === 'admin_kop46') return false;
      if (currentUser && currentUser.id === id) return false;
      return true;
    });

    if (toDelete.length === 0) {
      return {
        success: false,
        count: 0,
        message: 'Tidak ada akun yang dapat dihapus (Super Admin & akun login saat ini dilindungi).',
      };
    }

    const updated = latestUsers.filter((u) => !toDelete.includes(u.id));
    safeStorageSet('kop46_users_db', updated);
    setUsersList(updated);
    dispatchUsersSync();

    return {
      success: true,
      count: toDelete.length,
      message: `${toDelete.length} akun pengguna berhasil dihapus secara permanen!`,
    };
  };

  const logout = () => {
    setApiAuthToken(null);
    setCurrentUser(null);
    setToken(null);
    try {
      localStorage.removeItem('kop46_auth_user');
      localStorage.removeItem('kop46_jwt_token');
    } catch {
      // ignore storage errors
    }
  };

  const restoreUsers = (newUsers: User[]) => {
    if (Array.isArray(newUsers) && newUsers.length > 0) {
      setUsersList(newUsers);
      safeStorageSet('kop46_users_db', newUsers);
      dispatchUsersSync();
      if (currentUser) {
        const stillExists = newUsers.find((u) => u.id === currentUser.id);
        if (stillExists) {
          setCurrentUser(stillExists);
        }
      }
    }
  };

  const bulkImportUsers = async (
    incomingUsers: Array<Omit<User, 'id'> & { password?: string; initialBalance?: number }>
  ): Promise<{
    success: boolean;
    addedCount: number;
    updatedCount: number;
    message: string;
    importedUsers: User[];
  }> => {
    if (getApiAuthToken()) {
      const apiRes = await apiRequest<{
        success: boolean;
        addedCount: number;
        updatedCount: number;
        importedUsers: User[];
        message: string;
      }>('/api/users/bulk-import', {
        method: 'POST',
        body: JSON.stringify({ users: incomingUsers }),
      });
      if (apiRes.available && apiRes.ok && apiRes.data?.success) {
        const refreshRes = await apiRequest<{ users?: User[] }>('/api/bootstrap');
        if (refreshRes.ok && Array.isArray(refreshRes.data?.users)) {
          syncUsersFromServer(refreshRes.data.users);
        }
        return {
          success: true,
          addedCount: apiRes.data.addedCount || 0,
          updatedCount: apiRes.data.updatedCount || 0,
          importedUsers: safeArray(apiRes.data.importedUsers),
          message: apiRes.data.message || 'Impor data berhasil.',
        };
      }
    }

    const latestUsers = getUsersFromStorage();
    let addedCount = 0;
    let updatedCount = 0;
    const workingList = [...latestUsers];
    const processedUsers: User[] = [];

    for (const item of incomingUsers) {
      const cleanUser = item.username.trim();
      const existingIdx = workingList.findIndex(
        (u) =>
          u.username.toLowerCase() === cleanUser.toLowerCase() ||
          (item.nisn && u.nisn && u.nisn === item.nisn)
      );

      const pass = item.password?.trim() || '';
      const hashed = pass ? await hashLocalPassword(pass) : '';

      if (existingIdx !== -1) {
        const existing = workingList[existingIdx];
        const updated: User = {
          ...existing,
          fullName: item.fullName || existing.fullName,
          email: item.email || existing.email,
          role: item.role || existing.role,
          nisn: item.nisn ?? existing.nisn,
          kelas: item.kelas || existing.kelas,
          avatarUrl: item.avatarUrl || existing.avatarUrl,
          passwordHash: hashed || existing.passwordHash,
          transactionPin: existing.transactionPin || item.transactionPin || '201208',
          status: 'ACTIVE',
        };
        workingList[existingIdx] = updated;
        processedUsers.push(updated);
        updatedCount++;
      } else {
        const newPassHash = hashed || (await hashLocalPassword(Math.random().toString(36).slice(2) + Date.now()));
        const newUser: User = {
          id: `usr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          fullName: item.fullName,
          username: cleanUser,
          email: item.email || `${cleanUser}@siswa.smkn46jkt.sch.id`,
          role: item.role || 'ROLE_PEMBELI',
          nisn: item.nisn,
          kelas: item.kelas,
          avatarUrl: item.avatarUrl,
          spendingLimit: item.spendingLimit || 50000,
          transactionPin: item.transactionPin || '201208',
          status: 'ACTIVE',
          passwordHash: newPassHash,
          lastLoginIp: '192.168.46.' + Math.floor(10 + Math.random() * 80),
        };
        workingList.unshift(newUser);
        processedUsers.push(newUser);
        addedCount++;
      }
    }

    safeStorageSet('kop46_users_db', workingList);
    setUsersList(workingList);
    dispatchUsersSync();

    // Ensure newly imported buyers also have wallet entries in kop46_wallets
    try {
      const storedWallets = localStorage.getItem('kop46_wallets');
      const parsedWallets = safeJsonParse<Record<string, unknown>>(
        storedWallets,
        {},
        (v): v is Record<string, unknown> => isPlainObject(v)
      );
      let walletChanged = false;
      for (const item of incomingUsers) {
        const matched = workingList.find(
          (u) => u.username.toLowerCase() === item.username.trim().toLowerCase()
        );
        if (matched && !parsedWallets[matched.id]) {
          const newWallet = {
            id: `wal_${matched.id}`,
            userId: matched.id,
            balance: safeNonNegativeNumber(item.initialBalance, 0),
            dailySpent: 0,
            dailyLimit: safeNonNegativeNumber(matched.spendingLimit, 50000) || 50000,
            lastSpentDate: new Date().toISOString().split('T')[0],
            updatedAt: new Date().toISOString(),
          };
          parsedWallets[matched.id] = newWallet;
          walletChanged = true;
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('kop46:wallet-sync', { detail: newWallet }));
          }
        }
      }
      if (walletChanged) {
        safeStorageSet('kop46_wallets', parsedWallets);
      }
    } catch (e) {
      console.error('Error initializing wallets for bulk imported users:', e);
    }

    return {
      success: true,
      addedCount,
      updatedCount,
      importedUsers: processedUsers,
      message: `Impor data berhasil: ${addedCount} akun baru ditambahkan, ${updatedCount} akun diperbarui.`,
    };
  };

  const hasRole = (roles: UserRole | UserRole[]) => {
    if (!currentUser) return false;
    const roleList = Array.isArray(roles) ? roles : [roles];
    return roleList.some(
      (r) =>
        r === currentUser.role ||
        ((r === 'ROLE_PEMBELI' || r === 'ROLE_SISWA') &&
          (currentUser.role === 'ROLE_PEMBELI' || currentUser.role === 'ROLE_SISWA'))
    );
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        token,
        login,
        checkAdminSetupStatus,
        claimAdminPassword,
        logout,
        isAuthenticated: !!currentUser,
        hasRole,
        allUsers: usersList,
        syncUsersFromServer,
        toggleUserFreeze,
        resetUserPassword,
        updateUserRole,
        createUser,
        updateUser,
        deleteUser,
        deleteUsersBatch,
        restoreUsers,
        bulkImportUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
