export type UserRole = 'ROLE_ADMIN' | 'ROLE_KASIR' | 'ROLE_PEMBELI' | 'ROLE_SISWA' | 'ROLE_KEPSEK' | 'ROLE_OWNER';

export interface User {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: UserRole;
  jabatan?: string;
  isBendahara?: boolean;
  nisn?: string;
  kelas?: string;
  avatarUrl?: string;
  spendingLimit?: number; // Daily spending limit for students in IDR
  status?: 'ACTIVE' | 'FROZEN';
  lastLoginIp?: string;
  lastLoginAt?: string;
  plainPassHint?: string;
  password?: string;
  passwordHash?: string;
  transactionPin?: string;
}

export interface Wallet {
  id: string;
  userId: string;
  balance: number;
  dailySpent: number;
  dailyLimit: number;
  lastSpentDate: string; // YYYY-MM-DD
  updatedAt: string;
}

export type BalanceLogType = 'TOP_UP' | 'PAYMENT' | 'REFUND';

export interface BalanceLog {
  id: string; // e.g. LOG-20261102-001
  userId: string;
  username?: string;
  userName?: string;
  userNisn?: string;
  userClass?: string;
  type: BalanceLogType;
  amount: number; // positive nominal number
  prevBalance: number;
  afterBalance: number;
  description: string;
  timestamp: string; // ISO string
  cashierId?: string;
  cashierName?: string;
  referenceId?: string; // e.g. orderCode or trxNumber
}

export interface ProductCategoryItem {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  createdAt: string;
}

export type ProductCategory = string;

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  imageUrl: string;
  description: string;
  barcode?: string;
  isPopular?: boolean;
  unit?: string;
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PENDING_VERIFICATION'
  | 'PAID'
  | 'READY_FOR_PICKUP'
  | 'COMPLETED'
  | 'CANCELLED';
export type PaymentMethod = 'WALLET' | 'CASH' | 'QRIS';
export type OrderChannel = 'POS_DIRECT' | 'ONLINE';
export type HandoverType = 'DIRECT' | 'PRE_ORDER';

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Order {
  id: string;
  orderCode: string; // e.g. KOP-2026-9041
  userId: string;
  username?: string;
  userName: string;
  userNisn?: string;
  userClass?: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  orderChannel?: OrderChannel;
  handoverType?: HandoverType;
  pickupDate?: string; // YYYY-MM-DD
  pickupDayLabel?: string; // e.g. Senin, 30 November 2026
  cashReceived?: number;
  changeGiven?: number;
  cashierId?: string;
  cashierName?: string;
  paidAt?: string;
  qrPassCode: string;
  createdAt: string;
  pickupTime?: string;
  notes?: string;
  paymentProofUrl?: string;
  paymentProofUploadedAt?: string;
  verifiedByCashierId?: string;
  verifiedByCashierName?: string;
  verifiedAt?: string;
}

export type TransactionType = 'TOP_UP' | 'POS_PURCHASE' | 'PRE_ORDER' | 'REFUND';

export interface Transaction {
  id: string;
  transactionNumber: string; // e.g. TRX-POS-8891 or TRX-KOP-2026-9041
  referenceId: string;
  userId: string;
  username?: string;
  userName: string;
  userNisn?: string;
  userClass?: string;
  previousBalance?: number;
  finalBalance?: number;
  type: TransactionType;
  amount: number;
  paymentMethod: PaymentMethod;
  orderChannel?: OrderChannel;
  handoverType?: HandoverType;
  pickupDate?: string;
  pickupDayLabel?: string;
  items?: OrderItem[];
  cashReceived?: number;
  changeGiven?: number;
  cashierId?: string;
  cashierName?: string;
  createdAt: string;
  description: string;
}

export interface QrisConfig {
  imageDataUrl: string;
  merchantName: string;
  nmid: string;
  isCustom?: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ShiftSettlement {
  id: string;
  shiftId: string;
  shiftDate: string;
  cashierId: string;
  cashierName: string;
  cashTotal: number;
  qrisTotal: number;
  totalRevenue: number;
  transactionCount: number;
  receivedByTreasurerId: string;
  receivedByTreasurerName: string;
  settledAt: string;
  notes?: string;
}

export interface TreasurerExpense {
  id: string;
  date: string; // YYYY-MM-DD
  category: string;
  description: string;
  amount: number;
  sourceAccount: 'CASH' | 'QRIS';
  recordedById: string;
  recordedByName: string;
  createdAt: string;
}

export type AuditAction = 
  | 'TOP_UP' 
  | 'POS_SALE' 
  | 'PRE_ORDER_CREATED' 
  | 'PRE_ORDER_COMPLETED' 
  | 'PRE_ORDER_CANCELLED'
  | 'STOCK_ADJUSTMENT' 
  | 'PRODUCT_CREATED' 
  | 'PRODUCT_UPDATED' 
  | 'PRODUCT_DELETED'
  | 'DAILY_LIMIT_CHANGED'
  | 'SYSTEM_BACKUP'
  | 'SYSTEM_RESTORE'
  | 'SYSTEM_SETTINGS_UPDATED'
  | 'CASHIER_CLOCK_IN'
  | 'CASHIER_CLOCK_OUT'
  | 'TREASURER_SETTLEMENT'
  | 'TREASURER_EXPENSE'
  | 'QRIS_UPDATED'
  | 'QRIS_PAYMENT_APPROVED'
  | 'QRIS_PAYMENT_REJECTED';

export interface AuditLedgerEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  actionType: AuditAction;
  referenceId: string;
  description: string;
  deltaAmount?: number;
  deltaStock?: number;
  snapshotBalance?: number;
  ipAddress?: string;
  statusHash?: string;
}

export type ThemeMode = 'light' | 'dark';
export type AccentColor = 'indigo' | 'emerald' | 'slate' | 'teal' | 'rose';

export interface ThemeColors {
  primary: string;
  primaryHover: string;
  primaryLight: string;
  primaryRing: string;
  primaryRgb: string;
  accent: string;
  bg: string;
  card: string;
  text: string;
  border: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  role: UserRole | 'ROLE_LOGIN';
  scope?: 'login' | 'admin' | 'kasir' | 'pembeli' | 'kepsek';
  mode: ThemeMode;
  colors: ThemeColors;
  gradientBadge: string;
  tagline: string;
  tags?: string[];
  isGalaxy?: boolean;
  isFloating?: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  duration?: number;
}

export type CoopStatus = 'OPEN' | 'CLOSED';

export interface HeaderConfig {
  coopName: string; // e.g. "Kop46 - Koperasi SMKN 46 Jakarta"
  slogan: string; // e.g. "Sistem Koperasi Sekolah Modern & Transparan"
  logoUrl: string; // Custom image logo URL or base64 data string (or empty for default badge)
  announcementText: string; // Marquee text e.g. "📢 Pengumuman: Pengambilan Baju Olahraga & Modul dapat diambil di Loket Kasir!"
  showAnnouncement: boolean; // Toggle display marquee
  coopStatus: CoopStatus; // 'OPEN' | 'CLOSED'
  csWhatsapp?: string; // Nomor WhatsApp CS Koperasi (default: 6281234567890)
  lastUpdated?: string;
  updatedBy?: string;
}

export const DEFAULT_HEADER_CONFIG: HeaderConfig = {
  coopName: 'Kop46 - Koperasi SMKN 46 Jakarta',
  slogan: 'Sistem Koperasi Sekolah Modern & Transparan',
  logoUrl: '',
  announcementText: '📢 Pengumuman: Pengambilan Baju Olahraga & Modul Pembelajaran Praktik Kejuruan dapat diambil di Loket Kasir!',
  showAnnouncement: true,
  coopStatus: 'OPEN',
  csWhatsapp: '6281234567890',
  lastUpdated: new Date().toISOString(),
  updatedBy: 'Sistem Administrator',
};

export type SupportTicketStatus = 'WAITING' | 'RESOLVED';

export interface SupportTicket {
  id: string;
  ticketCode: string;
  senderId: string;
  senderUsername: string;
  senderName: string;
  senderRole: UserRole;
  senderNisn?: string;
  senderClass?: string;
  targetRole: UserRole;
  category: string;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  adminReply?: string;
  repliedBy?: string;
  repliedByRole?: UserRole;
  repliedAt?: string;
  resolvedAt?: string;
  createdAt: string;
}

export type CashierShiftStatus = 'ACTIVE' | 'COMPLETED';

export interface CashierShiftRecord {
  id: string;
  date: string; // YYYY-MM-DD
  cashierId: string;
  cashierName: string;
  cashierUsername?: string;
  clockInAt: string; // ISO string
  clockOutAt?: string; // ISO string
  durationSeconds?: number;
  totalTransactions: number;
  status: CashierShiftStatus;
}

export interface DailyCashierLock {
  date: string; // YYYY-MM-DD (local date)
  cashierId: string;
  cashierName: string;
  cashierUsername?: string;
  clockInAt: string; // ISO string
  clockInTimeLabel: string; // e.g. 08:15:20
  clockOutAt?: string;
  status: CashierShiftStatus;
}

export interface CashierShiftAccessState {
  canTransact: boolean;
  isMyActiveShift: boolean;
  isLockedByOther: boolean;
  lockReason: 'NONE' | 'NOT_OPENED' | 'HELD_BY_OTHER';
  holderName?: string;
  holderUsername?: string;
  holderClockInTime?: string;
  bannerMessage: string;
}

