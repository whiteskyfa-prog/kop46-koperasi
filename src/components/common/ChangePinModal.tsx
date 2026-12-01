import React, { useState } from 'react';
import { KeyRound, X, CheckCircle2, Eye, EyeOff, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { runWithCooldown } from '../../utils/safeDataUtils';

interface ChangePinModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChangePinModal: React.FC<ChangePinModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, updateUser } = useAuth();
  const { addToast } = useApp();

  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !currentUser) return null;

  const currentValidPin = currentUser.transactionPin || '201208';

  const triggerShakeError = (msg: string) => {
    setErrorMsg(msg);
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 480);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (oldPin.trim() !== currentValidPin) {
      triggerShakeError('PIN Lama yang Anda masukkan salah!');
      addToast({
        type: 'error',
        title: '❌ PIN Lama Tidak Sesuai',
        message: 'Pastikan Anda memasukkan PIN lama 6-digit dengan benar (Default: 201208).',
      });
      return;
    }

    if (!/^\d{6}$/.test(newPin)) {
      triggerShakeError('PIN Baru wajib terdiri dari tepat 6 digit angka.');
      return;
    }

    if (newPin !== confirmPin) {
      triggerShakeError('Konfirmasi PIN Baru tidak cocok.');
      return;
    }

    if (newPin === oldPin) {
      triggerShakeError('PIN Baru tidak boleh sama dengan PIN Lama.');
      return;
    }

    if (isSubmitting) return;
    await runWithCooldown(setIsSubmitting, async () => {
      const res = await updateUser(currentUser.id, { transactionPin: newPin });

      if (res.success) {
        addToast({
          type: 'success',
          title: '🔐 PIN Transaksi Diperbarui!',
          message: 'PIN keamanan 6-digit baru Anda aktif untuk seluruh transaksi E-Wallet.',
        });
        setOldPin('');
        setNewPin('');
        setConfirmPin('');
        onClose();
      } else {
        triggerShakeError(res.message || 'Gagal memperbarui PIN transaksi.');
      }
    }, 550);
  };

  const sanitizeNumeric = (val: string) => val.replace(/\D/g, '').slice(0, 6);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
      <div
        className={`w-full sm:max-w-md min-w-0 rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 pb-safe max-h-[calc(100dvh-1.5rem)] overflow-y-auto ${
          isShaking ? 'animate-shake' : ''
        }`}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 text-primary flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                🔐 Ubah PIN Transaksi
              </h3>
              <p className="text-[11px] text-slate-400">
                Keamanan 6-digit checkout E-Wallet Kop46
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="touch-target p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Info banner */}
          <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/60 text-[11px] text-indigo-800 dark:text-indigo-300 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              Untuk keamanan, masukkan PIN lama Anda terlebih dahulu sebelum mengatur PIN baru. (PIN bawaan akun baru: <strong className="font-mono">201208</strong>)
            </span>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowPins(!showPins)}
              className="text-xs font-semibold text-slate-500 hover:text-primary flex items-center gap-1"
            >
              {showPins ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPins ? 'Sembunyikan Angka' : 'Tampilkan Angka'}</span>
            </button>
          </div>

          {/* Old PIN */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              PIN Lama (6 Digit Angka) <span className="text-rose-500">*</span>
            </label>
            <input
              type={showPins ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={6}
              value={oldPin}
              onChange={(e) => setOldPin(sanitizeNumeric(e.target.value))}
              placeholder="Ketik PIN lama 6 digit (default: 201208)"
              required
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-base tracking-[0.4em] text-center placeholder:tracking-normal placeholder:font-sans placeholder:text-xs placeholder:text-slate-400 focus:ring-2 focus:ring-primary outline-hidden"
            />
          </div>

          {/* New PIN */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              PIN Baru (6 Digit Angka) <span className="text-rose-500">*</span>
            </label>
            <input
              type={showPins ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(sanitizeNumeric(e.target.value))}
              placeholder="Ketik PIN baru 6 angka (contoh: 123456)"
              required
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-base tracking-[0.4em] text-center placeholder:tracking-normal placeholder:font-sans placeholder:text-xs placeholder:text-slate-400 focus:ring-2 focus:ring-primary outline-hidden"
            />
          </div>

          {/* Confirm New PIN */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Konfirmasi PIN Baru (6 Digit Angka) <span className="text-rose-500">*</span>
            </label>
            <input
              type={showPins ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(sanitizeNumeric(e.target.value))}
              placeholder="Ketik ulang PIN baru 6 angka"
              required
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-base tracking-[0.4em] text-center placeholder:tracking-normal placeholder:font-sans placeholder:text-xs placeholder:text-slate-400 focus:ring-2 focus:ring-primary outline-hidden"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="touch-target flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-200 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || oldPin.length !== 6 || newPin.length !== 6 || confirmPin.length !== 6}
              className="touch-target flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-40 text-white font-bold text-xs shadow-primary transition flex items-center justify-center gap-1.5"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan PIN Baru</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
