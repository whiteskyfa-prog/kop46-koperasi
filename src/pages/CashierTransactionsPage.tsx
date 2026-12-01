import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Order, Transaction, User } from '../types';
import { DigitalReceiptModal } from '../components/common/DigitalReceiptModal';
import { formatCurrency, isPlainObject, safeArray, safeStorageGet } from '../utils/safeDataUtils';
import {
  ScrollText,
  Search,
  Printer,
  Filter,
  Calendar,
  Store,
  Smartphone,
  Banknote,
  QrCode,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  User as UserIcon,
} from 'lucide-react';

type ChannelFilter = 'ALL' | 'POS_DIRECT' | 'ONLINE';
type MethodFilter = 'ALL' | 'CASH' | 'QRIS';

export const CashierTransactionsPage: React.FC = () => {
  const { transactions, orders } = useApp();
  const { allUsers } = useAuth();

  const [channelTab, setChannelTab] = useState<ChannelFilter>('ALL');
  const [methodFilter, setMethodFilter] = useState<MethodFilter>('ALL');
  const [buyerFilter, setBuyerFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  const [selectedReceipt, setSelectedReceipt] = useState<{
    order?: Order | null;
    transaction?: Transaction | null;
  } | null>(null);

  // Dynamic buyer options from localStorage Single Source of Truth
  const buyerOptions = useMemo(() => {
    const rawStored = safeStorageGet<unknown[]>(
      'kop46_users_db',
      [],
      (v): v is unknown[] => Array.isArray(v)
    ).filter((u): u is User => isPlainObject(u));
    const source = rawStored.length > 0 ? rawStored : safeArray(allUsers);
    return source.filter((u) => u.role === 'ROLE_PEMBELI' || u.role === 'ROLE_SISWA');
  }, [allUsers]);

  // Unified operational sales log (POS Direct + Online/Pre-Order, excluding legacy topups)
  const salesTransactions = useMemo(() => {
    return safeArray(transactions).filter(
      (t) => t && (t.type === 'POS_PURCHASE' || t.type === 'PRE_ORDER')
    );
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return salesTransactions.filter((t) => {
      const ch = t.orderChannel || (t.type === 'POS_PURCHASE' ? 'POS_DIRECT' : 'ONLINE');
      if (channelTab !== 'ALL' && ch !== channelTab) return false;
      if (methodFilter !== 'ALL' && t.paymentMethod !== methodFilter) return false;
      if (buyerFilter !== 'ALL') {
        const selectedBuyer = buyerOptions.find((b) => b.id === buyerFilter);
        const matchesId = t.userId === buyerFilter;
        const matchesName =
          selectedBuyer &&
          t.userName?.toLowerCase() === selectedBuyer.fullName?.toLowerCase();
        if (!matchesId && !matchesName) return false;
      }
      if (q) {
        const haystack = `${t.transactionNumber} ${t.referenceId} ${t.userName} ${t.cashierName || ''} ${t.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [salesTransactions, channelTab, methodFilter, buyerFilter, buyerOptions, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / itemsPerPage));
  const paginatedRows = filteredTransactions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const summary = useMemo(() => {
    const totalRevenue = filteredTransactions.reduce((acc, t) => acc + (t.amount || 0), 0);
    const totalCash = filteredTransactions
      .filter((t) => t.paymentMethod === 'CASH')
      .reduce((acc, t) => acc + (t.amount || 0), 0);
    const totalQris = filteredTransactions
      .filter((t) => t.paymentMethod === 'QRIS')
      .reduce((acc, t) => acc + (t.amount || 0), 0);
    return {
      count: filteredTransactions.length,
      totalRevenue,
      totalCash,
      totalQris,
    };
  }, [filteredTransactions]);

  const handleOpenReceipt = (trx: Transaction) => {
    const matchedOrder =
      safeArray(orders).find((o) => o.orderCode === trx.referenceId) || null;
    setSelectedReceipt({ order: matchedOrder, transaction: trx });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <ScrollText className="w-6 h-6 text-primary" />
            <span>🧾 Riwayat Transaksi Kasir</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Catatan terpadu seluruh transaksi POS langsung &amp; serah terima Pre-Order (Tunai &amp; QRIS) lengkap dengan cetak ulang struk ✨
          </p>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Total Transaksi</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <p className="text-lg sm:text-xl font-black text-slate-900 dark:text-white font-mono">
            {summary.count} Struk
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Sesuai filter aktif</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Total Omzet</span>
            <ScrollText className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-lg sm:text-xl font-black text-slate-900 dark:text-white font-mono">
            Rp {formatCurrency(summary.totalRevenue)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Tunai + QRIS</p>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 shadow-xs">
          <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-300 mb-1">
            <span>Pemasukan Tunai</span>
            <Banknote className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-lg sm:text-xl font-black text-emerald-800 dark:text-emerald-300 font-mono">
            Rp {formatCurrency(summary.totalCash)}
          </p>
          <p className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">Pembayaran CASH</p>
        </div>

        <div className="p-4 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/70 shadow-xs">
          <div className="flex items-center justify-between text-xs text-sky-700 dark:text-sky-300 mb-1">
            <span>Pemasukan QRIS</span>
            <QrCode className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-lg sm:text-xl font-black text-sky-800 dark:text-sky-300 font-mono">
            Rp {formatCurrency(summary.totalQris)}
          </p>
          <p className="text-[11px] text-sky-600/80 dark:text-sky-400/80 mt-0.5">Pembayaran QRIS</p>
        </div>
      </div>

      {/* Filters & Channel Tabs */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Channel Tabs */}
          <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
            {[
              { id: 'ALL' as const, label: 'Semua Transaksi' },
              { id: 'POS_DIRECT' as const, label: 'Langsung di Koperasi (POS)' },
              { id: 'ONLINE' as const, label: 'Online / Pre-Order' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setChannelTab(tab.id);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  channelTab === tab.id
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Method Pills */}
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            {(['ALL', 'CASH', 'QRIS'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMethodFilter(m);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                  methodFilter === m
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {m === 'ALL' ? 'Semua Metode' : m === 'CASH' ? 'Tunai' : 'QRIS'}
              </button>
            ))}
          </div>
        </div>

        {/* Search & Dynamic Buyer Filter */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nomor struk, kode booking, nama pembeli, atau kasir..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:ring-2 focus:ring-primary/30 outline-none"
            />
          </div>
          <div className="relative">
            <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <select
              value={buyerFilter}
              onChange={(e) => {
                setBuyerFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium outline-none"
            >
              <option value="ALL">Semua Akun Pembeli ({buyerOptions.length})</option>
              {buyerOptions.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} {u.kelas ? `(${u.kelas})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4 font-bold">Struk & Waktu</th>
                <th className="py-3 px-4 font-bold">Jenis Pesanan</th>
                <th className="py-3 px-4 font-bold">Pembeli</th>
                <th className="py-3 px-4 font-bold">Kasir</th>
                <th className="py-3 px-4 font-bold">Metode</th>
                <th className="py-3 px-4 font-bold text-right">Total</th>
                <th className="py-3 px-4 font-bold text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Belum ada riwayat transaksi yang sesuai dengan filter nih 🧾✨
                  </td>
                </tr>
              ) : (
                paginatedRows.map((t) => {
                  const isPos =
                    t.orderChannel === 'POS_DIRECT' || t.type === 'POS_PURCHASE';
                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3 px-4">
                        <p className="font-mono font-bold text-slate-900 dark:text-white">
                          {t.transactionNumber}
                        </p>
                        <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {new Date(t.createdAt).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            isPos
                              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                              : 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                          }`}
                        >
                          {isPos ? (
                            <Store className="w-3 h-3" />
                          ) : (
                            <Smartphone className="w-3 h-3" />
                          )}
                          {isPos ? 'POS Langsung' : 'Online / Pre-Order'}
                        </span>
                        {t.pickupDayLabel && (
                          <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5 font-medium">
                            Ambil: {t.pickupDayLabel}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {t.userName}
                        </p>
                        {t.userClass && (
                          <p className="text-[10px] text-slate-400">{t.userClass}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {t.cashierName || '-'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            t.paymentMethod === 'QRIS'
                              ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}
                        >
                          {t.paymentMethod === 'QRIS' ? (
                            <QrCode className="w-3 h-3" />
                          ) : (
                            <Banknote className="w-3 h-3" />
                          )}
                          {t.paymentMethod === 'QRIS' ? 'QRIS' : 'Tunai'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                        Rp {formatCurrency(t.amount)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleOpenReceipt(t)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 dark:bg-primary hover:opacity-90 text-white text-[11px] font-bold transition"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Cetak Struk</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
            <span>
              Halaman {currentPage} dari {totalPages} ({filteredTransactions.length} transaksi)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {selectedReceipt && (
        <DigitalReceiptModal
          order={selectedReceipt.order}
          transaction={selectedReceipt.transaction}
          showPrintButton={true}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
};
