-- ============================================================================
-- KOP46 - KOPERASI KONSUMEN SMKN 46 JAKARTA
-- MySQL Relational Schema & Initial Seeding (init.sql)
-- ============================================================================

-- 1. Tabel Pengguna (Hanya 1 Akun Admin Utama bawaan; akun lain dibuat oleh Admin)
CREATE TABLE IF NOT EXISTS users (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel E-Wallet Siswa/Pembeli (Relasi 1-to-1 ke users)
CREATE TABLE IF NOT EXISTS wallets (
  id VARCHAR(80) PRIMARY KEY,
  user_id VARCHAR(80) NOT NULL UNIQUE,
  balance BIGINT NOT NULL DEFAULT 0,
  daily_spent BIGINT NOT NULL DEFAULT 0,
  daily_limit BIGINT NOT NULL DEFAULT 500000,
  last_spent_date VARCHAR(20) NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_wallets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Kategori Produk
CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(80) PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  icon VARCHAR(32) NOT NULL DEFAULT '📦',
  color VARCHAR(40) NOT NULL DEFAULT 'blue',
  description TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel Produk & Inventaris
CREATE TABLE IF NOT EXISTS products (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel Pesanan Pre-Order & Tiket Pengambilan (QR Pass)
CREATE TABLE IF NOT EXISTS orders (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Tabel Transaksi Keuangan (POS, Pre-Order, Top-Up, Refund)
CREATE TABLE IF NOT EXISTS transactions (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Tabel Mutasi Saldo E-Wallet
CREATE TABLE IF NOT EXISTS balance_logs (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Tabel Audit Trail Sistem
CREATE TABLE IF NOT EXISTS audit_logs (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Tabel Pengaturan Aplikasi (Header Dinamis, Status Operasional, Banner)
CREATE TABLE IF NOT EXISTS app_settings (
  `key` VARCHAR(100) PRIMARY KEY,
  `value` JSON NOT NULL,
  updated_by VARCHAR(150) NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SEEDING 4 AKUN UTAMA KOP46 (TANPA KOTAK INFO DEMO DI UI)
-- Password di-hash menggunakan scrypt (format: scrypt:<salt>:<derived>)
-- ============================================================================
INSERT IGNORE INTO users (
  id, username, full_name, email, role, nisn, kelas, avatar_url,
  spending_limit, transaction_pin, status, password_hash, last_login_ip, last_login_at
) VALUES
(
  'usr_admin_01',
  'admin_kop46',
  'M. Rizky Ramadhan, S.Kom.',
  'admin@smkn46jkt.sch.id',
  'ROLE_ADMIN',
  NULL,
  NULL,
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
  50000,
  '201208',
  'ACTIVE',
  'scrypt:b0a88fbe7aaeb2cec7578b296eacff27:3a892887816de2d2a5724365f5ab39874004297adc5ad12259574e8daaa9d98e1bbc2f5d35d96c08d77d55064c8c08750fb4866c5340b2243e35ceb4a07a006a',
  '192.168.46.1',
  CURRENT_TIMESTAMP(3)
),
(
  'usr_kasir_01',
  'kasir_kop46',
  'Siti Nurhaliza, S.E',
  'siti.kasir@smkn46jkt.sch.id',
  'ROLE_KASIR',
  NULL,
  NULL,
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
  50000,
  '201208',
  'ACTIVE',
  'scrypt:12eb54304db4e2428343a419bf790d66:76f3543901c103298dfff58929a5d2f7e8c3e72049f4eab79b46dfc5ca0e3aac95d167c2d16714b9d8f735521386196df51ed7ca44006da701fe52ff58f39664',
  '192.168.46.15',
  CURRENT_TIMESTAMP(3)
),
(
  'usr_siswa_01',
  'siswa_arya',
  'Arya Pradana Putra',
  'arya.pradana@siswa.smkn46jkt.sch.id',
  'ROLE_PEMBELI',
  '20241001',
  'XII RPL 1 (Rekayasa Perangkat Lunak)',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
  50000,
  '201208',
  'ACTIVE',
  'scrypt:8c670459f4027576f034337c0358fc96:373b9eab7cbad80c50a2504b882d77548be0b239735e950bc5f23d820449b82f028ab095c7f5aedd87202d414f5e8530d292617b87eed9b6e7fbfaf86d80a940',
  '172.16.2.88',
  CURRENT_TIMESTAMP(3)
),
(
  'usr_kepsek_01',
  'kepsek_kop46',
  'Drs. H. Bambang Subagyo, M.Pd.',
  'bambang.kepsek@smkn46jkt.sch.id',
  'ROLE_KEPSEK',
  NULL,
  NULL,
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  50000,
  '201208',
  'ACTIVE',
  'scrypt:a2a730a470b9ce7e03af206def904208:7114c175d28fa69d9b1d832d20ce4051b7988f398b060359206f05e8c2c0563b1c0f1f56d3971fba699c26de5c9e4b75a8c44dd39cb78b4e432f3d4eadea69cb',
  '192.168.46.2',
  CURRENT_TIMESTAMP(3)
);

INSERT IGNORE INTO wallets (id, user_id, balance, daily_spent, daily_limit, last_spent_date, updated_at)
VALUES ('wal_01', 'usr_siswa_01', 150000, 0, 500000, CURDATE(), CURRENT_TIMESTAMP(3));

-- ============================================================================
-- SEEDING KATEGORI DEFAULT (5 Kategori Kop46)
-- ============================================================================
INSERT IGNORE INTO categories (id, name, icon, color, description, created_at) VALUES
  ('cat_001', 'Seragam & Wearpack', '👔', 'blue', 'Batik 46, Baju OSIS, Wearpack Praktik, Baju Pramuka', '2026-01-01 00:00:00.000'),
  ('cat_002', 'Atribut & Perlengkapan', '🎖️', 'amber', 'Dasi, Topi, Gesper Logo 46, Bet Lokasi', '2026-01-01 00:00:00.000'),
  ('cat_003', 'Buku & Modul Pembelajaran', '📚', 'purple', 'Buku Modul Kejuruan, Binder B5, LKS Kurikulum Merdeka', '2026-01-01 00:00:00.000'),
  ('cat_004', 'Alat Tulis Kantor (ATK)', '✏️', 'emerald', 'Pensil 2B, Correction Tape, Penggaris Set, Pulpen Gel', '2026-01-01 00:00:00.000'),
  ('cat_005', 'Konsumsi & Snack Koperasi', '🥪', 'rose', 'Makanan Ringan, Minuman Dingin, Roti & Air Mineral', '2026-01-01 00:00:00.000');

-- ============================================================================
-- SEEDING 23 PRODUK BAWAAN KOP46 SMKN 46 JAKARTA
-- ============================================================================
INSERT IGNORE INTO products (id, sku, name, category, buy_price, sell_price, stock, min_stock, image_url, description, barcode, is_popular) VALUES
  ('prod_001', 'SRG-BTK-46', 'Seragam Batik Resmi 46', 'Seragam & Wearpack', 100000, 125000, 150, 25, 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400&auto=format&fit=crop&q=80', 'Kemeja batik resmi identitas siswa SMKN 46 Jakarta bahan katun primisima adem.', '8991001001', 1),
  ('prod_002', 'SRG-WRP-46', 'Wearpack Praktik Kejuruan PPLG/AKL/BR', 'Seragam & Wearpack', 115000, 145000, 120, 20, 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=80', 'Baju kerja lapangan dan lab praktik kejuruan resmi siswa SMKN 46 bahan drill premium tebal dan nyaman.', '8991001002', 1),
  ('prod_003', 'SRG-OLG-46', 'Baju & Celana Olahraga (Satu Stel)', 'Seragam & Wearpack', 110000, 140000, 100, 20, 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=400&auto=format&fit=crop&q=80', 'Satu set kaos dry-fit dan celana training olahraga bertuliskan identitas SMKN 46 Jakarta.', '8991001003', 1),
  ('prod_004', 'SRG-ALM-46', 'Jas Almamater SMKN 46', 'Seragam & Wearpack', 140000, 175000, 80, 15, 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=400&auto=format&fit=crop&q=80', 'Jas almamater resmi SMKN 46 Jakarta dengan badge bordir emas identitas kebanggaan sekolah.', '8991001004', 1),
  ('prod_005', 'SRG-OSI-46', 'Baju OSIS Putih & Celana/Rok Abu-Abu', 'Seragam & Wearpack', 105000, 135000, 200, 30, 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=400&auto=format&fit=crop&q=80', 'Seragam harian nasional kemeja putih katun TC dan celana/rok abu-abu bahan famatex rapi.', '8991001005', 1),
  ('prod_006', 'SRG-PRM-46', 'Seragam Pramuka Lengkap', 'Seragam & Wearpack', 110000, 140000, 110, 20, 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=400&auto=format&fit=crop&q=80', 'Seragam pramuka penegak lengan pendek cokelat muda dan celana/rok cokelat tua standar Kwarnas.', '8991001006', 0),
  ('prod_007', 'ATB-DSI-46', 'Dasi Panjang Abu-Abu 46 / Dasi Pramuka', 'Atribut & Perlengkapan', 12000, 20000, 250, 40, 'https://images.unsplash.com/photo-1589756823695-278bc923f962?w=400&auto=format&fit=crop&q=80', 'Dasi panjang bordir logo SMKN 46 dan dasi/kacu pramuka penegak bahan halus.', '8991001007', 1),
  ('prod_008', 'ATB-GSP-46', 'Gesper Logam Logo 46', 'Atribut & Perlengkapan', 18000, 30000, 180, 30, 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=400&auto=format&fit=crop&q=80', 'Ikat pinggang nilon tebal hitam kepala logam timbul emboss logo resmi SMKN 46 Jakarta.', '8991001008', 1),
  ('prod_009', 'ATB-BET-46', 'Paket Bet Lokasi & OSIS 46', 'Atribut & Perlengkapan', 8000, 15000, 300, 50, 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=400&auto=format&fit=crop&q=80', 'Satu set badge bordir komputer: Bet Lokasi DKI Jakarta, Bet Sekolah SMKN 46, dan Lambang OSIS.', '8991001009', 1),
  ('prod_010', 'ATB-TPI-46', 'Topi Sekolah SMKN 46', 'Atribut & Perlengkapan', 15000, 25000, 200, 30, 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=400&auto=format&fit=crop&q=80', 'Topi upacara bendera bahan drill bordir logo SMKN 46 dan bagian belakang karet pas kepala.', '8991001010', 1),
  ('prod_011', 'ATB-KKS-46', 'Kaos Kaki Logo 46 (Hitam/Putih)', 'Atribut & Perlengkapan', 8000, 15000, 300, 50, 'https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?w=400&auto=format&fit=crop&q=80', 'Kaos kaki rajut spandex lembut tebal menyerap keringat dengan rajutan logo SMKN 46.', '8991001011', 1),
  ('prod_012', 'ATB-KRD-46', 'Kerudung Berlogo SMKN 46 (Putih OSIS, Cokelat Pramuka, Hitam)', 'Atribut & Perlengkapan', 22000, 32000, 45, 15, 'https://images.unsplash.com/photo-1585728748178-577629505238?w=400&auto=format&fit=crop&q=80', 'Jilbab segi empat voal premium dengan sablon logo SMKN 46 rapi dan tegak di dahi.', '8991001012', 1),
  ('prod_013', 'ATK-BND-B5', 'Binder B5 Kulit Kop46', 'Alat Tulis Kantor (ATK)', 28000, 38000, 90, 20, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80', 'Binder note ukuran B5 bahan cover kulit sintetis eksklusif grafir Kop46 dengan 26 ring besi.', '8991001013', 1),
  ('prod_014', 'ATK-TPX-COR', 'Correction Tape / Tipe-X Joyko Set', 'Alat Tulis Kantor (ATK)', 5500, 8000, 95, 25, 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=400&auto=format&fit=crop&q=80', 'Pita koreksi tipe-x kertas kering instan Joyko panjang 12 meter anti kusut.', '8991001014', 1),
  ('prod_015', 'ATK-PUL-GEL', 'Pulpen Gel Black/Blue', 'Alat Tulis Kantor (ATK)', 3000, 4500, 180, 40, 'https://images.unsplash.com/photo-1585336261026-407b1d1bc678?w=400&auto=format&fit=crop&q=80', 'Pulpen gel 0.5mm mata jarum anti macet dan cepat kering untuk catatan rapi.', '8991001015', 1),
  ('prod_016', 'ATK-DFO-PCK', 'Kertas Double Folio (1 Pack)', 'Alat Tulis Kantor (ATK)', 14000, 18000, 74, 20, 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=400&auto=format&fit=crop&q=80', '1 pack kertas double folio bergaris isi 50 lembar tebal standar untuk tugas dan ujian sekolah.', '8991001016', 1),
  ('prod_017', 'MDL-KEJ-46', 'Modul Pembelajaran Kejuruan 46', 'Buku & Modul Pembelajaran', 32000, 42000, 60, 15, 'https://images.unsplash.com/photo-1532012164546-f432f2e3777f?w=400&auto=format&fit=crop&q=80', 'Buku diktat modul praktikum kompetensi kejuruan kurikulum merdeka SMKN 46 Jakarta.', '8991001017', 1),
  ('prod_018', 'MDL-LKS-SEM', 'Buku LKS Semester', 'Buku & Modul Pembelajaran', 18000, 24000, 85, 20, 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=400&auto=format&fit=crop&q=80', 'Lembar kerja siswa (LKS) kumpulan ringkasan materi dan bank soal evaluasi semester.', '8991001018', 0),
  ('prod_019', 'MDL-PKL-JRN', 'Buku Jurnal PKL / Prakerin', 'Buku & Modul Pembelajaran', 20000, 28000, 50, 15, 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=400&auto=format&fit=crop&q=80', 'Buku laporan dan jurnal presensi kegiatan Praktik Kerja Lapangan (PKL) siswa SMKN 46.', '8991001019', 1),
  ('prod_020', 'SNK-AOKA-CKL', 'Roti Aoka Panggang Cokelat / Keju', 'Konsumsi & Snack Koperasi', 2500, 3500, 80, 20, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&auto=format&fit=crop&q=80', 'Roti panggang empuk lembut isi selai cokelat legit camilan favorit siswa.', '8991001020', 1),
  ('prod_021', 'SNK-MIN-LEM-600', 'Air Mineral Le Minerale 600ml', 'Konsumsi & Snack Koperasi', 2500, 4000, 120, 25, 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?w=400&auto=format&fit=crop&q=80', 'Air mineral pegunungan segar dingin atau suhu ruang untuk hidrasi aktif siswa.', '8991001021', 1),
  ('prod_022', 'SNK-TEH-KTK-200', 'Teh Kotak Sosro Melati 200ml', 'Konsumsi & Snack Koperasi', 3000, 4500, 90, 20, 'https://images.unsplash.com/photo-1556881286-fc6915169721?w=400&auto=format&fit=crop&q=80', 'Minuman teh melati asli siap minum kemasan kotak higienis dingin.', '8991001022', 1),
  ('prod_023', 'SNK-KRP-BLD-46', 'Keripik Singkong Pedas Manis Kop46', 'Konsumsi & Snack Koperasi', 4000, 6000, 65, 15, 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400&auto=format&fit=crop&q=80', 'Camilan keripik singkong renyah bumbu balado khas buatan mitra UMKM koperasi.', '8991001023', 0);

-- ============================================================================
-- SEEDING KONFIGURASI HEADER DINAMIS DEFAULT KOP46
-- ============================================================================
INSERT IGNORE INTO app_settings (`key`, `value`, updated_by, updated_at) VALUES (
  'header_config',
  JSON_OBJECT(
    'coopName', 'Kop46 - Koperasi SMKN 46 Jakarta',
    'slogan', 'Sistem Koperasi Sekolah Modern & Transparan',
    'logoUrl', '',
    'announcementText', '📢 Pengumuman: Pengambilan Baju Olahraga & Modul Pembelajaran Praktik Kejuruan dapat diambil di Loket Kasir!',
    'showAnnouncement', TRUE,
    'coopStatus', 'OPEN',
    'csWhatsapp', '6281234567890',
    'updatedBy', 'Sistem Administrator'
  ),
  'Sistem Administrator',
  CURRENT_TIMESTAMP(3)
);

-- 10. Tabel Tiket Pusat Bantuan (Komunikasi Bantuan Lintas Role)
CREATE TABLE IF NOT EXISTS support_tickets (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO support_tickets (
  id, ticket_code, sender_id, sender_username, sender_name, sender_role, sender_nisn, sender_class, target_role,
  category, subject, message, status, admin_reply, replied_by, replied_by_role, replied_at, resolved_at, created_at
) VALUES
(
  'tkt_seed_01',
  'TKT-20261126-001',
  'usr_siswa_01',
  'siswa_arya',
  'Arya Pradana Putra',
  'ROLE_PEMBELI',
  '20241001',
  'XII RPL 1 (Rekayasa Perangkat Lunak)',
  'ROLE_ADMIN',
  'Pre-Order & QR Pass',
  'Konfirmasi stok Wearpack Praktik ukuran L',
  'Permisi Admin, saya ingin memastikan apakah Wearpack Praktik Kejuruan ukuran L masih tersedia di gudang untuk diambil besok saat jam istirahat?',
  'WAITING',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  DATE_SUB(CURRENT_TIMESTAMP(3), INTERVAL 25 MINUTE)
),
(
  'tkt_seed_02',
  'TKT-20261126-002',
  'usr_kasir_01',
  'kasir_kop46',
  'Siti Nurhaliza, S.E',
  'ROLE_KASIR',
  NULL,
  NULL,
  'ROLE_ADMIN',
  'Stok & Operasional Kasir',
  'Permintaan penyesuaian stok Kerudung Putih 46',
  'Admin, stok fisik Kerudung Berlogo SMKN 46 di etalase loket tinggal 6 pcs karena banyak siswa kelas X yang membeli pagi ini. Mohon restok dari gudang utama.',
  'WAITING',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  DATE_SUB(CURRENT_TIMESTAMP(3), INTERVAL 2 HOUR)
),
(
  'tkt_seed_03',
  'TKT-20261126-003',
  'usr_kepsek_01',
  'kepsek_kop46',
  'Drs. H. Bambang Subagyo, M.Pd.',
  'ROLE_KEPSEK',
  NULL,
  NULL,
  'ROLE_ADMIN',
  'Laporan & Pengawasan',
  'Rekap laporan omzet bulanan koperasi',
  'Mohon pastikan seluruh transaksi top-up dan pre-order minggu ini sudah tersinkron sebelum rapat evaluasi manajemen hari Jumat.',
  'RESOLVED',
  'Siap Pak Kepala Sekolah, seluruh mutasi kasir, saldo e-wallet, dan audit ledger minggu ini sudah tersinkron rapi dan siap ditinjau pada dashboard Eksekutif Kepsek.',
  'M. Rizky Ramadhan, S.Kom.',
  'ROLE_ADMIN',
  DATE_SUB(CURRENT_TIMESTAMP(3), INTERVAL 4 HOUR),
  DATE_SUB(CURRENT_TIMESTAMP(3), INTERVAL 4 HOUR),
  DATE_SUB(CURRENT_TIMESTAMP(3), INTERVAL 5 HOUR)
),
(
  'tkt_seed_04',
  'TKT-20261126-004',
  'usr_admin_01',
  'admin_kop46',
  'M. Rizky Ramadhan, S.Kom.',
  'ROLE_ADMIN',
  NULL,
  NULL,
  'ROLE_KASIR',
  'Stok & Operasional Kasir',
  'Cek ulang loket pengambilan pesanan seragam pagi',
  'Bu Siti, mohon bantu cek antrean pengambilan QR Pass pesanan seragam Batik & Wearpack sebelum jam istirahat pertama dimulai.',
  'WAITING',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  DATE_SUB(CURRENT_TIMESTAMP(3), INTERVAL 45 MINUTE)
);

