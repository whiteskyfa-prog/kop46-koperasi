import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import {
  Wallet,
  ShieldCheck,
  Sliders,
  TrendingDown,
  ArrowDownLeft,
  ArrowUpRight,
  QrCode,
  Sparkles,
  School,
  AlertCircle,
  Clock,
  CheckCircle2,
  Receipt,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { Pagination } from '../components/common/Pagination';
import { TopUpReceiptModal } from '../components/common/TopUpReceiptModal';
import { BalanceReceiptModal } from '../components/common/BalanceReceiptModal';
import { EmptyState } from '../components/common/EmptyState';
import { ChangePinModal } from '../components/common/ChangePinModal';
import { HelpCenterModal } from '../components/common/HelpCenterModal';
import { Kop46Monogram } from '../components/common/Kop46Logo';
import { Transaction, BalanceLog } from '../types';
import {
  formatCurrency,
  preventNegativeNumberKeyDown,
  runWithCooldown,
  safeArray,
  safeNonNegativeNumber,
} from '../utils/safeDataUtils';

export const StudentWalletPage: React.FC = () => {
  const { getUserWallet, updateDailyLimit, getUserBalanceLogs, transactions, orders } = useApp();
  const { currentUser } = useAuth();

  const wallet = currentUser ? getUserWallet(currentUser.id) : null;
  const [newLimit, setNewLimit] = useState<number>(wallet?.dailyLimit || 50000);
  const [isEditingLimit, setIsEditingLimit] = useState(false);
  const [isSavingLimit, setIsSavingLimit] = useState(false);

  // Pagination (10 per halaman)
  const PAGE_SIZE = 10;
  const [trxPage, setTrxPage] = useState(1);
  const [selectedTopUpProof, setSelectedTopUpProof] = useState<Transaction | null>(null);
  const [selectedBalanceLog, setSelectedBalanceLog] = useState<BalanceLog | null>(null);
  const [showChangePinModal, setShowChangePinModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  if (!currentUser || !wallet) {
    return <div className="p-8 text-center text-slate-400">Silakan login sebagai siswa</div>;
  }

  const handleSaveLimit = async () => {
    if (isSavingLimit) return;
    await runWithCooldown(setIsSavingLimit, () => {
      updateDailyLimit(currentUser.id, safeNonNegativeNumber(newLimit, 0));
      setIsEditingLimit(false);
    }, 550);
  };

  const studentBalanceLogs = safeArray(currentUser ? getUserBalanceLogs(currentUser.id) : []);
  const studentTransactions = safeArray(transactions).filter(
    (t) => currentUser && (t?.userId === currentUser.id || (t?.username && t.username === currentUser.username))
  );
  const studentOrders = safeArray(orders).filter(
    (o) => currentUser && (o?.userId === currentUser.id || (o?.username && o.username === currentUser.username))
  );

  const today = new Date().toISOString().split('T')[0];
  const todaySpent = wallet?.lastSpentDate === today ? safeNonNegativeNumber(wallet?.dailySpent, 0) : 0;
  const effectiveDailyLimit = Math.max(1, safeNonNegativeNumber(wallet?.dailyLimit, 50000));
  const limitPercent = Math.min(100, Math.round((todaySpent / effectiveDailyLimit) * 100));

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Page Title & Quick Security/Help Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            E-Wallet & Smart Pass Pembeli (Siswa/Guru)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Dompet digital non-tunai resmi SMKN 46 Jakarta untuk transaksi koperasi cepat dan aman.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowChangePinModal(true)}
            className="touch-target px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-bold transition active:scale-95"
          >
            🔐 Ubah PIN Transaksi
          </button>
          <button
            type="button"
            onClick={() => setShowHelpModal(true)}
            className="touch-target px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold transition active:scale-95"
          >
            ❓ Panduan & Bantuan
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Virtual Smart Card & Daily Limit (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Fintech Virtual Student Card */}
          <div className="rounded-3xl p-6 bg-gradient-to-tr from-slate-900 via-indigo-950 to-indigo-900 text-white shadow-2xl relative overflow-hidden border border-indigo-800/40">
            {/* Holographic Glows */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/20 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />

            <div className="relative z-10 space-y-6">
              {/* Header: School & Chip */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Kop46Monogram variant="dark" className="w-8 h-8 shrink-0" />
                  <div>
                    <h3 className="text-xs font-bold tracking-wider uppercase text-slate-200">
                      SMKN 46 JAKARTA
                    </h3>
                    <p className="text-[10px] text-cyan-300 font-mono">STUDENT SMART CARD</p>
                  </div>
                </div>

                {/* EMV Chip graphic */}
                <div className="w-10 h-7 rounded-md bg-amber-300/80 border border-amber-200 shadow-inner flex items-center justify-center">
                  <div className="w-6 h-4 border border-amber-600/40 rounded-xs" />
                </div>
              </div>

              {/* Balance */}
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-slate-300 uppercase tracking-wider">
                  Saldo Digital Tersedia
                </span>
                <div className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
                  <span>Rp {formatCurrency(wallet?.balance ?? 0)}</span>
                </div>
              </div>

              {/* Card Footer: Student Info */}
              <div className="pt-2 border-t border-white/10 flex items-end justify-between text-xs">
                <div>
                  <div className="font-mono text-[11px] text-slate-400">NISN: {currentUser.nisn}</div>
                  <div className="font-bold text-sm text-white tracking-wide mt-0.5">
                    {currentUser.fullName}
                  </div>
                  <div className="text-[10px] text-cyan-300">{currentUser.kelas}</div>
                </div>

                <div className="text-right">
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                    KOP46 DIGITAL
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Daily Spending Limit Setting Card */}
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Limit Pengeluaran Harian
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Batas maksimal jajan harian untuk mengontrol pengeluaran
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsEditingLimit(!isEditingLimit)}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {isEditingLimit ? 'Batal' : 'Ubah Limit'}
              </button>
            </div>

            {/* Visual Progress Bar */}
            <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/60">
              <div className="flex justify-between text-xs gap-2">
                <span className="text-slate-500">Terpakai Hari Ini:</span>
                <span className="font-bold text-slate-900 dark:text-white text-right">
                  Rp {formatCurrency(todaySpent)} / Rp {formatCurrency(wallet?.dailyLimit ?? 500000)}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    limitPercent > 80 ? 'bg-rose-500' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${limitPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>0%</span>
                <span>{limitPercent}% terpakai</span>
                <span>100%</span>
              </div>
            </div>

            {/* Edit Limit Form */}
            {isEditingLimit && (
              <div className="space-y-3 pt-2 animate-in fade-in duration-150">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Batas Belanja Harian Baru (Rp)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[25000, 50000, 75000, 100000, 150000, 200000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={isSavingLimit}
                      onClick={() => setNewLimit(amt)}
                      className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition disabled:opacity-50 ${
                        newLimit === amt
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      Rp {(amt / 1000).toFixed(0)}k
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1 min-w-0">
                  <input
                    type="number"
                    min={0}
                    onKeyDown={preventNegativeNumberKeyDown}
                    value={newLimit || ''}
                    onChange={(e) => setNewLimit(safeNonNegativeNumber(e.target.value, 0))}
                    placeholder="Ketik nominal angka tanpa titik (contoh: 50000)"
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:font-normal placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={handleSaveLimit}
                    disabled={isSavingLimit}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
                  >
                    {isSavingLimit ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Statement & Mutation History (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Riwayat Mutasi Saldo & Nota Digital
                </h3>
                <p className="text-xs text-slate-400">Catatan pengisian saldo & pembelanjaan siswa terpusat</p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {studentBalanceLogs.length} Mutasi
              </span>
            </div>

            <div className="space-y-2.5">
              {studentBalanceLogs.length === 0 ? (
                <EmptyState
                  emoji="📜"
                  title="Belum ada riwayat transaksi"
                  description="Saldo kamu masih utuh! Mulai belanja di Katalog atau lakukan Top-Up di Loket Kasir."
                  className="py-10 my-2"
                />
              ) : (
                studentBalanceLogs
                  .slice((trxPage - 1) * PAGE_SIZE, trxPage * PAGE_SIZE)
                  .map((log) => {
                    const isTopUp = log.type === 'TOP_UP';
                    const isRefund = log.type === 'REFUND';
                    const isPlus = isTopUp || isRefund;

                    return (
                      <div
                        key={log.id}
                        className={`flex items-center justify-between p-3.5 rounded-2xl border transition ${
                          isTopUp
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-800/60 hover:bg-emerald-100/40'
                            : isRefund
                            ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200/70 dark:border-amber-800/60 hover:bg-amber-100/40'
                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-700/60 hover:bg-slate-100/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isTopUp
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                                : isRefund
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                                : 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {isTopUp ? (
                              <ArrowDownLeft className="w-4 h-4" />
                            ) : isRefund ? (
                              <RotateCcw className="w-4 h-4" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                              <span className="truncate">{log.description}</span>
                            </h4>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                              {log.id} • {new Date(log.timestamp).toLocaleString('id-ID')}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0 ml-3">
                          <span
                            className={`text-xs font-black font-mono ${
                              isTopUp
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : isRefund
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {isPlus ? '+' : '-'} Rp {formatCurrency(log?.amount ?? 0)}
                          </span>
                          <div className="text-[10px] text-slate-400 font-mono">
                            Saldo: Rp {formatCurrency(log?.afterBalance ?? 0)}
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedBalanceLog(log)}
                            className="mt-1 text-[10px] text-primary font-bold hover:underline flex items-center gap-1 justify-end ml-auto cursor-pointer"
                            title="Unduh Bukti Nota / PDF"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Unduh Bukti Nota / PDF</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>

            {/* Pagination Footer */}
            <Pagination
              currentPage={trxPage}
              totalItems={studentBalanceLogs.length}
              pageSize={PAGE_SIZE}
              onPageChange={setTrxPage}
              itemLabel="mutasi transaksi"
            />
          </div>
        </div>
      </div>

      {/* MODAL PEMBELI: Bukti Struk Top-Up / Mutasi Resmi */}
      {selectedBalanceLog && (
        <BalanceReceiptModal
          log={selectedBalanceLog}
          onClose={() => setSelectedBalanceLog(null)}
        />
      )}

      {/* MODAL PEMBELI: Ubah PIN Transaksi */}
      <ChangePinModal
        isOpen={showChangePinModal}
        onClose={() => setShowChangePinModal(false)}
      />

      {/* MODAL PEMBELI: Pusat Bantuan & WhatsApp CS */}
      <HelpCenterModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
      />
    </div>
  );
};
