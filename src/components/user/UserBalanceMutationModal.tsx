import React, { useState } from 'react';
import {
  X,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
  Receipt,
  Download,
  Printer,
  Search,
  Filter,
  Calendar,
  Sparkles,
  CreditCard,
  ShieldCheck,
  FileSpreadsheet,
} from 'lucide-react';
import { User, BalanceLog } from '../../types';
import { useApp } from '../../context/AppContext';
import { BalanceReceiptModal } from '../common/BalanceReceiptModal';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  formatCurrency,
  safeArray,
  safeNonNegativeNumber,
} from '../../utils/safeDataUtils';
import { renderOfficialKopSuratPdf } from '../../utils/kopSuratLogo';

interface UserBalanceMutationModalProps {
  user: User;
  onClose: () => void;
}

export const UserBalanceMutationModal: React.FC<UserBalanceMutationModalProps> = ({
  user,
  onClose,
}) => {
  const { getUserBalanceLogs, getUserWallet } = useApp();
  const wallet = getUserWallet(user.id);
  const currentBalance = safeNonNegativeNumber(wallet?.balance, 0);

  const logs = safeArray(getUserBalanceLogs(user.id));

  const [filterType, setFilterType] = useState<'ALL' | 'TOP_UP' | 'PAYMENT' | 'REFUND'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReceiptLog, setSelectedReceiptLog] = useState<BalanceLog | null>(null);

  // Computations
  const totalTopUp = logs
    .filter((l) => l?.type === 'TOP_UP')
    .reduce((sum, l) => sum + safeNonNegativeNumber(l?.amount), 0);

  const totalPayment = logs
    .filter((l) => l?.type === 'PAYMENT')
    .reduce((sum, l) => sum + safeNonNegativeNumber(l?.amount), 0);

  const totalRefund = logs
    .filter((l) => l?.type === 'REFUND')
    .reduce((sum, l) => sum + safeNonNegativeNumber(l?.amount), 0);

  // Filtered logs
  const filteredLogs = logs.filter((log) => {
    const matchesType = filterType === 'ALL' || log?.type === filterType;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return matchesType;
    const matchesSearch =
      (log?.id ?? '').toLowerCase().includes(q) ||
      (log?.description ?? '').toLowerCase().includes(q) ||
      Boolean(log?.referenceId && log.referenceId.toLowerCase().includes(q)) ||
      Boolean(log?.cashierName && log.cashierName.toLowerCase().includes(q));
    return matchesType && matchesSearch;
  });

  const handleDownloadStatementPdf = async () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = doc.internal.pageSize.getWidth();

      // Kop Surat Resmi SMKN 46 Jakarta & Koperasi 46
      const titleY = await renderOfficialKopSuratPdf(doc, {
        pageWidth,
        unitLine: 'UNIT LAYANAN E-WALLET & KEUANGAN SISWA (KOPERASI 46)',
      });

      // Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text('REKENING KORAN & MUTASI SALDO E-WALLET SISWA', pageWidth / 2, titleY, { align: 'center' });

      // Student info block
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);

      doc.text(`Nama Siswa  : ${user.fullName}`, 14, titleY + 8);
      doc.text(`NISN / Username: ${user.nisn || '-'} / @${user.username}`, 14, titleY + 13);
      doc.text(`Kelas / Jurusan: ${user.kelas || '-'}`, 14, titleY + 18);

      doc.text(`Tanggal Cetak  : ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, 120, titleY + 8);
      doc.text(`Total Transaksi: ${logs.length} kali mutasi`, 120, titleY + 13);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 58, 138);
      doc.text(`Saldo E-Wallet : Rp ${formatCurrency(currentBalance)}`, 120, titleY + 18);

      // Table of mutations
      const tableData = logs.map((l) => [
        l.id,
        new Date(l.timestamp).toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        l.type === 'TOP_UP' ? 'TOP-UP (+)' : l.type === 'REFUND' ? 'REFUND (+)' : 'BELANJA (-)',
        l.description ?? '-',
        `Rp ${formatCurrency(l?.prevBalance)}`,
        `${l.type === 'PAYMENT' ? '-' : '+'}Rp ${formatCurrency(l?.amount)}`,
        `Rp ${formatCurrency(l?.afterBalance)}`,
      ]);

      autoTable(doc, {
        startY: titleY + 24,
        theme: 'grid',
        head: [['ID Mutasi', 'Waktu', 'Jenis', 'Keterangan Transaksi', 'Saldo Awal', 'Nominal', 'Saldo Akhir']],
        body: tableData,
        headStyles: {
          fillColor: [30, 58, 138],
          textColor: [255, 255, 255],
          fontSize: 7.5,
          fontStyle: 'bold',
        },
        bodyStyles: {
          fontSize: 7,
          textColor: [30, 41, 59],
        },
        columnStyles: {
          0: { cellWidth: 26, fontStyle: 'bold' },
          1: { cellWidth: 26 },
          2: { cellWidth: 20, fontStyle: 'bold' },
          3: { cellWidth: 50 },
          4: { cellWidth: 22, halign: 'right' },
          5: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
          6: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
        },
      });

      const finalY = (doc as any).lastAutoTable.finalY + 10;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('* Dokumen ini dicetak otomatis oleh Sistem E-Wallet Kop46 SMKN 46 Jakarta dan sah tanpa stempel basah.', 14, finalY);

      doc.save(`Rekening-Koran-${user.username}-${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (e) {
      console.error('Error generating statement PDF:', e);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in overflow-y-auto">
      <div role="dialog" aria-modal="true" className="relative w-full max-w-4xl min-w-0 max-h-[calc(100dvh-1.5rem)] flex flex-col bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 my-auto">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary-light flex items-center justify-center text-primary shrink-0">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  Riwayat Mutasi Saldo: {user.fullName}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  @{user.username}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                NISN: <span className="font-mono">{user.nisn || '-'}</span> • Kelas: {user.kelas || '-'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadStatementPdf}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition"
              title="Unduh Rekening Koran PDF Lengkap"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Rekening Koran (PDF)</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <div className="p-5 bg-slate-50/60 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Total Top-Up Masuk
              </span>
              <div className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 mt-1">
                +Rp {formatCurrency(totalTopUp)}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Total Belanja Keluar
              </span>
              <div className="text-base sm:text-lg font-black text-rose-600 dark:text-rose-400 mt-1">
                -Rp {formatCurrency(totalPayment)}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Total Refund Kembali
              </span>
              <div className="text-base sm:text-lg font-black text-amber-600 dark:text-amber-400 mt-1">
                +Rp {formatCurrency(totalRefund)}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-primary/10 border border-primary/20 shadow-xs">
              <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
                Saldo Aktif Saat Ini
              </span>
              <div className="text-base sm:text-lg font-black text-primary mt-1">
                Rp {formatCurrency(currentBalance)}
              </div>
            </div>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'ALL', label: `Semua (${logs.length})` },
              {
                id: 'TOP_UP',
                label: `Top-Up (${logs.filter((l) => l.type === 'TOP_UP').length})`,
              },
              {
                id: 'PAYMENT',
                label: `Belanja (${logs.filter((l) => l.type === 'PAYMENT').length})`,
              },
              {
                id: 'REFUND',
                label: `Refund (${logs.filter((l) => l.type === 'REFUND').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterType(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  filterType === tab.id
                    ? 'bg-primary text-white shadow-primary'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari ID mutasi, kode transaksi, atau keterangan..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Table Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3 font-bold">ID Mutasi</th>
                <th className="py-2.5 px-3 font-bold">Waktu</th>
                <th className="py-2.5 px-3 font-bold">Jenis</th>
                <th className="py-2.5 px-3 font-bold">Keterangan</th>
                <th className="py-2.5 px-3 font-bold text-right">Saldo Awal</th>
                <th className="py-2.5 px-3 font-bold text-right">Nominal</th>
                <th className="py-2.5 px-3 font-bold text-right">Saldo Akhir</th>
                <th className="py-2.5 px-3 font-bold text-center">Nota</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <span className="text-3xl block mb-2 select-none">📜</span>
                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      Belum ada riwayat transaksi
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Saldo kamu masih utuh! Belum ada mutasi yang tercatat untuk akun ini.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((l) => {
                  const isPlus = l.type === 'TOP_UP' || l.type === 'REFUND';
                  return (
                    <tr
                      key={l.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-white">
                        {l.id}
                      </td>
                      <td className="py-3 px-3 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                        {new Date(l.timestamp).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            l.type === 'TOP_UP'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : l.type === 'REFUND'
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                          }`}
                        >
                          {l.type === 'TOP_UP'
                            ? 'Top-Up'
                            : l.type === 'REFUND'
                            ? 'Refund'
                            : 'Belanja'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300 max-w-[220px] truncate">
                        <span>{l.description}</span>
                        {l.cashierName && (
                          <div className="text-[10px] text-slate-400">
                            Petugas: {l.cashierName}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-500 font-mono">
                        Rp {formatCurrency(l?.prevBalance)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-extrabold font-mono ${
                          isPlus
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isPlus ? '+' : '-'}Rp {formatCurrency(l?.amount)}
                      </td>
                      <td className="py-3 px-3 text-right font-extrabold font-mono text-slate-900 dark:text-white">
                        Rp {formatCurrency(l?.afterBalance)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => setSelectedReceiptLog(l)}
                          className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-primary-light hover:text-primary dark:hover:bg-slate-800 text-[11px] font-bold inline-flex items-center gap-1 transition"
                          title="Lihat & Cetak Nota Struk"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Nota</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-between items-center shrink-0">
          <p className="text-xs text-slate-400">
            Total tercatat: <strong>{filteredLogs.length}</strong> transaksi mutasi
          </p>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-200 transition"
          >
            Tutup
          </button>
        </div>
      </div>

      {/* Child Modal: Struk Nota Individual */}
      {selectedReceiptLog && (
        <BalanceReceiptModal
          log={selectedReceiptLog}
          onClose={() => setSelectedReceiptLog(null)}
        />
      )}
    </div>
  );
};
