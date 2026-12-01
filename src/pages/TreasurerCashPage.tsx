import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import {
  Banknote,
  QrCode,
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle2,
  WalletCards,
  PlusCircle,
  Search,
  X,
  ShieldCheck,
  Clock,
  Receipt,
} from 'lucide-react';
import { CashierShiftRecord } from '../types';
import { IndonesianDateInput } from '../components/common/IndonesianDateInput';
import { Pagination } from '../components/common/Pagination';
import {
  formatCurrency,
  preventNegativeNumberKeyDown,
  runWithCooldown,
  safeArray,
  safeNonNegativeNumber,
} from '../utils/safeDataUtils';
import {
  formatDdMmYyyy,
  formatIndonesianDateLabel,
  getLocalTodayDateStr,
} from '../utils/qrisDefaults';

interface CashMutationRow {
  id: string;
  timestamp: string;
  dateLabel: string;
  kind: 'IN_CASH' | 'IN_QRIS' | 'EXPENSE' | 'SETTLEMENT';
  title: string;
  subtitle: string;
  accountLabel: string;
  amount: number;
  isOutflow: boolean;
  actorName: string;
}

export const TreasurerCashPage: React.FC = () => {
  const {
    transactions,
    cashierShifts,
    shiftSettlements,
    cashExpenses,
    settleCashierShift,
    addTreasurerExpense,
  } = useApp();
  const { currentUser } = useAuth();

  // Form Catat Uang Keluar
  const [expenseDate, setExpenseDate] = useState<string>(() => getLocalTodayDateStr());
  const [expenseCategory, setExpenseCategory] = useState<string>('Belanja Stok & Perlengkapan');
  const [expenseSource, setExpenseSource] = useState<'CASH' | 'QRIS'>('CASH');
  const [expenseAmount, setExpenseAmount] = useState<number>(0);
  const [expenseDescription, setExpenseDescription] = useState<string>('');
  const [isSavingExpense, setIsSavingExpense] = useState<boolean>(false);

  // Validasi Setoran Shift notes
  const [settlementNotes, setSettlementNotes] = useState<Record<string, string>>({});
  const [settlingShiftId, setSettlingShiftId] = useState<string | null>(null);

  // Filter & Pagination Mutasi Keluar-Masuk
  const [mutationFilter, setMutationFilter] = useState<'ALL' | 'IN' | 'OUT' | 'SETTLEMENT'>('ALL');
  const [mutationSearch, setMutationSearch] = useState<string>('');
  const [mutationPage, setMutationPage] = useState<number>(1);
  const PAGE_SIZE = 10;

  const safeTransactions = safeArray(transactions);
  const safeShifts = safeArray<CashierShiftRecord>(cashierShifts);
  const safeSettlements = safeArray(shiftSettlements);
  const safeExpenses = safeArray(cashExpenses);

  // Ledger summary computations (100% synced with ExecutiveKepsekDashboard & localStorage)
  const salesTransactions = useMemo(
    () =>
      safeTransactions.filter(
        (t) => t?.type === 'POS_PURCHASE' || t?.type === 'PRE_ORDER'
      ),
    [safeTransactions]
  );

  const cashSalesTrx = useMemo(
    () => salesTransactions.filter((t) => t?.paymentMethod === 'CASH'),
    [salesTransactions]
  );
  const qrisSalesTrx = useMemo(
    () => salesTransactions.filter((t) => t?.paymentMethod === 'QRIS'),
    [salesTransactions]
  );

  const allCashRevenue = useMemo(
    () => cashSalesTrx.reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0),
    [cashSalesTrx]
  );
  const allQrisRevenue = useMemo(
    () => qrisSalesTrx.reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0),
    [qrisSalesTrx]
  );

  const cashOutFromCash = useMemo(
    () =>
      safeExpenses
        .filter((e) => e.sourceAccount === 'CASH')
        .reduce((sum, e) => sum + safeNonNegativeNumber(e.amount), 0),
    [safeExpenses]
  );
  const cashOutFromQris = useMemo(
    () =>
      safeExpenses
        .filter((e) => e.sourceAccount === 'QRIS')
        .reduce((sum, e) => sum + safeNonNegativeNumber(e.amount), 0),
    [safeExpenses]
  );

  const totalExpenses = cashOutFromCash + cashOutFromQris;
  const totalIncoming = allCashRevenue + allQrisRevenue;
  const netCashBalance = allCashRevenue - cashOutFromCash;
  const netQrisBalance = allQrisRevenue - cashOutFromQris;
  const netCooperativeBalance = totalIncoming - totalExpenses;

  const getShiftFinancials = (shift: CashierShiftRecord) => {
    const startMs = new Date(shift.clockInAt).getTime();
    const endMs = shift.clockOutAt ? new Date(shift.clockOutAt).getTime() : Date.now();
    const shiftTrx = salesTransactions.filter((t) => {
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
    return {
      cashTotal,
      qrisTotal,
      totalRevenue: cashTotal + qrisTotal,
      count: shiftTrx.length,
    };
  };

  const handleSettleShift = (shiftId: string) => {
    setSettlingShiftId(shiftId);
    try {
      const note = (settlementNotes[shiftId] || '').trim();
      settleCashierShift(shiftId, note || undefined);
      setSettlementNotes((prev) => {
        const next = { ...prev };
        delete next[shiftId];
        return next;
      });
    } finally {
      setSettlingShiftId(null);
    }
  };

  const handleAddExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingExpense) return;
    if (expenseAmount <= 0 || !expenseDescription.trim()) return;
    await runWithCooldown(
      setIsSavingExpense,
      async () => {
        const res = addTreasurerExpense({
          date: expenseDate || getLocalTodayDateStr(),
          category: expenseCategory,
          description: expenseDescription.trim(),
          amount: safeNonNegativeNumber(expenseAmount, 0),
          sourceAccount: expenseSource,
        });
        if (res.success) {
          setExpenseAmount(0);
          setExpenseDescription('');
          setMutationPage(1);
        }
      },
      350
    );
  };

  // Unified Mutasi Keluar-Masuk Uang
  const allMutations = useMemo<CashMutationRow[]>(() => {
    const rows: CashMutationRow[] = [];

    for (const trx of salesTransactions) {
      if (!trx) continue;
      const isQris = trx.paymentMethod === 'QRIS';
      const ts = trx.createdAt || new Date().toISOString();
      const localDate = ts.split('T')[0];
      rows.push({
        id: `in_${trx.id}`,
        timestamp: ts,
        dateLabel: formatDdMmYyyy(localDate) || localDate,
        kind: isQris ? 'IN_QRIS' : 'IN_CASH',
        title: `${trx.type === 'PRE_ORDER' ? 'Pembayaran Pre-Order' : 'Penjualan POS'} (${trx.transactionNumber})`,
        subtitle: `${trx.userName || 'Pelanggan'} — ${trx.description || 'Transaksi Koperasi'}`,
        accountLabel: isQris ? 'Saldo QRIS' : 'Kas Tunai',
        amount: safeNonNegativeNumber(trx.amount, 0),
        isOutflow: false,
        actorName: trx.cashierName || 'Kasir Koperasi',
      });
    }

    for (const exp of safeExpenses) {
      if (!exp) continue;
      rows.push({
        id: `exp_${exp.id}`,
        timestamp: exp.createdAt || `${exp.date}T12:00:00.000Z`,
        dateLabel: formatDdMmYyyy(exp.date) || exp.date,
        kind: 'EXPENSE',
        title: `${exp.category}: ${exp.description}`,
        subtitle: `Pengeluaran Operasional (${exp.id})`,
        accountLabel: exp.sourceAccount === 'QRIS' ? 'Saldo QRIS' : 'Kas Tunai',
        amount: safeNonNegativeNumber(exp.amount, 0),
        isOutflow: true,
        actorName: exp.recordedByName || 'Bendahara Koperasi',
      });
    }

    for (const stl of safeSettlements) {
      if (!stl) continue;
      rows.push({
        id: `stl_${stl.id}`,
        timestamp: stl.settledAt,
        dateLabel: formatDdMmYyyy(stl.shiftDate) || stl.shiftDate,
        kind: 'SETTLEMENT',
        title: `Validasi Setoran Shift • ${stl.cashierName}`,
        subtitle: `Tunai Rp ${formatCurrency(stl.cashTotal)} + QRIS Rp ${formatCurrency(stl.qrisTotal)} (${stl.transactionCount} trx)${stl.notes ? ` • Catatan: ${stl.notes}` : ''}`,
        accountLabel: 'Verifikasi Bendahara',
        amount: safeNonNegativeNumber(stl.totalRevenue, 0),
        isOutflow: false,
        actorName: stl.receivedByTreasurerName || 'Bendahara',
      });
    }

    return rows.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [salesTransactions, safeExpenses, safeSettlements]);

  const filteredMutations = useMemo(() => {
    const q = mutationSearch.toLowerCase().trim();
    return allMutations.filter((row) => {
      const matchTab =
        mutationFilter === 'ALL' ||
        (mutationFilter === 'IN' && (row.kind === 'IN_CASH' || row.kind === 'IN_QRIS')) ||
        (mutationFilter === 'OUT' && row.kind === 'EXPENSE') ||
        (mutationFilter === 'SETTLEMENT' && row.kind === 'SETTLEMENT');

      if (!matchTab) return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.subtitle.toLowerCase().includes(q) ||
        row.actorName.toLowerCase().includes(q) ||
        row.accountLabel.toLowerCase().includes(q) ||
        row.dateLabel.toLowerCase().includes(q)
      );
    });
  }, [allMutations, mutationFilter, mutationSearch]);

  const paginatedMutations = filteredMutations.slice(
    (mutationPage - 1) * PAGE_SIZE,
    mutationPage * PAGE_SIZE
  );

  const pendingShiftCount = safeShifts.filter(
    (sh) => !safeSettlements.some((st) => st.shiftId === sh.id)
  ).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-amber-200/90 dark:border-amber-800/70 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-emerald-600 text-white flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
            <WalletCards className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                💰 Kas &amp; Bendahara Koperasi
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-gradient-to-r from-amber-100 via-yellow-50 to-emerald-100 dark:from-amber-950/80 dark:to-emerald-950/80 text-amber-900 dark:text-amber-200 border border-amber-400 dark:border-amber-600 shadow-xs">
                👑 Kasir • Bendahara
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
              Halo, Kak <strong>{currentUser?.fullName}</strong>! Kelola validasi setoran shift kasir, catat pengeluaran operasional, dan pantau saldo kas Kop46 real-time.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start lg:self-center px-3.5 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Tersinkron Real-Time ke Dashboard Kepala Sekolah</span>
        </div>
      </div>

      {/* 1. Ringkasan Saldo Kas Koperasi Real-Time */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-900/60 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
              Total Pemasukan Tunai
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Banknote className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 font-mono">
            +Rp {formatCurrency(allCashRevenue)}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {cashSalesTrx.length} transaksi • Sisa Tunai:{' '}
            <strong className="text-emerald-700 dark:text-emerald-300">
              Rp {formatCurrency(netCashBalance)}
            </strong>
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-sky-200/80 dark:border-sky-900/60 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-sky-700 dark:text-sky-300">
              Total Pemasukan QRIS
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-sky-700 dark:text-sky-300 font-mono">
            +Rp {formatCurrency(allQrisRevenue)}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {qrisSalesTrx.length} transaksi • Sisa QRIS:{' '}
            <strong className="text-sky-700 dark:text-sky-300">
              Rp {formatCurrency(netQrisBalance)}
            </strong>
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-rose-200/80 dark:border-rose-900/60 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
              Total Pengeluaran Kas
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <ArrowUpCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400 font-mono">
            -Rp {formatCurrency(totalExpenses)}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {safeExpenses.length} catatan • Tunai Rp {formatCurrency(cashOutFromCash)} • QRIS Rp{' '}
            {formatCurrency(cashOutFromQris)}
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-gradient-to-br from-amber-50 via-white to-emerald-50 dark:from-amber-950/30 dark:via-slate-900 dark:to-emerald-950/30 border-2 border-amber-300 dark:border-amber-700 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
              Sisa Saldo Kas Bersih
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <ArrowDownCircle className="w-5 h-5" />
            </div>
          </div>
          <div
            className={`text-2xl font-black font-mono ${
              netCooperativeBalance < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            Rp {formatCurrency(netCooperativeBalance)}
          </div>
          <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mt-1 font-medium">
            (Tunai + QRIS) − Pengeluaran Operasional
          </p>
        </div>
      </div>

      {/* 2. Validasi Setoran Shift & Catat Uang Keluar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Kiri: Validasi Setoran Shift Kasir */}
        <div className="xl:col-span-7 p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Validasi Setoran Shift Kasir</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Periksa total uang tunai &amp; QRIS dari setiap shift kasir lalu konfirmasi setoran masuk ke buku kas.
              </p>
            </div>
            <span
              className={`self-start sm:self-center px-3 py-1 rounded-full text-[11px] font-extrabold border ${
                pendingShiftCount > 0
                  ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
              }`}
            >
              {pendingShiftCount > 0
                ? `${pendingShiftCount} Shift Menunggu Validasi`
                : 'Semua Shift Tervalidasi ✓'}
            </span>
          </div>

          {safeShifts.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/50 text-center space-y-1.5">
              <Clock className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Belum ada riwayat shift kasir yang tercatat.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {safeShifts.map((sh) => {
                const existingSettle = safeSettlements.find((s) => s.shiftId === sh.id);
                const fin = getShiftFinancials(sh);
                const cashVal = existingSettle ? existingSettle.cashTotal : fin.cashTotal;
                const qrisVal = existingSettle ? existingSettle.qrisTotal : fin.qrisTotal;
                const totalVal = existingSettle ? existingSettle.totalRevenue : fin.totalRevenue;

                return (
                  <div
                    key={sh.id}
                    className={`p-4 rounded-2xl border transition ${
                      existingSettle
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200/80 dark:border-emerald-900/50'
                        : 'bg-slate-50/80 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                            {sh.cashierName}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              sh.status === 'ACTIVE'
                                ? 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700'
                                : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {sh.status === 'ACTIVE' ? '🟢 Shift Aktif' : 'Shift Selesai'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Tanggal: <strong className="font-mono">{formatDdMmYyyy(sh.date)}</strong> •{' '}
                          {existingSettle ? existingSettle.transactionCount : fin.count} transaksi
                        </div>
                      </div>

                      <div className="text-left sm:text-right">
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          Total Setoran Shift
                        </div>
                        <div className="text-base font-black font-mono text-slate-900 dark:text-white">
                          Rp {formatCurrency(totalVal)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 font-semibold">💵 Tunai</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          Rp {formatCurrency(cashVal)}
                        </span>
                      </div>
                      <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 font-semibold">📱 QRIS</span>
                        <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                          Rp {formatCurrency(qrisVal)}
                        </span>
                      </div>
                    </div>

                    {existingSettle ? (
                      <div className="mt-3 pt-2.5 border-t border-emerald-200/60 dark:border-emerald-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            Diterima &amp; Divalidasi oleh {existingSettle.receivedByTreasurerName}
                          </span>
                        </span>
                        <span className="text-slate-400 text-[10px]">
                          {new Date(existingSettle.settledAt).toLocaleString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {existingSettle.notes ? ` • "${existingSettle.notes}"` : ''}
                        </span>
                      </div>
                    ) : (
                      <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          value={settlementNotes[sh.id] || ''}
                          onChange={(e) =>
                            setSettlementNotes((prev) => ({
                              ...prev,
                              [sh.id]: e.target.value,
                            }))
                          }
                          placeholder="Catatan validasi opsional (mis: uang fisik cocok)"
                          className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                        />
                        <button
                          type="button"
                          disabled={settlingShiftId === sh.id}
                          onClick={() => handleSettleShift(sh.id)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold shadow-xs transition cursor-pointer shrink-0 flex items-center justify-center gap-1.5 active:scale-95"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>✅ Terima &amp; Validasi Setoran</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Kanan: Form Catat Uang Keluar / Pengeluaran Operasional */}
        <div className="xl:col-span-5 p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <ArrowUpCircle className="w-5 h-5 text-rose-500 shrink-0" />
              <span>Catat Uang Keluar / Pengeluaran</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Catat pembelian stok, perlengkapan koperasi, atau biaya operasional harian secara transparan.
            </p>
          </div>

          <form onSubmit={handleAddExpenseSubmit} className="space-y-3.5">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Tanggal Pengeluaran
              </label>
              <IndonesianDateInput
                value={expenseDate}
                onChange={setExpenseDate}
                ariaLabel="Pilih Tanggal Pengeluaran Kas"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Tanggal tercatat: <strong className="text-slate-600 dark:text-slate-300">{formatIndonesianDateLabel(expenseDate)}</strong>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Kategori Keperluan
                </label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                >
                  <option value="Belanja Stok & Perlengkapan">Belanja Stok &amp; Perlengkapan</option>
                  <option value="Operasional Loket (Kertas/ATK)">Operasional Loket (Kertas/ATK)</option>
                  <option value="Konsumsi & Kebersihan">Konsumsi &amp; Kebersihan</option>
                  <option value="Transport & Pengiriman">Transport &amp; Pengiriman</option>
                  <option value="Perawatan Inventaris">Perawatan Inventaris</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Sumber Dana Kas
                </label>
                <select
                  value={expenseSource}
                  onChange={(e) => setExpenseSource(e.target.value as 'CASH' | 'QRIS')}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                >
                  <option value="CASH">💵 Kas Tunai</option>
                  <option value="QRIS">📱 Saldo QRIS</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Nominal Uang Keluar (Rp) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                  Rp
                </span>
                <input
                  type="number"
                  min={1}
                  required
                  onKeyDown={preventNegativeNumberKeyDown}
                  value={expenseAmount || ''}
                  onChange={(e) => setExpenseAmount(safeNonNegativeNumber(e.target.value, 0))}
                  placeholder="Contoh: 75000"
                  className="w-full pl-10 pr-3.5 py-2 text-xs font-mono font-bold rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {[25000, 50000, 100000, 250000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setExpenseAmount(preset)}
                    className="px-2 py-1 rounded-lg text-[10px] font-bold font-mono bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
                  >
                    Rp {formatCurrency(preset)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Keterangan Keperluan <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={2}
                required
                value={expenseDescription}
                onChange={(e) => setExpenseDescription(e.target.value)}
                placeholder="Contoh: Beli 10 pack pulpen & kertas struk thermal 5 roll untuk loket"
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:outline-hidden resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSavingExpense || expenseAmount <= 0 || !expenseDescription.trim()}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-2 transition cursor-pointer active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isSavingExpense ? 'Menyimpan Catatan...' : 'Simpan Pengeluaran Kas'}</span>
            </button>
          </form>
        </div>
      </div>

      {/* 3. Riwayat Mutasi Keluar-Masuk Uang Real-Time */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Receipt className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Riwayat Mutasi Keluar-Masuk Uang</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Catatan lengkap pemasukan penjualan (Tunai &amp; QRIS), validasi setoran shift, dan seluruh kas keluar operasional.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
            {[
              { id: 'ALL', label: `Semua (${allMutations.length})` },
              {
                id: 'IN',
                label: `Uang Masuk (${salesTransactions.length})`,
              },
              {
                id: 'OUT',
                label: `Uang Keluar (${safeExpenses.length})`,
              },
              {
                id: 'SETTLEMENT',
                label: `Setoran Shift (${safeSettlements.length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMutationFilter(tab.id as 'ALL' | 'IN' | 'OUT' | 'SETTLEMENT');
                  setMutationPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                  mutationFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search bar */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={mutationSearch}
            onChange={(e) => {
              setMutationSearch(e.target.value);
              setMutationPage(1);
            }}
            placeholder="Cari keterangan, kasir, bendahara, tanggal (DD/MM/YYYY)..."
            className="w-full pl-9 pr-9 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:outline-hidden"
          />
          {mutationSearch && (
            <button
              type="button"
              onClick={() => {
                setMutationSearch('');
                setMutationPage(1);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-xs text-left min-w-[700px]">
            <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 font-bold">Tanggal &amp; Waktu</th>
                <th className="py-3 px-3 font-bold">Jenis &amp; Sumber Kas</th>
                <th className="py-3 px-3 font-bold">Keterangan Mutasi</th>
                <th className="py-3 px-3 font-bold">Petugas</th>
                <th className="py-3 px-4 font-bold text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {paginatedMutations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Belum ada catatan mutasi keuangan yang sesuai filter.
                  </td>
                </tr>
              ) : (
                paginatedMutations.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono font-bold text-slate-900 dark:text-white text-[11px]">
                        {row.dateLabel}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(row.timestamp).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      {row.kind === 'EXPENSE' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                          ⬆️ Keluar • {row.accountLabel}
                        </span>
                      ) : row.kind === 'SETTLEMENT' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                          ✅ Setoran Shift
                        </span>
                      ) : row.kind === 'IN_QRIS' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                          ⬇️ Masuk • QRIS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          ⬇️ Masuk • Tunai
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 max-w-md">
                      <div className="font-bold text-slate-800 dark:text-slate-200 truncate">
                        {row.title}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {row.subtitle}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300 font-semibold whitespace-nowrap">
                      {row.actorName}
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-black whitespace-nowrap">
                      {row.isOutflow ? (
                        <span className="text-rose-600 dark:text-rose-400">
                          -Rp {formatCurrency(row.amount)}
                        </span>
                      ) : row.kind === 'SETTLEMENT' ? (
                        <span className="text-amber-700 dark:text-amber-300">
                          Rp {formatCurrency(row.amount)}
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          +Rp {formatCurrency(row.amount)}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={mutationPage}
          totalItems={filteredMutations.length}
          pageSize={PAGE_SIZE}
          onPageChange={setMutationPage}
          itemLabel="mutasi kas"
        />
      </div>
    </div>
  );
};
