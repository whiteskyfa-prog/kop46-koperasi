import React, { useState, useEffect } from 'react';
import { Order } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  QrCode,
  X,
  CheckCircle2,
  Clock,
  ShoppingBag,
  Copy,
  Check,
  AlertCircle,
  ShieldCheck,
  Calendar,
  User,
} from 'lucide-react';
import { formatCurrency, safeArray } from '../../utils/safeDataUtils';

interface QrPassModalProps {
  order: Order;
  onClose: () => void;
}

export const QrPassModal: React.FC<QrPassModalProps> = ({ order: initialOrder, onClose }) => {
  const { orders } = useApp();
  const [copied, setCopied] = useState(false);
  const [nowTime, setNowTime] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const liveClockStr = nowTime.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  // Always read live state from AppContext orders so if cashier verifies it in real-time, it updates instantly
  const liveOrder = safeArray(orders).find((o) => o?.id === initialOrder.id) || initialOrder;
  const liveOrderItems = safeArray(liveOrder?.items);
  const isCompleted = liveOrder.status === 'COMPLETED';
  const isCancelled = liveOrder.status === 'CANCELLED';
  const isActive = !isCompleted && !isCancelled;

  const handleCopyCode = () => {
    try {
      if (navigator?.clipboard?.writeText) {
        void navigator.clipboard.writeText(liveOrder?.orderCode || '').catch(() => {});
      }
    } catch {
      // ignore clipboard restrictions
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
      <div role="dialog" aria-modal="true" className="w-full max-w-sm sm:max-w-md min-w-0 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              isCompleted
                ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400'
                : isCancelled
                ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400'
                : 'bg-primary text-white shadow-primary'
            }`}>
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                🎟️ Tiket Pengambilan Barang
              </h3>
              <p className="text-[10px] text-slate-400">Koperasi SMKN 46 Jakarta 🏪</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="Tutup (QR Pass tetap tersimpan aman di akun)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Banner */}
        {isCompleted && (
          <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-200">
            <CheckCircle2 className="w-4 h-4 text-slate-700 dark:text-slate-300 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold block tracking-wide">PESANAN SELESAI — SUDAH DIAMBIL</span>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Barang pesanan telah diserahkan di loket kasir koperasi. Terima kasih sudah berbelanja! 😊
              </p>
              {liveOrder.pickupTime && (
                <p className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 mt-1 font-semibold">
                  ✓ {liveOrder.pickupTime}
                </p>
              )}
            </div>
          </div>
        )}

        {isCancelled && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold block">PESANAN DIBATALKAN</span>
              <p className="text-[11px] text-rose-700 dark:text-rose-300/90 mt-0.5">
                Pesanan ini telah dibatalkan dan stok produk telah dikembalikan ke etalase koperasi.
              </p>
            </div>
          </div>
        )}

        {isActive && (
          <div className={`p-3 rounded-2xl border space-y-2 ${
            liveOrder.status === 'PENDING_PAYMENT' || liveOrder.status === 'PENDING_VERIFICATION'
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
          }`}>
            <div className={`flex items-center justify-between text-xs ${
              liveOrder.status === 'PENDING_PAYMENT' || liveOrder.status === 'PENDING_VERIFICATION'
                ? 'text-amber-800 dark:text-amber-300'
                : 'text-emerald-800 dark:text-emerald-300'
            }`}>
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full animate-ping shrink-0 ${
                  liveOrder.status === 'PENDING_PAYMENT' || liveOrder.status === 'PENDING_VERIFICATION'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`} />
                <span className="font-black tracking-wide">
                  {liveOrder.status === 'PENDING_VERIFICATION'
                    ? 'MENUNGGU DICEK KASIR'
                    : liveOrder.status === 'PENDING_PAYMENT'
                    ? 'MENUNGGU BAYAR TUNAI DI LOKET'
                    : 'SIAP DIAMBIL DI LOKET'}
                </span>
              </div>
              <span className="text-xs font-mono font-black text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 px-2.5 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-2xs">
                {liveClockStr} WIB
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] opacity-85">
              <span>
                {liveOrder.status === 'PENDING_VERIFICATION'
                  ? 'Bukti bayar QRIS sedang diverifikasi kasir'
                  : liveOrder.status === 'PENDING_PAYMENT'
                  ? 'Tunjukkan QR ini & bayar tunai di kasir'
                  : 'Proteksi Anti-Screenshot Aktif (Jam berjalan real-time)'}
              </span>
              <span className="font-mono font-bold">
                {liveOrder.status === 'PENDING_VERIFICATION'
                  ? 'CEK BUKTI QRIS'
                  : liveOrder.paymentMethod === 'QRIS'
                  ? 'QRIS LUNAS'
                  : 'BAYAR TUNAI'}
              </span>
            </div>
          </div>
        )}

        {/* QR Code Container with Live Watermark or Stamp Overlay when Completed / Cancelled */}
        <div className="relative text-center py-2">
          <div className={`relative p-5 rounded-2xl bg-white dark:bg-slate-800 border-2 border-dashed inline-block shadow-inner transition-all overflow-hidden ${
            isCompleted
              ? 'border-slate-400 dark:border-slate-700 bg-slate-100/50'
              : isCancelled
              ? 'border-rose-300 dark:border-rose-900/60 bg-rose-50/20'
              : 'border-emerald-400/70'
          }`}>
            {/* Anti-Screenshot Live Watermark Header Strip */}
            {isActive && (
              <div className="mb-2 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-mono font-bold flex items-center justify-between gap-2 shadow-xs">
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
                <span className="tracking-wider">{liveClockStr}</span>
                <span className="text-cyan-300 truncate max-w-[85px]">{liveOrder.orderCode}</span>
              </div>
            )}

            {/* SVG QR Code */}
            <div className={`relative transition-all duration-300 ${
              isCompleted || isCancelled ? 'opacity-20 grayscale blur-[0.8px]' : 'opacity-100'
            }`}>
              <svg className="w-44 h-44 mx-auto" viewBox="0 0 200 200" fill="none">
                <rect width="200" height="200" fill="white" rx="12" />
                {/* Corner markers */}
                <rect x="20" y="20" width="45" height="45" rx="8" fill="#1e1b4b" />
                <rect x="27" y="27" width="31" height="31" rx="4" fill="white" />
                <rect x="34" y="34" width="17" height="17" rx="3" fill="#4f46e5" />

                <rect x="135" y="20" width="45" height="45" rx="8" fill="#1e1b4b" />
                <rect x="142" y="27" width="31" height="31" rx="4" fill="white" />
                <rect x="149" y="34" width="17" height="17" rx="3" fill="#4f46e5" />

                <rect x="20" y="135" width="45" height="45" rx="8" fill="#1e1b4b" />
                <rect x="27" y="142" width="31" height="31" rx="4" fill="white" />
                <rect x="34" y="149" width="17" height="17" rx="3" fill="#4f46e5" />

                {/* Center Badge - Koperasi 46 Monogram */}
                <circle cx="100" cy="100" r="17" fill="#FFFFFF" stroke="#1E3A8A" strokeWidth="2" />
                <g transform="translate(88, 88) scale(0.24)">
                  <path d="M17 12 H37 V43 L66 12 H88 L50 51 L86 88 H63 L37 61 V88 H17 V12 Z" stroke="#1E3A8A" strokeWidth="7" strokeLinejoin="round" fill="none" />
                  <path d="M61 48 V41 C61 36.2 64.8 33 69 33 C72.6 33 75.5 35.2 76.4 38.5" stroke="#F59E0B" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                  <rect x="57" y="48" width="24" height="21" rx="5" fill="#F97316" />
                </g>

                {/* Matrix data blocks */}
                <rect x="75" y="25" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="95" y="25" width="12" height="12" fill="#4f46e5" rx="2" />
                <rect x="115" y="25" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="75" y="45" width="12" height="12" fill="#4f46e5" rx="2" />
                <rect x="115" y="45" width="12" height="12" fill="#312e81" rx="2" />

                <rect x="25" y="75" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="45" y="75" width="12" height="12" fill="#4f46e5" rx="2" />
                <rect x="65" y="75" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="125" y="75" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="145" y="75" width="12" height="12" fill="#4f46e5" rx="2" />
                <rect x="165" y="75" width="12" height="12" fill="#312e81" rx="2" />

                <rect x="25" y="95" width="12" height="12" fill="#4f46e5" rx="2" />
                <rect x="45" y="95" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="65" y="95" width="12" height="12" fill="#4f46e5" rx="2" />
                <rect x="125" y="95" width="12" height="12" fill="#4f46e5" rx="2" />
                <rect x="145" y="95" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="165" y="95" width="12" height="12" fill="#4f46e5" rx="2" />

                <rect x="25" y="115" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="65" y="115" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="125" y="115" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="165" y="115" width="12" height="12" fill="#312e81" rx="2" />

                <rect x="75" y="135" width="12" height="12" fill="#4f46e5" rx="2" />
                <rect x="95" y="135" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="135" y="135" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="155" y="135" width="12" height="12" fill="#4f46e5" rx="2" />

                <rect x="75" y="155" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="95" y="155" width="12" height="12" fill="#4f46e5" rx="2" />
                <rect x="115" y="155" width="12" height="12" fill="#312e81" rx="2" />
                <rect x="135" y="155" width="12" height="12" fill="#4f46e5" rx="2" />
                <rect x="155" y="155" width="12" height="12" fill="#312e81" rx="2" />
              </svg>

              {/* Diagonal Live Watermark over active QR */}
              {isActive && (
                <div className="pointer-events-none select-none mt-1.5 text-[10px] font-mono font-bold text-indigo-700/80 dark:text-indigo-300/80 tracking-wider">
                  KOP46 LIVE PASS • {liveClockStr}
                </div>
              )}
            </div>

            {/* STAMP OVERLAY: "⚫ SUDAH DIAMBIL / HANGUS" / "DIBATALKAN" */}
            {isCompleted && (
              <div className="absolute inset-0 flex items-center justify-center p-2 pointer-events-none">
                <div className="rotate-[-12deg] border-[3.5px] border-slate-800 dark:border-slate-300 bg-white/95 dark:bg-slate-900/95 shadow-xl px-4 py-2.5 rounded-2xl text-center space-y-0.5">
                  <div className="flex items-center justify-center gap-1.5 text-slate-900 dark:text-white">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span className="font-black text-xs sm:text-sm tracking-wider uppercase">
                      ⚫ SUDAH DIAMBIL / HANGUS
                    </span>
                  </div>
                  <span className="text-[9px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                    TERVERIFIKASI KASIR KOP46
                  </span>
                </div>
              </div>
            )}

            {isCancelled && (
              <div className="absolute inset-0 flex items-center justify-center p-2 pointer-events-none">
                <div className="rotate-[-12deg] border-[3.5px] border-rose-600 bg-white/95 dark:bg-slate-900/95 shadow-xl px-4 py-2.5 rounded-2xl text-center space-y-0.5">
                  <div className="flex items-center justify-center gap-1.5 text-rose-600">
                    <AlertCircle className="w-5 h-5" />
                    <span className="font-black text-sm tracking-widest uppercase">
                      DIBATALKAN
                    </span>
                  </div>
                  <span className="text-[9px] font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider block">
                    STOK DIKEMBALIKAN
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Code & Copy Box */}
        <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-bold block">
              Kode Unik Verifikasi:
            </span>
            <span className="font-mono text-base font-extrabold text-primary tracking-wider">
              {liveOrder.orderCode}
            </span>
          </div>
          <button
            onClick={handleCopyCode}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-primary text-xs font-semibold shadow-xs transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-600 font-bold">Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin</span>
              </>
            )}
          </button>
        </div>

        {/* Order Details Accordion / Summary */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs space-y-2">
          <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
            <span className="text-slate-400">Pembeli:</span>
            <span className="font-bold text-slate-900 dark:text-white">{liveOrder.userName}</span>
          </div>

          <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
            <span className="text-slate-400">Waktu Order:</span>
            <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
              {new Date(liveOrder.createdAt).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>

          {liveOrder.pickupDayLabel && (
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span className="text-slate-400">📅 Jadwal Pengambilan:</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {liveOrder.pickupDayLabel}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-[10.5px] leading-relaxed text-amber-900 dark:text-amber-200 font-semibold">
                📝 Catatan: Barang dapat diambil pada hari &amp; tanggal yang tertera di atas, hanya pada jam operasional koperasi berlangsung.
              </div>
            </div>
          )}

          <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
            <span className="text-slate-400">Metode Bayar:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {liveOrder.status === 'PENDING_VERIFICATION'
                ? 'QRIS (Menunggu Dicek Kasir)'
                : liveOrder.paymentMethod === 'QRIS'
                ? 'QRIS Koperasi (Lunas)'
                : liveOrder.status === 'PENDING_PAYMENT'
                ? 'Tunai di Loket (Belum Bayar)'
                : 'Tunai (Lunas)'}
            </span>
          </div>

          {/* List of ordered items */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">
              Daftar Barang ({liveOrderItems.length} macam):
            </span>
            <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
              {liveOrderItems.map((i, idx) => (
                <div key={idx} className="flex justify-between text-[11px]">
                  <span className="text-slate-700 dark:text-slate-300 truncate max-w-[190px]">
                    {i?.productName ?? 'Produk'} <strong className="text-primary">(x{i?.quantity ?? 0})</strong>
                  </span>
                  <span className="font-mono text-slate-500">
                    Rp {formatCurrency(i?.subtotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
            <span className="font-bold text-slate-700 dark:text-slate-300">Total Pembayaran:</span>
            <span className="text-sm font-extrabold text-slate-900 dark:text-white">
              Rp {formatCurrency(liveOrder?.totalAmount)}
            </span>
          </div>

          {liveOrder.notes && (
            <div className="text-[10px] text-slate-500 italic bg-white dark:bg-slate-900/60 p-2 rounded-lg">
              Catatan: {liveOrder.notes}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="space-y-2 pt-1">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary-hover active:scale-98 text-white font-bold text-xs shadow-primary transition"
          >
            Tutup Tiket
          </button>
          <p className="text-[10px] text-center text-slate-400 leading-tight">
            Tiket QR ini tetap tersimpan permanen di akun Anda dan dapat dibuka kembali kapan saja sebelum diserahkan di kasir.
          </p>
        </div>
      </div>
    </div>
  );
};
