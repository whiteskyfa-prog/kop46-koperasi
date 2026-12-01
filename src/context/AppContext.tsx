import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  Product,
  Wallet,
  Order,
  Transaction,
  AuditLedgerEntry,
  ToastMessage,
  OrderItem,
  PaymentMethod,
  OrderStatus,
  OrderChannel,
  HandoverType,
  ProductCategoryItem,
  BalanceLog,
  HeaderConfig,
  DEFAULT_HEADER_CONFIG,
  SupportTicket,
  SupportTicketStatus,
  User,
  UserRole,
  CashierShiftRecord,
  DailyCashierLock,
  CashierShiftAccessState,
  QrisConfig,
  ShiftSettlement,
  TreasurerExpense,
} from '../types';
import { useAuth } from './AuthContext';
import {
  formatCurrency,
  isPlainObject,
  isTreasurerCashier,
  safeArray,
  safeJsonParse,
  safeNonNegativeNumber,
  safeStorageGet,
  safeStorageSet,
} from '../utils/safeDataUtils';
import {
  DEFAULT_QRIS_CONFIG,
  formatIndonesianDateLabel,
  getLocalTodayDateStr,
} from '../utils/qrisDefaults';
import { apiRequest, getApiAuthToken } from '../utils/apiClient';
import {
  speakQrisPaymentSuccess,
  speakCashSaleSuccess,
  speakBuyerOrderSuccess,
  stopQrisVoice,
} from '../utils/qrisVoice';
import { SEED_PRODUCT_IMAGES, getSmartProductImage } from '../utils/productImageCatalog';

export interface QrisIncomingAlert {
  id: string;
  amount: number;
  buyerName: string;
  channelLabel: string;
  createdAt: string;
}

interface AppContextType {
  products: Product[];
  categories: ProductCategoryItem[];
  wallets: Record<string, Wallet>; // keyed by userId
  orders: Order[];
  transactions: Transaction[];
  auditLogs: AuditLedgerEntry[];
  balanceLogs: BalanceLog[];
  getUserBalanceLogs: (userIdOrUsername: string) => BalanceLog[];
  addBalanceLog: (log: Omit<BalanceLog, 'id' | 'timestamp'>) => BalanceLog;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
  qrisIncomingAlert: QrisIncomingAlert | null;
  dismissQrisIncomingAlert: () => void;
  isQrisVoiceMuted: boolean;
  toggleQrisVoiceMute: () => void;

  // Dynamic Header & Identity
  headerConfig: HeaderConfig;
  updateHeaderConfig: (newConfig: Partial<HeaderConfig>) => void;
  resetHeaderConfig: () => void;


  // Category operations
  addCategory: (category: Omit<ProductCategoryItem, 'id' | 'createdAt'>) => ProductCategoryItem;
  updateCategory: (id: string, updated: Partial<ProductCategoryItem>) => void;
  deleteCategory: (id: string, reassignToCategoryName?: string) => { success: boolean; message: string };
  
  // Wallet operations
  getUserWallet: (userId: string) => Wallet;
  topUpWallet: (
    userId: string,
    amount: number,
    cashierId: string,
    cashierName: string,
    studentDetails?: { fullName?: string; nisn?: string; kelas?: string; username?: string }
  ) => Promise<{ success: boolean; message: string; transaction?: Transaction }>;
  updateDailyLimit: (userId: string, newLimit: number) => void;

  // POS & Order operations
  createPosSale: (
    items: { product: Product; quantity: number }[],
    paymentMethod: PaymentMethod,
    cashGiven?: number,
    customerName?: string,
    options?: {
      buyerId?: string;
      buyerUsername?: string;
      buyerNisn?: string;
      buyerClass?: string;
      handoverType?: HandoverType;
      pickupDate?: string;
      notes?: string;
    }
  ) => Promise<{ success: boolean; message: string; transaction?: Transaction; order?: Order }>;
  createPreOrder: (
    items: { product: Product; quantity: number }[],
    optionsOrNotes?:
      | string
      | {
          notes?: string;
          paymentMethod?: 'CASH' | 'QRIS';
          pickupDate?: string;
          paymentProofUrl?: string;
        },
    pin?: string
  ) => Promise<{ success: boolean; message: string; order?: Order; transaction?: Transaction }>;
  approveQrisPreOrder: (
    orderId: string
  ) => Promise<{ success: boolean; message: string; order?: Order; transaction?: Transaction }>;
  rejectQrisPreOrder: (
    orderId: string,
    reason?: string
  ) => Promise<{ success: boolean; message: string; order?: Order }>;
  verifyAndDeliverPreOrder: (
    orderCodeOrPass: string,
    cashierId: string,
    cashierName: string,
    paymentOptions?: { cashReceived?: number }
  ) => Promise<{ success: boolean; message: string; order?: Order; transaction?: Transaction }>;
  updateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;

  // Dynamic QRIS Configuration
  qrisConfig: QrisConfig;
  updateQrisConfig: (imageDataUrl: string, merchantName?: string) => void;
  resetQrisConfig: () => void;

  // Bendahara Koperasi (Shift Settlements & Operational Cash Expenses)
  shiftSettlements: ShiftSettlement[];
  cashExpenses: TreasurerExpense[];
  settleCashierShift: (
    shiftId: string,
    notes?: string
  ) => { success: boolean; message: string; settlement?: ShiftSettlement };
  addTreasurerExpense: (payload: {
    date?: string;
    category: string;
    description: string;
    amount: number;
    sourceAccount: 'CASH' | 'QRIS';
  }) => { success: boolean; message: string; expense?: TreasurerExpense };

  // Inventory operations
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, product: Partial<Product>) => void;
  adjustStock: (productId: string, amount: number, reason: string) => void;
  deleteProduct: (id: string) => void;
  deleteProductsBatch: (ids: string[]) => void;
  restoreProducts: (items: Product[]) => void;
  resetDefaultCatalog: () => { restoredCount: number; keptCount: number };
  forceRecoverDefaultProducts: () => void;
  cancelOrder: (orderId: string, reason?: string) => Promise<{ success: boolean; message: string }>;
  bulkImportProducts: (
    incomingProducts: Array<Omit<Product, 'id'> & { id?: string }>
  ) => Promise<{
    success: boolean;
    addedCount: number;
    updatedCount: number;
    message: string;
    importedProducts: Product[];
  }>;
  setUserWalletBalance: (userId: string, balance: number) => void;

  // System
  resetToFactoryData: () => void;
  restoreBackupData: (backup: {
    products?: Product[];
    wallets?: Record<string, Wallet>;
    orders?: Order[];
    transactions?: Transaction[];
    auditLogs?: AuditLedgerEntry[];
    categories?: ProductCategoryItem[];
    balanceLogs?: BalanceLog[];
    headerConfig?: HeaderConfig;
  }) => { success: boolean; message: string };

  // Support Tickets (Pusat Bantuan Lintas Role)
  supportTickets: SupportTicket[];
  submitSupportTicket: (payload: {
    targetRole: UserRole;
    category: string;
    subject: string;
    message: string;
  }) => Promise<{ success: boolean; message: string; ticket?: SupportTicket }>;
  replySupportTicket: (
    ticketId: string,
    replyText: string,
    markResolved?: boolean
  ) => Promise<{ success: boolean; message: string }>;
  updateSupportTicketStatus: (
    ticketId: string,
    status: SupportTicketStatus
  ) => Promise<{ success: boolean; message: string }>;

  // Cashier Shift & Attendance (Absensi & Buka/Tutup Loket Kasir)
  cashierShifts: CashierShiftRecord[];
  activeCashierShift: CashierShiftRecord | null;
  dailyCashierLock: DailyCashierLock | null;
  cashierShiftAccess: CashierShiftAccessState;
  clockInCashier: () => { success: boolean; message: string; shift?: CashierShiftRecord };
  clockOutCashier: () => { success: boolean; message: string; shift?: CashierShiftRecord };
  getShiftTransactionCount: (shift: CashierShiftRecord) => number;
}

export function normalizeTicketRole(role?: UserRole | string): UserRole {
  if (role === 'ROLE_PEMBELI' || role === 'ROLE_SISWA') return 'ROLE_PEMBELI';
  if (role === 'ROLE_KEPSEK' || role === 'ROLE_OWNER') return 'ROLE_KEPSEK';
  if (role === 'ROLE_KASIR') return 'ROLE_KASIR';
  return 'ROLE_ADMIN';
}

export function getTicketRoleLabel(role?: UserRole | string): string {
  const canonical = normalizeTicketRole(role);
  if (canonical === 'ROLE_ADMIN') return 'Admin Koperasi';
  if (canonical === 'ROLE_KASIR') return 'Kasir Loket';
  if (canonical === 'ROLE_KEPSEK') return 'Kepala Sekolah';
  return 'Pembeli / Siswa';
}

export const INITIAL_CATEGORIES: ProductCategoryItem[] = [
  {
    id: 'cat_001',
    name: 'Seragam & Wearpack',
    icon: '👕',
    color: 'blue',
    description: 'Batik 46, Baju OSIS, Wearpack Praktik, Baju Pramuka',
    createdAt: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'cat_002',
    name: 'Atribut & Perlengkapan',
    icon: '🎒',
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
    icon: '🍱',
    color: 'rose',
    description: 'Makanan Ringan, Minuman Dingin, Roti & Air Mineral',
    createdAt: new Date('2026-01-01').toISOString(),
  },
];

export const CURRENT_DB_VERSION = 'kop46_v3_full_recovery';

export const INITIAL_PRODUCTS: Product[] = [
  // A. KATEGORI SERAGAM & WEARPACK (6 items)
  {
    id: 'prod_001',
    sku: 'SRG-BTK-46',
    name: 'Seragam Batik Resmi 46',
    category: 'Seragam & Wearpack',
    buyPrice: 100000,
    sellPrice: 125000,
    stock: 150,
    minStock: 25,
    imageUrl: SEED_PRODUCT_IMAGES.prod_001,
    description: 'Kemeja batik resmi identitas siswa SMKN 46 Jakarta bahan katun primisima adem.',
    barcode: '8991001001',
    isPopular: true,
  },
  {
    id: 'prod_002',
    sku: 'SRG-WRP-46',
    name: 'Wearpack Praktik Kejuruan PPLG/AKL/BR',
    category: 'Seragam & Wearpack',
    buyPrice: 115000,
    sellPrice: 145000,
    stock: 120,
    minStock: 20,
    imageUrl: SEED_PRODUCT_IMAGES.prod_002,
    description: 'Baju kerja lapangan dan lab praktik kejuruan resmi siswa SMKN 46 bahan drill premium tebal dan nyaman.',
    barcode: '8991001002',
    isPopular: true,
  },
  {
    id: 'prod_003',
    sku: 'SRG-OLG-46',
    name: 'Baju & Celana Olahraga (Satu Stel)',
    category: 'Seragam & Wearpack',
    buyPrice: 110000,
    sellPrice: 140000,
    stock: 100,
    minStock: 20,
    imageUrl: SEED_PRODUCT_IMAGES.prod_003,
    description: 'Satu set kaos dry-fit dan celana training olahraga bertuliskan identitas SMKN 46 Jakarta.',
    barcode: '8991001003',
    isPopular: true,
  },
  {
    id: 'prod_004',
    sku: 'SRG-ALM-46',
    name: 'Jas Almamater SMKN 46',
    category: 'Seragam & Wearpack',
    buyPrice: 140000,
    sellPrice: 175000,
    stock: 80,
    minStock: 15,
    imageUrl: SEED_PRODUCT_IMAGES.prod_004,
    description: 'Jas almamater resmi SMKN 46 Jakarta dengan badge bordir emas identitas kebanggaan sekolah.',
    barcode: '8991001004',
    isPopular: true,
  },
  {
    id: 'prod_005',
    sku: 'SRG-OSI-46',
    name: 'Baju OSIS Putih & Celana/Rok Abu-Abu',
    category: 'Seragam & Wearpack',
    buyPrice: 105000,
    sellPrice: 135000,
    stock: 200,
    minStock: 30,
    imageUrl: SEED_PRODUCT_IMAGES.prod_005,
    description: 'Seragam harian nasional kemeja putih katun TC dan celana/rok abu-abu bahan famatex rapi.',
    barcode: '8991001005',
    isPopular: true,
  },
  {
    id: 'prod_006',
    sku: 'SRG-PRM-46',
    name: 'Seragam Pramuka Lengkap',
    category: 'Seragam & Wearpack',
    buyPrice: 110000,
    sellPrice: 140000,
    stock: 110,
    minStock: 20,
    imageUrl: SEED_PRODUCT_IMAGES.prod_006,
    description: 'Seragam pramuka penegak lengan pendek cokelat muda dan celana/rok cokelat tua standar Kwarnas.',
    barcode: '8991001006',
    isPopular: false,
  },

  // B. KATEGORI ATRIBUT & PERLENGKAPAN (6 items)
  {
    id: 'prod_007',
    sku: 'ATB-DSI-46',
    name: 'Dasi Panjang Abu-Abu 46 / Dasi Pramuka',
    category: 'Atribut & Perlengkapan',
    buyPrice: 12000,
    sellPrice: 20000,
    stock: 250,
    minStock: 40,
    imageUrl: SEED_PRODUCT_IMAGES.prod_007,
    description: 'Dasi panjang bordir logo SMKN 46 dan dasi/kacu pramuka penegak bahan halus.',
    barcode: '8991001007',
    isPopular: true,
  },
  {
    id: 'prod_008',
    sku: 'ATB-GSP-46',
    name: 'Gesper Logam Logo 46',
    category: 'Atribut & Perlengkapan',
    buyPrice: 18000,
    sellPrice: 30000,
    stock: 180,
    minStock: 30,
    imageUrl: SEED_PRODUCT_IMAGES.prod_008,
    description: 'Ikat pinggang nilon tebal hitam kepala logam timbul emboss logo resmi SMKN 46 Jakarta.',
    barcode: '8991001008',
    isPopular: true,
  },
  {
    id: 'prod_009',
    sku: 'ATB-BET-46',
    name: 'Paket Bet Lokasi & OSIS 46',
    category: 'Atribut & Perlengkapan',
    buyPrice: 8000,
    sellPrice: 15000,
    stock: 300,
    minStock: 50,
    imageUrl: SEED_PRODUCT_IMAGES.prod_009,
    description: 'Satu set badge bordir komputer: Bet Lokasi DKI Jakarta, Bet Sekolah SMKN 46, dan Lambang OSIS.',
    barcode: '8991001009',
    isPopular: true,
  },
  {
    id: 'prod_010',
    sku: 'ATB-TPI-46',
    name: 'Topi Sekolah SMKN 46',
    category: 'Atribut & Perlengkapan',
    buyPrice: 15000,
    sellPrice: 25000,
    stock: 200,
    minStock: 30,
    imageUrl: SEED_PRODUCT_IMAGES.prod_010,
    description: 'Topi upacara bendera bahan drill bordir logo SMKN 46 dan bagian belakang karet pas kepala.',
    barcode: '8991001010',
    isPopular: true,
  },
  {
    id: 'prod_011',
    sku: 'ATB-KKS-46',
    name: 'Kaos Kaki Logo 46 (Hitam/Putih)',
    category: 'Atribut & Perlengkapan',
    buyPrice: 8000,
    sellPrice: 15000,
    stock: 300,
    minStock: 50,
    imageUrl: SEED_PRODUCT_IMAGES.prod_011,
    description: 'Kaos kaki rajut spandex lembut tebal menyerap keringat dengan rajutan logo SMKN 46.',
    barcode: '8991001011',
    isPopular: true,
  },
  {
    id: 'prod_012',
    sku: 'ATB-KRD-46',
    name: 'Kerudung Berlogo SMKN 46 (Putih OSIS, Cokelat Pramuka, Hitam)',
    category: 'Atribut & Perlengkapan',
    buyPrice: 22000,
    sellPrice: 32000,
    stock: 45,
    minStock: 15,
    imageUrl: SEED_PRODUCT_IMAGES.prod_012,
    description: 'Jilbab segi empat voal premium dengan sablon logo SMKN 46 rapi dan tegak di dahi.',
    barcode: '8991001012',
    isPopular: true,
  },

  // C. KATEGORI ALAT TULIS KANTOR (ATK) (4 items)
  {
    id: 'prod_013',
    sku: 'ATK-BND-B5',
    name: 'Binder B5 Kulit Kop46',
    category: 'Alat Tulis Kantor (ATK)',
    buyPrice: 28000,
    sellPrice: 38000,
    stock: 90,
    minStock: 20,
    imageUrl: SEED_PRODUCT_IMAGES.prod_013,
    description: 'Binder note ukuran B5 bahan cover kulit sintetis eksklusif grafir Kop46 dengan 26 ring besi.',
    barcode: '8991001013',
    isPopular: true,
  },
  {
    id: 'prod_014',
    sku: 'ATK-TPX-COR',
    name: 'Correction Tape / Tipe-X Joyko Set',
    category: 'Alat Tulis Kantor (ATK)',
    buyPrice: 5500,
    sellPrice: 8000,
    stock: 95,
    minStock: 25,
    imageUrl: SEED_PRODUCT_IMAGES.prod_014,
    description: 'Pita koreksi tipe-x kertas kering instan Joyko panjang 12 meter anti kusut.',
    barcode: '8991001014',
    isPopular: true,
  },
  {
    id: 'prod_015',
    sku: 'ATK-PUL-GEL',
    name: 'Pulpen Gel Black/Blue',
    category: 'Alat Tulis Kantor (ATK)',
    buyPrice: 3000,
    sellPrice: 4500,
    stock: 180,
    minStock: 40,
    imageUrl: SEED_PRODUCT_IMAGES.prod_015,
    description: 'Pulpen gel 0.5mm mata jarum anti macet dan cepat kering untuk catatan rapi.',
    barcode: '8991001015',
    isPopular: true,
  },
  {
    id: 'prod_016',
    sku: 'ATK-DFO-PCK',
    name: 'Kertas Double Folio (1 Pack)',
    category: 'Alat Tulis Kantor (ATK)',
    buyPrice: 14000,
    sellPrice: 18000,
    stock: 74,
    minStock: 20,
    imageUrl: SEED_PRODUCT_IMAGES.prod_016,
    description: '1 pack kertas double folio bergaris isi 50 lembar tebal standar untuk tugas dan ujian sekolah.',
    barcode: '8991001016',
    isPopular: true,
  },

  // D. KATEGORI BUKU & MODUL PEMBELAJARAN (3 items)
  {
    id: 'prod_017',
    sku: 'MDL-KEJ-46',
    name: 'Modul Pembelajaran Kejuruan 46',
    category: 'Buku & Modul Pembelajaran',
    buyPrice: 32000,
    sellPrice: 42000,
    stock: 60,
    minStock: 15,
    imageUrl: SEED_PRODUCT_IMAGES.prod_017,
    description: 'Buku diktat modul praktikum kompetensi kejuruan kurikulum merdeka SMKN 46 Jakarta.',
    barcode: '8991001017',
    isPopular: true,
  },
  {
    id: 'prod_018',
    sku: 'MDL-LKS-SEM',
    name: 'Buku LKS Semester',
    category: 'Buku & Modul Pembelajaran',
    buyPrice: 18000,
    sellPrice: 24000,
    stock: 85,
    minStock: 20,
    imageUrl: SEED_PRODUCT_IMAGES.prod_018,
    description: 'Lembar kerja siswa (LKS) kumpulan ringkasan materi dan bank soal evaluasi semester.',
    barcode: '8991001018',
    isPopular: false,
  },
  {
    id: 'prod_019',
    sku: 'MDL-PKL-JRN',
    name: 'Buku Jurnal PKL / Prakerin',
    category: 'Buku & Modul Pembelajaran',
    buyPrice: 20000,
    sellPrice: 28000,
    stock: 50,
    minStock: 15,
    imageUrl: SEED_PRODUCT_IMAGES.prod_019,
    description: 'Buku laporan dan jurnal presensi kegiatan Praktik Kerja Lapangan (PKL) siswa SMKN 46.',
    barcode: '8991001019',
    isPopular: true,
  },

  // E. KATEGORI KONSUMSI & SNACK KOPERASI (4 items)
  {
    id: 'prod_020',
    sku: 'SNK-AOKA-CKL',
    name: 'Roti Aoka Panggang Cokelat / Keju',
    category: 'Konsumsi & Snack Koperasi',
    buyPrice: 2500,
    sellPrice: 3500,
    stock: 80,
    minStock: 20,
    imageUrl: SEED_PRODUCT_IMAGES.prod_020,
    description: 'Roti panggang empuk lembut isi selai cokelat legit camilan favorit siswa.',
    barcode: '8991001020',
    isPopular: true,
  },
  {
    id: 'prod_021',
    sku: 'SNK-MIN-LEM-600',
    name: 'Air Mineral Le Minerale 600ml',
    category: 'Konsumsi & Snack Koperasi',
    buyPrice: 2500,
    sellPrice: 4000,
    stock: 120,
    minStock: 25,
    imageUrl: SEED_PRODUCT_IMAGES.prod_021,
    description: 'Air mineral pegunungan segar dingin atau suhu ruang untuk hidrasi aktif siswa.',
    barcode: '8991001021',
    isPopular: true,
  },
  {
    id: 'prod_022',
    sku: 'SNK-TEH-KTK-200',
    name: 'Teh Kotak Sosro Melati 200ml',
    category: 'Konsumsi & Snack Koperasi',
    buyPrice: 3000,
    sellPrice: 4500,
    stock: 90,
    minStock: 20,
    imageUrl: SEED_PRODUCT_IMAGES.prod_022,
    description: 'Minuman teh melati asli siap minum kemasan kotak higienis dingin.',
    barcode: '8991001022',
    isPopular: true,
  },
  {
    id: 'prod_023',
    sku: 'SNK-KRP-BLD-46',
    name: 'Keripik Singkong Pedas Manis Kop46',
    category: 'Konsumsi & Snack Koperasi',
    buyPrice: 4000,
    sellPrice: 6000,
    stock: 65,
    minStock: 15,
    imageUrl: SEED_PRODUCT_IMAGES.prod_023,
    description: 'Camilan keripik singkong renyah bumbu balado khas buatan mitra UMKM koperasi.',
    barcode: '8991001023',
    isPopular: false,
  },
];

const INITIAL_WALLETS: Record<string, Wallet> = {
  usr_siswa_01: {
    id: 'wal_01',
    userId: 'usr_siswa_01',
    balance: 150000,
    dailySpent: 0,
    dailyLimit: 500000,
    lastSpentDate: new Date().toISOString().split('T')[0],
    updatedAt: new Date().toISOString(),
  },
};

const SEED_NOW_ISO = new Date().toISOString();
const SEED_ONE_HOUR_AGO = new Date(Date.now() - 60 * 60 * 1000).toISOString();
const SEED_TWO_HOURS_AGO = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
const SEED_TODAY_YMD = getLocalTodayDateStr();
const SEED_TODAY_LABEL = formatIndonesianDateLabel(SEED_TODAY_YMD);

const INITIAL_ORDERS: Order[] = [
  {
    id: 'ord_seed_03',
    orderCode: 'KOP-2026-8803',
    userId: 'usr_siswa_01',
    username: 'siswa_arya',
    userName: 'Arya Pradana Putra',
    userNisn: '20241001',
    userClass: 'XII PPLG 1',
    items: [
      {
        productId: 'prod_020',
        productName: 'Roti Aoka Panggang Cokelat / Keju',
        sku: 'SNK-AOKA-CKL',
        quantity: 2,
        unitPrice: 3500,
        subtotal: 7000,
      },
      {
        productId: 'prod_021',
        productName: 'Air Mineral Le Minerale 600ml',
        sku: 'SNK-MIN-LEM-600',
        quantity: 1,
        unitPrice: 4000,
        subtotal: 4000,
      },
    ],
    totalAmount: 11000,
    status: 'READY_FOR_PICKUP',
    paymentMethod: 'QRIS',
    orderChannel: 'ONLINE',
    handoverType: 'PRE_ORDER',
    pickupDate: SEED_TODAY_YMD,
    pickupDayLabel: SEED_TODAY_LABEL,
    pickupTime: 'Istirahat 1 (09:30 WIB)',
    qrPassCode: 'PASS-SEED-8803',
    paidAt: SEED_ONE_HOUR_AGO,
    verifiedByCashierId: 'usr_kasir_01',
    verifiedByCashierName: 'Siti Rahmawati, S.E.',
    verifiedAt: SEED_ONE_HOUR_AGO,
    createdAt: SEED_ONE_HOUR_AGO,
  },
  {
    id: 'ord_seed_02',
    orderCode: 'KOP-2026-8802',
    userId: 'usr_siswa_01',
    username: 'siswa_arya',
    userName: 'Arya Pradana Putra',
    userNisn: '20241001',
    userClass: 'XII PPLG 1',
    items: [
      {
        productId: 'prod_017',
        productName: 'Modul Pembelajaran Kejuruan 46',
        sku: 'MDL-KEJ-46',
        quantity: 1,
        unitPrice: 42000,
        subtotal: 42000,
      },
      {
        productId: 'prod_013',
        productName: 'Binder B5 Kulit Kop46',
        sku: 'ATK-BND-B5',
        quantity: 1,
        unitPrice: 38000,
        subtotal: 38000,
      },
    ],
    totalAmount: 80000,
    status: 'COMPLETED',
    paymentMethod: 'QRIS',
    orderChannel: 'ONLINE',
    handoverType: 'PRE_ORDER',
    pickupDate: SEED_TODAY_YMD,
    pickupDayLabel: SEED_TODAY_LABEL,
    pickupTime: 'Pagi (07:15 WIB)',
    qrPassCode: 'PASS-SEED-8802',
    cashierId: 'usr_kasir_01',
    cashierName: 'Siti Rahmawati, S.E.',
    paidAt: SEED_TWO_HOURS_AGO,
    verifiedByCashierId: 'usr_kasir_01',
    verifiedByCashierName: 'Siti Rahmawati, S.E.',
    verifiedAt: SEED_TWO_HOURS_AGO,
    createdAt: SEED_TWO_HOURS_AGO,
  },
  {
    id: 'ord_seed_01',
    orderCode: 'KOP-2026-8801',
    userId: 'usr_siswa_01',
    username: 'siswa_arya',
    userName: 'Arya Pradana Putra',
    userNisn: '20241001',
    userClass: 'XII PPLG 1',
    items: [
      {
        productId: 'prod_001',
        productName: 'Seragam Batik Resmi 46',
        sku: 'SRG-BTK-46',
        quantity: 1,
        unitPrice: 125000,
        subtotal: 125000,
      },
      {
        productId: 'prod_015',
        productName: 'Pulpen Gel Black/Blue',
        sku: 'ATK-PUL-GEL',
        quantity: 2,
        unitPrice: 4500,
        subtotal: 9000,
      },
    ],
    totalAmount: 134000,
    status: 'COMPLETED',
    paymentMethod: 'CASH',
    orderChannel: 'POS_DIRECT',
    handoverType: 'DIRECT',
    cashReceived: 150000,
    changeGiven: 16000,
    cashierId: 'usr_kasir_01',
    cashierName: 'Siti Rahmawati, S.E.',
    paidAt: SEED_TWO_HOURS_AGO,
    qrPassCode: 'PASS-SEED-8801',
    createdAt: SEED_TWO_HOURS_AGO,
  },
];

const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'trx_seed_03',
    transactionNumber: 'TRX-KOP-2026-8803',
    referenceId: 'KOP-2026-8803',
    userId: 'usr_siswa_01',
    username: 'siswa_arya',
    userName: 'Arya Pradana Putra',
    userNisn: '20241001',
    userClass: 'XII PPLG 1',
    type: 'PRE_ORDER',
    amount: 11000,
    paymentMethod: 'QRIS',
    orderChannel: 'ONLINE',
    handoverType: 'PRE_ORDER',
    pickupDate: SEED_TODAY_YMD,
    pickupDayLabel: SEED_TODAY_LABEL,
    items: INITIAL_ORDERS[0].items,
    cashierId: 'usr_kasir_01',
    cashierName: 'Siti Rahmawati, S.E.',
    createdAt: SEED_ONE_HOUR_AGO,
    description: 'Pre-Order QRIS (Roti Aoka x2, Air Mineral 600ml x1)',
  },
  {
    id: 'trx_seed_02',
    transactionNumber: 'TRX-KOP-2026-8802',
    referenceId: 'KOP-2026-8802',
    userId: 'usr_siswa_01',
    username: 'siswa_arya',
    userName: 'Arya Pradana Putra',
    userNisn: '20241001',
    userClass: 'XII PPLG 1',
    type: 'PRE_ORDER',
    amount: 80000,
    paymentMethod: 'QRIS',
    orderChannel: 'ONLINE',
    handoverType: 'PRE_ORDER',
    pickupDate: SEED_TODAY_YMD,
    pickupDayLabel: SEED_TODAY_LABEL,
    items: INITIAL_ORDERS[1].items,
    cashierId: 'usr_kasir_01',
    cashierName: 'Siti Rahmawati, S.E.',
    createdAt: SEED_TWO_HOURS_AGO,
    description: 'Pre-Order QRIS (Modul Kejuruan 46, Binder B5 Kulit Kop46)',
  },
  {
    id: 'trx_seed_01',
    transactionNumber: 'TRX-POS-2026-8801',
    referenceId: 'KOP-2026-8801',
    userId: 'usr_siswa_01',
    username: 'siswa_arya',
    userName: 'Arya Pradana Putra',
    userNisn: '20241001',
    userClass: 'XII PPLG 1',
    type: 'POS_PURCHASE',
    amount: 134000,
    paymentMethod: 'CASH',
    orderChannel: 'POS_DIRECT',
    handoverType: 'DIRECT',
    items: INITIAL_ORDERS[2].items,
    cashReceived: 150000,
    changeGiven: 16000,
    cashierId: 'usr_kasir_01',
    cashierName: 'Siti Rahmawati, S.E.',
    createdAt: SEED_TWO_HOURS_AGO,
    description: 'Pembelian Tunai POS (Batik Resmi 46, Pulpen Gel x2)',
  },
  {
    id: 'trx_seed_04',
    transactionNumber: 'TRX-TOPUP-2026-001',
    referenceId: 'LOG-SEED-001',
    userId: 'usr_siswa_01',
    username: 'siswa_arya',
    userName: 'Arya Pradana Putra',
    userNisn: '20241001',
    userClass: 'XII PPLG 1',
    previousBalance: 0,
    finalBalance: 150000,
    type: 'TOP_UP',
    amount: 150000,
    paymentMethod: 'CASH',
    cashierId: 'usr_kasir_01',
    cashierName: 'Siti Rahmawati, S.E.',
    createdAt: SEED_TWO_HOURS_AGO,
    description: 'Top-Up Saldo Siswa via Loket Kasir Kop46',
  },
];

const INITIAL_AUDIT_LOGS: AuditLedgerEntry[] = [
  {
    id: 'aud_seed_04',
    timestamp: SEED_ONE_HOUR_AGO,
    actorId: 'usr_kasir_01',
    actorName: 'Siti Rahmawati, S.E.',
    actorRole: 'ROLE_KASIR',
    actionType: 'QRIS_PAYMENT_APPROVED',
    referenceId: 'KOP-2026-8803',
    description: 'Verifikasi QRIS Pre-Order #KOP-2026-8803 atas nama Arya Pradana Putra (Siap Diambil)',
    deltaAmount: 11000,
  },
  {
    id: 'aud_seed_03',
    timestamp: SEED_TWO_HOURS_AGO,
    actorId: 'usr_kasir_01',
    actorName: 'Siti Rahmawati, S.E.',
    actorRole: 'ROLE_KASIR',
    actionType: 'PRE_ORDER_COMPLETED',
    referenceId: 'KOP-2026-8802',
    description: 'Penyerahan Pre-Order #KOP-2026-8802 (Modul Kejuruan & Binder B5) selesai terverifikasi',
    deltaAmount: 80000,
  },
  {
    id: 'aud_seed_02',
    timestamp: SEED_TWO_HOURS_AGO,
    actorId: 'usr_kasir_01',
    actorName: 'Siti Rahmawati, S.E.',
    actorRole: 'ROLE_KASIR',
    actionType: 'POS_SALE',
    referenceId: 'KOP-2026-8801',
    description: 'Transaksi POS Tunai #KOP-2026-8801 (Seragam Batik 46 & Pulpen Gel)',
    deltaAmount: 134000,
  },
  {
    id: 'aud_seed_01',
    timestamp: SEED_TWO_HOURS_AGO,
    actorId: 'usr_kasir_01',
    actorName: 'Siti Rahmawati, S.E.',
    actorRole: 'ROLE_KASIR',
    actionType: 'TOP_UP',
    referenceId: 'LOG-SEED-001',
    description: 'Top-Up Saldo E-Wallet Arya Pradana Putra sebesar Rp 150.000',
    deltaAmount: 150000,
    snapshotBalance: 150000,
  },
];

export const INITIAL_BALANCE_LOGS: BalanceLog[] = [
  {
    id: 'LOG-SEED-001',
    userId: 'usr_siswa_01',
    username: 'siswa_arya',
    userName: 'Arya Pradana Putra',
    userNisn: '20241001',
    userClass: 'XII PPLG 1',
    type: 'TOP_UP',
    amount: 150000,
    prevBalance: 0,
    afterBalance: 150000,
    description: 'Setoran Top-Up Awal Saldo Siswa di Loket Kasir Kop46',
    timestamp: SEED_TWO_HOURS_AGO,
    cashierId: 'usr_kasir_01',
    cashierName: 'Siti Rahmawati, S.E.',
    referenceId: 'TRX-TOPUP-2026-001',
  },
];

const INITIAL_CASH_EXPENSES: TreasurerExpense[] = [
  {
    id: 'exp_seed_01',
    date: SEED_TODAY_YMD,
    category: 'Operasional & Kemasan',
    description: 'Pembelian kertas struk thermal 58mm & kantong kemasan ramah lingkungan',
    amount: 35000,
    sourceAccount: 'CASH',
    recordedById: 'usr_kasir_01',
    recordedByName: 'Siti Rahmawati, S.E.',
    createdAt: SEED_NOW_ISO,
  },
];

export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'tkt_seed_01',
    ticketCode: 'TKT-20261126-001',
    senderId: 'usr_siswa_01',
    senderUsername: 'siswa_arya',
    senderName: 'Arya Pradana Putra',
    senderRole: 'ROLE_PEMBELI',
    senderNisn: '20241001',
    senderClass: 'XII PPLG 1',
    targetRole: 'ROLE_ADMIN',
    category: 'Pre-Order & QR Pass',
    subject: 'Konfirmasi stok Wearpack Praktik ukuran L',
    message:
      'Permisi Admin, saya ingin memastikan apakah Wearpack Praktik Kejuruan ukuran L masih tersedia di gudang untuk diambil besok saat jam istirahat?',
    status: 'WAITING',
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'tkt_seed_02',
    ticketCode: 'TKT-20261126-002',
    senderId: 'usr_kasir_01',
    senderUsername: 'kasir_kop46',
    senderName: 'Siti Rahmawati, S.E.',
    senderRole: 'ROLE_KASIR',
    targetRole: 'ROLE_ADMIN',
    category: 'Stok & Operasional Kasir',
    subject: 'Permintaan penyesuaian stok Kerudung Putih 46',
    message:
      'Admin, stok fisik Kerudung Berlogo SMKN 46 di etalase loket tinggal 6 pcs karena banyak siswa kelas X yang membeli pagi ini. Mohon restok dari gudang utama.',
    status: 'WAITING',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'tkt_seed_03',
    ticketCode: 'TKT-20261126-003',
    senderId: 'usr_kepsek_01',
    senderUsername: 'kepsek_kop46',
    senderName: 'Drs. H. Bambang Subagyo, M.Pd.',
    senderRole: 'ROLE_KEPSEK',
    targetRole: 'ROLE_ADMIN',
    category: 'Laporan & Pengawasan',
    subject: 'Rekap laporan omzet bulanan koperasi',
    message:
      'Mohon pastikan seluruh transaksi top-up dan pre-order minggu ini sudah tersinkron sebelum rapat evaluasi manajemen hari Jumat.',
    status: 'RESOLVED',
    adminReply:
      'Siap Pak Kepala Sekolah, seluruh mutasi kasir, saldo e-wallet, dan audit ledger minggu ini sudah tersinkron rapi dan siap ditinjau pada dashboard Eksekutif Kepsek.',
    repliedBy: 'M. Rizky Ramadhan, S.Kom.',
    repliedByRole: 'ROLE_ADMIN',
    repliedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    resolvedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'tkt_seed_04',
    ticketCode: 'TKT-20261126-004',
    senderId: 'usr_admin_01',
    senderUsername: 'admin_kop46',
    senderName: 'M. Rizky Ramadhan, S.Kom.',
    senderRole: 'ROLE_ADMIN',
    targetRole: 'ROLE_KASIR',
    category: 'Stok & Operasional Kasir',
    subject: 'Persiapan pembukaan loket jam istirahat',
    message:
      'Halo Kasir, mohon pastikan stok snack dan alat tulis di etalase depan sudah tertata sebelum jam istirahat pertama pukul 09.30 WIB.',
    status: 'WAITING',
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
];

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, syncUsersFromServer } = useAuth();

  const normalizeCategory = (cat: string): string => {
    if (!cat) return 'Alat Tulis Kantor (ATK)';
    const lower = cat.toLowerCase();
    if (lower.includes('seragam') || lower.includes('wearpack')) return 'Seragam & Wearpack';
    if (lower.includes('atribut') || lower.includes('kelengkapan') || lower.includes('perlengkapan')) return 'Atribut & Perlengkapan';
    if (lower.includes('buku') || lower.includes('modul') || lower.includes('pembelajaran')) return 'Buku & Modul Pembelajaran';
    if (lower.includes('tulis') || lower.includes('atk')) return 'Alat Tulis Kantor (ATK)';
    if (lower.includes('konsumsi') || lower.includes('snack') || lower.includes('makan') || lower.includes('minum')) return 'Konsumsi & Snack Koperasi';
    return cat;
  };

  const [categories, setCategories] = useState<ProductCategoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('kop46_categories_data');
      if (saved) {
        const parsed = safeJsonParse<unknown[]>(saved, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed.filter((c): c is ProductCategoryItem => isPlainObject(c));
        if (valid.length > 0) return valid;
      }
    } catch (e) {
      console.error('Error reading categories:', e);
    }
    return INITIAL_CATEGORIES;
  });

  const normalizeProductRecord = useCallback(
    (p: Partial<Product>, idx = 0, knownCategories?: ProductCategoryItem[]): Product => {
      const catSource = safeArray(knownCategories ?? categories);
      const rawCat = typeof p?.category === 'string' ? p.category.trim() : '';
      const matchesKnownCat =
        rawCat.length > 0 &&
        catSource.some((c) => c?.name?.toLowerCase() === rawCat.toLowerCase());
      const resolvedId = p?.id || `prod_safe_${idx}`;
      const resolvedName = p?.name || 'Produk Koperasi';
      const resolvedCategory = matchesKnownCat ? rawCat : normalizeCategory(rawCat);
      const rawImg = typeof p?.imageUrl === 'string' ? p.imageUrl.trim() : '';
      const isLegacyUnsplashOrEmpty = !rawImg || rawImg.includes('images.unsplash.com');
      const resolvedImageUrl = isLegacyUnsplashOrEmpty
        ? SEED_PRODUCT_IMAGES[resolvedId] || getSmartProductImage(resolvedName, resolvedCategory)
        : rawImg;
      return {
        ...p,
        id: resolvedId,
        sku: p?.sku || `SKU-${idx}`,
        name: resolvedName,
        buyPrice: safeNonNegativeNumber(p?.buyPrice, 0),
        sellPrice: safeNonNegativeNumber(p?.sellPrice, 0),
        stock: safeNonNegativeNumber(p?.stock, 0),
        minStock: safeNonNegativeNumber(p?.minStock, 5),
        unit: typeof p?.unit === 'string' && p.unit ? p.unit : 'pcs',
        category: resolvedCategory,
        imageUrl: resolvedImageUrl,
        description: p?.description || '',
      };
    },
    []
  );

  const [products, setProducts] = useState<Product[]>(() => {
    // 1. HARD RESET ON MOUNT (VERSIONING TRICK)
    let storedDbVersion: string | null = null;
    try {
      storedDbVersion = localStorage.getItem('kop46_db_version');
    } catch (e) {
      console.error(e);
    }
    if (storedDbVersion !== CURRENT_DB_VERSION) {
      const seeded = INITIAL_PRODUCTS.map((p, idx) =>
        normalizeProductRecord(p, idx, categories)
      );
      safeStorageSet('kop46_products', seeded);
      safeStorageSet('kop46_inventory_db', seeded);
      safeStorageSet('kop46_db_version', CURRENT_DB_VERSION);
      return seeded;
    }

    let rawList: Product[] = [];
    try {
      const saved =
        localStorage.getItem('kop46_products') || localStorage.getItem('kop46_inventory_db');
      if (saved) {
        const parsed = safeJsonParse<unknown[]>(saved, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed.filter((item): item is Product => isPlainObject(item));
        if (valid.length > 0) {
          rawList = valid;
        }
      }
    } catch (e) {
      console.error('Error parsing stored products:', e);
    }

    // Auto-restore seed products if stored products is empty or missing
    if (!rawList || rawList.length === 0) {
      rawList = INITIAL_PRODUCTS;
      safeStorageSet('kop46_products', INITIAL_PRODUCTS);
      safeStorageSet('kop46_inventory_db', INITIAL_PRODUCTS);
      safeStorageSet('kop46_db_version', CURRENT_DB_VERSION);
    }
    return safeArray(rawList).map((p, idx) => normalizeProductRecord(p, idx, categories));
  });

  const lastProductsJsonRef = useRef<string>('');

  const commitProducts = useCallback(
    (updater: Product[] | ((prev: Product[]) => Product[])) => {
      setProducts((prev) => {
        const rawNext = typeof updater === 'function' ? updater(safeArray(prev)) : safeArray(updater);
        const next = rawNext.map((p, idx) => normalizeProductRecord(p, idx));
        try {
          lastProductsJsonRef.current = JSON.stringify(next);
        } catch {
          // ignore
        }
        safeStorageSet('kop46_products', next);
        safeStorageSet('kop46_inventory_db', next);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('kop46:products-sync'));
        }
        return next;
      });
    },
    [normalizeProductRecord]
  );

  const [wallets, setWallets] = useState<Record<string, Wallet>>(() => {
    try {
      const saved = localStorage.getItem('kop46_wallets');
      const parsed = safeJsonParse<Record<string, Wallet>>(
        saved,
        INITIAL_WALLETS,
        (v): v is Record<string, Wallet> => isPlainObject(v)
      );
      return Object.keys(parsed).length > 0 ? { ...INITIAL_WALLETS, ...parsed } : INITIAL_WALLETS;
    } catch (e) {
      console.error('Error reading kop46_wallets:', e);
      return INITIAL_WALLETS;
    }
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('kop46_orders');
      if (saved) {
        const parsed = safeJsonParse<unknown[]>(saved, [], (v): v is unknown[] => Array.isArray(v));
        return parsed.filter((o): o is Order => isPlainObject(o));
      }
    } catch (e) {
      console.error('Error reading kop46_orders:', e);
    }
    return INITIAL_ORDERS;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const saved = localStorage.getItem('kop46_transactions');
      if (saved) {
        const parsed = safeJsonParse<unknown[]>(saved, [], (v): v is unknown[] => Array.isArray(v));
        return parsed.filter((t): t is Transaction => isPlainObject(t));
      }
    } catch (e) {
      console.error('Error reading kop46_transactions:', e);
    }
    return INITIAL_TRANSACTIONS;
  });

  const [auditLogs, setAuditLogs] = useState<AuditLedgerEntry[]>(() => {
    try {
      const saved = localStorage.getItem('kop46_audit_logs');
      if (saved) {
        const parsed = safeJsonParse<unknown[]>(saved, [], (v): v is unknown[] => Array.isArray(v));
        return parsed.filter((a): a is AuditLedgerEntry => isPlainObject(a));
      }
    } catch (e) {
      console.error('Error reading kop46_audit_logs:', e);
    }
    return INITIAL_AUDIT_LOGS;
  });

  const [balanceLogs, setBalanceLogs] = useState<BalanceLog[]>(() => {
    try {
      const saved = localStorage.getItem('kop46_balance_logs');
      if (saved) {
        const parsed = safeJsonParse<unknown[]>(saved, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed.filter((b): b is BalanceLog => isPlainObject(b));
        if (valid.length > 0) return valid;
      }
    } catch (e) {
      console.error('Error parsing stored balance logs:', e);
    }
    return INITIAL_BALANCE_LOGS;
  });

  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(() => {
    try {
      const saved = localStorage.getItem('kop46_support_tickets');
      if (saved !== null) {
        const parsed = safeJsonParse<unknown[]>(saved, [], (v): v is unknown[] => Array.isArray(v));
        const normalized = parsed
          .filter((t): t is SupportTicket => isPlainObject(t))
          .map((t) => ({
            ...t,
            senderRole: normalizeTicketRole(t.senderRole),
            targetRole: normalizeTicketRole(t.targetRole || 'ROLE_ADMIN'),
            repliedByRole: t.repliedByRole ? normalizeTicketRole(t.repliedByRole) : undefined,
          }));
        const migratedV2 = localStorage.getItem('kop46_support_tickets_v2');
        if (!migratedV2) {
          localStorage.setItem('kop46_support_tickets_v2', '1');
          const seed04 = INITIAL_SUPPORT_TICKETS.find((s) => s.id === 'tkt_seed_04');
          if (seed04 && !normalized.some((t) => t.id === seed04.id)) {
            return [...normalized, seed04];
          }
        }
        return normalized;
      }
      localStorage.setItem('kop46_support_tickets_v2', '1');
    } catch (e) {
      console.error('Error parsing stored support tickets:', e);
    }
    return INITIAL_SUPPORT_TICKETS;
  });

  const [cashierShifts, setCashierShifts] = useState<CashierShiftRecord[]>(() => {
    try {
      const saved = localStorage.getItem('kop46_cashier_shifts');
      if (saved) {
        const parsed = safeJsonParse<unknown[]>(saved, [], (v): v is unknown[] => Array.isArray(v));
        return parsed.filter((s): s is CashierShiftRecord => isPlainObject(s));
      }
    } catch (e) {
      console.error('Error reading kop46_cashier_shifts:', e);
    }
    return [];
  });

  const [dailyCashierLock, setDailyCashierLock] = useState<DailyCashierLock | null>(() => {
    try {
      const saved = localStorage.getItem('kop46_daily_cashier_lock');
      if (saved) {
        const parsed = safeJsonParse<DailyCashierLock | null>(
          saved,
          null,
          (v): v is DailyCashierLock => isPlainObject(v) && typeof v.date === 'string'
        );
        if (parsed) return parsed;
      }
    } catch (e) {
      console.error('Error reading kop46_daily_cashier_lock:', e);
    }
    return null;
  });

  const [qrisConfig, setQrisConfig] = useState<QrisConfig>(() => {
    try {
      const saved = localStorage.getItem('kop46_qris_config');
      if (saved) {
        const parsed = safeJsonParse<Partial<QrisConfig>>(
          saved,
          {},
          (v): v is Partial<QrisConfig> => isPlainObject(v)
        );
        if (typeof parsed.imageDataUrl === 'string' && parsed.imageDataUrl) {
          return { ...DEFAULT_QRIS_CONFIG, ...parsed };
        }
      }
    } catch (e) {
      console.error('Error reading kop46_qris_config:', e);
    }
    return DEFAULT_QRIS_CONFIG;
  });

  const [shiftSettlements, setShiftSettlements] = useState<ShiftSettlement[]>(() => {
    try {
      const saved = localStorage.getItem('kop46_shift_settlements');
      if (saved) {
        const parsed = safeJsonParse<unknown[]>(saved, [], (v): v is unknown[] => Array.isArray(v));
        return parsed.filter((s): s is ShiftSettlement => isPlainObject(s));
      }
    } catch (e) {
      console.error('Error reading kop46_shift_settlements:', e);
    }
    return [];
  });

  const [cashExpenses, setCashExpenses] = useState<TreasurerExpense[]>(() => {
    try {
      const saved = localStorage.getItem('kop46_cash_expenses');
      if (saved) {
        const parsed = safeJsonParse<unknown[]>(saved, [], (v): v is unknown[] => Array.isArray(v));
        return parsed.filter((c): c is TreasurerExpense => isPlainObject(c));
      }
    } catch (e) {
      console.error('Error reading kop46_cash_expenses:', e);
    }
    return INITIAL_CASH_EXPENSES;
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [qrisIncomingAlert, setQrisIncomingAlert] = useState<QrisIncomingAlert | null>(null);
  const qrisAlertTimerRef = useRef<number | null>(null);
  const [isQrisVoiceMuted, setIsQrisVoiceMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('kop46_qris_voice_muted') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('kop46_qris_voice_muted', isQrisVoiceMuted ? 'true' : 'false');
    } catch {
      // Abaikan error localStorage
    }
  }, [isQrisVoiceMuted]);

  // Sync to local storage safely (Single Source of Truth for all roles)
  useEffect(() => {
    const safeProds = safeArray(products);
    try {
      lastProductsJsonRef.current = JSON.stringify(safeProds);
    } catch {
      // ignore
    }
    safeStorageSet('kop46_products', safeProds);
    safeStorageSet('kop46_inventory_db', safeProds);
  }, [products]);

  useEffect(() => {
    safeStorageSet('kop46_wallets', wallets ?? {});
  }, [wallets]);

  useEffect(() => {
    safeStorageSet('kop46_orders', safeArray(orders));
  }, [orders]);

  useEffect(() => {
    safeStorageSet('kop46_transactions', safeArray(transactions));
  }, [transactions]);

  useEffect(() => {
    safeStorageSet('kop46_audit_logs', safeArray(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    safeStorageSet('kop46_balance_logs', safeArray(balanceLogs));
  }, [balanceLogs]);

  useEffect(() => {
    safeStorageSet('kop46_support_tickets', safeArray(supportTickets));
  }, [supportTickets]);

  useEffect(() => {
    safeStorageSet('kop46_categories_data', safeArray(categories));
  }, [categories]);

  useEffect(() => {
    safeStorageSet('kop46_cashier_shifts', safeArray(cashierShifts));
  }, [cashierShifts]);

  useEffect(() => {
    if (dailyCashierLock) {
      safeStorageSet('kop46_daily_cashier_lock', dailyCashierLock);
    }
  }, [dailyCashierLock]);

  useEffect(() => {
    safeStorageSet('kop46_qris_config', qrisConfig ?? DEFAULT_QRIS_CONFIG);
  }, [qrisConfig]);

  useEffect(() => {
    safeStorageSet('kop46_shift_settlements', safeArray(shiftSettlements));
  }, [shiftSettlements]);

  useEffect(() => {
    safeStorageSet('kop46_cash_expenses', safeArray(cashExpenses));
  }, [cashExpenses]);

  // Cross-tab localStorage sync so Role Admin, Kasir, Pembeli, and Kepala Sekolah stay 100% synchronized across tabs
  useEffect(() => {
    const handleStorageSync = (e: StorageEvent) => {
      if (!e.newValue) return;
      if (e.key === 'kop46_products' || e.key === 'kop46_inventory_db') {
        const parsed = safeJsonParse<unknown[]>(e.newValue, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed
          .filter((item): item is Product => isPlainObject(item))
          .map((p, idx) => normalizeProductRecord(p, idx));
        if (valid.length > 0 || e.newValue === '[]') {
          try {
            lastProductsJsonRef.current = JSON.stringify(valid);
          } catch {
            // ignore
          }
          setProducts(valid);
        }
      } else if (e.key === 'kop46_categories_data') {
        const parsed = safeJsonParse<unknown[]>(e.newValue, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed.filter((c): c is ProductCategoryItem => isPlainObject(c));
        if (valid.length > 0 || e.newValue === '[]') {
          setCategories(valid);
        }
      } else if (e.key === 'kop46_wallets') {
        const parsed = safeJsonParse<Record<string, Wallet>>(
          e.newValue,
          {},
          (v): v is Record<string, Wallet> => isPlainObject(v)
        );
        setWallets(parsed);
      } else if (e.key === 'kop46_orders') {
        const parsed = safeJsonParse<unknown[]>(e.newValue, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed.filter((o): o is Order => isPlainObject(o));
        if (valid.length > 0 || e.newValue === '[]') {
          setOrders(valid);
        }
      } else if (e.key === 'kop46_balance_logs') {
        const parsed = safeJsonParse<unknown[]>(e.newValue, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed.filter((b): b is BalanceLog => isPlainObject(b));
        if (valid.length > 0 || e.newValue === '[]') {
          setBalanceLogs(valid);
        }
      } else if (e.key === 'kop46_transactions') {
        const parsed = safeJsonParse<unknown[]>(e.newValue, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed.filter((t): t is Transaction => isPlainObject(t));
        if (valid.length > 0 || e.newValue === '[]') {
          setTransactions(valid);
        }
      } else if (e.key === 'kop46_audit_logs') {
        const parsed = safeJsonParse<unknown[]>(e.newValue, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed.filter((a): a is AuditLedgerEntry => isPlainObject(a));
        if (valid.length > 0 || e.newValue === '[]') {
          setAuditLogs(valid);
        }
      } else if (e.key === 'kop46_cashier_shifts') {
        const parsed = safeJsonParse<unknown[]>(e.newValue, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed.filter((s): s is CashierShiftRecord => isPlainObject(s));
        if (valid.length > 0 || e.newValue === '[]') {
          setCashierShifts(valid);
        }
      } else if (e.key === 'kop46_daily_cashier_lock') {
        const parsed = safeJsonParse<DailyCashierLock | null>(
          e.newValue,
          null,
          (v): v is DailyCashierLock => isPlainObject(v)
        );
        setDailyCashierLock(parsed);
      } else if (e.key === 'kop46_qris_config') {
        const parsed = safeJsonParse<Partial<QrisConfig>>(
          e.newValue,
          {},
          (v): v is Partial<QrisConfig> => isPlainObject(v)
        );
        if (typeof parsed.imageDataUrl === 'string' && parsed.imageDataUrl) {
          setQrisConfig({ ...DEFAULT_QRIS_CONFIG, ...parsed });
        }
      } else if (e.key === 'kop46_shift_settlements') {
        const parsed = safeJsonParse<unknown[]>(e.newValue, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed.filter((s): s is ShiftSettlement => isPlainObject(s));
        if (valid.length > 0 || e.newValue === '[]') {
          setShiftSettlements(valid);
        }
      } else if (e.key === 'kop46_cash_expenses') {
        const parsed = safeJsonParse<unknown[]>(e.newValue, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed.filter((c): c is TreasurerExpense => isPlainObject(c));
        if (valid.length > 0 || e.newValue === '[]') {
          setCashExpenses(valid);
        }
      } else if (e.key === 'kop46_header_config') {
        const parsed = safeJsonParse<Partial<HeaderConfig>>(
          e.newValue,
          {},
          (v): v is Partial<HeaderConfig> => isPlainObject(v)
        );
        setHeaderConfig((prev) => ({ ...prev, ...parsed }));
      }
    };
    const handleFocusProductSync = () => {
      try {
        const raw =
          localStorage.getItem('kop46_products') || localStorage.getItem('kop46_inventory_db');
        if (!raw || raw === lastProductsJsonRef.current) return;
        const parsed = safeJsonParse<unknown[]>(raw, [], (v): v is unknown[] => Array.isArray(v));
        const valid = parsed
          .filter((item): item is Product => isPlainObject(item))
          .map((p, idx) => normalizeProductRecord(p, idx));
        if (valid.length > 0 || raw === '[]') {
          lastProductsJsonRef.current = JSON.stringify(valid);
          setProducts(valid);
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('focus', handleFocusProductSync);
    return () => {
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('focus', handleFocusProductSync);
    };
  }, [normalizeProductRecord]);

  // Dynamic Header & Identity configuration
  const [headerConfig, setHeaderConfig] = useState<HeaderConfig>(() => {
    try {
      const saved = localStorage.getItem('kop46_header_config');
      if (saved) {
        const parsed = safeJsonParse<Partial<HeaderConfig>>(
          saved,
          {},
          (v): v is Partial<HeaderConfig> => isPlainObject(v)
        );
        return {
          ...DEFAULT_HEADER_CONFIG,
          ...parsed,
        };
      }
    } catch (e) {
      console.error('Error parsing stored header config:', e);
    }
    return DEFAULT_HEADER_CONFIG;
  });

  useEffect(() => {
    safeStorageSet('kop46_header_config', headerConfig ?? DEFAULT_HEADER_CONFIG);
  }, [headerConfig]);

  // 1. Fetch public header configuration from MySQL on mount
  useEffect(() => {
    let active = true;
    (async () => {
      const res = await apiRequest<{ success: boolean; headerConfig?: HeaderConfig }>('/api/header-config');
      if (active && res.available && res.ok && res.data?.headerConfig) {
        setHeaderConfig({ ...DEFAULT_HEADER_CONFIG, ...res.data.headerConfig });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // 2. Listen for new user wallet creation events & cross-tab kop46_wallets changes
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<Wallet>).detail;
      if (detail && detail.userId) {
        setWallets((prev) => ({ ...(prev ?? {}), [detail.userId]: detail }));
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'kop46_wallets' && e.newValue) {
        const parsed = safeJsonParse<Record<string, Wallet>>(
          e.newValue,
          {},
          (v): v is Record<string, Wallet> => isPlainObject(v)
        );
        setWallets(parsed);
      }
    };
    window.addEventListener('kop46:wallet-sync', handler);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('kop46:wallet-sync', handler);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // 3. Bootstrap all operational data from MySQL upon authenticated sign-in
  useEffect(() => {
    if (!currentUser?.id || !getApiAuthToken()) return;
    let active = true;
    (async () => {
      const res = await apiRequest<{
        success: boolean;
        users?: any[];
        categories?: ProductCategoryItem[];
        products?: Product[];
        wallets?: Record<string, Wallet>;
        orders?: Order[];
        transactions?: Transaction[];
        balanceLogs?: BalanceLog[];
        auditLogs?: AuditLedgerEntry[];
        supportTickets?: SupportTicket[];
        headerConfig?: HeaderConfig;
      }>('/api/bootstrap');

      if (!active || !res.available || !res.ok || !res.data?.success) return;
      const d = res.data;
      if (Array.isArray(d.categories) && d.categories.length > 0) setCategories(d.categories);
      if (Array.isArray(d.products) && d.products.length > 0) commitProducts(d.products);
      if (isPlainObject(d.wallets)) setWallets(d.wallets);
      if (Array.isArray(d.orders)) setOrders(d.orders);
      if (Array.isArray(d.transactions)) setTransactions(d.transactions);
      if (Array.isArray(d.balanceLogs)) setBalanceLogs(d.balanceLogs);
      if (Array.isArray(d.auditLogs)) setAuditLogs(d.auditLogs);
      if (Array.isArray(d.supportTickets)) {
        setSupportTickets(
          d.supportTickets.map((t) => ({
            ...t,
            senderRole: normalizeTicketRole(t.senderRole),
            targetRole: normalizeTicketRole(t.targetRole || 'ROLE_ADMIN'),
            repliedByRole: t.repliedByRole ? normalizeTicketRole(t.repliedByRole) : undefined,
          }))
        );
      }
      if (d.headerConfig && isPlainObject(d.headerConfig)) {
        setHeaderConfig({ ...DEFAULT_HEADER_CONFIG, ...d.headerConfig });
      }
      if (Array.isArray(d.users) && d.users.length > 0) {
        syncUsersFromServer(d.users);
      }
    })();
    return () => {
      active = false;
    };
  }, [currentUser?.id, syncUsersFromServer]);

  const updateHeaderConfig = (newConfig: Partial<HeaderConfig>) => {
    setHeaderConfig((prev) => {
      const updated: HeaderConfig = {
        ...prev,
        ...newConfig,
        lastUpdated: new Date().toISOString(),
        updatedBy: currentUser ? `${currentUser.fullName} (${currentUser.role.replace('ROLE_', '')})` : 'Administrator',
      };
      safeStorageSet('kop46_header_config', updated);
      return updated;
    });

    if (getApiAuthToken()) {
      void apiRequest<{ success: boolean; headerConfig?: HeaderConfig }>('/api/header-config', {
        method: 'PUT',
        body: JSON.stringify(newConfig),
      }).then((res) => {
        if (res.ok && res.data?.headerConfig) {
          setHeaderConfig({ ...DEFAULT_HEADER_CONFIG, ...res.data.headerConfig });
        }
      });
    }

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}_hdr`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || 'usr_admin_01',
      actorName: currentUser?.fullName || 'Administrator Kop46',
      actorRole: currentUser?.role || 'ROLE_ADMIN',
      actionType: 'SYSTEM_SETTINGS_UPDATED',
      referenceId: 'HDR-CONFIG',
      description: `Pembaruan Header Dinamis: Nama="${newConfig.coopName || 'Kop46'}", Status="${newConfig.coopStatus || 'OPEN'}", Banner=${newConfig.showAnnouncement ? 'ON' : 'OFF'}`,
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);

    addToast({
      type: 'success',
      title: 'Pengaturan Header Disimpan!',
      message: 'Perubahan nama, slogan, logo, dan status koperasi berhasil disimpan ke seluruh role.',
    });
  };

  const resetHeaderConfig = () => {
    setHeaderConfig(DEFAULT_HEADER_CONFIG);
    safeStorageSet('kop46_header_config', DEFAULT_HEADER_CONFIG);

    if (getApiAuthToken()) {
      void apiRequest<{ success: boolean; headerConfig?: HeaderConfig }>('/api/header-config/reset', {
        method: 'POST',
      }).then((res) => {
        if (res.ok && res.data?.headerConfig) {
          setHeaderConfig({ ...DEFAULT_HEADER_CONFIG, ...res.data.headerConfig });
        }
      });
    }

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}_hdr_rst`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || 'usr_admin_01',
      actorName: currentUser?.fullName || 'Administrator Kop46',
      actorRole: currentUser?.role || 'ROLE_ADMIN',
      actionType: 'SYSTEM_SETTINGS_UPDATED',
      referenceId: 'HDR-RESET',
      description: 'Reset Pengaturan Header & Identitas Koperasi ke Konfigurasi Awal (Default Kop46)',
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);
    addToast({
      type: 'info',
      title: 'Header Direset ke Default',
      message: 'Identitas dan konfigurasi header koperasi dikembalikan ke setelan awal pabrik.',
    });
  };

  const getLocalTodayStr = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  };

  const formatTimeShort = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '-';
    }
  };

  const activeCashierShift =
    safeArray(cashierShifts).find((s) => s?.status === 'ACTIVE') || null;

  const isSameCashierIdentity = (
    holderId?: string,
    holderUsername?: string,
    user?: User | null
  ) => {
    if (!user) return false;
    if (holderId && user.id && holderId === user.id) return true;
    if (
      holderUsername &&
      user.username &&
      holderUsername.toLowerCase() === user.username.toLowerCase()
    ) {
      return true;
    }
    return false;
  };

  const cashierShiftAccess: CashierShiftAccessState = (() => {
    const todayStr = getLocalTodayStr();
    const todayShiftFromList = safeArray(cashierShifts).find((s) => s?.date === todayStr) || null;
    const validDailyLock =
      dailyCashierLock && dailyCashierLock.date === todayStr ? dailyCashierLock : null;

    if (activeCashierShift) {
      const clockInTime = formatTimeShort(activeCashierShift.clockInAt);
      if (
        isSameCashierIdentity(
          activeCashierShift.cashierId,
          activeCashierShift.cashierUsername,
          currentUser
        )
      ) {
        return {
          canTransact: true,
          isMyActiveShift: true,
          isLockedByOther: false,
          lockReason: 'NONE',
          holderName: activeCashierShift.cashierName,
          holderUsername: activeCashierShift.cashierUsername,
          holderClockInTime: clockInTime,
          bannerMessage: '',
        };
      }

      return {
        canTransact: false,
        isMyActiveShift: false,
        isLockedByOther: true,
        lockReason: 'HELD_BY_OTHER',
        holderName: activeCashierShift.cashierName,
        holderUsername: activeCashierShift.cashierUsername,
        holderClockInTime: clockInTime,
        bannerMessage: `Shift Hari Ini Dipegang Oleh: ${activeCashierShift.cashierName} (Mulai pukul ${clockInTime}) — Hanya 1 kasir yang dapat bertugas dalam 1 hari.`,
      };
    }

    const holder = validDailyLock || todayShiftFromList;
    if (holder) {
      const clockInTime =
        validDailyLock?.clockInTimeLabel || formatTimeShort(holder.clockInAt);
      if (!isSameCashierIdentity(holder.cashierId, holder.cashierUsername, currentUser)) {
        return {
          canTransact: false,
          isMyActiveShift: false,
          isLockedByOther: true,
          lockReason: 'HELD_BY_OTHER',
          holderName: holder.cashierName,
          holderUsername: holder.cashierUsername,
          holderClockInTime: clockInTime,
          bannerMessage: `Shift Hari Ini Dipegang Oleh: ${holder.cashierName} (Mulai pukul ${clockInTime}) — Hanya 1 kasir yang dapat bertugas dalam 1 hari.`,
        };
      }
    }

    return {
      canTransact: false,
      isMyActiveShift: false,
      isLockedByOther: false,
      lockReason: 'NOT_OPENED',
      bannerMessage:
        'Loket kasir belum dibuka. Silakan buka shift melalui tombol "Mulai Kerja / Buka Loket" di halaman Dashboard Kasir terlebih dahulu.',
    };
  })();

  const getShiftTransactionCount = (shift: CashierShiftRecord): number => {
    const startMs = new Date(shift.clockInAt).getTime();
    const endMs = shift.clockOutAt ? new Date(shift.clockOutAt).getTime() : Date.now();
    const refs = new Set<string>();
    safeArray(transactions).forEach((t) => {
      if (!t || (t.type !== 'POS_PURCHASE' && t.type !== 'PRE_ORDER' && t.type !== 'TOP_UP')) return;
      const tMs = new Date(t.createdAt).getTime();
      if (tMs < startMs || tMs > endMs) return;
      if (!t.cashierId || t.cashierId === shift.cashierId) {
        refs.add(t.referenceId || t.transactionNumber || t.id);
      }
    });
    safeArray(auditLogs).forEach((a) => {
      if (!a || a.actionType !== 'PRE_ORDER_COMPLETED') return;
      const aMs = new Date(a.timestamp).getTime();
      if (aMs < startMs || aMs > endMs) return;
      if (!a.actorId || a.actorId === shift.cashierId) {
        refs.add(a.referenceId || a.id);
      }
    });
    return refs.size;
  };

  const formatDurationLabel = (totalSec: number) => {
    const s = Math.max(0, Math.floor(totalSec));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    return `${String(hrs).padStart(2, '0')}j ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}d`;
  };

  const syncCoopStatusOnly = (coopStatus: 'OPEN' | 'CLOSED') => {
    setHeaderConfig((prev) => {
      const updated: HeaderConfig = {
        ...prev,
        coopStatus,
        lastUpdated: new Date().toISOString(),
        updatedBy: currentUser
          ? `${currentUser.fullName} (${currentUser.role.replace('ROLE_', '')})`
          : 'Kasir Koperasi',
      };
      safeStorageSet('kop46_header_config', updated);
      return updated;
    });

    if (getApiAuthToken()) {
      void apiRequest<{ success: boolean; headerConfig?: HeaderConfig }>('/api/header-config', {
        method: 'PUT',
        body: JSON.stringify({ coopStatus }),
      });
    }
  };

  const clockInCashier = (): {
    success: boolean;
    message: string;
    shift?: CashierShiftRecord;
  } => {
    if (cashierShiftAccess.isLockedByOther) {
      addToast({
        type: 'warning',
        title: 'Shift Terkunci (1 Kasir / Hari)',
        message: cashierShiftAccess.bannerMessage,
      });
      return { success: false, message: cashierShiftAccess.bannerMessage };
    }

    if (activeCashierShift) {
      addToast({
        type: 'warning',
        title: 'Shift Sudah Aktif',
        message: `Loket saat ini sedang dibuka oleh ${activeCashierShift.cashierName}.`,
      });
      return { success: false, message: 'Shift kasir sudah aktif.' };
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const dateStr = getLocalTodayStr();
    const cashierId = currentUser?.id || 'usr_kasir_01';
    const cashierName = currentUser?.fullName || 'Petugas Kasir';
    const timeLabel = now.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const shortTimeLabel = now.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newShift: CashierShiftRecord = {
      id: `SHF-${now.getTime()}`,
      date: dateStr,
      cashierId,
      cashierName,
      cashierUsername: currentUser?.username,
      clockInAt: nowIso,
      totalTransactions: 0,
      status: 'ACTIVE',
    };

    const newDailyLock: DailyCashierLock = {
      date: dateStr,
      cashierId,
      cashierName,
      cashierUsername: currentUser?.username,
      clockInAt: nowIso,
      clockInTimeLabel: shortTimeLabel,
      status: 'ACTIVE',
    };

    setCashierShifts((prev) => {
      const next = [newShift, ...safeArray(prev)];
      safeStorageSet('kop46_cashier_shifts', next);
      return next;
    });
    setDailyCashierLock(newDailyLock);
    safeStorageSet('kop46_daily_cashier_lock', newDailyLock);
    syncCoopStatusOnly('OPEN');

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}_in`,
      timestamp: nowIso,
      actorId: cashierId,
      actorName: cashierName,
      actorRole: 'ROLE_KASIR',
      actionType: 'CASHIER_CLOCK_IN',
      referenceId: newShift.id,
      description: `Absensi Kasir (Buka Loket / Clock-In): ${cashierName} memulai shift kerja pukul ${timeLabel} • Status Toko: BUKA`,
    };
    setAuditLogs((prev) => {
      const next = [auditEntry, ...safeArray(prev)];
      safeStorageSet('kop46_audit_logs', next);
      return next;
    });

    addToast({
      type: 'success',
      title: 'Loket Dibuka & Shift Dimulai',
      message: `Selamat bertugas, ${cashierName}! 👋 Clock-In pukul ${timeLabel} • Status loket: BUKA`,
    });

    return { success: true, message: 'Shift dimulai', shift: newShift };
  };

  const clockOutCashier = (): {
    success: boolean;
    message: string;
    shift?: CashierShiftRecord;
  } => {
    if (!activeCashierShift) {
      addToast({
        type: 'warning',
        title: 'Tidak Ada Shift Aktif',
        message: 'Silakan lakukan Buka Loket (Clock-In) terlebih dahulu.',
      });
      return { success: false, message: 'Tidak ada shift aktif.' };
    }

    if (
      !isSameCashierIdentity(
        activeCashierShift.cashierId,
        activeCashierShift.cashierUsername,
        currentUser
      )
    ) {
      addToast({
        type: 'warning',
        title: 'Akses Ditolak',
        message: `Hanya petugas shift aktif (${activeCashierShift.cashierName}) yang dapat menutup loket.`,
      });
      return { success: false, message: 'Bukan petugas shift aktif.' };
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const durationSeconds = Math.max(
      0,
      Math.floor((now.getTime() - new Date(activeCashierShift.clockInAt).getTime()) / 1000)
    );
    const totalTransactions = getShiftTransactionCount({
      ...activeCashierShift,
      clockOutAt: nowIso,
    });
    const completedShift: CashierShiftRecord = {
      ...activeCashierShift,
      clockOutAt: nowIso,
      durationSeconds,
      totalTransactions,
      status: 'COMPLETED',
    };

    setCashierShifts((prev) => {
      const next = safeArray(prev).map((s) =>
        s.id === activeCashierShift.id ? completedShift : s
      );
      safeStorageSet('kop46_cashier_shifts', next);
      return next;
    });

    const updatedDailyLock: DailyCashierLock = {
      date: activeCashierShift.date || getLocalTodayStr(),
      cashierId: activeCashierShift.cashierId,
      cashierName: activeCashierShift.cashierName,
      cashierUsername: activeCashierShift.cashierUsername,
      clockInAt: activeCashierShift.clockInAt,
      clockInTimeLabel:
        dailyCashierLock?.clockInTimeLabel || formatTimeShort(activeCashierShift.clockInAt),
      clockOutAt: nowIso,
      status: 'COMPLETED',
    };
    setDailyCashierLock(updatedDailyLock);
    safeStorageSet('kop46_daily_cashier_lock', updatedDailyLock);
    syncCoopStatusOnly('CLOSED');

    const actorId = currentUser?.id || activeCashierShift.cashierId;
    const actorName = currentUser?.fullName || activeCashierShift.cashierName;
    const timeLabel = now.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const durationLabel = formatDurationLabel(durationSeconds);

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}_out`,
      timestamp: nowIso,
      actorId,
      actorName,
      actorRole: 'ROLE_KASIR',
      actionType: 'CASHIER_CLOCK_OUT',
      referenceId: completedShift.id,
      description: `Absensi Kasir (Tutup Loket / Clock-Out): ${actorName} selesai bertugas pukul ${timeLabel} • Durasi: ${durationLabel} • ${totalTransactions} transaksi diproses • Status Toko: TUTUP`,
    };
    setAuditLogs((prev) => {
      const next = [auditEntry, ...safeArray(prev)];
      safeStorageSet('kop46_audit_logs', next);
      return next;
    });

    addToast({
      type: 'info',
      title: 'Loket Ditutup & Shift Selesai',
      message: `Durasi kerja: ${durationLabel} • ${totalTransactions} transaksi tercatat. Terima kasih atas kerja keras hari ini! 😊`,
    });

    return { success: true, message: 'Shift ditutup', shift: completedShift };
  };


  const getUserBalanceLogs = (userIdOrUsername: string): BalanceLog[] => {
    if (!userIdOrUsername) return [];
    const q = userIdOrUsername.toLowerCase();
    return balanceLogs.filter(
      (b) =>
        b.userId === userIdOrUsername ||
        (b.username && b.username.toLowerCase() === q)
    );
  };

  const addBalanceLog = (data: Omit<BalanceLog, 'id' | 'timestamp'>): BalanceLog => {
    const nowIso = new Date().toISOString();
    const dateFormatted = nowIso.slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const newLog: BalanceLog = {
      ...data,
      id: `LOG-${dateFormatted}-${randomSuffix}`,
      timestamp: nowIso,
    };
    setBalanceLogs((prev) => [newLog, ...prev]);
    return newLog;
  };

  const addCategory = (categoryData: Omit<ProductCategoryItem, 'id' | 'createdAt'>): ProductCategoryItem => {
    const newCat: ProductCategoryItem = {
      ...categoryData,
      id: `cat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setCategories((prev) => [...safeArray(prev), newCat]);

    if (getApiAuthToken()) {
      void apiRequest('/api/categories', {
        method: 'POST',
        body: JSON.stringify(newCat),
      });
    }

    addToast({
      type: 'success',
      title: 'Kategori Ditambahkan',
      message: `Kategori "${newCat.name}" berhasil dibuat.`,
    });
    return newCat;
  };

  const updateCategory = (id: string, updated: Partial<ProductCategoryItem>) => {
    const existing = safeArray(categories).find((c) => c.id === id);
    if (!existing) return;
    const oldName = existing.name;
    const newName = updated.name ? updated.name.trim() : oldName;

    setCategories((prev) =>
      safeArray(prev).map((c) => (c.id === id ? { ...c, ...updated, name: newName } : c))
    );

    if (newName !== oldName) {
      commitProducts((prev) =>
        safeArray(prev).map((p) => (p.category === oldName ? { ...p, category: newName } : p))
      );
    }

    if (getApiAuthToken()) {
      void apiRequest(`/api/categories/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify({ ...updated, name: newName }),
      });
    }

    addToast({
      type: 'success',
      title: 'Kategori Diperbarui',
      message: `Kategori "${newName}" berhasil disimpan.`,
    });
  };

  const deleteCategory = (id: string, reassignToCategoryName?: string): { success: boolean; message: string } => {
    const target = safeArray(categories).find((c) => c.id === id);
    if (!target) return { success: false, message: 'Kategori tidak ditemukan' };

    const attachedProducts = safeArray(products).filter((p) => p.category === target.name);
    if (attachedProducts.length > 0 && !reassignToCategoryName) {
      return {
        success: false,
        message: `Kategori "${target.name}" masih memiliki ${attachedProducts.length} produk terikat.`,
      };
    }

    if (attachedProducts.length > 0 && reassignToCategoryName) {
      commitProducts((prev) =>
        safeArray(prev).map((p) => (p.category === target.name ? { ...p, category: reassignToCategoryName } : p))
      );
    }

    setCategories((prev) => safeArray(prev).filter((c) => c.id !== id));

    if (getApiAuthToken()) {
      void apiRequest(`/api/categories/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        body: JSON.stringify({ reassignToCategoryName }),
      });
    }

    addToast({
      type: 'info',
      title: 'Kategori Dihapus',
      message: `Kategori "${target.name}" berhasil dihapus dari sistem.`,
    });
    return { success: true, message: 'Kategori berhasil dihapus' };
  };

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newToast = { ...toast, id };
    setToasts((prev) => [...prev, newToast]);
    const duration = toast.duration || (toast.action ? 5000 : 4500);
    setTimeout(() => {
      removeToast(id);
    }, duration);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const dismissQrisIncomingAlert = useCallback(() => {
    if (qrisAlertTimerRef.current !== null) {
      window.clearTimeout(qrisAlertTimerRef.current);
      qrisAlertTimerRef.current = null;
    }
    setQrisIncomingAlert(null);
  }, []);

  const toggleQrisVoiceMute = useCallback(() => {
    setIsQrisVoiceMuted((prev) => {
      const next = !prev;
      if (next) {
        stopQrisVoice();
      }
      return next;
    });
  }, []);

  const triggerQrisIncomingNotification = useCallback(
    (amount: number, buyerName: string, channelLabel: string, speakQrisVoice = true) => {
      if (qrisAlertTimerRef.current !== null) {
        window.clearTimeout(qrisAlertTimerRef.current);
      }
      setQrisIncomingAlert({
        id: `qris_alert_${Date.now()}`,
        amount,
        buyerName: buyerName || 'Pelanggan Kop46',
        channelLabel,
        createdAt: new Date().toISOString(),
      });
      if (speakQrisVoice) {
        speakQrisPaymentSuccess(amount, isQrisVoiceMuted);
      }
      qrisAlertTimerRef.current = window.setTimeout(() => {
        setQrisIncomingAlert(null);
        qrisAlertTimerRef.current = null;
      }, 7500);
    },
    [isQrisVoiceMuted]
  );

  const getUserWallet = (userId: string): Wallet => {
    if (wallets[userId]) {
      return wallets[userId];
    }
    // Initialize starter wallet if none exists (demo-friendly)
    const newWallet: Wallet = {
      id: `wal_${Date.now()}`,
      userId,
      balance: 100000,
      dailySpent: 0,
      dailyLimit: 500000,
      lastSpentDate: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString(),
    };
    setWallets((prev) => ({ ...prev, [userId]: newWallet }));
    return newWallet;
  };

  const topUpWallet = async (
    userId: string,
    amount: number,
    cashierId: string,
    cashierName: string,
    studentDetails?: { fullName?: string; nisn?: string; kelas?: string; username?: string }
  ): Promise<{ success: boolean; message: string; transaction?: Transaction }> => {
    if (currentUser?.role === 'ROLE_KASIR' && !cashierShiftAccess.canTransact) {
      addToast({
        type: 'warning',
        title: cashierShiftAccess.isLockedByOther ? 'Shift Kasir Terkunci' : 'Loket Belum Dibuka',
        message: cashierShiftAccess.bannerMessage,
      });
      return { success: false, message: cashierShiftAccess.bannerMessage };
    }

    if (amount <= 0) {
      return { success: false, message: 'Nominal top-up harus lebih dari Rp 0' };
    }

    if (getApiAuthToken()) {
      const apiRes = await apiRequest<{
        success: boolean;
        message: string;
        wallet?: Wallet;
        transaction?: Transaction;
        balanceLog?: BalanceLog;
        auditLog?: AuditLedgerEntry;
      }>('/api/wallets/topup', {
        method: 'POST',
        body: JSON.stringify({ userId, amount, studentDetails }),
      });

      if (apiRes.available) {
        if (!apiRes.ok || !apiRes.data?.success) {
          return { success: false, message: apiRes.data?.message || 'Top-Up gagal.' };
        }
        if (apiRes.data.wallet) {
          setWallets((prev) => ({ ...(prev ?? {}), [userId]: apiRes.data!.wallet! }));
        }
        if (apiRes.data.transaction) {
          setTransactions((prev) => [apiRes.data!.transaction!, ...safeArray(prev)]);
        }
        if (apiRes.data.balanceLog) {
          setBalanceLogs((prev) => [apiRes.data!.balanceLog!, ...safeArray(prev)]);
        }
        if (apiRes.data.auditLog) {
          setAuditLogs((prev) => [apiRes.data!.auditLog!, ...safeArray(prev)]);
        }
        addToast({
          type: 'success',
          title: 'Top-Up Saldo Berhasil!',
          message: `Saldo sebesar Rp ${formatCurrency(amount)} telah dikreditkan ke e-wallet siswa.`,
        });
        return { success: true, message: 'Top-Up berhasil', transaction: apiRes.data.transaction };
      }
    }

    const storedWallets = safeStorageGet<Record<string, Wallet>>(
      'kop46_wallets',
      {},
      (v): v is Record<string, Wallet> => isPlainObject(v)
    );
    const existingWallet = wallets?.[userId] ?? storedWallets?.[userId];
    const currentWallet: Wallet = existingWallet
      ? existingWallet
      : {
          id: `wal_${userId}_${Date.now()}`,
          userId,
          balance: 0,
          dailySpent: 0,
          dailyLimit: 500000,
          lastSpentDate: new Date().toISOString().split('T')[0],
          updatedAt: new Date().toISOString(),
        };

    const prevBalance = safeNonNegativeNumber(currentWallet.balance, 0);
    const newBalance = prevBalance + amount;
    const nowIso = new Date().toISOString();
    const dateFormatted = nowIso.slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const trxNumber = `TOP-${dateFormatted}-${randomSuffix}`;

    const storedUsers = safeStorageGet<unknown[]>(
      'kop46_users_db',
      [],
      (v): v is unknown[] => Array.isArray(v)
    ).filter((u): u is User => isPlainObject(u));
    const matchedBuyer = storedUsers.find((u) => u.id === userId);

    const studentName =
      studentDetails?.fullName ||
      matchedBuyer?.fullName ||
      (userId === 'usr_siswa_01' ? 'Arya Pradana Putra' : 'Pembeli Koperasi');
    const studentNisn = studentDetails?.nisn || matchedBuyer?.nisn || matchedBuyer?.username || '-';
    const studentClass = studentDetails?.kelas || matchedBuyer?.kelas || '-';
    const studentUsername = studentDetails?.username || matchedBuyer?.username;

    const updatedWallet: Wallet = {
      ...currentWallet,
      balance: newBalance,
      updatedAt: nowIso,
    };

    const newTrx: Transaction = {
      id: `trx_${Date.now()}`,
      transactionNumber: trxNumber,
      referenceId: trxNumber,
      userId,
      username: studentUsername,
      userName: studentName,
      userNisn: studentNisn,
      userClass: studentClass,
      previousBalance: prevBalance,
      finalBalance: newBalance,
      type: 'TOP_UP',
      amount,
      paymentMethod: 'CASH',
      cashReceived: amount,
      changeGiven: 0,
      cashierId,
      cashierName,
      createdAt: nowIso,
      description: `Top-Up Tunai Kasir: Rp ${formatCurrency(amount)}`,
    };

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: nowIso,
      actorId: cashierId,
      actorName: cashierName,
      actorRole: 'ROLE_KASIR',
      actionType: 'TOP_UP',
      referenceId: userId,
      description: `Penerimaan tunai Rp ${formatCurrency(amount)} untuk ${newTrx.userName} (${studentNisn} - ${studentClass})`,
      deltaAmount: amount,
    };

    const balanceLogEntry: BalanceLog = {
      id: `LOG-${dateFormatted}-${randomSuffix}`,
      userId,
      username: studentUsername,
      userName: studentName,
      userNisn: studentNisn,
      userClass: studentClass,
      type: 'TOP_UP',
      amount,
      prevBalance,
      afterBalance: newBalance,
      description: `Top-Up Tunai via Kasir ${cashierName}`,
      timestamp: nowIso,
      cashierId,
      cashierName,
      referenceId: trxNumber,
    };

    const nextWalletsSync = { ...(storedWallets ?? {}), ...(wallets ?? {}), [userId]: updatedWallet };
    const nextTransactionsSync = [newTrx, ...safeArray(transactions)];
    const nextAuditLogsSync = [auditEntry, ...safeArray(auditLogs)];
    const nextBalanceLogsSync = [balanceLogEntry, ...safeArray(balanceLogs)];

    safeStorageSet('kop46_wallets', nextWalletsSync);
    safeStorageSet('kop46_transactions', nextTransactionsSync);
    safeStorageSet('kop46_audit_logs', nextAuditLogsSync);
    safeStorageSet('kop46_balance_logs', nextBalanceLogsSync);

    setWallets((prev) => {
      const next = { ...(storedWallets ?? {}), ...(prev ?? {}), [userId]: updatedWallet };
      safeStorageSet('kop46_wallets', next);
      return next;
    });
    setTransactions((prev) => {
      const next = [newTrx, ...safeArray(prev)];
      safeStorageSet('kop46_transactions', next);
      return next;
    });
    setAuditLogs((prev) => {
      const next = [auditEntry, ...safeArray(prev)];
      safeStorageSet('kop46_audit_logs', next);
      return next;
    });
    setBalanceLogs((prev) => {
      const next = [balanceLogEntry, ...safeArray(prev)];
      safeStorageSet('kop46_balance_logs', next);
      return next;
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('kop46:wallet-sync', { detail: updatedWallet }));
    }

    addToast({
      type: 'success',
      title: 'Top-Up Saldo Berhasil!',
      message: `Saldo sebesar Rp ${formatCurrency(amount)} telah dikreditkan ke e-wallet ${studentName}.`,
    });

    return { success: true, message: 'Top-Up berhasil', transaction: newTrx };
  };

  const updateDailyLimit = (userId: string, newLimit: number) => {
    const safeLimit = safeNonNegativeNumber(newLimit, 0);
    const current = getUserWallet(userId);
    const updated: Wallet = {
      ...current,
      dailyLimit: safeLimit,
      updatedAt: new Date().toISOString(),
    };
    setWallets((prev) => ({ ...(prev ?? {}), [userId]: updated }));

    if (getApiAuthToken()) {
      void apiRequest(`/api/wallets/${encodeURIComponent(userId)}/limit`, {
        method: 'PUT',
        body: JSON.stringify({ dailyLimit: safeLimit }),
      });
    }

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || userId,
      actorName: currentUser?.fullName || 'User',
      actorRole: currentUser?.role || 'ROLE_SISWA',
      actionType: 'DAILY_LIMIT_CHANGED',
      referenceId: userId,
      description: `Batas pengeluaran harian diubah menjadi Rp ${formatCurrency(safeLimit)}`,
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);

    addToast({
      type: 'info',
      title: 'Limit Pengeluaran Diperbarui',
      message: `Batas harian kini Rp ${formatCurrency(safeLimit)}`,
    });
  };

  const updateQrisConfig = (imageDataUrl: string, merchantName?: string) => {
    if (!imageDataUrl) return;
    const nowIso = new Date().toISOString();
    const updated: QrisConfig = {
      ...qrisConfig,
      imageDataUrl,
      merchantName: merchantName?.trim() || qrisConfig.merchantName || DEFAULT_QRIS_CONFIG.merchantName,
      isCustom: true,
      updatedAt: nowIso,
      updatedBy: currentUser?.fullName || 'Kasir Koperasi',
    };
    setQrisConfig(updated);
    safeStorageSet('kop46_qris_config', updated);

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}_qris`,
      timestamp: nowIso,
      actorId: currentUser?.id || 'usr_kasir_01',
      actorName: currentUser?.fullName || 'Petugas Kasir',
      actorRole: currentUser?.role || 'ROLE_KASIR',
      actionType: 'QRIS_UPDATED',
      referenceId: 'QRIS-KOP46',
      description: `Foto QRIS Koperasi SMKN 46 diperbarui oleh ${currentUser?.fullName || 'Kasir'} (tersinkron ke POS & Checkout Pembeli)`,
    };
    setAuditLogs((prev) => {
      const next = [auditEntry, ...safeArray(prev)];
      safeStorageSet('kop46_audit_logs', next);
      return next;
    });

    addToast({
      type: 'success',
      title: 'QRIS Koperasi Diperbarui',
      message: 'Gambar QRIS baru langsung aktif di POS Kasir dan Checkout Pembeli 🙌',
    });
  };

  const resetQrisConfig = () => {
    const nowIso = new Date().toISOString();
    const resetVal: QrisConfig = {
      ...DEFAULT_QRIS_CONFIG,
      updatedAt: nowIso,
      updatedBy: currentUser?.fullName || 'Kasir Koperasi',
    };
    setQrisConfig(resetVal);
    safeStorageSet('kop46_qris_config', resetVal);
    addToast({
      type: 'info',
      title: 'QRIS Direset ke Simulasi Default 🔄',
      message: 'QRIS kembali menggunakan gambar QRIS Simulasi Kop46 standar.',
    });
  };

  const settleCashierShift = (
    shiftId: string,
    notes?: string
  ): { success: boolean; message: string; settlement?: ShiftSettlement } => {
    if (!isTreasurerCashier(currentUser)) {
      return {
        success: false,
        message: 'Hanya Kasir dengan jabatan Bendahara Koperasi yang dapat memvalidasi setoran shift.',
      };
    }
    const targetShift = safeArray(cashierShifts).find((s) => s.id === shiftId);
    if (!targetShift) {
      return { success: false, message: 'Data shift kasir tidak ditemukan.' };
    }
    const alreadySettled = safeArray(shiftSettlements).some((st) => st.shiftId === shiftId);
    if (alreadySettled) {
      return { success: false, message: 'Setoran shift ini sudah divalidasi sebelumnya.' };
    }

    const startMs = new Date(targetShift.clockInAt).getTime();
    const endMs = targetShift.clockOutAt ? new Date(targetShift.clockOutAt).getTime() : Date.now();
    const shiftTrx = safeArray(transactions).filter((t) => {
      if (!t || (t.type !== 'POS_PURCHASE' && t.type !== 'PRE_ORDER')) return false;
      const tMs = new Date(t.createdAt).getTime();
      if (tMs < startMs || tMs > endMs) return false;
      return !t.cashierId || t.cashierId === targetShift.cashierId;
    });

    const cashTotal = shiftTrx
      .filter((t) => t.paymentMethod === 'CASH')
      .reduce((acc, t) => acc + safeNonNegativeNumber(t.amount, 0), 0);
    const qrisTotal = shiftTrx
      .filter((t) => t.paymentMethod === 'QRIS')
      .reduce((acc, t) => acc + safeNonNegativeNumber(t.amount, 0), 0);
    const totalRevenue = cashTotal + qrisTotal;
    const nowIso = new Date().toISOString();

    const settlement: ShiftSettlement = {
      id: `STL-${Date.now()}`,
      shiftId: targetShift.id,
      shiftDate: targetShift.date,
      cashierId: targetShift.cashierId,
      cashierName: targetShift.cashierName,
      cashTotal,
      qrisTotal,
      totalRevenue,
      transactionCount: shiftTrx.length,
      receivedByTreasurerId: currentUser!.id,
      receivedByTreasurerName: currentUser!.fullName,
      settledAt: nowIso,
      notes: notes?.trim() || undefined,
    };

    setShiftSettlements((prev) => {
      const next = [settlement, ...safeArray(prev)];
      safeStorageSet('kop46_shift_settlements', next);
      return next;
    });

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}_stl`,
      timestamp: nowIso,
      actorId: currentUser!.id,
      actorName: currentUser!.fullName,
      actorRole: currentUser!.role,
      actionType: 'TREASURER_SETTLEMENT',
      referenceId: settlement.id,
      description: `Validasi Setoran Shift ${targetShift.cashierName} (${targetShift.date}): Tunai Rp ${formatCurrency(cashTotal)} + QRIS Rp ${formatCurrency(qrisTotal)} = Rp ${formatCurrency(totalRevenue)}`,
      deltaAmount: totalRevenue,
    };
    setAuditLogs((prev) => {
      const next = [auditEntry, ...safeArray(prev)];
      safeStorageSet('kop46_audit_logs', next);
      return next;
    });

    addToast({
      type: 'success',
      title: 'Setoran Shift Divalidasi Bendahara ✅💰',
      message: `Total Rp ${formatCurrency(totalRevenue)} (Tunai Rp ${formatCurrency(cashTotal)} • QRIS Rp ${formatCurrency(qrisTotal)}) masuk buku kas`,
    });

    return { success: true, message: 'Setoran shift divalidasi', settlement };
  };

  const addTreasurerExpense = (payload: {
    date?: string;
    category: string;
    description: string;
    amount: number;
    sourceAccount: 'CASH' | 'QRIS';
  }): { success: boolean; message: string; expense?: TreasurerExpense } => {
    if (!isTreasurerCashier(currentUser)) {
      return {
        success: false,
        message: 'Hanya Kasir dengan jabatan Bendahara Koperasi yang dapat mencatat pengeluaran kas.',
      };
    }
    const cleanAmount = safeNonNegativeNumber(payload.amount, 0);
    const cleanDesc = (payload.description || '').trim();
    if (cleanAmount <= 0) {
      return { success: false, message: 'Nominal pengeluaran harus lebih dari Rp 0.' };
    }
    if (!cleanDesc) {
      return { success: false, message: 'Keterangan pengeluaran kas wajib diisi.' };
    }

    const nowIso = new Date().toISOString();
    const resolvedDate =
      payload.date && /^\d{4}-\d{2}-\d{2}$/.test(payload.date.trim())
        ? payload.date.trim()
        : getLocalTodayDateStr();
    const expense: TreasurerExpense = {
      id: `EXP-${Date.now()}`,
      date: resolvedDate,
      category: payload.category?.trim() || 'Operasional Koperasi',
      description: cleanDesc,
      amount: cleanAmount,
      sourceAccount: payload.sourceAccount || 'CASH',
      recordedById: currentUser!.id,
      recordedByName: currentUser!.fullName,
      createdAt: nowIso,
    };

    setCashExpenses((prev) => {
      const next = [expense, ...safeArray(prev)];
      safeStorageSet('kop46_cash_expenses', next);
      return next;
    });

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}_exp`,
      timestamp: nowIso,
      actorId: currentUser!.id,
      actorName: currentUser!.fullName,
      actorRole: currentUser!.role,
      actionType: 'TREASURER_EXPENSE',
      referenceId: expense.id,
      description: `Kas Keluar Bendahara (${expense.category} • ${expense.sourceAccount === 'CASH' ? 'Kas Tunai' : 'Saldo QRIS'}): Rp ${formatCurrency(cleanAmount)} — ${cleanDesc}`,
      deltaAmount: -cleanAmount,
    };
    setAuditLogs((prev) => {
      const next = [auditEntry, ...safeArray(prev)];
      safeStorageSet('kop46_audit_logs', next);
      return next;
    });

    addToast({
      type: 'info',
      title: 'Pengeluaran Kas Tercatat',
      message: `${expense.category}: Rp ${formatCurrency(cleanAmount)} dicatat ke buku kas bendahara.`,
    });

    return { success: true, message: 'Pengeluaran kas berhasil dicatat', expense };
  };

  const createPosSale = async (
    items: { product: Product; quantity: number }[],
    paymentMethod: PaymentMethod,
    cashGiven = 0,
    customerName = 'Pelanggan Umum',
    options?: {
      buyerId?: string;
      buyerUsername?: string;
      buyerNisn?: string;
      buyerClass?: string;
      handoverType?: HandoverType;
      pickupDate?: string;
      notes?: string;
    }
  ): Promise<{ success: boolean; message: string; transaction?: Transaction; order?: Order }> => {
    if (currentUser?.role === 'ROLE_KASIR' && !cashierShiftAccess.canTransact) {
      addToast({
        type: 'warning',
        title: cashierShiftAccess.isLockedByOther ? 'Shift Kasir Terkunci' : 'Loket Belum Dibuka',
        message: cashierShiftAccess.bannerMessage,
      });
      return { success: false, message: cashierShiftAccess.bannerMessage };
    }

    const safeItems = safeArray(items);
    if (!safeItems.length) {
      return { success: false, message: 'Keranjang belanja kasir masih kosong' };
    }

    const resolvedMethod: PaymentMethod = paymentMethod === 'QRIS' ? 'QRIS' : 'CASH';
    const handoverType: HandoverType = options?.handoverType === 'PRE_ORDER' ? 'PRE_ORDER' : 'DIRECT';
    const pickupDate =
      handoverType === 'PRE_ORDER' ? options?.pickupDate || getLocalTodayDateStr() : undefined;
    const pickupDayLabel = pickupDate ? formatIndonesianDateLabel(pickupDate) : undefined;

    if (handoverType === 'PRE_ORDER' && !pickupDate) {
      return { success: false, message: 'Silakan pilih Hari & Tanggal Pengambilan Pre-Order.' };
    }

    const resolvedItems: { product: Product; quantity: number }[] = [];
    for (const item of safeItems) {
      const p = safeArray(products).find((prod) => prod.id === item?.product?.id);
      const qty = safeNonNegativeNumber(item?.quantity, 0);
      if (!p || qty <= 0 || safeNonNegativeNumber(p.stock, 0) < qty) {
        return {
          success: false,
          message: `Stok barang ${p?.name || item?.product?.name || 'Produk'} tidak mencukupi (sisa ${p ? p.stock : 0})`,
        };
      }
      resolvedItems.push({ product: p, quantity: qty });
    }

    const totalAmount = resolvedItems.reduce(
      (acc, curr) => acc + safeNonNegativeNumber(curr.product.sellPrice, 0) * curr.quantity,
      0
    );
    const safeCash = safeNonNegativeNumber(cashGiven, 0);

    if (resolvedMethod === 'CASH' && safeCash < totalAmount) {
      return {
        success: false,
        message: `Uang tunai kurang. Total: Rp ${formatCurrency(totalAmount)}, Diterima: Rp ${formatCurrency(safeCash)}`,
      };
    }

    const change = resolvedMethod === 'CASH' ? Math.max(0, safeCash - totalAmount) : 0;
    const nowIso = new Date().toISOString();
    const random4 = Math.floor(1000 + Math.random() * 9000);
    const orderCode = `KOP-2026-${random4}`;
    const trxNumber =
      handoverType === 'PRE_ORDER'
        ? `TRX-${orderCode}`
        : `TRX-POS-${Date.now().toString().slice(-6)}`;
    const qrPassCode = `PASS-KOP46-${random4}-${(options?.buyerUsername || 'POS').toUpperCase()}`;

    const orderItems: OrderItem[] = resolvedItems.map((i) => ({
      productId: i.product.id,
      productName: i.product.name,
      sku: i.product.sku,
      quantity: i.quantity,
      unitPrice: safeNonNegativeNumber(i.product.sellPrice, 0),
      subtotal: safeNonNegativeNumber(i.product.sellPrice, 0) * i.quantity,
    }));

    commitProducts((prev) =>
      prev.map((p) => {
        const bought = resolvedItems.find((i) => i.product.id === p.id);
        if (bought) {
          return { ...p, stock: Math.max(0, safeNonNegativeNumber(p.stock, 0) - bought.quantity) };
        }
        return p;
      })
    );

    const newOrder: Order = {
      id: `ord_${Date.now()}`,
      orderCode,
      userId: options?.buyerId || 'usr_walkin',
      username: options?.buyerUsername,
      userName: customerName,
      userNisn: options?.buyerNisn,
      userClass: options?.buyerClass,
      items: orderItems,
      totalAmount,
      status: handoverType === 'PRE_ORDER' ? 'PAID' : 'COMPLETED',
      paymentMethod: resolvedMethod,
      orderChannel: 'POS_DIRECT',
      handoverType,
      pickupDate,
      pickupDayLabel,
      cashReceived: resolvedMethod === 'CASH' ? safeCash : totalAmount,
      changeGiven: change,
      cashierId: currentUser?.id,
      cashierName: currentUser?.fullName,
      paidAt: nowIso,
      qrPassCode,
      createdAt: nowIso,
      pickupTime:
        handoverType === 'PRE_ORDER'
          ? `Jadwal Ambil: ${pickupDayLabel}`
          : `Diambil langsung di loket kasir`,
      notes: options?.notes,
    };

    const newTrx: Transaction = {
      id: `trx_${Date.now()}`,
      transactionNumber: trxNumber,
      referenceId: orderCode,
      userId: options?.buyerId || 'usr_walkin',
      username: options?.buyerUsername,
      userName: customerName,
      userNisn: options?.buyerNisn,
      userClass: options?.buyerClass,
      type: handoverType === 'PRE_ORDER' ? 'PRE_ORDER' : 'POS_PURCHASE',
      amount: totalAmount,
      paymentMethod: resolvedMethod,
      orderChannel: 'POS_DIRECT',
      handoverType,
      pickupDate,
      pickupDayLabel,
      items: orderItems,
      cashReceived: resolvedMethod === 'CASH' ? safeCash : totalAmount,
      changeGiven: change,
      cashierId: currentUser?.id,
      cashierName: currentUser?.fullName,
      createdAt: nowIso,
      description:
        handoverType === 'PRE_ORDER'
          ? `POS Pre-Order #${orderCode} (${orderItems.length} item) • Ambil: ${pickupDayLabel}`
          : `POS Langsung #${trxNumber} (${orderItems.length} item)`,
    };

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: nowIso,
      actorId: currentUser?.id || 'usr_kasir_01',
      actorName: currentUser?.fullName || 'Kasir Koperasi',
      actorRole: currentUser?.role || 'ROLE_KASIR',
      actionType: handoverType === 'PRE_ORDER' ? 'PRE_ORDER_CREATED' : 'POS_SALE',
      referenceId: trxNumber,
      description: `Transaksi POS (${handoverType === 'PRE_ORDER' ? 'Pre-Order' : 'Ambil Langsung'} • ${resolvedMethod}) #${trxNumber} senilai Rp ${formatCurrency(totalAmount)}`,
      deltaAmount: totalAmount,
    };

    setOrders((prev) => {
      const next = [newOrder, ...safeArray(prev)];
      safeStorageSet('kop46_orders', next);
      return next;
    });
    setTransactions((prev) => {
      const next = [newTrx, ...safeArray(prev)];
      safeStorageSet('kop46_transactions', next);
      return next;
    });
    setAuditLogs((prev) => {
      const next = [auditEntry, ...safeArray(prev)];
      safeStorageSet('kop46_audit_logs', next);
      return next;
    });

    if (resolvedMethod === 'QRIS') {
      triggerQrisIncomingNotification(
        totalAmount,
        customerName,
        handoverType === 'PRE_ORDER' ? 'POS Pre-Order' : 'POS Kasir'
      );
    } else {
      speakCashSaleSuccess(totalAmount, change, isQrisVoiceMuted);
    }

    addToast({
      type: 'success',
      title: handoverType === 'PRE_ORDER' ? 'Pre-Order POS Berhasil Dibuat! 🎉' : 'Transaksi berhasil diproses! 🎉',
      message:
        resolvedMethod === 'CASH'
          ? `Total Rp ${formatCurrency(totalAmount)}. Kembalian: Rp ${formatCurrency(change)}`
          : `Pembayaran QRIS sebesar Rp ${formatCurrency(totalAmount)} lunas.`,
    });

    return { success: true, message: 'Transaksi berhasil', transaction: newTrx, order: newOrder };
  };

  const createPreOrder = async (
    items: { product: Product; quantity: number }[],
    optionsOrNotes?:
      | string
      | {
          notes?: string;
          paymentMethod?: 'CASH' | 'QRIS';
          pickupDate?: string;
          paymentProofUrl?: string;
        },
    _pin?: string
  ): Promise<{ success: boolean; message: string; order?: Order; transaction?: Transaction }> => {
    if (!currentUser) {
      return { success: false, message: 'Silakan login terlebih dahulu' };
    }
    const safeItems = safeArray(items);
    if (!safeItems.length) {
      return { success: false, message: 'Keranjang belanja masih kosong' };
    }

    const opts = typeof optionsOrNotes === 'object' && optionsOrNotes !== null ? optionsOrNotes : { notes: optionsOrNotes };
    const paymentMethod: 'CASH' | 'QRIS' = opts.paymentMethod === 'CASH' ? 'CASH' : 'QRIS';
    const pickupDate = opts.pickupDate || getLocalTodayDateStr();
    const pickupDayLabel = formatIndonesianDateLabel(pickupDate);
    const notes = opts.notes;
    const paymentProofUrl = opts.paymentProofUrl;

    if (paymentMethod === 'QRIS' && !paymentProofUrl) {
      return {
        success: false,
        message: 'Silakan upload foto bukti pembayaran QRIS terlebih dahulu.',
      };
    }

    const resolvedItems: { product: Product; quantity: number }[] = [];
    for (const item of safeItems) {
      const p = safeArray(products).find((prod) => prod.id === item?.product?.id);
      const qty = safeNonNegativeNumber(item?.quantity, 0);
      if (!p || qty <= 0 || safeNonNegativeNumber(p.stock, 0) < qty) {
        return {
          success: false,
          message: `Stok produk ${p?.name || item?.product?.name || 'Produk'} habis atau kurang (sisa ${p ? p.stock : 0})`,
        };
      }
      resolvedItems.push({ product: p, quantity: qty });
    }

    const totalAmount = resolvedItems.reduce(
      (acc, curr) => acc + safeNonNegativeNumber(curr.product.sellPrice, 0) * curr.quantity,
      0
    );

    const nowIso = new Date().toISOString();
    const orderRandom = Math.floor(1000 + Math.random() * 9000);
    const orderCode = `KOP-2026-${orderRandom}`;
    const qrPassCode = `PASS-KOP46-${orderRandom}-${currentUser.username.toUpperCase()}`;

    const orderItems: OrderItem[] = resolvedItems.map((i) => ({
      productId: i.product.id,
      productName: i.product.name,
      sku: i.product.sku,
      quantity: i.quantity,
      unitPrice: safeNonNegativeNumber(i.product.sellPrice, 0),
      subtotal: safeNonNegativeNumber(i.product.sellPrice, 0) * i.quantity,
    }));

    const isPendingQrisVerification = paymentMethod === 'QRIS';

    const newOrder: Order = {
      id: `ord_${Date.now()}`,
      orderCode,
      userId: currentUser.id,
      username: currentUser.username,
      userName: currentUser.fullName,
      userNisn: currentUser.nisn,
      userClass: currentUser.kelas,
      items: orderItems,
      totalAmount,
      status: isPendingQrisVerification ? 'PENDING_VERIFICATION' : 'PENDING_PAYMENT',
      paymentMethod,
      orderChannel: 'ONLINE',
      handoverType: 'PRE_ORDER',
      pickupDate,
      pickupDayLabel,
      cashReceived: undefined,
      changeGiven: undefined,
      paidAt: undefined,
      qrPassCode,
      createdAt: nowIso,
      pickupTime: `Jadwal Ambil: ${pickupDayLabel}`,
      notes,
      paymentProofUrl: isPendingQrisVerification ? paymentProofUrl : undefined,
      paymentProofUploadedAt: isPendingQrisVerification ? nowIso : undefined,
    };

    commitProducts((prev) =>
      prev.map((p) => {
        const bought = resolvedItems.find((i) => i.product.id === p.id);
        if (bought) {
          return { ...p, stock: Math.max(0, safeNonNegativeNumber(p.stock, 0) - bought.quantity) };
        }
        return p;
      })
    );

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: nowIso,
      actorId: currentUser.id,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      actionType: 'PRE_ORDER_CREATED',
      referenceId: orderCode,
      description: `Pre-Order Online #${orderCode} (${
        isPendingQrisVerification ? 'QRIS • Menunggu Dicek Kasir' : 'Bayar Tunai di Loket'
      }) senilai Rp ${formatCurrency(totalAmount)} • Jadwal Ambil: ${pickupDayLabel}`,
      deltaAmount: 0,
    };

    setOrders((prev) => {
      const next = [newOrder, ...safeArray(prev)];
      safeStorageSet('kop46_orders', next);
      return next;
    });
    setAuditLogs((prev) => {
      const next = [auditEntry, ...safeArray(prev)];
      safeStorageSet('kop46_audit_logs', next);
      return next;
    });

    speakBuyerOrderSuccess(totalAmount, isQrisVoiceMuted);

    addToast({
      type: 'success',
      title: isPendingQrisVerification
        ? 'Bukti QRIS Terkirim — Menunggu Dicek Kasir'
        : 'Pesanan Tunai di Loket Dibuat! 🎉',
      message: isPendingQrisVerification
        ? `Pesanan #${orderCode} menunggu verifikasi pembayaran oleh kasir. Jadwal ambil: ${pickupDayLabel}.`
        : `Pesanan #${orderCode} terdaftar. Silakan bayar tunai di loket pada ${pickupDayLabel}.`,
    });

    return { success: true, message: 'Pesanan berhasil', order: newOrder };
  };

  const approveQrisPreOrder = async (
    orderId: string
  ): Promise<{ success: boolean; message: string; order?: Order; transaction?: Transaction }> => {
    if (currentUser?.role === 'ROLE_KASIR' && !cashierShiftAccess.canTransact) {
      addToast({
        type: 'warning',
        title: cashierShiftAccess.isLockedByOther ? 'Shift Kasir Terkunci' : 'Loket Belum Dibuka',
        message: cashierShiftAccess.bannerMessage,
      });
      return { success: false, message: cashierShiftAccess.bannerMessage };
    }

    const target = safeArray(orders).find((o) => o.id === orderId);
    if (!target) {
      return { success: false, message: 'Pesanan tidak ditemukan.' };
    }
    if (target.status !== 'PENDING_VERIFICATION') {
      return {
        success: false,
        message: `Pesanan #${target.orderCode} tidak dalam status Menunggu Verifikasi QRIS.`,
        order: target,
      };
    }

    const nowIso = new Date().toISOString();
    const cashierId = currentUser?.id || 'usr_kasir_01';
    const cashierName = currentUser?.fullName || 'Kasir Koperasi';

    const updatedOrder: Order = {
      ...target,
      status: 'PAID',
      cashReceived: target.totalAmount,
      changeGiven: 0,
      paidAt: nowIso,
      verifiedByCashierId: cashierId,
      verifiedByCashierName: cashierName,
      verifiedAt: nowIso,
    };

    const newTrx: Transaction = {
      id: `trx_${Date.now()}`,
      transactionNumber: `TRX-${target.orderCode}`,
      referenceId: target.orderCode,
      userId: target.userId,
      username: target.username,
      userName: target.userName,
      userNisn: target.userNisn,
      userClass: target.userClass,
      type: 'PRE_ORDER',
      amount: target.totalAmount,
      paymentMethod: 'QRIS',
      orderChannel: target.orderChannel || 'ONLINE',
      handoverType: target.handoverType || 'PRE_ORDER',
      pickupDate: target.pickupDate,
      pickupDayLabel: target.pickupDayLabel,
      items: target.items,
      cashReceived: target.totalAmount,
      changeGiven: 0,
      cashierId,
      cashierName,
      createdAt: nowIso,
      description: `Pre-Order Online (QRIS Terverifikasi) #${target.orderCode} (${target.items.length} produk) • Ambil: ${
        target.pickupDayLabel || '-'
      }`,
    };

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: nowIso,
      actorId: cashierId,
      actorName: cashierName,
      actorRole: currentUser?.role || 'ROLE_KASIR',
      actionType: 'QRIS_PAYMENT_APPROVED',
      referenceId: target.orderCode,
      description: `Verifikasi Bukti QRIS DITERIMA (Dana Masuk) untuk #${target.orderCode} atas nama ${target.userName} senilai Rp ${formatCurrency(
        target.totalAmount
      )}`,
      deltaAmount: target.totalAmount,
    };

    setOrders((prev) => {
      const next = safeArray(prev).map((o) => (o.id === target.id ? updatedOrder : o));
      safeStorageSet('kop46_orders', next);
      return next;
    });
    setTransactions((prev) => {
      const next = [newTrx, ...safeArray(prev)];
      safeStorageSet('kop46_transactions', next);
      return next;
    });
    setAuditLogs((prev) => {
      const next = [auditEntry, ...safeArray(prev)];
      safeStorageSet('kop46_audit_logs', next);
      return next;
    });

    triggerQrisIncomingNotification(
      target.totalAmount,
      target.userName,
      'Verifikasi QRIS Pre-Order',
      true
    );

    addToast({
      type: 'success',
      title: 'Dana QRIS Diterima — Siap Diambil! 🎉',
      message: `Pembayaran QRIS #${target.orderCode} (${target.userName}) valid & status pesanan kini Siap Diambil.`,
    });

    return {
      success: true,
      message: 'Bukti QRIS diterima dan pesanan siap diambil.',
      order: updatedOrder,
      transaction: newTrx,
    };
  };

  const rejectQrisPreOrder = async (
    orderId: string,
    reason = 'Bukti pembayaran QRIS tidak valid / dana belum masuk'
  ): Promise<{ success: boolean; message: string; order?: Order }> => {
    if (currentUser?.role === 'ROLE_KASIR' && !cashierShiftAccess.canTransact) {
      addToast({
        type: 'warning',
        title: cashierShiftAccess.isLockedByOther ? 'Shift Kasir Terkunci' : 'Loket Belum Dibuka',
        message: cashierShiftAccess.bannerMessage,
      });
      return { success: false, message: cashierShiftAccess.bannerMessage };
    }

    const target = safeArray(orders).find((o) => o.id === orderId);
    if (!target) {
      return { success: false, message: 'Pesanan tidak ditemukan.' };
    }
    if (target.status !== 'PENDING_VERIFICATION') {
      return {
        success: false,
        message: `Pesanan #${target.orderCode} tidak dalam status Menunggu Verifikasi QRIS.`,
        order: target,
      };
    }

    const nowIso = new Date().toISOString();
    const cashierId = currentUser?.id || 'usr_kasir_01';
    const cashierName = currentUser?.fullName || 'Kasir Koperasi';

    commitProducts((prev) =>
      prev.map((p) => {
        const item = safeArray(target.items).find((i) => i.productId === p.id);
        if (item) {
          return { ...p, stock: safeNonNegativeNumber(p.stock, 0) + item.quantity };
        }
        return p;
      })
    );

    const updatedOrder: Order = {
      ...target,
      status: 'CANCELLED',
      verifiedByCashierId: cashierId,
      verifiedByCashierName: cashierName,
      verifiedAt: nowIso,
      notes: target.notes ? `${target.notes} • [Ditolak Kasir: ${reason}]` : `[Ditolak Kasir: ${reason}]`,
    };

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: nowIso,
      actorId: cashierId,
      actorName: cashierName,
      actorRole: currentUser?.role || 'ROLE_KASIR',
      actionType: 'QRIS_PAYMENT_REJECTED',
      referenceId: target.orderCode,
      description: `Verifikasi Bukti QRIS DITOLAK untuk #${target.orderCode} (${target.userName}) senilai Rp ${formatCurrency(
        target.totalAmount
      )}. Stok barang dikembalikan. Alasan: ${reason}`,
      deltaAmount: 0,
    };

    setOrders((prev) => {
      const next = safeArray(prev).map((o) => (o.id === target.id ? updatedOrder : o));
      safeStorageSet('kop46_orders', next);
      return next;
    });
    setAuditLogs((prev) => {
      const next = [auditEntry, ...safeArray(prev)];
      safeStorageSet('kop46_audit_logs', next);
      return next;
    });

    addToast({
      type: 'warning',
      title: '❌ Bukti QRIS Ditolak & Stok Dikembalikan',
      message: `Pesanan #${target.orderCode} dibatalkan karena bukti tidak valid, stok produk telah dikembalikan.`,
    });

    return {
      success: true,
      message: 'Pesanan dibatalkan dan stok barang dikembalikan.',
      order: updatedOrder,
    };
  };

  const verifyAndDeliverPreOrder = async (
    orderCodeOrPass: string,
    cashierId: string,
    cashierName: string,
    paymentOptions?: { cashReceived?: number }
  ): Promise<{ success: boolean; message: string; order?: Order; transaction?: Transaction }> => {
    if (currentUser?.role === 'ROLE_KASIR' && !cashierShiftAccess.canTransact) {
      addToast({
        type: 'warning',
        title: cashierShiftAccess.isLockedByOther ? 'Shift Kasir Terkunci' : 'Loket Belum Dibuka',
        message: cashierShiftAccess.bannerMessage,
      });
      return { success: false, message: cashierShiftAccess.bannerMessage };
    }

    const clean = orderCodeOrPass.trim().toUpperCase();
    const found = safeArray(orders).find(
      (o) => o.orderCode.toUpperCase() === clean || o.qrPassCode.toUpperCase() === clean
    );

    if (!found) {
      return { success: false, message: 'Kode pesanan atau QR Pass tidak ditemukan di sistem' };
    }

    if (found.status === 'COMPLETED') {
      return {
        success: false,
        message: `Pesanan #${found.orderCode} sudah pernah diserahkan sebelumnya.`,
        order: found,
      };
    }

    if (found.status === 'CANCELLED') {
      return {
        success: false,
        message: `Pesanan #${found.orderCode} berstatus DIBATALKAN.`,
        order: found,
      };
    }

    if (found.status === 'PENDING_VERIFICATION') {
      return {
        success: false,
        message: `Bukti bayar QRIS pesanan #${found.orderCode} belum dicek kasir. Klik "✅ Terima (Dana Masuk)" terlebih dahulu sebelum menyerahkan barang.`,
        order: found,
      };
    }

    const nowIso = new Date().toISOString();
    const needsCashSettlement = found.status === 'PENDING_PAYMENT';
    let createdTrx: Transaction | undefined;
    let cashReceivedFinal = found.cashReceived;
    let changeGivenFinal = found.changeGiven;

    if (needsCashSettlement) {
      const cashGiven = safeNonNegativeNumber(paymentOptions?.cashReceived, 0);
      if (cashGiven < found.totalAmount) {
        return {
          success: false,
          message: `Pembayaran tunai belum mencukupi! Tagihan: Rp ${formatCurrency(found.totalAmount)}, Uang diterima: Rp ${formatCurrency(cashGiven)}`,
          order: found,
        };
      }
      cashReceivedFinal = cashGiven;
      changeGivenFinal = Math.max(0, cashGiven - found.totalAmount);

      createdTrx = {
        id: `trx_${Date.now()}`,
        transactionNumber: `TRX-${found.orderCode}`,
        referenceId: found.orderCode,
        userId: found.userId,
        username: found.username,
        userName: found.userName,
        userNisn: found.userNisn,
        userClass: found.userClass,
        type: 'PRE_ORDER',
        amount: found.totalAmount,
        paymentMethod: 'CASH',
        orderChannel: found.orderChannel || 'ONLINE',
        handoverType: found.handoverType || 'PRE_ORDER',
        pickupDate: found.pickupDate,
        pickupDayLabel: found.pickupDayLabel,
        items: found.items,
        cashReceived: cashReceivedFinal,
        changeGiven: changeGivenFinal,
        cashierId,
        cashierName,
        createdAt: nowIso,
        description: `Pelunasan Tunai & Serah Terima #${found.orderCode} (${found.items.length} item)`,
      };
      setTransactions((prev) => {
        const next = [createdTrx!, ...safeArray(prev)];
        safeStorageSet('kop46_transactions', next);
        return next;
      });
    } else {
      createdTrx = safeArray(transactions).find((t) => t.referenceId === found.orderCode);
    }

    const updatedOrder: Order = {
      ...found,
      status: 'COMPLETED',
      cashReceived: cashReceivedFinal ?? found.totalAmount,
      changeGiven: changeGivenFinal ?? 0,
      paidAt: found.paidAt || nowIso,
      cashierId: found.cashierId || cashierId,
      cashierName: found.cashierName || cashierName,
      pickupTime: `Diserahkan oleh ${cashierName} pada ${new Date().toLocaleTimeString('id-ID')}`,
    };

    setOrders((prev) => {
      const next = safeArray(prev).map((o) => (o.id === found.id ? updatedOrder : o));
      safeStorageSet('kop46_orders', next);
      return next;
    });

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: nowIso,
      actorId: cashierId,
      actorName: cashierName,
      actorRole: 'ROLE_KASIR',
      actionType: 'PRE_ORDER_COMPLETED',
      referenceId: found.orderCode,
      description: needsCashSettlement
        ? `Pelunasan Tunai Rp ${formatCurrency(found.totalAmount)} (Diterima Rp ${formatCurrency(cashReceivedFinal)}, Kembalian Rp ${formatCurrency(changeGivenFinal)}) & Penyerahan #${found.orderCode} kepada ${found.userName}`
        : `Penyerahan barang Pre-Order #${found.orderCode} kepada ${found.userName}`,
      deltaAmount: needsCashSettlement ? found.totalAmount : undefined,
    };
    setAuditLogs((prev) => {
      const next = [auditEntry, ...safeArray(prev)];
      safeStorageSet('kop46_audit_logs', next);
      return next;
    });

    if (needsCashSettlement) {
      speakCashSaleSuccess(found.totalAmount, changeGivenFinal ?? 0, isQrisVoiceMuted);
    }

    addToast({
      type: 'success',
      title: needsCashSettlement ? 'Pembayaran Lunas & Barang Diserahkan! 🎉' : 'Pesanan Selesai — Terima kasih! 🎉',
      message: needsCashSettlement
        ? `Pesanan #${found.orderCode} lunas Tunai (Kembalian Rp ${formatCurrency(changeGivenFinal ?? 0)}). Struk siap dilihat.`
        : `Pesanan #${found.orderCode} atas nama ${found.userName} telah diserahkan dan selesai.`,
    });

    return {
      success: true,
      message: 'Barang berhasil diserahkan',
      order: updatedOrder,
      transaction: createdTrx,
    };
  };

  const updateOrderStatus = (orderId: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      safeArray(prev).map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
    if (getApiAuthToken()) {
      void apiRequest(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
    }
    addToast({
      type: 'info',
      title: 'Status Pesanan Diperbarui',
      message: `Status pesanan diubah ke ${newStatus}`,
    });
  };

  const addProduct = (p: Omit<Product, 'id'>) => {
    const newProd: Product = normalizeProductRecord({
      ...p,
      id: `prod_${Date.now()}`,
    });
    commitProducts((prev) => [newProd, ...safeArray(prev)]);

    if (getApiAuthToken()) {
      void apiRequest('/api/products', {
        method: 'POST',
        body: JSON.stringify(newProd),
      });
    }

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || 'admin',
      actorName: currentUser?.fullName || 'Admin Koperasi',
      actorRole: currentUser?.role || 'ROLE_ADMIN',
      actionType: 'PRODUCT_CREATED',
      referenceId: newProd.sku,
      description: `Tambah item produk baru: ${newProd.name} (${newProd.sku})`,
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);

    addToast({
      type: 'success',
      title: 'Produk Berhasil Ditambahkan',
      message: `${newProd.name} berhasil disimpan ke database koperasi.`,
    });
  };

  const updateProduct = (id: string, updatedFields: Partial<Product>) => {
    commitProducts((prev) =>
      safeArray(prev).map((p) => (p.id === id ? { ...p, ...updatedFields } : p))
    );

    if (getApiAuthToken()) {
      void apiRequest(`/api/products/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(updatedFields),
      });
    }

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || 'admin',
      actorName: currentUser?.fullName || 'Admin Koperasi',
      actorRole: currentUser?.role || 'ROLE_ADMIN',
      actionType: 'PRODUCT_UPDATED',
      referenceId: id,
      description: `Update data produk ID ${id}`,
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);

    addToast({
      type: 'success',
      title: 'Perubahan Disimpan',
      message: 'Data produk berhasil diperbarui.',
    });
  };

  const adjustStock = (productId: string, amount: number, reason: string) => {
    commitProducts((prev) =>
      safeArray(prev).map((p) => {
        if (p.id === productId) {
          const newStock = Math.max(0, p.stock + amount);
          return { ...p, stock: newStock };
        }
        return p;
      })
    );

    if (getApiAuthToken()) {
      void apiRequest(`/api/products/${encodeURIComponent(productId)}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ amount, reason }),
      });
    }

    const targetProd = safeArray(products).find((p) => p.id === productId);

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || 'admin',
      actorName: currentUser?.fullName || 'Admin Koperasi',
      actorRole: currentUser?.role || 'ROLE_ADMIN',
      actionType: 'STOCK_ADJUSTMENT',
      referenceId: targetProd?.sku || productId,
      description: `Penyesuaian stok (${amount >= 0 ? '+' : ''}${amount} pcs): ${reason}`,
      deltaStock: amount,
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);

    addToast({
      type: 'info',
      title: 'Stok Berhasil Disesuaikan',
      message: `${targetProd?.name || 'Produk'}: ${amount >= 0 ? '+' : ''}${amount} unit`,
    });
  };

  const deleteProduct = (id: string) => {
    const target = safeArray(products).find((p) => p.id === id);
    commitProducts((prev) => safeArray(prev).filter((p) => p.id !== id));

    if (getApiAuthToken()) {
      void apiRequest(`/api/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    }

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || 'admin',
      actorName: currentUser?.fullName || 'Admin Koperasi',
      actorRole: currentUser?.role || 'ROLE_ADMIN',
      actionType: 'PRODUCT_DELETED',
      referenceId: target?.sku || id,
      description: `Hapus item produk dari inventaris: ${target?.name || id} (${target?.sku || ''})`,
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);

    addToast({
      type: 'warning',
      title: 'Produk Dihapus',
      message: `"${target?.name || 'Produk'}" telah dihapus dari inventaris.`,
      duration: 5000,
      action: target
        ? {
            label: '↩️ Undo / Batal Hapus',
            onClick: () => {
              restoreProducts([target]);
            },
          }
        : undefined,
    });
  };

  const deleteProductsBatch = (ids: string[]) => {
    const count = ids.length;
    const removedItems = safeArray(products).filter((p) => ids.includes(p.id));
    commitProducts((prev) => safeArray(prev).filter((p) => !ids.includes(p.id)));

    if (getApiAuthToken()) {
      void apiRequest('/api/products/delete-batch', {
        method: 'POST',
        body: JSON.stringify({ ids }),
      });
    }

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || 'admin',
      actorName: currentUser?.fullName || 'Admin Koperasi',
      actorRole: currentUser?.role || 'ROLE_ADMIN',
      actionType: 'PRODUCT_DELETED',
      referenceId: `BATCH-${count}`,
      description: `Hapus massal (multi-delete) ${count} item produk dari katalog inventaris.`,
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);

    addToast({
      type: 'warning',
      title: `${count} Barang Berhasil Dihapus`,
      message: `${count} produk terpilih telah dihapus dari inventaris.`,
      duration: 5000,
      action: {
        label: '↩️ Undo / Batal Hapus',
        onClick: () => {
          restoreProducts(removedItems);
        },
      },
    });
  };

  const restoreProducts = (items: Product[]) => {
    if (!items || items.length === 0) return;
    commitProducts((prev) => {
      const existingIds = new Set(safeArray(prev).map((p) => p.id));
      const toAdd = items.filter((p) => !existingIds.has(p.id));
      return [...toAdd, ...safeArray(prev)];
    });

    if (getApiAuthToken()) {
      void apiRequest('/api/products/restore', {
        method: 'POST',
        body: JSON.stringify({ items }),
      });
    }

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || 'admin',
      actorName: currentUser?.fullName || 'Admin Koperasi',
      actorRole: currentUser?.role || 'ROLE_ADMIN',
      actionType: 'SYSTEM_RESTORE',
      referenceId: `RESTORE-${items.length}`,
      description: `Undo / pemulihan ${items.length} item produk yang sebelumnya dihapus.`,
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);

    addToast({
      type: 'success',
      title: 'Penghapusan Dibatalkan',
      message: `${items.length} barang telah dipulihkan kembali ke inventaris.`,
    });
  };

  const resetDefaultCatalog = () => {
    const defaultSkus = new Set(INITIAL_PRODUCTS.map((p) => p.sku.toLowerCase()));
    const defaultIds = new Set(INITIAL_PRODUCTS.map((p) => p.id));

    const customProducts = safeArray(products).filter(
      (p) => !defaultSkus.has(p.sku.toLowerCase()) && !defaultIds.has(p.id)
    );

    const merged = [...INITIAL_PRODUCTS, ...customProducts];
    commitProducts(merged);

    if (getApiAuthToken()) {
      void apiRequest('/api/products/recover-defaults', { method: 'POST' });
    }

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || 'admin',
      actorName: currentUser?.fullName || 'Admin Koperasi',
      actorRole: currentUser?.role || 'ROLE_ADMIN',
      actionType: 'SYSTEM_RESTORE',
      referenceId: 'RESET_DEFAULT_CATALOG',
      description: `Reset data katalog bawaan KOP46: ${INITIAL_PRODUCTS.length} produk default dipulihkan (${customProducts.length} produk buatan admin tetap aman).`,
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);

    addToast({
      type: 'success',
      title: 'Katalog Default Berhasil Dipulihkan!',
      message: `${INITIAL_PRODUCTS.length} produk bawaan KOP46 telah dimuat ulang (${customProducts.length} produk kustom tetap aman).`,
    });

    return { restoredCount: INITIAL_PRODUCTS.length, keptCount: customProducts.length };
  };

  const forceRecoverDefaultProducts = () => {
    safeStorageSet('kop46_db_version', CURRENT_DB_VERSION);
    commitProducts(INITIAL_PRODUCTS);

    if (getApiAuthToken()) {
      void apiRequest('/api/products/recover-defaults', { method: 'POST' });
    }

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || 'admin',
      actorName: currentUser?.fullName || 'Admin Koperasi',
      actorRole: currentUser?.role || 'ROLE_ADMIN',
      actionType: 'SYSTEM_RESTORE',
      referenceId: 'FORCE_RECOVER_V3',
      description: `Emergency Force Recover: 18+ barang bawaan Kop46 berhasil dipulihkan secara penuh (Database version: ${CURRENT_DB_VERSION}).`,
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);

    addToast({
      type: 'success',
      title: 'Barang Bawaan Kop46 Berhasil Dipulihkan',
      message: 'Database inventaris telah dipulihkan ke versi default lengkap.',
      duration: 3000,
    });
  };

  const cancelOrder = async (orderId: string, reason?: string): Promise<{ success: boolean; message: string }> => {
    if (getApiAuthToken()) {
      const apiRes = await apiRequest<{
        success: boolean;
        message: string;
        order?: Order;
        wallet?: Wallet;
        balanceLog?: BalanceLog;
        auditLog?: AuditLedgerEntry;
        updatedProducts?: Product[];
      }>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });

      if (apiRes.available) {
        if (!apiRes.ok || !apiRes.data?.success) {
          return { success: false, message: apiRes.data?.message || 'Gagal membatalkan pesanan.' };
        }
        if (apiRes.data.order) {
          const updOrd = apiRes.data.order;
          setOrders((prev) => safeArray(prev).map((o) => (o.id === updOrd.id ? updOrd : o)));
        }
        if (apiRes.data.wallet) {
          const w = apiRes.data.wallet;
          setWallets((prev) => ({ ...(prev ?? {}), [w.userId]: w }));
        }
        if (apiRes.data.balanceLog) {
          setBalanceLogs((prev) => [apiRes.data!.balanceLog!, ...safeArray(prev)]);
        }
        if (apiRes.data.auditLog) {
          setAuditLogs((prev) => [apiRes.data!.auditLog!, ...safeArray(prev)]);
        }
        const updMap = new Map(safeArray(apiRes.data.updatedProducts).map((p) => [p.id, p]));
        if (updMap.size > 0) {
          commitProducts((prev) => safeArray(prev).map((p) => updMap.get(p.id) || p));
        }
        addToast({
          type: 'info',
          title: 'Pesanan Dibatalkan',
          message: `Pesanan #${apiRes.data.order?.orderCode || orderId} berhasil dibatalkan dan saldo dikembalikan.`,
        });
        return { success: true, message: 'Pesanan berhasil dibatalkan' };
      }
    }

    const target = orders.find((o) => o.id === orderId);
    if (!target) {
      return { success: false, message: 'Pesanan tidak ditemukan' };
    }
    if (target.status === 'COMPLETED') {
      return { success: false, message: 'Pesanan yang sudah diserahkan/selesai tidak dapat dibatalkan.' };
    }
    if (target.status === 'CANCELLED') {
      return { success: false, message: 'Pesanan sudah berstatus dibatalkan.' };
    }

    if (target.paymentMethod === 'WALLET' && target.status === 'PAID') {
      const userWallet = wallets[target.userId];
      if (userWallet) {
        const nowIso = new Date().toISOString();
        const prevBal = userWallet.balance;
        const afterBal = prevBal + target.totalAmount;
        const updatedWallet: Wallet = {
          ...userWallet,
          balance: afterBal,
          dailySpent: Math.max(0, userWallet.dailySpent - target.totalAmount),
          updatedAt: nowIso,
        };
        setWallets((prev) => ({ ...prev, [target.userId]: updatedWallet }));

        const balanceLogEntry: BalanceLog = {
          id: `LOG-${nowIso.slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
          userId: target.userId,
          username: target.username,
          userName: target.userName,
          userNisn: target.userNisn,
          userClass: target.userClass,
          type: 'REFUND',
          amount: target.totalAmount,
          prevBalance: prevBal,
          afterBalance: afterBal,
          description: `Pengembalian Dana (Refund) Pembatalan #${target.orderCode}`,
          timestamp: nowIso,
          referenceId: target.orderCode,
        };
        setBalanceLogs((prev) => [balanceLogEntry, ...prev]);
      }
    }

    commitProducts((prev) =>
      prev.map((p) => {
        const item = target.items.find((i) => i.productId === p.id);
        if (item) {
          return { ...p, stock: safeNonNegativeNumber(p.stock, 0) + item.quantity };
        }
        return p;
      })
    );

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'CANCELLED', notes: reason ? `${o.notes ? o.notes + ' • ' : ''}[Batal: ${reason}]` : o.notes } : o))
    );

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || target.userId,
      actorName: currentUser?.fullName || target.userName,
      actorRole: currentUser?.role || 'ROLE_PEMBELI',
      actionType: 'PRE_ORDER_CANCELLED',
      referenceId: target.orderCode,
      description: `Pembatalan pesanan Pre-Order #${target.orderCode} sebesar Rp ${formatCurrency(target.totalAmount)}. ${reason ? 'Alasan: ' + reason : ''}`,
      deltaAmount: target.totalAmount,
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);

    addToast({
      type: 'info',
      title: 'Pesanan Dibatalkan',
      message:
        target.paymentMethod === 'WALLET' && target.status === 'PAID'
          ? `Pesanan #${target.orderCode} berhasil dibatalkan dan saldo Rp ${formatCurrency(target.totalAmount)} dikembalikan.`
          : `Pesanan #${target.orderCode} berhasil dibatalkan dan stok barang dikembalikan.`,
    });

    return { success: true, message: 'Pesanan berhasil dibatalkan' };
  };

  const resetToFactoryData = () => {
    try {
      localStorage.removeItem('kop46_products');
      localStorage.removeItem('kop46_inventory_db');
      localStorage.removeItem('kop46_wallets');
      localStorage.removeItem('kop46_orders');
      localStorage.removeItem('kop46_transactions');
      localStorage.removeItem('kop46_audit_logs');
      localStorage.removeItem('kop46_categories_data');
      localStorage.removeItem('kop46_balance_logs');
      localStorage.removeItem('kop46_shift_settlements');
      localStorage.removeItem('kop46_cash_expenses');
      localStorage.removeItem('kop46_qris_config');
      localStorage.removeItem('kop46_cashier_shifts');
      localStorage.removeItem('kop46_daily_cashier_lock');
      localStorage.removeItem('kop46_support_tickets');
      localStorage.setItem('kop46_db_version', CURRENT_DB_VERSION);
    } catch (e) {
      console.error(e);
    }
    commitProducts(INITIAL_PRODUCTS);
    setCategories(INITIAL_CATEGORIES);
    setWallets(INITIAL_WALLETS);
    setOrders(INITIAL_ORDERS);
    setTransactions(INITIAL_TRANSACTIONS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setBalanceLogs(INITIAL_BALANCE_LOGS);
    setShiftSettlements([]);
    setCashExpenses(INITIAL_CASH_EXPENSES);
    setQrisConfig(DEFAULT_QRIS_CONFIG);
    setCashierShifts([]);
    setDailyCashierLock(null);
    setSupportTickets(INITIAL_SUPPORT_TICKETS);

    if (getApiAuthToken()) {
      void apiRequest('/api/system/reset-factory', { method: 'POST' });
    }

    addToast({
      type: 'success',
      title: 'Data Demo Berhasil Direset! 🔄',
      message: 'Seluruh data produk, stok, kas, dan transaksi telah dikembalikan ke data awal default.',
    });
  };

  const restoreBackupData = (backup: {
    products?: Product[];
    wallets?: Record<string, Wallet>;
    orders?: Order[];
    transactions?: Transaction[];
    auditLogs?: AuditLedgerEntry[];
    categories?: ProductCategoryItem[];
    balanceLogs?: BalanceLog[];
    headerConfig?: HeaderConfig;
  }): { success: boolean; message: string } => {
    try {
      if (backup?.categories && Array.isArray(backup.categories)) {
        setCategories(backup.categories);
        safeStorageSet('kop46_categories_data', backup.categories);
      }
      if (backup?.products && Array.isArray(backup.products)) {
        const cleanProds = backup.products.map((p, idx) => ({
          ...p,
          id: p?.id || `prod_restored_${idx}`,
          buyPrice: safeNonNegativeNumber(p?.buyPrice, 0),
          sellPrice: safeNonNegativeNumber(p?.sellPrice, 0),
          stock: safeNonNegativeNumber(p?.stock, 0),
          minStock: safeNonNegativeNumber(p?.minStock, 5),
        }));
        commitProducts(cleanProds);
      }
      if (backup?.wallets && isPlainObject(backup.wallets)) {
        setWallets(backup.wallets as Record<string, Wallet>);
        safeStorageSet('kop46_wallets', backup.wallets);
      }
      if (backup?.orders && Array.isArray(backup.orders)) {
        setOrders(backup.orders);
        safeStorageSet('kop46_orders', backup.orders);
      }
      if (backup?.transactions && Array.isArray(backup.transactions)) {
        setTransactions(backup.transactions);
        safeStorageSet('kop46_transactions', backup.transactions);
      }
      if (backup?.balanceLogs && Array.isArray(backup.balanceLogs)) {
        setBalanceLogs(backup.balanceLogs);
        safeStorageSet('kop46_balance_logs', backup.balanceLogs);
      }
      if (backup?.headerConfig && isPlainObject(backup.headerConfig)) {
        const mergedHdr: HeaderConfig = {
          ...DEFAULT_HEADER_CONFIG,
          ...backup.headerConfig,
        };
        setHeaderConfig(mergedHdr);
        safeStorageSet('kop46_header_config', mergedHdr);
      }

      if (getApiAuthToken()) {
        void apiRequest('/api/system/restore-backup', {
          method: 'POST',
          body: JSON.stringify(backup),
        });
      }

      const restoreLog: AuditLedgerEntry = {
        id: `adt_${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser?.id || 'admin',
        actorName: currentUser?.fullName || 'Administrator Koperasi',
        actorRole: currentUser?.role || 'ROLE_ADMIN',
        actionType: 'SYSTEM_RESTORE',
        referenceId: `RESTORE-${new Date().toISOString().split('T')[0]}`,
        description: `Pemulihan database lengkap dari file cadangan sistem oleh ${currentUser?.fullName || 'Admin'}`,
      };
      const baseAuditLogs = Array.isArray(backup?.auditLogs) ? backup.auditLogs : safeArray(auditLogs);
      const newLogs = [restoreLog, ...baseAuditLogs];
      setAuditLogs(newLogs);
      safeStorageSet('kop46_audit_logs', newLogs);

      addToast({
        type: 'success',
        title: 'Data Sistem Berhasil Dipulihkan!',
        message: 'Seluruh basis data koperasi telah dipulihkan secara akurat dari file cadangan.',
      });

      return { success: true, message: 'Data berhasil dipulihkan' };
    } catch (err: any) {
      console.error('Error during database restore:', err);
      addToast({
        type: 'error',
        title: 'Pemulihan Gagal',
        message: err?.message || 'Terjadi kesalahan saat menerapkan data backup.',
      });
      return { success: false, message: err?.message || 'Gagal memulihkan database' };
    }
  };

  const setUserWalletBalance = (userId: string, balance: number, note?: string) => {
    const safeBalance = safeNonNegativeNumber(balance, 0);
    setWallets((prev) => {
      const existing = prev?.[userId];
      const prevBal = existing ? safeNonNegativeNumber(existing.balance, 0) : 0;
      const updated: Wallet = existing
        ? { ...existing, balance: safeBalance, updatedAt: new Date().toISOString() }
        : {
            id: `wal_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            userId,
            balance: safeBalance,
            dailySpent: 0,
            dailyLimit: 500000,
            lastSpentDate: new Date().toISOString().split('T')[0],
            updatedAt: new Date().toISOString(),
          };
      const newMap = { ...(prev ?? {}), [userId]: updated };
      safeStorageSet('kop46_wallets', newMap);

      if (prevBal !== safeBalance) {
        const nowIso = new Date().toISOString();
        const diff = safeBalance - prevBal;
        const isUp = diff > 0;
        const balanceLogEntry: BalanceLog = {
          id: `LOG-${nowIso.slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
          userId,
          type: isUp ? 'TOP_UP' : 'PAYMENT',
          amount: Math.abs(diff),
          prevBalance: prevBal,
          afterBalance: safeBalance,
          description:
            note ||
            `Penyesuaian Saldo oleh Administrator (${isUp ? '+' : '-'}Rp ${formatCurrency(Math.abs(diff))})`,
          timestamp: nowIso,
          cashierName: currentUser?.fullName || 'Admin Koperasi',
        };
        setBalanceLogs((old) => [balanceLogEntry, ...safeArray(old)]);
      }

      return newMap;
    });

    if (getApiAuthToken()) {
      void apiRequest(`/api/wallets/${encodeURIComponent(userId)}/balance`, {
        method: 'PUT',
        body: JSON.stringify({ balance: safeBalance, note }),
      });
    }
  };

  const bulkImportProducts = async (
    incomingProducts: Array<Omit<Product, 'id'> & { id?: string }>
  ): Promise<{
    success: boolean;
    addedCount: number;
    updatedCount: number;
    message: string;
    importedProducts: Product[];
  }> => {
    if (getApiAuthToken()) {
      const apiRes = await apiRequest<{
        success: boolean;
        addedCount: number;
        updatedCount: number;
        importedProducts: Product[];
        message: string;
      }>('/api/products/bulk-import', {
        method: 'POST',
        body: JSON.stringify({ products: incomingProducts }),
      });
      if (apiRes.available && apiRes.ok && apiRes.data?.success) {
        const refreshRes = await apiRequest<{
          products?: Product[];
          categories?: ProductCategoryItem[];
        }>('/api/bootstrap');
        if (refreshRes.ok && Array.isArray(refreshRes.data?.products)) {
          commitProducts(refreshRes.data.products);
        }
        if (refreshRes.ok && Array.isArray(refreshRes.data?.categories)) {
          setCategories(refreshRes.data.categories);
        }
        return {
          success: true,
          addedCount: apiRes.data.addedCount || 0,
          updatedCount: apiRes.data.updatedCount || 0,
          importedProducts: safeArray(apiRes.data.importedProducts),
          message: apiRes.data.message || 'Impor produk berhasil.',
        };
      }
    }

    let addedCount = 0;
    let updatedCount = 0;
    const workingList = [...safeArray(products)];
    const workingCategories = [...safeArray(categories)];
    let categoriesChanged = false;
    const processedProducts: Product[] = [];

    for (const item of safeArray(incomingProducts)) {
      const cleanSku = (item?.sku || '').trim();
      const cleanName = (item?.name || '').trim();
      const cleanCategory = (item?.category || 'Alat Tulis Kantor (ATK)').trim() || 'Alat Tulis Kantor (ATK)';

      if (!workingCategories.some((c) => c.name.toLowerCase() === cleanCategory.toLowerCase())) {
        workingCategories.push({
          id: `cat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          name: cleanCategory,
          icon: '📦',
          color: 'bg-indigo-100 text-indigo-700',
          description: `Kategori ${cleanCategory} dibuat otomatis saat impor katalog`,
          createdAt: new Date().toISOString(),
        });
        categoriesChanged = true;
      }

      const existingIdx = workingList.findIndex(
        (p) =>
          (cleanSku && p.sku?.toLowerCase() === cleanSku.toLowerCase()) ||
          p.name?.toLowerCase() === cleanName.toLowerCase()
      );

      if (existingIdx !== -1) {
        const existing = workingList[existingIdx];
        const updated: Product = {
          ...existing,
          name: item.name || existing.name,
          category: cleanCategory || existing.category,
          buyPrice: safeNonNegativeNumber(item.buyPrice, existing.buyPrice),
          sellPrice: safeNonNegativeNumber(item.sellPrice, existing.sellPrice),
          stock: item.stock !== undefined ? safeNonNegativeNumber(item.stock, existing.stock) : existing.stock,
          minStock: item.minStock !== undefined ? safeNonNegativeNumber(item.minStock, existing.minStock) : existing.minStock,
          imageUrl: item.imageUrl || existing.imageUrl,
          description: item.description || existing.description,
          barcode: item.barcode || existing.barcode,
        };
        workingList[existingIdx] = updated;
        processedProducts.push(updated);
        updatedCount++;
      } else {
        const newProduct: Product = {
          ...item,
          category: cleanCategory,
          id: item.id || `prod_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          buyPrice: safeNonNegativeNumber(item.buyPrice, 0),
          sellPrice: safeNonNegativeNumber(item.sellPrice, 0),
          stock: safeNonNegativeNumber(item.stock, 0),
          minStock: safeNonNegativeNumber(item.minStock, 5) || 5,
        };
        workingList.unshift(newProduct);
        processedProducts.push(newProduct);
        addedCount++;
      }
    }

    if (categoriesChanged) {
      setCategories(workingCategories);
      safeStorageSet('kop46_categories_data', workingCategories);
    }

    commitProducts(workingList);

    const auditEntry: AuditLedgerEntry = {
      id: `adt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorId: currentUser?.id || 'admin',
      actorName: currentUser?.fullName || 'Admin Koperasi',
      actorRole: currentUser?.role || 'ROLE_ADMIN',
      actionType: 'STOCK_ADJUSTMENT',
      referenceId: `IMPORT-${Date.now()}`,
      description: `Bulk Import Produk: ${addedCount} produk baru, ${updatedCount} produk diperbarui`,
    };
    setAuditLogs((prev) => [auditEntry, ...safeArray(prev)]);

    return {
      success: true,
      addedCount,
      updatedCount,
      importedProducts: processedProducts,
      message: `Impor produk berhasil: ${addedCount} produk baru ditambahkan, ${updatedCount} diperbarui.`,
    };
  };

  const submitSupportTicket = async (payload: {
    targetRole: UserRole;
    category: string;
    subject: string;
    message: string;
  }): Promise<{ success: boolean; message: string; ticket?: SupportTicket }> => {
    const cleanCategory = (payload.category || 'Pertanyaan Umum').trim();
    const cleanSubject = (payload.subject || '').trim();
    const cleanMessage = (payload.message || '').trim();
    const canonicalSenderRole = normalizeTicketRole(currentUser?.role || 'ROLE_PEMBELI');
    const canonicalTargetRole = normalizeTicketRole(payload.targetRole || 'ROLE_ADMIN');

    if (canonicalSenderRole === 'ROLE_PEMBELI' && canonicalTargetRole === 'ROLE_PEMBELI') {
      return {
        success: false,
        message: 'Pembeli tidak diperbolehkan mengirim bantuan ke sesama Pembeli. Pilih tujuan Admin, Kasir, atau Kepala Sekolah.',
      };
    }

    if (cleanSubject.length < 3) {
      return { success: false, message: 'Subjek keluhan/pertanyaan minimal 3 karakter.' };
    }
    if (cleanMessage.length < 5) {
      return { success: false, message: 'Detail pertanyaan atau keluhan minimal 5 karakter.' };
    }

    const targetLabel = getTicketRoleLabel(canonicalTargetRole);

    if (getApiAuthToken()) {
      const apiRes = await apiRequest<{ success: boolean; message?: string; ticket?: SupportTicket }>(
        '/api/support-tickets',
        {
          method: 'POST',
          body: JSON.stringify({
            targetRole: canonicalTargetRole,
            category: cleanCategory,
            subject: cleanSubject,
            message: cleanMessage,
          }),
        }
      );
      if (apiRes.available) {
        if (!apiRes.ok || !apiRes.data?.ticket) {
          return { success: false, message: apiRes.data?.message || 'Gagal mengirim pesan bantuan.' };
        }
        const created: SupportTicket = {
          ...apiRes.data.ticket,
          senderRole: normalizeTicketRole(apiRes.data.ticket.senderRole),
          targetRole: normalizeTicketRole(apiRes.data.ticket.targetRole || canonicalTargetRole),
        };
        setSupportTickets((prev) => [created, ...safeArray(prev)]);
        addToast({
          type: 'success',
          title: 'Pesan Bantuan Terkirim',
          message: `Tiket #${created.ticketCode} masuk ke Kotak Masuk ${targetLabel}.`,
        });
        return { success: true, message: apiRes.data.message || 'Pesan bantuan terkirim!', ticket: created };
      }
    }

    const now = new Date();
    const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
    const ticket: SupportTicket = {
      id: `tkt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      ticketCode: `TKT-${datePart}-${String(Math.floor(100 + Math.random() * 900))}`,
      senderId: currentUser?.id || 'guest',
      senderUsername: currentUser?.username || 'pengguna',
      senderName: currentUser?.fullName || 'Anggota Koperasi',
      senderRole: canonicalSenderRole,
      senderNisn: currentUser?.nisn,
      senderClass: currentUser?.kelas,
      targetRole: canonicalTargetRole,
      category: cleanCategory,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'WAITING',
      createdAt: now.toISOString(),
    };

    setSupportTickets((prev) => [ticket, ...safeArray(prev)]);
    addToast({
      type: 'success',
      title: 'Pesan Bantuan Terkirim!',
      message: `Tiket #${ticket.ticketCode} berhasil dikirim ke Kotak Masuk ${targetLabel}.`,
    });

    return {
      success: true,
      message: `Pesan bantuan berhasil dikirim ke ${targetLabel}.`,
      ticket,
    };
  };

  const replySupportTicket = async (
    ticketId: string,
    replyText: string,
    markResolved = true
  ): Promise<{ success: boolean; message: string }> => {
    const cleanReply = (replyText || '').trim();
    if (!cleanReply) {
      return { success: false, message: 'Isi balasan tidak boleh kosong.' };
    }

    const responderRole = normalizeTicketRole(currentUser?.role || 'ROLE_ADMIN');

    if (getApiAuthToken()) {
      const apiRes = await apiRequest<{ success: boolean; message?: string; ticket?: SupportTicket }>(
        `/api/support-tickets/${encodeURIComponent(ticketId)}/reply`,
        {
          method: 'PUT',
          body: JSON.stringify({ replyText: cleanReply, markResolved }),
        }
      );
      if (apiRes.available) {
        if (!apiRes.ok || !apiRes.data?.ticket) {
          return { success: false, message: apiRes.data?.message || 'Gagal membalas pesan.' };
        }
        const saved: SupportTicket = {
          ...apiRes.data.ticket,
          senderRole: normalizeTicketRole(apiRes.data.ticket.senderRole),
          targetRole: normalizeTicketRole(apiRes.data.ticket.targetRole),
          repliedByRole: apiRes.data.ticket.repliedByRole
            ? normalizeTicketRole(apiRes.data.ticket.repliedByRole)
            : responderRole,
        };
        setSupportTickets((prev) => safeArray(prev).map((t) => (t.id === saved.id ? saved : t)));
        addToast({
          type: 'success',
          title: markResolved ? 'Balasan Terkirim (Dibalas / Selesai)' : 'Balasan Terkirim',
          message: `Balasan tiket #${saved.ticketCode} langsung dikirim kembali ke ${saved.senderName}.`,
        });
        return { success: true, message: apiRes.data.message || 'Balasan terkirim!' };
      }
    }

    const nowIso = new Date().toISOString();
    let targetCode = '';
    let senderDisplayName = '';
    setSupportTickets((prev) =>
      safeArray(prev).map((t) => {
        if (t.id !== ticketId) return t;
        targetCode = t.ticketCode;
        senderDisplayName = t.senderName;
        return {
          ...t,
          adminReply: cleanReply,
          repliedBy: currentUser?.fullName || getTicketRoleLabel(responderRole),
          repliedByRole: responderRole,
          repliedAt: nowIso,
          status: markResolved ? 'RESOLVED' : t.status,
          resolvedAt: markResolved ? nowIso : t.resolvedAt,
        };
      })
    );

    addToast({
      type: 'success',
      title: markResolved ? 'Balasan Terkirim (Dibalas / Selesai)' : 'Balasan Terkirim',
      message: `Balasan ${targetCode ? `#${targetCode} ` : ''}terkirim kembali ke ${senderDisplayName || 'pengirim'}.`,
    });
    return { success: true, message: 'Balasan berhasil dikirim kembali ke pengirim.' };
  };

  const updateSupportTicketStatus = async (
    ticketId: string,
    status: SupportTicketStatus
  ): Promise<{ success: boolean; message: string }> => {
    if (getApiAuthToken()) {
      const apiRes = await apiRequest<{ success: boolean; message?: string; ticket?: SupportTicket }>(
        `/api/support-tickets/${encodeURIComponent(ticketId)}/status`,
        {
          method: 'PUT',
          body: JSON.stringify({ status }),
        }
      );
      if (apiRes.available) {
        if (!apiRes.ok || !apiRes.data?.ticket) {
          return { success: false, message: apiRes.data?.message || 'Gagal memperbarui status tiket.' };
        }
        const saved: SupportTicket = {
          ...apiRes.data.ticket,
          senderRole: normalizeTicketRole(apiRes.data.ticket.senderRole),
          targetRole: normalizeTicketRole(apiRes.data.ticket.targetRole),
          repliedByRole: apiRes.data.ticket.repliedByRole
            ? normalizeTicketRole(apiRes.data.ticket.repliedByRole)
            : undefined,
        };
        setSupportTickets((prev) => safeArray(prev).map((t) => (t.id === saved.id ? saved : t)));
        addToast({
          type: status === 'RESOLVED' ? 'success' : 'info',
          title: status === 'RESOLVED' ? 'Tiket Dibalas / Selesai' : 'Tiket Dibuka Kembali',
          message: `Status tiket #${saved.ticketCode} diubah menjadi ${status === 'RESOLVED' ? 'Dibalas / Selesai' : 'Menunggu'}.`,
        });
        return { success: true, message: apiRes.data.message || 'Status diperbarui.' };
      }
    }

    const nowIso = new Date().toISOString();
    let targetCode = '';
    setSupportTickets((prev) =>
      safeArray(prev).map((t) => {
        if (t.id !== ticketId) return t;
        targetCode = t.ticketCode;
        return {
          ...t,
          status,
          resolvedAt: status === 'RESOLVED' ? nowIso : undefined,
        };
      })
    );

    addToast({
      type: status === 'RESOLVED' ? 'success' : 'info',
      title: status === 'RESOLVED' ? 'Tiket Dibalas / Selesai' : 'Tiket Dibuka Kembali',
      message: `Tiket ${targetCode ? `#${targetCode}` : ''} berstatus ${status === 'RESOLVED' ? 'Dibalas / Selesai' : 'Menunggu'}.`,
    });
    return { success: true, message: 'Status tiket diperbarui.' };
  };

  return (
    <AppContext.Provider
      value={{
        products,
        categories,
        wallets,
        orders,
        transactions,
        auditLogs,
        balanceLogs,
        getUserBalanceLogs,
        addBalanceLog,
        toasts,
        addToast,
        removeToast,
        qrisIncomingAlert,
        dismissQrisIncomingAlert,
        isQrisVoiceMuted,
        toggleQrisVoiceMute,
        addCategory,
        updateCategory,
        deleteCategory,
        getUserWallet,
        topUpWallet,
        updateDailyLimit,
        createPosSale,
        createPreOrder,
        approveQrisPreOrder,
        rejectQrisPreOrder,
        verifyAndDeliverPreOrder,
        updateOrderStatus,
        addProduct,
        updateProduct,
        adjustStock,
        deleteProduct,
        deleteProductsBatch,
        restoreProducts,
        resetDefaultCatalog,
        forceRecoverDefaultProducts,
        cancelOrder,
        resetToFactoryData,
        restoreBackupData,
        bulkImportProducts,
        setUserWalletBalance,
        headerConfig,
        updateHeaderConfig,
        resetHeaderConfig,
        supportTickets,
        submitSupportTicket,
        replySupportTicket,
        updateSupportTicketStatus,
        cashierShifts,
        activeCashierShift,
        dailyCashierLock,
        cashierShiftAccess,
        clockInCashier,
        clockOutCashier,
        getShiftTransactionCount,
        qrisConfig,
        updateQrisConfig,
        resetQrisConfig,
        shiftSettlements,
        cashExpenses,
        settleCashierShift,
        addTreasurerExpense,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
