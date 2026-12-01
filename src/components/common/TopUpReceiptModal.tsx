import React, { useRef } from 'react';
import {
  X,
  Printer,
  Download,
  CheckCircle2,
  Receipt,
  UserCheck,
  Calendar,
  CreditCard,
  Building2,
  Clock,
  Sparkles,
} from 'lucide-react';
import jsPDF from 'jspdf';
import { Transaction } from '../../types';
import { formatCurrency, safeNonNegativeNumber } from '../../utils/safeDataUtils';
import {
  KOP46_LOGO_ASPECT_RATIO,
  KOP46_LOGO_PATH,
  loadKop46LogoDataUrl,
} from '../../utils/kopSuratLogo';

interface TopUpReceiptModalProps {
  transaction: Transaction;
  onClose: () => void;
  onNewTransaction?: () => void;
  mode?: 'kasir-success' | 'kasir-reprint' | 'student-proof';
}

export const TopUpReceiptModal: React.FC<TopUpReceiptModalProps> = ({
  transaction,
  onClose,
  onNewTransaction,
  mode = 'kasir-success',
}) => {
  const receiptRef = useRef<HTMLDivElement>(null);

  // Fallbacks if some properties were not set
  const kopName = 'Kop46 SMKN 46 Jakarta';
  const kopAddress = 'Jl. Cipinang Muara I No.1, Jatinegara, Jakarta Timur';
  const trxId = transaction.transactionNumber || transaction.id;
  const trxDate = new Date(transaction.createdAt).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const cashierName = transaction.cashierName || 'Petugas Kasir Kop46';
  const studentName = transaction.userName || 'Siswa SMKN 46';
  const studentNisn = transaction.userNisn || '0078912345';
  const studentClass = transaction.userClass || 'XII PPLG 1';
  const topUpAmount = safeNonNegativeNumber(transaction?.amount, 0);
  const rawFinal = transaction?.finalBalance;
  const prevBalance =
    transaction?.previousBalance !== undefined
      ? safeNonNegativeNumber(transaction.previousBalance, 0)
      : Math.max(0, safeNonNegativeNumber(rawFinal, topUpAmount) - topUpAmount);
  const finalBalance =
    rawFinal !== undefined ? safeNonNegativeNumber(rawFinal, prevBalance + topUpAmount) : prevBalance + topUpAmount;

  const handlePrint = () => {
    // Add print class to document body to enforce thermal layout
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
        format: [80, 178], // Standard 80mm thermal receipt roll dimensions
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
      doc.setFontSize(9);
      doc.setTextColor(...primaryColor);
      doc.text('BUKTI STRUK TOP-UP SALDO E-WALLET', 40, 23 + headerOffset, { align: 'center' });

      // Dotted Divider 1
      doc.setLineDashPattern([1, 1], 0);
      doc.setDrawColor(120, 120, 120);
      doc.line(6, 26 + headerOffset, 74, 26 + headerOffset);

      // Metadata section
      doc.setFont('courier', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(30, 30, 30);

      let y = 31 + headerOffset;
      const printRow = (label: string, value: string, isBold = false) => {
        if (isBold) {
          doc.setFont('courier', 'bold');
        } else {
          doc.setFont('courier', 'normal');
        }
        doc.text(label, 7, y);
        doc.text(value, 73, y, { align: 'right' });
        y += 4.5;
      };

      printRow('ID Transaksi', trxId, true);
      printRow('Waktu Transaksi', trxDate);
      printRow('Kasir Loket', cashierName);
      printRow('Nama Siswa', studentName, true);
      printRow('NISN', studentNisn);
      printRow('Kelas', studentClass);
      printRow('Metode Bayar', 'TUNAI (CASH)');

      // Dotted Divider 2
      y += 1;
      doc.line(6, y, 74, y);
      y += 5;

      // Financial Details
      printRow('Saldo Sebelum', `Rp ${formatCurrency(prevBalance)}`);
      
      doc.setFont('courier', 'bold');
      doc.setFontSize(9);
      doc.text('NOMINAL TOP-UP', 7, y);
      doc.text(`+ Rp ${formatCurrency(topUpAmount)}`, 73, y, { align: 'right' });
      y += 5.5;

      doc.setFontSize(8);
      printRow('Biaya Admin Loket', 'Rp 0 (GRATIS)');

      // Solid Divider for Total
      doc.setLineDashPattern([], 0);
      doc.setDrawColor(40, 40, 40);
      doc.setLineWidth(0.4);
      doc.line(6, y, 74, y);
      y += 5.5;

      doc.setFont('courier', 'bold');
      doc.setFontSize(9.5);
      doc.text('SALDO AKHIR SISWA', 7, y);
      doc.text(`Rp ${formatCurrency(finalBalance)}`, 73, y, { align: 'right' });
      y += 6;

      // Status Stamp
      doc.setDrawColor(16, 185, 129); // emerald
      doc.setFillColor(236, 253, 245);
      doc.roundedRect(18, y, 44, 7, 1.5, 1.5, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(5, 150, 105);
      doc.text('STATUS: TRANSAKSI BERHASIL', 40, y + 4.8, { align: 'center' });
      y += 12;

      // Footer
      doc.setFont('courier', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(60, 60, 60);
      doc.text('Terima Kasih - Simpan Bukti Pembayaran Ini', 40, y, { align: 'center' });
      doc.text('Struk digital sah koperasi SMKN 46', 40, y + 4, { align: 'center' });

      // Save PDF
      doc.save(`Struk_TopUp_${trxId}.pdf`);
    } catch (e) {
      console.error('Error generating PDF:', e);
      // Fallback to browser print
      window.print();
    }
  };

  const isReprint = mode === 'kasir-reprint';
  const isStudent = mode === 'student-proof';

  return (
    <div className="fixed inset-0 z-[99990] flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div role="dialog" aria-modal="true" className="relative w-full max-w-lg min-w-0 max-h-[calc(100dvh-1.5rem)] flex flex-col bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 my-auto z-[99999]">
        {/* HEADER MODAL (Sticky Top - flex-shrink-0) */}
        <div className="no-print p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900 z-10 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                isStudent
                  ? 'bg-cyan-100 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400'
                  : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {isStudent ? <Receipt className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {isStudent
                  ? 'Bukti Top-Up Resmi'
                  : isReprint
                  ? 'Cetak Ulang Struk Kasir'
                  : 'Top-Up Saldo Berhasil!'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isStudent
                  ? 'Tanda terima pengisian saldo digital e-wallet'
                  : 'Struk transaksi kasir siap dicetak via printer thermal / PDF'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            title="Tutup dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* BODY PREVIEW STRUK (Scrollable Container - flex-1 overflow-y-auto) */}
        <div className="p-4 bg-slate-100 dark:bg-slate-950/60 flex justify-center flex-1 overflow-y-auto custom-scrollbar">
          {/* THE THERMAL RECEIPT COMPONENT (Print Target) */}
          <div
            id="thermal-receipt-printable"
            ref={receiptRef}
            className="w-full max-w-[340px] h-fit bg-white text-slate-900 p-5 rounded-xl shadow-lg border border-slate-200 font-mono text-xs relative select-text my-auto"
          >
            {/* Top jagged/sawtooth receipt paper simulation */}
            <div className="no-print absolute -top-1.5 left-0 right-0 h-2 bg-radial from-slate-200 to-transparent bg-[length:8px_8px] repeat-x" />

            {/* Header Koperasi */}
            <div className="text-center pb-3 border-b border-dashed border-slate-400 space-y-1">
              <div className="inline-flex items-center justify-center bg-white rounded-xl px-2 py-1 mb-0.5">
                <img
                  src={KOP46_LOGO_PATH}
                  alt="Koperasi 46 – SMKN 46 Jakarta"
                  className="h-12 w-auto object-contain"
                />
              </div>
              <div className="flex items-center justify-center gap-1.5 font-bold text-sm tracking-tight text-slate-900">
                <span>{kopName}</span>
              </div>
              <p className="text-[10px] text-slate-600 leading-tight">
                {kopAddress}
              </p>
              <div className="inline-block mt-1 px-2 py-0.5 rounded-sm bg-slate-100 border border-slate-300 text-[10px] font-bold uppercase tracking-wider">
                STRUK TOP-UP SALDO E-WALLET
              </div>
            </div>

            {/* Metadata Section */}
            <div className="py-3 border-b border-dashed border-slate-300 space-y-1.5 text-[11px]">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">ID TRANSAKSI:</span>
                <span className="font-extrabold text-slate-900">{trxId}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">TANGGAL/WAKTU:</span>
                <span className="text-slate-800">{trxDate}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">PETUGAS KASIR:</span>
                <span className="font-semibold text-slate-800">{cashierName}</span>
              </div>
              <div className="pt-1 border-t border-dotted border-slate-200 flex justify-between items-center">
                <span className="text-slate-500">NAMA SISWA:</span>
                <span className="font-bold text-slate-900 truncate max-w-[170px] text-right">
                  {studentName}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">NISN / KELAS:</span>
                <span className="text-slate-800">{studentNisn} / {studentClass}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">METODE:</span>
                <span className="font-semibold text-emerald-700">TUNAI (CASH)</span>
              </div>
            </div>

            {/* Nominal Section */}
            <div className="py-3 border-b-2 border-slate-800 space-y-1.5 text-[11px]">
              <div className="flex justify-between items-center text-slate-600">
                <span>Saldo Sebelum:</span>
                <span>Rp {formatCurrency(prevBalance)}</span>
              </div>
              <div className="flex justify-between items-center text-sm font-black text-slate-900 py-0.5">
                <span>NOMINAL TOP-UP:</span>
                <span className="text-emerald-700 font-extrabold">
                  + Rp {formatCurrency(topUpAmount)}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-500 text-[10px]">
                <span>Biaya Admin Koperasi:</span>
                <span className="text-emerald-600 font-semibold">Rp 0 (GRATIS)</span>
              </div>
            </div>

            {/* Total Balance Akhir */}
            <div className="py-3 border-b border-dashed border-slate-400 space-y-2">
              <div className="flex justify-between items-center text-sm font-extrabold text-slate-900">
                <span>SALDO AKHIR SISWA:</span>
                <span className="text-base text-primary font-black">
                  Rp {formatCurrency(finalBalance)}
                </span>
              </div>

              {/* Status Badge */}
              <div className="text-center py-1 rounded bg-emerald-50 border border-emerald-300 text-emerald-800 font-bold text-[10px] tracking-wider uppercase">
                ✓ LUNAS / BERHASIL DIKREDITKAN
              </div>
            </div>

            {/* Receipt Footer Message */}
            <div className="pt-3 text-center space-y-1 text-[10px] text-slate-500">
              <p className="font-bold text-slate-700">
                Terima Kasih - Simpan Bukti Pembayaran Ini
              </p>
              <p className="text-[9px]">
                Informasi & Kendala: Loket Layanan Koperasi SMKN 46
              </p>
              <div className="pt-1.5 flex items-center justify-center gap-1 font-mono text-[8px] text-slate-400">
                <span>• • • KOP46 DIGITAL SMART CASHIER • • •</span>
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER ACTION BUTTONS (Locked Bottom - flex-shrink-0) */}
        <div className="no-print p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-10 flex-shrink-0">
          <div className="flex flex-col sm:flex-row items-center justify-end gap-2 sm:gap-3 w-full">
            {isStudent ? (
              <>
                {/* 1. Unduh Bukti PDF (Student Primary) */}
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="bg-primary hover:bg-primary-hover text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 whitespace-nowrap shadow-primary transition active:scale-95 cursor-pointer w-full sm:w-auto"
                >
                  <Download className="w-4 h-4" />
                  <span>📥 Unduh Bukti PDF</span>
                </button>

                {/* 2. Cetak Bukti */}
                <button
                  type="button"
                  onClick={handlePrint}
                  className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 whitespace-nowrap transition active:scale-95 cursor-pointer w-full sm:w-auto"
                >
                  <Printer className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <span>🖨️ Cetak Bukti</span>
                </button>

                {/* 3. Tutup */}
                <button
                  type="button"
                  onClick={onClose}
                  className="border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium py-2.5 px-4 rounded-xl whitespace-nowrap transition cursor-pointer w-full sm:w-auto"
                >
                  Tutup
                </button>
              </>
            ) : (
              <>
                {/* 1. Cetak Struk (Kasir Primary) */}
                <button
                  type="button"
                  onClick={handlePrint}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 whitespace-nowrap shadow-sm transition active:scale-95 cursor-pointer w-full sm:w-auto"
                >
                  <Printer className="w-4 h-4" />
                  <span>🖨️ Cetak Struk</span>
                </button>

                {/* 2. Unduh PDF */}
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 whitespace-nowrap transition active:scale-95 cursor-pointer w-full sm:w-auto"
                >
                  <Download className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <span>📥 Unduh PDF</span>
                </button>

                {/* 3. Tutup & Transaksi Baru */}
                {onNewTransaction ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNewTransaction();
                    }}
                    className="border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium py-2.5 px-4 rounded-xl whitespace-nowrap transition cursor-pointer w-full sm:w-auto"
                  >
                    Tutup & Transaksi Baru
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium py-2.5 px-4 rounded-xl whitespace-nowrap transition cursor-pointer w-full sm:w-auto"
                  >
                    Tutup
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
