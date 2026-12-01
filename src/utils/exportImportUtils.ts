import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import { User, Product, Wallet, Transaction, ProductCategory, UserRole, Order, BalanceLog } from '../types';
import { formatCurrency, safeArray, safeNonNegativeNumber } from './safeDataUtils';
import { renderOfficialKopSuratPdf } from './kopSuratLogo';
import { getSmartProductImage } from './productImageCatalog';

export interface UserImportRow {
  fullName: string;
  username: string;
  email: string;
  nisn?: string;
  kelas?: string;
  role: UserRole;
  initialBalance: number;
  password?: string;
  spendingLimit?: number;
  avatarUrl?: string;
}

export interface ProductImportRow {
  name: string;
  sku: string;
  category: ProductCategory;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  description: string;
  imageUrl: string;
  barcode?: string;
}

// -------------------------------------------------------------
// 1. TEMPLATE DOWNLOADERS
// -------------------------------------------------------------

/**
 * Unduh template Excel Multi-Sheet untuk Import Akun Massal Semua Role
 * File: Template_Impor_Akun_Kop46.xlsx
 * - Sheet 1: Pembeli (NISN, Username Login, Nama Lengkap, Kelas, Password Akun, Saldo Awal, Foto Profil URL)
 * - Sheet 2: Kasir (Username Login, Nama Lengkap, Jabatan / Unit Kerja, Password Akun, Foto Profil URL)
 * - Sheet 3: Admin (Username Login, Nama Lengkap, Jabatan / Unit Kerja, Password Akun, Foto Profil URL)
 * - Sheet 4: Kepala Sekolah (Username Login, Nama Lengkap, Jabatan / Unit Kerja, Password Akun, Foto Profil URL)
 */
export const downloadUserTemplate = (
  _format: 'xlsx' | 'csv' = 'xlsx',
  _targetRole?: UserRole
) => {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Pembeli
  const pembeliRows = [
    {
      'NISN': '0081234501',
      'Username Login': 'siswa_fadhil',
      'Nama Lengkap': 'Ahmad Fadhilah Pratama',
      'Kelas': 'X PPLG 1',
      'Password Akun': 'SiswaPass2026!',
      'Saldo Awal': 50000,
      'Foto Profil URL': '',
    },
    {
      'NISN': '0081234502',
      'Username Login': 'siswa_dewi',
      'Nama Lengkap': 'Dewi Lestari Putri',
      'Kelas': 'XI AKL 1',
      'Password Akun': 'SiswaPass2026!',
      'Saldo Awal': 75000,
      'Foto Profil URL': '',
    },
  ];
  const wsPembeli = XLSX.utils.json_to_sheet(pembeliRows);
  wsPembeli['!cols'] = [
    { wch: 15 }, // NISN
    { wch: 20 }, // Username Login
    { wch: 28 }, // Nama Lengkap
    { wch: 16 }, // Kelas
    { wch: 18 }, // Password Akun
    { wch: 14 }, // Saldo Awal
    { wch: 34 }, // Foto Profil URL
  ];
  XLSX.utils.book_append_sheet(wb, wsPembeli, 'Pembeli');

  // Sheet 2: Kasir
  const kasirRows = [
    {
      'Username Login': 'kasir_rina',
      'Nama Lengkap': 'Rina Kusuma, S.E.',
      'Jabatan / Unit Kerja': 'Staf Kasir Koperasi',
      'Password Akun': 'Kop46Staff2026!',
      'Foto Profil URL': '',
    },
    {
      'Username Login': 'kasir_budi',
      'Nama Lengkap': 'Budi Santoso',
      'Jabatan / Unit Kerja': 'Kasir Loket 2 Koperasi',
      'Password Akun': 'Kop46Staff2026!',
      'Foto Profil URL': '',
    },
  ];
  const wsKasir = XLSX.utils.json_to_sheet(kasirRows);
  wsKasir['!cols'] = [
    { wch: 20 }, // Username Login
    { wch: 28 }, // Nama Lengkap
    { wch: 30 }, // Jabatan / Unit Kerja
    { wch: 18 }, // Password Akun
    { wch: 34 }, // Foto Profil URL
  ];
  XLSX.utils.book_append_sheet(wb, wsKasir, 'Kasir');

  // Sheet 3: Admin
  const adminRows = [
    {
      'Username Login': 'admin_hendra',
      'Nama Lengkap': 'Hendra Wijaya, S.Kom.',
      'Jabatan / Unit Kerja': 'Admin Koperasi SMKN 46',
      'Password Akun': 'Kop46Staff2026!',
      'Foto Profil URL': '',
    },
    {
      'Username Login': 'admin_nina',
      'Nama Lengkap': 'Nina Marlina, S.Pd.',
      'Jabatan / Unit Kerja': 'Admin Inventaris & Keuangan',
      'Password Akun': 'Kop46Staff2026!',
      'Foto Profil URL': '',
    },
  ];
  const wsAdmin = XLSX.utils.json_to_sheet(adminRows);
  wsAdmin['!cols'] = [
    { wch: 20 },
    { wch: 28 },
    { wch: 30 },
    { wch: 18 },
    { wch: 34 },
  ];
  XLSX.utils.book_append_sheet(wb, wsAdmin, 'Admin');

  // Sheet 4: Kepala Sekolah
  const kepsekRows = [
    {
      'Username Login': 'kepsek_surya',
      'Nama Lengkap': 'Drs. Surya Pranoto, M.Pd.',
      'Jabatan / Unit Kerja': 'Kepala SMKN 46 Jakarta',
      'Password Akun': 'Kop46Staff2026!',
      'Foto Profil URL': '',
    },
  ];
  const wsKepsek = XLSX.utils.json_to_sheet(kepsekRows);
  wsKepsek['!cols'] = [
    { wch: 20 },
    { wch: 28 },
    { wch: 30 },
    { wch: 18 },
    { wch: 34 },
  ];
  XLSX.utils.book_append_sheet(wb, wsKepsek, 'Kepala Sekolah');

  XLSX.writeFile(wb, 'Template_Impor_Akun_Kop46.xlsx', { bookType: 'xlsx' });
};

/**
 * Unduh template Excel untuk Import Data Katalog Produk
 * File: Template_Impor_Produk_Kop46.xlsx
 * Urutan kolom identik dengan form Tambah Produk Baru:
 * Nama Barang, Kode Barcode / SKU, Kategori Produk, Harga Beli (Rp), Harga Jual (Rp),
 * Stok Saat Ini (Unit), Min. Stok (Unit), Foto / Gambar Produk (URL), Deskripsi Singkat Produk
 */
export const downloadProductTemplate = (_format: 'xlsx' | 'csv' = 'xlsx') => {
  const sampleData = [
    {
      'Nama Barang': 'Batik Resmi SMKN 46 Ukuran L',
      'Kode Barcode / SKU': 'SRG-BATIK-46-L',
      'Kategori Produk': 'Seragam & Wearpack',
      'Harga Beli (Rp)': 95000,
      'Harga Jual (Rp)': 125000,
      'Stok Saat Ini (Unit)': 50,
      'Min. Stok (Unit)': 5,
      'Foto / Gambar Produk (URL)': 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400&auto=format&fit=crop&q=80',
      'Deskripsi Singkat Produk': 'Batik identitas SMKN 46 bahan katun primisima adem, tersedia ukuran M-XL',
    },
    {
      'Nama Barang': 'Pulpen Gel Faster C600 0.5mm Hitam',
      'Kode Barcode / SKU': 'ATK-PLP-FST-01',
      'Kategori Produk': 'Alat Tulis Kantor (ATK)',
      'Harga Beli (Rp)': 3000,
      'Harga Jual (Rp)': 4500,
      'Stok Saat Ini (Unit)': 150,
      'Min. Stok (Unit)': 10,
      'Foto / Gambar Produk (URL)': '',
      'Deskripsi Singkat Produk': 'Pulpen gel tinta cepat kering standar ujian sekolah',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);
  ws['!cols'] = [
    { wch: 36 }, // Nama Barang
    { wch: 22 }, // Kode Barcode / SKU
    { wch: 26 }, // Kategori Produk
    { wch: 16 }, // Harga Beli (Rp)
    { wch: 16 }, // Harga Jual (Rp)
    { wch: 20 }, // Stok Saat Ini (Unit)
    { wch: 16 }, // Min. Stok (Unit)
    { wch: 42 }, // Foto / Gambar Produk (URL)
    { wch: 48 }, // Deskripsi Singkat Produk
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Katalog Produk');

  XLSX.writeFile(wb, 'Template_Impor_Produk_Kop46.xlsx', { bookType: 'xlsx' });
};

// -------------------------------------------------------------
// 2. PARSERS FOR EXCEL & CSV
// -------------------------------------------------------------

/**
 * Baca file (.xlsx, .xls, .csv) dan kembalikan array baris mentah
 */
export const parseExcelOrCsvFile = async (file: File): Promise<any[]> => {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('File tidak memiliki sheet data yang valid.');
  }
  const worksheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<any>(worksheet, { defval: '' });
  return rows;
};

export type ImportRoleKey = 'ROLE_PEMBELI' | 'ROLE_KASIR' | 'ROLE_ADMIN' | 'ROLE_KEPSEK';

export interface MultiSheetUserImportResult {
  validUsers: UserImportRow[];
  roleCounts: Record<ImportRoleKey, number>;
  processedSheets: string[];
  errors: string[];
}

const mapSheetNameToRole = (sheetName: string): ImportRoleKey | null => {
  const normalized = sheetName.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (normalized === 'pembeli' || normalized === 'siswa' || normalized === 'pembeli siswa' || normalized === 'template pembeli siswa') {
    return 'ROLE_PEMBELI';
  }
  if (normalized === 'kasir' || normalized === 'template kasir') {
    return 'ROLE_KASIR';
  }
  if (normalized === 'admin' || normalized === 'administrator' || normalized === 'template admin') {
    return 'ROLE_ADMIN';
  }
  if (normalized === 'kepala sekolah' || normalized === 'kepsek' || normalized === 'template kepala sekolah') {
    return 'ROLE_KEPSEK';
  }
  return null;
};

const isBlankSheetRow = (row: Record<string, unknown>): boolean =>
  Object.values(row).every((val) => String(val ?? '').trim() === '');

/**
 * Validasi dan parse baris import pengguna sesuai Role dari Sheet terkait
 */
export const parseUsersImportData = (
  rawRows: any[],
  targetRole: UserRole = 'ROLE_PEMBELI',
  sheetLabel?: string
): { validUsers: UserImportRow[]; errors: string[] } => {
  const validUsers: UserImportRow[] = [];
  const errors: string[] = [];
  const safeRows = safeArray(rawRows).filter(
    (r) => r && typeof r === 'object' && !isBlankSheetRow(r as Record<string, unknown>)
  );

  if (safeRows.length === 0) {
    return { validUsers, errors };
  }

  const isPembeli = targetRole === 'ROLE_PEMBELI' || targetRole === 'ROLE_SISWA';
  const normalizedTargetRole: ImportRoleKey = isPembeli
    ? 'ROLE_PEMBELI'
    : targetRole === 'ROLE_ADMIN'
    ? 'ROLE_ADMIN'
    : targetRole === 'ROLE_KEPSEK' || targetRole === 'ROLE_OWNER'
    ? 'ROLE_KEPSEK'
    : 'ROLE_KASIR';

  const prefix = sheetLabel ? `[Sheet ${sheetLabel}] ` : '';

  safeRows.forEach((row, index) => {
    const rowNum = index + 2; // header is row 1

    const fullName = String(
      row['Nama Lengkap'] ?? row['Nama_Lengkap'] ?? row['Nama'] ?? row['fullName'] ?? row['Name'] ?? ''
    ).trim();
    const rawUsername = String(
      row['Username Login'] ?? row['Username'] ?? row['Username / NISN'] ?? row['username'] ?? row['User'] ?? ''
    )
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_');
    const rawPassword = String(row['Password Akun'] ?? row['Password'] ?? row['password'] ?? '').trim();
    const rawAvatarUrl = String(
      row['Foto Profil URL'] ?? row['Foto Profil'] ?? row['Avatar URL'] ?? row['avatarUrl'] ?? ''
    ).trim();

    if (isPembeli) {
      const rawNisn = String(row['NISN'] ?? row['nisn'] ?? '').trim();
      const rawKelas = String(row['Kelas'] ?? row['kelas'] ?? row['Jurusan'] ?? '').trim();
      const rawBalance = row['Saldo Awal'] ?? row['Saldo_Awal'] ?? row['Saldo'] ?? row['balance'] ?? 0;

      if (!rawNisn) {
        errors.push(`${prefix}Baris ${rowNum}: Kolom NISN wajib diisi untuk akun Pembeli (Siswa).`);
        return;
      }
      if (!fullName) {
        errors.push(`${prefix}Baris ${rowNum}: Kolom Nama Lengkap wajib diisi.`);
        return;
      }

      const username = rawUsername || `siswa_${rawNisn}`;
      const password = rawPassword || 'SiswaPass2026!';
      if (password.length < 6) {
        errors.push(`${prefix}Baris ${rowNum} (@${username}): Password Akun minimal 6 karakter.`);
        return;
      }

      const initialBalance = Math.max(0, Number(String(rawBalance).replace(/[^0-9]/g, '')) || 0);

      validUsers.push({
        fullName,
        username,
        nisn: rawNisn,
        kelas: rawKelas || 'Umum',
        role: 'ROLE_PEMBELI',
        initialBalance,
        password,
        email: `${username}@siswa.smkn46jkt.sch.id`,
        spendingLimit: 50000,
        ...(rawAvatarUrl ? { avatarUrl: rawAvatarUrl } : {}),
      });
      return;
    }

    // Staff / Pimpinan roles: Kasir, Admin, Kepala Sekolah (tanpa NISN dan Saldo Awal)
    const rawJabatan = String(
      row['Jabatan / Unit Kerja'] ?? row['Jabatan'] ?? row['Unit Kerja'] ?? row['jabatan'] ?? row['Kelas'] ?? ''
    ).trim();

    if (!rawUsername) {
      errors.push(`${prefix}Baris ${rowNum}: Kolom Username Login wajib diisi.`);
      return;
    }
    if (!fullName) {
      errors.push(`${prefix}Baris ${rowNum}: Kolom Nama Lengkap wajib diisi.`);
      return;
    }

    const defaultJabatan =
      normalizedTargetRole === 'ROLE_KASIR'
        ? 'Staf Kasir Koperasi'
        : normalizedTargetRole === 'ROLE_ADMIN'
        ? 'Admin Koperasi'
        : 'Kepala SMKN 46 Jakarta';

    const password = rawPassword || 'Kop46Staff2026!';
    if (password.length < 6) {
      errors.push(`${prefix}Baris ${rowNum} (@${rawUsername}): Password Akun minimal 6 karakter.`);
      return;
    }

    validUsers.push({
      fullName,
      username: rawUsername,
      nisn: undefined,
      kelas: rawJabatan || defaultJabatan,
      role: normalizedTargetRole,
      initialBalance: 0,
      password,
      email: `${rawUsername}@smkn46jkt.sch.id`,
      spendingLimit: 0,
      ...(rawAvatarUrl ? { avatarUrl: rawAvatarUrl } : {}),
    });
  });

  return { validUsers, errors };
};

/**
 * Baca seluruh sheet Multi-Role (Pembeli, Kasir, Admin, Kepala Sekolah) dari 1 file Excel (.xlsx/.xls)
 */
export const parseMultiSheetUsersWorkbook = async (
  file: File
): Promise<MultiSheetUserImportResult> => {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer, { type: 'array' });

  const sheetNames = safeArray(workbook.SheetNames);
  if (sheetNames.length === 0) {
    throw new Error('File Excel tidak memiliki sheet data yang valid.');
  }

  const validUsers: UserImportRow[] = [];
  const errors: string[] = [];
  const processedSheets: string[] = [];
  const roleCounts: Record<ImportRoleKey, number> = {
    ROLE_PEMBELI: 0,
    ROLE_KASIR: 0,
    ROLE_ADMIN: 0,
    ROLE_KEPSEK: 0,
  };

  let recognizedRoleSheets = 0;

  for (const sheetName of sheetNames) {
    const mappedRole = mapSheetNameToRole(sheetName);
    if (!mappedRole) continue;

    recognizedRoleSheets++;
    const worksheet = workbook.Sheets[sheetName];
    if (!worksheet) continue;

    const rawRows = XLSX.utils.sheet_to_json<any>(worksheet, { raw: false, defval: '' });
    const nonBlankRows = safeArray(rawRows).filter(
      (r) => r && typeof r === 'object' && !isBlankSheetRow(r as Record<string, unknown>)
    );

    if (nonBlankRows.length === 0) {
      // Sheet sengaja dikosongkan Admin — lewati tanpa error
      continue;
    }

    processedSheets.push(sheetName);
    const { validUsers: sheetUsers, errors: sheetErrors } = parseUsersImportData(
      nonBlankRows,
      mappedRole,
      sheetName
    );

    if (sheetUsers.length > 0) {
      validUsers.push(...sheetUsers);
      roleCounts[mappedRole] += sheetUsers.length;
    }
    if (sheetErrors.length > 0) {
      errors.push(...sheetErrors);
    }
  }

  if (recognizedRoleSheets === 0) {
    errors.push(
      'Nama sheet tidak dikenali. Pastikan file Excel menggunakan nama sheet: Pembeli, Kasir, Admin, dan/atau Kepala Sekolah sesuai Template_Impor_Akun_Kop46.xlsx.'
    );
  }

  return { validUsers, roleCounts, processedSheets, errors };
};

const getPresetImageByCategory = (category: string, productName?: string): string => {
  return getSmartProductImage(productName, category);
};

/**
 * Validasi dan parse baris import produk sesuai struktur form Tambah Produk Baru
 */
export const parseProductsImportData = (
  rawRows: any[],
  existingCategories: string[] = []
): { validProducts: ProductImportRow[]; errors: string[]; newCategories: string[] } => {
  const validProducts: ProductImportRow[] = [];
  const errors: string[] = [];
  const newCategorySet = new Set<string>();

  const defaultCategories: ProductCategory[] = [
    'Seragam & Wearpack',
    'Atribut & Perlengkapan',
    'Buku & Modul Pembelajaran',
    'Alat Tulis Kantor (ATK)',
    'Konsumsi & Snack Koperasi',
  ];
  const knownCategories = Array.from(
    new Set([...defaultCategories, ...safeArray(existingCategories).map((c) => String(c || '').trim()).filter(Boolean)])
  );

  const safeRows = safeArray(rawRows).filter(
    (r) => r && typeof r === 'object' && !isBlankSheetRow(r as Record<string, unknown>)
  );

  safeRows.forEach((row, index) => {
    const rowNum = index + 2;

    const name = String(row['Nama Barang'] ?? row['Nama Produk'] ?? row['Nama'] ?? row['name'] ?? '').trim();
    const rawSku = String(
      row['Kode Barcode / SKU'] ?? row['Kode Barcode'] ?? row['SKU'] ?? row['Kode Barang'] ?? row['Kode'] ?? ''
    ).trim();
    const sku = rawSku || `KOP-${Math.floor(1000 + Math.random() * 9000)}`;
    const rawCat = String(row['Kategori Produk'] ?? row['Kategori'] ?? row['Category'] ?? '').trim();
    const rawBuy = row['Harga Beli (Rp)'] ?? row['Harga Beli'] ?? row['buyPrice'] ?? row['HPP'] ?? '';
    const rawSell = row['Harga Jual (Rp)'] ?? row['Harga Jual'] ?? row['sellPrice'] ?? row['Harga'] ?? '';
    const rawStock = row['Stok Saat Ini (Unit)'] ?? row['Stok'] ?? row['stock'] ?? row['Qty'] ?? '';
    const rawMin = row['Min. Stok (Unit)'] ?? row['Min Stok'] ?? row['minStock'] ?? '';
    const rawImageUrl = String(
      row['Foto / Gambar Produk (URL)'] ?? row['Foto Produk (URL)'] ?? row['Foto / Gambar Produk'] ?? row['URL Gambar'] ?? row['imageUrl'] ?? ''
    ).trim();
    const desc = String(
      row['Deskripsi Singkat Produk'] ?? row['Deskripsi'] ?? row['Keterangan'] ?? row['description'] ?? ''
    ).trim();

    if (!name) {
      errors.push(`Baris ${rowNum}: Nama Barang wajib diisi.`);
      return;
    }

    if (!rawCat) {
      errors.push(`Baris ${rowNum} (${name}): Kategori Produk wajib diisi.`);
      return;
    }

    const buyDigits = String(rawBuy).replace(/[^0-9]/g, '');
    const sellDigits = String(rawSell).replace(/[^0-9]/g, '');
    const stockDigits = String(rawStock).replace(/[^0-9]/g, '');

    if (!buyDigits) {
      errors.push(`Baris ${rowNum} (${name}): Harga Beli (Rp) wajib diisi angka.`);
      return;
    }
    if (!sellDigits) {
      errors.push(`Baris ${rowNum} (${name}): Harga Jual (Rp) wajib diisi angka.`);
      return;
    }
    if (!stockDigits) {
      errors.push(`Baris ${rowNum} (${name}): Stok Saat Ini (Unit) wajib diisi angka.`);
      return;
    }

    const buyPrice = Math.max(0, Number(buyDigits) || 0);
    const sellPrice = Math.max(0, Number(sellDigits) || 0);
    const stock = Math.max(0, Number(stockDigits) || 0);
    const minDigits = String(rawMin).replace(/[^0-9]/g, '');
    const minStock = minDigits ? Math.max(0, Number(minDigits)) : 5;

    // Match existing category (exact case-insensitive first), otherwise auto-create as new category
    const matchedKnown = knownCategories.find((c) => c.toLowerCase() === rawCat.toLowerCase());
    let category: ProductCategory = matchedKnown || rawCat;
    if (!matchedKnown) {
      newCategorySet.add(rawCat);
      knownCategories.push(rawCat);
    }

    const imageUrl =
      rawImageUrl && (rawImageUrl.startsWith('http://') || rawImageUrl.startsWith('https://') || rawImageUrl.startsWith('data:image/'))
        ? rawImageUrl
        : getPresetImageByCategory(category, name);

    validProducts.push({
      name,
      sku,
      category,
      buyPrice,
      sellPrice: sellPrice > 0 ? sellPrice : Math.round(buyPrice * 1.25),
      stock,
      minStock,
      description: desc || `Produk ${name} persediaan Koperasi SMKN 46.`,
      imageUrl,
      barcode: rawSku || `899${Math.floor(1000000 + Math.random() * 9000000)}`,
    });
  });

  return { validProducts, errors, newCategories: Array.from(newCategorySet) };
};

// -------------------------------------------------------------
// 3. EXPORTERS (EXCEL, CSV, PDF)
// -------------------------------------------------------------

/**
 * Ekspor Data Master User (Excel / CSV / PDF)
 */
export const exportUsers = async ({
  users,
  wallets,
  format,
  adminName = 'Administrator Kop46',
}: {
  users: User[];
  wallets: Record<string, Wallet>;
  format: 'xlsx' | 'csv' | 'pdf';
  adminName?: string;
}): Promise<string> => {
  const dateIso = new Date().toISOString().split('T')[0];
  const dateFormatted = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  if (format === 'pdf') {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Official KOP Surat SMKN 46 & Koperasi 46
    const titleY = await renderOfficialKopSuratPdf(doc, { pageWidth });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 58, 138);
    doc.text('DATA MASTER AKUN LINTAS ROLE & SALDO E-WALLET KOPERASI', pageWidth / 2, titleY, {
      align: 'center',
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Dicetak pada: ${dateFormatted} • Oleh: ${adminName}`, pageWidth / 2, titleY + 4.2, {
      align: 'center',
    });

    const safeUsersList = safeArray(users);
    const safeWalletMap = wallets ?? {};
    const tableRows = safeUsersList.map((u, i) => {
      const w = safeWalletMap[u.id];
      const balance = u.role === 'ROLE_PEMBELI' ? safeNonNegativeNumber(w?.balance, 0) : 0;
      const roleLabel =
        u.role === 'ROLE_KEPSEK' || u.role === 'ROLE_OWNER'
          ? 'Kepala Sekolah'
          : u.role === 'ROLE_ADMIN'
          ? 'Admin'
          : u.role === 'ROLE_KASIR'
          ? 'Kasir'
          : u.nisn
          ? 'Pembeli (Siswa)'
          : 'Pembeli';
      const nisnOrJabatan = u.role === 'ROLE_PEMBELI' ? (u.nisn || '-') : (u.kelas || '-');
      return [
        String(i + 1),
        u.fullName ?? '-',
        u.username ?? '-',
        roleLabel,
        nisnOrJabatan,
        u.kelas || '-',
        u.role === 'ROLE_PEMBELI' ? `Rp ${formatCurrency(balance)}` : '-',
        u.status === 'FROZEN' ? 'Dibekukan' : 'Aktif',
      ];
    });

    autoTable(doc, {
      startY: titleY + 8,
      margin: { left: 14, right: 14 },
      head: [['No', 'Nama Lengkap', 'Username', 'Role', 'NISN / Jabatan', 'Kelas / Unit', 'Saldo E-Wallet', 'Status']],
      body: tableRows,
      theme: 'striped',
      headStyles: {
        fillColor: [30, 27, 75],
        textColor: [255, 255, 255],
        fontSize: 7.5,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 7,
        cellPadding: 2,
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 50, fontStyle: 'bold' },
        2: { cellWidth: 30 },
        3: { cellWidth: 32, halign: 'center' },
        4: { cellWidth: 36 },
        5: { cellWidth: 38 },
        6: { cellWidth: 36, halign: 'right', fontStyle: 'bold' },
        7: { cellWidth: 25, halign: 'center' },
      },
    });

    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(6.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Koperasi SMKN 46 Jakarta • Master User Report • Halaman ${i} dari ${totalPages}`,
        14,
        pageHeight - 6
      );
    }

    const filename = `Data_User_Kop46_${dateIso}.pdf`;
    doc.save(filename);
    return filename;
  }

  // Excel or CSV
  const safeUsersList = safeArray(users);
  const safeWalletMap = wallets ?? {};
  const excelData = safeUsersList.map((u, i) => {
    const w = safeWalletMap[u.id];
    const balance = u.role === 'ROLE_PEMBELI' ? safeNonNegativeNumber(w?.balance, 0) : 0;
    const roleLabel =
      u.role === 'ROLE_KEPSEK' || u.role === 'ROLE_OWNER'
        ? 'Kepala Sekolah'
        : u.role === 'ROLE_ADMIN'
        ? 'Admin'
        : u.role === 'ROLE_KASIR'
        ? 'Kasir'
        : u.nisn
        ? 'Pembeli (Siswa)'
        : 'Pembeli';
    const nisnOrJabatan = u.role === 'ROLE_PEMBELI' ? (u.nisn || '-') : (u.kelas || '-');

    return {
      'No': i + 1,
      'Nama Lengkap': u.fullName,
      'Username': u.username,
      'Role': roleLabel,
      'NISN / Jabatan': nisnOrJabatan,
      'Kelas / Unit Kerja': u.kelas || '-',
      'Saldo E-Wallet (IDR)': balance,
      'Email': u.email || '-',
      'Status Akun': u.status === 'FROZEN' ? 'DIBEKUKAN' : 'AKTIF',
      'Terakhir Login': u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('id-ID') : 'Belum Pernah',
    };
  });

  const ws = XLSX.utils.json_to_sheet(excelData);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 28 },
    { wch: 18 },
    { wch: 18 },
    { wch: 24 },
    { wch: 26 },
    { wch: 22 },
    { wch: 28 },
    { wch: 14 },
    { wch: 22 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Master_User');

  const filename = `Data_User_Kop46_${dateIso}.${format}`;
  if (format === 'csv') {
    XLSX.writeFile(wb, filename, { bookType: 'csv' });
  } else {
    XLSX.writeFile(wb, filename, { bookType: 'xlsx' });
  }
  return filename;
};

/**
 * Ekspor Data Master User Lintas Role ke Microsoft Word (.docx) yang dapat diedit
 */
export const exportUsersToDocx = async ({
  users,
  wallets,
  adminName = 'Administrator Kop46',
}: {
  users: User[];
  wallets: Record<string, Wallet>;
  adminName?: string;
}): Promise<string> => {
  const dateIso = new Date().toISOString().split('T')[0];
  const dateFormatted = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const safeUsersList = safeArray(users);
  const safeWalletMap = wallets ?? {};

  const borderSpec = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: 'CBD5E1',
  };
  const cellBorders = {
    top: borderSpec,
    bottom: borderSpec,
    left: borderSpec,
    right: borderSpec,
  };

  const headerLabels = [
    { text: 'No', widthPct: 5, align: AlignmentType.CENTER },
    { text: 'Nama Lengkap', widthPct: 20, align: AlignmentType.LEFT },
    { text: 'Username', widthPct: 13, align: AlignmentType.LEFT },
    { text: 'Role', widthPct: 12, align: AlignmentType.CENTER },
    { text: 'NISN / Jabatan', widthPct: 16, align: AlignmentType.LEFT },
    { text: 'Kelas / Unit Kerja', widthPct: 14, align: AlignmentType.LEFT },
    { text: 'Saldo E-Wallet', widthPct: 12, align: AlignmentType.RIGHT },
    { text: 'Status', widthPct: 8, align: AlignmentType.CENTER },
  ];

  const headerRow = new TableRow({
    tableHeader: true,
    children: headerLabels.map(
      (col) =>
        new TableCell({
          width: { size: col.widthPct, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.CENTER,
          borders: cellBorders,
          shading: { fill: '1E1B4B', type: ShadingType.CLEAR, color: 'auto' },
          margins: { top: 100, bottom: 100, left: 100, right: 100 },
          children: [
            new Paragraph({
              alignment: col.align,
              children: [
                new TextRun({
                  text: col.text,
                  bold: true,
                  size: 18, // 9pt
                  color: 'FFFFFF',
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        })
    ),
  });

  let totalSaldoPembeli = 0;

  const dataRows = safeUsersList.map((u, idx) => {
    const w = safeWalletMap[u.id];
    const isPembeli = u.role === 'ROLE_PEMBELI' || u.role === 'ROLE_SISWA';
    const balance = isPembeli ? safeNonNegativeNumber(w?.balance, 0) : 0;
    totalSaldoPembeli += balance;

    const roleLabel =
      u.role === 'ROLE_KEPSEK' || u.role === 'ROLE_OWNER'
        ? 'Kepala Sekolah'
        : u.role === 'ROLE_ADMIN'
        ? 'Admin'
        : u.role === 'ROLE_KASIR'
        ? 'Kasir'
        : u.nisn
        ? 'Pembeli (Siswa)'
        : 'Pembeli';

    const nisnOrJabatan = isPembeli ? u.nisn || '-' : u.kelas || '-';
    const rowValues = [
      String(idx + 1),
      u.fullName || '-',
      `@${u.username || '-'}`,
      roleLabel,
      nisnOrJabatan,
      u.kelas || '-',
      isPembeli ? `Rp ${formatCurrency(balance)}` : '-',
      u.status === 'FROZEN' ? 'Dibekukan' : 'Aktif',
    ];

    const rowBg = idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';

    return new TableRow({
      children: rowValues.map((val, colIdx) => {
        const colSpec = headerLabels[colIdx];
        return new TableCell({
          width: { size: colSpec.widthPct, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.CENTER,
          borders: cellBorders,
          shading: { fill: rowBg, type: ShadingType.CLEAR, color: 'auto' },
          margins: { top: 80, bottom: 80, left: 100, right: 100 },
          children: [
            new Paragraph({
              alignment: colSpec.align,
              children: [
                new TextRun({
                  text: val,
                  bold: colIdx === 1 || colIdx === 6,
                  size: 18, // 9pt
                  color: colIdx === 7 && u.status === 'FROZEN' ? 'DC2626' : '1E293B',
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        });
      }),
    });
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: {
              top: 720,
              right: 720,
              bottom: 720,
              left: 720,
            },
          },
        },
        children: [
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: 'KOPERASI KONSUMEN SMKN 46 JAKARTA (KOP46)',
                bold: true,
                size: 28, // 14pt
                color: '1E1B4B',
                font: 'Calibri',
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: 'REKAPITULASI DATA AKUN LINTAS ROLE & SALDO E-WALLET',
                bold: true,
                size: 22, // 11pt
                color: '4338CA',
                font: 'Calibri',
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 220 },
            children: [
              new TextRun({
                text: `Dicetak pada: ${dateFormatted}  •  Oleh: ${adminName}  •  Total Akun: ${safeUsersList.length} Pengguna`,
                size: 18, // 9pt
                color: '64748B',
                font: 'Calibri',
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [headerRow, ...dataRows],
          }),
          new Paragraph({
            spacing: { before: 200 },
            children: [
              new TextRun({
                text: `Total Akumulasi Saldo E-Wallet Siswa/Pembeli: Rp ${formatCurrency(totalSaldoPembeli)}`,
                bold: true,
                size: 19,
                color: '047857',
                font: 'Calibri',
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = `Data_User_Kop46_${dateIso}.docx`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
};

/**
 * Ekspor Data Master Inventaris & Stok (Excel / CSV / PDF)
 */
export const exportInventory = async ({
  products,
  format,
  adminName = 'Administrator Kop46',
}: {
  products: Product[];
  format: 'xlsx' | 'csv' | 'pdf';
  adminName?: string;
}): Promise<string> => {
  const dateIso = new Date().toISOString().split('T')[0];
  const dateFormatted = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const safeProductsList = safeArray(products);
  const totalAssetValue = safeProductsList.reduce(
    (sum, p) => sum + safeNonNegativeNumber(p?.buyPrice) * safeNonNegativeNumber(p?.stock),
    0
  );
  const totalStockUnits = safeProductsList.reduce(
    (sum, p) => sum + safeNonNegativeNumber(p?.stock),
    0
  );
  const lowStockCount = safeProductsList.filter(
    (p) => safeNonNegativeNumber(p?.stock) <= safeNonNegativeNumber(p?.minStock) && safeNonNegativeNumber(p?.stock) > 0
  ).length;
  const outOfStockCount = safeProductsList.filter((p) => safeNonNegativeNumber(p?.stock) <= 0).length;

  if (format === 'pdf') {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Official KOP Surat SMKN 46 & Koperasi 46
    const titleY = await renderOfficialKopSuratPdf(doc, { pageWidth });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 58, 138);
    doc.text('LAPORAN MASTER INVENTARIS, STOK & VALUASI ASET BARANG', pageWidth / 2, titleY, {
      align: 'center',
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Tanggal: ${dateFormatted} • Oleh: ${adminName} • Total Komoditas: ${safeProductsList.length} SKU`,
      pageWidth / 2,
      titleY + 4.2,
      { align: 'center' }
    );

    // Summary mini cards
    const summaryBarY = titleY + 7;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, summaryBarY, pageWidth - 28, 10, 2, 2, 'F');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Total Unit Fisik: ${totalStockUnits} Unit   |   Produk Menipis: ${lowStockCount} SKU   |   Produk Habis: ${outOfStockCount} SKU   |   Total Aset HPP: Rp ${formatCurrency(totalAssetValue)}`,
      18,
      summaryBarY + 6.3
    );

    const tableRows = safeProductsList.map((p, i) => {
      const buyPrice = safeNonNegativeNumber(p?.buyPrice);
      const sellPrice = safeNonNegativeNumber(p?.sellPrice);
      const stock = safeNonNegativeNumber(p?.stock);
      const minStock = safeNonNegativeNumber(p?.minStock);
      const assetVal = buyPrice * stock;
      let statusStr = 'Aman';
      if (stock <= 0) statusStr = 'HABIS';
      else if (stock <= minStock) statusStr = 'Menipis';

      return [
        String(i + 1),
        p?.sku ?? '-',
        p?.name ?? '-',
        p?.category ?? '-',
        `Rp ${formatCurrency(buyPrice)}`,
        `Rp ${formatCurrency(sellPrice)}`,
        String(stock),
        String(minStock),
        statusStr,
        `Rp ${formatCurrency(assetVal)}`,
      ];
    });

    autoTable(doc, {
      startY: summaryBarY + 13,
      margin: { left: 14, right: 14 },
      head: [
        [
          'No',
          'SKU',
          'Nama Barang',
          'Kategori',
          'Harga Beli (HPP)',
          'Harga Jual',
          'Stok',
          'Min',
          'Status',
          'Total Nilai Aset',
        ],
      ],
      body: tableRows,
      theme: 'striped',
      headStyles: {
        fillColor: [30, 27, 75],
        textColor: [255, 255, 255],
        fontSize: 7.5,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 7,
        cellPadding: 2,
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 26 },
        2: { cellWidth: 60, fontStyle: 'bold' },
        3: { cellWidth: 42 },
        4: { cellWidth: 26, halign: 'right' },
        5: { cellWidth: 26, halign: 'right' },
        6: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
        7: { cellWidth: 12, halign: 'center' },
        8: { cellWidth: 18, halign: 'center' },
        9: { cellWidth: 35, halign: 'right', fontStyle: 'bold' },
      },
    });

    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(6.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Koperasi SMKN 46 Jakarta • Laporan Inventaris • Halaman ${i} dari ${totalPages}`,
        14,
        pageHeight - 6
      );
    }

    const filename = `Laporan_Stok_Kop46_${dateIso}.pdf`;
    doc.save(filename);
    return filename;
  }

  // Excel or CSV
  const excelData = safeProductsList.map((p, i) => {
    const buyPrice = safeNonNegativeNumber(p?.buyPrice);
    const sellPrice = safeNonNegativeNumber(p?.sellPrice);
    const stock = safeNonNegativeNumber(p?.stock);
    const minStock = safeNonNegativeNumber(p?.minStock);
    const assetVal = buyPrice * stock;
    let statusStr = 'AMAN';
    if (stock <= 0) statusStr = 'HABIS';
    else if (stock <= minStock) statusStr = 'MENIPIS';

    return {
      'No': i + 1,
      'SKU': p?.sku ?? '-',
      'Nama Barang': p?.name ?? '-',
      'Kategori': p?.category ?? '-',
      'Harga Beli (HPP)': buyPrice,
      'Harga Jual': sellPrice,
      'Stok Unit': stock,
      'Batas Min Stok': minStock,
      'Status Stok': statusStr,
      'Total Nilai Aset (IDR)': assetVal,
      'Deskripsi': p?.description || '',
    };
  });

  // Append Total Row in Excel
  excelData.push({
    'No': 999999 as any,
    'SKU': 'TOTAL',
    'Nama Barang': `TOTAL REKAPITULASI (${safeProductsList.length} SKU)`,
    'Kategori': '' as any,
    'Harga Beli (HPP)': 0 as any,
    'Harga Jual': 0 as any,
    'Stok Unit': totalStockUnits,
    'Batas Min Stok': 0 as any,
    'Status Stok': `${lowStockCount} Menipis, ${outOfStockCount} Habis`,
    'Total Nilai Aset (IDR)': totalAssetValue,
    'Deskripsi': '',
  });

  const ws = XLSX.utils.json_to_sheet(excelData);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 20 },
    { wch: 36 },
    { wch: 26 },
    { wch: 16 },
    { wch: 16 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 22 },
    { wch: 40 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Master_Stok_Inventaris');

  const filename = `Laporan_Stok_Kop46_${dateIso}.${format}`;
  if (format === 'csv') {
    XLSX.writeFile(wb, filename, { bookType: 'csv' });
  } else {
    XLSX.writeFile(wb, filename, { bookType: 'xlsx' });
  }
  return filename;
};

/**
 * Ekspor Data Keuangan & SHU (Excel / CSV)
 */
export const exportFinancialExcel = ({
  totalSalesRevenue,
  estimatedHPP,
  grossProfit,
  operationalExpense,
  netSHU,
  shuCadanganKoperasi,
  shuJasaAnggota,
  shuPengurusPegawai,
  shuDanaPendidikan,
  transactions,
  format = 'xlsx',
}: {
  totalSalesRevenue: number;
  estimatedHPP: number;
  grossProfit: number;
  operationalExpense: number;
  netSHU: number;
  shuCadanganKoperasi: number;
  shuJasaAnggota: number;
  shuPengurusPegawai: number;
  shuDanaPendidikan: number;
  transactions: Transaction[];
  format?: 'xlsx' | 'csv';
}): string => {
  const dateIso = new Date().toISOString().split('T')[0];

  const shuSheetData = [
    { 'No': 1, 'Pos Anggaran Keuangan Kop46': 'Total Omzet Penjualan (Kotor)', 'Porsi': '100%', 'Nominal (IDR)': totalSalesRevenue, 'Keterangan': 'Akumulasi POS Kasir & Pre-Order' },
    { 'No': 2, 'Pos Anggaran Keuangan Kop46': 'Harga Pokok Penjualan (HPP)', 'Porsi': '72%', 'Nominal (IDR)': estimatedHPP, 'Keterangan': 'Beban modal komoditas seragam & ATK' },
    { 'No': 3, 'Pos Anggaran Keuangan Kop46': 'Laba Kotor Operasional', 'Porsi': '28%', 'Nominal (IDR)': grossProfit, 'Keterangan': 'Omzet dikurangi HPP' },
    { 'No': 4, 'Pos Anggaran Keuangan Kop46': 'Beban Operasional Toko', 'Porsi': '-', 'Nominal (IDR)': operationalExpense, 'Keterangan': 'Listrik, kantong belanja, roll kasir' },
    { 'No': 5, 'Pos Anggaran Keuangan Kop46': 'Sisa Hasil Usaha (SHU) Bersih', 'Porsi': '100%', 'Nominal (IDR)': netSHU, 'Keterangan': 'Laba bersih siap dibagikan ke anggota' },
    { 'No': 6, 'Pos Anggaran Keuangan Kop46': '  - Dana Cadangan Koperasi', 'Porsi': '40%', 'Nominal (IDR)': shuCadanganKoperasi, 'Keterangan': 'Penguatan permodalan koperasi sekolah' },
    { 'No': 7, 'Pos Anggaran Keuangan Kop46': '  - Jasa Transaksi Anggota', 'Porsi': '40%', 'Nominal (IDR)': shuJasaAnggota, 'Keterangan': 'Dibagikan proporsional belanja anggota' },
    { 'No': 8, 'Pos Anggaran Keuangan Kop46': '  - Jasa Pengurus & Kasir', 'Porsi': '10%', 'Nominal (IDR)': shuPengurusPegawai, 'Keterangan': 'Insentif pembinaan tata kelola' },
    { 'No': 9, 'Pos Anggaran Keuangan Kop46': '  - Dana Pendidikan SMKN 46', 'Porsi': '10%', 'Nominal (IDR)': shuDanaPendidikan, 'Keterangan': 'Beasiswa siswa & sarana kejuruan' },
  ];

  const trxSheetData = safeArray(transactions).map((t, idx) => ({
    'No': idx + 1,
    'No Transaksi': t?.transactionNumber ?? '-',
    'Tanggal': new Date(t?.createdAt ?? Date.now()).toLocaleString('id-ID'),
    'Nama Pelanggan': t?.userName ?? '-',
    'Jenis Transaksi': t?.type ?? '-',
    'Metode Bayar': t?.paymentMethod ?? '-',
    'Nominal (IDR)': safeNonNegativeNumber(t?.amount),
    'Kasir': t?.cashierName || 'Sistem Mandiri',
    'Keterangan': t?.description ?? '-',
  }));

  const wb = XLSX.utils.book_new();

  const wsShu = XLSX.utils.json_to_sheet(shuSheetData);
  wsShu['!cols'] = [{ wch: 6 }, { wch: 38 }, { wch: 10 }, { wch: 18 }, { wch: 42 }];
  XLSX.utils.book_append_sheet(wb, wsShu, 'Rekapitulasi_SHU');

  if (format === 'xlsx') {
    const wsTrx = XLSX.utils.json_to_sheet(trxSheetData);
    wsTrx['!cols'] = [
      { wch: 6 },
      { wch: 20 },
      { wch: 22 },
      { wch: 28 },
      { wch: 16 },
      { wch: 14 },
      { wch: 18 },
      { wch: 22 },
      { wch: 36 },
    ];
    XLSX.utils.book_append_sheet(wb, wsTrx, 'Daftar_Transaksi_POS');
  }

  const filename = `Laporan_Keuangan_Kop46_${dateIso}.${format}`;
  if (format === 'csv') {
    XLSX.writeFile(wb, filename, { bookType: 'csv' });
  } else {
    XLSX.writeFile(wb, filename, { bookType: 'xlsx' });
  }
  return filename;
};

/**
 * Ekspor Excel Dinamis Khusus Role Kepala Sekolah (Owner) pada Laporan Akuntansi & Rekap SHU
 * Mengikuti tab laporan yang sedang aktif: shu | sales | inventory | topup
 */
export const exportKepsekReportExcel = ({
  reportType,
  totalSalesRevenue,
  estimatedHPP,
  grossProfit,
  operationalExpense,
  netSHU,
  shuCadanganKoperasi,
  shuJasaAnggota,
  shuPengurusPegawai,
  shuDanaPendidikan,
  transactions,
  orders = [],
  products = [],
  balanceLogs = [],
  users = [],
}: {
  reportType: 'shu' | 'sales' | 'inventory' | 'topup';
  totalSalesRevenue: number;
  estimatedHPP: number;
  grossProfit: number;
  operationalExpense: number;
  netSHU: number;
  shuCadanganKoperasi: number;
  shuJasaAnggota: number;
  shuPengurusPegawai: number;
  shuDanaPendidikan: number;
  transactions: Transaction[];
  orders?: Order[];
  products?: Product[];
  balanceLogs?: BalanceLog[];
  users?: User[];
}): string => {
  const wb = XLSX.utils.book_new();
  const printDate = new Date().toLocaleString('id-ID');

  if (reportType === 'shu') {
    const rows: (string | number)[][] = [
      ['REKAPITULASI SISA HASIL USAHA (SHU) KOPERASI SMKN 46 JAKARTA (KOP46)'],
      [`Tanggal Ekspor: ${printDate}`],
      [],
      ['A. RINCIAN LABA RUGI & SHU BERSIH'],
      ['No', 'Komponen Keuangan', 'Persentase', 'Nominal (IDR)', 'Keterangan'],
      [1, 'Omzet Penjualan Kotor', '100%', safeNonNegativeNumber(totalSalesRevenue), 'Akumulasi penjualan POS Kasir & Pre-Order'],
      [2, 'Harga Pokok Penjualan (HPP)', '72%', safeNonNegativeNumber(estimatedHPP), 'Estimasi modal pokok pengadaan barang'],
      [3, 'Laba Kotor Operasional', '28%', safeNonNegativeNumber(grossProfit), 'Omzet Penjualan dikurangi HPP'],
      [4, 'Beban Operasional Toko', '-', safeNonNegativeNumber(operationalExpense), 'Listrik, kemasan, kertas struk thermal & pemeliharaan'],
      [5, 'Sisa Hasil Usaha (SHU) Bersih', '100%', safeNonNegativeNumber(netSHU), 'Laba bersih siap didistribusikan ke anggota'],
      [],
      ['B. TABEL DISTRIBUSI ALOKASI SHU SESUAI AD/ART'],
      ['No', 'Pos Alokasi Dana SHU', 'Porsi', 'Nominal Alokasi (IDR)', 'Tujuan Penggunaan'],
      [1, 'Dana Cadangan Koperasi', '40%', safeNonNegativeNumber(shuCadanganKoperasi), 'Pengembangan modal kerja & pengadaan sarana koperasi'],
      [2, 'Jasa Anggota & Belanja Siswa', '40%', safeNonNegativeNumber(shuJasaAnggota), 'Dibagikan proporsional sesuai nominal transaksi belanja'],
      [3, 'Jasa Pengurus & Kasir', '10%', safeNonNegativeNumber(shuPengurusPegawai), 'Insentif pembinaan pengelolaan koperasi sekolah'],
      [4, 'Dana Pendidikan & Sosial SMKN 46', '10%', safeNonNegativeNumber(shuDanaPendidikan), 'Beasiswa siswa berprestasi & bantuan sarana kejuruan'],
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 6 }, { wch: 36 }, { wch: 14 }, { wch: 22 }, { wch: 52 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Rekapitulasi_SHU');

    const filename = 'Rekapitulasi_SHU_Kop46.xlsx';
    XLSX.writeFile(wb, filename, { bookType: 'xlsx' });
    return filename;
  }

  if (reportType === 'sales') {
    const safeOrders = safeArray(orders);
    const salesTransactions = safeArray(transactions).filter(
      (t) => t?.type === 'POS_PURCHASE' || t?.type === 'PRE_ORDER'
    );

    const header = [
      'No',
      'ID Transaksi',
      'Tanggal',
      'Pembeli',
      'Jenis Transaksi',
      'Item',
      'Nominal (IDR)',
      'Metode Bayar',
      'Kasir',
    ];

    const dataRows = salesTransactions.map((t, idx) => {
      const matchedOrder = safeOrders.find(
        (o) =>
          o?.orderCode === t?.referenceId ||
          `TRX-${o?.orderCode}` === t?.transactionNumber
      );
      const itemSummary =
        matchedOrder && safeArray(matchedOrder.items).length > 0
          ? matchedOrder.items
              .map((item) => `${item?.productName ?? 'Produk'} (${safeNonNegativeNumber(item?.quantity)}x)`)
              .join(', ')
          : t?.description || '-';

      return [
        idx + 1,
        t?.transactionNumber || t?.id || '-',
        new Date(t?.createdAt ?? Date.now()).toLocaleString('id-ID'),
        t?.userName || '-',
        t?.type === 'PRE_ORDER' ? 'Pre-Order' : 'Kasir POS',
        itemSummary,
        safeNonNegativeNumber(t?.amount),
        t?.paymentMethod || '-',
        t?.cashierName || 'Sistem Mandiri',
      ];
    });

    const totalSales = salesTransactions.reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0);
    const rows: (string | number)[][] = [
      ['LAPORAN TRANSAKSI PENJUALAN POS & PRE-ORDER KOP46'],
      [`Tanggal Ekspor: ${printDate} | Total Transaksi: ${salesTransactions.length}`],
      [],
      header,
      ...dataRows,
      [],
      ['', 'TOTAL PENJUALAN', '', '', '', '', totalSales, '', ''],
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 6 },
      { wch: 22 },
      { wch: 22 },
      { wch: 26 },
      { wch: 16 },
      { wch: 44 },
      { wch: 18 },
      { wch: 14 },
      { wch: 22 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Laporan_Penjualan');

    const filename = 'Laporan_Penjualan_Kop46.xlsx';
    XLSX.writeFile(wb, filename, { bookType: 'xlsx' });
    return filename;
  }

  if (reportType === 'inventory') {
    const safeProds = safeArray(products);
    const header = [
      'No',
      'SKU',
      'Nama Produk',
      'Kategori',
      'Sisa Stok',
      'Harga Modal / HPP (IDR)',
      'Harga Jual (IDR)',
      'Total Nilai Aset Stok (IDR)',
    ];

    let totalStockUnits = 0;
    let totalAssetValuation = 0;

    const dataRows = safeProds.map((p, idx) => {
      const stock = safeNonNegativeNumber(p?.stock);
      const buyPrice = safeNonNegativeNumber(p?.buyPrice);
      const sellPrice = safeNonNegativeNumber(p?.sellPrice);
      const assetValue = stock * buyPrice;
      totalStockUnits += stock;
      totalAssetValuation += assetValue;

      return [
        idx + 1,
        p?.sku || '-',
        p?.name || 'Produk Koperasi',
        p?.category || '-',
        stock,
        buyPrice,
        sellPrice,
        assetValue,
      ];
    });

    const rows: (string | number)[][] = [
      ['LAPORAN NILAI STOK & VALUASI ASET INVENTARIS KOP46'],
      [`Tanggal Ekspor: ${printDate} | Total SKU: ${safeProds.length}`],
      [],
      header,
      ...dataRows,
      [],
      ['', 'TOTAL KESELURUHAN', '', '', totalStockUnits, '', '', totalAssetValuation],
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 6 },
      { wch: 16 },
      { wch: 36 },
      { wch: 28 },
      { wch: 12 },
      { wch: 22 },
      { wch: 18 },
      { wch: 26 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Laporan_Stok_Aset');

    const filename = 'Laporan_Stok_Aset_Kop46.xlsx';
    XLSX.writeFile(wb, filename, { bookType: 'xlsx' });
    return filename;
  }

  // reportType === 'topup'
  const safeUsers = safeArray(users);
  const safeLogs = safeArray(balanceLogs);
  const recordedRefs = new Set(
    safeLogs.map((l) => l?.referenceId).filter((v): v is string => Boolean(v))
  );

  // Gabungkan semua balanceLogs (TOP_UP, PAYMENT, REFUND) + fallback transaksi TOP_UP/REFUND jika belum ada di balanceLogs
  const extraTrxLogs: BalanceLog[] = safeArray(transactions)
    .filter(
      (t) =>
        (t?.type === 'TOP_UP' || t?.type === 'REFUND') &&
        !recordedRefs.has(t?.transactionNumber) &&
        !recordedRefs.has(t?.referenceId)
    )
    .map((t) => ({
      id: t?.id || `TRX-${Date.now()}`,
      userId: t?.userId || '-',
      username: t?.username,
      userName: t?.userName,
      userNisn: t?.userNisn,
      userClass: t?.userClass,
      type: t?.type === 'REFUND' ? 'REFUND' : 'TOP_UP',
      amount: safeNonNegativeNumber(t?.amount),
      prevBalance: safeNonNegativeNumber(t?.previousBalance),
      afterBalance: safeNonNegativeNumber(t?.finalBalance),
      description: t?.description || '-',
      timestamp: t?.createdAt || new Date().toISOString(),
      cashierId: t?.cashierId,
      cashierName: t?.cashierName,
      referenceId: t?.transactionNumber || t?.referenceId,
    }));

  const combinedLogs = [...safeLogs, ...extraTrxLogs].sort(
    (a, b) => new Date(b?.timestamp || 0).getTime() - new Date(a?.timestamp || 0).getTime()
  );

  const header = [
    'No',
    'ID Mutasi',
    'Tanggal',
    'Nama Siswa / Pembeli',
    'NISN / Kelas',
    'Jenis Mutasi',
    'Nominal (IDR)',
    'Saldo Sebelum (IDR)',
    'Saldo Akhir (IDR)',
    'Referensi / Kasir',
    'Keterangan',
  ];

  const dataRows = combinedLogs.map((log, idx) => {
    const matchedUser = safeUsers.find(
      (u) => u?.id === log?.userId || (log?.username && u?.username === log.username)
    );
    const buyerName = log?.userName || matchedUser?.fullName || log?.username || log?.userId || '-';
    const nisnKelas =
      [log?.userNisn || matchedUser?.nisn, log?.userClass || matchedUser?.kelas]
        .filter(Boolean)
        .join(' / ') || '-';
    const typeLabel =
      log?.type === 'TOP_UP'
        ? 'Top-Up Masuk'
        : log?.type === 'PAYMENT'
        ? 'Belanja Saldo'
        : 'Refund Siswa';
    const refInfo = log?.cashierName
      ? `${log?.referenceId || '-'} (${log.cashierName})`
      : log?.referenceId || '-';

    return [
      idx + 1,
      log?.id || '-',
      new Date(log?.timestamp ?? Date.now()).toLocaleString('id-ID'),
      buyerName,
      nisnKelas,
      typeLabel,
      safeNonNegativeNumber(log?.amount),
      safeNonNegativeNumber(log?.prevBalance),
      safeNonNegativeNumber(log?.afterBalance),
      refInfo,
      log?.description || '-',
    ];
  });

  const totalTopUp = combinedLogs
    .filter((l) => l?.type === 'TOP_UP')
    .reduce((sum, l) => sum + safeNonNegativeNumber(l?.amount), 0);
  const totalPayment = combinedLogs
    .filter((l) => l?.type === 'PAYMENT')
    .reduce((sum, l) => sum + safeNonNegativeNumber(l?.amount), 0);
  const totalRefund = combinedLogs
    .filter((l) => l?.type === 'REFUND')
    .reduce((sum, l) => sum + safeNonNegativeNumber(l?.amount), 0);

  const rows: (string | number)[][] = [
    ['LAPORAN MUTASI TOP-UP, BELANJA SALDO & REFUND PEMBELI KOP46'],
    [`Tanggal Ekspor: ${printDate} | Total Entri Mutasi: ${combinedLogs.length}`],
    [],
    header,
    ...dataRows,
    [],
    ['', 'RINGKASAN MUTASI SALDO', '', '', '', 'Total Top-Up Masuk', totalTopUp, '', '', '', ''],
    ['', '', '', '', '', 'Total Belanja Saldo', totalPayment, '', '', '', ''],
    ['', '', '', '', '', 'Total Refund Siswa', totalRefund, '', '', '', ''],
  ];

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 22 },
    { wch: 22 },
    { wch: 26 },
    { wch: 20 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 26 },
    { wch: 40 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Laporan_TopUp_Saldo');

  const filename = 'Laporan_TopUp_Saldo_Kop46.xlsx';
  XLSX.writeFile(wb, filename, { bookType: 'xlsx' });
  return filename;
};
