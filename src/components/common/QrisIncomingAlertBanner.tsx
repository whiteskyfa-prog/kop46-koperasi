import React from 'react';
import { QrCode, Volume2, VolumeX, X, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/safeDataUtils';

export const QrisIncomingAlertBanner: React.FC = () => {
  const { qrisIncomingAlert, dismissQrisIncomingAlert, isQrisVoiceMuted, toggleQrisVoiceMute } = useApp();

  if (!qrisIncomingAlert) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-1.5rem)] max-w-md pointer-events-auto animate-in fade-in slide-in-from-top-4 duration-300"
    >
      <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-400 dark:border-emerald-600 bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-2xl shadow-emerald-600/35 p-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
            <QrCode className="w-6 h-6 text-white" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/20 text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-3 h-3" />
                Saldo Masuk QRIS
              </span>
              <span className="text-[11px] font-semibold text-emerald-100 truncate">
                {qrisIncomingAlert.channelLabel}
              </span>
            </div>

            <p className="text-2xl font-black tracking-tight tabular-nums mt-1 leading-none">
              + Rp {formatCurrency(qrisIncomingAlert.amount)}
            </p>

            <p className="text-xs text-emerald-50/95 mt-1.5 leading-snug">
              Yeay! Pembayaran QRIS dari{' '}
              <strong className="font-bold text-white">{qrisIncomingAlert.buyerName}</strong>{' '}
              berhasil masuk ke Kop46! 🎉
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleQrisVoiceMute}
              className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition"
              title={
                isQrisVoiceMuted
                  ? 'Suara Notifikasi QRIS Nonaktif (Klik untuk Nyalakan)'
                  : 'Suara Notifikasi QRIS Aktif (Klik untuk Matikan)'
              }
              aria-label={isQrisVoiceMuted ? 'Nyalakan suara notifikasi QRIS' : 'Matikan suara notifikasi QRIS'}
            >
              {isQrisVoiceMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={dismissQrisIncomingAlert}
              className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition"
              aria-label="Tutup notifikasi Saldo Masuk QRIS"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
