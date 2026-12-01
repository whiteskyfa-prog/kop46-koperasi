import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  Crown,
  TrendingUp,
  Wallet,
  Package,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Check,
  Lock,
  Unlock,
  Banknote,
  Calendar,
  X,
  Award,
  Search,
  QrCode,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import confetti from 'canvas-confetti';
import { Product } from '../types';
import { SafeImage } from '../components/common/SafeImage';
import { Pagination } from '../components/common/Pagination';
import { renderOfficialKopSuratPdf } from '../utils/kopSuratLogo';
import { getLocalTodayDateStr } from '../utils/qrisDefaults';
import {
  formatCurrency,
  getCategoryDisplayEmoji,
  isPlainObject,
  runWithCooldown,
  safeArray,
  safeJsonParse,
  safeNonNegativeNumber,
  safeStorageSet,
} from '../utils/safeDataUtils';

export const ExecutiveKepsekDashboard: React.FC = () => {
  const {
    products,
    categories: appCategories,
    orders,
    transactions,
    cashierShifts,
    shiftSettlements,
    cashExpenses,
    addToast,
  } = useApp();
  const { currentUser } = useAuth();

  // 1. STATE APPROVAL LAPORAN SHU & PEMBUKUAN
  const [shuApproval, setShuApproval] = useState<{
    isLocked: boolean;
    approvedAt: string | null;
    approvedBy: string | null;
    notes: string;
  }>(() => {
    const defaultVal = {
      isLocked: false,
      approvedAt: null,
      approvedBy: null,
      notes: '',
    };
    try {
      const saved = localStorage.getItem('kop46_shu_approval');
      if (saved) {
        const parsed = safeJsonParse<any>(saved, null);
        if (isPlainObject(parsed)) {
          return {
            isLocked: Boolean(parsed.isLocked),
            approvedAt: typeof parsed.approvedAt === 'string' ? parsed.approvedAt : null,
            approvedBy: typeof parsed.approvedBy === 'string' ? parsed.approvedBy : null,
            notes: typeof parsed.notes === 'string' ? parsed.notes : '',
          };
        }
      }
    } catch {
      // safe fallback
    }
    return defaultVal;
  });

  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalNotesInput, setApprovalNotesInput] = useState(
    'Laporan pertanggungjawaban SHU & pembukuan operasional Kop46 telah diperiksa, diverifikasi, dan disetujui sesuai regulasi sekolah.'
  );
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isProcessingApproval, setIsProcessingApproval] = useState(false);

  // Cooperative Cash Book Monitoring State for Kepsek
  const [cashBookTab, setCashBookTab] = useState<'settlements' | 'expenses'>('settlements');
  const [cashBookSearch, setCashBookSearch] = useState('');

  // Real-Time Catalog & Stock Monitoring State
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<string>('All');
  const [catalogPage, setCatalogPage] = useState(1);
  const CATALOG_PAGE_SIZE = 10;

  // Save SHU approval to localStorage on change
  useEffect(() => {
    safeStorageSet('kop46_shu_approval', shuApproval);
  }, [shuApproval]);

  // =========================================================================
  // METRICS COMPUTATION (SINGLE SOURCE OF TRUTH REAL-TIME)
  // =========================================================================
  const safeProducts = safeArray<Product>(products);
  const safeCategories = safeArray(appCategories);
  const safeOrders = safeArray(orders);
  const safeTransactions = safeArray(transactions);
  const safeShifts = safeArray(cashierShifts);
  const safeSettlements = safeArray(shiftSettlements);
  const safeExpenses = safeArray(cashExpenses);
  const today = getLocalTodayDateStr();

  useEffect(() => {
    if (
      catalogCategory !== 'All' &&
      !safeCategories.some((c) => (c?.name || '').trim().toLowerCase() === catalogCategory.trim().toLowerCase())
    ) {
      setCatalogCategory('All');
    }
  }, [safeCategories, catalogCategory]);

  // A. Omzet Koperasi (Total Penjualan POS Kasir & Pre-Order)
  const salesTransactions = useMemo(
    () =>
      safeTransactions.filter(
        (t) => t?.type === 'POS_PURCHASE' || t?.type === 'PRE_ORDER'
      ),
    [safeTransactions]
  );

  const totalOmzet = useMemo(
    () => salesTransactions.reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0),
    [salesTransactions]
  );

  // B. Nilai Aset & Estimasi Laba
  const totalInventoryAssetValue = useMemo(
    () =>
      safeProducts.reduce(
        (sum, p) => sum + safeNonNegativeNumber(p?.stock) * safeNonNegativeNumber(p?.buyPrice),
        0
      ),
    [safeProducts]
  );

  const estimatedHPP = Math.round(totalOmzet * 0.72);
  const grossProfit = totalOmzet - estimatedHPP;
  const totalCashOutExpenses = useMemo(
    () => safeExpenses.reduce((sum, e) => sum + safeNonNegativeNumber(e?.amount), 0),
    [safeExpenses]
  );
  const operationalExpense = totalCashOutExpenses > 0 ? totalCashOutExpenses : 450000;
  const netSHU = Math.max(0, grossProfit - operationalExpense);

  // Alokasi Pembagian SHU Resmi
  const shuCadangan = Math.round(netSHU * 0.4);
  const shuJasaAnggota = Math.round(netSHU * 0.4);
  const shuPengurus = Math.round(netSHU * 0.1);
  const shuPendidikan = Math.round(netSHU * 0.1);

  // C. Buku Kas Koperasi Real-Time (Tunai vs QRIS vs Pengeluaran Bendahara)
  const cashRevenueTotal = useMemo(
    () =>
      salesTransactions
        .filter((t) => t?.paymentMethod === 'CASH')
        .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0),
    [salesTransactions]
  );
  const qrisRevenueTotal = useMemo(
    () =>
      salesTransactions
        .filter((t) => t?.paymentMethod === 'QRIS')
        .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0),
    [salesTransactions]
  );
  const cashOutFromCash = useMemo(
    () =>
      safeExpenses
        .filter((e) => e?.sourceAccount === 'CASH')
        .reduce((sum, e) => sum + safeNonNegativeNumber(e?.amount), 0),
    [safeExpenses]
  );
  const cashOutFromQris = useMemo(
    () =>
      safeExpenses
        .filter((e) => e?.sourceAccount === 'QRIS')
        .reduce((sum, e) => sum + safeNonNegativeNumber(e?.amount), 0),
    [safeExpenses]
  );
  const netCashBalance = Math.max(0, cashRevenueTotal - cashOutFromCash);
  const netQrisBalance = Math.max(0, qrisRevenueTotal - cashOutFromQris);
  const netCooperativeCashBalance = netCashBalance + netQrisBalance;

  // D. Transaksi Hari Ini
  const todayTransactions = useMemo(
    () => salesTransactions.filter((t) => (t?.createdAt ?? '').startsWith(today)),
    [salesTransactions, today]
  );
  const todaySalesRevenue = useMemo(
    () => todayTransactions.reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0),
    [todayTransactions]
  );
  const todayCashRevenue = useMemo(
    () =>
      todayTransactions
        .filter((t) => t?.paymentMethod === 'CASH')
        .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0),
    [todayTransactions]
  );
  const todayQrisRevenue = useMemo(
    () =>
      todayTransactions
        .filter((t) => t?.paymentMethod === 'QRIS')
        .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0),
    [todayTransactions]
  );

  // E. Monitoring Kasir: Metode Pembayaran & Antrean Bayar Loket
  const cashSalesCount = useMemo(
    () => salesTransactions.filter((t) => t?.paymentMethod === 'CASH').length,
    [salesTransactions]
  );
  const qrisSalesCount = useMemo(
    () => salesTransactions.filter((t) => t?.paymentMethod === 'QRIS').length,
    [salesTransactions]
  );
  const pendingCashOrderCount = useMemo(
    () => safeOrders.filter((o) => o?.status === 'PENDING_PAYMENT').length,
    [safeOrders]
  );
  const activeShiftNow = useMemo(
    () => safeShifts.find((s) => s?.status === 'ACTIVE') || null,
    [safeShifts]
  );

  // F. Monitoring Admin: Stok Barang
  const lowStockProducts = useMemo(
    () =>
      safeProducts.filter(
        (p) => safeNonNegativeNumber(p?.stock) <= safeNonNegativeNumber(p?.minStock) && safeNonNegativeNumber(p?.stock) > 0
      ),
    [safeProducts]
  );
  const outOfStockProducts = useMemo(
    () => safeProducts.filter((p) => safeNonNegativeNumber(p?.stock) <= 0),
    [safeProducts]
  );

  // G. Monitoring Siswa: Top Selling Items (Data real dari Orders)
  const soldQtyMap = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ord of safeOrders) {
      if (!ord || ord.status === 'CANCELLED') continue;
      for (const item of safeArray(ord.items)) {
        const pid = item?.productId;
        if (!pid) continue;
        counts[pid] = (counts[pid] || 0) + safeNonNegativeNumber(item?.quantity, 0);
      }
    }
    return counts;
  }, [safeOrders]);

  const topProducts = useMemo(() => {
    return [...safeProducts]
      .map((p) => ({
        id: p.id,
        sku: p.sku || '-',
        name: p?.name ?? 'Produk Koperasi',
        category: p?.category ?? '-',
        imageUrl: p?.imageUrl,
        unit: p?.unit || 'unit',
        price: safeNonNegativeNumber(p?.sellPrice),
        stock: safeNonNegativeNumber(p?.stock),
        soldCount: soldQtyMap[p.id] || 0,
      }))
      .sort((a, b) => {
        if (b.soldCount !== a.soldCount) return b.soldCount - a.soldCount;
        return a.name.localeCompare(b.name);
      })
      .slice(0, 5);
  }, [safeProducts, soldQtyMap]);

  const filteredCatalogProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return safeProducts.filter((p) => {
      const matchesCat =
        catalogCategory === 'All' ||
        (p?.category || '').trim().toLowerCase() === catalogCategory.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (p?.name || '').toLowerCase().includes(q) ||
        (p?.sku || '').toLowerCase().includes(q) ||
        (p?.category || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [safeProducts, catalogCategory, catalogSearch]);

  const totalCatalogPages = Math.max(1, Math.ceil(filteredCatalogProducts.length / CATALOG_PAGE_SIZE));
  const safeCatalogPage = Math.min(Math.max(1, catalogPage), totalCatalogPages);
  const paginatedCatalogProducts = filteredCatalogProducts.slice(
    (safeCatalogPage - 1) * CATALOG_PAGE_SIZE,
    safeCatalogPage * CATALOG_PAGE_SIZE
  );

  // Trend Pembayaran Tunai vs QRIS
  const weeklyRevenueData = [
    { day: 'Senin', tunai: 290000, qris: 190000 },
    { day: 'Selasa', tunai: 360000, qris: 260000 },
    { day: 'Rabu', tunai: 310000, qris: 200000 },
    { day: 'Kamis', tunai: 420000, qris: 320000 },
    { day: 'Jumat', tunai: 490000, qris: 400000 },
    { day: 'Sabtu', tunai: 190000, qris: 130000 },
    {
      day: 'Hari Ini',
      tunai: todayCashRevenue,
      qris: todayQrisRevenue,
    },
  ];

  const filteredSettlements = useMemo(
    () =>
      safeSettlements.filter((s) => {
        if (!cashBookSearch.trim()) return true;
        const q = cashBookSearch.toLowerCase();
        return (
          (s?.cashierName ?? '').toLowerCase().includes(q) ||
          (s?.receivedByTreasurerName ?? '').toLowerCase().includes(q) ||
          (s?.shiftDate ?? '').toLowerCase().includes(q) ||
          (s?.notes ?? '').toLowerCase().includes(q)
        );
      }),
    [safeSettlements, cashBookSearch]
  );

  const filteredExpenses = useMemo(
    () =>
      safeExpenses.filter((e) => {
        if (!cashBookSearch.trim()) return true;
        const q = cashBookSearch.toLowerCase();
        return (
          (e?.category ?? '').toLowerCase().includes(q) ||
          (e?.description ?? '').toLowerCase().includes(q) ||
          (e?.recordedByName ?? '').toLowerCase().includes(q) ||
          (e?.date ?? '').toLowerCase().includes(q)
        );
      }),
    [safeExpenses, cashBookSearch]
  );

  // Handler: Lock & Approve SHU
  const handleLockSHU = async () => {
    if (isProcessingApproval) return;
    await runWithCooldown(setIsProcessingApproval, () => {
      setShuApproval({
        isLocked: true,
        approvedAt: new Date().toISOString(),
        approvedBy: currentUser?.fullName || 'Drs. H. Bambang Subagyo, M.Pd.',
        notes: approvalNotesInput,
      });
      setShowApprovalModal(false);
      try {
        confetti({ particleCount: 90, spread: 90, origin: { y: 0.6 } });
      } catch (e) {
        console.error(e);
      }
      addToast({
        type: 'success',
        title: 'Laporan SHU Berhasil Disetujui & Dikunci',
        message: 'Status pembukuan resmi telah dikunci oleh Kepala SMKN 46 Jakarta.',
      });
    }, 550);
  };

  const handleUnlockSHU = async () => {
    if (isProcessingApproval) return;
    await runWithCooldown(setIsProcessingApproval, () => {
      setShuApproval({
        isLocked: false,
        approvedAt: null,
        approvedBy: null,
        notes: '',
      });
      addToast({
        type: 'info',
        title: 'Kunci Laporan Dibuka',
        message: 'Status pembukuan bulanan dibuka kembali untuk evaluasi tim pembina/admin.',
      });
    }, 550);
  };

  // =========================================================================
  // FUNCTION: CETAK LAPORAN EKSEKUTIF RESMI (PDF)
  // =========================================================================
  const handleDownloadExecutivePdf = async () => {
    if (isGeneratingPdf) return;
    try {
      setIsGeneratingPdf(true);

      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const now = new Date();
      const dateFormatted = now.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      // 1. KOP SURAT RESMI SMKN 46 JAKARTA & KOPERASI 46
      const titleY = await renderOfficialKopSuratPdf(doc, {
        pageWidth,
        unitLine: 'UNIT USAHA OTONOM: KOPERASI SEKOLAH SISWA & GURU (KOPERASI 46)',
      });

      // 2. DOCUMENT TITLE
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30, 58, 138);
      doc.text('LAPORAN PERTANGGUNGJAWABAN EKSEKUTIF KOPERASI SEKOLAH (KOP46)', pageWidth / 2, titleY, {
        align: 'center',
      });
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(`Periode Tahun Buku 2026 • Dokumen Resmi Pengawasan Kepala Sekolah`, pageWidth / 2, titleY + 4.5, {
        align: 'center',
      });

      // Status Badge
      const statusText = shuApproval.isLocked
        ? '[ STATUS: RESMI DISETUJUI & DIKUNCI OLEH KEPALA SEKOLAH ]'
        : '[ STATUS: DRAF EVALUASI BULANAN ]';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(shuApproval.isLocked ? 16 : 217, shuApproval.isLocked ? 185 : 119, shuApproval.isLocked ? 129 : 6);
      doc.text(statusText, pageWidth / 2, titleY + 9, { align: 'center' });

      // 3. EXECUTIVE SUMMARY METRICS TABLE
      autoTable(doc, {
        startY: titleY + 13,
        margin: { left: 14, right: 14 },
        theme: 'grid',
        headStyles: {
          fillColor: [30, 58, 138],
          textColor: [255, 255, 255],
          fontSize: 8.5,
          fontStyle: 'bold',
        },
        head: [['Indikator Kinerja Utama (KPI)', 'Nominal / Nilai Real-Time', 'Keterangan Kepatuhan']],
        body: [
          ['Total Omzet Penjualan Koperasi', `Rp ${formatCurrency(totalOmzet)}`, 'Akumulasi Penjualan Kasir POS & Pre-Order Siswa'],
          ['Estimasi Harga Pokok Penjualan (HPP)', `Rp ${formatCurrency(estimatedHPP)}`, '72% Nilai Pokok Perolehan Barang dari Supplier'],
          ['Laba Kotor Operasional (Gross Profit)', `Rp ${formatCurrency(grossProfit)}`, 'Margin Kotor Sebelum Biaya Beban'],
          ['Beban Operasional & Pemeliharaan', `Rp ${formatCurrency(operationalExpense)}`, `${safeExpenses.length} Pengeluaran Tercatat Bendahara`],
          ['Sisa Hasil Usaha (SHU) Bersih', `Rp ${formatCurrency(netSHU)}`, 'Laba Bersih Siap Distribusi ke Seluruh Anggota'],
          ['Nilai Total Aset Inventaris Gudang', `Rp ${formatCurrency(totalInventoryAssetValue)}`, `${safeProducts.length} SKU Barang Aktif di ${safeCategories.length} Kategori`],
          ['Sisa Saldo Kas Koperasi (Tunai + QRIS)', `Rp ${formatCurrency(netCooperativeCashBalance)}`, `Kas Tunai: Rp ${formatCurrency(netCashBalance)} | QRIS: Rp ${formatCurrency(netQrisBalance)}`],
          ['Total Transaksi Hari Ini', `${todayTransactions.length} Transaksi`, `Tunai: Rp ${formatCurrency(todayCashRevenue)} | QRIS: Rp ${formatCurrency(todayQrisRevenue)}`],
        ],
        bodyStyles: { fontSize: 7.5, textColor: [15, 23, 42] },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 70 },
          1: { fontStyle: 'bold', halign: 'right', cellWidth: 45 },
          2: { cellWidth: 67 },
        },
      });

      // 4. DISTRIBUSI ALOKASI SHU
      const currentFinalY = (doc as any).lastAutoTable.finalY + 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(30, 58, 138);
      doc.text('I. Rincian Alokasi Distribusi Sisa Hasil Usaha (SHU)', 14, currentFinalY);

      autoTable(doc, {
        startY: currentFinalY + 2,
        margin: { left: 14, right: 14 },
        theme: 'striped',
        headStyles: {
          fillColor: [245, 158, 11],
          textColor: [15, 23, 42],
          fontSize: 8,
          fontStyle: 'bold',
        },
        head: [['Pos Alokasi Anggaran', 'Persentase', 'Nominal Alokasi (Rp)', 'Tujuan Penggunaan']],
        body: [
          ['Cadangan Modal Koperasi', '40%', `Rp ${formatCurrency(shuCadangan)}`, 'Penguatan Modal Kerja & Restock Komoditas'],
          ['Jasa Anggota (Belanja & Simpanan)', '40%', `Rp ${formatCurrency(shuJasaAnggota)}`, 'Pembagian Dividen kepada Siswa & Guru'],
          ['Jasa Pengurus & Pengelola Kasir', '10%', `Rp ${formatCurrency(shuPengurus)}`, 'Insentif dan Operasional Pengurus Koperasi'],
          ['Dana Sosial & Pendidikan SMKN 46', '10%', `Rp ${formatCurrency(shuPendidikan)}`, 'Beasiswa Siswa Kurang Mampu & Kegiatan Sekolah'],
        ],
        bodyStyles: { fontSize: 7.5, textColor: [15, 23, 42] },
        columnStyles: {
          0: { fontStyle: 'bold' },
          1: { halign: 'center' },
          2: { fontStyle: 'bold', halign: 'right' },
        },
      });

      // 5. TOP SELLING PRODUCTS
      const topSellingY = (doc as any).lastAutoTable.finalY + 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(30, 58, 138);
      doc.text('II. Komoditas Paling Laris Dibeli Siswa (Top Selling Items)', 14, topSellingY);

      autoTable(doc, {
        startY: topSellingY + 2,
        margin: { left: 14, right: 14 },
        theme: 'grid',
        headStyles: {
          fillColor: [51, 65, 85],
          textColor: [255, 255, 255],
          fontSize: 8,
        },
        head: [['No', 'SKU', 'Nama Komoditas / Barang', 'Kategori', 'Harga Jual', 'Stok Gudang']],
        body: topProducts.map((tp, idx) => [
          idx + 1,
          tp.sku,
          tp.name,
          tp.category,
          `Rp ${formatCurrency(tp.price)}`,
          `${tp.stock} ${tp.unit}`,
        ]),
        bodyStyles: { fontSize: 7.5 },
      });

      // 6. CATATAN KEPALA SEKOLAH & TANDA TANGAN
      const signatureY = (doc as any).lastAutoTable.finalY + 8;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text('Catatan Arahan Kepala Sekolah:', 14, signatureY);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      const noteText =
        shuApproval.notes ||
        'Pertahankan transparansi single-source of truth digital. Tingkatkan stok seragam dan ATK menjelang tahun ajaran baru.';
      doc.text(`"${noteText}"`, 14, signatureY + 4, { maxWidth: pageWidth - 28 });

      // Signatures Area
      const signBaseY = signatureY + 14;
      // Kiri: Ketua Pengurus Koperasi
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text('Mengetahui / Memeriksa,', 20, signBaseY);
      doc.text('Ketua Pengurus Kop46 Jakarta,', 20, signBaseY + 4);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text('( M. Rizky Ramadhan, S.Kom. )', 20, signBaseY + 22);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('NIP. 19850312 201001 1 018', 20, signBaseY + 26);

      // Kanan: Kepala SMKN 46 Jakarta (Executive Owner)
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`Jakarta, ${dateFormatted}`, pageWidth - 20, signBaseY, { align: 'right' });
      doc.text('Menyetujui & Mengesahkan,', pageWidth - 20, signBaseY + 4, { align: 'right' });
      doc.text('Kepala SMKN 46 Jakarta (Owner),', pageWidth - 20, signBaseY + 8, { align: 'right' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 58, 138); // Navy Bold
      doc.text('( Drs. H. Bambang Subagyo, M.Pd. )', pageWidth - 20, signBaseY + 22, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('NIP. 19680815 199412 1 002', pageWidth - 20, signBaseY + 26, { align: 'right' });

      // Stempel Digital Mark
      doc.setDrawColor(245, 158, 11);
      doc.roundedRect(pageWidth - 75, signBaseY + 11, 28, 10, 1.5, 1.5);
      doc.setTextColor(245, 158, 11);
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'bold');
      doc.text('TERVERIFIKASI DIGITAL', pageWidth - 61, signBaseY + 15, { align: 'center' });
      doc.setFontSize(5.5);
      doc.text('KEPALA SEKOLAH', pageWidth - 61, signBaseY + 18.5, { align: 'center' });

      // Footer
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Dokumen Eksekutif Resmi Koperasi SMKN 46 Jakarta (Kop46) • Dicetak ${new Date().toLocaleTimeString('id-ID')} WIB`,
        14,
        pageHeight - 6
      );

      doc.save(`Laporan_Eksekutif_Kepsek_Kop46_${now.toISOString().split('T')[0]}.pdf`);
      addToast({
        type: 'success',
        title: 'Laporan PDF Berhasil Diunduh',
        message: 'Laporan Eksekutif Pertanggungjawaban Resmi SMKN 46 siap untuk rapat sekolah.',
      });
    } catch (e) {
      console.error(e);
      addToast({
        type: 'error',
        title: 'Gagal Mencetak PDF',
        message: 'Terjadi kendala teknis saat mengompilasi laporan PDF.',
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-6 w-full min-w-0 animate-in fade-in duration-300 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* =========================================================================
          EXECUTIVE HERO HEADER - ROYAL SAPPHIRE & EMERALD GOLD
      ========================================================================= */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-blue-950 via-slate-900 to-indigo-950 border border-blue-900/60 shadow-2xl p-6 sm:p-8 text-white w-full min-w-0">
        {/* Glow Effects */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 left-1/3 w-80 h-80 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 min-w-0">
          <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-linear-to-br from-amber-400 via-amber-500 to-amber-700 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-amber-500/30 shrink-0 ring-4 ring-amber-400/20">
              <Crown className="w-9 h-9 sm:w-11 sm:h-11 fill-amber-950 text-amber-950" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-400 text-slate-950 shadow-xs whitespace-nowrap shrink-0">
                  Kepala Sekolah • Pembina Koperasi
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold bg-blue-900/80 text-blue-200 border border-blue-700 whitespace-nowrap shrink-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span>Data Terkini</span>
                </span>
                {shuApproval.isLocked && (
                  <span className="px-3 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 flex items-center gap-1 whitespace-nowrap shrink-0">
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>Laporan SHU Dikunci</span>
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-2 break-words">
                Drs. H. Bambang Subagyo, M.Pd.
              </h1>
              <p className="text-xs sm:text-sm text-amber-200 font-semibold mt-1">
                Selamat datang kembali, {currentUser?.fullName || 'Bapak Kepala Sekolah'}! 👋 Pantau perkembangan Koperasi SMKN 46 hari ini dengan mudah.
              </p>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                Kepala SMKN 46 Jakarta • Pengawasan operasional <strong>Admin</strong>,{' '}
                <strong>Kasir</strong>, dan <strong>Pembeli</strong> secara terpadu dan transparan.
              </p>
            </div>
          </div>

          {/* Executive Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadExecutivePdf}
              disabled={isGeneratingPdf}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-linear-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-amber-500/25 transition active:scale-95 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 text-slate-950 shrink-0" />
              <span>{isGeneratingPdf ? 'Membuat PDF...' : 'Cetak Laporan Eksekutif (PDF)'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          SECTION A: 4 KARTU METRIK EKSEKUTIF REAL-TIME
      ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 w-full min-w-0">
        {/* Card 1: Total Omzet Koperasi */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between hover:shadow-md transition min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Total Omzet Koperasi
            </span>
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          <div className="my-3">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight truncate">
              Rp {formatCurrency(totalOmzet)}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                {salesTransactions.length} Transaksi Terproses
              </span>
            </p>
          </div>

          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Kasir POS & Pre-Order</span>
            <span className="font-bold text-blue-600 dark:text-blue-400">Akumulatif</span>
          </div>
        </div>

        {/* Card 2: Est. Laba Bersih & Aset Inventaris */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between hover:shadow-md transition min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Est. Laba & Aset Gudang
            </span>
            <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0">
              <Banknote className="w-5 h-5" />
            </div>
          </div>

          <div className="my-3">
            <div className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 tracking-tight truncate">
              Rp {formatCurrency(netSHU)}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Nilai Aset Stok: <strong className="text-slate-800 dark:text-slate-200">Rp {formatCurrency(totalInventoryAssetValue)}</strong>
            </p>
          </div>

          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Margin Bersih SHU</span>
            <span className="font-bold text-amber-600">Terbuka untuk Anggota</span>
          </div>
        </div>

        {/* Card 3: Sisa Saldo Kas Koperasi */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between hover:shadow-md transition min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Sisa Saldo Kas Koperasi
            </span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
          </div>

          <div className="my-3">
            <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight truncate">
              Rp {formatCurrency(netCooperativeCashBalance)}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Tunai: <strong className="text-slate-800 dark:text-slate-200">Rp {formatCurrency(netCashBalance)}</strong> • QRIS: <strong className="text-sky-600 dark:text-sky-400">Rp {formatCurrency(netQrisBalance)}</strong>
            </p>
          </div>

          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Kas Bersih Real-Time</span>
            <span className="font-bold text-emerald-600">Tunai + QRIS - Keluar</span>
          </div>
        </div>

        {/* Card 4: Transaksi Hari Ini */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between hover:shadow-md transition min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Aktivitas Hari Ini
            </span>
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
          </div>

          <div className="my-3">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {todayTransactions.length}{' '}
              <span className="text-base font-semibold text-slate-400">Trx</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Omzet Harian: <strong className="text-slate-800 dark:text-slate-200">Rp {formatCurrency(todaySalesRevenue)}</strong>
            </p>
          </div>

          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 gap-2">
            <span>Tunai / QRIS Hari Ini:</span>
            <span className="font-bold text-slate-700 dark:text-slate-300 truncate">
              Rp {formatCurrency(todayCashRevenue)} / Rp {formatCurrency(todayQrisRevenue)}
            </span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          SECTION B: RINGKASAN AKTIVITAS 3 ROLE TERHUBUNG (MONITORING LINTAS ROLE)
      ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Monitoring 1: Kasir Koperasi */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-xs">
                🏪
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Monitoring Operasional Kasir
                </h3>
                <p className="text-[11px] text-slate-400">Loket POS, Pre-Order & Buku Kas Tunai/QRIS</p>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                activeShiftNow
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
              }`}
            >
              {activeShiftNow
                ? `Shift: ${(activeShiftNow.cashierName || 'Kasir').split(' ')[0]}`
                : 'Loket Tutup'}
            </span>
          </div>

          {/* Area Chart: Tren Pemasukan Tunai vs QRIS */}
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyRevenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorKepsekTunai" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="colorKepsekQris" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 9 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  formatter={(value: any, name: any) => [
                    `Rp ${formatCurrency(value)}`,
                    name === 'tunai' ? 'Tunai (Cash)' : 'QRIS Koperasi',
                  ]}
                  contentStyle={{ borderRadius: '12px', fontSize: '11px' }}
                />
                <Area type="monotone" dataKey="tunai" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorKepsekTunai)" />
                <Area type="monotone" dataKey="qris" stroke="#0284c7" strokeWidth={2.5} fillOpacity={1} fill="url(#colorKepsekQris)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Breakdown Metode Pembayaran */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
              <p className="text-[10px] text-slate-400">Tunai (Cash)</p>
              <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {cashSalesCount} Trx
              </p>
            </div>
            <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
              <p className="text-[10px] text-slate-400">QRIS Koperasi</p>
              <p className="text-xs font-extrabold text-sky-600 dark:text-sky-400 mt-0.5">
                {qrisSalesCount} Trx
              </p>
            </div>
            <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
              <p className="text-[10px] text-slate-400">Antre Bayar Loket</p>
              <p className="text-xs font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                {pendingCashOrderCount} PO
              </p>
            </div>
          </div>
        </div>

        {/* Monitoring 2: Admin Gudang & Stok */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-xs">
                📦
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Monitoring Inventaris Admin
                </h3>
                <p className="text-[11px] text-slate-400">{safeCategories.length} Kategori Komoditas Resmi Kop46</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-400">Total Komoditas Terdaftar</p>
                <p className="text-base font-extrabold text-slate-900 dark:text-white">
                  {safeProducts.length} SKU Barang
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-xl text-xs font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                Lengkap 100%
              </span>
            </div>

            {/* Alert Stok Menipis & Habis */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">Stok Menipis</span>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                </div>
                <div className="text-xl font-extrabold text-amber-700 dark:text-amber-400 mt-1">
                  {lowStockProducts.length} <span className="text-xs font-normal">Barang</span>
                </div>
                <p className="text-[10px] text-amber-600 mt-0.5">Perlu Reorder</p>
              </div>

              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-rose-800 dark:text-rose-300">Stok Habis</span>
                  <X className="w-3.5 h-3.5 text-rose-600" />
                </div>
                <div className="text-xl font-extrabold text-rose-700 dark:text-rose-400 mt-1">
                  {outOfStockProducts.length} <span className="text-xs font-normal">Barang</span>
                </div>
                <p className="text-[10px] text-rose-600 mt-0.5">Segera Restock</p>
              </div>
            </div>

            {/* Item Menipis Preview */}
            {lowStockProducts.length > 0 && (
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 text-xs">
                <p className="text-[11px] font-semibold text-slate-400 mb-1.5">Daftar Reorder Gudang:</p>
                <div className="space-y-1.5">
                  {lowStockProducts.slice(0, 3).map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-700 dark:text-slate-300 truncate">
                        {item.name} <span className="text-[10px] font-mono text-slate-400">({item.sku})</span>
                      </span>
                      <span className="font-bold text-amber-600 shrink-0">
                        Sisa: {item.stock} {item.unit || 'unit'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Monitoring 3: Siswa / Pembeli (Top Selling) */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-xs">
                🎓
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Perilaku Belanja Siswa
                </h3>
                <p className="text-[11px] text-slate-400">Komoditas Terlaris & Stok Aktual</p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200">
              Kop46 Siswa
            </span>
          </div>

          <div className="space-y-2.5">
            {topProducts.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-700 shrink-0">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      type="product"
                      productName={item.name}
                      productCategory={item.category}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      {item.name}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      <span className="font-mono">{item.sku}</span> • {item.category}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-xs font-black text-slate-900 dark:text-white">
                    Rp {formatCurrency(item.price)}
                  </p>
                  <span className="text-[9.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {item.soldCount} terjual • Stok {item.stock} {item.unit}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* =========================================================================
          SECTION B2: MONITORING KATALOG & STOK BARANG REAL-TIME (SINGLE SOURCE OF TRUTH)
      ========================================================================= */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 mb-2">
              <Package className="w-3.5 h-3.5" />
              <span>Data Utama Katalog Produk</span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
              📦 Pantauan Katalog Barang &amp; Stok Gudang
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Data foto, nama barang, kode SKU, kategori, harga, dan sisa stok terhubung langsung dengan catatan inventaris Admin, Kasir POS, dan Katalog Pembeli.
            </p>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold shrink-0">
            Total SKU Aktif:{' '}
            <strong className="text-slate-900 dark:text-white">{safeProducts.length} Produk</strong>
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={catalogSearch}
              onChange={(e) => {
                setCatalogSearch(e.target.value);
                setCatalogPage(1);
              }}
              placeholder="Cari nama produk, kode SKU, atau kategori..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 outline-hidden"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCatalogCategory('All');
                setCatalogPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                catalogCategory === 'All'
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
              }`}
            >
              Semua ({safeProducts.length})
            </button>
            {safeCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCatalogCategory(cat.name);
                  setCatalogPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                  catalogCategory.trim().toLowerCase() === (cat?.name || '').trim().toLowerCase()
                    ? 'bg-primary text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                <span>{getCategoryDisplayEmoji(cat.name, cat.icon)}</span>
                <span>{cat.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Synchronized Product Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 font-bold">Produk</th>
                <th className="py-3 px-3 font-bold">Kode SKU</th>
                <th className="py-3 px-3 font-bold">Kategori</th>
                <th className="py-3 px-3 font-bold text-right">Harga Beli</th>
                <th className="py-3 px-3 font-bold text-right">Harga Jual</th>
                <th className="py-3 px-4 font-bold text-right">Sisa Stok</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {paginatedCatalogProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Tidak ada produk yang cocok dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                paginatedCatalogProducts.map((prod) => {
                  const stockVal = safeNonNegativeNumber(prod.stock);
                  const minStockVal = safeNonNegativeNumber(prod.minStock);
                  const isOut = stockVal <= 0;
                  const isLow = !isOut && stockVal <= minStockVal;
                  const unitLabel = prod.unit || 'unit';

                  return (
                    <tr key={prod.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200/70 dark:border-slate-700">
                            <SafeImage
                              src={prod.imageUrl}
                              alt={prod.name}
                              type="product"
                              productName={prod.name}
                              productCategory={prod.category}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <span className="font-bold text-slate-900 dark:text-white truncate max-w-[220px]">
                            {prod.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {prod.sku}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {getCategoryDisplayEmoji(prod.category)} {prod.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        Rp {formatCurrency(prod.buyPrice)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold text-primary whitespace-nowrap">
                        Rp {formatCurrency(prod.sellPrice)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10px] font-bold ${
                            isOut
                              ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
                              : isLow
                              ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300'
                              : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {stockVal} {unitLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={safeCatalogPage}
          totalItems={filteredCatalogProducts.length}
          pageSize={CATALOG_PAGE_SIZE}
          onPageChange={setCatalogPage}
          itemLabel="produk"
        />
      </div>

      {/* =========================================================================
          SECTION C: APPROVAL CENTER & LAPORAN SHU BULANAN
      ========================================================================= */}
      <div className="p-6 sm:p-8 rounded-3xl bg-linear-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200/90 dark:border-slate-800 shadow-md space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  🏆 Approval Center: Persetujuan SHU &amp; Pembukuan Bulanan
                </h2>
                {shuApproval.isLocked ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
                    DISETUJUI & DIKUNCI
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 animate-pulse">
                    MENUNGGU PERSETUJUAN
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Otoritas tertinggi Kepala Sekolah untuk mengesahkan kalkulasi keuangan koperasi sebelum laporan dipublikasikan ke Dewan Guru & Komite.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {shuApproval.isLocked ? (
              <button
                type="button"
                disabled={isProcessingApproval}
                onClick={handleUnlockSHU}
                className="touch-target px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <Unlock className="w-3.5 h-3.5 text-amber-500" />
                <span>{isProcessingApproval ? 'Membuka...' : 'Buka Kunci Laporan'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isProcessingApproval}
                onClick={() => setShowApprovalModal(true)}
                className="touch-target px-5 py-2.5 rounded-xl bg-linear-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs sm:text-sm shadow-md shadow-amber-500/30 transition active:scale-95 flex items-center gap-2 disabled:opacity-50"
              >
                <Lock className="w-4 h-4" />
                <span>Setujui & Kunci Laporan Bulanan</span>
              </button>
            )}
          </div>
        </div>

        {/* Tabel Ringkasan Finansial SHU */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 min-w-0">
            <p className="text-xs text-slate-400 font-bold">1. Cadangan Koperasi (40%)</p>
            <p className="text-xl font-black text-blue-600 dark:text-blue-400 mt-1 truncate">
              Rp {formatCurrency(shuCadangan)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Untuk penguatan modal & restock supplier</p>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 min-w-0">
            <p className="text-xs text-slate-400 font-bold">2. Jasa Anggota & Siswa (40%)</p>
            <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 truncate">
              Rp {formatCurrency(shuJasaAnggota)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Dividen belanja & simpanan seluruh anggota</p>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 min-w-0">
            <p className="text-xs text-slate-400 font-bold">3. Jasa Pengurus (10%)</p>
            <p className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1 truncate">
              Rp {formatCurrency(shuPengurus)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Honorarium pengurus & pengawas berkala</p>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 min-w-0">
            <p className="text-xs text-slate-400 font-bold">4. Dana Sosial & Pendidikan (10%)</p>
            <p className="text-xl font-black text-purple-600 dark:text-purple-400 mt-1 truncate">
              Rp {formatCurrency(shuPendidikan)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Bantuan sosial siswa & kegiatan sekolah</p>
          </div>
        </div>

        {/* Info Box Status Pengesahan */}
        {shuApproval.isLocked ? (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-200 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="text-xs text-emerald-900 dark:text-emerald-200">
              <p className="font-bold text-sm">
                Laporan Keuangan Telah Disahkan Oleh: {shuApproval.approvedBy}
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                Tanggal Pengesahan:{' '}
                {shuApproval.approvedAt
                  ? new Date(shuApproval.approvedAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    }) + ' WIB'
                  : '-'}
              </p>
              {shuApproval.notes && (
                <p className="italic text-[11px] mt-2 p-2 rounded-xl bg-emerald-100/60 dark:bg-emerald-900/60">
                  "{shuApproval.notes}"
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 dark:text-amber-200">
              <p className="font-bold">Laporan Pembukuan Menunggu Validasi Kepala Sekolah</p>
              <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                Admin dan kasir telah menginput seluruh transaksi. Klik "Setujui & Kunci Laporan Bulanan" di atas untuk menerbitkan laporan final bagi rapat sekolah.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          SECTION E: MONITORING BUKU KAS KOPERASI REAL-TIME (TUNAI, QRIS & BENDAHARA)
      ========================================================================= */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Transparansi Buku Kas & Bendahara Koperasi</span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
              💰 Monitoring Buku Kas Koperasi Real-Time
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              Rekap arus masuk Tunai & QRIS, validasi setoran shift kasir oleh Bendahara Koperasi, serta seluruh catatan pengeluaran operasional.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-semibold">
            <span>Setoran Shift: <strong className="text-slate-900 dark:text-white">{safeSettlements.length}</strong></span>
            <span>•</span>
            <span>Kas Keluar: <strong className="text-slate-900 dark:text-white">{safeExpenses.length}</strong></span>
          </div>
        </div>

        {/* 4 Kartu KPI Buku Kas Koperasi */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Pemasukan Tunai (Cash) */}
          <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/60 flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/20">
              <Banknote className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wide">
                Pemasukan Tunai (Cash)
              </p>
              <p className="text-lg font-black text-emerald-700 dark:text-emerald-300 truncate">
                +Rp {formatCurrency(cashRevenueTotal)}
              </p>
              <p className="text-[10px] text-emerald-600/80 dark:text-emerald-400">
                {cashSalesCount} transaksi tunai loket
              </p>
            </div>
          </div>

          {/* 2. Pemasukan QRIS */}
          <div className="p-4 rounded-2xl bg-sky-50/60 dark:bg-sky-950/20 border border-sky-200/60 dark:border-sky-800/60 flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-sky-600/20">
              <QrCode className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-sky-800 dark:text-sky-300 uppercase tracking-wide">
                Pemasukan QRIS
              </p>
              <p className="text-lg font-black text-sky-700 dark:text-sky-300 truncate">
                +Rp {formatCurrency(qrisRevenueTotal)}
              </p>
              <p className="text-[10px] text-sky-600/80 dark:text-sky-400">
                {qrisSalesCount} transaksi QRIS koperasi
              </p>
            </div>
          </div>

          {/* 3. Pengeluaran Bendahara */}
          <div className="p-4 rounded-2xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-800/60 flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-600/20">
              <ArrowUpRight className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-rose-800 dark:text-rose-300 uppercase tracking-wide">
                Pengeluaran Bendahara
              </p>
              <p className="text-lg font-black text-rose-600 dark:text-rose-400 truncate">
                -Rp {formatCurrency(totalCashOutExpenses)}
              </p>
              <p className="text-[10px] text-rose-600/80 dark:text-rose-400">
                Kas: Rp {formatCurrency(cashOutFromCash)} • QRIS: Rp {formatCurrency(cashOutFromQris)}
              </p>
            </div>
          </div>

          {/* 4. Sisa Saldo Kas Koperasi */}
          <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-600/20">
              <ArrowDownRight className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-indigo-800 dark:text-indigo-300 uppercase tracking-wide">
                Sisa Saldo Kas Koperasi
              </p>
              <p className="text-lg font-black text-indigo-700 dark:text-indigo-300 truncate">
                Rp {formatCurrency(netCooperativeCashBalance)}
              </p>
              <p className="text-[10px] text-indigo-600/80 dark:text-indigo-400">
                Tunai & QRIS bersih setelah pengeluaran
              </p>
            </div>
          </div>
        </div>

        {/* Filter & Tab Switcher */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={cashBookSearch}
              onChange={(e) => setCashBookSearch(e.target.value)}
              placeholder="Cari nama kasir, bendahara, tanggal, atau keterangan..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 outline-hidden"
            />
            {cashBookSearch && (
              <button
                type="button"
                onClick={() => setCashBookSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setCashBookTab('settlements')}
              className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                cashBookTab === 'settlements'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Validasi Setoran Shift ({filteredSettlements.length})
            </button>
            <button
              type="button"
              onClick={() => setCashBookTab('expenses')}
              className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                cashBookTab === 'expenses'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Pengeluaran Bendahara ({filteredExpenses.length})
            </button>
          </div>
        </div>

        {/* Table 1: Validasi Setoran Shift Kasir */}
        {cashBookTab === 'settlements' ? (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4 font-bold">Tanggal Shift & Validasi</th>
                  <th className="py-3 px-3 font-bold">Petugas Kasir</th>
                  <th className="py-3 px-3 font-bold text-right">Tunai (Cash)</th>
                  <th className="py-3 px-3 font-bold text-right">QRIS</th>
                  <th className="py-3 px-3 font-bold text-right">Total Disetor</th>
                  <th className="py-3 px-4 font-bold">Divalidasi Bendahara</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredSettlements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Belum ada riwayat validasi setoran shift kasir dari Bendahara Koperasi.
                    </td>
                  </tr>
                ) : (
                  filteredSettlements.map((stl) => (
                    <tr key={stl.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900 dark:text-white text-[11px]">
                          {stl.shiftDate}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(stl.settledAt).toLocaleString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200">
                        {stl.cashierName}
                        <span className="block text-[10px] font-normal text-slate-400">
                          {stl.transactionCount} transaksi
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        Rp {formatCurrency(stl.cashTotal)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-sky-600 dark:text-sky-400">
                        Rp {formatCurrency(stl.qrisTotal)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-black text-slate-900 dark:text-white">
                        Rp {formatCurrency(stl.totalRevenue)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                          <CheckCircle2 className="w-3 h-3" />
                          {stl.receivedByTreasurerName}
                        </span>
                        {stl.notes && (
                          <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[200px]">
                            {stl.notes}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* Table 2: Pengeluaran Operasional Bendahara */
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4 font-bold">Tanggal</th>
                  <th className="py-3 px-3 font-bold">Kategori</th>
                  <th className="py-3 px-3 font-bold">Keterangan Pengeluaran</th>
                  <th className="py-3 px-3 font-bold">Sumber Kas</th>
                  <th className="py-3 px-3 font-bold text-right">Nominal</th>
                  <th className="py-3 px-4 font-bold">Dicatat Oleh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Belum ada catatan pengeluaran operasional dari Bendahara Koperasi.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {exp.date}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-bold text-[10px] text-slate-700 dark:text-slate-300">
                          {exp.category}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300 max-w-xs">
                        {exp.description}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            exp.sourceAccount === 'CASH'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                          }`}
                        >
                          {exp.sourceAccount === 'CASH' ? 'Kas Tunai' : 'Saldo QRIS'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-black text-rose-600 dark:text-rose-400 whitespace-nowrap">
                        -Rp {formatCurrency(exp.amount)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                        {exp.recordedByName}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* =========================================================================
          MODAL: KONFIRMASI APPROVAL & KUNCI SHU KEPALA SEKOLAH
      ========================================================================= */}
      {showApprovalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div role="dialog" aria-modal="true" className="w-full max-w-md min-w-0 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center mx-auto">
                <Crown className="w-7 h-7 fill-amber-500" />
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                Persetujuan & Penguncian SHU
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Anda bertindak sebagai <strong>Drs. H. Bambang Subagyo, M.Pd. (Kepala Sekolah & Owner)</strong>. Penguncian ini akan membekukan pembukuan bulanan secara resmi.
              </p>
            </div>

            <div className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Total Omzet:</span>
                <strong className="text-slate-900 dark:text-white">{formatCurrency(totalOmzet)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Estimasi SHU Bersih:</span>
                <strong className="text-amber-600 font-bold">{formatCurrency(netSHU)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Sisa Saldo Kas Koperasi:</span>
                <strong className="text-emerald-600 font-bold">Rp {formatCurrency(netCooperativeCashBalance)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Aset Inventaris:</span>
                <strong className="text-slate-900 dark:text-white">{formatCurrency(totalInventoryAssetValue)}</strong>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Catatan / Arahan Resmi Kepala Sekolah:
              </label>
              <textarea
                rows={3}
                value={approvalNotesInput}
                onChange={(e) => setApprovalNotesInput(e.target.value)}
                placeholder="Ketik catatan atau arahan resmi Kepala Sekolah untuk laporan SHU..."
                className="w-full p-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-hidden"
              />
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                disabled={isProcessingApproval}
                onClick={() => setShowApprovalModal(false)}
                className="touch-target flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isProcessingApproval}
                onClick={handleLockSHU}
                className="touch-target flex-1 py-2.5 rounded-xl bg-linear-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs shadow-md shadow-amber-500/30 transition active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Check className="w-4 h-4 text-slate-950" />
                <span>{isProcessingApproval ? 'Mengunci...' : 'Sah & Kunci Laporan'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
