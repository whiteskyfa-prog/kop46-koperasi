import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { ThemeMode, AccentColor, ThemePreset } from '../types';
import { useAuth } from './AuthContext';
import {
  ALL_THEMES,
  GLOBAL_THEME_STORAGE_KEY,
  ThemeScope,
  getThemeOverrideStorageKey,
} from '../utils/themePresets';

export type RoleScopeKey = Exclude<ThemeScope, 'login'>;

export interface StoredThemePreference {
  mode: ThemeMode;
  themeId: string;
}

interface ThemeContextType {
  mode: ThemeMode;
  currentTheme: ThemePreset;
  activeScope: ThemeScope;
  hasRoleOverride: boolean;
  globalPreference: StoredThemePreference;
  availableThemes: ThemePreset[];
  allPresets: ThemePreset[];
  setThemeById: (themeId: string) => void;
  toggleMode: () => void;
  setMode: (mode: ThemeMode) => void;
  resetRoleOverride: () => void;
  isThemeModalOpen: boolean;
  openThemeModal: () => void;
  closeThemeModal: () => void;
  currentPrimaryColor: string;
  // Backwards compatibility
  accent: AccentColor;
  setAccent: (accent: AccentColor) => void;
  accentColors: {
    name: string;
    primary: string;
    primaryHover: string;
    badgeBg: string;
    badgeText: string;
  };
}

export const ACCENT_VARIABLES: Record<
  AccentColor,
  {
    name: string;
    primary: string;
    primaryHover: string;
    primaryLight: string;
    primaryRing: string;
    rgb: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  indigo: {
    name: 'Corporate Indigo',
    primary: '#4f46e5',
    primaryHover: '#4338ca',
    primaryLight: '#eef2ff',
    primaryRing: 'rgba(79, 70, 229, 0.35)',
    rgb: '79, 70, 229',
    badgeBg: 'bg-indigo-50 dark:bg-indigo-950/50',
    badgeText: 'text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
  },
  emerald: {
    name: 'Emerald Health',
    primary: '#059669',
    primaryHover: '#047857',
    primaryLight: '#ecfdf5',
    primaryRing: 'rgba(5, 150, 105, 0.35)',
    rgb: '5, 150, 105',
    badgeBg: 'bg-emerald-50 dark:bg-emerald-950/50',
    badgeText: 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  },
  teal: {
    name: 'Modern Teal',
    primary: '#0d9488',
    primaryHover: '#0f766e',
    primaryLight: '#f0fdfa',
    primaryRing: 'rgba(13, 148, 136, 0.35)',
    rgb: '13, 148, 136',
    badgeBg: 'bg-teal-50 dark:bg-teal-950/50',
    badgeText: 'text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800',
  },
  rose: {
    name: 'Energetic Rose',
    primary: '#e11d48',
    primaryHover: '#be123c',
    primaryLight: '#fff1f2',
    primaryRing: 'rgba(225, 29, 72, 0.35)',
    rgb: '225, 29, 72',
    badgeBg: 'bg-rose-50 dark:bg-rose-950/50',
    badgeText: 'text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  },
  slate: {
    name: 'Clean Slate',
    primary: '#475569',
    primaryHover: '#334155',
    primaryLight: '#f8fafc',
    primaryRing: 'rgba(71, 85, 105, 0.35)',
    rgb: '71, 85, 105',
    badgeBg: 'bg-slate-100 dark:bg-slate-800',
    badgeText: 'text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700',
  },
};

const DEFAULT_GLOBAL_THEME_ID = 'login-crimson';
const DEFAULT_GLOBAL_PREFERENCE: StoredThemePreference = {
  mode: 'light',
  themeId: DEFAULT_GLOBAL_THEME_ID,
};

const isValidThemeId = (id: unknown): id is string =>
  typeof id === 'string' && ALL_THEMES.some((t) => t.id === id);

const parseThemePreference = (raw: string | null): StoredThemePreference | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredThemePreference> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const mode = parsed.mode === 'dark' || parsed.mode === 'light' ? parsed.mode : null;
    const themeId = isValidThemeId(parsed.themeId) ? parsed.themeId : null;
    if (!mode && !themeId) return null;
    const matched = themeId ? ALL_THEMES.find((t) => t.id === themeId) : undefined;
    return {
      mode: mode || matched?.mode || 'light',
      themeId: themeId || DEFAULT_GLOBAL_THEME_ID,
    };
  } catch {
    return null;
  }
};

const readGlobalThemeFromStorage = (): StoredThemePreference => {
  try {
    const parsedGlobal = parseThemePreference(localStorage.getItem(GLOBAL_THEME_STORAGE_KEY));
    if (parsedGlobal) {
      return parsedGlobal;
    }

    // Migration fallback from previous legacy keys if kop46_theme_global is not yet written
    const legacyMode = localStorage.getItem('kop46_theme_mode') || localStorage.getItem('kop46_theme');
    const legacyAccent = localStorage.getItem('kop46_theme_accent');
    if (legacyMode === 'dark' || legacyMode === 'light' || isValidThemeId(legacyAccent)) {
      const migrated: StoredThemePreference = {
        mode: legacyMode === 'dark' ? 'dark' : 'light',
        themeId: isValidThemeId(legacyAccent) ? legacyAccent : DEFAULT_GLOBAL_THEME_ID,
      };
      localStorage.setItem(GLOBAL_THEME_STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_GLOBAL_PREFERENCE;
};

const readRoleOverrideFromStorage = (scope: RoleScopeKey): StoredThemePreference | null => {
  try {
    const key = getThemeOverrideStorageKey(scope);
    if (!key) return null;
    return parseThemePreference(localStorage.getItem(key));
  } catch {
    return null;
  }
};

const writeGlobalThemeToStorage = (pref: StoredThemePreference) => {
  try {
    localStorage.setItem(GLOBAL_THEME_STORAGE_KEY, JSON.stringify(pref));
  } catch {
    // Ignore storage write errors
  }
};

const writeRoleOverrideToStorage = (scope: RoleScopeKey, pref: StoredThemePreference | null) => {
  try {
    const key = getThemeOverrideStorageKey(scope);
    if (!key) return;
    if (pref === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(pref));
    }
  } catch {
    // Ignore storage write errors
  }
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();

  // Modal Switcher State
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);

  // Active scope derived from authenticated user (or 'login' when unauthenticated)
  const activeScope: ThemeScope = useMemo(() => {
    if (!currentUser) return 'login';
    if (currentUser.role === 'ROLE_ADMIN') return 'admin';
    if (currentUser.role === 'ROLE_KASIR') return 'kasir';
    if (currentUser.role === 'ROLE_KEPSEK' || currentUser.role === 'ROLE_OWNER') return 'kepsek';
    return 'pembeli';
  }, [currentUser]);

  // 1. Global theme state (edited from Login page; inherited by any role with override === null)
  const [globalTheme, setGlobalTheme] = useState<StoredThemePreference>(readGlobalThemeFromStorage);

  // 2. Per-role override map (null = belum diatur khusus, otomatis ikut kop46_theme_global)
  const [roleOverrides, setRoleOverrides] = useState<
    Record<RoleScopeKey, StoredThemePreference | null>
  >(() => ({
    pembeli: readRoleOverrideFromStorage('pembeli'),
    kasir: readRoleOverrideFromStorage('kasir'),
    admin: readRoleOverrideFromStorage('admin'),
    kepsek: readRoleOverrideFromStorage('kepsek'),
  }));

  // Determine whether the current role has a dedicated custom override
  const hasRoleOverride = activeScope !== 'login' && roleOverrides[activeScope] !== null;

  // Effective preference for active scope: Role Override (if set) -> otherwise Global Theme
  const activePreference: StoredThemePreference = useMemo(() => {
    if (activeScope !== 'login') {
      const override = roleOverrides[activeScope];
      if (override) {
        return override;
      }
    }
    return globalTheme;
  }, [activeScope, roleOverrides, globalTheme]);

  const themeMode = activePreference.mode;

  // Build effective ThemePreset combining the active themeId + active Dark/Light mode
  const currentTheme: ThemePreset = useMemo(() => {
    const base =
      ALL_THEMES.find((t) => t.id === activePreference.themeId) ||
      ALL_THEMES.find((t) => t.id === DEFAULT_GLOBAL_THEME_ID) ||
      ALL_THEMES[0];

    if (base.mode === themeMode) {
      return base;
    }

    // Adapt surface colors cleanly for high contrast when Light/Dark mode differs from preset default
    if (themeMode === 'dark') {
      return {
        ...base,
        mode: 'dark',
        colors: {
          ...base.colors,
          primaryLight: `rgba(${base.colors.primaryRgb}, 0.18)`,
          bg: '#020617',
          card: '#0f172a',
          text: '#f8fafc',
          border: '#1e293b',
        },
      };
    }

    return {
      ...base,
      mode: 'light',
      colors: {
        ...base.colors,
        primaryLight: `rgba(${base.colors.primaryRgb}, 0.12)`,
        bg: '#f8fafc',
        card: '#ffffff',
        text: '#0f172a',
        border: '#e2e8f0',
      },
    };
  }, [activePreference.themeId, themeMode]);

  // Apply CSS Variables & sync 'dark' class on <html> whenever resolved theme changes
  useEffect(() => {
    const root = document.documentElement;
    const { colors } = currentTheme;

    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    root.style.setProperty('--primary', colors.primary);
    root.style.setProperty('--primary-hover', colors.primaryHover);
    root.style.setProperty('--primary-light', colors.primaryLight);
    root.style.setProperty('--primary-ring', colors.primaryRing);
    root.style.setProperty('--primary-rgb', colors.primaryRgb);

    root.style.setProperty('--color-primary', colors.primary);
    root.style.setProperty('--color-primary-hover', colors.primaryHover);
    root.style.setProperty('--color-primary-light', colors.primaryLight);
    root.style.setProperty('--color-accent', colors.accent);
    root.style.setProperty('--color-bg', colors.bg);
    root.style.setProperty('--color-card', colors.card);
    root.style.setProperty('--color-text', colors.text);
    root.style.setProperty('--color-border', colors.border);
  }, [themeMode, currentTheme]);

  // Internal helper: save preference to either 'kop46_theme_global' (if on Login) OR 'kop46_theme_override_<role>'
  const commitPreferenceForActiveScope = useCallback(
    (nextPref: StoredThemePreference) => {
      if (activeScope === 'login') {
        setGlobalTheme(nextPref);
        writeGlobalThemeToStorage(nextPref);
      } else {
        setRoleOverrides((prev) => ({
          ...prev,
          [activeScope]: nextPref,
        }));
        writeRoleOverrideToStorage(activeScope, nextPref);
      }
    },
    [activeScope]
  );

  // Select a theme preset from ThemeModal
  const setThemeById = useCallback(
    (themeId: string) => {
      const target = ALL_THEMES.find((t) => t.id === themeId);
      if (!target) return;
      commitPreferenceForActiveScope({
        mode: target.mode,
        themeId: target.id,
      });
    },
    [commitPreferenceForActiveScope]
  );

  // Toggle Dark / Light mode explicitly from header -> keeps active themeId, saves to login global or active role override
  const toggleMode = useCallback(() => {
    const nextMode: ThemeMode = activePreference.mode === 'light' ? 'dark' : 'light';
    commitPreferenceForActiveScope({
      mode: nextMode,
      themeId: activePreference.themeId,
    });
  }, [activePreference.mode, activePreference.themeId, commitPreferenceForActiveScope]);

  const setMode = useCallback(
    (newMode: ThemeMode) => {
      commitPreferenceForActiveScope({
        mode: newMode,
        themeId: activePreference.themeId,
      });
    },
    [activePreference.themeId, commitPreferenceForActiveScope]
  );

  // Clear custom override for the current logged-in role so it reverts to inheriting kop46_theme_global
  const resetRoleOverride = useCallback(() => {
    if (activeScope === 'login') return;
    setRoleOverrides((prev) => ({
      ...prev,
      [activeScope]: null,
    }));
    writeRoleOverrideToStorage(activeScope, null);
  }, [activeScope]);

  const openThemeModal = () => setIsThemeModalOpen(true);
  const closeThemeModal = () => setIsThemeModalOpen(false);

  // Expose all presets so unique role themes (Cyber Neon Violet PWA, Deep Space Galaxy Orbit, etc.) stay intact
  const availableThemes = useMemo(() => ALL_THEMES, []);

  // Backwards compatibility accent setter
  const setAccent = (accent: AccentColor) => {
    const mapping: Record<AccentColor, string> = {
      indigo: 'pembeli-cyber-neon',
      emerald: 'kasir-clean-mint',
      slate: 'admin-monolith-slate',
      teal: 'login-frosted-glass',
      rose: 'pembeli-sakura-aurora',
    };
    const targetThemeId = mapping[accent];
    if (targetThemeId) {
      setThemeById(targetThemeId);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        mode: themeMode,
        currentTheme,
        activeScope,
        hasRoleOverride,
        globalPreference: globalTheme,
        availableThemes,
        allPresets: ALL_THEMES,
        setThemeById,
        toggleMode,
        setMode,
        resetRoleOverride,
        isThemeModalOpen,
        openThemeModal,
        closeThemeModal,
        currentPrimaryColor: currentTheme.colors.primary,
        accent: 'indigo',
        setAccent,
        accentColors: {
          name: currentTheme.name,
          primary: currentTheme.colors.primary,
          primaryHover: currentTheme.colors.primaryHover,
          badgeBg: themeMode === 'dark' ? 'bg-slate-800' : 'bg-slate-100',
          badgeText: themeMode === 'dark' ? 'text-white' : 'text-slate-900',
        },
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
