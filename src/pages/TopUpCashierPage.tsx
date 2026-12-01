import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth, getUsersFromStorage } from '../context/AuthContext';
import { Transaction, User, Wallet, Order, AuditLedgerEntry } from '../types';
import {
  Banknote,
  Search,
  WalletCards,
  Printer,
  Clock,
  ShieldCheck,
  Sparkles,
  Receipt,
  ShoppingCart,
  QrCode,
  Layers,
  Lock,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Pagination } from '../components/common/Pagination';
import { TopUpReceiptModal } from '../components/common/TopUpReceiptModal';
import {
  formatCurrency,
  isPlainObject,
  preventNegativeNumberKeyDown,
  runWithCooldown,
  safeArray,
  safeNonNegativeNumber,
  safeStorageGet,
} from '../utils/safeDataUtils';

type ActivityTabFilter = 'ALL' | 'TOP_UP' | 'SALES';

interface UnifiedCashierLogRow {
  id: string;
  code: string;
  timestamp: string;
  category: 'TOP_UP' | 'POS' | 'PRE_ORDER';
  badgeLabel: string;
  buyerName: string;
  buyerNisn: string;
  buyerClass: string;
  cashierId?: string;
  cashierName: string;
  paymentLabel: string;
  detailText: string;
  amount: number;
  isCredit: boolean;
  statusLabel: string;
  statusTone: 'emerald' | 'indigo' | 'teal' | 'amber' | 'rose';
  originalTopUpTrx?: Transaction;
}

export const TopUpCashierPage: React.FC = () => {
  const { wallets, topUpWallet, transactions, orders, auditLogs, cashierShiftAccess, addToast } = useApp();
  const { currentUser, allUsers } = useAuth();

  // Dynamic real-time sync with localStorage (kop46_users_db & kop46_wallets)
  const [syncedStorageUsers, setSyncedStorageUsers] = useState<User[]>(() => getUsersFromStorage());
  const [syncedStorageWallets, setSyncedStorageWallets] = useState<Record<string, Wallet>>(() =>
    safeStorageGet<Record<string, Wallet>>(
      'kop46_wallets',
      {},
      (v): v is Record<string, Wallet> => isPlainObject(v)
    )
  );

  useEffect(() => {
    const syncFromLocal = () => {
      setSyncedStorageUsers(getUsersFromStorage());
      setSyncedStorageWallets(
        safeStorageGet<Record<string, Wallet>>(
          'kop46_wallets',
          {},
          (v): v is Record<string, Wallet> => isPlainObject(v)
        )
      );
    };
    syncFromLocal();
    window.addEventListener('storage', syncFromLocal);
    window.addEventListener('focus', syncFromLocal);
    window.addEventListener('kop46:wallet-sync', syncFromLocal);
    window.addEventListener('kop46:users-sync', syncFromLocal);
    return () => {
      window.removeEventListener('storage', syncFromLocal);
      window.removeEventListener('focus', syncFromLocal);
      window.removeEventListener('kop46:wallet-sync', syncFromLocal);
      window.removeEventListener('kop46:users-sync', syncFromLocal);
    };
  }, [allUsers, wallets]);

  // Student filter and selection (100% dynamic from kop46_users_db localStorage)
  const studentUsers = useMemo(() => {
    const source = syncedStorageUsers.length > 0 ? syncedStorageUsers : safeArray(allUsers);
    return source.filter(
      (u) => u?.role === 'ROLE_SISWA' || u?.role === 'ROLE_PEMBELI'
    );
  }, [syncedStorageUsers, allUsers]);

  const [searchStudentQuery, setSearchStudentQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(() => studentUsers[0]?.id || '');
  const [topUpAmount, setTopUpAmount] = useState<number>(50000);
  const [isProcessing, setIsProcessing] = useState(false);

  // Success & Reprint Receipt Modal State
  const [activeReceiptTrx, setActiveReceiptTrx] = useState<Transaction | null>(null);
  const [receiptMode, setReceiptMode] = useState<'kasir-success' | 'kasir-reprint'>('kasir-success');

  // Filtered student list for quick search
  const filteredStudents = useMemo(
    () =>
      studentUsers.filter((s) => {
        const q = searchStudentQuery.toLowerCase();
        return (
          (s?.fullName || '').toLowerCase().includes(q) ||
          (s?.nisn && s.nisn.toLowerCase().includes(q)) ||
          (s?.kelas && s.kelas.toLowerCase().includes(q)) ||
          (s?.username && s.username.toLowerCase().includes(q))
        );
      }),
    [studentUsers, searchStudentQuery]
  );

  // Keep selectedStudentId synchronized with dynamically loaded/filtered buyer list
  useEffect(() => {
    if (filteredStudents.length === 0) return;
    if (!selectedStudentId || !filteredStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(filteredStudents[0].id);
    }
  }, [filteredStudents, selectedStudentId]);

  const getBuyerBalance = (userId: string): number =>
    safeNonNegativeNumber(wallets?.[userId]?.balance ?? syncedStorageWallets?.[userId]?.balance, 0);

  const selectedStudent = studentUsers.find((s) => s.id === selectedStudentId);
  const selectedStudentWallet = selectedStudent
    ? wallets?.[selectedStudent.id] ??
      syncedStorageWallets?.[selectedStudent.id] ?? {
        id: `wal_${selectedStudent.id}`,
        userId: selectedStudent.id,
        balance: 0,
        dailySpent: 0,
        dailyLimit: selectedStudent.spendingLimit || 50000,
        lastSpentDate: new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString(),
      }
    : null;

  // History table pagination, activity tabs, shift filter & search
  const [activityTab, setActivityTab] = useState<ActivityTabFilter>('ALL');
  const [historySearch, setHistorySearch] = useState('');
  const [historyPage, setHistoryPage] = useState(1);
  const [cashierFilter, setCashierFilter] = useState<'ALL_CASHIERS' | 'MY_SHIFT'>('ALL_CASHIERS');
  const PAGE_SIZE = 10;

  // Today's date string YYYY-MM-DD
  const todayStr = new Date().toISOString().split('T')[0];

  // All TOP_UP transactions for top summary cards
  const allTopUpTransactions = safeArray(transactions).filter((t) => t?.type === 'TOP_UP');
  const todayTopUpTransactions = allTopUpTransactions.filter((t) =>
    t?.createdAt?.startsWith(todayStr)
  );
  const todayTopUpTotalAmount = todayTopUpTransactions.reduce(
    (sum, t) => sum + safeNonNegativeNumber(t?.amount, 0),
    0
  );

  // Filter transactions processed specifically by the active cashier
  const isMyShiftActor = (actorId?: string, actorName?: string) => {
    if (!currentUser) return true;
    return (
      actorId === currentUser.id ||
      (actorName &&
        currentUser.fullName &&
        actorName.toLowerCase().includes(currentUser.fullName.toLowerCase())) ||
      (actorName &&
        currentUser.username &&
        actorName.toLowerCase().includes(currentUser.username.toLowerCase()))
    );
  };

  const myShiftTopUpTransactions = allTopUpTransactions.filter((t) =>
    isMyShiftActor(t?.cashierId, t?.cashierName)
  );
  const myShiftTodayTransactions = myShiftTopUpTransactions.filter((t) =>
    t?.createdAt?.startsWith(todayStr)
  );
  const myShiftTodayTotal = myShiftTodayTransactions.reduce(
    (sum, t) => sum + safeNonNegativeNumber(t?.amount, 0),
    0
  );

  // Build unified cashier activity list (POS sales, Pre-Order handovers, Top-Up deposits)
  const unifiedLogs = useMemo<UnifiedCashierLogRow[]>(() => {
    const safeOrders = safeArray<Order>(orders);
    const safeAudits = safeArray<AuditLedgerEntry>(auditLogs);
    const safeTrxs = safeArray<Transaction>(transactions);

    const userMapById = new Map<string, User>();
    const userMapByUsername = new Map<string, User>();
    const combinedUsers = syncedStorageUsers.length > 0 ? syncedStorageUsers : safeArray(allUsers);
    for (const u of combinedUsers) {
      if (u?.id) userMapById.set(u.id, u);
      if (u?.username) userMapByUsername.set(u.username.toLowerCase(), u);
    }

    const orderByCode = new Map<string, Order>();
    for (const o of safeOrders) {
      if (o?.orderCode) {
        orderByCode.set(o.orderCode.toUpperCase(), o);
      }
    }

    const handoverByOrderCode = new Map<string, AuditLedgerEntry>();
    for (const log of safeAudits) {
      if (log?.actionType === 'PRE_ORDER_COMPLETED' && log?.referenceId) {
        const key = log.referenceId.toUpperCase();
        if (!handoverByOrderCode.has(key)) {
          handoverByOrderCode.set(key, log);
        }
      }
    }

    const rows: UnifiedCashierLogRow[] = [];
    const seenOrderCodes = new Set<string>();

    const formatPaymentMethod = (method?: string) => {
      if (method === 'CASH') return 'Tunai';
      if (method === 'QRIS') return 'QRIS';
      if (method === 'WALLET') return 'Saldo E-Wallet';
      return method || 'Loket';
    };

    for (const trx of safeTrxs) {
      if (!trx) continue;
      const matchedUser =
        (trx.userId ? userMapById.get(trx.userId) : undefined) ||
        (trx.username ? userMapByUsername.get(trx.username.toLowerCase()) : undefined);

      if (trx.type === 'TOP_UP') {
        const amt = safeNonNegativeNumber(trx.amount, 0);
        const prev = trx.previousBalance ?? Math.max(0, (trx.finalBalance ?? amt) - amt);
        const fin = trx.finalBalance ?? prev + amt;

        rows.push({
          id: trx.id,
          code: trx.transactionNumber || trx.referenceId || '-',
          timestamp: trx.createdAt,
          category: 'TOP_UP',
          badgeLabel: 'Top-Up Saldo',
          buyerName: trx.userName || matchedUser?.fullName || 'Pembeli',
          buyerNisn: trx.userNisn || matchedUser?.nisn || '-',
          buyerClass: trx.userClass || matchedUser?.kelas || '-',
          cashierId: trx.cashierId,
          cashierName: trx.cashierName || 'Petugas Kasir',
          paymentLabel: 'Tunai Loket',
          detailText: `Saldo Rp ${formatCurrency(prev)} → Rp ${formatCurrency(fin)}`,
          amount: amt,
          isCredit: true,
          statusLabel: '✓ Berhasil',
          statusTone: 'emerald',
          originalTopUpTrx: trx,
        });
      } else if (trx.type === 'POS_PURCHASE') {
        const amt = safeNonNegativeNumber(trx.amount, 0);
        rows.push({
          id: trx.id,
          code: trx.transactionNumber || trx.referenceId || '-',
          timestamp: trx.createdAt,
          category: 'POS',
          badgeLabel: 'Penjualan POS',
          buyerName: trx.userName || 'Pelanggan Umum',
          buyerNisn: trx.userNisn || matchedUser?.nisn || '-',
          buyerClass: trx.userClass || matchedUser?.kelas || 'Pembelian Langsung',
          cashierId: trx.cashierId,
          cashierName: trx.cashierName || 'Petugas Kasir',
          paymentLabel: formatPaymentMethod(trx.paymentMethod),
          detailText: trx.description || 'Transaksi penjualan langsung loket POS',
          amount: amt,
          isCredit: false,
          statusLabel: '✓ Lunas',
          statusTone: 'indigo',
        });
      } else if (trx.type === 'PRE_ORDER') {
        const orderKey = (trx.referenceId || '').toUpperCase();
        if (orderKey) seenOrderCodes.add(orderKey);
        const matchedOrder = orderKey ? orderByCode.get(orderKey) : undefined;
        const handoverLog = orderKey ? handoverByOrderCode.get(orderKey) : undefined;

        const isCompleted = matchedOrder?.status === 'COMPLETED' || Boolean(handoverLog);
        const isCancelled = matchedOrder?.status === 'CANCELLED';

        const matchedItems = safeArray(matchedOrder?.items);
        const itemSummary = matchedItems.length
          ? matchedItems.map((i) => `${i?.productName || 'Produk'} (${i?.quantity ?? 0}x)`).join(', ')
          : trx.description || `Pre-Order #${trx.referenceId || '-'}`;

        rows.push({
          id: trx.id,
          code: matchedOrder?.orderCode || trx.referenceId || trx.transactionNumber || '-',
          timestamp: handoverLog?.timestamp || trx.createdAt,
          category: 'PRE_ORDER',
          badgeLabel: isCompleted
            ? 'Serah Terima Pre-Order'
            : isCancelled
            ? 'Pre-Order Batal'
            : 'Pre-Order Masuk',
          buyerName: matchedOrder?.userName || trx.userName || matchedUser?.fullName || 'Pembeli',
          buyerNisn: matchedOrder?.userNisn || trx.userNisn || matchedUser?.nisn || '-',
          buyerClass: matchedOrder?.userClass || trx.userClass || matchedUser?.kelas || '-',
          cashierId: handoverLog?.actorId || trx.cashierId,
          cashierName:
            handoverLog?.actorName ||
            trx.cashierName ||
            (isCompleted ? 'Kasir Loket' : 'Menunggu Diambil'),
          paymentLabel: formatPaymentMethod(matchedOrder?.paymentMethod || trx.paymentMethod),
          detailText: itemSummary,
          amount: safeNonNegativeNumber(trx.amount, matchedOrder?.totalAmount ?? 0),
          isCredit: false,
          statusLabel: isCompleted
            ? '✓ Diserahkan'
            : isCancelled
            ? 'Dibatalkan'
            : 'Siap Diambil',
          statusTone: isCompleted ? 'teal' : isCancelled ? 'rose' : 'amber',
        });
      }
    }

    // Include any Pre-Orders or handover logs that do not have a Transaction record
    for (const order of safeOrders) {
      if (!order?.orderCode) continue;
      const key = order.orderCode.toUpperCase();
      if (seenOrderCodes.has(key)) continue;
      seenOrderCodes.add(key);

      const handoverLog = handoverByOrderCode.get(key);
      const isCompleted = order.status === 'COMPLETED' || Boolean(handoverLog);
      const isCancelled = order.status === 'CANCELLED';
      const orderItems = safeArray(order?.items);
      const itemSummary = orderItems.length
        ? orderItems.map((i) => `${i?.productName || 'Produk'} (${i?.quantity ?? 0}x)`).join(', ')
        : `Pesanan #${order.orderCode}`;

      rows.push({
        id: `ord_row_${order.id}`,
        code: order.orderCode,
        timestamp: handoverLog?.timestamp || order.createdAt,
        category: 'PRE_ORDER',
        badgeLabel: isCompleted
          ? 'Serah Terima Pre-Order'
          : isCancelled
          ? 'Pre-Order Batal'
          : 'Pre-Order Masuk',
        buyerName: order.userName || 'Pembeli',
        buyerNisn: order.userNisn || '-',
        buyerClass: order.userClass || '-',
        cashierId: handoverLog?.actorId,
        cashierName: handoverLog?.actorName || (isCompleted ? 'Kasir Loket' : 'Menunggu Diambil'),
        paymentLabel: formatPaymentMethod(order.paymentMethod),
        detailText: itemSummary,
        amount: safeNonNegativeNumber(order.totalAmount, 0),
        isCredit: false,
        statusLabel: isCompleted ? '✓ Diserahkan' : isCancelled ? 'Dibatalkan' : 'Siap Diambil',
        statusTone: isCompleted ? 'teal' : isCancelled ? 'rose' : 'amber',
      });
    }

    for (const [key, log] of handoverByOrderCode.entries()) {
      if (seenOrderCodes.has(key)) continue;
      seenOrderCodes.add(key);
      rows.push({
        id: `adt_row_${log.id}`,
        code: log.referenceId,
        timestamp: log.timestamp,
        category: 'PRE_ORDER',
        badgeLabel: 'Serah Terima Pre-Order',
        buyerName: log.description.replace(/^Penyerahan barang Pre-Order #\S+ kepada\s*/i, '') || 'Pembeli',
        buyerNisn: '-',
        buyerClass: '-',
        cashierId: log.actorId,
        cashierName: log.actorName || 'Kasir Loket',
        paymentLabel: 'QR Pass',
        detailText: log.description,
        amount: safeNonNegativeNumber(Math.abs(log.deltaAmount ?? 0), 0),
        isCredit: false,
        statusLabel: '✓ Diserahkan',
        statusTone: 'teal',
      });
    }

    return rows.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [transactions, orders, auditLogs, syncedStorageUsers, allUsers]);

  // Apply shift filter first so tab counts stay accurate for the selected scope
  const scopedLogs = useMemo(
    () =>
      cashierFilter === 'MY_SHIFT'
        ? unifiedLogs.filter((row) => isMyShiftActor(row.cashierId, row.cashierName))
        : unifiedLogs,
    [unifiedLogs, cashierFilter, currentUser]
  );

  const tabCounts = useMemo(
    () => ({
      ALL: scopedLogs.length,
      TOP_UP: scopedLogs.filter((r) => r.category === 'TOP_UP').length,
      SALES: scopedLogs.filter((r) => r.category === 'POS' || r.category === 'PRE_ORDER').length,
    }),
    [scopedLogs]
  );

  // Filter by selected activity tab & search query
  const filteredHistory = useMemo(() => {
    const byTab = scopedLogs.filter((row) => {
      if (activityTab === 'TOP_UP') return row.category === 'TOP_UP';
      if (activityTab === 'SALES') return row.category === 'POS' || row.category === 'PRE_ORDER';
      return true;
    });

    const q = historySearch.trim().toLowerCase();
    if (!q) return byTab;

    return byTab.filter(
      (row) =>
        row.code.toLowerCase().includes(q) ||
        row.buyerName.toLowerCase().includes(q) ||
        row.buyerNisn.toLowerCase().includes(q) ||
        row.buyerClass.toLowerCase().includes(q) ||
        row.cashierName.toLowerCase().includes(q) ||
        row.detailText.toLowerCase().includes(q) ||
        row.badgeLabel.toLowerCase().includes(q)
    );
  }, [scopedLogs, activityTab, historySearch]);

  const totalHistoryPages = Math.max(1, Math.ceil(filteredHistory.length / PAGE_SIZE));
  const safeHistoryPage = Math.min(Math.max(1, historyPage), totalHistoryPages);
  const paginatedHistory = filteredHistory.slice(
    (safeHistoryPage - 1) * PAGE_SIZE,
    safeHistoryPage * PAGE_SIZE
  );

  const handleProcessTopUp = async () => {
    if (!cashierShiftAccess.canTransact) {
      addToast({
        type: 'warning',
        title: cashierShiftAccess.isLockedByOther ? 'Shift Kasir Terkunci' : 'Loket Belum Dibuka',
        message: cashierShiftAccess.bannerMessage,
      });
      return;
    }
    if (isProcessing) return;
    if (!selectedStudent) {
      addToast({
        type: 'error',
        title: 'Siswa Belum Dipilih',
        message: 'Silakan pilih siswa penerima top-up terlebih dahulu.',
      });
      return;
    }

    const safeAmount = safeNonNegativeNumber(topUpAmount, 0);
    if (!safeAmount || safeAmount <= 0) {
      addToast({
        type: 'warning',
        title: 'Nominal Tidak Valid',
        message: 'Masukkan nominal top-up lebih dari Rp 0.',
      });
      return;
    }

    await runWithCooldown(setIsProcessing, async () => {
      const res = await topUpWallet(
        selectedStudent.id,
        safeAmount,
        currentUser?.id || 'kasir',
        currentUser?.fullName || 'Petugas Kasir',
        {
          fullName: selectedStudent.fullName,
          nisn: selectedStudent.nisn,
          kelas: selectedStudent.kelas,
          username: selectedStudent.username,
        }
      );

      if (res.success && res.transaction) {
        setSyncedStorageWallets(
          safeStorageGet<Record<string, Wallet>>(
            'kop46_wallets',
            {},
            (v): v is Record<string, Wallet> => isPlainObject(v)
          )
        );
        setReceiptMode('kasir-success');
        setActiveReceiptTrx(res.transaction);
        try {
          confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
        } catch {
          // ignore
        }
      }
    }, 550);
  };

  const handleOpenReprint = (trx: Transaction) => {
    setReceiptMode('kasir-reprint');
    setActiveReceiptTrx(trx);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 pb-16 w-full min-w-0">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5 break-words">
            <WalletCards className="w-6 h-6 text-primary shrink-0" />
            <span className="truncate">Top-Up & Riwayat Transaksi</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Loket Pengisian Saldo Tunai & Log Terpadu Aktivitas Kasir Kop46 SMKN 46 Jakarta
          </p>
        </div>

        {/* Quick Shift Summary Badge */}
        <div className="flex items-center gap-3 shrink-0">
          {cashierShiftAccess.canTransact ? (
            <div className="px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-2.5 text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span className="text-slate-500 dark:text-slate-400">Kasir Bertugas:</span>
              <strong className="text-slate-900 dark:text-white font-bold truncate max-w-[160px]">
                {currentUser?.fullName}
              </strong>
            </div>
          ) : (
            <div className="px-3.5 py-2 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 shadow-xs flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300 font-bold">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>
                {cashierShiftAccess.isLockedByOther
                  ? `Terkunci (${cashierShiftAccess.holderName})`
                  : 'Loket Belum Dibuka'}
              </span>
            </div>
          )}
        </div>
      </div>

      {!cashierShiftAccess.canTransact && (
        <div
          className={`p-4 rounded-2xl border flex items-start gap-3 text-xs sm:text-sm ${
            cashierShiftAccess.isLockedByOther
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
          }`}
        >
          <Lock className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-extrabold">
              {cashierShiftAccess.isLockedByOther
                ? 'Akses Top-Up Saldo Dinonaktifkan'
                : 'Loket Kasir Belum Dibuka'}
            </div>
            <div className="text-xs leading-relaxed">
              {cashierShiftAccess.bannerMessage}
            </div>
          </div>
        </div>
      )}

      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3.5 w-full min-w-0">
          <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Banknote className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">
              Setoran Top-Up Hari Ini
            </div>
            <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5 truncate">
              Rp {formatCurrency(todayTopUpTotalAmount)}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3.5 w-full min-w-0">
          <div className="w-11 h-11 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Receipt className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">
              Frekuensi Transaksi Hari Ini
            </div>
            <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
              {todayTopUpTransactions.length} Struk Terbit
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3.5 w-full min-w-0">
          <div className="w-11 h-11 rounded-xl bg-cyan-100 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">
              Biaya Admin Transaksi
            </div>
            <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
              Rp 0 (100% Gratis)
            </div>
          </div>
        </div>
      </div>

      {/* Main Top-Up Form and Student Info Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start min-w-0">
        {/* Left Form: Select Student & Amount (7 cols) */}
        <div className="lg:col-span-7 p-4 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5 w-full min-w-0">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Formulir Setoran Tunai Loket
              </h2>
            </div>
            <span className="text-xs text-slate-400">Pemberian Saldo Tunai Siswa</span>
          </div>

          {/* Search & Select Student */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              1. Cari Akun Siswa (NISN / Username / Nama)
            </label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchStudentQuery}
                onChange={(e) => setSearchStudentQuery(e.target.value)}
                placeholder="Ketik NISN, username, atau nama lengkap siswa..."
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Student Dropdown / Quick Selector */}
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white font-bold focus:ring-2 focus:ring-primary cursor-pointer"
            >
              {filteredStudents.length === 0 ? (
                <option value="">Tidak ada pembeli ditemukan</option>
              ) : (
                filteredStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.nisn || s.username || s.id}) - Saldo: Rp {formatCurrency(getBuyerBalance(s.id))}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Selected Student Highlight Card */}
          {selectedStudent && selectedStudentWallet && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50/60 to-purple-50/60 dark:from-indigo-950/30 dark:to-purple-950/30 border border-indigo-100 dark:border-indigo-900/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-primary text-white flex items-center justify-center font-black text-sm shrink-0 shadow-xs">
                  {selectedStudent.fullName.charAt(0)}
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {selectedStudent.fullName}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    NISN: <span className="font-mono font-bold">{selectedStudent.nisn || '-'}</span> • Kelas: <span className="font-semibold">{selectedStudent.kelas || '-'}</span>
                  </p>
                </div>
              </div>

              <div className="sm:text-right w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-indigo-200/50">
                <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                  Saldo Saat Ini
                </div>
                <div className="text-base font-black text-slate-900 dark:text-white">
                  Rp {formatCurrency(selectedStudentWallet?.balance ?? 0)}
                </div>
              </div>
            </div>
          )}

          {/* Nominal Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              2. Nominal Top-Up Saldo (Rp)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {[10000, 20000, 50000, 100000, 150000, 200000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setTopUpAmount(amt)}
                  className={`py-2 px-1 text-center rounded-xl text-xs font-black border transition-all active:scale-95 cursor-pointer ${
                    topUpAmount === amt
                      ? 'bg-primary text-white border-primary shadow-primary'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-primary'
                  }`}
                >
                  Rp {(amt / 1000).toFixed(0)}k
                </button>
              ))}
            </div>

            <div className="relative mt-2">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">
                Rp
              </span>
              <input
                type="number"
                min={0}
                step="1000"
                value={topUpAmount || ''}
                onKeyDown={preventNegativeNumberKeyDown}
                onChange={(e) => setTopUpAmount(e.target.value === '' ? 0 : safeNonNegativeNumber(e.target.value, 0))}
                placeholder="Ketik jumlah uang tunai (contoh: 20000)"
                className="w-full pl-10 pr-4 py-2.5 text-sm sm:text-base rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-extrabold focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          {/* Summary / Calculation Box */}
          {selectedStudentWallet && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-xs space-y-2">
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                <span>Saldo Sebelum Top-Up:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  Rp {formatCurrency(selectedStudentWallet?.balance ?? 0)}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                <span>Nominal Masuk (Tunai):</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  + Rp {formatCurrency(topUpAmount ?? 0)}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                <span>Biaya Admin Loket:</span>
                <span className="font-bold text-emerald-600">Rp 0 (Gratis)</span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center text-sm font-extrabold text-slate-900 dark:text-white">
                <span>Estimasi Saldo Akhir:</span>
                <span className="text-primary font-black">
                  Rp {formatCurrency(safeNonNegativeNumber(selectedStudentWallet?.balance, 0) + safeNonNegativeNumber(topUpAmount, 0))}
                </span>
              </div>
            </div>
          )}

          {/* Action Button */}
          <button
            type="button"
            onClick={handleProcessTopUp}
            disabled={isProcessing || !selectedStudent || !topUpAmount || topUpAmount <= 0 || !cashierShiftAccess.canTransact}
            className="touch-target w-full py-3.5 px-4 rounded-2xl bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-sm sm:text-base shadow-primary transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
          >
            {!cashierShiftAccess.canTransact ? (
              <>
                <Lock className="w-5 h-5" />
                <span>
                  {cashierShiftAccess.isLockedByOther
                    ? 'Top-Up Terkunci (Shift Dipegang Kasir Lain)'
                    : 'Buka Loket Shift Terlebih Dahulu'}
                </span>
              </>
            ) : (
              <>
                <Banknote className="w-5 h-5" />
                <span>{isProcessing ? 'Memproses Transaksi...' : 'Proses Top-Up Saldo Tunai'}</span>
              </>
            )}
          </button>
        </div>

        {/* Right Column: Instructions & SOP Kasir (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                ℹ️
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  SOP Top-Up Tunai Kasir
                </h3>
                <p className="text-[11px] text-slate-400">Panduan standar transaksi loket Kop46</p>
              </div>
            </div>

            <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Hitung dan terima uang tunai dari siswa sebelum menekan tombol proses top-up.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Pastikan nama, NISN, dan kelas siswa sesuai dengan kartu pelajar yang ditunjukkan.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Setelah transaksi berhasil, cetak struk thermal kasir dan serahkan kepada siswa sebagai tanda terima resmi.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                  4
                </span>
                <span>
                  Jika kertas struk printer habis, Anda dapat melakukan <strong>Cetak Ulang Struk</strong> kapan saja melalui tabel riwayat di bawah.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* SECTION: TABEL TERPADU RIWAYAT AKTIVITAS & TRANSAKSI KASIR */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                <span>Riwayat Aktivitas & Transaksi Kasir</span>
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary-light text-primary">
                Kasir: {currentUser?.fullName || 'Petugas'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Tabel terpadu penjualan POS, serah terima Pre-Order, dan setoran top-up tunai loket
            </p>
          </div>

          {/* Shift Deposit Stat Badge */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 px-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-right">
              <span className="text-[10px] text-slate-400 block font-semibold uppercase">Setoran Top-Up Anda Hari Ini</span>
              <span className="text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono">
                Rp {formatCurrency(myShiftTodayTotal)} ({myShiftTodayTransactions.length} Transaksi)
              </span>
            </div>
          </div>
        </div>

        {/* Activity Category Filter Tabs */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
              <button
                type="button"
                onClick={() => {
                  setActivityTab('ALL');
                  setHistoryPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg font-bold transition inline-flex items-center gap-1.5 cursor-pointer ${
                  activityTab === 'ALL'
                    ? 'bg-white dark:bg-slate-900 text-primary shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Semua Transaksi ({tabCounts.ALL})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivityTab('TOP_UP');
                  setHistoryPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg font-bold transition inline-flex items-center gap-1.5 cursor-pointer ${
                  activityTab === 'TOP_UP'
                    ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <WalletCards className="w-3.5 h-3.5" />
                <span>Setoran Top-Up ({tabCounts.TOP_UP})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivityTab('SALES');
                  setHistoryPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg font-bold transition inline-flex items-center gap-1.5 cursor-pointer ${
                  activityTab === 'SALES'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Penjualan POS & Pre-Order ({tabCounts.SALES})</span>
              </button>
            </div>

            {/* Shift Scope Toggle */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
              <button
                type="button"
                onClick={() => {
                  setCashierFilter('ALL_CASHIERS');
                  setHistoryPage(1);
                }}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                  cashierFilter === 'ALL_CASHIERS'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Semua Loket
              </button>
              <button
                type="button"
                onClick={() => {
                  setCashierFilter('MY_SHIFT');
                  setHistoryPage(1);
                }}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                  cashierFilter === 'MY_SHIFT'
                    ? 'bg-white dark:bg-slate-900 text-primary shadow-xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Shift Saya
              </button>
            </div>
          </div>

          <div className="w-full lg:w-80">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
              Cari Transaksi / Pesanan
            </label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => {
                  setHistorySearch(e.target.value);
                  setHistoryPage(1);
                }}
                placeholder="Cari kode transaksi, KOP-2026, nama, atau NISN..."
                className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Unified Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-3.5">ID / Kode</th>
                <th className="py-3 px-3.5">Waktu</th>
                <th className="py-3 px-3.5">Jenis Aktivitas</th>
                <th className="py-3 px-3.5">Pembeli</th>
                <th className="py-3 px-3.5">Kasir / Petugas</th>
                <th className="py-3 px-3.5">Rincian & Metode</th>
                <th className="py-3 px-3.5 text-right">Nominal</th>
                <th className="py-3 px-3.5 text-center">Status</th>
                <th className="py-3 px-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
              {paginatedHistory.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    <Receipt className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <span>
                      {activityTab === 'TOP_UP'
                        ? 'Tidak ada riwayat setoran top-up tunai yang cocok'
                        : activityTab === 'SALES'
                        ? 'Tidak ada riwayat penjualan POS atau Pre-Order yang cocok'
                        : 'Tidak ada riwayat transaksi kasir yang cocok'}
                    </span>
                  </td>
                </tr>
              ) : (
                paginatedHistory.map((row) => {
                  const isToday = row.timestamp?.startsWith(todayStr);

                  const categoryBadgeClass =
                    row.category === 'TOP_UP'
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                      : row.category === 'POS'
                      ? 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300'
                      : 'bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300';

                  const statusBadgeClass =
                    row.statusTone === 'emerald'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                      : row.statusTone === 'indigo'
                      ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                      : row.statusTone === 'teal'
                      ? 'bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300'
                      : row.statusTone === 'amber'
                      ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                      : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300';

                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3 px-3.5 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        <span className="flex items-center gap-1.5">
                          {row.code}
                          {isToday && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold">
                              Hari Ini
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                        {new Date(row.timestamp).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                        <div className="text-[10px] text-slate-400">
                          {new Date(row.timestamp).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-extrabold ${categoryBadgeClass}`}
                        >
                          {row.category === 'TOP_UP' && <WalletCards className="w-3 h-3" />}
                          {row.category === 'POS' && <ShoppingCart className="w-3 h-3" />}
                          {row.category === 'PRE_ORDER' && <QrCode className="w-3 h-3" />}
                          <span>{row.badgeLabel}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {row.buyerName}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {row.buyerNisn !== '-' ? `${row.buyerNisn} • ` : ''}
                          {row.buyerClass}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 text-slate-600 dark:text-slate-400">
                        {row.cashierName}
                      </td>
                      <td className="py-3 px-3.5 max-w-[260px]">
                        <div className="text-slate-700 dark:text-slate-300 truncate" title={row.detailText}>
                          {row.detailText}
                        </div>
                        <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {row.paymentLabel}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-3.5 text-right font-mono font-extrabold whitespace-nowrap ${
                          row.isCredit
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {row.isCredit ? `+ Rp ${formatCurrency(row.amount)}` : `Rp ${formatCurrency(row.amount)}`}
                      </td>
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadgeClass}`}>
                          {row.statusLabel}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        {row.originalTopUpTrx ? (
                          <button
                            type="button"
                            onClick={() => handleOpenReprint(row.originalTopUpTrx!)}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition active:scale-95 inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                            title="Cetak ulang bukti pembayaran printer thermal kasir"
                          >
                            <Printer className="w-3.5 h-3.5 text-primary" />
                            <span>🖨️ Cetak Ulang</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-semibold">
                            {row.category === 'POS' ? 'Struk POS' : 'QR Order'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={safeHistoryPage}
          totalItems={filteredHistory.length}
          pageSize={PAGE_SIZE}
          onPageChange={setHistoryPage}
          itemLabel={
            activityTab === 'TOP_UP'
              ? 'setoran top-up'
              : activityTab === 'SALES'
              ? 'transaksi penjualan'
              : 'aktivitas kasir'
          }
        />
      </div>

      {/* TOP-UP THERMAL STRUK MODAL (Success or Reprint) */}
      {activeReceiptTrx && (
        <TopUpReceiptModal
          transaction={activeReceiptTrx}
          mode={receiptMode}
          onClose={() => setActiveReceiptTrx(null)}
          onNewTransaction={() => {
            setActiveReceiptTrx(null);
            setTopUpAmount(50000);
          }}
        />
      )}
    </div>
  );
};
