import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Order } from '../types';
import {
  QrCode,
  CheckCircle2,
  RotateCcw,
  Receipt,
  Calendar,
  Store,
  Smartphone,
} from 'lucide-react';
import { Pagination } from '../components/common/Pagination';
import { QrPassModal } from '../components/common/QrPassModal';
import { DigitalReceiptModal } from '../components/common/DigitalReceiptModal';
import { formatCurrency, runWithCooldown, safeArray } from '../utils/safeDataUtils';

export const StudentPickupPassPage: React.FC = () => {
  const { orders, cancelOrder } = useApp();
  const { currentUser } = useAuth();

  const [activeTabFilter, setActiveTabFilter] = useState<'active' | 'completed'>('active');
  const [activeQrModalOrder, setActiveQrModalOrder] = useState<Order | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);

  // Pagination (10 per page)
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(1);

  const safeOrders = safeArray(orders);
  const studentOrders = currentUser
    ? safeOrders
        .filter(
          (o) => o?.userId === currentUser.id || (o?.username && o.username === currentUser.username)
        )
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  const activeOrders = studentOrders.filter(
    (o) =>
      o?.status === 'PAID' ||
      o?.status === 'READY_FOR_PICKUP' ||
      o?.status === 'PENDING_PAYMENT' ||
      o?.status === 'PENDING_VERIFICATION'
  );

  const completedOrders = studentOrders.filter(
    (o) => o?.status === 'COMPLETED' || o?.status === 'CANCELLED'
  );

  const displayedList = activeTabFilter === 'active' ? activeOrders : completedOrders;

  const totalPages = Math.max(1, Math.ceil(displayedList.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const paginatedOrders = displayedList.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleConfirmCancelOrder = async () => {
    if (!orderToCancel || isCancellingOrder) return;
    await runWithCooldown(setIsCancellingOrder, async () => {
      const res = await cancelOrder(orderToCancel.id, 'Dibatalkan oleh pembeli via QR Pass view');
      if (res.success) {
        setOrderToCancel(null);
      }
    }, 550);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 text-white shadow-xl relative overflow-hidden border border-indigo-800/40">
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-cyan-300 text-xs font-semibold backdrop-blur-xs mb-3">
              <QrCode className="w-3.5 h-3.5" />
              <span>Riwayat Transaksi & Smart Pass Kop46</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              🧾 Riwayat Pesanan, Struk Digital &amp; QR Pass 🎟️
            </h1>
            <p className="text-xs sm:text-sm text-indigo-200 mt-1 max-w-xl">
              Pantau pesanan online maupun transaksi langsung di kasir, lihat jadwal pengambilan barang, serta buka Struk Digital dan QR Pass kapan saja.
            </p>
          </div>

        </div>
      </div>

      {/* Tabs Filter: Tiket Aktif vs Riwayat Selesai */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 w-fit">
          <button
            onClick={() => {
              setActiveTabFilter('active');
              setPage(1);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTabFilter === 'active'
                ? 'bg-white dark:bg-slate-900 text-primary shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Tiket Aktif Siap Ambil</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTabFilter === 'active'
                ? 'bg-primary-light text-primary'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}>
              {activeOrders.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTabFilter('completed');
              setPage(1);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTabFilter === 'completed'
                ? 'bg-white dark:bg-slate-900 text-primary shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Riwayat Selesai (Diambil)</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTabFilter === 'completed'
                ? 'bg-primary-light text-primary'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}>
              {completedOrders.length}
            </span>
          </button>
        </div>

        <div className="text-xs text-slate-400">
          Total {studentOrders.length} pesanan tercatat
        </div>
      </div>

      {/* Main Content Area */}
      {displayedList.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-primary flex items-center justify-center mx-auto shadow-inner">
            {activeTabFilter === 'active' ? (
              <QrCode className="w-8 h-8 opacity-60" />
            ) : (
              <CheckCircle2 className="w-8 h-8 opacity-60" />
            )}
          </div>

          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {activeTabFilter === 'active'
                ? 'Belum Ada Tiket Pre-Order Aktif'
                : 'Belum Ada Riwayat Pesanan Selesai'}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {activeTabFilter === 'active'
                ? 'Belum ada pesanan aktif saat ini. Silakan pilih kebutuhan sekolah melalui menu Katalog & Belanja.'
                : 'Pesanan yang telah diserahkan di loket kasir akan muncul otomatis di halaman ini.'}
            </p>
          </div>

        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {paginatedOrders.map((ord) => {
              const isDone = ord.status === 'COMPLETED';
              const isBatal = ord.status === 'CANCELLED';
              const isPendingCash = ord.status === 'PENDING_PAYMENT';
              const isPendingVerify = ord.status === 'PENDING_VERIFICATION';
              const canCancel =
                ord.status === 'PAID' ||
                ord.status === 'PENDING_PAYMENT' ||
                ord.status === 'PENDING_VERIFICATION';

              return (
                <div
                  key={ord.id}
                  className={`p-5 rounded-3xl border transition-all duration-200 flex flex-col justify-between space-y-4 ${
                    isDone
                      ? 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800'
                      : isBatal
                      ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40'
                      : isPendingCash || isPendingVerify
                      ? 'bg-amber-50/30 dark:bg-amber-950/15 border-amber-300 dark:border-amber-800 shadow-xs hover:border-amber-500'
                      : 'bg-white dark:bg-slate-900 border-indigo-200/80 dark:border-indigo-900/60 shadow-xs hover:border-primary hover:shadow-md'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Top Row: Code & Status */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-base font-extrabold text-primary">
                          {ord.orderCode}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          • {new Date(ord.createdAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide ${
                          isDone
                            ? 'bg-slate-800 text-white dark:bg-slate-700 dark:text-slate-200 border border-slate-600'
                            : isBatal
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                            : isPendingVerify
                            ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 border border-sky-300'
                            : isPendingCash
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200'
                        }`}
                      >
                        {isDone
                          ? 'Pesanan Selesai — Terima kasih sudah berbelanja! 🎉'
                          : isBatal
                          ? 'Dibatalkan'
                          : isPendingVerify
                          ? 'Menunggu Dicek Kasir'
                          : isPendingCash
                          ? 'Bayar Tunai di Loket'
                          : `Siap Diambil di Loket (${ord.paymentMethod})`}
                      </span>
                    </div>

                    {/* Channel & Pickup Date Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold ${
                          ord.orderChannel === 'POS_DIRECT'
                            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                        }`}
                      >
                        {ord.orderChannel === 'POS_DIRECT' ? (
                          <Store className="w-3 h-3" />
                        ) : (
                          <Smartphone className="w-3 h-3" />
                        )}
                        {ord.orderChannel === 'POS_DIRECT'
                          ? 'Langsung di Koperasi (POS)'
                          : 'Pesan Online'}
                      </span>

                      {ord.pickupDayLabel && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold">
                          <Calendar className="w-3 h-3" />
                          Ambil: {ord.pickupDayLabel}
                        </span>
                      )}
                    </div>

                    {/* Ordered Items Preview */}
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 space-y-1.5">
                      <div className="text-[10px] uppercase font-bold text-slate-400">
                        Item Pesanan ({safeArray(ord.items).length} macam):
                      </div>
                      <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                        {safeArray(ord.items).map((i, idx) => (
                          <div key={idx} className="flex justify-between text-xs gap-2">
                            <span className="text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                              {i?.productName} <strong className="text-primary">(x{i?.quantity ?? 0})</strong>
                            </span>
                            <span className="font-mono text-slate-500 shrink-0">
                              Rp {formatCurrency(i?.subtotal)}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-600 dark:text-slate-400">Total Transaksi:</span>
                        <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                          Rp {formatCurrency(ord.totalAmount)}
                        </span>
                      </div>
                    </div>

                    {ord.notes && (
                      <p className="text-[11px] text-slate-500 italic">
                        Catatan: {ord.notes}
                      </p>
                    )}

                    {isDone && ord.pickupTime && (
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono">
                        ✓ {ord.pickupTime}
                      </p>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    {canCancel ? (
                      <button
                        type="button"
                        onClick={() => setOrderToCancel(ord)}
                        className="px-3 py-2 rounded-xl text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition"
                      >
                        Batalkan
                      </button>
                    ) : (
                      <div className="text-[10px] text-slate-400">
                        {isDone ? 'Status: Selesai Diambil' : 'Status: Dibatalkan'}
                      </div>
                    )}

                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(ord)}
                        className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Struk Digital</span>
                      </button>

                      {ord.handoverType !== 'DIRECT' && (
                        <button
                          type="button"
                          onClick={() => setActiveQrModalOrder(ord)}
                          className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition active:scale-95 ${
                            isDone
                              ? 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200'
                              : 'bg-primary hover:bg-primary-hover text-white shadow-primary'
                          }`}
                        >
                          <QrCode className="w-4 h-4" />
                          <span>{isDone ? 'Bukti QR' : 'QR Pass'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <Pagination
              currentPage={safePage}
              totalItems={displayedList.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              itemLabel="tiket pesanan"
            />
          </div>
        </div>
      )}

      {/* DIGITAL RECEIPT MODAL (PEMBELI: STRICTLY NO PRINT BUTTON) */}
      {receiptOrder && (
        <DigitalReceiptModal
          order={receiptOrder}
          showPrintButton={false}
          onClose={() => setReceiptOrder(null)}
        />
      )}

      {/* QR PASS MODAL */}
      {activeQrModalOrder && (
        <QrPassModal
          order={activeQrModalOrder}
          onClose={() => setActiveQrModalOrder(null)}
        />
      )}

      {/* MODAL BATALKAN PESANAN */}
      {orderToCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div role="dialog" aria-modal="true" className="w-full max-w-sm min-w-0 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Batalkan Pesanan Pre-Order
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Apakah Anda yakin ingin membatalkan pesanan <strong className="font-mono text-indigo-600 dark:text-indigo-400">#{orderToCancel.orderCode}</strong> secara permanen?
              </p>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <span className="font-semibold block">
                  Total Pesanan: Rp {formatCurrency(orderToCancel.totalAmount)}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  Stok barang akan dikembalikan otomatis ke katalog koperasi.
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isCancellingOrder}
                onClick={() => setOrderToCancel(null)}
                className="touch-target flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-200 transition disabled:opacity-50"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={isCancellingOrder}
                onClick={handleConfirmCancelOrder}
                className="touch-target flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/30 transition flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isCancellingOrder ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Ya, Batalkan Pesanan</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
