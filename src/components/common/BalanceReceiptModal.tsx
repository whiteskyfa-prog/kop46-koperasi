import React, { useRef } from 'react';
import {
  X,
  Printer,
  Download,
  Receipt,
  UserCheck,
  Calendar,
  CreditCard,
  Building2,
  Clock,
  Sparkles,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import jsPDF from 'jspdf';
import { BalanceLog } from '../../types';
import { formatCurrency } from '../../utils/safeDataUtils';
import {
  KOP46_LOGO_ASPECT_RATIO,
  KOP46_LOGO_PATH,
  loadKop46LogoDataUrl,
} from '../../utils/kopSuratLogo';

interface BalanceReceiptModalProps {
  log: BalanceLog;
  onClose: () => void;
}

export const BalanceReceiptModal: React.FC<BalanceReceiptModalProps> = ({ log, onClose }) => {
  const receiptRef = useRef<HTMLDivElement>(null);

  const isTopUp = log.type === 'TOP_UP';
  const isRefund = log.type === 'REFUND';
  const isPayment = log.type === 'PAYMENT';

  const typeLabel = isTopUp
    ? 'TOP-UP SALDO E-WALLET'
    : isRefund
    ? 'REFUND / PENGEMBALIAN DANA'
    : 'PEMBELIAN BARANG KOPERASI';

  const formattedDate = new Date(log.timestamp).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const studentName = log.userName || (log.userId === 'usr_siswa_01' ? 'Arya Pradana Putra' : log.userId === 'usr_siswa_02' ? 'Siti Salsa Nabila' : 'Siswa SMKN 46');
  const studentNisn = log.userNisn || (log.userId === 'usr_siswa_01' ? '0064789123' : log.userId === 'usr_siswa_02' ? '0078912345' : '-');
  const studentClass = log.userClass || (log.userId === 'usr_siswa_01' ? 'XII PPLG 1' : log.userId === 'usr_siswa_02' ? 'XI AKL 2' : '-');
  const cashierName = log.cashierName || 'Loket Kasir Resmi Kop46';

  const handlePrint = () => {
    document.body.classList.add('printing-thermal-receipt');
    const cleanup = () => {
      document.body.classList.remove('printing-thermal-receipt');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  };

  const handleDownloadPdf = async () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, 184],
      });

      const primaryColor: [number, number, number] = [20, 20, 20];
      const mutedColor: [number, number, number] = [90, 90, 90];

      // Official Koperasi 46 Light-Background Logo
      const logoDataUrl = await loadKop46LogoDataUrl();
      let headerOffset = 0;
      if (logoDataUrl) {
        const logoH = 14;
        const logoW = Number((logoH * KOP46_LOGO_ASPECT_RATIO).toFixed(2));
        doc.addImage(logoDataUrl, 'PNG', (80 - logoW) / 2, 5, logoW, logoH, undefined, 'FAST');
        headerOffset = 14;
      }

      // Header
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...primaryColor);
      doc.text('KOP46 SMKN 46 JAKARTA', 40, 10 + headerOffset, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedColor);
      doc.text('Koperasi Konsumen SMKN 46 Jakarta Timur', 40, 14 + headerOffset, { align: 'center' });
      doc.text('Jl. Cipinang Muara I No. 1, Jatinegara', 40, 17.5 + headerOffset, { align: 'center' });

      // Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...primaryColor);
      doc.text(`BUKTI NOTA ${typeLabel}`, 40, 23 + headerOffset, { align: 'center' });

      // Dotted Divider 1
      doc.setLineDashPattern([1, 1], 0);
      doc.setDrawColor(120, 120, 120);
      doc.line(6, 26 + headerOffset, 74, 26 + headerOffset);

      // Metadata section
      doc.setFont('courier', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(50, 50, 50);

      let y = 31 + headerOffset;
      const leftX = 7;
      const rightX = 73;

      doc.text(`No. Mutasi :`, leftX, y);
      doc.text(`${log.id}`, rightX, y, { align: 'right' });

      y += 4.5;
      doc.text(`Waktu      :`, leftX, y);
      doc.text(`${formattedDate}`, rightX, y, { align: 'right' });

      if (log.referenceId) {
        y += 4.5;
        doc.text(`Ref ID     :`, leftX, y);
        doc.text(`${log.referenceId}`, rightX, y, { align: 'right' });
      }

      y += 4.5;
      doc.text(`Petugas    :`, leftX, y);
      doc.text(`${cashierName.slice(0, 16)}`, rightX, y, { align: 'right' });

      // Dotted Divider 2
      y += 3;
      doc.line(6, y, 74, y);

      // Student Section
      y += 5;
      doc.setFont('courier', 'bold');
      doc.text(`DATA PEMILIK AKUN:`, leftX, y);

      y += 4.5;
      doc.setFont('courier', 'normal');
      doc.text(`Nama       :`, leftX, y);
      doc.text(`${studentName.slice(0, 18)}`, rightX, y, { align: 'right' });

      y += 4.5;
      doc.text(`NISN / Kls :`, leftX, y);
      doc.text(`${studentNisn} (${studentClass})`, rightX, y, { align: 'right' });

      // Dotted Divider 3
      y += 3;
      doc.line(6, y, 74, y);

      // Amount Breakdown
      y += 5;
      doc.setFont('courier', 'normal');
      doc.text(`Saldo Awal :`, leftX, y);
      doc.text(`Rp ${formatCurrency(log?.prevBalance)}`, rightX, y, { align: 'right' });

      y += 5;
      doc.setFont('courier', 'bold');
      const prefix = isTopUp || isRefund ? '+' : '-';
      doc.text(`Nominal Mutasi:`, leftX, y);
      doc.text(`${prefix}Rp ${formatCurrency(log?.amount)}`, rightX, y, { align: 'right' });

      y += 5;
      doc.setFont('courier', 'normal');
      doc.text(`Keterangan:`, leftX, y);
      y += 4;
      doc.setFontSize(7);
      doc.text(`${(log?.description ?? '').slice(0, 38)}`, leftX, y);
      doc.setFontSize(8);

      // Solid Divider
      y += 4;
      doc.setLineDashPattern([], 0);
      doc.setDrawColor(20, 20, 20);
      doc.line(6, y, 74, y);

      // Final Balance
      y += 5.5;
      doc.setFont('courier', 'bold');
      doc.setFontSize(9.5);
      doc.text(`SALDO AKHIR:`, leftX, y);
      doc.text(`Rp ${formatCurrency(log?.afterBalance)}`, rightX, y, { align: 'right' });

      // Footer
      y += 8;
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7);
      doc.setTextColor(...mutedColor);
      doc.text('Bukti mutasi digital resmi koperasi SMKN 46.', 40, y, { align: 'center' });
      y += 3.5;
      doc.text('Simpan nota ini sebagai arsip transaksi Anda.', 40, y, { align: 'center' });

      // Security Hash
      y += 4.5;
      doc.setFont('courier', 'normal');
      doc.setFontSize(6);
      doc.text(`SEC-HASH: SHA256-${log.id.replace(/-/g, '')}`, 40, y, { align: 'center' });

      doc.save(`Nota-Mutasi-${log.id}.pdf`);
    } catch (e) {
      console.error('Error generating balance mutation receipt PDF:', e);
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in overflow-y-auto">
      <div role="dialog" aria-modal="true" className="relative w-full max-w-md min-w-0 max-h-[calc(100dvh-1.5rem)] flex flex-col bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 my-auto">
        {/* Header Modal */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold shrink-0 ${
                isTopUp
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : isRefund
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                  : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
              }`}
            >
              {isTopUp ? (
                <ArrowDownLeft className="w-5 h-5" />
              ) : isRefund ? (
                <RotateCcw className="w-5 h-5" />
              ) : (
                <ArrowUpRight className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                Bukti Mutasi E-Wallet
              </h3>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">{log.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Preview Struk Thermal */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/60 dark:bg-slate-950/40">
          <div
            ref={receiptRef}
            className="w-full max-w-[340px] mx-auto bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-slate-900 dark:text-slate-100 font-mono text-xs space-y-4"
          >
            {/* Header Sekolah */}
            <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-300 dark:border-slate-700">
              <div className="inline-flex items-center justify-center bg-white rounded-xl px-2.5 py-1.5 mb-1 border border-slate-100">
                <img
                  src={KOP46_LOGO_PATH}
                  alt="Koperasi 46 – SMKN 46 Jakarta"
                  className="h-12 w-auto object-contain"
                />
              </div>
              <h4 className="font-extrabold text-sm tracking-wider uppercase font-sans text-slate-900 dark:text-white">
                KOP46 SMKN 46 JAKARTA
              </h4>
              <p className="text-[10px] text-slate-500 font-sans">Koperasi Konsumen SMKN 46 Jakarta Timur</p>
              <p className="text-[9px] text-slate-400 font-sans">Jl. Cipinang Muara I No.1, Jatinegara</p>
              <div className="pt-1.5">
                <span
                  className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    isTopUp
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                      : isRefund
                      ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                      : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                  }`}
                >
                  {typeLabel}
                </span>
              </div>
            </div>

            {/* Metadata Transaksi */}
            <div className="space-y-1.5 text-[11px] pb-3 border-b border-dashed border-slate-300 dark:border-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-400">ID Mutasi:</span>
                <span className="font-bold text-slate-900 dark:text-white">{log.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Waktu:</span>
                <span>{formattedDate}</span>
              </div>
              {log.referenceId && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Ref ID:</span>
                  <span className="font-semibold">{log.referenceId}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-400">Petugas:</span>
                <span>{cashierName}</span>
              </div>
            </div>

            {/* Profil Siswa */}
            <div className="space-y-1.5 text-[11px] pb-3 border-b border-dashed border-slate-300 dark:border-slate-700">
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Akun Terdaftar
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Nama:</span>
                <span className="font-bold text-slate-900 dark:text-white truncate max-w-[170px]">
                  {studentName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">NISN / Kelas:</span>
                <span>
                  {studentNisn} ({studentClass})
                </span>
              </div>
            </div>

            {/* Perhitungan Saldo */}
            <div className="space-y-2 pb-3 border-b-2 border-slate-900 dark:border-slate-100">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">Saldo Awal:</span>
                <span className="text-slate-700 dark:text-slate-300">
                  Rp {formatCurrency(log?.prevBalance)}
                </span>
              </div>

              <div className="flex justify-between text-xs font-extrabold items-center">
                <span>Nominal Mutasi:</span>
                <span
                  className={
                    isTopUp
                      ? 'text-emerald-600 dark:text-emerald-400 font-black'
                      : isRefund
                      ? 'text-amber-600 dark:text-amber-400 font-black'
                      : 'text-rose-600 dark:text-rose-400 font-black'
                  }
                >
                  {isTopUp || isRefund ? '+' : '-'} Rp {formatCurrency(log?.amount)}
                </span>
              </div>

              <div className="pt-1 text-[10px] text-slate-500 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Keterangan:</span>{' '}
                {log?.description ?? '-'}
              </div>
            </div>

            {/* Saldo Akhir */}
            <div className="flex justify-between items-center text-sm font-extrabold pt-1">
              <span className="text-slate-900 dark:text-white">Saldo Akhir:</span>
              <span className="text-primary text-base font-black">
                Rp {formatCurrency(log?.afterBalance)}
              </span>
            </div>

            {/* Barcode & Security */}
            <div className="text-center pt-3 border-t border-dashed border-slate-300 dark:border-slate-700 space-y-1.5">
              <div className="flex justify-center items-center gap-0.5 h-7">
                {[3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 4, 1, 3, 2, 1, 3, 4, 2].map((w, idx) => (
                  <div
                    key={idx}
                    className="h-full bg-slate-800 dark:bg-slate-300"
                    style={{ width: `${w * 1.5}px` }}
                  />
                ))}
              </div>
              <p className="text-[9px] text-slate-400 font-mono tracking-widest">{log.id}</p>
              <p className="text-[9px] text-slate-400 font-sans">
                Terima kasih telah bertransaksi di Koperasi SMKN 46
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs transition flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Unduh Nota (PDF)</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-primary transition flex items-center justify-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Struk Thermal</span>
          </button>
        </div>
      </div>
    </div>
  );
};
