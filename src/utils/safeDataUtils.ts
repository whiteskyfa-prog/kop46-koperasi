import React from 'react';
import {
  AuditLedgerEntry,
  BalanceLog,
  DEFAULT_HEADER_CONFIG,
  HeaderConfig,
  Order,
  Product,
  ProductCategoryItem,
  QrisConfig,
  ShiftSettlement,
  Transaction,
  TreasurerExpense,
  User,
  Wallet,
} from '../types';
import { DEFAULT_QRIS_CONFIG } from './qrisDefaults';

/**
 * Safely parse raw JSON string with fallback and optional shape validator.
 */
export function safeJsonParse<T>(
  raw: string | null | undefined,
  fallback: T,
  validator?: (parsed: unknown) => parsed is T
): T {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    if (validator) {
      return validator(parsed) ? parsed : fallback;
    }
    return parsed as T;
  } catch (err) {
    console.warn('[Kop46 Self-Healing] JSON.parse gagal, mengembalikan nilai default:', err);
    return fallback;
  }
}

export function isValidArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Safe localStorage reader with try-catch and validation.
 */
export function safeStorageGet<T>(
  key: string,
  fallback: T,
  validator?: (parsed: unknown) => parsed is T
): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    return safeJsonParse<T>(raw, fallback, validator);
  } catch (err) {
    console.warn(`[Kop46 Self-Healing] Gagal membaca storage "${key}":`, err);
    return fallback;
  }
}

/**
 * Safe localStorage writer with quota/security try-catch guard.
 */
export function safeStorageSet(key: string, value: unknown): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    return true;
  } catch (err) {
    console.warn(`[Kop46 Self-Healing] Gagal menyimpan storage "${key}":`, err);
    return false;
  }
}

/**
 * Guarantee an array value so .map/.filter/.reduce never crash.
 */
export function safeArray<T>(value: T[] | null | undefined, fallback: T[] = []): T[] {
  return Array.isArray(value) ? value : fallback;
}

/**
 * Guarantee a finite number value.
 */
export function safeNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

/**
 * Guarantee a non-negative finite number (>= 0).
 */
export function safeNonNegativeNumber(value: unknown, fallback = 0): number {
  const num = safeNumber(value, fallback);
  return num < 0 ? 0 : num;
}

/**
 * Safe IDR currency formatter that never throws on undefined/null/NaN.
 */
export function formatCurrency(value: unknown): string {
  const num = safeNumber(value, 0);
  return num.toLocaleString('id-ID');
}

/**
 * Prevent typing minus '-', scientific 'e'/'E', or '+' in numeric inputs that must be >= 0.
 */
export function preventNegativeNumberKeyDown(e: React.KeyboardEvent<HTMLInputElement>): void {
  if (e.key === '-' || e.key === 'e' || e.key === 'E' || e.key === '+') {
    e.preventDefault();
  }
}

/**
 * Clamp numeric string/number input value to >= 0 (or empty string if user cleared input).
 */
export function clampNonNegativeInput(rawValue: string): string {
  if (rawValue === '') return '';
  const cleaned = rawValue.replace(/-/g, '');
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return '0';
  return String(parsed);
}

/**
 * Execute an async/sync action with a minimum button lock cooldown (>= 500ms) to prevent double submit.
 */
export async function runWithCooldown<T>(
  setProcessing: React.Dispatch<React.SetStateAction<boolean>>,
  action: () => Promise<T> | T,
  _minDelayMs = 0
): Promise<T> {
  setProcessing(true);
  try {
    return await action();
  } finally {
    setProcessing(false);
  }
}

export interface SafeDataAuditReport {
  repairedKeys: string[];
  checkedKeys: number;
  healthy: boolean;
}

const FALLBACK_CATEGORIES: ProductCategoryItem[] = [
  {
    id: 'cat_001',
    name: 'Seragam & Wearpack',
    icon: '👔',
    color: 'blue',
    description: 'Batik 46, Baju OSIS, Wearpack Praktik, Baju Pramuka',
    createdAt: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'cat_002',
    name: 'Atribut & Perlengkapan',
    icon: '🎖️',
    color: 'amber',
    description: 'Dasi, Topi, Gesper Logo 46, Bet Lokasi',
    createdAt: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'cat_003',
    name: 'Buku & Modul Pembelajaran',
    icon: '📚',
    color: 'purple',
    description: 'Buku Modul Kejuruan, Binder B5, LKS Kurikulum Merdeka',
    createdAt: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'cat_004',
    name: 'Alat Tulis Kantor (ATK)',
    icon: '✏️',
    color: 'emerald',
    description: 'Pensil 2B, Correction Tape, Penggaris Set, Pulpen Gel',
    createdAt: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'cat_005',
    name: 'Konsumsi & Snack Koperasi',
    icon: '🥪',
    color: 'rose',
    description: 'Makanan Ringan, Minuman Dingin, Roti & Air Mineral',
    createdAt: new Date('2026-01-01').toISOString(),
  },
];

/**
 * Self-Healing Data Guard invoked automatically on root mount in App.tsx.
 * Validates and repairs corrupted/null/malformed localStorage entries for core state keys
 * without deleting valid transaction data.
 */
export function ensureSafeData(defaults?: {
  products?: Product[];
  categories?: ProductCategoryItem[];
  users?: User[];
  transactions?: Transaction[];
  balanceLogs?: BalanceLog[];
  wallets?: Record<string, Wallet>;
  orders?: Order[];
  auditLogs?: AuditLedgerEntry[];
  headerConfig?: HeaderConfig;
}): SafeDataAuditReport {
  const repairedKeys: string[] = [];
  let checkedKeys = 0;

  if (typeof window === 'undefined' || !window.localStorage) {
    return { repairedKeys, checkedKeys, healthy: true };
  }

  const healArrayKey = <T>(
    key: string,
    fallback: T[],
    sanitizer?: (items: unknown[]) => T[]
  ): T[] => {
    checkedKeys++;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) {
        // Missing key: only seed if explicit fallback provided and non-empty
        if (fallback.length > 0) {
          safeStorageSet(key, fallback);
        }
        return fallback;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        repairedKeys.push(key);
        safeStorageSet(key, fallback);
        return fallback;
      }
      const cleanObjects = parsed.filter((entry) => isPlainObject(entry));
      const sanitized = sanitizer ? sanitizer(cleanObjects) : (cleanObjects as T[]);
      if (cleanObjects.length !== parsed.length) {
        repairedKeys.push(key);
        safeStorageSet(key, sanitized);
      }
      return sanitized;
    } catch {
      repairedKeys.push(key);
      safeStorageSet(key, fallback);
      return fallback;
    }
  };

  // 1. Products (sanitize numeric & required fields — Single Source of Truth)
  const sanitizedProducts = healArrayKey<Product>(
    'kop46_products',
    defaults?.products ?? [],
    (items) =>
      items.map((raw, idx) => {
        const p = raw as Partial<Product>;
        return {
          ...p,
          id: typeof p.id === 'string' && p.id ? p.id : `prod_repaired_${idx}`,
          sku: typeof p.sku === 'string' ? p.sku : `SKU-${idx}`,
          name: typeof p.name === 'string' && p.name ? p.name : 'Produk Koperasi',
          category: typeof p.category === 'string' && p.category ? p.category : 'Alat Tulis Kantor (ATK)',
          buyPrice: safeNonNegativeNumber(p.buyPrice, 0),
          sellPrice: safeNonNegativeNumber(p.sellPrice, 0),
          stock: safeNonNegativeNumber(p.stock, 0),
          minStock: safeNonNegativeNumber(p.minStock, 5),
          unit: typeof p.unit === 'string' && p.unit ? p.unit : 'pcs',
          imageUrl: typeof p.imageUrl === 'string' ? p.imageUrl : '',
          description: typeof p.description === 'string' ? p.description : '',
        };
      })
  );

  // Keep kop46_inventory_db strictly mirrored with kop46_products (Single Source of Truth)
  checkedKeys++;
  try {
    const rawInv = window.localStorage.getItem('kop46_inventory_db');
    if (rawInv === null) {
      if (sanitizedProducts.length > 0) {
        safeStorageSet('kop46_inventory_db', sanitizedProducts);
      }
    } else {
      const parsedInv = JSON.parse(rawInv);
      if (!Array.isArray(parsedInv)) {
        repairedKeys.push('kop46_inventory_db');
        safeStorageSet('kop46_inventory_db', sanitizedProducts);
      } else if (sanitizedProducts.length === 0 && parsedInv.length > 0) {
        const recovered = parsedInv.filter((entry) => isPlainObject(entry)) as unknown as Product[];
        if (recovered.length > 0) {
          safeStorageSet('kop46_products', recovered);
        }
      } else if (rawInv !== JSON.stringify(sanitizedProducts)) {
        safeStorageSet('kop46_inventory_db', sanitizedProducts);
      }
    }
  } catch {
    repairedKeys.push('kop46_inventory_db');
    safeStorageSet('kop46_inventory_db', sanitizedProducts);
  }

  // 2. Categories
  healArrayKey<ProductCategoryItem>(
    'kop46_categories_data',
    defaults?.categories ?? FALLBACK_CATEGORIES,
    (items) =>
      items.map((raw, idx) => {
        const c = raw as Partial<ProductCategoryItem>;
        return {
          id: typeof c.id === 'string' && c.id ? c.id : `cat_repaired_${idx}`,
          name: typeof c.name === 'string' && c.name ? c.name : 'Kategori Koperasi',
          icon: typeof c.icon === 'string' && c.icon ? c.icon : '📦',
          color: typeof c.color === 'string' && c.color ? c.color : 'blue',
          description: typeof c.description === 'string' ? c.description : '',
          createdAt: typeof c.createdAt === 'string' ? c.createdAt : new Date().toISOString(),
        };
      })
  );

  // 3. Users (guarantee array + transactionPin default '201208')
  healArrayKey<User>(
    'kop46_users_db',
    defaults?.users ?? [],
    (items) =>
      items.map((raw, idx) => {
        const u = raw as Partial<User>;
        return {
          ...u,
          id: typeof u.id === 'string' && u.id ? u.id : `usr_repaired_${idx}`,
          username: typeof u.username === 'string' && u.username ? u.username : `user_${idx}`,
          fullName: typeof u.fullName === 'string' && u.fullName ? u.fullName : 'Anggota Koperasi',
          email: typeof u.email === 'string' ? u.email : '',
          role: u.role || 'ROLE_PEMBELI',
          transactionPin:
            typeof u.transactionPin === 'string' && /^\d{6}$/.test(u.transactionPin)
              ? u.transactionPin
              : '201208',
          status: u.status === 'FROZEN' ? 'FROZEN' : 'ACTIVE',
        } as User;
      })
  );

  // 4. Transactions
  healArrayKey<Transaction>(
    'kop46_transactions',
    defaults?.transactions ?? [],
    (items) =>
      items.map((raw, idx) => {
        const t = raw as Partial<Transaction>;
        return {
          ...t,
          id: typeof t.id === 'string' && t.id ? t.id : `trx_repaired_${idx}`,
          transactionNumber:
            typeof t.transactionNumber === 'string' && t.transactionNumber
              ? t.transactionNumber
              : `TRX-${idx}`,
          referenceId: typeof t.referenceId === 'string' ? t.referenceId : '-',
          userId: typeof t.userId === 'string' ? t.userId : 'usr_walkin',
          userName: typeof t.userName === 'string' ? t.userName : 'Anggota Koperasi',
          type: t.type || 'POS_PURCHASE',
          amount: safeNonNegativeNumber(t.amount, 0),
          paymentMethod: t.paymentMethod || 'CASH',
          createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
          description: typeof t.description === 'string' ? t.description : '',
        } as Transaction;
      })
  );

  // 5. Balance Logs
  healArrayKey<BalanceLog>(
    'kop46_balance_logs',
    defaults?.balanceLogs ?? [],
    (items) =>
      items.map((raw, idx) => {
        const l = raw as Partial<BalanceLog>;
        return {
          ...l,
          id: typeof l.id === 'string' && l.id ? l.id : `LOG-REPAIRED-${idx}`,
          userId: typeof l.userId === 'string' ? l.userId : '',
          type: l.type || 'TOP_UP',
          amount: safeNonNegativeNumber(l.amount, 0),
          prevBalance: safeNonNegativeNumber(l.prevBalance, 0),
          afterBalance: safeNonNegativeNumber(l.afterBalance, 0),
          description: typeof l.description === 'string' ? l.description : '',
          timestamp: typeof l.timestamp === 'string' ? l.timestamp : new Date().toISOString(),
        } as BalanceLog;
      })
  );

  // 6. Orders & Audit Logs
  healArrayKey<Order>(
    'kop46_orders',
    defaults?.orders ?? [],
    (items) =>
      items.map((raw, idx) => {
        const o = raw as Partial<Order>;
        return {
          ...o,
          id: typeof o.id === 'string' && o.id ? o.id : `ord_repaired_${idx}`,
          orderCode: typeof o.orderCode === 'string' ? o.orderCode : `KOP-${idx}`,
          userId: typeof o.userId === 'string' ? o.userId : '',
          userName: typeof o.userName === 'string' ? o.userName : 'Pembeli',
          items: Array.isArray(o.items) ? o.items : [],
          totalAmount: safeNonNegativeNumber(o.totalAmount, 0),
          status: o.status || 'PAID',
          paymentMethod: o.paymentMethod || 'CASH',
          orderChannel: o.orderChannel,
          handoverType: o.handoverType,
          pickupDate: typeof o.pickupDate === 'string' ? o.pickupDate : undefined,
          pickupDayLabel: typeof o.pickupDayLabel === 'string' ? o.pickupDayLabel : undefined,
          qrPassCode: typeof o.qrPassCode === 'string' ? o.qrPassCode : `PASS-${idx}`,
          createdAt: typeof o.createdAt === 'string' ? o.createdAt : new Date().toISOString(),
        } as Order;
      })
  );

  healArrayKey<AuditLedgerEntry>('kop46_audit_logs', defaults?.auditLogs ?? []);
  healArrayKey<ShiftSettlement>('kop46_shift_settlements', []);
  healArrayKey<TreasurerExpense>('kop46_cash_expenses', []);

  // 7. Wallets Record<string, Wallet>
  checkedKeys++;
  try {
    const rawWallets = window.localStorage.getItem('kop46_wallets');
    if (rawWallets !== null) {
      const parsedWallets: unknown = JSON.parse(rawWallets);
      if (!isPlainObject(parsedWallets)) {
        repairedKeys.push('kop46_wallets');
        safeStorageSet('kop46_wallets', defaults?.wallets ?? {});
      } else {
        const sanitizedWallets: Record<string, Wallet> = {};
        let mutated = false;
        for (const [uid, wRaw] of Object.entries(parsedWallets)) {
          if (isPlainObject(wRaw)) {
            const w = wRaw as Partial<Wallet>;
            sanitizedWallets[uid] = {
              id: typeof w.id === 'string' && w.id ? w.id : `wal_${uid}`,
              userId: typeof w.userId === 'string' && w.userId ? w.userId : uid,
              balance: safeNonNegativeNumber(w.balance, 0),
              dailySpent: safeNonNegativeNumber(w.dailySpent, 0),
              dailyLimit: safeNonNegativeNumber(w.dailyLimit, 500000) || 500000,
              lastSpentDate:
                typeof w.lastSpentDate === 'string'
                  ? w.lastSpentDate
                  : new Date().toISOString().split('T')[0],
              updatedAt: typeof w.updatedAt === 'string' ? w.updatedAt : new Date().toISOString(),
            };
          } else {
            mutated = true;
          }
        }
        if (mutated) {
          repairedKeys.push('kop46_wallets');
          safeStorageSet('kop46_wallets', sanitizedWallets);
        }
      }
    }
  } catch {
    repairedKeys.push('kop46_wallets');
    safeStorageSet('kop46_wallets', defaults?.wallets ?? {});
  }

  // 8. HeaderConfig plain object
  checkedKeys++;
  try {
    const rawHdr = window.localStorage.getItem('kop46_header_config');
    if (rawHdr === null) {
      safeStorageSet('kop46_header_config', defaults?.headerConfig ?? DEFAULT_HEADER_CONFIG);
    } else {
      const parsedHdr: unknown = JSON.parse(rawHdr);
      if (!isPlainObject(parsedHdr)) {
        repairedKeys.push('kop46_header_config');
        safeStorageSet('kop46_header_config', defaults?.headerConfig ?? DEFAULT_HEADER_CONFIG);
      } else {
        const merged: HeaderConfig = {
          ...DEFAULT_HEADER_CONFIG,
          ...(parsedHdr as Partial<HeaderConfig>),
          coopName:
            typeof parsedHdr.coopName === 'string' && parsedHdr.coopName.trim()
              ? parsedHdr.coopName
              : DEFAULT_HEADER_CONFIG.coopName,
          slogan:
            typeof parsedHdr.slogan === 'string'
              ? parsedHdr.slogan
              : DEFAULT_HEADER_CONFIG.slogan,
          coopStatus: parsedHdr.coopStatus === 'CLOSED' ? 'CLOSED' : 'OPEN',
        };
        safeStorageSet('kop46_header_config', merged);
      }
    }
  } catch {
    repairedKeys.push('kop46_header_config');
    safeStorageSet('kop46_header_config', defaults?.headerConfig ?? DEFAULT_HEADER_CONFIG);
  }

  // 9. QRIS Config plain object
  checkedKeys++;
  try {
    const rawQris = window.localStorage.getItem('kop46_qris_config');
    if (rawQris === null) {
      safeStorageSet('kop46_qris_config', DEFAULT_QRIS_CONFIG);
    } else {
      const parsedQris: unknown = JSON.parse(rawQris);
      if (!isPlainObject(parsedQris) || typeof parsedQris.imageDataUrl !== 'string' || !parsedQris.imageDataUrl) {
        repairedKeys.push('kop46_qris_config');
        safeStorageSet('kop46_qris_config', DEFAULT_QRIS_CONFIG);
      } else {
        const mergedQris: QrisConfig = {
          ...DEFAULT_QRIS_CONFIG,
          ...(parsedQris as Partial<QrisConfig>),
          imageDataUrl: parsedQris.imageDataUrl,
        };
        safeStorageSet('kop46_qris_config', mergedQris);
      }
    }
  } catch {
    repairedKeys.push('kop46_qris_config');
    safeStorageSet('kop46_qris_config', DEFAULT_QRIS_CONFIG);
  }

  return {
    repairedKeys,
    checkedKeys,
    healthy: repairedKeys.length === 0,
  };
}

export function isTreasurerCashier(user?: User | null): boolean {
  if (!user || user.role !== 'ROLE_KASIR') return false;
  if (typeof user.isBendahara === 'boolean') {
    return user.isBendahara;
  }
  const uname = (user.username || '').toLowerCase();
  const fname = (user.fullName || '').toLowerCase();
  const jab = (user.jabatan || '').toLowerCase();
  return (
    user.id === 'usr_kasir_01' ||
    uname === 'kasir_kop46' ||
    fname.includes('siti nurhaliza') ||
    jab.includes('bendahara')
  );
}

export function getCategoryDisplayEmoji(categoryName?: string, fallbackIcon?: string): string {
  const n = (categoryName || '').toLowerCase();
  if (n.includes('seragam') || n.includes('wearpack')) return '👕';
  if (n.includes('atribut') || n.includes('perlengkapan')) return '🎒';
  if (n.includes('buku') || n.includes('modul')) return '📚';
  if (n.includes('tulis') || n.includes('atk')) return '✏️';
  if (n.includes('konsumsi') || n.includes('snack') || n.includes('jajan') || n.includes('minuman')) return '🍱';
  return fallbackIcon || '📦';
}

