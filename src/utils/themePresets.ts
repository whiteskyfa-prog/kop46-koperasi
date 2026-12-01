import { ThemePreset, UserRole } from '../types';

export type ThemeScope = 'login' | 'admin' | 'kasir' | 'pembeli' | 'kepsek';

// =========================================================================
// A. KHUSUS HALAMAN LOGIN (Latar Belakang Netral & Showcase Baris Produk)
// =========================================================================
export const LOGIN_THEMES: ThemePreset[] = [
  {
    id: 'login-crimson',
    name: 'Putih Bersih',
    subtitle: 'Tampilan terang bersih dengan aksen merah khas koperasi sekolah',
    icon: '☀️',
    role: 'ROLE_LOGIN',
    scope: 'login',
    mode: 'light',
    tagline: 'Putih Bersih & Merah Koperasi',
    gradientBadge: 'from-rose-600 to-slate-800',
    tags: ['Terang', 'Bersih', 'Resmi'],
    colors: {
      primary: '#dc2626',
      primaryHover: '#b91c1c',
      primaryLight: '#fef2f2',
      primaryRing: 'rgba(220, 38, 38, 0.35)',
      primaryRgb: '220, 38, 38',
      accent: '#475569',
      bg: '#f8fafc',
      card: '#ffffff',
      text: '#0f172a',
      border: '#e2e8f0',
    },
  },
  {
    id: 'login-midnight-space',
    name: 'Mode Gelap Klasik',
    subtitle: 'Latar gelap nyaman di mata dengan aksen biru lembut',
    icon: '🌙',
    role: 'ROLE_LOGIN',
    scope: 'login',
    mode: 'dark',
    tagline: 'Mode Gelap Nyaman & Elegan',
    gradientBadge: 'from-sky-400 via-indigo-600 to-purple-600',
    isGalaxy: true,
    tags: ['Gelap', 'Klasik', 'Nyaman'],
    colors: {
      primary: '#38bdf8',
      primaryHover: '#0284c7',
      primaryLight: '#0c4a6e',
      primaryRing: 'rgba(56, 189, 248, 0.35)',
      primaryRgb: '56, 189, 248',
      accent: '#c084fc',
      bg: '#030712',
      card: '#0f172a',
      text: '#f8fafc',
      border: '#1e293b',
    },
  },
  {
    id: 'login-frosted-glass',
    name: 'Biru Langit',
    subtitle: 'Nuansa biru muda cerah dan segar untuk tampilan siang hari',
    icon: '🌤️',
    role: 'ROLE_LOGIN',
    scope: 'login',
    mode: 'light',
    tagline: 'Biru Cerah & Bersih',
    gradientBadge: 'from-sky-500 to-cyan-400',
    isFloating: true,
    tags: ['Terang', 'Biru Cerah', 'Segar'],
    colors: {
      primary: '#0284c7',
      primaryHover: '#0369a1',
      primaryLight: '#f0f9ff',
      primaryRing: 'rgba(2, 132, 199, 0.35)',
      primaryRgb: '2, 132, 199',
      accent: '#0ea5e9',
      bg: '#f0f9ff',
      card: '#ffffff',
      text: '#0c4a6e',
      border: '#bae6fd',
    },
  },
];

// =========================================================================
// B. KHUSUS ROLE ADMIN (Dashboard Eksekutif, Command Center & High-Density)
// =========================================================================
export const ADMIN_THEMES: ThemePreset[] = [
  {
    id: 'admin-crimson-bento',
    name: 'Merah Putih Sekolah',
    subtitle: 'Tata letak rapi berlatar putih bersih dengan aksen merah tegas',
    icon: '🏫',
    role: 'ROLE_ADMIN',
    scope: 'admin',
    mode: 'light',
    tagline: 'Putih Bersih & Merah Tegas',
    gradientBadge: 'from-rose-600 via-red-500 to-slate-700',
    tags: ['Terang', 'Rapi', 'Resmi'],
    colors: {
      primary: '#e11d48',
      primaryHover: '#be123c',
      primaryLight: '#fff1f2',
      primaryRing: 'rgba(225, 29, 72, 0.35)',
      primaryRgb: '225, 29, 72',
      accent: '#64748b',
      bg: '#f8fafc',
      card: '#ffffff',
      text: '#0f172a',
      border: '#e2e8f0',
    },
  },
  {
    id: 'admin-cyber-command',
    name: 'Hijau Gelap',
    subtitle: 'Tampilan mode gelap dengan aksen hijau zamrud yang tenang',
    icon: '🌲',
    role: 'ROLE_ADMIN',
    scope: 'admin',
    mode: 'dark',
    tagline: 'Gelap Elegan & Hijau Zamrud',
    gradientBadge: 'from-emerald-500 via-teal-500 to-cyan-400',
    tags: ['Gelap', 'Hijau', 'Tenang'],
    colors: {
      primary: '#10b981',
      primaryHover: '#059669',
      primaryLight: '#064e3b',
      primaryRing: 'rgba(16, 185, 129, 0.35)',
      primaryRgb: '16, 185, 129',
      accent: '#06b6d4',
      bg: '#05090f',
      card: '#0d1522',
      text: '#e6fcf5',
      border: '#134e4a',
    },
  },
  {
    id: 'admin-monolith-slate',
    name: 'Abu Minimalis',
    subtitle: 'Nuansa abu-abu gelap profesional dengan garis pembatas tegas',
    icon: '🪨',
    role: 'ROLE_ADMIN',
    scope: 'admin',
    mode: 'dark',
    tagline: 'Abu Minimalis & Profesional',
    gradientBadge: 'from-slate-400 via-slate-600 to-slate-800',
    tags: ['Gelap', 'Minimalis', 'Formal'],
    colors: {
      primary: '#94a3b8',
      primaryHover: '#cbd5e1',
      primaryLight: '#1e293b',
      primaryRing: 'rgba(148, 163, 184, 0.35)',
      primaryRgb: '148, 163, 184',
      accent: '#38bdf8',
      bg: '#0f172a',
      card: '#1e293b',
      text: '#f8fafc',
      border: '#334155',
    },
  },
  {
    id: 'admin-emerald-luxury',
    name: 'Hijau Koperasi',
    subtitle: 'Kombinasi hijau daun dan emas lembut yang rapi dan berwibawa',
    icon: '🌿',
    role: 'ROLE_ADMIN',
    scope: 'admin',
    mode: 'light',
    tagline: 'Hijau Koperasi & Emas Lembut',
    gradientBadge: 'from-emerald-600 via-teal-600 to-amber-500',
    tags: ['Terang', 'Hijau', 'Formal'],
    colors: {
      primary: '#047857',
      primaryHover: '#065f46',
      primaryLight: '#ecfdf5',
      primaryRing: 'rgba(4, 120, 87, 0.35)',
      primaryRgb: '4, 120, 87',
      accent: '#d97706',
      bg: '#f0fdf4',
      card: '#ffffff',
      text: '#064e3b',
      border: '#a7f3d0',
    },
  },
];

// =========================================================================
// C. KHUSUS ROLE KASIR (Speed POS, High-Contrast & Tactile)
// =========================================================================
export const KASIR_THEMES: ThemePreset[] = [
  {
    id: 'kasir-clean-mint',
    name: 'Hijau Mint',
    subtitle: 'Putih cerah dengan aksen hijau mint untuk pelayanan kasir',
    icon: '🌿',
    role: 'ROLE_KASIR',
    scope: 'kasir',
    mode: 'light',
    tagline: 'Putih Cerah & Hijau Mint',
    gradientBadge: 'from-emerald-500 to-teal-400',
    tags: ['Terang', 'Kasir', 'Segar'],
    colors: {
      primary: '#10b981',
      primaryHover: '#059669',
      primaryLight: '#ecfdf5',
      primaryRing: 'rgba(16, 185, 129, 0.35)',
      primaryRgb: '16, 185, 129',
      accent: '#0ea5e9',
      bg: '#f8fafc',
      card: '#ffffff',
      text: '#0f172a',
      border: '#e2e8f0',
    },
  },
  {
    id: 'kasir-cyberpunk-fast',
    name: 'Gelap Kontras Tinggi',
    subtitle: 'Latar gelap dengan tombol kuning kontras agar mudah dibaca',
    icon: '🌙',
    role: 'ROLE_KASIR',
    scope: 'kasir',
    mode: 'dark',
    tagline: 'Gelap Kontras Tinggi',
    gradientBadge: 'from-yellow-400 via-amber-500 to-rose-500',
    tags: ['Gelap', 'Kontras Tinggi', 'Kasir'],
    colors: {
      primary: '#facc15',
      primaryHover: '#eab308',
      primaryLight: '#422006',
      primaryRing: 'rgba(250, 204, 21, 0.35)',
      primaryRgb: '250, 204, 21',
      accent: '#f43f5e',
      bg: '#05050a',
      card: '#12121e',
      text: '#ffffff',
      border: '#27273a',
    },
  },
  {
    id: 'kasir-neumorphic-soft',
    name: 'Krem Hangat',
    subtitle: 'Warna krem hangat dengan tombol lembut yang nyaman di mata',
    icon: '☕',
    role: 'ROLE_KASIR',
    scope: 'kasir',
    mode: 'light',
    tagline: 'Krem Hangat & Nyaman',
    gradientBadge: 'from-orange-400 to-amber-500',
    tags: ['Terang', 'Hangat', 'Lembut'],
    colors: {
      primary: '#ea580c',
      primaryHover: '#c2410c',
      primaryLight: '#fff7ed',
      primaryRing: 'rgba(234, 88, 12, 0.35)',
      primaryRgb: '234, 88, 12',
      accent: '#f59e0b',
      bg: '#fdfaf7',
      card: '#ffffff',
      text: '#431407',
      border: '#fed7aa',
    },
  },
  {
    id: 'kasir-cobalt-matrix',
    name: 'Biru Akademik',
    subtitle: 'Biru akademik cerah dan rapi untuk tampilan daftar barang kasir',
    icon: '📘',
    role: 'ROLE_KASIR',
    scope: 'kasir',
    mode: 'light',
    tagline: 'Biru Akademik & Rapi',
    gradientBadge: 'from-blue-600 to-indigo-700',
    tags: ['Terang', 'Biru Akademik', 'Kasir'],
    colors: {
      primary: '#2563eb',
      primaryHover: '#1d4ed8',
      primaryLight: '#eff6ff',
      primaryRing: 'rgba(37, 99, 235, 0.35)',
      primaryRgb: '37, 99, 235',
      accent: '#f59e0b',
      bg: '#f1f5f9',
      card: '#ffffff',
      text: '#0f172a',
      border: '#cbd5e1',
    },
  },
];

// =========================================================================
// D. KHUSUS ROLE PEMBELI / SISWA
// =========================================================================
export const PEMBELI_THEMES: ThemePreset[] = [
  {
    id: 'pembeli-cyber-neon',
    name: 'Ungu Malam',
    subtitle: 'Mode gelap dengan sentuhan ungu lembut yang modern',
    icon: '🪻',
    role: 'ROLE_PEMBELI',
    scope: 'pembeli',
    mode: 'dark',
    tagline: 'Gelap & Ungu Lembut',
    gradientBadge: 'from-purple-600 via-violet-600 to-pink-500',
    tags: ['Gelap', 'Modern', 'Ungu'],
    colors: {
      primary: '#8b5cf6',
      primaryHover: '#7c3aed',
      primaryLight: '#2e1065',
      primaryRing: 'rgba(139, 92, 246, 0.35)',
      primaryRgb: '139, 92, 246',
      accent: '#ec4899',
      bg: '#0f172a',
      card: '#1e1b4b',
      text: '#f1f5f9',
      border: '#312e81',
    },
  },
  {
    id: 'pembeli-deep-space-galaxy',
    name: 'Biru Malam Tenang',
    subtitle: 'Latar malam gelap dengan aksen ungu dan biru langit lembut',
    icon: '🌌',
    role: 'ROLE_PEMBELI',
    scope: 'pembeli',
    mode: 'dark',
    tagline: 'Mode Malam & Biru Langit',
    gradientBadge: 'from-purple-600 via-fuchsia-600 to-cyan-400',
    isGalaxy: true,
    isFloating: true,
    tags: ['Gelap', 'Malam', 'Tenang'],
    colors: {
      primary: '#c084fc',
      primaryHover: '#a855f7',
      primaryLight: '#3b0764',
      primaryRing: 'rgba(192, 132, 252, 0.35)',
      primaryRgb: '192, 132, 252',
      accent: '#22d3ee',
      bg: '#05010d',
      card: '#130924',
      text: '#faf5ff',
      border: '#581c87',
    },
  },
  {
    id: 'pembeli-neo-brutalist',
    name: 'Ceria Kontras',
    subtitle: 'Gaya cerah bertepi tegas dengan aksen merah muda dan kuning',
    icon: '🎨',
    role: 'ROLE_PEMBELI',
    scope: 'pembeli',
    mode: 'light',
    tagline: 'Cerah & Tepi Tegas',
    gradientBadge: 'from-rose-500 via-pink-500 to-yellow-400',
    tags: ['Terang', 'Cerah', 'Tegas'],
    colors: {
      primary: '#ff3366',
      primaryHover: '#e62254',
      primaryLight: '#ffe6ee',
      primaryRing: 'rgba(255, 51, 102, 0.35)',
      primaryRgb: '255, 51, 102',
      accent: '#facc15',
      bg: '#fffdf5',
      card: '#ffffff',
      text: '#111111',
      border: '#000000',
    },
  },
  {
    id: 'pembeli-sakura-aurora',
    name: 'Pastel Lembut',
    subtitle: 'Nuansa merah muda pastel dengan latar krem hangat yang lembut',
    icon: '🌸',
    role: 'ROLE_PEMBELI',
    scope: 'pembeli',
    mode: 'light',
    tagline: 'Merah Muda Pastel & Krem',
    gradientBadge: 'from-pink-400 via-rose-300 to-pink-500',
    tags: ['Terang', 'Pastel', 'Lembut'],
    colors: {
      primary: '#ec4899',
      primaryHover: '#db2777',
      primaryLight: '#fdf2f8',
      primaryRing: 'rgba(236, 72, 153, 0.35)',
      primaryRgb: '236, 72, 153',
      accent: '#f43f5e',
      bg: '#fff1f2',
      card: '#ffffff',
      text: '#831843',
      border: '#fbcfe8',
    },
  },
  {
    id: 'pembeli-matcha-zen',
    name: 'Hijau Sage',
    subtitle: 'Hijau sage menenangkan dengan latar putih gading bersih',
    icon: '🍃',
    role: 'ROLE_PEMBELI',
    scope: 'pembeli',
    mode: 'light',
    tagline: 'Hijau Sage & Putih Gading',
    gradientBadge: 'from-emerald-600 via-green-500 to-lime-400',
    tags: ['Terang', 'Alami', 'Tenang'],
    colors: {
      primary: '#15803d',
      primaryHover: '#166534',
      primaryLight: '#f0fdf4',
      primaryRing: 'rgba(21, 128, 61, 0.35)',
      primaryRgb: '21, 128, 61',
      accent: '#84cc16',
      bg: '#fbfbf6',
      card: '#ffffff',
      text: '#14532d',
      border: '#dcfce7',
    },
  },
];

// All themes combined for lookup
export const ALL_THEMES: ThemePreset[] = [
  ...LOGIN_THEMES,
  ...ADMIN_THEMES,
  ...KASIR_THEMES,
  ...PEMBELI_THEMES,
];

// Global & per-role override LocalStorage key resolvers
export const GLOBAL_THEME_STORAGE_KEY = 'kop46_theme_global';

export const getThemeStorageKey = (scope: ThemeScope): string => {
  return `kop46_theme_${scope}`;
};

export const getThemeOverrideStorageKey = (scope: ThemeScope): string | null => {
  if (scope === 'login') return null;
  return `kop46_theme_override_${scope}`;
};

// Retrieve default theme per scope
export const getDefaultThemeForScope = (scope: ThemeScope): ThemePreset => {
  switch (scope) {
    case 'login':
      return LOGIN_THEMES[0]; // Clean Executive Crimson
    case 'admin':
      return ADMIN_THEMES[0]; // Crimson Bento Grid
    case 'kepsek':
      return ADMIN_THEMES[3]; // Royal Emerald Luxury
    case 'kasir':
      return KASIR_THEMES[0]; // Clean POS Mint
    case 'pembeli':
      return PEMBELI_THEMES[0]; // Cyber Neon Violet PWA
  }
};

// Retrieve themes array per scope
export const getThemesForScope = (scope: ThemeScope): ThemePreset[] => {
  switch (scope) {
    case 'login':
      return LOGIN_THEMES;
    case 'admin':
      return ADMIN_THEMES;
    case 'kepsek':
      return ADMIN_THEMES;
    case 'kasir':
      return KASIR_THEMES;
    case 'pembeli':
      return PEMBELI_THEMES;
  }
};

// Backwards compatibility helpers
export const getDefaultThemeForRole = (role?: UserRole): ThemePreset => {
  if (role === 'ROLE_ADMIN') return ADMIN_THEMES[0];
  if (role === 'ROLE_KEPSEK' || role === 'ROLE_OWNER') return ADMIN_THEMES[3];
  if (role === 'ROLE_KASIR') return KASIR_THEMES[0];
  return PEMBELI_THEMES[0];
};

export const getThemesForRole = (role?: UserRole): ThemePreset[] => {
  if (role === 'ROLE_ADMIN' || role === 'ROLE_KEPSEK' || role === 'ROLE_OWNER') return ADMIN_THEMES;
  if (role === 'ROLE_KASIR') return KASIR_THEMES;
  return PEMBELI_THEMES;
};
