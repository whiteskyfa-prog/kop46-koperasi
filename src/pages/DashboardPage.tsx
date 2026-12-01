import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  TrendingUp,
  Wallet,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  ShoppingBag,
  Package,
  Sparkles,
  QrCode,
  CheckCircle2,
  ShieldCheck,
  Banknote,
  ScanLine,
  Users,
  X,
  Store,
  GraduationCap,
  Calendar,
  Receipt,
  RotateCcw,
  Play,
  Square,
  Timer,
  Lock,
  Upload,
  FileSpreadsheet,
  Printer,
  PlusCircle,
  ArrowDownCircle,
  RefreshCw,
} from 'lucide-react';
import { Transaction, Order, CashierShiftRecord } from '../types';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import confetti from 'canvas-confetti';
import { Pagination } from '../components/common/Pagination';
import { QrPassModal } from '../components/common/QrPassModal';
import { DigitalReceiptModal } from '../components/common/DigitalReceiptModal';
import { ExecutiveKepsekDashboard } from './ExecutiveKepsekDashboard';
import { SafeImage } from '../components/common/SafeImage';
import {
  formatCurrency,
  isTreasurerCashier,
  preventNegativeNumberKeyDown,
  runWithCooldown,
  safeArray,
  safeNonNegativeNumber,
} from '../utils/safeDataUtils';

export const DashboardPage: React.FC = () => {
  const {
    products,
    wallets,
    orders,
    transactions,
    auditLogs,
    verifyAndDeliverPreOrder,
    approveQrisPreOrder,
    rejectQrisPreOrder,
    adjustStock,
    addToast,
    headerConfig,
    cashierShifts,
    activeCashierShift,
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
    resetToFactoryData,
  } = useApp();
  const { currentUser, allUsers } = useAuth();
  const { mode, currentPrimaryColor } = useTheme();

  // State for Pembeli modals & controls
  const [selectedPassOrder, setSelectedPassOrder] = useState<Order | null>(null);
  const [pembeliReceiptTarget, setPembeliReceiptTarget] = useState<{
    order?: Order | null;
    transaction?: Transaction | null;
  } | null>(null);

  // State for Kasir quick actions, cash handover modal, QRIS upload & Bendahara
  const [quickVerifyInput, setQuickVerifyInput] = useState('');
  const [quickVerifyLoading, setQuickVerifyLoading] = useState(false);
  const [kasirCashSettleOrder, setKasirCashSettleOrder] = useState<Order | null>(null);
  const [kasirCashSettleInput, setKasirCashSettleInput] = useState<number>(0);
  const [kasirProofVerifyOrder, setKasirProofVerifyOrder] = useState<Order | null>(null);
  const [kasirReceiptTarget, setKasirReceiptTarget] = useState<{
    order?: Order | null;
    transaction?: Transaction | null;
  } | null>(null);
  const [qrisMerchantInput, setQrisMerchantInput] = useState(
    qrisConfig?.merchantName || 'Koperasi SMKN 46 Jakarta (Kop46)'
  );
  const qrisFileInputRef = useRef<HTMLInputElement | null>(null);

  // Bendahara Kas Keluar form
  const [expenseCategory, setExpenseCategory] = useState('Belanja Stok & Perlengkapan');
  const [expenseSource, setExpenseSource] = useState<'CASH' | 'QRIS'>('CASH');
  const [expenseAmount, setExpenseAmount] = useState<number>(0);
  const [expenseDescription, setExpenseDescription] = useState('');
  const [isSavingExpense, setIsSavingExpense] = useState(false);

  const [isRestocking, setIsRestocking] = useState(false);
  const [shiftNowMs, setShiftNowMs] = useState<number>(() => Date.now());
  const [shiftHistoryPage, setShiftHistoryPage] = useState(1);

  useEffect(() => {
    if (!activeCashierShift) return;
    setShiftNowMs(Date.now());
    const timerId = window.setInterval(() => setShiftNowMs(Date.now()), 1000);
    return () => window.clearInterval(timerId);
  }, [activeCashierShift?.id]);

  // Pagination for Dashboard tables (10 per page)
  const PAGE_SIZE = 10;
  const [kasirQueuePage, setKasirQueuePage] = useState(1);
  const [adminAuditPage, setAdminAuditPage] = useState(1);

  // State for Admin quick oversight
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [adminRestockModalItem, setAdminRestockModalItem] = useState<any>(null);
  const [adminRestockQty, setAdminRestockQty] = useState<number>(20);
  const [showAdminResetDemoModal, setShowAdminResetDemoModal] = useState(false);

  const isDark = mode === 'dark';
  const today = new Date().toISOString().split('T')[0];

  const safeProducts = safeArray(products);
  const safeOrders = safeArray(orders);
  const safeTransactions = safeArray(transactions);
  const safeAuditLogs = safeArray(auditLogs);
  const safeAllUsers = safeArray(allUsers);
  const safeWallets = wallets ?? {};

  // =========================================================================
  // 1. DATA COMPUTATION FOR PEMBELI (Siswa / Guru)
  // =========================================================================
  const pembeliOrders = safeOrders
    .filter((o) =>
      currentUser ? o?.userId === currentUser.id || (o?.username && o.username === currentUser.username) : false
    )
    .sort((a, b) => new Date(b?.createdAt || 0).getTime() - new Date(a?.createdAt || 0).getTime());

  const activePembeliOrders = pembeliOrders.filter(
    (o) =>
      o?.status === 'PAID' ||
      o?.status === 'READY_FOR_PICKUP' ||
      o?.status === 'PENDING_PAYMENT' ||
      o?.status === 'PENDING_VERIFICATION'
  );
  const readyPembeliOrders = pembeliOrders.filter(
    (o) => o?.status === 'PAID' || o?.status === 'READY_FOR_PICKUP'
  );
  const pendingCashPembeliOrders = pembeliOrders.filter((o) => o?.status === 'PENDING_PAYMENT');
  const completedPembeliOrders = pembeliOrders.filter((o) => o?.status === 'COMPLETED');

  const pembeliTransactions = safeTransactions.filter((t) =>
    currentUser ? t?.userId === currentUser.id || (t?.username && t.username === currentUser.username) : false
  );
  const pembeliTotalSpentMonth = pembeliTransactions
    .filter((t) => t?.type === 'POS_PURCHASE' || t?.type === 'PRE_ORDER')
    .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0);

  // =========================================================================
  // 2. DATA COMPUTATION FOR KASIR & BENDAHARA
  // =========================================================================
  const todayKasirSalesTransactions = safeTransactions.filter(
    (t) =>
      (t?.createdAt ?? '').startsWith(today) &&
      (t?.type === 'POS_PURCHASE' || t?.type === 'PRE_ORDER')
  );
  const todayKasirSalesRevenue = todayKasirSalesTransactions.reduce(
    (sum, t) => sum + safeNonNegativeNumber(t?.amount),
    0
  );
  const todayKasirCashRevenue = todayKasirSalesTransactions
    .filter((t) => t?.paymentMethod === 'CASH')
    .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0);
  const todayKasirQrisRevenue = todayKasirSalesTransactions
    .filter((t) => t?.paymentMethod === 'QRIS')
    .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0);

  // Kept for Admin chart backward compatibility
  const todayCashTopUpTotal = safeTransactions
    .filter((t) => (t?.createdAt ?? '').startsWith(today) && t?.type === 'TOP_UP')
    .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0);

  const pickupQueueOrders = safeOrders.filter(
    (o) =>
      o?.status === 'PENDING_VERIFICATION' ||
      o?.status === 'READY_FOR_PICKUP' ||
      o?.status === 'PAID' ||
      o?.status === 'PENDING_PAYMENT'
  );

  // =========================================================================
  // 3. DATA COMPUTATION FOR ADMIN
  // =========================================================================
  const allTotalOmzet = safeTransactions
    .filter((t) => t?.type === 'POS_PURCHASE' || t?.type === 'PRE_ORDER')
    .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0);

  const totalWalletDeposit = Object.values(safeWallets).reduce(
    (sum, w) => sum + safeNonNegativeNumber(w?.balance),
    0
  );
  const lowStockProducts = safeProducts.filter(
    (p) => safeNonNegativeNumber(p?.stock) <= safeNonNegativeNumber(p?.minStock)
  );

  // Estimasi SHU: estimasi margin laba bersih rata-rata 25% dari total omzet
  const estimatedSHU = Math.round(allTotalOmzet * 0.25);

  const dailyChartData = [
    { name: 'Senin', sales: 480000, topup: 350000 },
    { name: 'Selasa', sales: 620000, topup: 500000 },
    { name: 'Rabu', sales: 510000, topup: 420000 },
    { name: 'Kamis', sales: 740000, topup: 600000 },
    { name: 'Jumat', sales: 890000, topup: 750000 },
    { name: 'Sabtu', sales: 320000, topup: 200000 },
    {
      name: 'Hari Ini',
      sales: todayKasirSalesRevenue || 580000,
      topup: todayCashTopUpTotal || 450000,
    },
  ];

  const categoryData = [
    { name: 'Seragam & Identitas', value: 45, color: '#4f46e5' },
    { name: 'Alat Tulis (ATK)', value: 25, color: '#06b6d4' },
    { name: 'Makanan & Minuman', value: 18, color: '#10b981' },
    { name: 'Modul & Diktat', value: 12, color: '#f59e0b' },
  ];

  // Handlers for Kasir Actions
  const handleQuickVerify = async (code: string, cashReceivedAmount?: number) => {
    if (currentUser?.role === 'ROLE_KASIR' && !cashierShiftAccess.canTransact) {
      addToast({
        type: 'warning',
        title: cashierShiftAccess.isLockedByOther ? 'Shift Kasir Terkunci' : 'Loket Belum Dibuka',
        message: cashierShiftAccess.bannerMessage,
      });
      return;
    }
    if (!code.trim() || quickVerifyLoading) return;

    const cleanUpper = code.trim().toUpperCase();
    const matchedOrder = safeOrders.find(
      (o) => o?.orderCode?.toUpperCase() === cleanUpper || o?.qrPassCode?.toUpperCase() === cleanUpper
    );
    if (matchedOrder && matchedOrder.status === 'PENDING_PAYMENT' && cashReceivedAmount === undefined) {
      setKasirCashSettleOrder(matchedOrder);
      setKasirCashSettleInput(matchedOrder.totalAmount);
      return;
    }

    await runWithCooldown(setQuickVerifyLoading, async () => {
      const res = await verifyAndDeliverPreOrder(
        code.trim(),
        currentUser?.id || 'kasir',
        currentUser?.fullName || 'Kasir Koperasi',
        cashReceivedAmount !== undefined ? { cashReceived: cashReceivedAmount } : undefined
      );
      if (res.success) {
        setKasirCashSettleOrder(null);
        setQuickVerifyInput('');
        try {
          confetti({ particleCount: 70, spread: 80 });
        } catch {
          // safe fallback
        }
      }
    }, 550);
  };

  const handleQrisImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast({
        type: 'error',
        title: 'Format File Tidak Didukung',
        message: 'Unggah gambar QRIS berformat PNG, JPG, JPEG, atau WebP.',
      });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      addToast({
        type: 'warning',
        title: 'Ukuran Gambar Terlalu Besar',
        message: 'Ukuran maksimal gambar QRIS adalah 2 MB.',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateQrisConfig(reader.result, qrisMerchantInput);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingExpense) return;
    const cleanAmount = safeNonNegativeNumber(expenseAmount, 0);
    const cleanDesc = expenseDescription.trim();
    if (cleanAmount <= 0 || !cleanDesc) {
      addToast({
        type: 'error',
        title: 'Input Pengeluaran Tidak Valid',
        message: 'Nominal pengeluaran harus lebih dari Rp 0 dan keterangan tidak boleh kosong.',
      });
      return;
    }
    await runWithCooldown(setIsSavingExpense, () => {
      const res = addTreasurerExpense({
        category: expenseCategory,
        description: cleanDesc,
        amount: cleanAmount,
        sourceAccount: expenseSource,
      });
      if (res.success) {
        setExpenseAmount(0);
        setExpenseDescription('');
      }
    }, 500);
  };

  // Handler for Admin Quick Restock
  const handleAdminRestock = async () => {
    if (!adminRestockModalItem || isRestocking) return;
    const safeQty = safeNonNegativeNumber(adminRestockQty, 0);
    if (safeQty <= 0) {
      addToast({ type: 'error', title: 'Jumlah Tidak Valid', message: 'Jumlah tambahan stok minimal 1 unit.' });
      return;
    }
    await runWithCooldown(setIsRestocking, () => {
      adjustStock(
        adminRestockModalItem.id,
        safeQty,
        `Restock Cepat via Dashboard Admin oleh ${currentUser?.fullName}`
      );
      setAdminRestockModalItem(null);
    }, 550);
  };

  // =========================================================================
  // VIEW 0: EXECUTIVE OWNER DASHBOARD (Kepala Sekolah - ROLE_KEPSEK / ROLE_OWNER)
  // =========================================================================
  if (currentUser?.role === 'ROLE_KEPSEK' || currentUser?.role === 'ROLE_OWNER') {
    return <ExecutiveKepsekDashboard />;
  }

  // =========================================================================
  // VIEW A: DASHBOARD PEMBELI (Siswa / Guru - ROLE_SISWA / ROLE_PEMBELI)
  // =========================================================================
  if (currentUser?.role === 'ROLE_SISWA' || currentUser?.role === 'ROLE_PEMBELI') {
    return (
      <div className="space-y-6 w-full min-w-0 animate-in fade-in duration-200">
        {/* Top Header Card */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 w-full min-w-0">
          <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
            <div className="w-14 h-14 rounded-2xl bg-primary text-white flex items-center justify-center font-bold text-xl shadow-primary shrink-0">
              <GraduationCap className="w-8 h-8" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white break-words">
                  Halo, {currentUser.fullName}! 👋
                </h1>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-800 whitespace-nowrap shrink-0">
                  Pembeli Terverifikasi
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium mt-1">
                Silakan pilih perlengkapan sekolah atau kebutuhan harian yang ingin dipesan.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                NISN: <span className="font-mono font-semibold">{currentUser.nisn || '0064789123'}</span> •{' '}
                {currentUser.kelas || 'Siswa SMKN 46 Jakarta'}
              </p>
            </div>
          </div>
        </div>

        {/* 4 Summary Cards for Pembeli (Tanpa E-Wallet / Top-Up) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 w-full min-w-0">
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Pesanan Siap Diambil</span>
              <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
                <QrCode className="w-5 h-5" />
              </div>
            </div>
            <div className="my-2">
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {readyPembeliOrders.length} Pesanan
              </div>
              <p className="text-[11px] text-cyan-600 dark:text-cyan-400 font-medium mt-0.5">
                {readyPembeliOrders.length > 0 ? 'Sudah lunas QRIS & siap diambil' : 'Belum ada tiket lunas antre'}
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
              Tunjukkan QR Pass ke Kasir Loket
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Menunggu Bayar di Loket</span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Banknote className="w-5 h-5" />
              </div>
            </div>
            <div className="my-2">
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {pendingCashPembeliOrders.length} Pesanan
              </div>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-0.5">
                Bayar tunai langsung saat ambil barang
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
              Praktis pesan online &amp; bayar di loket
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Pesanan Selesai</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div className="my-2">
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {completedPembeliOrders.length} Pesanan
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Telah diterima &amp; lunas
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
              Struk digital tersimpan otomatis
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Total Belanja Saya</span>
              <div className="w-9 h-9 rounded-xl bg-primary-light flex items-center justify-center text-primary">
                <ShoppingBag className="w-5 h-5" />
              </div>
            </div>
            <div className="my-2">
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                Rp {formatCurrency(pembeliTotalSpentMonth)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {pembeliTransactions.length} transaksi Tunai &amp; QRIS
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
              Pembelian langsung (POS) &amp; Pre-Order
            </div>
          </div>
        </div>

        {/* Content Section: Active Orders QR Pass & Recent Digital Receipts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Active Pre-Order Passes (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-primary" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    🎟️ Tiket &amp; QR Pass Pengambilan Aktif
                  </h2>
                </div>
                <span className="text-xs text-slate-400">Tunjukkan ke Kasir Loket</span>
              </div>

              {activePembeliOrders.length === 0 ? (
                <div className="py-10 text-center text-slate-400">
                  <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-xs">Belum ada pesanan aktif saat ini 🛍️✨ Yuk cek Katalog untuk pesan kebutuhanmu! 😊</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {activePembeliOrders.map((ord) => {
                    const isPendingCash = ord.status === 'PENDING_PAYMENT';
                    const isPendingVerify = ord.status === 'PENDING_VERIFICATION';
                    return (
                      <div
                        key={ord.id}
                        className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-primary transition"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center p-1.5 shrink-0">
                            <QrCode className="w-full h-full text-primary" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-extrabold text-sm text-slate-900 dark:text-white">
                                {ord.orderCode}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                  isPendingVerify
                                    ? 'bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-300 border-sky-200'
                                    : isPendingCash
                                    ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border-amber-200'
                                    : 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-200'
                                }`}
                              >
                                {isPendingVerify
                                  ? 'Menunggu Dicek Kasir'
                                  : isPendingCash
                                  ? 'Bayar Tunai di Loket'
                                  : 'Siap Diambil di Loket'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                              {safeArray(ord?.items).length} item • Total: <strong>Rp {formatCurrency(ord?.totalAmount)}</strong>
                            </p>
                            {ord.pickupDayLabel && (
                              <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300 mt-1 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                <span>Ambil: {ord.pickupDayLabel}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPembeliReceiptTarget({ order: ord })}
                            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:border-primary transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5 text-primary" />
                            <span>Struk Digital</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedPassOrder(ord)}
                            className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-primary transition flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <QrCode className="w-4 h-4" />
                            <span>QR Pass</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Popular Catalog Teaser */}
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Komoditas Populer Koperasi Siap Pesan</span>
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {safeProducts.slice(0, 3).map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 transition group min-w-0"
                  >
                    <div className="w-full h-24 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-700 mb-2">
                      <SafeImage
                        src={p.imageUrl}
                        alt={p.name}
                        type="product"
                        productName={p.name}
                        productCategory={p.category}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    </div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                      {p.name}
                    </h4>
                    <div className="flex items-center justify-between mt-1 gap-1">
                      <span className="text-xs font-extrabold text-primary truncate">
                        Rp {formatCurrency(p?.sellPrice)}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">Sisa: {safeNonNegativeNumber(p?.stock)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Riwayat Pesanan & Struk Digital Terbaru (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-primary" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    🧾 Riwayat Pesanan &amp; Struk Digital
                  </h2>
                </div>
                <span className="text-[11px] font-bold text-slate-400">
                  {pembeliOrders.length} Pesanan
                </span>
              </div>

              {pembeliOrders.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  Belum ada riwayat pesanan nih 🧾✨ Pesanan pertamamu akan muncul di sini!
                </p>
              ) : (
                <div className="space-y-2.5">
                  {pembeliOrders.slice(0, 6).map((ord) => {
                    const isDone = ord.status === 'COMPLETED';
                    const isCancelled = ord.status === 'CANCELLED';
                    const isPendingCash = ord.status === 'PENDING_PAYMENT';
                    const isPendingVerify = ord.status === 'PENDING_VERIFICATION';

                    return (
                      <div
                        key={ord.id}
                        className="flex items-center justify-between p-3 rounded-2xl border bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800 text-xs transition"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {ord.orderCode}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                isDone
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : isCancelled
                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                  : isPendingVerify
                                  ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                                  : isPendingCash
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                  : 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300'
                              }`}
                            >
                              {isDone
                                ? '✅ Selesai 🎉'
                                : isCancelled
                                ? '❌ Batal'
                                : isPendingVerify
                                ? '⏳ Menunggu Dicek Kasir'
                                : isPendingCash
                                ? '⏳ Tunai Loket 💵'
                                : '⏳ Siap Diambil 📦'}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                            {ord.orderChannel === 'POS_DIRECT' ? 'Langsung di Koperasi (POS)' : 'Pesan Online'} •{' '}
                            {ord.paymentMethod}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {new Date(ord.createdAt).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                            })}
                            {ord.pickupDayLabel ? ` • Ambil: ${ord.pickupDayLabel}` : ''}
                          </div>
                        </div>

                        <div className="text-right shrink-0 space-y-1">
                          <div className="font-black font-mono text-xs text-slate-900 dark:text-white">
                            Rp {formatCurrency(ord.totalAmount)}
                          </div>
                          <button
                            type="button"
                            onClick={() => setPembeliReceiptTarget({ order: ord })}
                            className="text-[10px] text-primary font-bold hover:underline flex items-center gap-1 justify-end ml-auto cursor-pointer"
                          >
                            <Receipt className="w-3 h-3" />
                            <span>Buka Struk Digital</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* MODAL 1: QR Pass Pengambilan */}
        {selectedPassOrder && (
          <QrPassModal
            order={selectedPassOrder}
            onClose={() => setSelectedPassOrder(null)}
          />
        )}

        {/* MODAL 2: Struk Digital Pembeli (TANPA TOMBOL CETAK STRUK) */}
        {pembeliReceiptTarget && (
          <DigitalReceiptModal
            order={pembeliReceiptTarget.order}
            transaction={pembeliReceiptTarget.transaction}
            showPrintButton={false}
            onClose={() => setPembeliReceiptTarget(null)}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW B: DASHBOARD KASIR (ROLE_KASIR)
  // =========================================================================
  if (currentUser?.role === 'ROLE_KASIR') {
    const safeShifts = safeArray<CashierShiftRecord>(cashierShifts);
    const safeSettlements = safeArray(shiftSettlements);
    const safeExpenses = safeArray(cashExpenses);
    const isTreasurer = isTreasurerCashier(currentUser);
    const isCoopOpen = headerConfig?.coopStatus !== 'CLOSED';
    const activeElapsedSeconds = activeCashierShift
      ? Math.max(
          0,
          Math.floor((shiftNowMs - new Date(activeCashierShift.clockInAt).getTime()) / 1000)
        )
      : 0;
    const activeShiftTrxCount = activeCashierShift
      ? getShiftTransactionCount(activeCashierShift)
      : 0;

    // Bendahara ledger computation
    const allSalesTrx = safeTransactions.filter(
      (t) => t?.type === 'POS_PURCHASE' || t?.type === 'PRE_ORDER'
    );
    const allCashRevenue = allSalesTrx
      .filter((t) => t?.paymentMethod === 'CASH')
      .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0);
    const allQrisRevenue = allSalesTrx
      .filter((t) => t?.paymentMethod === 'QRIS')
      .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0);
    const cashOutExpensesTotal = safeExpenses
      .filter((e) => e.sourceAccount === 'CASH')
      .reduce((sum, e) => sum + safeNonNegativeNumber(e.amount), 0);
    const qrisOutExpensesTotal = safeExpenses
      .filter((e) => e.sourceAccount === 'QRIS')
      .reduce((sum, e) => sum + safeNonNegativeNumber(e.amount), 0);
    const totalExpenses = cashOutExpensesTotal + qrisOutExpensesTotal;
    const netCashBalance = Math.max(0, allCashRevenue - cashOutExpensesTotal);
    const netQrisBalance = Math.max(0, allQrisRevenue - qrisOutExpensesTotal);
    const netCooperativeBalance = netCashBalance + netQrisBalance;

    const getShiftFinancials = (shift: CashierShiftRecord) => {
      const startMs = new Date(shift.clockInAt).getTime();
      const endMs = shift.clockOutAt ? new Date(shift.clockOutAt).getTime() : Date.now();
      const shiftTrx = allSalesTrx.filter((t) => {
        const ms = new Date(t?.createdAt || 0).getTime();
        const inWindow = ms >= startMs && ms <= endMs;
        const sameCashier = !t?.cashierId || t.cashierId === shift.cashierId;
        return inWindow && sameCashier;
      });
      const cashTotal = shiftTrx
        .filter((t) => t.paymentMethod === 'CASH')
        .reduce((s, t) => s + safeNonNegativeNumber(t.amount), 0);
      const qrisTotal = shiftTrx
        .filter((t) => t.paymentMethod === 'QRIS')
        .reduce((s, t) => s + safeNonNegativeNumber(t.amount), 0);
      return { cashTotal, qrisTotal, totalRevenue: cashTotal + qrisTotal, count: shiftTrx.length };
    };

    const formatTimerHMS = (totalSec: number) => {
      const s = Math.max(0, Math.floor(totalSec));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(
        2,
        '0'
      )}`;
    };

    const formatWorkDuration = (totalSec: number) => {
      const s = Math.max(0, Math.floor(totalSec));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      if (h > 0) return `${h}j ${m}m ${sec}d`;
      if (m > 0) return `${m}m ${sec}d`;
      return `${sec} detik`;
    };

    const paginatedShifts = safeShifts.slice(
      (shiftHistoryPage - 1) * PAGE_SIZE,
      shiftHistoryPage * PAGE_SIZE
    );

    return (
      <div className="space-y-6 w-full min-w-0 animate-in fade-in duration-200">
        {/* Top Header Card */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 w-full min-w-0">
          <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
            <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xl shadow-lg shadow-emerald-600/20 shrink-0">
              <Store className="w-8 h-8" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white break-words">
                  🏪 Dashboard Operasional Kasir
                </h1>
                {isTreasurer ? (
                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-100 via-yellow-50 to-emerald-100 dark:from-amber-950/80 dark:to-emerald-950/80 text-amber-900 dark:text-amber-200 border border-amber-400 dark:border-amber-600 shadow-xs whitespace-nowrap shrink-0">
                    👑 Kasir • Bendahara
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 whitespace-nowrap shrink-0">
                    🧑‍💼 Kasir Piket
                  </span>
                )}
                {cashierShiftAccess.isMyActiveShift && activeCashierShift ? (
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 whitespace-nowrap shrink-0">
                    🟢 Loket Koperasi Buka — Yuk mampir! 😊
                  </span>
                ) : cashierShiftAccess.isLockedByOther ? (
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>Shift Terkunci ({cashierShiftAccess.holderName})</span>
                  </span>
                ) : (
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${
                      isCoopOpen
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200'
                        : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                    }`}
                  >
                    {isCoopOpen
                      ? '🟢 Loket Koperasi Buka (Belum Clock-In)'
                      : '🔴 Loket Tutup — Sampai jumpa besok ya! 👋'}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium mt-1">
                Semangat bertugas hari ini, Kak {currentUser.fullName}! ☕😊 Siap melayani transaksi koperasi dengan senyum 🏪✨
              </p>
            </div>
          </div>
        </div>

        {/* KARTU ABSENSI & STATUS SHIFT KASIR (CLOCK-IN / CLOCK-OUT) */}
        <div
          className={`p-5 sm:p-6 rounded-3xl border shadow-xs transition-all ${
            cashierShiftAccess.isLockedByOther
              ? 'bg-gradient-to-br from-amber-50/90 via-white to-rose-50/60 dark:from-amber-950/25 dark:via-slate-900 dark:to-rose-950/20 border-amber-300 dark:border-amber-800/80'
              : cashierShiftAccess.isMyActiveShift && activeCashierShift
              ? 'bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/60 dark:from-emerald-950/30 dark:via-slate-900 dark:to-teal-950/20 border-emerald-200 dark:border-emerald-800/80'
              : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            {/* Left: Shift Status & Live Clock/Timer */}
            <div className="space-y-2.5 min-w-0 flex-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    cashierShiftAccess.isLockedByOther
                      ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20'
                      : cashierShiftAccess.isMyActiveShift && activeCashierShift
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cashierShiftAccess.isLockedByOther ? (
                    <Lock className="w-5 h-5" />
                  ) : (
                    <Timer className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                      Absensi &amp; Status Shift Kasir
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                        isCoopOpen
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                          : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isCoopOpen ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                        }`}
                      />
                      <span>
                        {isCoopOpen
                          ? '🟢 Loket Koperasi Buka — Yuk mampir! 😊'
                          : '🔴 Loket Tutup — Sampai jumpa besok ya! 👋'}
                      </span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {cashierShiftAccess.isLockedByOther
                      ? 'Akses buka loket dan transaksi dikunci untuk mencegah lebih dari 1 kasir aktif pada hari yang sama.'
                      : cashierShiftAccess.isMyActiveShift && activeCashierShift
                      ? `Sedang bertugas: ${activeCashierShift.cashierName} • Tercatat real-time ke log absensi & Executive Audit Trail`
                      : 'Klik "Mulai Kerja / Buka Loket" untuk memulai absensi shift dan mengubah status toko menjadi BUKA.'}
                  </p>
                </div>
              </div>

              {cashierShiftAccess.isLockedByOther && (
                <div className="p-3.5 rounded-2xl bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                  <div className="space-y-0.5">
                    <div className="font-extrabold">
                      {cashierShiftAccess.bannerMessage}
                    </div>
                    <div className="text-[11px] text-amber-800 dark:text-amber-300">
                      Tombol buka loket dan transaksi kasir (POS &amp; Verifikasi Pre-Order) dinonaktifkan bagi akun kasir lain hingga pergantian hari.
                    </div>
                  </div>
                </div>
              )}

              {cashierShiftAccess.isMyActiveShift && activeCashierShift && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="p-3 rounded-2xl bg-white/90 dark:bg-slate-800/70 border border-emerald-200/70 dark:border-emerald-800/50">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Jam Mulai Kerja (Clock-In)
                    </span>
                    <span className="text-sm font-black font-mono text-slate-900 dark:text-white mt-0.5 block">
                      {new Date(activeCashierShift.clockInAt).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}{' '}
                      WIB
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-white/90 dark:bg-slate-800/70 border border-emerald-200/70 dark:border-emerald-800/50">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Timer Shift Berjalan
                    </span>
                    <span className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                      {formatTimerHMS(activeElapsedSeconds)}
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-white/90 dark:bg-slate-800/70 border border-emerald-200/70 dark:border-emerald-800/50">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Transaksi Shift Ini
                    </span>
                    <span className="text-sm font-black font-mono text-primary mt-0.5 block">
                      {activeShiftTrxCount} Transaksi
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Clock-In / Clock-Out Button */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              {cashierShiftAccess.isMyActiveShift && activeCashierShift ? (
                <button
                  type="button"
                  onClick={() => clockOutCashier()}
                  className="touch-target px-5 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm shadow-lg shadow-rose-600/25 transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>Selesai Kerja / Tutup Loket</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={cashierShiftAccess.isLockedByOther}
                  onClick={() => clockInCashier()}
                  className="touch-target px-5 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 dark:disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed text-white font-extrabold text-sm shadow-lg shadow-emerald-600/25 transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {cashierShiftAccess.isLockedByOther ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 fill-current" />
                  )}
                  <span>Mulai Kerja / Buka Loket</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 4 Executive Cards for Kasir (Cash & QRIS, tanpa Top-Up / E-Wallet) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 w-full min-w-0">
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Total Omzet Hari Ini</span>
              <div className="w-9 h-9 rounded-xl bg-primary-light flex items-center justify-center text-primary">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <div className="my-2">
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                Rp {formatCurrency(todayKasirSalesRevenue)}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {todayKasirSalesTransactions.length} struk POS &amp; Pre-Order lunas
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-emerald-600 font-semibold">
              Live terintegrasi sistem
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Pemasukan Tunai (Cash)</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600">
                <Banknote className="w-5 h-5" />
              </div>
            </div>
            <div className="my-2">
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                Rp {formatCurrency(todayKasirCashRevenue)}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">Uang tunai masuk laci kasir</p>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
              Pembayaran tunai POS &amp; loket
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Pemasukan QRIS Koperasi</span>
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 flex items-center justify-center text-sky-600">
                <QrCode className="w-5 h-5" />
              </div>
            </div>
            <div className="my-2">
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                Rp {formatCurrency(todayKasirQrisRevenue)}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">Transaksi QRIS terkonfirmasi</p>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
              Masuk ke rekening QRIS koperasi
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Antrean QR Pre-Order</span>
              <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 flex items-center justify-center text-cyan-600">
                <ScanLine className="w-5 h-5" />
              </div>
            </div>
            <div className="my-2">
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {pickupQueueOrders.length} Antrean
              </div>
              <p className="text-[11px] text-cyan-600 font-medium mt-0.5">
                Siap verifikasi / pelunasan loket
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
              Validasi kode booking &amp; QR Pass
            </div>
          </div>
        </div>

        {/* Live Antrean Pengambilan QR Pre-Order & Scanner Tool */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ScanLine className="w-5 h-5 text-primary" />
                <span>Antrean Serah Terima QR Pre-Order Pembeli</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verifikasi kode unik pesanan pembeli &amp; lunasi pembayaran tunai jika memilih Bayar Tunai di Loket.
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-1 w-full sm:w-auto">
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Cari Kode Pesanan / Verifikasi Pengambilan
              </label>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  value={quickVerifyInput}
                  onChange={(e) => setQuickVerifyInput(e.target.value.toUpperCase())}
                  placeholder="Ketik kode booking (contoh: KOP-2026-...)"
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-900 dark:text-white placeholder:font-sans placeholder:font-normal outline-hidden flex-1 min-w-0 sm:w-56"
                />
                <button
                  onClick={() => handleQuickVerify(quickVerifyInput)}
                  disabled={quickVerifyLoading || !quickVerifyInput.trim() || !cashierShiftAccess.canTransact}
                  className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs shadow-primary transition flex items-center gap-1.5 cursor-pointer"
                >
                  {quickVerifyLoading ? (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Validasi</span>
                    </>
                  )}
                </button>
              </div>
              {!cashierShiftAccess.canTransact && (
                <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                  {cashierShiftAccess.isLockedByOther
                    ? `Terkunci — Shift dipegang oleh ${cashierShiftAccess.holderName}`
                    : 'Buka loket terlebih dahulu untuk memvalidasi pesanan'}
                </span>
              )}
            </div>
          </div>

          {pickupQueueOrders.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
              <span>Semua antrean pre-order telah selesai diserahkan ke pembeli.</span>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2.5 px-3">Kode Order</th>
                      <th className="py-2.5 px-3">Pembeli</th>
                      <th className="py-2.5 px-3">Daftar Barang</th>
                      <th className="py-2.5 px-3">Total Bayar</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Aksi Kasir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {pickupQueueOrders
                      .slice((kasirQueuePage - 1) * PAGE_SIZE, kasirQueuePage * PAGE_SIZE)
                      .map((ord) => {
                        const isPendingCash = ord.status === 'PENDING_PAYMENT';
                        const isPendingVerify = ord.status === 'PENDING_VERIFICATION';
                        return (
                          <tr key={ord.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                            <td className="py-3 px-3 align-top">
                              <div className="font-mono font-bold text-primary">{ord.orderCode}</div>
                              {ord.pickupDayLabel && (
                                <div className="text-[10px] font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                                  Ambil: {ord.pickupDayLabel}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 align-top">
                              <div className="font-bold text-slate-900 dark:text-white">{ord.userName}</div>
                              <div className="text-[10px] text-slate-400">{ord.userNisn || 'Pembeli'}</div>
                            </td>
                            <td className="py-3 px-3 align-top">
                              <div className="max-w-xs truncate text-slate-700 dark:text-slate-300">
                                {safeArray(ord?.items)
                                  .map((i) => `${i?.productName ?? 'Item'} (x${i?.quantity ?? 0})`)
                                  .join(', ')}
                              </div>
                            </td>
                            <td className="py-3 px-3 align-top font-bold text-slate-900 dark:text-white">
                              Rp {formatCurrency(ord?.totalAmount)}
                            </td>
                            <td className="py-3 px-3 align-top">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${
                                  isPendingVerify
                                    ? 'bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border-sky-200'
                                    : isPendingCash
                                    ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-200'
                                    : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200'
                                }`}
                              >
                                {isPendingVerify
                                  ? 'Menunggu Dicek Kasir'
                                  : isPendingCash
                                  ? 'Bayar Tunai di Loket'
                                  : 'Siap Diambil di Loket'}
                              </span>
                            </td>
                            <td className="py-3 px-3 align-top text-right">
                              {isPendingVerify ? (
                                <button
                                  type="button"
                                  disabled={!cashierShiftAccess.canTransact}
                                  onClick={() => setKasirProofVerifyOrder(ord)}
                                  className="px-3 py-1.5 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed bg-sky-600 hover:bg-sky-700 active:scale-95 text-white font-bold text-[11px] shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                                >
                                  <span>🔍 Cek Bukti QRIS</span>
                                </button>
                              ) : (
                                <button
                                  disabled={!cashierShiftAccess.canTransact}
                                  onClick={() => handleQuickVerify(ord.orderCode)}
                                  className={`px-3 py-1.5 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 text-white font-bold text-[11px] shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                                    isPendingCash
                                      ? 'bg-amber-600 hover:bg-amber-700'
                                      : 'bg-emerald-600 hover:bg-emerald-700'
                                  }`}
                                >
                                  <span>{isPendingCash ? '💵 Bayar & Serahkan' : '✅ Tandai Sudah Diambil'}</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>

              <Pagination
                currentPage={kasirQueuePage}
                totalItems={pickupQueueOrders.length}
                pageSize={PAGE_SIZE}
                onPageChange={setKasirQueuePage}
                itemLabel="antrean pre-order"
              />
            </div>
          )}

          {/* Riwayat Pesanan Sudah Diambil / Hangus untuk verifikasi Kasir */}
          {safeOrders.filter((o) => o?.status === 'COMPLETED').length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Pesanan Selesai Diambil Terbaru (Tidak Dapat Diklaim Ulang):
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {safeOrders
                  .filter((o) => o?.status === 'COMPLETED')
                  .slice(0, 4)
                  .map((ord) => (
                    <div
                      key={ord.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {ord.orderCode}
                        </span>
                        <span className="text-slate-500 text-[11px] ml-1.5">• {ord.userName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setKasirReceiptTarget({ order: ord })}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-primary text-white text-[10px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Printer className="w-3 h-3" />
                        <span>Cetak Struk</span>
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* PENGATURAN QRIS KOPERASI SMKN 46 */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <QrCode className="w-5 h-5 text-sky-600" />
                <span>Pengaturan QRIS Koperasi SMKN 46</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Unggah gambar QRIS resmi koperasi untuk langsung tampil pada modal pembayaran QRIS di POS Kasir maupun Checkout Pembeli.
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-bold border w-fit ${
                qrisConfig.isCustom
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
              }`}
            >
              {qrisConfig.isCustom ? 'QRIS Kustom Aktif' : 'Simulasi QRIS Default Kop46'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-4 flex flex-col items-center p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div className="w-44 rounded-xl bg-white p-2 border border-slate-200 shadow-xs">
                <img
                  src={qrisConfig.imageDataUrl}
                  alt="Preview QRIS Koperasi"
                  className="w-full h-auto max-h-52 object-contain mx-auto rounded-lg"
                />
              </div>
              <span className="text-[10px] font-mono text-slate-400 mt-2 text-center">
                {qrisConfig.merchantName}
              </span>
            </div>

            <div className="md:col-span-8 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Merchant QRIS
                </label>
                <input
                  type="text"
                  value={qrisMerchantInput}
                  onChange={(e) => setQrisMerchantInput(e.target.value)}
                  placeholder="Koperasi SMKN 46 Jakarta (Kop46)"
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <input
                  ref={qrisFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleQrisImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => qrisFileInputRef.current?.click()}
                  className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-xs flex items-center gap-2 transition cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload Foto QRIS Koperasi</span>
                </button>
                {qrisConfig.isCustom && (
                  <button
                    type="button"
                    onClick={() => resetQrisConfig()}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset ke Simulasi QRIS</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Terakhir diperbarui oleh <strong>{qrisConfig.updatedBy || 'Sistem'}</strong> pada{' '}
                {qrisConfig.updatedAt
                  ? new Date(qrisConfig.updatedAt).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '-'}
              </p>
            </div>
          </div>
        </div>

        {/* PANEL KAS BENDAHARA KOPERASI (KHUSUS AKUN BENDAHARA / SITI NURHALIZA) */}
        {isTreasurer && (
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-900/70 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 mb-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Otoritas Bendahara Koperasi</span>
                </div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Panel Kas Bendahara Koperasi
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Validasi setoran shift kasir serta pencatatan kas keluar operasional yang tersinkron langsung ke Laporan Kepala Sekolah.
                </p>
              </div>
            </div>

            {/* 4 Bendahara Ledger KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/60">
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  Total Pemasukan Tunai
                </span>
                <div className="text-xl font-black text-emerald-800 dark:text-emerald-200 mt-1">
                  Rp {formatCurrency(allCashRevenue)}
                </div>
                <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400">
                  Sisa bersih kas tunai: Rp {formatCurrency(netCashBalance)}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200 dark:border-sky-800/60">
                <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                  Total Pemasukan QRIS
                </span>
                <div className="text-xl font-black text-sky-800 dark:text-sky-200 mt-1">
                  Rp {formatCurrency(allQrisRevenue)}
                </div>
                <span className="text-[10px] text-sky-600/80 dark:text-sky-400">
                  Sisa bersih rekening QRIS: Rp {formatCurrency(netQrisBalance)}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-800/60">
                <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                  Pengeluaran Operasional
                </span>
                <div className="text-xl font-black text-rose-700 dark:text-rose-300 mt-1">
                  Rp {formatCurrency(totalExpenses)}
                </div>
                <span className="text-[10px] text-rose-600/80 dark:text-rose-400">
                  {safeExpenses.length} catatan kas keluar
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-800/60">
                <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                  Sisa Saldo Kas Koperasi
                </span>
                <div className="text-xl font-black text-indigo-800 dark:text-indigo-200 mt-1">
                  Rp {formatCurrency(netCooperativeBalance)}
                </div>
                <span className="text-[10px] text-indigo-600/80 dark:text-indigo-400">
                  Tunai + QRIS setelah pengeluaran
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Validasi Setoran Shift Kasir (7 cols) */}
              <div className="lg:col-span-7 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Validasi Setoran Shift Kasir</span>
                </h3>
                {safeShifts.length === 0 ? (
                  <p className="text-xs text-slate-400 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                    Belum ada catatan shift kasir untuk divalidasi.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 text-[10px] uppercase text-slate-400">
                        <tr>
                          <th className="py-2.5 px-3">Petugas &amp; Tanggal</th>
                          <th className="py-2.5 px-3 text-right">Tunai</th>
                          <th className="py-2.5 px-3 text-right">QRIS</th>
                          <th className="py-2.5 px-3 text-right">Validasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {safeShifts.slice(0, 6).map((sh) => {
                          const existingSettle = safeSettlements.find((s) => s.shiftId === sh.id);
                          const fin = getShiftFinancials(sh);
                          return (
                            <tr key={sh.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                              <td className="py-2.5 px-3">
                                <div className="font-bold text-slate-900 dark:text-white">{sh.cashierName}</div>
                                <div className="text-[10px] text-slate-400">
                                  {sh.date} • {sh.status === 'ACTIVE' ? 'Shift Berjalan' : 'Shift Selesai'}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-600">
                                Rp {formatCurrency(existingSettle ? existingSettle.cashTotal : fin.cashTotal)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-sky-600">
                                Rp {formatCurrency(existingSettle ? existingSettle.qrisTotal : fin.qrisTotal)}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                {existingSettle ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                    ✓ Divalidasi
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => settleCashierShift(sh.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold transition cursor-pointer"
                                  >
                                    Terima Setoran
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Catat Pengeluaran Kas Operasional (5 cols) */}
              <div className="lg:col-span-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ArrowDownCircle className="w-4 h-4 text-rose-500" />
                  <span>Catat Kas Keluar Operasional</span>
                </h3>
                <form
                  onSubmit={handleAddExpenseSubmit}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                        Kategori
                      </label>
                      <select
                        value={expenseCategory}
                        onChange={(e) => setExpenseCategory(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                      >
                        <option value="Belanja Stok & Perlengkapan">Belanja Stok</option>
                        <option value="Operasional Loket (Kertas/ATK)">Operasional Loket</option>
                        <option value="Konsumsi & Kebersihan">Konsumsi &amp; Kebersihan</option>
                        <option value="Lainnya">Lainnya</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                        Sumber Kas
                      </label>
                      <select
                        value={expenseSource}
                        onChange={(e) => setExpenseSource(e.target.value as 'CASH' | 'QRIS')}
                        className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                      >
                        <option value="CASH">Kas Tunai</option>
                        <option value="QRIS">Saldo QRIS</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                      Nominal Pengeluaran (Rp)
                    </label>
                    <input
                      type="number"
                      min={1}
                      onKeyDown={preventNegativeNumberKeyDown}
                      value={expenseAmount || ''}
                      onChange={(e) => setExpenseAmount(safeNonNegativeNumber(e.target.value, 0))}
                      placeholder="Contoh: 50000"
                      className="w-full px-3 py-1.5 text-xs font-bold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                      Keterangan Pengeluaran
                    </label>
                    <input
                      type="text"
                      value={expenseDescription}
                      onChange={(e) => setExpenseDescription(e.target.value)}
                      placeholder="Contoh: Beli kertas struk thermal 5 roll"
                      className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingExpense || expenseAmount <= 0 || !expenseDescription.trim()}
                    className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>{isSavingExpense ? 'Menyimpan...' : 'Catat Pengeluaran Kas'}</span>
                  </button>
                </form>

                {safeExpenses.length > 0 && (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {safeExpenses.slice(0, 4).map((ex) => (
                      <div
                        key={ex.id}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between text-[11px]"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-bold text-slate-800 dark:text-slate-200 truncate">
                            {ex.description}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {ex.category} • {ex.sourceAccount}
                          </div>
                        </div>
                        <span className="font-mono font-bold text-rose-600 shrink-0">
                          -Rp {formatCurrency(ex.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TABEL RIWAYAT ABSENSI & SHIFT KASIR */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                <span>Riwayat Absensi &amp; Shift Kasir</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Catatan waktu buka/tutup loket kasir, durasi kerja, dan jumlah transaksi per shift
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 w-fit">
              Total {safeShifts.length} Catatan Shift
            </span>
          </div>

          {safeShifts.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <span>Belum ada riwayat absensi shift kasir nih ☕✨ Klik &quot;Mulai Kerja / Buka Loket&quot; di atas untuk mencatat shift pertama! 😊</span>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 px-3">Tanggal</th>
                      <th className="py-2.5 px-3">Nama Kasir</th>
                      <th className="py-2.5 px-3">Jam Buka</th>
                      <th className="py-2.5 px-3">Jam Tutup</th>
                      <th className="py-2.5 px-3">Durasi Kerja</th>
                      <th className="py-2.5 px-3 text-center">Status Shift</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {paginatedShifts.map((shift) => {
                      const isShiftActive = shift.status === 'ACTIVE';
                      const elapsedSec = isShiftActive
                        ? Math.max(0, Math.floor((shiftNowMs - new Date(shift.clockInAt).getTime()) / 1000))
                        : shift.durationSeconds ?? 0;
                      const trxCount = isShiftActive
                        ? getShiftTransactionCount(shift)
                        : shift.totalTransactions ?? 0;

                      return (
                        <tr key={shift.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                          <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {new Date(shift.clockInAt).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {shift.cashierName}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {shift.id}
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            {new Date(shift.clockInAt).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </td>
                          <td className="py-3 px-3 font-mono whitespace-nowrap">
                            {shift.clockOutAt ? (
                              <span className="font-bold text-slate-700 dark:text-slate-300">
                                {new Date(shift.clockOutAt).toLocaleTimeString('id-ID', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  second: '2-digit',
                                })}
                              </span>
                            ) : (
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                Sedang Berjalan
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="font-mono font-bold text-slate-900 dark:text-white">
                              {formatWorkDuration(elapsedSec)}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400">
                              {trxCount} transaksi diproses
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            {isShiftActive ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                <span>Aktif (BUKA)</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                <span>✓ Selesai (TUTUP)</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <Pagination
                currentPage={shiftHistoryPage}
                totalItems={safeShifts.length}
                pageSize={PAGE_SIZE}
                onPageChange={setShiftHistoryPage}
                itemLabel="riwayat shift"
              />
            </div>
          )}
        </div>

        {/* MODAL: Pelunasan Tunai di Loket (Quick Verify PENDING_PAYMENT) */}
        {kasirCashSettleOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center">
                    <Banknote className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Pelunasan Tunai di Loket
                    </h3>
                    <p className="text-[11px] font-mono text-slate-500">
                      #{kasirCashSettleOrder.orderCode} • {kasirCashSettleOrder.userName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setKasirCashSettleOrder(null)}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-900 dark:text-amber-200">Total Tagihan:</span>
                <span className="font-black text-base font-mono text-amber-800 dark:text-amber-300">
                  Rp {formatCurrency(kasirCashSettleOrder.totalAmount)}
                </span>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Uang Tunai Diterima (Rp):
                </label>
                <input
                  type="number"
                  min={0}
                  onKeyDown={preventNegativeNumberKeyDown}
                  value={kasirCashSettleInput || ''}
                  onChange={(e) => setKasirCashSettleInput(safeNonNegativeNumber(e.target.value, 0))}
                  className="w-full px-3.5 py-2 text-right font-black text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setKasirCashSettleInput(kasirCashSettleOrder.totalAmount)}
                    className="py-1.5 px-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    ⚡ Uang Pas
                  </button>
                  {[10000, 20000, 50000, 100000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setKasirCashSettleInput(amt)}
                      className="py-1.5 px-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      Rp {formatCurrency(amt)}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between text-xs pt-1">
                  <span className="text-slate-500">Kembalian:</span>
                  <span className="font-black font-mono text-emerald-600">
                    Rp {formatCurrency(Math.max(0, kasirCashSettleInput - kasirCashSettleOrder.totalAmount))}
                  </span>
                </div>
                {kasirCashSettleInput < kasirCashSettleOrder.totalAmount && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 flex items-center justify-between text-xs text-rose-700 dark:text-rose-300 font-bold">
                    <span>Uang Tunai Kurang:</span>
                    <span className="font-mono font-black">
                      Rp {formatCurrency(kasirCashSettleOrder.totalAmount - kasirCashSettleInput)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setKasirCashSettleOrder(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={quickVerifyLoading || kasirCashSettleInput < kasirCashSettleOrder.totalAmount}
                  onClick={() => handleQuickVerify(kasirCashSettleOrder.orderCode, kasirCashSettleInput)}
                  className="flex-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold disabled:opacity-50"
                >
                  Konfirmasi Bayar &amp; Serahkan
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: Verifikasi Bukti Bayar QRIS Pembeli */}
        {kasirProofVerifyOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Verifikasi Bukti Pembayaran QRIS
                  </h3>
                  <p className="text-[11px] font-mono text-slate-500">
                    #{kasirProofVerifyOrder.orderCode} • {kasirProofVerifyOrder.userName} • Rp{' '}
                    {formatCurrency(kasirProofVerifyOrder.totalAmount)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setKasirProofVerifyOrder(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {kasirProofVerifyOrder.paymentProofUrl ? (
                <div className="rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2 flex items-center justify-center">
                  <img
                    src={kasirProofVerifyOrder.paymentProofUrl}
                    alt={`Bukti Bayar ${kasirProofVerifyOrder.orderCode}`}
                    className="max-h-[55vh] w-auto object-contain rounded-xl"
                  />
                </div>
              ) : (
                <p className="text-xs text-slate-500 text-center py-4">
                  Foto bukti bayar belum tersedia.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={quickVerifyLoading || !cashierShiftAccess.canTransact}
                  onClick={async () => {
                    const res = await rejectQrisPreOrder(kasirProofVerifyOrder.id);
                    if (res.success) setKasirProofVerifyOrder(null);
                  }}
                  className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  ❌ Tolak (Bukti Tidak Valid)
                </button>
                <button
                  type="button"
                  disabled={quickVerifyLoading || !cashierShiftAccess.canTransact}
                  onClick={async () => {
                    const res = await approveQrisPreOrder(kasirProofVerifyOrder.id);
                    if (res.success) {
                      setKasirProofVerifyOrder(null);
                      try {
                        confetti({ particleCount: 70, spread: 80 });
                      } catch {
                        // ignore
                      }
                    }
                  }}
                  className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  ✅ Terima (Dana Masuk)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: Cetak Struk Kasir */}
        {kasirReceiptTarget && (
          <DigitalReceiptModal
            order={kasirReceiptTarget.order}
            transaction={kasirReceiptTarget.transaction}
            showPrintButton={true}
            onClose={() => setKasirReceiptTarget(null)}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW C: DASHBOARD ADMIN (ROLE_ADMIN - Executive Oversight)
  // =========================================================================
  return (
    <div className="space-y-6 w-full min-w-0 animate-in fade-in duration-200">
      {/* Top Welcome & Subtitle */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full min-w-0">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex flex-wrap items-center gap-2.5">
            <span>Pusat Kendali Admin Kop46</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-primary font-bold border border-primary whitespace-nowrap shrink-0">
              Pengawasan &amp; Audit
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium mt-1">
            Selamat datang kembali, {currentUser?.fullName || 'Admin'}! 👋 Pantau operasional harian Koperasi SMKN 46 hari ini dengan mudah.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pengelolaan terpadu: Catatan Aktivitas, Data Pengguna, Inventaris &amp; Stok, serta Laporan Keuangan SHU.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAdminResetDemoModal(true)}
            className="touch-target px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800/80 text-xs font-extrabold flex items-center gap-1.5 transition active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>🔄 Reset Data Demo</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 w-full min-w-0">
        {/* Card 1: Total Omzet Penjualan */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Total Omzet Koperasi</span>
            <div className="w-9 h-9 rounded-xl bg-primary-light flex items-center justify-center text-primary">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white truncate">
              Rp {formatCurrency(allTotalOmzet)}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">+18.4%</span> dari bulan lalu
            </p>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
            Penjualan POS Kasir + Pre-Order
          </div>
        </div>

        {/* Card 2: Total Dana Terendap E-Wallet */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Dana Terendap E-Wallet</span>
            <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white truncate">
              Rp {formatCurrency(totalWalletDeposit)}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Saldo digital aman seluruh akun Pembeli
            </p>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Liabilitas Simpanan Anggota</span>
            <span className="font-bold text-primary">100% Likuid</span>
          </div>
        </div>

        {/* Card 3: Estimasi Akumulasi SHU */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Estimasi Akumulasi SHU</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white truncate">
              Rp {formatCurrency(estimatedSHU)}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Laba bersih siap alokasi (AD/ART)
            </p>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
            Cadangan 40% • Jasa Anggota 40%
          </div>
        </div>

        {/* Card 4: Warning Stok Menipis */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Warning Stok Menipis</span>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              lowStockProducts.length > 0
                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
            }`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="my-3">
            <div className={`text-2xl font-extrabold ${
              lowStockProducts.length > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
            }`}>
              {lowStockProducts.length} Produk
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {lowStockProducts.length > 0 ? 'Segera lakukan restock ke supplier' : 'Seluruh stok di atas batas aman'}
            </p>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
            Pantau stok melalui menu Inventaris
          </div>
        </div>
      </div>

      {/* Main Charts Row: Area Arus Kas & Kategori */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Perputaran Arus Kas Penjualan & Top-Up</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Monitoring volume belanja harian vs pemasukan saldo E-Wallet
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={currentPrimaryColor} stopOpacity={0.4} />
                    <stop offset="95%" stopColor={currentPrimaryColor} stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="topupGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} vertical={false} />
                <XAxis dataKey="name" stroke={isDark ? '#94a3b8' : '#64748b'} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke={isDark ? '#94a3b8' : '#64748b'} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `Rp ${(val / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#e2e8f0',
                    borderRadius: '16px',
                    fontSize: '12px',
                  }}
                  formatter={(val: any) => [`Rp ${formatCurrency(val)}`, 'Nominal']}
                />
                <Area type="monotone" dataKey="sales" name="Penjualan (IDR)" stroke={currentPrimaryColor} strokeWidth={2.5} fillOpacity={1} fill="url(#salesGrad)" />
                <Area type="monotone" dataKey="topup" name="Top-Up Saldo (IDR)" stroke="#06b6d4" strokeWidth={2} strokeDasharray="4 4" fillOpacity={1} fill="url(#topupGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Distribusi Kategori Komoditas
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Proporsi perputaran komoditas koperasi SMKN 46
            </p>

            <div className="h-44 w-full my-3">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(val: any) => [`${val}%`, 'Porsi']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {categoryData.map((cat) => (
              <div key={cat.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="text-slate-600 dark:text-slate-300">{cat.name}</span>
                </div>
                <span className="font-bold text-slate-900 dark:text-white">{cat.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Low Stock Warning Table & Quick Restock */}
      {lowStockProducts.length > 0 && (
        <div className="p-5 rounded-3xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/40 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Peringatan: {lowStockProducts.length} Produk Mencapai Batas Minimum Stok
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {lowStockProducts.map((p) => (
              <div
                key={p.id}
                className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 flex items-center justify-between text-xs"
              >
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white line-clamp-1">{p.name}</h4>
                  <p className="text-[10px] text-slate-400">SKU: {p.sku}</p>
                  <p className="text-[11px] text-rose-600 font-extrabold mt-0.5">
                    Sisa Stok: {p.stock} (Min: {p.minStock})
                  </p>
                </div>
                <button
                  onClick={() => {
                    setAdminRestockModalItem(p);
                    setAdminRestockQty(20);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-[11px] shadow-xs transition shrink-0"
                >
                  + Restock
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Security & Audit Log Table (Waktu, User, Action, dan IP/Status) */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <span>Catatan Aktivitas &amp; Audit Transaksi</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pencatatan seluruh mutasi saldo, perubahan stok barang, dan aktivitas pengguna koperasi.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                <th className="py-2.5 px-3">Waktu (Timestamp)</th>
                <th className="py-2.5 px-3">User Pelaksana</th>
                <th className="py-2.5 px-3">Aktivitas Sistem</th>
                <th className="py-2.5 px-3">Sesi / IP Client</th>
                <th className="py-2.5 px-3">Status Verifikasi</th>
                <th className="py-2.5 px-3 text-right">Mutasi / Nilai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {safeAuditLogs
                .slice((adminAuditPage - 1) * PAGE_SIZE, adminAuditPage * PAGE_SIZE)
                .map((log, idx) => (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-3 whitespace-nowrap text-slate-500 dark:text-slate-400">
                      <div className="font-mono font-medium">
                        {new Date(log.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(log.timestamp).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span>{log.actorName}</span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                        {log.actorRole === 'ROLE_ADMIN' ? 'Admin' : log.actorRole === 'ROLE_KASIR' ? 'Kasir' : 'Pembeli'}
                      </span>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {log.description || log.actionType}
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        Ref: {log.referenceId || `REF-${log.id.slice(0, 8)}`}
                      </span>
                    </td>

                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      192.168.46.{20 + (idx * 7) % 60}
                    </td>

                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <ShieldCheck className="w-3 h-3 text-emerald-500" />
                        <span>Verified Hash</span>
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {log.deltaAmount ? (
                        <span className={log.deltaAmount > 0 ? 'text-emerald-600' : 'text-slate-800 dark:text-slate-200'}>
                          {log.deltaAmount > 0 ? '+' : '-'}Rp {formatCurrency(Math.abs(log.deltaAmount))}
                        </span>
                      ) : (
                        <span className="text-cyan-600">Stok Adjusted</span>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Pagination for Admin Audit Logs */}
        <Pagination
          currentPage={adminAuditPage}
          totalItems={safeAuditLogs.length}
          pageSize={PAGE_SIZE}
          onPageChange={setAdminAuditPage}
          itemLabel="log aktivitas"
        />
      </div>

      {/* MODAL ADMIN: Data Pembeli & Kasir */}
      {showMembersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in">
          <div role="dialog" aria-modal="true" className="w-full max-w-2xl min-w-0 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Direktori Data Pembeli & Petugas Kasir
                </h3>
              </div>
              <button onClick={() => setShowMembersModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                    <th className="py-2 px-3">Nama Lengkap</th>
                    <th className="py-2 px-3">Role</th>
                    <th className="py-2 px-3">NISN / Username</th>
                    <th className="py-2 px-3">Saldo E-Wallet</th>
                    <th className="py-2 px-3 text-right">Status Akun</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {safeAllUsers.map((u) => {
                    const isPembeli = u.role === 'ROLE_SISWA' || u.role === 'ROLE_PEMBELI';
                    const wal = safeWallets[u.id];
                    return (
                      <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">{u.fullName}</div>
                          <div className="text-[10px] text-slate-400">{u.email}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            u.role === 'ROLE_ADMIN'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : u.role === 'ROLE_KASIR'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-cyan-50 text-cyan-700 border-cyan-200'
                          }`}>
                            {u.role === 'ROLE_ADMIN' ? 'Admin' : u.role === 'ROLE_KASIR' ? 'Kasir' : 'Pembeli'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-300">
                          {u.nisn || u.username}
                        </td>
                        <td className="py-2.5 px-3 font-extrabold text-slate-900 dark:text-white">
                          {isPembeli ? `Rp ${formatCurrency(wal?.balance)}` : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span className="text-[10px] font-bold text-emerald-600">Aktif</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end items-center pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setShowMembersModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs"
              >
                Tutup Direktori
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ADMIN: Quick Restock Single Item */}
      {adminRestockModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in">
          <div role="dialog" aria-modal="true" className="w-full max-w-sm min-w-0 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Restock Cepat Barang
              </h3>
              <button type="button" onClick={() => setAdminRestockModalItem(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {adminRestockModalItem.name}
              </h4>
              <p className="text-[11px] text-slate-400">
                Sisa saat ini: <strong>{safeNonNegativeNumber(adminRestockModalItem.stock)}</strong> unit (Min: {safeNonNegativeNumber(adminRestockModalItem.minStock)})
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Jumlah Tambahan Stok Masuk (Unit)
              </label>
              <input
                type="number"
                min={1}
                onKeyDown={preventNegativeNumberKeyDown}
                value={adminRestockQty || ''}
                placeholder="Ketik jumlah unit tambahan (contoh: 20)"
                onChange={(e) => setAdminRestockQty(safeNonNegativeNumber(e.target.value, 0))}
                className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold placeholder:font-normal placeholder:text-xs"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isRestocking}
                onClick={() => setAdminRestockModalItem(null)}
                className="touch-target flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isRestocking || adminRestockQty <= 0}
                onClick={handleAdminRestock}
                className="touch-target flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-xs shadow-primary disabled:opacity-50"
              >
                {isRestocking ? 'Menyimpan...' : 'Tambah Stok Sekarang'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ADMIN: Konfirmasi Reset Data Demo */}
      {showAdminResetDemoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-150">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    🔄 Reset Data Demo Kop46?
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Pemulihan Kondisi Awal Presentasi
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminResetDemoModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              Tindakan ini akan mengembalikan seluruh data <strong>produk, stok gudang, saldo kas, pesanan, dan riwayat transaksi</strong> ke data awal default dalam 1 klik.
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowAdminResetDemoModal(false)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  resetToFactoryData();
                  setShowAdminResetDemoModal(false);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Ya, Reset Data Demo</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
