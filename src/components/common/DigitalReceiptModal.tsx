import React, { useMemo } from 'react';
import { Order, OrderItem, Transaction } from '../../types';
import { useApp } from '../../context/AppContext';
import { formatCurrency, safeArray } from '../../utils/safeDataUtils';
import { formatIndonesianDateLabel } from '../../utils/qrisDefaults';
import {
  Receipt,
  Printer,
  X,
  Calendar,
  QrCode,
  CheckCircle2,
  Clock,
  Store,
  Smartphone,
} from 'lucide-react';

interface DigitalReceiptModalProps {
  order?: Order | null;
  transaction?: Transaction | null;
  showPrintButton: boolean;
  onClose: () => void;
}

export const DigitalReceiptModal: React.FC<DigitalReceiptModalProps> = ({
  order: initialOrder,
  transaction: initialTrx,
  showPrintButton,
  onClose,
}) => {
  const { orders, transactions, headerConfig } = useApp();

  // Read live state when available so status updates reflect immediately
  const liveOrder = useMemo(() => {
    if (initialOrder) {
      return safeArray(orders).find((o) => o.id === initialOrder.id) || initialOrder;
    }
    if (initialTrx?.referenceId) {
      return safeArray(orders).find((o) => o.orderCode === initialTrx.referenceId) || null;
    }
    return null;
  }, [initialOrder, initialTrx, orders]);

  const liveTrx = useMemo(() => {
    if (initialTrx) {
      return safeArray(transactions).find((t) => t.id === initialTrx.id) || initialTrx;
    }
    if (liveOrder?.orderCode) {
      return safeArray(transactions).find((t) => t.referenceId === liveOrder.orderCode) || null;
    }
    return null;
  }, [initialTrx, liveOrder, transactions]);

  if (!liveOrder && !liveTrx) return null;

  const receiptNumber =
    liveTrx?.transactionNumber || (liveOrder ? `STRUK-${liveOrder.orderCode}` : 'STRUK-KOP46');
  const createdAtIso = liveTrx?.createdAt || liveOrder?.createdAt || new Date().toISOString();
  const formattedDateTime = new Date(createdAtIso).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const buyerName = liveOrder?.userName || liveTrx?.userName || 'Pelanggan Umum';
  const buyerClass = liveOrder?.userClass || liveTrx?.userClass;
  const cashierName =
    liveOrder?.cashierName || liveTrx?.cashierName || (liveOrder?.orderChannel === 'ONLINE' ? 'Loket Koperasi Kop46' : 'Kasir Koperasi');
  const orderChannel = liveOrder?.orderChannel || liveTrx?.orderChannel || (liveTrx?.type === 'POS_PURCHASE' ? 'POS_DIRECT' : 'ONLINE');
  const handoverType =
    liveOrder?.handoverType ||
    liveTrx?.handoverType ||
    (liveOrder || liveTrx?.type === 'PRE_ORDER' ? 'PRE_ORDER' : 'DIRECT');

  const pickupDate = liveOrder?.pickupDate || liveTrx?.pickupDate;
  const pickupDayLabel =
    liveOrder?.pickupDayLabel ||
    liveTrx?.pickupDayLabel ||
    (pickupDate ? formatIndonesianDateLabel(pickupDate) : undefined);

  const items: OrderItem[] = safeArray(
    liveOrder?.items?.length ? liveOrder.items : liveTrx?.items
  );
  const totalAmount = liveOrder?.totalAmount ?? liveTrx?.amount ?? 0;
  const paymentMethod = liveOrder?.paymentMethod || liveTrx?.paymentMethod || 'CASH';
  const cashReceived = liveOrder?.cashReceived ?? liveTrx?.cashReceived;
  const changeGiven = liveOrder?.changeGiven ?? liveTrx?.changeGiven ?? 0;

  const isPendingCash = liveOrder?.status === 'PENDING_PAYMENT';
  const isPendingVerify = liveOrder?.status === 'PENDING_VERIFICATION';
  const isCompleted = liveOrder?.status === 'COMPLETED' || (!liveOrder && !!liveTrx);
  const isCancelled = liveOrder?.status === 'CANCELLED';
  const isPreOrder = handoverType === 'PRE_ORDER' && !!liveOrder;

  const handlePrint = () => {
    if (!showPrintButton) return;
    document.body.classList.add('printing-thermal-receipt');
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.body.classList.remove('printing-thermal-receipt');
      }, 300);
    }, 60);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto"
      >
        {/* Modal Top Header */}
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800 no-print">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary text-white flex items-center justify-center shadow-xs">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {showPrintButton ? 'Struk Transaksi Koperasi' : 'Struk Digital Pembelian'}
              </h3>
              <p className="text-[10px] text-slate-500">
                {showPrintButton
                  ? 'Siap dicetak atau disimpan sebagai bukti pembayaran'
                  : 'Bukti transaksi resmi Koperasi SMKN 46 Jakarta'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable / Digital Receipt Body */}
        <div
          id="thermal-receipt-printable"
          className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-dashed border-slate-300 dark:border-slate-700 p-4 text-xs text-slate-800 dark:text-slate-200 space-y-3"
        >
          {/* Coop Title */}
          <div className="text-center border-b border-dashed border-slate-300 dark:border-slate-700 pb-3 space-y-0.5">
            <p className="font-black text-sm tracking-tight text-slate-900 dark:text-white uppercase">
              {headerConfig.coopName || 'Kop46 - Koperasi SMKN 46 Jakarta'}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              SMKN 46 Jakarta Timur • Jl. Cipinang Pulo No. 19
            </p>
            <div className="pt-1 flex flex-wrap items-center justify-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                  orderChannel === 'POS_DIRECT'
                    ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                    : 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
                }`}
              >
                {orderChannel === 'POS_DIRECT' ? (
                  <Store className="w-3 h-3" />
                ) : (
                  <Smartphone className="w-3 h-3" />
                )}
                {orderChannel === 'POS_DIRECT'
                  ? 'Langsung di Koperasi (POS)'
                  : 'Pesan Online / Tidak Langsung'}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                  isPendingCash || isPendingVerify
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                    : isCancelled
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                }`}
              >
                {isPendingVerify ? (
                  <>
                    <Clock className="w-3 h-3" />
                    Menunggu Dicek Kasir
                  </>
                ) : isPendingCash ? (
                  <>
                    <Clock className="w-3 h-3" />
                    Bayar Tunai di Loket
                  </>
                ) : isCancelled ? (
                  'DIBATALKAN'
                ) : isCompleted ? (
                  <>
                    <CheckCircle2 className="w-3 h-3" />
                    SELESAI • LUNAS
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3" />
                    SIAP DIAMBIL DI LOKET
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Receipt Metadata */}
          <div className="space-y-1 text-[11px] border-b border-dashed border-slate-300 dark:border-slate-700 pb-2.5">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">No. Struk:</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">{receiptNumber}</span>
            </div>
            {liveOrder?.orderCode && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Kode Booking:</span>
                <span className="font-mono font-bold text-primary">{liveOrder.orderCode}</span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Tanggal / Waktu:</span>
              <span className="font-mono">{formattedDateTime}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Nama Pembeli:</span>
              <span className="font-bold text-right">
                {buyerName}
                {buyerClass ? ` (${buyerClass})` : ''}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Petugas / Kasir:</span>
              <span className="font-semibold text-right">{cashierName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Pengambilan:</span>
              <span className="font-bold text-right">
                {handoverType === 'PRE_ORDER' ? 'Ambil Nanti (Pre-Order)' : 'Ambil Langsung'}
              </span>
            </div>
            {handoverType === 'PRE_ORDER' && (
              <div className="mt-1.5 space-y-1.5">
                {pickupDayLabel && (
                  <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                      <Calendar className="w-3.5 h-3.5" />
                      📅 Jadwal Pengambilan:
                    </span>
                    <span className="font-extrabold text-[11px] text-amber-900 dark:text-amber-200">
                      {pickupDayLabel}
                    </span>
                  </div>
                )}
                <div className="p-2 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-[10.5px] leading-relaxed text-amber-900 dark:text-amber-200 font-semibold">
                  📝 Catatan: Barang dapat diambil pada hari &amp; tanggal yang tertera di atas, hanya pada jam operasional koperasi berlangsung.
                </div>
              </div>
            )}
          </div>

          {/* Itemized List */}
          <div className="border-b border-dashed border-slate-300 dark:border-slate-700 pb-2.5 space-y-1.5">
            <div className="flex justify-between text-[10px] font-bold uppercase text-slate-400">
              <span>Rincian Barang</span>
              <span>Subtotal</span>
            </div>
            {items.length > 0 ? (
              items.map((item, idx) => (
                <div key={idx} className="flex justify-between items-start gap-2 text-[11px]">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white leading-tight">
                      {item.productName}
                    </p>
                    <p className="text-[10px] text-slate-500 font-mono">
                      {item.quantity} x Rp {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-mono font-bold shrink-0">
                    Rp {formatCurrency(item.subtotal)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-[11px] text-slate-500 italic">
                {liveTrx?.description || 'Transaksi Koperasi SMKN 46'}
              </p>
            )}
          </div>

          {/* Payment Summary */}
          <div className="space-y-1 text-[11px]">
            <div className="flex justify-between items-center text-sm font-black text-slate-900 dark:text-white">
              <span>TOTAL BAYAR</span>
              <span className="font-mono">Rp {formatCurrency(totalAmount)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
              <span>Metode Pembayaran:</span>
              <span className="font-bold">
                {paymentMethod === 'QRIS'
                  ? isPendingVerify
                    ? 'QRIS Koperasi (Menunggu Dicek Kasir)'
                    : 'QRIS Koperasi'
                  : isPendingCash
                  ? 'Tunai di Loket (Belum Dibayar)'
                  : 'Tunai (CASH)'}
              </span>
            </div>
            {paymentMethod === 'CASH' && !isPendingCash && cashReceived !== undefined && (
              <>
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                  <span>Uang Diterima:</span>
                  <span className="font-mono font-semibold">Rp {formatCurrency(cashReceived)}</span>
                </div>
                <div className="flex justify-between items-center text-emerald-700 dark:text-emerald-400 font-bold">
                  <span>Kembalian:</span>
                  <span className="font-mono">Rp {formatCurrency(changeGiven)}</span>
                </div>
              </>
            )}
          </div>

          {/* Embedded QR Pass for Pre-Order */}
          {isPreOrder && liveOrder && (
            <div className="pt-2.5 border-t border-dashed border-slate-300 dark:border-slate-700 text-center space-y-1.5">
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase text-slate-500">
                <QrCode className="w-3.5 h-3.5 text-primary" />
                <span>QR Pass Pengambilan Barang</span>
              </div>
              <div className="inline-block p-2.5 rounded-xl bg-white border border-slate-200">
                <svg className="w-24 h-24 mx-auto" viewBox="0 0 200 200" fill="none">
                  <rect width="200" height="200" fill="white" rx="8" />
                  <rect x="18" y="18" width="46" height="46" rx="6" fill="#0f172a" />
                  <rect x="26" y="26" width="30" height="30" rx="3" fill="white" />
                  <rect x="34" y="34" width="14" height="14" rx="2" fill="#0284c7" />
                  <rect x="136" y="18" width="46" height="46" rx="6" fill="#0f172a" />
                  <rect x="144" y="26" width="30" height="30" rx="3" fill="white" />
                  <rect x="152" y="34" width="14" height="14" rx="2" fill="#0284c7" />
                  <rect x="18" y="136" width="46" height="46" rx="6" fill="#0f172a" />
                  <rect x="26" y="144" width="30" height="30" rx="3" fill="white" />
                  <rect x="34" y="152" width="14" height="14" rx="2" fill="#0284c7" />
                  <rect x="78" y="24" width="14" height="14" fill="#0f172a" rx="2" />
                  <rect x="108" y="24" width="14" height="14" fill="#0284c7" rx="2" />
                  <rect x="78" y="54" width="14" height="14" fill="#0284c7" rx="2" />
                  <rect x="24" y="80" width="14" height="14" fill="#0f172a" rx="2" />
                  <rect x="52" y="80" width="14" height="14" fill="#0284c7" rx="2" />
                  <rect x="86" y="86" width="28" height="28" fill="#0284c7" rx="6" />
                  <rect x="134" y="80" width="14" height="14" fill="#0f172a" rx="2" />
                  <rect x="164" y="80" width="14" height="14" fill="#0284c7" rx="2" />
                  <rect x="24" y="108" width="14" height="14" fill="#0284c7" rx="2" />
                  <rect x="134" y="108" width="14" height="14" fill="#0f172a" rx="2" />
                  <rect x="78" y="138" width="14" height="14" fill="#0f172a" rx="2" />
                  <rect x="108" y="138" width="14" height="14" fill="#0284c7" rx="2" />
                  <rect x="138" y="138" width="14" height="14" fill="#0f172a" rx="2" />
                  <rect x="164" y="164" width="14" height="14" fill="#0284c7" rx="2" />
                </svg>
              </div>
              <p className="font-mono text-[11px] font-black text-primary tracking-wider">
                {liveOrder.orderCode}
              </p>
              <p className="font-mono text-[9px] text-slate-400 break-all">
                {liveOrder.qrPassCode}
              </p>
            </div>
          )}

          <div className="pt-2 border-t border-dashed border-slate-300 dark:border-slate-700 text-center text-[10px] text-slate-400">
            Terima kasih telah berbelanja di Koperasi SMKN 46 Jakarta! 😊
          </div>
        </div>

        {/* Bottom Buttons */}
        <div className="flex flex-col sm:flex-row gap-2 no-print">
          {showPrintButton && (
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-primary hover:opacity-90 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Struk</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
