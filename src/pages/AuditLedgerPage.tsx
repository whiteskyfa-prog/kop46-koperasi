import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { AuditAction, Transaction } from '../types';
import {
  ScrollText,
  Search,
  Database,
  Receipt,
} from 'lucide-react';
import { Pagination } from '../components/common/Pagination';
import { TopUpReceiptModal } from '../components/common/TopUpReceiptModal';
import { DisasterRecoveryPanel } from '../components/common/DisasterRecoveryPanel';
import { formatCurrency, safeArray, safeNumber } from '../utils/safeDataUtils';

export const AuditLedgerPage: React.FC = () => {
  const {
    auditLogs,
    transactions,
  } = useApp();
  const { currentUser } = useAuth();

  const isAdmin = currentUser?.role === 'ROLE_ADMIN';
  const isKepsek = currentUser?.role === 'ROLE_KEPSEK' || currentUser?.role === 'ROLE_OWNER';
  const canManageBackup = isAdmin || isKepsek;
  const isStudent = currentUser?.role === 'ROLE_PEMBELI' || currentUser?.role === 'ROLE_SISWA';

  // Navigation tab for Admin / Kepsek: audit trail vs restore database
  const [activeTab, setActiveTab] = useState<'audit-trail' | 'backup-restore'>('audit-trail');

  // Audit Trail filtering state
  const [search, setSearch] = useState('');
  const [selectedAction, setSelectedAction] = useState<string>('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'ADMIN' | 'KASIR' | 'SISWA'>('ALL');
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTopUpProof, setSelectedTopUpProof] = useState<Transaction | null>(null);

  const safeAuditLogs = safeArray(auditLogs);
  const safeTransactions = safeArray(transactions);

  // Filter logs (memoized for instant search & role filtering)
  const filteredLogs = useMemo(() => {
    const q = search.toLowerCase();
    return safeAuditLogs.filter((log) => {
      // Strict isolation: student only sees audit entries related to themselves
      if (isStudent && currentUser) {
        const isActor = log?.actorId === currentUser.id;
        const isRef = log?.referenceId === currentUser.id;
        const isMentionedName =
          Boolean(currentUser?.fullName) &&
          (log?.description ?? '').toLowerCase().includes((currentUser.fullName || '').toLowerCase());
        const isMentionedUser =
          Boolean(currentUser?.username) &&
          (log?.description ?? '').toLowerCase().includes((currentUser.username || '').toLowerCase());
        if (!isActor && !isRef && !isMentionedName && !isMentionedUser) {
          return false;
        }
      }

      if (isKepsek && roleFilter !== 'ALL') {
        if (roleFilter === 'ADMIN' && log?.actorRole !== 'ROLE_ADMIN') return false;
        if (roleFilter === 'KASIR' && log?.actorRole !== 'ROLE_KASIR') return false;
        if (
          roleFilter === 'SISWA' &&
          log?.actorRole !== 'ROLE_SISWA' &&
          log?.actorRole !== 'ROLE_PEMBELI'
        ) {
          return false;
        }
      }

      const matchesAction = selectedAction === 'ALL' || log?.actionType === selectedAction;
      const matchesSearch =
        (log?.description ?? '').toLowerCase().includes(q) ||
        (log?.actorName ?? '').toLowerCase().includes(q) ||
        (log?.referenceId ?? '').toLowerCase().includes(q);
      return matchesAction && matchesSearch;
    });
  }, [safeAuditLogs, isStudent, currentUser, isKepsek, roleFilter, selectedAction, search]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * PAGE_SIZE;
  const paginatedLogs = filteredLogs.slice(startIndex, startIndex + PAGE_SIZE);

  const getActionBadge = (action: AuditAction) => {
    switch (action) {
      case 'TOP_UP':
        return {
          label: 'TOP-UP SALDO',
          bg: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300',
        };
      case 'POS_SALE':
        return {
          label: 'KASIR POS',
          bg: 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300',
        };
      case 'PRE_ORDER_CREATED':
        return {
          label: 'PRE-ORDER BARU',
          bg: 'bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300',
        };
      case 'PRE_ORDER_COMPLETED':
        return {
          label: 'BARANG DISERAHKAN',
          bg: 'bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300',
        };
      case 'PRE_ORDER_CANCELLED':
        return {
          label: 'ORDER DIBATALKAN',
          bg: 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300',
        };
      case 'STOCK_ADJUSTMENT':
        return {
          label: 'RESTOCK BARANG',
          bg: 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300',
        };
      case 'PRODUCT_CREATED':
      case 'PRODUCT_UPDATED':
      case 'PRODUCT_DELETED':
        return {
          label: 'INVENTARIS',
          bg: 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300',
        };
      case 'DAILY_LIMIT_CHANGED':
        return {
          label: 'LIMIT HARIAN',
          bg: 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300',
        };
      case 'SYSTEM_BACKUP':
        return {
          label: 'BACKUP SYSTEM',
          bg: 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300',
        };
      case 'SYSTEM_RESTORE':
        return {
          label: 'RESTORE SYSTEM',
          bg: 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300',
        };
      case 'CASHIER_CLOCK_IN':
        return {
          label: 'BUKA LOKET (SHIFT)',
          bg: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300',
        };
      case 'CASHIER_CLOCK_OUT':
        return {
          label: 'TUTUP LOKET (SHIFT)',
          bg: 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300',
        };
      case 'TREASURER_SETTLEMENT':
        return {
          label: 'SETORAN SHIFT',
          bg: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300',
        };
      case 'TREASURER_EXPENSE':
        return {
          label: 'KAS KELUAR',
          bg: 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300',
        };
      case 'QRIS_UPDATED':
        return {
          label: 'UPDATE QRIS',
          bg: 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300',
        };
      default:
        return { label: action, bg: 'bg-slate-100 text-slate-700' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <ScrollText className="w-6 h-6 text-primary" />
            <span>Security, Audit & Pemulihan Sistem</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Transparansi buku besar audit trail dan pemulihan darurat Koperasi SMKN 46.
          </p>
        </div>
      </div>

      {/* Role Admin & Kepsek Navigation Tabs */}
      {canManageBackup && (
        <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 w-fit">
          <button
            onClick={() => setActiveTab('audit-trail')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'audit-trail'
                ? 'bg-white dark:bg-slate-900 text-primary shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ScrollText className="w-4 h-4" />
            <span>Jejak Audit Trail & Mutasi</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'audit-trail'
                  ? 'bg-primary-light text-primary'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {filteredLogs.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('backup-restore')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'backup-restore'
                ? 'bg-white dark:bg-slate-900 text-primary shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Restore Database (.JSON)</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
              Recovery
            </span>
          </button>
        </div>
      )}

      {/* =====================================================================
          VIEW 1: AUDIT TRAIL & MUTASI FINANSIAL
          ===================================================================== */}
      {(!canManageBackup || activeTab === 'audit-trail') && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Filter toolbar */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari ID transaksi, nama petugas, atau deskripsi audit..."
                className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
              {isKepsek && (
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setRoleFilter('ALL');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                      roleFilter === 'ALL'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    Semua ({safeAuditLogs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRoleFilter('ADMIN');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                      roleFilter === 'ADMIN'
                        ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRoleFilter('KASIR');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                      roleFilter === 'KASIR'
                        ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    Kasir
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRoleFilter('SISWA');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                      roleFilter === 'SISWA'
                        ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-xs'
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    Siswa
                  </button>
                </div>
              )}

              <select
                value={selectedAction}
                onChange={(e) => {
                  setSelectedAction(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 w-full sm:w-auto"
              >
                <option value="ALL">Semua Jenis Aksi</option>
                <option value="TOP_UP">Top-Up Saldo</option>
                <option value="POS_SALE">Penjualan Kasir POS</option>
                <option value="PRE_ORDER_CREATED">Pre-Order Siswa</option>
                <option value="PRE_ORDER_COMPLETED">Penyerahan Barang</option>
                <option value="PRE_ORDER_CANCELLED">Pembatalan Pre-Order</option>
                <option value="STOCK_ADJUSTMENT">Restock Barang</option>
                {isKepsek && (
                  <>
                    <option value="CASHIER_CLOCK_IN">Absensi Buka Loket Kasir</option>
                    <option value="CASHIER_CLOCK_OUT">Absensi Tutup Loket Kasir</option>
                    <option value="TREASURER_SETTLEMENT">Validasi Setoran Shift (Bendahara)</option>
                    <option value="TREASURER_EXPENSE">Pengeluaran Kas Bendahara</option>
                    <option value="QRIS_UPDATED">Pembaruan QRIS Koperasi</option>
                  </>
                )}
                {canManageBackup && (
                  <>
                    <option value="SYSTEM_BACKUP">Pencadangan Sistem (Backup)</option>
                    <option value="SYSTEM_RESTORE">Pemulihan Sistem (Restore)</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                  <th className="pb-3 font-bold">Waktu & Timestamp</th>
                  <th className="pb-3 font-bold">Jenis Aksi</th>
                  <th className="pb-3 font-bold">Petugas / Aktor</th>
                  {isKepsek && <th className="pb-3 font-bold">Role</th>}
                  <th className="pb-3 font-bold">Deskripsi Perubahan</th>
                  <th className="pb-3 font-bold text-right">Delta Nilai / Stok</th>
                  <th className="pb-3 font-bold text-right">Ref. ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {paginatedLogs.length === 0 ? (
                  <tr>
                    <td colSpan={isKepsek ? 7 : 6} className="py-8 text-center text-slate-400 text-xs">
                      Tidak ada rekaman jejak audit yang sesuai kriteria filter.
                    </td>
                  </tr>
                ) : (
                  paginatedLogs.map((log) => {
                    const badge = getActionBadge(log.actionType);
                    const isLogAdmin = log.actorRole === 'ROLE_ADMIN';
                    const isLogKasir = log.actorRole === 'ROLE_KASIR';
                    const isLogKepsek = log.actorRole === 'ROLE_KEPSEK' || log.actorRole === 'ROLE_OWNER';

                    return (
                      <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 font-mono text-[11px] text-slate-400">
                          <div>{new Date(log.timestamp).toLocaleDateString('id-ID')}</div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(log.timestamp).toLocaleTimeString('id-ID')}
                          </div>
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${badge.bg}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3">
                          <div className="font-bold text-slate-900 dark:text-white truncate max-w-[150px]">
                            {log.actorName}
                          </div>
                          {!isKepsek && <div className="text-[10px] text-slate-400">{log.actorRole}</div>}
                        </td>
                        {isKepsek && (
                          <td className="py-3">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                isLogAdmin
                                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                                  : isLogKasir
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                  : isLogKepsek
                                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                  : 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                              }`}
                            >
                              {(log.actorRole || '').replace('ROLE_', '')}
                            </span>
                          </td>
                        )}
                        <td className="py-3 text-slate-700 dark:text-slate-300 max-w-xs">
                          {log.description}
                        </td>
                        <td className="py-3 text-right font-mono font-bold">
                          {log.deltaAmount !== undefined && (
                            <span
                              className={
                                safeNumber(log.deltaAmount) >= 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }
                            >
                              {safeNumber(log.deltaAmount) >= 0 ? '+' : '-'}
                              {formatCurrency(Math.abs(safeNumber(log.deltaAmount)))}
                            </span>
                          )}
                          {log.deltaStock !== undefined && (
                            <span className="text-amber-600 dark:text-amber-400">
                              {safeNumber(log.deltaStock) >= 0 ? '+' : ''}
                              {safeNumber(log.deltaStock)} unit
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-right font-mono text-[11px] text-slate-400">
                          <div className="flex items-center justify-end gap-1.5">
                            <span>{log.referenceId}</span>
                            {log.actionType === 'TOP_UP' && (() => {
                              const matchingTrx = safeTransactions.find(
                                (t) =>
                                  t?.id === log.referenceId ||
                                  t?.transactionNumber === log.referenceId ||
                                  (t?.transactionNumber && (log.description ?? '').includes(t.transactionNumber))
                              );
                              if (!matchingTrx) return null;
                              return (
                                <button
                                  type="button"
                                  onClick={() => setSelectedTopUpProof(matchingTrx)}
                                  className="px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-bold text-[10px] flex items-center gap-1 transition"
                                  title="Lihat Bukti Struk Top-Up"
                                >
                                  <Receipt className="w-3 h-3" />
                                  <span>Struk</span>
                                </button>
                              );
                            })()}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {/* Pagination Footer */}
            <Pagination
              currentPage={safeCurrentPage}
              totalItems={filteredLogs.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
              itemLabel="log audit"
            />
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 2: BACKUP & RESTORE DATA SYSTEM (ADMIN & KEPSEK)
          ===================================================================== */}
      {canManageBackup && activeTab === 'backup-restore' && (
        <div className="animate-in fade-in duration-150">
          <DisasterRecoveryPanel allowDownloadBackup={true} />
        </div>
      )}

      {/* TOP-UP RECEIPT MODAL */}
      {selectedTopUpProof && (
        <TopUpReceiptModal
          transaction={selectedTopUpProof}
          mode={isStudent ? 'student-proof' : 'kasir-reprint'}
          onClose={() => setSelectedTopUpProof(null)}
        />
      )}
    </div>
  );
};
