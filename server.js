import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3020;
const IS_VERCEL = Boolean(process.env.VERCEL);
const SESSION_SECRET =
  (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim()) ||
  crypto.randomBytes(32).toString('hex');

const DEFAULT_HEADER_CONFIG = {
  coopName: 'Kop46 - Koperasi SMKN 46 Jakarta',
  slogan: 'Sistem Koperasi Sekolah Modern & Transparan',
  logoUrl: '',
  announcementText:
    '📢 Pengumuman: Pengambilan Baju Olahraga & Modul Pembelajaran Praktik Kejuruan dapat diambil di Loket Kasir!',
  showAnnouncement: true,
  coopStatus: 'OPEN',
  csWhatsapp: '6281234567890',
  lastUpdated: new Date().toISOString(),
  updatedBy: 'Sistem Administrator',
};

const SEED_CATEGORIES = [
  {
    id: 'cat_001',
    name: 'Seragam & Wearpack',
    icon: '👔',
    color: 'blue',
    description: 'Batik 46, Baju OSIS, Wearpack Praktik, Baju Pramuka',
    createdAt: '2026-01-01 00:00:00.000',
  },
  {
    id: 'cat_002',
    name: 'Atribut & Perlengkapan',
    icon: '🎖️',
    color: 'amber',
    description: 'Dasi, Topi, Gesper Logo 46, Bet Lokasi',
    createdAt: '2026-01-01 00:00:00.000',
  },
  {
    id: 'cat_003',
    name: 'Buku & Modul Pembelajaran',
    icon: '📚',
    color: 'purple',
    description: 'Buku Modul Kejuruan, Binder B5, LKS Kurikulum Merdeka',
    createdAt: '2026-01-01 00:00:00.000',
  },
  {
    id: 'cat_004',
    name: 'Alat Tulis Kantor (ATK)',
    icon: '✏️',
    color: 'emerald',
    description: 'Pensil 2B, Correction Tape, Penggaris Set, Pulpen Gel',
    createdAt: '2026-01-01 00:00:00.000',
  },
  {
    id: 'cat_005',
    name: 'Konsumsi & Snack Koperasi',
    icon: '🥪',
    color: 'rose',
    description: 'Makanan Ringan, Minuman Dingin, Roti & Air Mineral',
    createdAt: '2026-01-01 00:00:00.000',
  },
];

const SEED_PRODUCTS = [
  { id: 'prod_001', sku: 'SRG-BTK-46', name: 'Seragam Batik Resmi 46', category: 'Seragam & Wearpack', buyPrice: 100000, sellPrice: 125000, stock: 150, minStock: 25, imageUrl: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400&auto=format&fit=crop&q=80', description: 'Kemeja batik resmi identitas siswa SMKN 46 Jakarta bahan katun primisima adem.', barcode: '8991001001', isPopular: true },
  { id: 'prod_002', sku: 'SRG-WRP-46', name: 'Wearpack Praktik Kejuruan PPLG/AKL/BR', category: 'Seragam & Wearpack', buyPrice: 115000, sellPrice: 145000, stock: 120, minStock: 20, imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=80', description: 'Baju kerja lapangan dan lab praktik kejuruan resmi siswa SMKN 46 bahan drill premium tebal dan nyaman.', barcode: '8991001002', isPopular: true },
  { id: 'prod_003', sku: 'SRG-OLG-46', name: 'Baju & Celana Olahraga (Satu Stel)', category: 'Seragam & Wearpack', buyPrice: 110000, sellPrice: 140000, stock: 100, minStock: 20, imageUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=400&auto=format&fit=crop&q=80', description: 'Satu set kaos dry-fit dan celana training olahraga bertuliskan identitas SMKN 46 Jakarta.', barcode: '8991001003', isPopular: true },
  { id: 'prod_004', sku: 'SRG-ALM-46', name: 'Jas Almamater SMKN 46', category: 'Seragam & Wearpack', buyPrice: 140000, sellPrice: 175000, stock: 80, minStock: 15, imageUrl: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=400&auto=format&fit=crop&q=80', description: 'Jas almamater resmi SMKN 46 Jakarta dengan badge bordir emas identitas kebanggaan sekolah.', barcode: '8991001004', isPopular: true },
  { id: 'prod_005', sku: 'SRG-OSI-46', name: 'Baju OSIS Putih & Celana/Rok Abu-Abu', category: 'Seragam & Wearpack', buyPrice: 105000, sellPrice: 135000, stock: 200, minStock: 30, imageUrl: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=400&auto=format&fit=crop&q=80', description: 'Seragam harian nasional kemeja putih katun TC dan celana/rok abu-abu bahan famatex rapi.', barcode: '8991001005', isPopular: true },
  { id: 'prod_006', sku: 'SRG-PRM-46', name: 'Seragam Pramuka Lengkap', category: 'Seragam & Wearpack', buyPrice: 110000, sellPrice: 140000, stock: 110, minStock: 20, imageUrl: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=400&auto=format&fit=crop&q=80', description: 'Seragam pramuka penegak lengan pendek cokelat muda dan celana/rok cokelat tua standar Kwarnas.', barcode: '8991001006', isPopular: false },
  { id: 'prod_007', sku: 'ATB-DSI-46', name: 'Dasi Panjang Abu-Abu 46 / Dasi Pramuka', category: 'Atribut & Perlengkapan', buyPrice: 12000, sellPrice: 20000, stock: 250, minStock: 40, imageUrl: 'https://images.unsplash.com/photo-1589756823695-278bc923f962?w=400&auto=format&fit=crop&q=80', description: 'Dasi panjang bordir logo SMKN 46 dan dasi/kacu pramuka penegak bahan halus.', barcode: '8991001007', isPopular: true },
  { id: 'prod_008', sku: 'ATB-GSP-46', name: 'Gesper Logam Logo 46', category: 'Atribut & Perlengkapan', buyPrice: 18000, sellPrice: 30000, stock: 180, minStock: 30, imageUrl: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=400&auto=format&fit=crop&q=80', description: 'Ikat pinggang nilon tebal hitam kepala logam timbul emboss logo resmi SMKN 46 Jakarta.', barcode: '8991001008', isPopular: true },
  { id: 'prod_009', sku: 'ATB-BET-46', name: 'Paket Bet Lokasi & OSIS 46', category: 'Atribut & Perlengkapan', buyPrice: 8000, sellPrice: 15000, stock: 300, minStock: 50, imageUrl: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=400&auto=format&fit=crop&q=80', description: 'Satu set badge bordir komputer: Bet Lokasi DKI Jakarta, Bet Sekolah SMKN 46, dan Lambang OSIS.', barcode: '8991001009', isPopular: true },
  { id: 'prod_010', sku: 'ATB-TPI-46', name: 'Topi Sekolah SMKN 46', category: 'Atribut & Perlengkapan', buyPrice: 15000, sellPrice: 25000, stock: 200, minStock: 30, imageUrl: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=400&auto=format&fit=crop&q=80', description: 'Topi upacara bendera bahan drill bordir logo SMKN 46 dan bagian belakang karet pas kepala.', barcode: '8991001010', isPopular: true },
  { id: 'prod_011', sku: 'ATB-KKS-46', name: 'Kaos Kaki Logo 46 (Hitam/Putih)', category: 'Atribut & Perlengkapan', buyPrice: 8000, sellPrice: 15000, stock: 300, minStock: 50, imageUrl: 'https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?w=400&auto=format&fit=crop&q=80', description: 'Kaos kaki rajut spandex lembut tebal menyerap keringat dengan rajutan logo SMKN 46.', barcode: '8991001011', isPopular: true },
  { id: 'prod_012', sku: 'ATB-KRD-46', name: 'Kerudung Berlogo SMKN 46 (Putih OSIS, Cokelat Pramuka, Hitam)', category: 'Atribut & Perlengkapan', buyPrice: 22000, sellPrice: 32000, stock: 45, minStock: 15, imageUrl: 'https://images.unsplash.com/photo-1585728748178-577629505238?w=400&auto=format&fit=crop&q=80', description: 'Jilbab segi empat voal premium dengan sablon logo SMKN 46 rapi dan tegak di dahi.', barcode: '8991001012', isPopular: true },
  { id: 'prod_013', sku: 'ATK-BND-B5', name: 'Binder B5 Kulit Kop46', category: 'Alat Tulis Kantor (ATK)', buyPrice: 28000, sellPrice: 38000, stock: 90, minStock: 20, imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80', description: 'Binder note ukuran B5 bahan cover kulit sintetis eksklusif grafir Kop46 dengan 26 ring besi.', barcode: '8991001013', isPopular: true },
  { id: 'prod_014', sku: 'ATK-TPX-COR', name: 'Correction Tape / Tipe-X Joyko Set', category: 'Alat Tulis Kantor (ATK)', buyPrice: 5500, sellPrice: 8000, stock: 95, minStock: 25, imageUrl: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=400&auto=format&fit=crop&q=80', description: 'Pita koreksi tipe-x kertas kering instan Joyko panjang 12 meter anti kusut.', barcode: '8991001014', isPopular: true },
  { id: 'prod_015', sku: 'ATK-PUL-GEL', name: 'Pulpen Gel Black/Blue', category: 'Alat Tulis Kantor (ATK)', buyPrice: 3000, sellPrice: 4500, stock: 180, minStock: 40, imageUrl: 'https://images.unsplash.com/photo-1585336261026-407b1d1bc678?w=400&auto=format&fit=crop&q=80', description: 'Pulpen gel 0.5mm mata jarum anti macet dan cepat kering untuk catatan rapi.', barcode: '8991001015', isPopular: true },
  { id: 'prod_016', sku: 'ATK-DFO-PCK', name: 'Kertas Double Folio (1 Pack)', category: 'Alat Tulis Kantor (ATK)', buyPrice: 14000, sellPrice: 18000, stock: 74, minStock: 20, imageUrl: 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=400&auto=format&fit=crop&q=80', description: '1 pack kertas double folio bergaris isi 50 lembar tebal standar untuk tugas dan ujian sekolah.', barcode: '8991001016', isPopular: true },
  { id: 'prod_017', sku: 'MDL-KEJ-46', name: 'Modul Pembelajaran Kejuruan 46', category: 'Buku & Modul Pembelajaran', buyPrice: 32000, sellPrice: 42000, stock: 60, minStock: 15, imageUrl: 'https://images.unsplash.com/photo-1532012164546-f432f2e3777f?w=400&auto=format&fit=crop&q=80', description: 'Buku diktat modul praktikum kompetensi kejuruan kurikulum merdeka SMKN 46 Jakarta.', barcode: '8991001017', isPopular: true },
  { id: 'prod_018', sku: 'MDL-LKS-SEM', name: 'Buku LKS Semester', category: 'Buku & Modul Pembelajaran', buyPrice: 18000, sellPrice: 24000, stock: 85, minStock: 20, imageUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=400&auto=format&fit=crop&q=80', description: 'Lembar kerja siswa (LKS) kumpulan ringkasan materi dan bank soal evaluasi semester.', barcode: '8991001018', isPopular: false },
  { id: 'prod_019', sku: 'MDL-PKL-JRN', name: 'Buku Jurnal PKL / Prakerin', category: 'Buku & Modul Pembelajaran', buyPrice: 20000, sellPrice: 28000, stock: 50, minStock: 15, imageUrl: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=400&auto=format&fit=crop&q=80', description: 'Buku laporan dan jurnal presensi kegiatan Praktik Kerja Lapangan (PKL) siswa SMKN 46.', barcode: '8991001019', isPopular: true },
  { id: 'prod_020', sku: 'SNK-AOKA-CKL', name: 'Roti Aoka Panggang Cokelat / Keju', category: 'Konsumsi & Snack Koperasi', buyPrice: 2500, sellPrice: 3500, stock: 80, minStock: 20, imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&auto=format&fit=crop&q=80', description: 'Roti panggang empuk lembut isi selai cokelat legit camilan favorit siswa.', barcode: '8991001020', isPopular: true },
  { id: 'prod_021', sku: 'SNK-MIN-LEM-600', name: 'Air Mineral Le Minerale 600ml', category: 'Konsumsi & Snack Koperasi', buyPrice: 2500, sellPrice: 4000, stock: 120, minStock: 25, imageUrl: 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?w=400&auto=format&fit=crop&q=80', description: 'Air mineral pegunungan segar dingin atau suhu ruang untuk hidrasi aktif siswa.', barcode: '8991001021', isPopular: true },
  { id: 'prod_022', sku: 'SNK-TEH-KTK-200', name: 'Teh Kotak Sosro Melati 200ml', category: 'Konsumsi & Snack Koperasi', buyPrice: 3000, sellPrice: 4500, stock: 90, minStock: 20, imageUrl: 'https://images.unsplash.com/photo-1556881286-fc6915169721?w=400&auto=format&fit=crop&q=80', description: 'Minuman teh melati asli siap minum kemasan kotak higienis dingin.', barcode: '8991001022', isPopular: true },
  { id: 'prod_023', sku: 'SNK-KRP-BLD-46', name: 'Keripik Singkong Pedas Manis Kop46', category: 'Konsumsi & Snack Koperasi', buyPrice: 4000, sellPrice: 6000, stock: 65, minStock: 15, imageUrl: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400&auto=format&fit=crop&q=80', description: 'Camilan keripik singkong renyah bumbu balado khas buatan mitra UMKM koperasi.', barcode: '8991001023', isPopular: false },
];

// ============================================================================
// CRYPTO HELPERS (scrypt password hashing & HMAC-SHA256 Bearer tokens)
// ============================================================================
function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(plainPassword, storedHash) {
  if (!plainPassword || !storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  const derived = crypto.scryptSync(String(plainPassword), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function safeCompareText(a, b) {
  const bufA = crypto.createHash('sha256').update(String(a || '')).digest();
  const bufB = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(user) {
  const payload = {
    sub: user.id,
    username: user.username,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 24, // 24 hours
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!parsed || !parsed.sub || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// ============================================================================
// SAFE SANITIZERS, JSON HELPERS & ROW MAPPERS
// ============================================================================
const safeNum = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
};

const safeSignedNum = (v, fallback = null) => {
  if (v === null || v === undefined) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : fallback;
};

function parseJsonCol(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object') return val;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function toMysqlDateTime(date = new Date()) {
  return date.toISOString().slice(0, 23).replace('T', ' ');
}

const isAdminRole = (role) => role === 'ROLE_ADMIN';
const isKepsekRole = (role) => role === 'ROLE_KEPSEK' || role === 'ROLE_OWNER';
const isKasirRole = (role) => role === 'ROLE_KASIR';
const isPembeliRole = (role) => role === 'ROLE_PEMBELI' || role === 'ROLE_SISWA';

function normalizeTicketRole(role) {
  if (role === 'ROLE_ADMIN') return 'ROLE_ADMIN';
  if (role === 'ROLE_KASIR') return 'ROLE_KASIR';
  if (role === 'ROLE_KEPSEK' || role === 'ROLE_OWNER') return 'ROLE_KEPSEK';
  if (role === 'ROLE_PEMBELI' || role === 'ROLE_SISWA') return 'ROLE_PEMBELI';
  return null;
}

function getTicketRoleVariants(canonicalRole) {
  if (canonicalRole === 'ROLE_KEPSEK') return ['ROLE_KEPSEK', 'ROLE_OWNER'];
  if (canonicalRole === 'ROLE_PEMBELI') return ['ROLE_PEMBELI', 'ROLE_SISWA'];
  return [canonicalRole];
}

function mapUserRow(row, includeOwnPin = false) {
  const base = {
    id: row.id,
    username: row.username,
    fullName: row.full_name,
    email: row.email || '',
    role: row.role,
    nisn: row.nisn || undefined,
    kelas: row.kelas || undefined,
    avatarUrl: row.avatar_url || undefined,
    spendingLimit: safeNum(row.spending_limit, 50000),
    status: row.status === 'FROZEN' ? 'FROZEN' : 'ACTIVE',
    lastLoginIp: row.last_login_ip || undefined,
    lastLoginAt: row.last_login_at ? new Date(row.last_login_at).toISOString() : undefined,
  };
  if (includeOwnPin) {
    base.transactionPin = row.transaction_pin || '201208';
  }
  return base;
}

function mapWalletRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    balance: Number(row.balance) || 0,
    dailySpent: Number(row.daily_spent) || 0,
    dailyLimit: Number(row.daily_limit) || 500000,
    lastSpentDate: row.last_spent_date || new Date().toISOString().split('T')[0],
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapCategoryRow(row) {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon || '📦',
    color: row.color || 'blue',
    description: row.description || '',
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

function mapProductRow(row) {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: row.category,
    buyPrice: Number(row.buy_price) || 0,
    sellPrice: Number(row.sell_price) || 0,
    stock: Number(row.stock) || 0,
    minStock: Number(row.min_stock) || 5,
    imageUrl: row.image_url || '',
    description: row.description || '',
    barcode: row.barcode || undefined,
    isPopular: Boolean(row.is_popular),
    unit: row.unit || undefined,
  };
}

function mapOrderRow(row) {
  const parsedItems = parseJsonCol(row.items, []);
  return {
    id: row.id,
    orderCode: row.order_code,
    userId: row.user_id,
    username: row.username || undefined,
    userName: row.user_name,
    userNisn: row.user_nisn || undefined,
    userClass: row.user_class || undefined,
    items: Array.isArray(parsedItems) ? parsedItems : [],
    totalAmount: Number(row.total_amount) || 0,
    status: row.status || 'PAID',
    paymentMethod: row.payment_method || 'WALLET',
    qrPassCode: row.qr_pass_code,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    pickupTime: row.pickup_time || undefined,
    notes: row.notes || undefined,
  };
}

function mapTransactionRow(row) {
  return {
    id: row.id,
    transactionNumber: row.transaction_number,
    referenceId: row.reference_id || '',
    userId: row.user_id,
    username: row.username || undefined,
    userName: row.user_name,
    userNisn: row.user_nisn || undefined,
    userClass: row.user_class || undefined,
    previousBalance: row.previous_balance !== null && row.previous_balance !== undefined ? Number(row.previous_balance) : undefined,
    finalBalance: row.final_balance !== null && row.final_balance !== undefined ? Number(row.final_balance) : undefined,
    type: row.type,
    amount: Number(row.amount) || 0,
    paymentMethod: row.payment_method || 'CASH',
    cashReceived: row.cash_received !== null && row.cash_received !== undefined ? Number(row.cash_received) : undefined,
    changeGiven: row.change_given !== null && row.change_given !== undefined ? Number(row.change_given) : undefined,
    cashierId: row.cashier_id || undefined,
    cashierName: row.cashier_name || undefined,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    description: row.description || '',
  };
}

function mapBalanceLogRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    username: row.username || undefined,
    userName: row.user_name || undefined,
    userNisn: row.user_nisn || undefined,
    userClass: row.user_class || undefined,
    type: row.type,
    amount: Number(row.amount) || 0,
    prevBalance: Number(row.prev_balance) || 0,
    afterBalance: Number(row.after_balance) || 0,
    description: row.description || '',
    timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : new Date().toISOString(),
    cashierId: row.cashier_id || undefined,
    cashierName: row.cashier_name || undefined,
    referenceId: row.reference_id || undefined,
  };
}

function mapAuditLogRow(row) {
  return {
    id: row.id,
    timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : new Date().toISOString(),
    actorId: row.actor_id || '',
    actorName: row.actor_name || '',
    actorRole: row.actor_role || 'ROLE_ADMIN',
    actionType: row.action_type,
    referenceId: row.reference_id || '',
    description: row.description || '',
    deltaAmount: row.delta_amount !== null && row.delta_amount !== undefined ? Number(row.delta_amount) : undefined,
    deltaStock: row.delta_stock !== null && row.delta_stock !== undefined ? Number(row.delta_stock) : undefined,
    snapshotBalance: row.snapshot_balance !== null && row.snapshot_balance !== undefined ? Number(row.snapshot_balance) : undefined,
    ipAddress: row.ip_address || undefined,
    statusHash: row.status_hash || undefined,
  };
}

function mapSupportTicketRow(row) {
  return {
    id: row.id,
    ticketCode: row.ticket_code,
    senderId: row.sender_id,
    senderUsername: row.sender_username,
    senderName: row.sender_name,
    senderRole: row.sender_role,
    senderNisn: row.sender_nisn || undefined,
    senderClass: row.sender_class || undefined,
    targetRole: row.target_role || 'ROLE_ADMIN',
    category: row.category || 'Umum',
    subject: row.subject,
    message: row.message,
    status: row.status === 'RESOLVED' ? 'RESOLVED' : 'WAITING',
    adminReply: row.admin_reply || undefined,
    repliedBy: row.replied_by || undefined,
    repliedByRole: row.replied_by_role || undefined,
    repliedAt: row.replied_at ? new Date(row.replied_at).toISOString() : undefined,
    resolvedAt: row.resolved_at ? new Date(row.resolved_at).toISOString() : undefined,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

// ============================================================================
// MYSQL POOL (mysql2/promise) & AUTO-RECONNECT / VERCEL COLD-START READY
// ============================================================================
function createPool() {
  const databaseUrl = (process.env.DATABASE_URL || '').trim();
  const sslEnabled = process.env.MYSQL_SSL === 'true';

  if (databaseUrl && databaseUrl.startsWith('mysql')) {
    const parsed = new URL(databaseUrl);
    return mysql.createPool({
      host: parsed.hostname,
      port: Number(parsed.port) || 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ''),
      ssl: sslEnabled || parsed.searchParams.get('ssl-mode') === 'REQUIRED' ? { rejectUnauthorized: false } : undefined,
      waitForConnections: true,
      connectionLimit: IS_VERCEL ? 5 : 15,
      queueLimit: 0,
      connectTimeout: 8000,
    });
  }

  const host = (process.env.MYSQL_HOST || '').trim();
  const user = (process.env.MYSQL_USER || '').trim();
  const database = (process.env.MYSQL_DATABASE || '').trim();

  if (!host || !user || !database) {
    return null;
  }

  return mysql.createPool({
    host,
    port: Number(process.env.MYSQL_PORT) || 3306,
    user,
    password: process.env.MYSQL_PASSWORD || '',
    database,
    ssl: sslEnabled ? { rejectUnauthorized: false } : undefined,
    waitForConnections: true,
    connectionLimit: IS_VERCEL ? 5 : 15,
    queueLimit: 0,
    connectTimeout: 8000,
  });
}

const pool = createPool();
let dbReady = false;
let initInFlight = null;
let reconnectTimer = null;

function scheduleReconnect() {
  if (IS_VERCEL || reconnectTimer || !pool) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    void connectAndInitDb();
  }, 3000);
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(80) PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL DEFAULT '',
    role VARCHAR(32) NOT NULL DEFAULT 'ROLE_PEMBELI',
    nisn VARCHAR(40) NULL,
    kelas VARCHAR(100) NULL,
    avatar_url TEXT NULL,
    spending_limit INT NOT NULL DEFAULT 50000,
    transaction_pin VARCHAR(10) NOT NULL DEFAULT '201208',
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    password_hash TEXT NOT NULL,
    last_login_ip VARCHAR(64) NULL,
    last_login_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX idx_users_role (role),
    INDEX idx_users_nisn (nisn)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS wallets (
    id VARCHAR(80) PRIMARY KEY,
    user_id VARCHAR(80) NOT NULL UNIQUE,
    balance BIGINT NOT NULL DEFAULT 0,
    daily_spent BIGINT NOT NULL DEFAULT 0,
    daily_limit BIGINT NOT NULL DEFAULT 500000,
    last_spent_date VARCHAR(20) NULL,
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT fk_wallets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(80) PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    icon VARCHAR(32) NOT NULL DEFAULT '📦',
    color VARCHAR(40) NOT NULL DEFAULT 'blue',
    description TEXT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(80) PRIMARY KEY,
    sku VARCHAR(80) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    category VARCHAR(120) NOT NULL,
    buy_price INT NOT NULL DEFAULT 0,
    sell_price INT NOT NULL DEFAULT 0,
    stock INT NOT NULL DEFAULT 0,
    min_stock INT NOT NULL DEFAULT 5,
    image_url TEXT NULL,
    description TEXT NULL,
    barcode VARCHAR(80) NULL,
    is_popular TINYINT(1) NOT NULL DEFAULT 0,
    unit VARCHAR(40) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX idx_products_category (category)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(80) PRIMARY KEY,
    order_code VARCHAR(80) NOT NULL UNIQUE,
    user_id VARCHAR(80) NOT NULL,
    username VARCHAR(80) NULL,
    user_name VARCHAR(150) NOT NULL,
    user_nisn VARCHAR(40) NULL,
    user_class VARCHAR(100) NULL,
    items JSON NOT NULL,
    total_amount BIGINT NOT NULL DEFAULT 0,
    status VARCHAR(32) NOT NULL DEFAULT 'PAID',
    payment_method VARCHAR(32) NOT NULL DEFAULT 'WALLET',
    qr_pass_code VARCHAR(120) NOT NULL UNIQUE,
    pickup_time TEXT NULL,
    notes TEXT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX idx_orders_user_id (user_id),
    INDEX idx_orders_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS transactions (
    id VARCHAR(80) PRIMARY KEY,
    transaction_number VARCHAR(80) NOT NULL UNIQUE,
    reference_id VARCHAR(120) NULL,
    user_id VARCHAR(80) NOT NULL,
    username VARCHAR(80) NULL,
    user_name VARCHAR(150) NOT NULL,
    user_nisn VARCHAR(40) NULL,
    user_class VARCHAR(100) NULL,
    previous_balance BIGINT NULL,
    final_balance BIGINT NULL,
    type VARCHAR(32) NOT NULL,
    amount BIGINT NOT NULL DEFAULT 0,
    payment_method VARCHAR(32) NOT NULL DEFAULT 'CASH',
    cash_received BIGINT NULL,
    change_given BIGINT NULL,
    cashier_id VARCHAR(80) NULL,
    cashier_name VARCHAR(150) NULL,
    description TEXT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_transactions_user_id (user_id),
    INDEX idx_transactions_created_at (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS balance_logs (
    id VARCHAR(80) PRIMARY KEY,
    user_id VARCHAR(80) NOT NULL,
    username VARCHAR(80) NULL,
    user_name VARCHAR(150) NULL,
    user_nisn VARCHAR(40) NULL,
    user_class VARCHAR(100) NULL,
    type VARCHAR(24) NOT NULL,
    amount BIGINT NOT NULL DEFAULT 0,
    prev_balance BIGINT NOT NULL DEFAULT 0,
    after_balance BIGINT NOT NULL DEFAULT 0,
    description TEXT NULL,
    cashier_id VARCHAR(80) NULL,
    cashier_name VARCHAR(150) NULL,
    reference_id VARCHAR(120) NULL,
    timestamp DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_balance_logs_user_id (user_id),
    INDEX idx_balance_logs_timestamp (timestamp)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(80) PRIMARY KEY,
    timestamp DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    actor_id VARCHAR(80) NULL,
    actor_name VARCHAR(150) NULL,
    actor_role VARCHAR(40) NULL,
    action_type VARCHAR(60) NOT NULL,
    reference_id VARCHAR(120) NULL,
    description TEXT NULL,
    delta_amount BIGINT NULL,
    delta_stock INT NULL,
    snapshot_balance BIGINT NULL,
    ip_address VARCHAR(64) NULL,
    status_hash VARCHAR(120) NULL,
    INDEX idx_audit_logs_timestamp (timestamp)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS app_settings (
    \`key\` VARCHAR(100) PRIMARY KEY,
    \`value\` JSON NOT NULL,
    updated_by VARCHAR(150) NULL,
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS support_tickets (
    id VARCHAR(80) PRIMARY KEY,
    ticket_code VARCHAR(60) NOT NULL UNIQUE,
    sender_id VARCHAR(80) NOT NULL,
    sender_username VARCHAR(80) NOT NULL,
    sender_name VARCHAR(150) NOT NULL,
    sender_role VARCHAR(40) NOT NULL,
    sender_nisn VARCHAR(40) NULL,
    sender_class VARCHAR(100) NULL,
    target_role VARCHAR(40) NOT NULL DEFAULT 'ROLE_ADMIN',
    category VARCHAR(80) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'WAITING',
    admin_reply TEXT NULL,
    replied_by VARCHAR(150) NULL,
    replied_by_role VARCHAR(40) NULL,
    replied_at DATETIME(3) NULL,
    resolved_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_support_tickets_sender (sender_id),
    INDEX idx_support_tickets_target (target_role),
    INDEX idx_support_tickets_status (status),
    INDEX idx_support_tickets_created (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

async function seedInitialData(conn) {
  // 1. Categories
  const [catCountRows] = await conn.query('SELECT COUNT(*) AS cnt FROM categories');
  if (Number(catCountRows[0]?.cnt || 0) === 0) {
    for (const c of SEED_CATEGORIES) {
      await conn.query(
        `INSERT IGNORE INTO categories (id, name, icon, color, description, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [c.id, c.name, c.icon, c.color, c.description, c.createdAt]
      );
    }
  }

  // 2. Products (23 default Kop46 products)
  const [prodCountRows] = await conn.query('SELECT COUNT(*) AS cnt FROM products');
  if (Number(prodCountRows[0]?.cnt || 0) === 0) {
    for (const p of SEED_PRODUCTS) {
      await conn.query(
        `INSERT IGNORE INTO products (id, sku, name, category, buy_price, sell_price, stock, min_stock, image_url, description, barcode, is_popular)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id,
          p.sku,
          p.name,
          p.category,
          p.buyPrice,
          p.sellPrice,
          p.stock,
          p.minStock,
          p.imageUrl,
          p.description,
          p.barcode || null,
          p.isPopular ? 1 : 0,
        ]
      );
    }
  }

  // 3. Header Config
  await conn.query(
    `INSERT IGNORE INTO app_settings (\`key\`, \`value\`, updated_by, updated_at)
     VALUES ('header_config', ?, ?, CURRENT_TIMESTAMP(3))`,
    [JSON.stringify(DEFAULT_HEADER_CONFIG), 'Sistem Administrator']
  );

  // 4. Seed 4 akun utama (Admin, Kasir, Pembeli, Kepsek) dengan hash scrypt konsisten
  const envAdminPass = (process.env.ADMIN_INITIAL_PASSWORD || '').trim();
  const defaultUsers = [
    {
      id: 'usr_admin_01',
      username: 'admin_kop46',
      fullName: 'M. Rizky Ramadhan, S.Kom.',
      email: 'admin@smkn46jkt.sch.id',
      role: 'ROLE_ADMIN',
      nisn: null,
      kelas: null,
      avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
      passwordHash: envAdminPass
        ? hashPassword(envAdminPass)
        : 'scrypt:b0a88fbe7aaeb2cec7578b296eacff27:3a892887816de2d2a5724365f5ab39874004297adc5ad12259574e8daaa9d98e1bbc2f5d35d96c08d77d55064c8c08750fb4866c5340b2243e35ceb4a07a006a',
      lastLoginIp: '192.168.46.1',
    },
    {
      id: 'usr_kasir_01',
      username: 'kasir_kop46',
      fullName: 'Siti Nurhaliza, S.E',
      email: 'siti.kasir@smkn46jkt.sch.id',
      role: 'ROLE_KASIR',
      nisn: null,
      kelas: null,
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
      passwordHash:
        'scrypt:12eb54304db4e2428343a419bf790d66:76f3543901c103298dfff58929a5d2f7e8c3e72049f4eab79b46dfc5ca0e3aac95d167c2d16714b9d8f735521386196df51ed7ca44006da701fe52ff58f39664',
      lastLoginIp: '192.168.46.15',
    },
    {
      id: 'usr_siswa_01',
      username: 'siswa_arya',
      fullName: 'Arya Pradana Putra',
      email: 'arya.pradana@siswa.smkn46jkt.sch.id',
      role: 'ROLE_PEMBELI',
      nisn: '20241001',
      kelas: 'XII RPL 1 (Rekayasa Perangkat Lunak)',
      avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
      passwordHash:
        'scrypt:8c670459f4027576f034337c0358fc96:373b9eab7cbad80c50a2504b882d77548be0b239735e950bc5f23d820449b82f028ab095c7f5aedd87202d414f5e8530d292617b87eed9b6e7fbfaf86d80a940',
      lastLoginIp: '172.16.2.88',
    },
    {
      id: 'usr_kepsek_01',
      username: 'kepsek_kop46',
      fullName: 'Drs. H. Bambang Subagyo, M.Pd.',
      email: 'bambang.kepsek@smkn46jkt.sch.id',
      role: 'ROLE_KEPSEK',
      nisn: null,
      kelas: null,
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      passwordHash:
        'scrypt:a2a730a470b9ce7e03af206def904208:7114c175d28fa69d9b1d832d20ce4051b7988f398b060359206f05e8c2c0563b1c0f1f56d3971fba699c26de5c9e4b75a8c44dd39cb78b4e432f3d4eadea69cb',
      lastLoginIp: '192.168.46.2',
    },
  ];

  for (const u of defaultUsers) {
    await conn.query(
      `INSERT IGNORE INTO users (
        id, username, full_name, email, role, nisn, kelas, avatar_url,
        spending_limit, transaction_pin, status, password_hash, last_login_ip, last_login_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 50000, '201208', 'ACTIVE', ?, ?, CURRENT_TIMESTAMP(3))`,
      [u.id, u.username, u.fullName, u.email, u.role, u.nisn, u.kelas, u.avatarUrl, u.passwordHash, u.lastLoginIp]
    );
  }

  // Upgrade legacy PENDING_SETUP admin row if present from previous setup
  await conn.query(
    `UPDATE users SET password_hash = ? WHERE username = 'admin_kop46' AND password_hash = 'PENDING_SETUP'`,
    [defaultUsers[0].passwordHash]
  );

  const todayStr = new Date().toISOString().split('T')[0];
  await conn.query(
    `INSERT IGNORE INTO wallets (id, user_id, balance, daily_spent, daily_limit, last_spent_date, updated_at)
     VALUES ('wal_01', 'usr_siswa_01', 150000, 0, 500000, ?, CURRENT_TIMESTAMP(3))`,
    [todayStr]
  );

  // 5. Seed initial support tickets if empty
  const [ticketCountRows] = await conn.query('SELECT COUNT(*) AS cnt FROM support_tickets');
  if (Number(ticketCountRows[0]?.cnt || 0) === 0) {
    const nowMs = Date.now();
    const seedTickets = [
      {
        id: 'tkt_seed_01',
        ticketCode: 'TKT-20261126-001',
        senderId: 'usr_siswa_01',
        senderUsername: 'siswa_arya',
        senderName: 'Arya Pradana Putra',
        senderRole: 'ROLE_PEMBELI',
        senderNisn: '20241001',
        senderClass: 'XII RPL 1 (Rekayasa Perangkat Lunak)',
        targetRole: 'ROLE_ADMIN',
        category: 'Pre-Order & QR Pass',
        subject: 'Konfirmasi stok Wearpack Praktik ukuran L',
        message:
          'Permisi Admin, saya ingin memastikan apakah Wearpack Praktik Kejuruan ukuran L masih tersedia di gudang untuk diambil besok saat jam istirahat?',
        status: 'WAITING',
        adminReply: null,
        repliedBy: null,
        repliedByRole: null,
        repliedAt: null,
        resolvedAt: null,
        createdAt: toMysqlDateTime(new Date(nowMs - 25 * 60 * 1000)),
      },
      {
        id: 'tkt_seed_02',
        ticketCode: 'TKT-20261126-002',
        senderId: 'usr_kasir_01',
        senderUsername: 'kasir_kop46',
        senderName: 'Siti Nurhaliza, S.E',
        senderRole: 'ROLE_KASIR',
        senderNisn: null,
        senderClass: null,
        targetRole: 'ROLE_ADMIN',
        category: 'Stok & Operasional Kasir',
        subject: 'Permintaan penyesuaian stok Kerudung Putih 46',
        message:
          'Admin, stok fisik Kerudung Berlogo SMKN 46 di etalase loket tinggal 6 pcs karena banyak siswa kelas X yang membeli pagi ini. Mohon restok dari gudang utama.',
        status: 'WAITING',
        adminReply: null,
        repliedBy: null,
        repliedByRole: null,
        repliedAt: null,
        resolvedAt: null,
        createdAt: toMysqlDateTime(new Date(nowMs - 2 * 60 * 60 * 1000)),
      },
      {
        id: 'tkt_seed_03',
        ticketCode: 'TKT-20261126-003',
        senderId: 'usr_kepsek_01',
        senderUsername: 'kepsek_kop46',
        senderName: 'Drs. H. Bambang Subagyo, M.Pd.',
        senderRole: 'ROLE_KEPSEK',
        senderNisn: null,
        senderClass: null,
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
        repliedAt: toMysqlDateTime(new Date(nowMs - 4 * 60 * 60 * 1000)),
        resolvedAt: toMysqlDateTime(new Date(nowMs - 4 * 60 * 60 * 1000)),
        createdAt: toMysqlDateTime(new Date(nowMs - 5 * 60 * 60 * 1000)),
      },
      {
        id: 'tkt_seed_04',
        ticketCode: 'TKT-20261126-004',
        senderId: 'usr_admin_01',
        senderUsername: 'admin_kop46',
        senderName: 'M. Rizky Ramadhan, S.Kom.',
        senderRole: 'ROLE_ADMIN',
        senderNisn: null,
        senderClass: null,
        targetRole: 'ROLE_KASIR',
        category: 'Stok & Operasional Kasir',
        subject: 'Cek ulang loket pengambilan pesanan seragam pagi',
        message:
          'Bu Siti, mohon bantu cek antrean pengambilan QR Pass pesanan seragam Batik & Wearpack sebelum jam istirahat pertama dimulai.',
        status: 'WAITING',
        adminReply: null,
        repliedBy: null,
        repliedByRole: null,
        repliedAt: null,
        resolvedAt: null,
        createdAt: toMysqlDateTime(new Date(nowMs - 45 * 60 * 1000)),
      },
    ];
    for (const t of seedTickets) {
      await conn.query(
        `INSERT IGNORE INTO support_tickets (
          id, ticket_code, sender_id, sender_username, sender_name, sender_role, sender_nisn, sender_class, target_role,
          category, subject, message, status, admin_reply, replied_by, replied_by_role, replied_at, resolved_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          t.id,
          t.ticketCode,
          t.senderId,
          t.senderUsername,
          t.senderName,
          t.senderRole,
          t.senderNisn,
          t.senderClass,
          t.targetRole,
          t.category,
          t.subject,
          t.message,
          t.status,
          t.adminReply,
          t.repliedBy,
          t.repliedByRole,
          t.repliedAt,
          t.resolvedAt,
          t.createdAt,
        ]
      );
    }
  }
}

async function ensureSupportTicketColumns(conn) {
  const [cols] = await conn.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'support_tickets'`
  );
  const colSet = new Set(cols.map((c) => String(c.COLUMN_NAME).toLowerCase()));
  if (!colSet.has('target_role')) {
    await conn.query(
      "ALTER TABLE support_tickets ADD COLUMN target_role VARCHAR(40) NOT NULL DEFAULT 'ROLE_ADMIN' AFTER sender_class"
    );
  }
  if (!colSet.has('replied_by_role')) {
    await conn.query(
      'ALTER TABLE support_tickets ADD COLUMN replied_by_role VARCHAR(40) NULL AFTER replied_by'
    );
  }
}

async function connectAndInitDb() {
  if (!pool) {
    dbReady = false;
    return false;
  }
  if (initInFlight) return initInFlight;

  initInFlight = (async () => {
    let conn;
    try {
      conn = await pool.getConnection();
      for (const stmt of SCHEMA_STATEMENTS) {
        await conn.query(stmt);
      }
      await ensureSupportTicketColumns(conn);
      await seedInitialData(conn);
      dbReady = true;
      console.log('[Kop46 MySQL] Terhubung, skema siap, dan data awal Kop46 terverifikasi.');
      return true;
    } catch (err) {
      dbReady = false;
      console.warn(`[Kop46 MySQL] Koneksi belum siap (${err.message}).`);
      scheduleReconnect();
      return false;
    } finally {
      if (conn) conn.release();
      initInFlight = null;
    }
  })();

  return initInFlight;
}

if (pool) {
  void connectAndInitDb();
} else {
  console.log('[Kop46 MySQL] Variabel koneksi MySQL belum diatur; mode fallback frontend aktif.');
}

// ============================================================================
// EXPRESS SERVER & MIDDLEWARE
// ============================================================================
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '15mb' }));

async function requireDb(_req, res, next) {
  if (!pool) {
    return res.status(503).json({
      success: false,
      message: 'Konfigurasi database MySQL belum diatur.',
    });
  }
  if (!dbReady) {
    const ok = await connectAndInitDb();
    if (!ok) {
      return res.status(503).json({
        success: false,
        message: 'Database MySQL sedang inisialisasi / menyambung ulang.',
      });
    }
  }
  return next();
}

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(401).json({ success: false, message: 'Sesi login tidak valid atau kedaluwarsa.' });
    }
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [decoded.sub]);
    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Akun pengguna tidak ditemukan.' });
    }
    const userRow = rows[0];
    if (userRow.status === 'FROZEN') {
      return res.status(403).json({ success: false, message: 'Akun ini sedang dibekukan.' });
    }
    req.user = userRow;
    return next();
  } catch (err) {
    console.error('[Auth Middleware]', err);
    return res.status(500).json({ success: false, message: 'Gagal memverifikasi otorisasi.' });
  }
}

function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    const role = req.user?.role;
    if (!role) {
      return res.status(401).json({ success: false, message: 'Otorisasi diperlukan.' });
    }
    const ok = allowedRoles.some(
      (r) =>
        r === role ||
        (r === 'ROLE_PEMBELI' && isPembeliRole(role)) ||
        (r === 'ROLE_KEPSEK' && isKepsekRole(role))
    );
    if (!ok) {
      return res.status(403).json({ success: false, message: 'Anda tidak memiliki hak akses untuk tindakan ini.' });
    }
    return next();
  };
}

// ============================================================================
// REST API ROUTES (/api/...)
// ============================================================================

app.get('/api/health', async (_req, res) => {
  if (pool && !dbReady) {
    await connectAndInitDb();
  }
  res.json({
    ok: true,
    dbReady,
    database: 'mysql',
    port: PORT,
    timestamp: new Date().toISOString(),
  });
});

// Public Header Config (used on Login Page before sign-in)
app.get('/api/header-config', requireDb, async (_req, res) => {
  try {
    const [rows] = await pool.query("SELECT `value` FROM app_settings WHERE `key` = 'header_config' LIMIT 1");
    const rawVal = parseJsonCol(rows[0]?.value, null);
    const cfg = rawVal ? { ...DEFAULT_HEADER_CONFIG, ...rawVal } : DEFAULT_HEADER_CONFIG;
    return res.json({ success: true, headerConfig: cfg });
  } catch (err) {
    console.error('[GET /api/header-config]', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat konfigurasi header.' });
  }
});

// Update Header Config (Admin / Kepsek)
app.put(
  '/api/header-config',
  requireDb,
  requireAuth,
  requireRoles('ROLE_ADMIN', 'ROLE_KEPSEK'),
  async (req, res) => {
    try {
      const [currentRows] = await pool.query("SELECT `value` FROM app_settings WHERE `key` = 'header_config' LIMIT 1");
      const currentCfg = parseJsonCol(currentRows[0]?.value, DEFAULT_HEADER_CONFIG) || DEFAULT_HEADER_CONFIG;
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const updated = {
        ...DEFAULT_HEADER_CONFIG,
        ...currentCfg,
        coopName: typeof body.coopName === 'string' && body.coopName.trim() ? body.coopName.trim() : currentCfg.coopName,
        slogan: typeof body.slogan === 'string' ? body.slogan : currentCfg.slogan,
        logoUrl: typeof body.logoUrl === 'string' ? body.logoUrl : currentCfg.logoUrl,
        announcementText: typeof body.announcementText === 'string' ? body.announcementText : currentCfg.announcementText,
        showAnnouncement: typeof body.showAnnouncement === 'boolean' ? body.showAnnouncement : Boolean(currentCfg.showAnnouncement),
        coopStatus: body.coopStatus === 'CLOSED' ? 'CLOSED' : 'OPEN',
        csWhatsapp: typeof body.csWhatsapp === 'string' ? body.csWhatsapp : currentCfg.csWhatsapp,
        lastUpdated: new Date().toISOString(),
        updatedBy: `${req.user.full_name} (${req.user.role.replace('ROLE_', '')})`,
      };

      await pool.query(
        `INSERT INTO app_settings (\`key\`, \`value\`, updated_by, updated_at)
         VALUES ('header_config', ?, ?, CURRENT_TIMESTAMP(3))
         ON DUPLICATE KEY UPDATE \`value\` = VALUES(\`value\`), updated_by = VALUES(updated_by), updated_at = CURRENT_TIMESTAMP(3)`,
        [JSON.stringify(updated), req.user.full_name]
      );

      const auditId = `adt_${Date.now()}_hdr`;
      const desc = `Pembaruan Header Dinamis: Nama="${updated.coopName}", Status="${updated.coopStatus}", Banner=${updated.showAnnouncement ? 'ON' : 'OFF'}`;
      await pool.query(
        `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description)
         VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'SYSTEM_SETTINGS_UPDATED', 'HDR-CONFIG', ?)`,
        [auditId, req.user.id, req.user.full_name, req.user.role, desc]
      );

      return res.json({ success: true, headerConfig: updated });
    } catch (err) {
      console.error('[PUT /api/header-config]', err);
      return res.status(500).json({ success: false, message: 'Gagal menyimpan konfigurasi header.' });
    }
  }
);

app.post(
  '/api/header-config/reset',
  requireDb,
  requireAuth,
  requireRoles('ROLE_ADMIN', 'ROLE_KEPSEK'),
  async (req, res) => {
    try {
      const resetValue = { ...DEFAULT_HEADER_CONFIG, lastUpdated: new Date().toISOString() };
      await pool.query(
        `INSERT INTO app_settings (\`key\`, \`value\`, updated_by, updated_at)
         VALUES ('header_config', ?, ?, CURRENT_TIMESTAMP(3))
         ON DUPLICATE KEY UPDATE \`value\` = VALUES(\`value\`), updated_by = VALUES(updated_by), updated_at = CURRENT_TIMESTAMP(3)`,
        [JSON.stringify(resetValue), req.user.full_name]
      );

      await pool.query(
        `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description)
         VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'SYSTEM_SETTINGS_UPDATED', 'HDR-RESET', 'Reset Pengaturan Header & Identitas Koperasi ke Konfigurasi Awal (Default Kop46)')`,
        [`adt_${Date.now()}_hdr_rst`, req.user.id, req.user.full_name, req.user.role]
      );

      return res.json({ success: true, headerConfig: resetValue });
    } catch (err) {
      console.error('[POST /api/header-config/reset]', err);
      return res.status(500).json({ success: false, message: 'Gagal mereset konfigurasi header.' });
    }
  }
);

// Authentication: Setup status check
app.get('/api/auth/setup-status', requireDb, async (_req, res) => {
  return res.json({ success: true, needsAdminSetup: false, adminUsername: 'admin_kop46' });
});

app.post('/api/auth/claim-admin', requireDb, async (req, res) => {
  const envAdminPass = (process.env.ADMIN_INITIAL_PASSWORD || '').trim();
  if (envAdminPass) {
    return res.status(403).json({
      success: false,
      message: 'Password admin utama sudah dikonfigurasi di server.',
    });
  }

  const newPass = String(req.body?.password || '').trim();
  if (newPass.length < 6) {
    return res.status(400).json({ success: false, message: 'Password admin minimal 6 karakter.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM users WHERE username = ? LIMIT 1 FOR UPDATE', ['admin_kop46']);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Akun admin_kop46 tidak ditemukan.' });
    }
    const adminRow = rows[0];
    if (adminRow.password_hash !== 'PENDING_SETUP') {
      await conn.rollback();
      return res.status(403).json({
        success: false,
        message: 'Akun admin_kop46 sudah diaktivasi sebelumnya. Silakan login dengan password Anda.',
      });
    }

    const clientIp = req.ip || '127.0.0.1';
    const nextHash = hashPassword(newPass);
    await conn.query(
      'UPDATE users SET password_hash = ?, last_login_at = CURRENT_TIMESTAMP(3), last_login_ip = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?',
      [nextHash, clientIp, adminRow.id]
    );
    await conn.commit();

    adminRow.password_hash = nextHash;
    adminRow.last_login_at = new Date().toISOString();
    adminRow.last_login_ip = clientIp;

    const token = signToken(adminRow);
    return res.json({
      success: true,
      token,
      user: mapUserRow(adminRow, true),
      message: 'Password Admin Kop46 berhasil diaktifkan!',
    });
  } catch (err) {
    await conn.rollback();
    console.error('[POST /api/auth/claim-admin]', err);
    return res.status(500).json({ success: false, message: 'Gagal mengaktivasi password admin.' });
  } finally {
    conn.release();
  }
});

// Authentication: Login
app.post('/api/auth/login', requireDb, async (req, res) => {
  try {
    const rawUser = String(req.body?.username || '').trim().replace(/^@/, '');
    const rawPass = String(req.body?.password || '').trim();

    if (!rawUser) {
      return res.status(400).json({ success: false, message: 'Username atau NISN wajib diisi.' });
    }
    if (!rawPass) {
      return res.status(400).json({ success: false, message: 'Password wajib diisi.' });
    }

    const cleanLower = rawUser.toLowerCase();
    const [rows] = await pool.query(
      `SELECT * FROM users WHERE LOWER(username) = ? OR LOWER(COALESCE(nisn, '')) = ? LIMIT 1`,
      [cleanLower, cleanLower]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Username atau NISN tidak terdaftar di Koperasi SMKN 46',
      });
    }

    const userRow = rows[0];
    if (userRow.status === 'FROZEN') {
      return res.status(403).json({
        success: false,
        message: 'Akses Ditolak: Akun ini DIBEKUKAN sementara oleh Administrator Koperasi. Hubungi pengurus.',
      });
    }

    const envAdminPass = (process.env.ADMIN_INITIAL_PASSWORD || '').trim();

    if (userRow.password_hash === 'PENDING_SETUP') {
      if (userRow.username === 'admin_kop46' && envAdminPass) {
        if (!safeCompareText(rawPass, envAdminPass)) {
          return res.status(401).json({
            success: false,
            message: 'Password yang Anda masukkan salah!',
          });
        }
        await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [
          hashPassword(envAdminPass),
          userRow.id,
        ]);
      } else {
        return res.status(403).json({
          success: false,
          needsAdminSetup: true,
          message: 'Akun Admin belum memiliki password. Silakan buat password admin terlebih dahulu.',
        });
      }
    } else if (
      userRow.username === 'admin_kop46' &&
      envAdminPass &&
      safeCompareText(rawPass, envAdminPass)
    ) {
      // Configured ADMIN_INITIAL_PASSWORD overrides fallback state cleanly
    } else if (!verifyPassword(rawPass, userRow.password_hash)) {
      return res.status(401).json({
        success: false,
        message: 'Password yang Anda masukkan salah!',
      });
    }

    const clientIp = req.ip || '192.168.46.10';
    await pool.query(
      'UPDATE users SET last_login_at = CURRENT_TIMESTAMP(3), last_login_ip = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?',
      [clientIp, userRow.id]
    );
    userRow.last_login_at = new Date().toISOString();
    userRow.last_login_ip = clientIp;

    const token = signToken(userRow);
    return res.json({
      success: true,
      token,
      user: mapUserRow(userRow, true),
    });
  } catch (err) {
    console.error('[POST /api/auth/login]', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server saat login.' });
  }
});

// Full Bootstrap State (Role-scoped cleanly)
app.get('/api/bootstrap', requireDb, requireAuth, async (req, res) => {
  try {
    const me = req.user;
    const isStaff = isAdminRole(me.role) || isKasirRole(me.role) || isKepsekRole(me.role);

    const [[catRows], [prodRows], [hdrRows]] = await Promise.all([
      pool.query('SELECT * FROM categories ORDER BY created_at ASC'),
      pool.query('SELECT * FROM products ORDER BY id ASC'),
      pool.query("SELECT `value` FROM app_settings WHERE `key` = 'header_config' LIMIT 1"),
    ]);

    const categories = catRows.map(mapCategoryRow);
    const products = prodRows.map(mapProductRow);
    const rawHdr = parseJsonCol(hdrRows[0]?.value, null);
    const headerConfig = rawHdr ? { ...DEFAULT_HEADER_CONFIG, ...rawHdr } : DEFAULT_HEADER_CONFIG;

    let users = [];
    let wallets = {};
    let orders = [];
    let transactions = [];
    let balanceLogs = [];
    let auditLogs = [];

    if (isStaff) {
      const [[uRows], [wRows], [oRows], [tRows], [bRows], [aRows]] = await Promise.all([
        pool.query('SELECT * FROM users ORDER BY created_at DESC'),
        pool.query('SELECT * FROM wallets'),
        pool.query('SELECT * FROM orders ORDER BY created_at DESC'),
        pool.query('SELECT * FROM transactions ORDER BY created_at DESC'),
        pool.query('SELECT * FROM balance_logs ORDER BY timestamp DESC'),
        pool.query('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 500'),
      ]);
      users = uRows.map((r) => mapUserRow(r, r.id === me.id));
      for (const w of wRows) {
        wallets[w.user_id] = mapWalletRow(w);
      }
      orders = oRows.map(mapOrderRow);
      transactions = tRows.map(mapTransactionRow);
      balanceLogs = bRows.map(mapBalanceLogRow);
      auditLogs = aRows.map(mapAuditLogRow);
    } else {
      const [[wRows], [oRows], [tRows], [bRows], [aRows]] = await Promise.all([
        pool.query('SELECT * FROM wallets WHERE user_id = ?', [me.id]),
        pool.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [me.id]),
        pool.query('SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC', [me.id]),
        pool.query('SELECT * FROM balance_logs WHERE user_id = ? ORDER BY timestamp DESC', [me.id]),
        pool.query('SELECT * FROM audit_logs WHERE actor_id = ? ORDER BY timestamp DESC LIMIT 100', [me.id]),
      ]);
      users = [mapUserRow(me, true)];
      for (const w of wRows) {
        wallets[w.user_id] = mapWalletRow(w);
      }
      orders = oRows.map(mapOrderRow);
      transactions = tRows.map(mapTransactionRow);
      balanceLogs = bRows.map(mapBalanceLogRow);
      auditLogs = aRows.map(mapAuditLogRow);
    }

    const myRole = normalizeTicketRole(me.role) || 'ROLE_PEMBELI';
    const roleVariants = getTicketRoleVariants(myRole);
    const placeholders = roleVariants.map(() => '?').join(', ');
    const [tktRows] = await pool.query(
      `SELECT * FROM support_tickets WHERE sender_id = ? OR target_role IN (${placeholders}) ORDER BY created_at DESC`,
      [me.id, ...roleVariants]
    );
    const supportTickets = tktRows.map(mapSupportTicketRow);

    return res.json({
      success: true,
      users,
      categories,
      products,
      wallets,
      orders,
      transactions,
      balanceLogs,
      auditLogs,
      supportTickets,
      headerConfig,
    });
  } catch (err) {
    console.error('[GET /api/bootstrap]', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat data koperasi dari MySQL.' });
  }
});

// ============================================================================
// CATEGORY ROUTES
// ============================================================================
app.post('/api/categories', requireDb, requireAuth, requireRoles('ROLE_ADMIN', 'ROLE_KASIR', 'ROLE_KEPSEK'), async (req, res) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    if (!name) return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi.' });
    const id = body.id || `cat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const icon = String(body.icon || '📦');
    const color = String(body.color || 'blue');
    const description = String(body.description || '');
    await pool.query(
      `INSERT INTO categories (id, name, icon, color, description, created_at)
       VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [id, name, icon, color, description]
    );
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ? LIMIT 1', [id]);
    return res.json({ success: true, category: mapCategoryRow(rows[0]) });
  } catch (err) {
    console.error('[POST /api/categories]', err);
    return res.status(500).json({ success: false, message: 'Gagal menambah kategori.' });
  }
});

app.put('/api/categories/:id', requireDb, requireAuth, requireRoles('ROLE_ADMIN', 'ROLE_KASIR', 'ROLE_KEPSEK'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [existingRows] = await conn.query('SELECT * FROM categories WHERE id = ? FOR UPDATE', [req.params.id]);
    if (existingRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan.' });
    }
    const existing = existingRows[0];
    const body = req.body || {};
    const newName = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name;
    const icon = typeof body.icon === 'string' ? body.icon : existing.icon;
    const color = typeof body.color === 'string' ? body.color : existing.color;
    const description = typeof body.description === 'string' ? body.description : existing.description;

    await conn.query(
      `UPDATE categories SET name = ?, icon = ?, color = ?, description = ? WHERE id = ?`,
      [newName, icon, color, description, req.params.id]
    );
    if (newName !== existing.name) {
      await conn.query('UPDATE products SET category = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE category = ?', [
        newName,
        existing.name,
      ]);
    }
    const [updatedRows] = await conn.query('SELECT * FROM categories WHERE id = ? LIMIT 1', [req.params.id]);
    await conn.commit();
    return res.json({ success: true, category: mapCategoryRow(updatedRows[0]) });
  } catch (err) {
    await conn.rollback();
    console.error('[PUT /api/categories/:id]', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui kategori.' });
  } finally {
    conn.release();
  }
});

app.delete('/api/categories/:id', requireDb, requireAuth, requireRoles('ROLE_ADMIN', 'ROLE_KASIR', 'ROLE_KEPSEK'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [existingRows] = await conn.query('SELECT * FROM categories WHERE id = ? FOR UPDATE', [req.params.id]);
    if (existingRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan.' });
    }
    const target = existingRows[0];
    const reassign = req.body?.reassignToCategoryName ? String(req.body.reassignToCategoryName).trim() : '';
    const [attached] = await conn.query('SELECT COUNT(*) AS cnt FROM products WHERE category = ?', [target.name]);
    const attachedCount = Number(attached[0]?.cnt || 0);
    if (attachedCount > 0 && !reassign) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Kategori "${target.name}" masih memiliki ${attachedCount} produk terikat.`,
      });
    }
    if (attachedCount > 0 && reassign) {
      await conn.query('UPDATE products SET category = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE category = ?', [
        reassign,
        target.name,
      ]);
    }
    await conn.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    await conn.commit();
    return res.json({ success: true, message: 'Kategori berhasil dihapus' });
  } catch (err) {
    await conn.rollback();
    console.error('[DELETE /api/categories/:id]', err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus kategori.' });
  } finally {
    conn.release();
  }
});

// ============================================================================
// PRODUCT & INVENTORY ROUTES
// ============================================================================
app.post('/api/products', requireDb, requireAuth, requireRoles('ROLE_ADMIN', 'ROLE_KASIR', 'ROLE_KEPSEK'), async (req, res) => {
  try {
    const p = req.body || {};
    const id = p.id || `prod_${Date.now()}`;
    const sku = String(p.sku || `SKU-${Date.now()}`).trim();
    const name = String(p.name || 'Produk Koperasi').trim();
    const category = String(p.category || 'Alat Tulis Kantor (ATK)').trim();
    const buyPrice = safeNum(p.buyPrice, 0);
    const sellPrice = safeNum(p.sellPrice, 0);
    const stock = safeNum(p.stock, 0);
    const minStock = safeNum(p.minStock, 5);
    const imageUrl = String(p.imageUrl || '');
    const description = String(p.description || '');
    const barcode = p.barcode ? String(p.barcode) : null;
    const isPopular = p.isPopular ? 1 : 0;
    const unit = p.unit ? String(p.unit) : null;

    await pool.query(
      `INSERT INTO products (id, sku, name, category, buy_price, sell_price, stock, min_stock, image_url, description, barcode, is_popular, unit)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, sku, name, category, buyPrice, sellPrice, stock, minStock, imageUrl, description, barcode, isPopular, unit]
    );

    const [rows] = await pool.query('SELECT * FROM products WHERE id = ? LIMIT 1', [id]);

    await pool.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'PRODUCT_CREATED', ?, ?)`,
      [`adt_${Date.now()}`, req.user.id, req.user.full_name, req.user.role, sku, `Tambah item produk baru: ${name} (${sku})`]
    );

    return res.json({ success: true, product: mapProductRow(rows[0]) });
  } catch (err) {
    console.error('[POST /api/products]', err);
    return res.status(500).json({ success: false, message: 'Gagal menambah produk ke MySQL.' });
  }
});

app.put('/api/products/:id', requireDb, requireAuth, requireRoles('ROLE_ADMIN', 'ROLE_KASIR', 'ROLE_KEPSEK'), async (req, res) => {
  try {
    const [existingRows] = await pool.query('SELECT * FROM products WHERE id = ? LIMIT 1', [req.params.id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    }
    const ex = existingRows[0];
    const p = req.body || {};
    await pool.query(
      `UPDATE products SET
        sku = ?, name = ?, category = ?, buy_price = ?, sell_price = ?,
        stock = ?, min_stock = ?, image_url = ?, description = ?,
        barcode = ?, is_popular = ?, unit = ?, updated_at = CURRENT_TIMESTAMP(3)
       WHERE id = ?`,
      [
        p.sku !== undefined ? String(p.sku) : ex.sku,
        p.name !== undefined ? String(p.name) : ex.name,
        p.category !== undefined ? String(p.category) : ex.category,
        p.buyPrice !== undefined ? safeNum(p.buyPrice, ex.buy_price) : ex.buy_price,
        p.sellPrice !== undefined ? safeNum(p.sellPrice, ex.sell_price) : ex.sell_price,
        p.stock !== undefined ? safeNum(p.stock, ex.stock) : ex.stock,
        p.minStock !== undefined ? safeNum(p.minStock, ex.min_stock) : ex.min_stock,
        p.imageUrl !== undefined ? String(p.imageUrl) : ex.image_url,
        p.description !== undefined ? String(p.description) : ex.description,
        p.barcode !== undefined ? (p.barcode ? String(p.barcode) : null) : ex.barcode,
        p.isPopular !== undefined ? (p.isPopular ? 1 : 0) : ex.is_popular,
        p.unit !== undefined ? (p.unit ? String(p.unit) : null) : ex.unit,
        req.params.id,
      ]
    );

    const [updatedRows] = await pool.query('SELECT * FROM products WHERE id = ? LIMIT 1', [req.params.id]);

    await pool.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'PRODUCT_UPDATED', ?, ?)`,
      [`adt_${Date.now()}`, req.user.id, req.user.full_name, req.user.role, req.params.id, `Update data produk ID ${req.params.id}`]
    );

    return res.json({ success: true, product: mapProductRow(updatedRows[0]) });
  } catch (err) {
    console.error('[PUT /api/products/:id]', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui produk.' });
  }
});

app.patch('/api/products/:id/stock', requireDb, requireAuth, requireRoles('ROLE_ADMIN', 'ROLE_KASIR', 'ROLE_KEPSEK'), async (req, res) => {
  try {
    const delta = safeSignedNum(req.body?.amount, 0) ?? 0;
    const reason = String(req.body?.reason || 'Penyesuaian stok manual').trim();
    const [updRes] = await pool.query(
      `UPDATE products SET stock = GREATEST(0, CAST(stock AS SIGNED) + ?), updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
      [delta, req.params.id]
    );
    if (updRes.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    }
    const [prodRows] = await pool.query('SELECT * FROM products WHERE id = ? LIMIT 1', [req.params.id]);
    const prod = mapProductRow(prodRows[0]);
    await pool.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description, delta_stock)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'STOCK_ADJUSTMENT', ?, ?, ?)`,
      [
        `adt_${Date.now()}`,
        req.user.id,
        req.user.full_name,
        req.user.role,
        prod.sku || prod.id,
        `Penyesuaian stok (${delta >= 0 ? '+' : ''}${delta} pcs): ${reason}`,
        delta,
      ]
    );
    return res.json({ success: true, product: prod });
  } catch (err) {
    console.error('[PATCH /api/products/:id/stock]', err);
    return res.status(500).json({ success: false, message: 'Gagal menyesuaikan stok produk.' });
  }
});

app.delete('/api/products/:id', requireDb, requireAuth, requireRoles('ROLE_ADMIN', 'ROLE_KASIR', 'ROLE_KEPSEK'), async (req, res) => {
  try {
    const [existingRows] = await pool.query('SELECT * FROM products WHERE id = ? LIMIT 1', [req.params.id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    }
    const target = existingRows[0];
    await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    await pool.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'PRODUCT_DELETED', ?, ?)`,
      [
        `adt_${Date.now()}`,
        req.user.id,
        req.user.full_name,
        req.user.role,
        target.sku || target.id,
        `Hapus item produk dari inventaris: ${target.name} (${target.sku})`,
      ]
    );
    return res.json({ success: true });
  } catch (err) {
    console.error('[DELETE /api/products/:id]', err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus produk.' });
  }
});

app.post('/api/products/delete-batch', requireDb, requireAuth, requireRoles('ROLE_ADMIN', 'ROLE_KASIR', 'ROLE_KEPSEK'), async (req, res) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String).filter(Boolean) : [];
    if (ids.length === 0) return res.json({ success: true, count: 0 });
    const placeholders = ids.map(() => '?').join(', ');
    await pool.query(`DELETE FROM products WHERE id IN (${placeholders})`, ids);
    await pool.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'PRODUCT_DELETED', ?, ?)`,
      [
        `adt_${Date.now()}`,
        req.user.id,
        req.user.full_name,
        req.user.role,
        `BATCH-${ids.length}`,
        `Hapus massal (multi-delete) ${ids.length} item produk dari katalog inventaris.`,
      ]
    );
    return res.json({ success: true, count: ids.length });
  } catch (err) {
    console.error('[POST /api/products/delete-batch]', err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus produk terpilih.' });
  }
});

app.post('/api/products/restore', requireDb, requireAuth, requireRoles('ROLE_ADMIN', 'ROLE_KASIR', 'ROLE_KEPSEK'), async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    for (const p of items) {
      await pool.query(
        `INSERT IGNORE INTO products (id, sku, name, category, buy_price, sell_price, stock, min_stock, image_url, description, barcode, is_popular, unit)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id,
          p.sku,
          p.name,
          p.category,
          safeNum(p.buyPrice, 0),
          safeNum(p.sellPrice, 0),
          safeNum(p.stock, 0),
          safeNum(p.minStock, 5),
          p.imageUrl || '',
          p.description || '',
          p.barcode || null,
          p.isPopular ? 1 : 0,
          p.unit || null,
        ]
      );
    }
    return res.json({ success: true });
  } catch (err) {
    console.error('[POST /api/products/restore]', err);
    return res.status(500).json({ success: false, message: 'Gagal memulihkan produk.' });
  }
});

app.post('/api/products/bulk-import', requireDb, requireAuth, requireRoles('ROLE_ADMIN', 'ROLE_KASIR', 'ROLE_KEPSEK'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const incoming = Array.isArray(req.body?.products) ? req.body.products : [];
    await conn.beginTransaction();
    let addedCount = 0;
    let updatedCount = 0;
    const processed = [];

    const [existingCatRows] = await conn.query('SELECT name FROM categories');
    const knownCatNames = new Set(
      (existingCatRows || []).map((c) => String(c.name || '').trim().toLowerCase()).filter(Boolean)
    );

    for (const item of incoming) {
      const cleanSku = String(item?.sku || '').trim();
      const cleanName = String(item?.name || '').trim();
      if (!cleanName) continue;

      const cleanCat = String(item?.category || 'Alat Tulis Kantor (ATK)').trim() || 'Alat Tulis Kantor (ATK)';
      if (!knownCatNames.has(cleanCat.toLowerCase())) {
        knownCatNames.add(cleanCat.toLowerCase());
        const catId = `cat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        await conn.query(
          `INSERT IGNORE INTO categories (id, name, icon, color, description, created_at)
           VALUES (?, ?, '📦', 'bg-indigo-100 text-indigo-700', ?, CURRENT_TIMESTAMP(3))`,
          [catId, cleanCat, `Kategori ${cleanCat} dibuat otomatis saat impor katalog`]
        );
      }

      const [existing] = await conn.query(
        `SELECT * FROM products WHERE (LOWER(sku) = LOWER(?) AND ? <> '') OR LOWER(name) = LOWER(?) LIMIT 1`,
        [cleanSku, cleanSku, cleanName]
      );

      if (existing.length > 0) {
        const ex = existing[0];
        await conn.query(
          `UPDATE products SET name = ?, category = ?, buy_price = ?, sell_price = ?, stock = ?, min_stock = ?, image_url = ?, description = ?, barcode = ?, updated_at = CURRENT_TIMESTAMP(3)
           WHERE id = ?`,
          [
            cleanName || ex.name,
            cleanCat || ex.category,
            safeNum(item.buyPrice, ex.buy_price),
            safeNum(item.sellPrice, ex.sell_price),
            item.stock !== undefined ? safeNum(item.stock, ex.stock) : ex.stock,
            item.minStock !== undefined ? safeNum(item.minStock, ex.min_stock) : ex.min_stock,
            item.imageUrl || ex.image_url,
            item.description || ex.description,
            item.barcode || ex.barcode,
            ex.id,
          ]
        );
        const [updRows] = await conn.query('SELECT * FROM products WHERE id = ? LIMIT 1', [ex.id]);
        processed.push(mapProductRow(updRows[0]));
        updatedCount++;
      } else {
        const newId = item.id || `prod_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        await conn.query(
          `INSERT INTO products (id, sku, name, category, buy_price, sell_price, stock, min_stock, image_url, description, barcode)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            newId,
            cleanSku || `KOP-${Math.floor(1000 + Math.random() * 9000)}`,
            cleanName,
            cleanCat,
            safeNum(item.buyPrice, 0),
            safeNum(item.sellPrice, 0),
            safeNum(item.stock, 0),
            safeNum(item.minStock, 5) || 5,
            item.imageUrl || '',
            item.description || '',
            item.barcode || null,
          ]
        );
        const [insRows] = await conn.query('SELECT * FROM products WHERE id = ? LIMIT 1', [newId]);
        processed.push(mapProductRow(insRows[0]));
        addedCount++;
      }
    }

    await conn.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'STOCK_ADJUSTMENT', ?, ?)`,
      [
        `adt_${Date.now()}`,
        req.user.id,
        req.user.full_name,
        req.user.role,
        `IMPORT-${Date.now()}`,
        `Bulk Import Produk: ${addedCount} produk baru, ${updatedCount} produk diperbarui`,
      ]
    );

    await conn.commit();
    return res.json({
      success: true,
      addedCount,
      updatedCount,
      importedProducts: processed,
      message: `Impor produk berhasil: ${addedCount} produk baru ditambahkan, ${updatedCount} diperbarui.`,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[POST /api/products/bulk-import]', err);
    return res.status(500).json({ success: false, message: 'Gagal melakukan bulk import produk.' });
  } finally {
    conn.release();
  }
});

app.post('/api/products/recover-defaults', requireDb, requireAuth, requireRoles('ROLE_ADMIN', 'ROLE_KASIR', 'ROLE_KEPSEK'), async (_req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const p of SEED_PRODUCTS) {
      await conn.query(
        `INSERT INTO products (id, sku, name, category, buy_price, sell_price, stock, min_stock, image_url, description, barcode, is_popular)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           sku = VALUES(sku), name = VALUES(name), category = VALUES(category),
           buy_price = VALUES(buy_price), sell_price = VALUES(sell_price),
           stock = VALUES(stock), min_stock = VALUES(min_stock),
           image_url = VALUES(image_url), description = VALUES(description),
           barcode = VALUES(barcode), is_popular = VALUES(is_popular), updated_at = CURRENT_TIMESTAMP(3)`,
        [
          p.id,
          p.sku,
          p.name,
          p.category,
          p.buyPrice,
          p.sellPrice,
          p.stock,
          p.minStock,
          p.imageUrl,
          p.description,
          p.barcode || null,
          p.isPopular ? 1 : 0,
        ]
      );
    }
    const [allProds] = await conn.query('SELECT * FROM products ORDER BY id ASC');
    await conn.commit();
    return res.json({ success: true, products: allProds.map(mapProductRow) });
  } catch (err) {
    await conn.rollback();
    console.error('[POST /api/products/recover-defaults]', err);
    return res.status(500).json({ success: false, message: 'Gagal memulihkan katalog default.' });
  } finally {
    conn.release();
  }
});

// ============================================================================
// USER MANAGEMENT ROUTES
// ============================================================================
app.post('/api/users', requireDb, requireAuth, requireRoles('ROLE_ADMIN'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const body = req.body || {};
    const username = String(body.username || '').trim();
    const fullName = String(body.fullName || '').trim();
    const pass = String(body.password || '').trim();
    if (!username || !fullName) {
      return res.status(400).json({ success: false, message: 'Username dan nama lengkap wajib diisi.' });
    }
    if (pass.length < 4) {
      return res.status(400).json({ success: false, message: 'Password akun baru minimal 4 karakter.' });
    }

    await conn.beginTransaction();
    const [dupUser] = await conn.query('SELECT id FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1', [username]);
    if (dupUser.length > 0) {
      await conn.rollback();
      return res.status(409).json({ success: false, message: `Username / NISN @${username} sudah terdaftar di sistem!` });
    }

    if (body.nisn && String(body.nisn).trim()) {
      const [dupNisn] = await conn.query('SELECT id FROM users WHERE nisn = ? LIMIT 1', [String(body.nisn).trim()]);
      if (dupNisn.length > 0) {
        await conn.rollback();
        return res.status(409).json({ success: false, message: `NISN ${body.nisn} sudah terdaftar pada akun lain!` });
      }
    }

    const email = String(body.email || '').trim() || `${username.toLowerCase()}@siswa.smkn46jkt.sch.id`;
    const newId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const pin = typeof body.transactionPin === 'string' && /^\d{6}$/.test(body.transactionPin) ? body.transactionPin : '201208';
    const spendingLimit = safeNum(body.spendingLimit, 50000);
    const initialBalance = safeNum(body.initialBalance, 0);

    await conn.query(
      `INSERT INTO users (id, username, full_name, email, role, nisn, kelas, avatar_url, spending_limit, transaction_pin, status, password_hash, last_login_ip)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId,
        username,
        fullName,
        email,
        body.role || 'ROLE_PEMBELI',
        body.nisn ? String(body.nisn).trim() : null,
        body.kelas || null,
        body.avatarUrl || null,
        spendingLimit,
        pin,
        body.status === 'FROZEN' ? 'FROZEN' : 'ACTIVE',
        hashPassword(pass),
        `192.168.46.${Math.floor(10 + Math.random() * 80)}`,
      ]
    );

    const todayStr = new Date().toISOString().split('T')[0];
    const walletId = `wal_${newId}`;
    await conn.query(
      `INSERT INTO wallets (id, user_id, balance, daily_spent, daily_limit, last_spent_date, updated_at)
       VALUES (?, ?, ?, 0, ?, ?, CURRENT_TIMESTAMP(3))`,
      [walletId, newId, initialBalance, spendingLimit || 50000, todayStr]
    );

    const [[userRows], [walRows]] = await Promise.all([
      conn.query('SELECT * FROM users WHERE id = ? LIMIT 1', [newId]),
      conn.query('SELECT * FROM wallets WHERE id = ? LIMIT 1', [walletId]),
    ]);

    await conn.commit();
    return res.json({
      success: true,
      user: mapUserRow(userRows[0], false),
      wallet: mapWalletRow(walRows[0]),
      message: `Akun ${fullName} (@${username}) berhasil ditambahkan dan siap digunakan!`,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[POST /api/users]', err);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan pengguna ke MySQL.' });
  } finally {
    conn.release();
  }
});

app.put('/api/users/:id', requireDb, requireAuth, async (req, res) => {
  try {
    const targetId = req.params.id;
    const isAdmin = isAdminRole(req.user.role);
    const isSelf = req.user.id === targetId;

    if (!isAdmin && !isSelf) {
      return res.status(403).json({ success: false, message: 'Akses ditolak untuk mengubah akun lain.' });
    }

    const [existingRows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [targetId]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }
    const ex = existingRows[0];
    const body = req.body || {};

    const nextPin =
      typeof body.transactionPin === 'string' && /^\d{6}$/.test(body.transactionPin)
        ? body.transactionPin
        : ex.transaction_pin;

    await pool.query(
      `UPDATE users SET
        full_name = ?,
        email = ?,
        role = ?,
        nisn = ?,
        kelas = ?,
        avatar_url = ?,
        spending_limit = ?,
        transaction_pin = ?,
        status = ?,
        updated_at = CURRENT_TIMESTAMP(3)
       WHERE id = ?`,
      [
        isAdmin && body.fullName !== undefined ? String(body.fullName) : ex.full_name,
        isAdmin && body.email !== undefined ? String(body.email) : ex.email,
        isAdmin && body.role !== undefined ? String(body.role) : ex.role,
        isAdmin && body.nisn !== undefined ? (body.nisn ? String(body.nisn) : null) : ex.nisn,
        isAdmin && body.kelas !== undefined ? (body.kelas ? String(body.kelas) : null) : ex.kelas,
        body.avatarUrl !== undefined ? body.avatarUrl : ex.avatar_url,
        body.spendingLimit !== undefined ? safeNum(body.spendingLimit, ex.spending_limit) : ex.spending_limit,
        nextPin,
        isAdmin && body.status !== undefined ? (body.status === 'FROZEN' ? 'FROZEN' : 'ACTIVE') : ex.status,
        targetId,
      ]
    );

    const [updatedRows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [targetId]);
    const mapped = mapUserRow(updatedRows[0], isSelf);
    return res.json({
      success: true,
      user: mapped,
      message: `Data akun ${mapped.fullName} berhasil diperbarui!`,
    });
  } catch (err) {
    console.error('[PUT /api/users/:id]', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui akun pengguna.' });
  }
});

app.put('/api/users/:id/reset-password', requireDb, requireAuth, requireRoles('ROLE_ADMIN'), async (req, res) => {
  try {
    const newPass = String(req.body?.newPass || '').trim();
    if (newPass.length < 4) {
      return res.status(400).json({ success: false, message: 'Password baru minimal 4 karakter.' });
    }
    const [existing] = await pool.query('SELECT username FROM users WHERE id = ? LIMIT 1', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }
    await pool.query('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [
      hashPassword(newPass),
      req.params.id,
    ]);
    return res.json({
      success: true,
      message: `Password untuk akun @${existing[0].username} berhasil diperbarui!`,
    });
  } catch (err) {
    console.error('[PUT /api/users/:id/reset-password]', err);
    return res.status(500).json({ success: false, message: 'Gagal mereset password.' });
  }
});

app.put('/api/users/:id/toggle-freeze', requireDb, requireAuth, requireRoles('ROLE_ADMIN'), async (req, res) => {
  try {
    const [existing] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    if (existing[0].username === 'admin_kop46') {
      return res.status(400).json({ success: false, message: 'Super Admin utama tidak dapat dibekukan.' });
    }
    const nextStatus = existing[0].status === 'FROZEN' ? 'ACTIVE' : 'FROZEN';
    await pool.query('UPDATE users SET status = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [
      nextStatus,
      req.params.id,
    ]);
    const [updatedRows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [req.params.id]);
    return res.json({ success: true, user: mapUserRow(updatedRows[0], false) });
  } catch (err) {
    console.error('[PUT /api/users/:id/toggle-freeze]', err);
    return res.status(500).json({ success: false, message: 'Gagal mengubah status akun.' });
  }
});

app.put('/api/users/:id/role', requireDb, requireAuth, requireRoles('ROLE_ADMIN'), async (req, res) => {
  try {
    const newRole = String(req.body?.role || '').trim();
    if (!newRole) return res.status(400).json({ success: false, message: 'Role wajib diisi.' });
    const [upd] = await pool.query('UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [
      newRole,
      req.params.id,
    ]);
    if (upd.affectedRows === 0) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    const [updatedRows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [req.params.id]);
    return res.json({ success: true, user: mapUserRow(updatedRows[0], false) });
  } catch (err) {
    console.error('[PUT /api/users/:id/role]', err);
    return res.status(500).json({ success: false, message: 'Gagal mengubah role pengguna.' });
  }
});

app.delete('/api/users/:id', requireDb, requireAuth, requireRoles('ROLE_ADMIN'), async (req, res) => {
  try {
    const [targetRows] = await pool.query('SELECT id, username, full_name FROM users WHERE id = ? LIMIT 1', [req.params.id]);
    if (targetRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }
    const target = targetRows[0];
    if (target.username === 'admin_kop46') {
      return res.status(400).json({ success: false, message: 'Super Admin utama tidak dapat dihapus demi integritas sistem.' });
    }
    if (req.user.id === target.id) {
      return res.status(400).json({ success: false, message: 'Tidak dapat menghapus akun yang sedang aktif digunakan login.' });
    }
    await pool.query('DELETE FROM users WHERE id = ?', [target.id]);
    return res.json({
      success: true,
      message: `Akun ${target.full_name} (@${target.username}) berhasil dihapus!`,
    });
  } catch (err) {
    console.error('[DELETE /api/users/:id]', err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus pengguna.' });
  }
});

app.post('/api/users/delete-batch', requireDb, requireAuth, requireRoles('ROLE_ADMIN'), async (req, res) => {
  try {
    const ids = Array.isArray(req.body?.userIds) ? req.body.userIds.map(String).filter(Boolean) : [];
    if (ids.length === 0) {
      return res.json({
        success: false,
        count: 0,
        message: 'Tidak ada akun yang dipilih.',
      });
    }
    const placeholders = ids.map(() => '?').join(', ');
    const [delRes] = await pool.query(
      `DELETE FROM users WHERE id IN (${placeholders}) AND username <> 'admin_kop46' AND id <> ?`,
      [...ids, req.user.id]
    );
    const deletedCount = Number(delRes.affectedRows || 0);
    return res.json({
      success: deletedCount > 0,
      count: deletedCount,
      message:
        deletedCount > 0
          ? `${deletedCount} akun pengguna berhasil dihapus secara permanen!`
          : 'Tidak ada akun yang dapat dihapus (Super Admin & akun login saat ini dilindungi).',
    });
  } catch (err) {
    console.error('[POST /api/users/delete-batch]', err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus akun massal.' });
  }
});

app.post('/api/users/bulk-import', requireDb, requireAuth, requireRoles('ROLE_ADMIN'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const incoming = Array.isArray(req.body?.users) ? req.body.users : [];
    await conn.beginTransaction();
    let addedCount = 0;
    let updatedCount = 0;
    const processedUsers = [];
    const todayStr = new Date().toISOString().split('T')[0];

    for (const item of incoming) {
      const cleanUser = String(item?.username || '').trim();
      if (!cleanUser) continue;

      const nisnVal = item.nisn ? String(item.nisn).trim() : '';
      const [existing] = await conn.query(
        `SELECT * FROM users WHERE LOWER(username) = LOWER(?) OR (? <> '' AND nisn = ?) LIMIT 1`,
        [cleanUser, nisnVal, nisnVal]
      );

      if (existing.length > 0) {
        const ex = existing[0];
        await conn.query(
          `UPDATE users SET full_name = ?, email = ?, role = ?, nisn = ?, kelas = ?, avatar_url = ?, transaction_pin = ?, status = 'ACTIVE', updated_at = CURRENT_TIMESTAMP(3)
           WHERE id = ?`,
          [
            item.fullName || ex.full_name,
            item.email || ex.email,
            item.role || ex.role,
            item.nisn || ex.nisn,
            item.kelas || ex.kelas,
            item.avatarUrl || ex.avatar_url || null,
            ex.transaction_pin || item.transactionPin || '201208',
            ex.id,
          ]
        );
        const [updRows] = await conn.query('SELECT * FROM users WHERE id = ? LIMIT 1', [ex.id]);
        processedUsers.push(mapUserRow(updRows[0], false));
        updatedCount++;
      } else {
        const pass = String(item.password || '').trim() || crypto.randomBytes(8).toString('base64url');
        const newId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        await conn.query(
          `INSERT INTO users (id, username, full_name, email, role, nisn, kelas, avatar_url, spending_limit, transaction_pin, status, password_hash, last_login_ip)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`,
          [
            newId,
            cleanUser,
            item.fullName || cleanUser,
            item.email || `${cleanUser}@siswa.smkn46jkt.sch.id`,
            item.role || 'ROLE_PEMBELI',
            item.nisn || null,
            item.kelas || null,
            item.avatarUrl || null,
            safeNum(item.spendingLimit, 50000),
            item.transactionPin || '201208',
            hashPassword(pass),
            `192.168.46.${Math.floor(10 + Math.random() * 80)}`,
          ]
        );
        await conn.query(
          `INSERT IGNORE INTO wallets (id, user_id, balance, daily_spent, daily_limit, last_spent_date, updated_at)
           VALUES (?, ?, ?, 0, ?, ?, CURRENT_TIMESTAMP(3))`,
          [`wal_${newId}`, newId, safeNum(item.initialBalance, 0), safeNum(item.spendingLimit, 50000) || 50000, todayStr]
        );
        const [insRows] = await conn.query('SELECT * FROM users WHERE id = ? LIMIT 1', [newId]);
        processedUsers.push(mapUserRow(insRows[0], false));
        addedCount++;
      }
    }

    await conn.commit();
    return res.json({
      success: true,
      addedCount,
      updatedCount,
      importedUsers: processedUsers,
      message: `Impor data berhasil: ${addedCount} akun baru ditambahkan, ${updatedCount} akun diperbarui.`,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[POST /api/users/bulk-import]', err);
    return res.status(500).json({ success: false, message: 'Gagal melakukan bulk import user.' });
  } finally {
    conn.release();
  }
});

// ============================================================================
// WALLET, TOP-UP, POS SALE, PRE-ORDER & PICKUP VERIFICATION ROUTES
// ============================================================================
app.post('/api/wallets/topup', requireDb, requireAuth, requireRoles('ROLE_KASIR', 'ROLE_ADMIN'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { userId, amount, studentDetails } = req.body || {};
    const topupAmount = safeNum(amount, 0);
    if (!userId || topupAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Nominal top-up harus lebih dari Rp 0' });
    }

    await conn.beginTransaction();
    const [userRows] = await conn.query('SELECT * FROM users WHERE id = ? LIMIT 1', [userId]);
    if (userRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Akun siswa tidak ditemukan.' });
    }
    const targetUser = userRows[0];
    const todayStr = new Date().toISOString().split('T')[0];

    let [walRows] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [userId]);
    if (walRows.length === 0) {
      await conn.query(
        `INSERT INTO wallets (id, user_id, balance, daily_spent, daily_limit, last_spent_date, updated_at)
         VALUES (?, ?, 100000, 0, 500000, ?, CURRENT_TIMESTAMP(3))`,
        [`wal_${userId}`, userId, todayStr]
      );
      [walRows] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [userId]);
    }

    const currentWallet = walRows[0];
    const prevBalance = Number(currentWallet.balance) || 0;
    const newBalance = prevBalance + topupAmount;

    await conn.query('UPDATE wallets SET balance = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE user_id = ?', [
      newBalance,
      userId,
    ]);
    const [updatedWalRows] = await conn.query('SELECT * FROM wallets WHERE user_id = ? LIMIT 1', [userId]);

    const now = new Date();
    const nowIso = now.toISOString();
    const dateFmt = nowIso.slice(0, 10).replace(/-/g, '');
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const trxNumber = `TOP-${dateFmt}-${suffix}`;
    const trxId = `trx_${Date.now()}`;
    const logId = `LOG-${dateFmt}-${Math.floor(100 + Math.random() * 900)}`;
    const auditId = `adt_${Date.now()}`;

    const studentName = studentDetails?.fullName || targetUser.full_name;
    const studentNisn = studentDetails?.nisn || targetUser.nisn || '';
    const studentClass = studentDetails?.kelas || targetUser.kelas || '';

    await conn.query(
      `INSERT INTO transactions (id, transaction_number, reference_id, user_id, username, user_name, user_nisn, user_class, previous_balance, final_balance, type, amount, payment_method, cash_received, change_given, cashier_id, cashier_name, description, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'TOP_UP', ?, 'CASH', ?, 0, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [
        trxId,
        trxNumber,
        trxNumber,
        userId,
        targetUser.username,
        studentName,
        studentNisn,
        studentClass,
        prevBalance,
        newBalance,
        topupAmount,
        topupAmount,
        req.user.id,
        req.user.full_name,
        `Top-Up Tunai Kasir: Rp ${topupAmount.toLocaleString('id-ID')}`,
      ]
    );

    await conn.query(
      `INSERT INTO balance_logs (id, user_id, username, user_name, user_nisn, user_class, type, amount, prev_balance, after_balance, description, cashier_id, cashier_name, reference_id, timestamp)
       VALUES (?, ?, ?, ?, ?, ?, 'TOP_UP', ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [
        logId,
        userId,
        targetUser.username,
        studentName,
        studentNisn,
        studentClass,
        topupAmount,
        prevBalance,
        newBalance,
        `Top-Up Tunai via Kasir ${req.user.full_name}`,
        req.user.id,
        req.user.full_name,
        trxNumber,
      ]
    );

    await conn.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description, delta_amount, snapshot_balance)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'TOP_UP', ?, ?, ?, ?)`,
      [
        auditId,
        req.user.id,
        req.user.full_name,
        req.user.role,
        userId,
        `Penerimaan tunai Rp ${topupAmount.toLocaleString('id-ID')} untuk ${studentName} (${studentNisn} - ${studentClass})`,
        topupAmount,
        newBalance,
      ]
    );

    const [[trxRows], [balRows], [audRows]] = await Promise.all([
      conn.query('SELECT * FROM transactions WHERE id = ? LIMIT 1', [trxId]),
      conn.query('SELECT * FROM balance_logs WHERE id = ? LIMIT 1', [logId]),
      conn.query('SELECT * FROM audit_logs WHERE id = ? LIMIT 1', [auditId]),
    ]);

    await conn.commit();
    return res.json({
      success: true,
      message: 'Top-Up berhasil',
      wallet: mapWalletRow(updatedWalRows[0]),
      transaction: mapTransactionRow(trxRows[0]),
      balanceLog: mapBalanceLogRow(balRows[0]),
      auditLog: mapAuditLogRow(audRows[0]),
    });
  } catch (err) {
    await conn.rollback();
    console.error('[POST /api/wallets/topup]', err);
    return res.status(500).json({ success: false, message: 'Gagal memproses top-up saldo di MySQL.' });
  } finally {
    conn.release();
  }
});

app.put('/api/wallets/:userId/limit', requireDb, requireAuth, async (req, res) => {
  const targetUserId = req.params.userId;
  if (!isAdminRole(req.user.role) && req.user.id !== targetUserId) {
    return res.status(403).json({ success: false, message: 'Akses ditolak.' });
  }
  const safeLimit = safeNum(req.body?.dailyLimit, 0);
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    await pool.query(
      `INSERT INTO wallets (id, user_id, balance, daily_spent, daily_limit, last_spent_date, updated_at)
       VALUES (?, ?, 100000, 0, ?, ?, CURRENT_TIMESTAMP(3))
       ON DUPLICATE KEY UPDATE daily_limit = VALUES(daily_limit), updated_at = CURRENT_TIMESTAMP(3)`,
      [`wal_${targetUserId}`, targetUserId, safeLimit, todayStr]
    );
    const [walRows] = await pool.query('SELECT * FROM wallets WHERE user_id = ? LIMIT 1', [targetUserId]);
    await pool.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'DAILY_LIMIT_CHANGED', ?, ?)`,
      [
        `adt_${Date.now()}`,
        req.user.id,
        req.user.full_name,
        req.user.role,
        targetUserId,
        `Batas pengeluaran harian diubah menjadi Rp ${safeLimit.toLocaleString('id-ID')}`,
      ]
    );
    return res.json({ success: true, wallet: mapWalletRow(walRows[0]) });
  } catch (err) {
    console.error('[PUT /api/wallets/:userId/limit]', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui limit harian.' });
  }
});

app.put('/api/wallets/:userId/balance', requireDb, requireAuth, requireRoles('ROLE_ADMIN'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const targetUserId = req.params.userId;
    const nextBalance = safeNum(req.body?.balance, 0);
    const note = req.body?.note ? String(req.body.note) : '';
    const todayStr = new Date().toISOString().split('T')[0];

    await conn.beginTransaction();
    const [exRows] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [targetUserId]);
    const prevBal = exRows.length > 0 ? Number(exRows[0].balance) : 0;

    await conn.query(
      `INSERT INTO wallets (id, user_id, balance, daily_spent, daily_limit, last_spent_date, updated_at)
       VALUES (?, ?, ?, 0, 500000, ?, CURRENT_TIMESTAMP(3))
       ON DUPLICATE KEY UPDATE balance = VALUES(balance), updated_at = CURRENT_TIMESTAMP(3)`,
      [`wal_${targetUserId}`, targetUserId, nextBalance, todayStr]
    );
    const [walRows] = await conn.query('SELECT * FROM wallets WHERE user_id = ? LIMIT 1', [targetUserId]);

    let balanceLog = null;
    if (prevBal !== nextBalance) {
      const diff = nextBalance - prevBal;
      const isUp = diff > 0;
      const dateFmt = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const logId = `LOG-${dateFmt}-${Math.floor(100 + Math.random() * 900)}`;
      await conn.query(
        `INSERT INTO balance_logs (id, user_id, type, amount, prev_balance, after_balance, description, cashier_name, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
        [
          logId,
          targetUserId,
          isUp ? 'TOP_UP' : 'PAYMENT',
          Math.abs(diff),
          prevBal,
          nextBalance,
          note || `Penyesuaian Saldo oleh Administrator (${isUp ? '+' : '-'}Rp ${Math.abs(diff).toLocaleString('id-ID')})`,
          req.user.full_name,
        ]
      );
      const [logRows] = await conn.query('SELECT * FROM balance_logs WHERE id = ? LIMIT 1', [logId]);
      balanceLog = mapBalanceLogRow(logRows[0]);
    }

    await conn.commit();
    return res.json({ success: true, wallet: mapWalletRow(walRows[0]), balanceLog });
  } catch (err) {
    await conn.rollback();
    console.error('[PUT /api/wallets/:userId/balance]', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui saldo pengguna.' });
  } finally {
    conn.release();
  }
});

// POS Direct Sale (Kasir/Admin)
app.post('/api/pos/sale', requireDb, requireAuth, requireRoles('ROLE_KASIR', 'ROLE_ADMIN'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const paymentMethod = String(req.body?.paymentMethod || 'CASH');
    const cashGiven = safeNum(req.body?.cashGiven, 0);
    const customerName = String(req.body?.customerName || 'Pelanggan Umum').trim();

    if (items.length === 0) {
      return res.status(400).json({ success: false, message: 'Keranjang belanja kasir masih kosong' });
    }

    await conn.beginTransaction();
    let totalAmount = 0;
    const updatedProducts = [];

    for (const item of items) {
      const prodId = item?.product?.id || item?.productId;
      const qty = safeNum(item?.quantity, 0);
      if (!prodId || qty <= 0) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: 'Data item keranjang tidak valid.' });
      }
      const [prodRows] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [prodId]);
      if (prodRows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ success: false, message: `Produk ${prodId} tidak ditemukan.` });
      }
      const p = prodRows[0];
      if (Number(p.stock) < qty) {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          message: `Stok barang ${p.name} tidak mencukupi (sisa ${p.stock})`,
        });
      }
      totalAmount += Number(p.sell_price) * qty;
      await conn.query('UPDATE products SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [
        qty,
        prodId,
      ]);
      const [updPRows] = await conn.query('SELECT * FROM products WHERE id = ? LIMIT 1', [prodId]);
      updatedProducts.push(mapProductRow(updPRows[0]));
    }

    if (paymentMethod === 'CASH' && cashGiven < totalAmount) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Uang tunai kurang. Total: Rp ${totalAmount.toLocaleString('id-ID')}, Diterima: Rp ${cashGiven.toLocaleString('id-ID')}`,
      });
    }

    const change = paymentMethod === 'CASH' ? Math.max(0, cashGiven - totalAmount) : 0;
    const trxNumber = `TRX-POS-${Date.now().toString().slice(-6)}`;
    const trxId = `trx_${Date.now()}`;
    const auditId = `adt_${Date.now()}`;

    await conn.query(
      `INSERT INTO transactions (id, transaction_number, reference_id, user_id, user_name, type, amount, payment_method, cash_received, change_given, cashier_id, cashier_name, description, created_at)
       VALUES (?, ?, ?, ?, ?, 'POS_PURCHASE', ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [
        trxId,
        trxNumber,
        `POS-${Date.now()}`,
        req.user.id || 'usr_walkin',
        customerName,
        totalAmount,
        paymentMethod,
        paymentMethod === 'CASH' ? cashGiven : totalAmount,
        change,
        req.user.id,
        req.user.full_name,
        `POS Kasir: ${items.length} jenis item terjual`,
      ]
    );

    await conn.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description, delta_amount)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'POS_SALE', ?, ?, ?)`,
      [
        auditId,
        req.user.id,
        req.user.full_name,
        req.user.role,
        trxNumber,
        `Transaksi Penjualan Kasir #${trxNumber} senilai Rp ${totalAmount.toLocaleString('id-ID')}`,
        totalAmount,
      ]
    );

    const [[trxRows], [audRows]] = await Promise.all([
      conn.query('SELECT * FROM transactions WHERE id = ? LIMIT 1', [trxId]),
      conn.query('SELECT * FROM audit_logs WHERE id = ? LIMIT 1', [auditId]),
    ]);

    await conn.commit();
    return res.json({
      success: true,
      message: 'Transaksi berhasil',
      transaction: mapTransactionRow(trxRows[0]),
      auditLog: mapAuditLogRow(audRows[0]),
      updatedProducts,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[POST /api/pos/sale]', err);
    return res.status(500).json({ success: false, message: 'Gagal memproses penjualan POS di MySQL.' });
  } finally {
    conn.release();
  }
});

// Pre-Order Checkout (Wallet + Server-Verified PIN + Atomic Stock/Balance)
app.post('/api/orders/pre-order', requireDb, requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const notes = req.body?.notes ? String(req.body.notes) : undefined;
    const submittedPin = req.body?.pin !== undefined ? String(req.body.pin).trim() : null;

    if (items.length === 0) {
      return res.status(400).json({ success: false, message: 'Keranjang belanja masih kosong' });
    }

    const expectedPin = req.user.transaction_pin || '201208';
    if (submittedPin !== null && submittedPin !== expectedPin) {
      return res.status(403).json({ success: false, message: 'PIN Transaksi Salah! Silakan coba lagi.' });
    }

    await conn.beginTransaction();
    const todayStr = new Date().toISOString().split('T')[0];

    let [walRows] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [req.user.id]);
    if (walRows.length === 0) {
      await conn.query(
        `INSERT INTO wallets (id, user_id, balance, daily_spent, daily_limit, last_spent_date, updated_at)
         VALUES (?, ?, 100000, 0, 500000, ?, CURRENT_TIMESTAMP(3))`,
        [`wal_${req.user.id}`, req.user.id, todayStr]
      );
      [walRows] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [req.user.id]);
    }
    const wallet = walRows[0];

    const orderItems = [];
    const updatedProducts = [];
    let totalAmount = 0;

    for (const item of items) {
      const prodId = item?.product?.id || item?.productId;
      const qty = safeNum(item?.quantity, 0);
      if (!prodId || qty <= 0) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: 'Item pesanan tidak valid.' });
      }
      const [prodRows] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [prodId]);
      if (prodRows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
      }
      const p = prodRows[0];
      if (Number(p.stock) < qty) {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          message: `Stok produk ${p.name} habis atau kurang`,
        });
      }
      const unitPrice = Number(p.sell_price);
      const subtotal = unitPrice * qty;
      totalAmount += subtotal;

      orderItems.push({
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        quantity: qty,
        unitPrice,
        subtotal,
      });

      await conn.query('UPDATE products SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [
        qty,
        prodId,
      ]);
      const [updPRows] = await conn.query('SELECT * FROM products WHERE id = ? LIMIT 1', [prodId]);
      updatedProducts.push(mapProductRow(updPRows[0]));
    }

    const currentBalance = Number(wallet.balance) || 0;
    if (currentBalance < totalAmount) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: 'Saldo E-Wallet kamu tidak cukup! Silakan Top-Up ke Kasir terlebih dahulu.',
      });
    }

    const todaySpent = wallet.last_spent_date === todayStr ? Number(wallet.daily_spent) || 0 : 0;
    const effectiveLimit = Math.max(Number(wallet.daily_limit) || 500000, 500000);
    if (todaySpent + totalAmount > effectiveLimit) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Pengeluaran ini melebihi limit harian Anda (Limit: Rp ${effectiveLimit.toLocaleString('id-ID')}, Terpakai: Rp ${todaySpent.toLocaleString('id-ID')}).`,
      });
    }

    const afterBalance = currentBalance - totalAmount;
    await conn.query(
      'UPDATE wallets SET balance = ?, daily_spent = ?, last_spent_date = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE user_id = ?',
      [afterBalance, todaySpent + totalAmount, todayStr, req.user.id]
    );

    const orderRandom = Math.floor(1000 + Math.random() * 9000);
    const orderCode = `KOP-2026-${orderRandom}`;
    const qrPassCode = `PASS-KOP46-${orderRandom}-${String(req.user.username).toUpperCase()}`;
    const orderId = `ord_${Date.now()}`;
    const trxId = `trx_${Date.now()}`;
    const dateFmt = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const logId = `LOG-${dateFmt}-${Math.floor(100 + Math.random() * 900)}`;
    const auditId = `adt_${Date.now()}`;

    await conn.query(
      `INSERT INTO orders (id, order_code, user_id, username, user_name, user_nisn, user_class, items, total_amount, status, payment_method, qr_pass_code, pickup_time, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PAID', 'WALLET', ?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [
        orderId,
        orderCode,
        req.user.id,
        req.user.username,
        req.user.full_name,
        req.user.nisn || null,
        req.user.kelas || null,
        JSON.stringify(orderItems),
        totalAmount,
        qrPassCode,
        'Bisa diambil hari ini di loket Koperasi SMKN 46',
        notes || null,
      ]
    );

    await conn.query(
      `INSERT INTO transactions (id, transaction_number, reference_id, user_id, username, user_name, type, amount, payment_method, description, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'PRE_ORDER', ?, 'WALLET', ?, CURRENT_TIMESTAMP(3))`,
      [
        trxId,
        `TRX-${orderCode}`,
        orderCode,
        req.user.id,
        req.user.username,
        req.user.full_name,
        totalAmount,
        `Pre-Order #${orderCode} (${orderItems.length} produk)`,
      ]
    );

    await conn.query(
      `INSERT INTO balance_logs (id, user_id, username, user_name, user_nisn, user_class, type, amount, prev_balance, after_balance, description, reference_id, timestamp)
       VALUES (?, ?, ?, ?, ?, ?, 'PAYMENT', ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [
        logId,
        req.user.id,
        req.user.username,
        req.user.full_name,
        req.user.nisn || null,
        req.user.kelas || null,
        totalAmount,
        currentBalance,
        afterBalance,
        `Pembelian Pre-Order #${orderCode} (${orderItems.length} produk)`,
        orderCode,
      ]
    );

    await conn.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description, delta_amount, snapshot_balance)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'PRE_ORDER_CREATED', ?, ?, ?, ?)`,
      [
        auditId,
        req.user.id,
        req.user.full_name,
        req.user.role,
        orderCode,
        `Pesanan baru #${orderCode} senilai Rp ${totalAmount.toLocaleString('id-ID')}`,
        -totalAmount,
        afterBalance,
      ]
    );

    const [[ordRows], [updWalRows], [trxRows], [balRows], [audRows]] = await Promise.all([
      conn.query('SELECT * FROM orders WHERE id = ? LIMIT 1', [orderId]),
      conn.query('SELECT * FROM wallets WHERE user_id = ? LIMIT 1', [req.user.id]),
      conn.query('SELECT * FROM transactions WHERE id = ? LIMIT 1', [trxId]),
      conn.query('SELECT * FROM balance_logs WHERE id = ? LIMIT 1', [logId]),
      conn.query('SELECT * FROM audit_logs WHERE id = ? LIMIT 1', [auditId]),
    ]);

    await conn.commit();
    return res.json({
      success: true,
      message: 'Pesanan berhasil',
      order: mapOrderRow(ordRows[0]),
      wallet: mapWalletRow(updWalRows[0]),
      transaction: mapTransactionRow(trxRows[0]),
      balanceLog: mapBalanceLogRow(balRows[0]),
      auditLog: mapAuditLogRow(audRows[0]),
      updatedProducts,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[POST /api/orders/pre-order]', err);
    return res.status(500).json({ success: false, message: 'Gagal memproses Pre-Order di MySQL.' });
  } finally {
    conn.release();
  }
});

// Verify QR Pass & Deliver Pre-Order
app.post('/api/orders/verify-pickup', requireDb, requireAuth, requireRoles('ROLE_KASIR', 'ROLE_ADMIN'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const clean = String(req.body?.orderCodeOrPass || '').trim().toUpperCase();
    if (!clean) {
      return res.status(400).json({ success: false, message: 'Kode pesanan atau QR Pass wajib diisi.' });
    }

    await conn.beginTransaction();
    const [ordRows] = await conn.query(
      `SELECT * FROM orders WHERE UPPER(order_code) = ? OR UPPER(qr_pass_code) = ? FOR UPDATE`,
      [clean, clean]
    );
    if (ordRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Kode pesanan atau QR Pass tidak ditemukan di sistem' });
    }

    const found = ordRows[0];
    if (found.status === 'COMPLETED') {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Pesanan #${found.order_code} sudah pernah diserahkan sebelumnya.`,
        order: mapOrderRow(found),
      });
    }
    if (found.status === 'CANCELLED') {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Pesanan #${found.order_code} berstatus DIBATALKAN.`,
        order: mapOrderRow(found),
      });
    }

    const pickupStr = `Diserahkan oleh ${req.user.full_name} pada ${new Date().toLocaleTimeString('id-ID')}`;
    await conn.query(
      `UPDATE orders SET status = 'COMPLETED', pickup_time = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
      [pickupStr, found.id]
    );

    const auditId = `adt_${Date.now()}`;
    await conn.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'PRE_ORDER_COMPLETED', ?, ?)`,
      [
        auditId,
        req.user.id,
        req.user.full_name,
        req.user.role,
        found.order_code,
        `Penyerahan barang Pre-Order #${found.order_code} kepada ${found.user_name}`,
      ]
    );

    const [[updOrdRows], [audRows]] = await Promise.all([
      conn.query('SELECT * FROM orders WHERE id = ? LIMIT 1', [found.id]),
      conn.query('SELECT * FROM audit_logs WHERE id = ? LIMIT 1', [auditId]),
    ]);

    await conn.commit();
    return res.json({
      success: true,
      message: 'Barang berhasil diserahkan',
      order: mapOrderRow(updOrdRows[0]),
      auditLog: mapAuditLogRow(audRows[0]),
    });
  } catch (err) {
    await conn.rollback();
    console.error('[POST /api/orders/verify-pickup]', err);
    return res.status(500).json({ success: false, message: 'Gagal memverifikasi pengambilan pesanan.' });
  } finally {
    conn.release();
  }
});

app.put('/api/orders/:id/status', requireDb, requireAuth, requireRoles('ROLE_KASIR', 'ROLE_ADMIN'), async (req, res) => {
  try {
    const newStatus = String(req.body?.status || '').trim();
    const [upd] = await pool.query('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [
      newStatus,
      req.params.id,
    ]);
    if (upd.affectedRows === 0) return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    const [rows] = await pool.query('SELECT * FROM orders WHERE id = ? LIMIT 1', [req.params.id]);
    return res.json({ success: true, order: mapOrderRow(rows[0]) });
  } catch (err) {
    console.error('[PUT /api/orders/:id/status]', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui status pesanan.' });
  }
});

app.post('/api/orders/:id/cancel', requireDb, requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const reason = req.body?.reason ? String(req.body.reason) : '';
    await conn.beginTransaction();
    const [ordRows] = await conn.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [req.params.id]);
    if (ordRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    }
    const target = ordRows[0];
    if (target.user_id !== req.user.id && !isKasirRole(req.user.role) && !isAdminRole(req.user.role)) {
      await conn.rollback();
      return res.status(403).json({ success: false, message: 'Anda tidak berhak membatalkan pesanan ini.' });
    }
    if (target.status === 'COMPLETED') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Pesanan yang sudah diserahkan/selesai tidak dapat dibatalkan.' });
    }
    if (target.status === 'CANCELLED') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Pesanan sudah berstatus dibatalkan.' });
    }

    let updatedWallet = null;
    let balanceLog = null;
    const totalAmount = Number(target.total_amount) || 0;

    if (target.payment_method === 'WALLET' && (target.status === 'PAID' || target.status === 'READY_FOR_PICKUP')) {
      const [wRows] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [target.user_id]);
      if (wRows.length > 0) {
        const w = wRows[0];
        const prevBal = Number(w.balance) || 0;
        const afterBal = prevBal + totalAmount;
        const nextDailySpent = Math.max(0, (Number(w.daily_spent) || 0) - totalAmount);
        await conn.query(
          'UPDATE wallets SET balance = ?, daily_spent = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE user_id = ?',
          [afterBal, nextDailySpent, target.user_id]
        );
        const [updWalRows] = await conn.query('SELECT * FROM wallets WHERE user_id = ? LIMIT 1', [target.user_id]);
        updatedWallet = mapWalletRow(updWalRows[0]);

        const dateFmt = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const logId = `LOG-${dateFmt}-${Math.floor(100 + Math.random() * 900)}`;
        await conn.query(
          `INSERT INTO balance_logs (id, user_id, username, user_name, user_nisn, user_class, type, amount, prev_balance, after_balance, description, reference_id, timestamp)
           VALUES (?, ?, ?, ?, ?, ?, 'REFUND', ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
          [
            logId,
            target.user_id,
            target.username || null,
            target.user_name,
            target.user_nisn || null,
            target.user_class || null,
            totalAmount,
            prevBal,
            afterBal,
            `Pengembalian Dana (Refund) Pembatalan #${target.order_code}`,
            target.order_code,
          ]
        );
        const [logRows] = await conn.query('SELECT * FROM balance_logs WHERE id = ? LIMIT 1', [logId]);
        balanceLog = mapBalanceLogRow(logRows[0]);
      }
    }

    const parsedItems = parseJsonCol(target.items, []);
    const items = Array.isArray(parsedItems) ? parsedItems : [];
    const updatedProducts = [];
    for (const item of items) {
      if (item?.productId && item?.quantity > 0) {
        await conn.query('UPDATE products SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [
          safeNum(item.quantity, 0),
          item.productId,
        ]);
        const [updPRows] = await conn.query('SELECT * FROM products WHERE id = ? LIMIT 1', [item.productId]);
        if (updPRows[0]) updatedProducts.push(mapProductRow(updPRows[0]));
      }
    }

    const nextNotes = reason ? `${target.notes ? target.notes + ' • ' : ''}[Batal: ${reason}]` : target.notes;
    await conn.query(
      `UPDATE orders SET status = 'CANCELLED', notes = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
      [nextNotes, req.params.id]
    );

    const auditId = `adt_${Date.now()}`;
    await conn.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description, delta_amount)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'PRE_ORDER_CANCELLED', ?, ?, ?)`,
      [
        auditId,
        req.user.id,
        req.user.full_name,
        req.user.role,
        target.order_code,
        `Pembatalan pesanan Pre-Order #${target.order_code} sebesar Rp ${totalAmount.toLocaleString('id-ID')}. ${reason ? 'Alasan: ' + reason : ''}`,
        totalAmount,
      ]
    );

    const [[updOrdRows], [audRows]] = await Promise.all([
      conn.query('SELECT * FROM orders WHERE id = ? LIMIT 1', [req.params.id]),
      conn.query('SELECT * FROM audit_logs WHERE id = ? LIMIT 1', [auditId]),
    ]);

    await conn.commit();
    return res.json({
      success: true,
      message: 'Pesanan berhasil dibatalkan',
      order: mapOrderRow(updOrdRows[0]),
      wallet: updatedWallet,
      balanceLog,
      auditLog: mapAuditLogRow(audRows[0]),
      updatedProducts,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[POST /api/orders/:id/cancel]', err);
    return res.status(500).json({ success: false, message: 'Gagal membatalkan pesanan.' });
  } finally {
    conn.release();
  }
});

// ============================================================================
// SUPPORT TICKETS / KOMUNIKASI BANTUAN LINTAS ROLE ROUTES
// ============================================================================
app.get('/api/support-tickets', requireDb, requireAuth, async (req, res) => {
  try {
    const me = req.user;
    const myRole = normalizeTicketRole(me.role) || 'ROLE_PEMBELI';
    const roleVariants = getTicketRoleVariants(myRole);
    const placeholders = roleVariants.map(() => '?').join(', ');
    const [rows] = await pool.query(
      `SELECT * FROM support_tickets WHERE sender_id = ? OR target_role IN (${placeholders}) ORDER BY created_at DESC`,
      [me.id, ...roleVariants]
    );
    return res.json({
      success: true,
      tickets: rows.map(mapSupportTicketRow),
    });
  } catch (err) {
    console.error('[GET /api/support-tickets]', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat tiket bantuan.' });
  }
});

app.post('/api/support-tickets', requireDb, requireAuth, async (req, res) => {
  try {
    const me = req.user;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const category = String(body.category || 'Pertanyaan Umum').trim().slice(0, 80);
    const subject = String(body.subject || '').trim().slice(0, 200);
    const message = String(body.message || '').trim().slice(0, 2000);
    const targetRole = normalizeTicketRole(body.targetRole) || 'ROLE_ADMIN';

    if (isPembeliRole(me.role) && targetRole === 'ROLE_PEMBELI') {
      return res.status(403).json({
        success: false,
        message: 'Pembeli tidak diperbolehkan mengirim pesan bantuan ke sesama Pembeli.',
      });
    }

    if (!subject || subject.length < 3) {
      return res.status(400).json({ success: false, message: 'Judul / subjek bantuan minimal 3 karakter.' });
    }
    if (!message || message.length < 5) {
      return res.status(400).json({ success: false, message: 'Isi keluhan atau pertanyaan minimal 5 karakter.' });
    }

    const id = `tkt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const ticketCode = `TKT-${datePart}-${String(Math.floor(100 + Math.random() * 900))}`;

    await pool.query(
      `INSERT INTO support_tickets (
        id, ticket_code, sender_id, sender_username, sender_name, sender_role, sender_nisn, sender_class, target_role,
        category, subject, message, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'WAITING', CURRENT_TIMESTAMP(3))`,
      [
        id,
        ticketCode,
        me.id,
        me.username,
        me.full_name,
        me.role,
        me.nisn || null,
        me.kelas || null,
        targetRole,
        category || 'Pertanyaan Umum',
        subject,
        message,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM support_tickets WHERE id = ? LIMIT 1', [id]);
    return res.json({
      success: true,
      message: 'Pesan bantuan berhasil dikirim.',
      ticket: mapSupportTicketRow(rows[0]),
    });
  } catch (err) {
    console.error('[POST /api/support-tickets]', err);
    return res.status(500).json({ success: false, message: 'Gagal mengirim tiket bantuan.' });
  }
});

app.put('/api/support-tickets/:id/reply', requireDb, requireAuth, async (req, res) => {
  try {
    const me = req.user;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const replyText = String(body.replyText || '').trim().slice(0, 2000);
    const markResolved = body.markResolved !== false;

    if (!replyText) {
      return res.status(400).json({ success: false, message: 'Isi balasan tidak boleh kosong.' });
    }

    const [existing] = await pool.query('SELECT * FROM support_tickets WHERE id = ? LIMIT 1', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Tiket bantuan tidak ditemukan.' });
    }

    const myRole = normalizeTicketRole(me.role);
    const ticketTargetRole = normalizeTicketRole(existing[0].target_role || 'ROLE_ADMIN');
    if (myRole !== ticketTargetRole && !isAdminRole(me.role)) {
      return res.status(403).json({
        success: false,
        message: 'Hanya penerima tujuan atau Admin yang dapat membalas tiket ini.',
      });
    }

    const nextStatus = markResolved ? 'RESOLVED' : existing[0].status;
    await pool.query(
      `UPDATE support_tickets
       SET admin_reply = ?, replied_by = ?, replied_by_role = ?, replied_at = CURRENT_TIMESTAMP(3),
           status = ?, resolved_at = ${markResolved ? 'CURRENT_TIMESTAMP(3)' : 'resolved_at'}
       WHERE id = ?`,
      [replyText, me.full_name, myRole || me.role, nextStatus, req.params.id]
    );

    const [rows] = await pool.query('SELECT * FROM support_tickets WHERE id = ? LIMIT 1', [req.params.id]);
    return res.json({
      success: true,
      message: markResolved ? 'Balasan terkirim & tiket berstatus Dibalas / Selesai.' : 'Balasan berhasil dikirim.',
      ticket: mapSupportTicketRow(rows[0]),
    });
  } catch (err) {
    console.error('[PUT /api/support-tickets/:id/reply]', err);
    return res.status(500).json({ success: false, message: 'Gagal membalas tiket bantuan.' });
  }
});

app.put('/api/support-tickets/:id/status', requireDb, requireAuth, async (req, res) => {
  try {
    const me = req.user;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const nextStatus = body.status === 'RESOLVED' ? 'RESOLVED' : 'WAITING';

    const [existing] = await pool.query('SELECT * FROM support_tickets WHERE id = ? LIMIT 1', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Tiket bantuan tidak ditemukan.' });
    }

    const myRole = normalizeTicketRole(me.role);
    const ticketTargetRole = normalizeTicketRole(existing[0].target_role || 'ROLE_ADMIN');
    if (myRole !== ticketTargetRole && !isAdminRole(me.role)) {
      return res.status(403).json({
        success: false,
        message: 'Hanya penerima tujuan atau Admin yang dapat mengubah status tiket ini.',
      });
    }

    await pool.query(
      `UPDATE support_tickets
       SET status = ?, resolved_at = ${nextStatus === 'RESOLVED' ? 'CURRENT_TIMESTAMP(3)' : 'NULL'}
       WHERE id = ?`,
      [nextStatus, req.params.id]
    );

    const [rows] = await pool.query('SELECT * FROM support_tickets WHERE id = ? LIMIT 1', [req.params.id]);
    return res.json({
      success: true,
      message: nextStatus === 'RESOLVED' ? 'Tiket ditandai Dibalas / Selesai.' : 'Tiket dibuka kembali (Menunggu).',
      ticket: mapSupportTicketRow(rows[0]),
    });
  } catch (err) {
    console.error('[PUT /api/support-tickets/:id/status]', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui status tiket.' });
  }
});

// ============================================================================
// SYSTEM BACKUP RESTORE & FACTORY RESET ROUTES (ADMIN)
// ============================================================================
app.post('/api/system/restore-backup', requireDb, requireAuth, requireRoles('ROLE_ADMIN'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const b = req.body || {};
    await conn.beginTransaction();

    if (Array.isArray(b.categories) && b.categories.length > 0) {
      await conn.query('DELETE FROM categories');
      for (const c of b.categories) {
        await conn.query(
          `INSERT IGNORE INTO categories (id, name, icon, color, description, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            c.id,
            c.name,
            c.icon || '📦',
            c.color || 'blue',
            c.description || '',
            c.createdAt ? toMysqlDateTime(new Date(c.createdAt)) : toMysqlDateTime(),
          ]
        );
      }
    }

    if (Array.isArray(b.products) && b.products.length > 0) {
      await conn.query('DELETE FROM products');
      for (const p of b.products) {
        await conn.query(
          `INSERT IGNORE INTO products (id, sku, name, category, buy_price, sell_price, stock, min_stock, image_url, description, barcode, is_popular, unit)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            p.id,
            p.sku || `SKU-${p.id}`,
            p.name || 'Produk',
            p.category || 'Alat Tulis Kantor (ATK)',
            safeNum(p.buyPrice, 0),
            safeNum(p.sellPrice, 0),
            safeNum(p.stock, 0),
            safeNum(p.minStock, 5),
            p.imageUrl || '',
            p.description || '',
            p.barcode || null,
            p.isPopular ? 1 : 0,
            p.unit || null,
          ]
        );
      }
    }

    if (b.wallets && typeof b.wallets === 'object') {
      for (const [uid, w] of Object.entries(b.wallets)) {
        if (!w || typeof w !== 'object') continue;
        await conn
          .query(
            `INSERT INTO wallets (id, user_id, balance, daily_spent, daily_limit, last_spent_date, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))
             ON DUPLICATE KEY UPDATE
               balance = VALUES(balance), daily_spent = VALUES(daily_spent), daily_limit = VALUES(daily_limit), updated_at = CURRENT_TIMESTAMP(3)`,
            [
              w.id || `wal_${uid}`,
              uid,
              safeNum(w.balance, 0),
              safeNum(w.dailySpent, 0),
              safeNum(w.dailyLimit, 500000),
              w.lastSpentDate || new Date().toISOString().split('T')[0],
            ]
          )
          .catch(() => {});
      }
    }

    if (b.headerConfig && typeof b.headerConfig === 'object') {
      const merged = { ...DEFAULT_HEADER_CONFIG, ...b.headerConfig };
      await conn.query(
        `INSERT INTO app_settings (\`key\`, \`value\`, updated_by, updated_at)
         VALUES ('header_config', ?, ?, CURRENT_TIMESTAMP(3))
         ON DUPLICATE KEY UPDATE \`value\` = VALUES(\`value\`), updated_by = VALUES(updated_by), updated_at = CURRENT_TIMESTAMP(3)`,
        [JSON.stringify(merged), req.user.full_name]
      );
    }

    await conn.query(
      `INSERT INTO audit_logs (id, timestamp, actor_id, actor_name, actor_role, action_type, reference_id, description)
       VALUES (?, CURRENT_TIMESTAMP(3), ?, ?, ?, 'SYSTEM_RESTORE', ?, ?)`,
      [
        `adt_${Date.now()}`,
        req.user.id,
        req.user.full_name,
        req.user.role,
        `RESTORE-${new Date().toISOString().split('T')[0]}`,
        `Pemulihan database lengkap dari file cadangan sistem oleh ${req.user.full_name}`,
      ]
    );

    await conn.commit();
    return res.json({ success: true, message: 'Data berhasil dipulihkan ke MySQL' });
  } catch (err) {
    await conn.rollback();
    console.error('[POST /api/system/restore-backup]', err);
    return res.status(500).json({ success: false, message: 'Gagal memulihkan data ke MySQL.' });
  } finally {
    conn.release();
  }
});

app.post('/api/system/reset-factory', requireDb, requireAuth, requireRoles('ROLE_ADMIN'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const [adminRows] = await conn.query('SELECT password_hash FROM users WHERE username = ? LIMIT 1', ['admin_kop46']);
    const preservedAdminHash = adminRows[0]?.password_hash || 'PENDING_SETUP';

    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('TRUNCATE TABLE audit_logs');
    await conn.query('TRUNCATE TABLE balance_logs');
    await conn.query('TRUNCATE TABLE transactions');
    await conn.query('TRUNCATE TABLE orders');
    await conn.query('TRUNCATE TABLE wallets');
    await conn.query('TRUNCATE TABLE products');
    await conn.query('TRUNCATE TABLE categories');
    await conn.query('TRUNCATE TABLE users');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    await seedInitialData(conn);
    if (preservedAdminHash && preservedAdminHash !== 'PENDING_SETUP') {
      await conn.query('UPDATE users SET password_hash = ? WHERE username = ?', [preservedAdminHash, 'admin_kop46']);
    }

    return res.json({ success: true, message: 'Database MySQL berhasil di-reset ke data awal Kop46.' });
  } catch (err) {
    await conn.query('SET FOREIGN_KEY_CHECKS = 1').catch(() => {});
    console.error('[POST /api/system/reset-factory]', err);
    return res.status(500).json({ success: false, message: 'Gagal mereset database MySQL.' });
  } finally {
    conn.release();
  }
});

// Unknown /api routes -> clean 404 JSON
app.use('/api', (_req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint API tidak ditemukan.' });
});

// ============================================================================
// SERVE BUILT FRONTEND REACT (dist/) FOR STANDALONE NODE SERVER
// ============================================================================
const distPath = path.resolve(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
}

app.get('*', (_req, res) => {
  const indexFile = path.resolve(distPath, 'index.html');
  if (fs.existsSync(indexFile)) {
    return res.sendFile(indexFile);
  }
  return res.status(200).send('Kop46 Backend API (MySQL) aktif. Jalankan "npm run build" untuk membangun frontend dist/.');
});

if (!IS_VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Kop46 Server] Berjalan di http://0.0.0.0:${PORT} (MySQL API + Frontend dist/)`);
  });
}

export default app;
