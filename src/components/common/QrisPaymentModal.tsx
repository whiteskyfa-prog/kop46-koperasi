import React, { useRef, useState } from 'react';
import { QrisConfig } from '../../types';
import { formatCurrency } from '../../utils/safeDataUtils';
import {
  QrCode,
  X,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  AlertTriangle,
  Upload,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react';

interface QrisPaymentModalProps {
  totalAmount: number;
  qrisConfig: QrisConfig;
  buyerName?: string;
  subtitle?: string;
  isProcessing?: boolean;
  confirmLabel?: string;
  merchantWarningText?: string;
  requirePaymentProof?: boolean;
  onConfirmPaid: (paymentProofUrl?: string) => void;
  onClose: () => void;
}

function compressProofImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('File gambar kosong'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 960;
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.74);
          resolve(compressed || rawDataUrl);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const QrisPaymentModal: React.FC<QrisPaymentModalProps> = ({
  totalAmount,
  qrisConfig,
  buyerName,
  subtitle,
  isProcessing = false,
  confirmLabel = 'Konfirmasi Pembayaran QRIS Selesai',
  merchantWarningText,
  requirePaymentProof = false,
  onConfirmPaid,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [paymentProofUrl, setPaymentProofUrl] = useState<string>('');
  const [proofError, setProofError] = useState<string>('');
  const [isReadingProof, setIsReadingProof] = useState<boolean>(false);

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProofError('Format file harus berupa gambar (PNG, JPG, JPEG, atau WebP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setProofError('Ukuran foto terlalu besar (maksimal 10 MB).');
      return;
    }
    setProofError('');
    setIsReadingProof(true);
    try {
      const dataUrl = await compressProofImage(file);
      setPaymentProofUrl(dataUrl);
    } catch {
      setProofError('Gagal memuat foto bukti bayar. Silakan pilih ulang gambar.');
    } finally {
      setIsReadingProof(false);
    }
  };

  const canSubmit =
    !isProcessing &&
    !isReadingProof &&
    (!requirePaymentProof || Boolean(paymentProofUrl));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-sm">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Pembayaran QRIS Koperasi
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {qrisConfig.merchantName || 'Koperasi SMKN 46 Jakarta'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 uppercase tracking-wider block">
              Total Tagihan QRIS
            </span>
            {buyerName && (
              <span className="text-[11px] text-slate-600 dark:text-slate-300 block mt-0.5">
                Pembeli: <strong>{buyerName}</strong>
              </span>
            )}
            {subtitle && (
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                {subtitle}
              </span>
            )}
          </div>
          <span className="text-xl font-black text-sky-700 dark:text-sky-300 font-mono">
            Rp {formatCurrency(totalAmount)}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div className="w-56 sm:w-60 rounded-2xl overflow-hidden bg-white p-2 border border-slate-200 shadow-sm">
            <img
              src={qrisConfig.imageDataUrl}
              alt="QRIS Koperasi SMKN 46 Jakarta"
              className="w-full h-auto max-h-64 object-contain mx-auto rounded-xl"
            />
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 font-medium text-center">
            <Smartphone className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Scan menggunakan e-wallet (GoPay, OVO, DANA, ShopeePay) atau M-Banking</span>
          </div>
          {qrisConfig.nmid && (
            <span className="mt-1 text-[10px] font-mono text-slate-400">
              NMID: {qrisConfig.nmid} • {qrisConfig.isCustom ? 'QRIS Kustom Koperasi' : 'QRIS Standar Kop46'}
            </span>
          )}
        </div>

        {merchantWarningText && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex items-start gap-2 text-[11px] text-amber-900 dark:text-amber-200 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span>{merchantWarningText}</span>
          </div>
        )}

        {requirePaymentProof && (
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-sky-600" />
                <span>Upload Foto Bukti Bayar QRIS</span>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                Wajib
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Unggah screenshot / foto bukti transfer QRIS berhasil. Kasir akan mengecek dana masuk sebelum pesanan siap diambil.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleProofUpload}
              className="hidden"
            />

            {!paymentProofUrl ? (
              <button
                type="button"
                disabled={isReadingProof || isProcessing}
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3.5 px-4 rounded-xl border-2 border-dashed border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-900 hover:bg-sky-50 dark:hover:bg-sky-950/40 text-sky-700 dark:text-sky-300 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {isReadingProof
                    ? 'Memproses foto bukti...'
                    : '📸 Pilih / Upload Foto Bukti Bayar'}
                </span>
              </button>
            ) : (
              <div className="space-y-2">
                <div className="relative rounded-xl overflow-hidden border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 p-1.5">
                  <img
                    src={paymentProofUrl}
                    alt="Preview Bukti Bayar QRIS"
                    className="w-full max-h-48 object-contain rounded-lg mx-auto"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Foto bukti siap dikirim
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isProcessing}
                      className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition cursor-pointer"
                    >
                      Ganti Foto
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentProofUrl('');
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      disabled={isProcessing}
                      className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 hover:bg-rose-200 transition cursor-pointer"
                      title="Hapus foto bukti"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {proofError && (
              <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {proofError}
              </p>
            )}
          </div>
        )}

        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-start gap-2 text-[11px] text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          <span>
            Pastikan nominal transfer sesuai <strong>Rp {formatCurrency(totalAmount)}</strong> sebelum menekan tombol konfirmasi di bawah.
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="sm:w-1/3 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onConfirmPaid(requirePaymentProof ? paymentProofUrl : undefined)}
            disabled={!canSubmit}
            className="sm:w-2/3 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isProcessing ? 'Memproses...' : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
