import React, { useState, useEffect, useCallback } from 'react';
import { Lock, X, Delete, ShieldCheck, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency, runWithCooldown } from '../../utils/safeDataUtils';

interface PinVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerified: (verifiedPin?: string) => void | Promise<void>;
  expectedPin?: string;
  amount: number;
  title?: string;
  subtitle?: string;
}

export const PinVerificationModal: React.FC<PinVerificationModalProps> = ({
  isOpen,
  onClose,
  onVerified,
  expectedPin,
  amount,
  title = 'Verifikasi PIN Transaksi',
  subtitle = 'Masukkan 6-digit PIN keamanan E-Wallet Kop46 Anda untuk melanjutkan pembayaran.',
}) => {
  const { addToast } = useApp();
  const [pin, setPin] = useState('');
  const [showDigits, setShowDigits] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const validPin = (expectedPin || '201208').trim() || '201208';

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setErrorText('');
      setIsShaking(false);
      setIsProcessing(false);
    }
  }, [isOpen]);

  const verifyPinCode = useCallback(
    async (candidate: string) => {
      if (candidate.length !== 6 || isProcessing) return;

      if (candidate === validPin) {
        setErrorText('');
        await runWithCooldown(setIsProcessing, async () => {
          await onVerified(candidate);
        }, 550);
      } else {
        setErrorText('PIN Transaksi Salah! Silakan coba lagi.');
        setIsShaking(true);
        addToast({
          type: 'error',
          title: '❌ PIN Transaksi Salah!',
          message: 'PIN Transaksi Salah! Silakan coba lagi.',
        });
        setTimeout(() => {
          setIsShaking(false);
          setPin('');
        }, 480);
      }
    },
    [validPin, isProcessing, onVerified, addToast]
  );

  const handleDigitClick = (digit: string) => {
    if (isProcessing || pin.length >= 6) return;
    setErrorText('');
    const nextPin = pin + digit;
    setPin(nextPin);
    if (nextPin.length === 6) {
      setTimeout(() => {
        verifyPinCode(nextPin);
      }, 120);
    }
  };

  const handleBackspace = () => {
    if (isProcessing) return;
    setErrorText('');
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (isProcessing) return;
    setErrorText('');
    setPin('');
  };

  // Keyboard support for desktop testing
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (/^\d$/.test(e.key)) {
        handleDigitClick(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter' && pin.length === 6) {
        verifyPinCode(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
      <div
        className="w-full sm:max-w-sm min-w-0 rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-2xl space-y-4 sm:space-y-5 animate-in slide-in-from-bottom sm:zoom-in-95 duration-200 pb-safe max-h-[calc(100dvh-1rem)] overflow-y-auto custom-scrollbar"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 text-primary border border-indigo-200 dark:border-indigo-800 flex items-center justify-center shrink-0 shadow-xs">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                {title}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="touch-target p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Tutup Modal PIN"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Payment Summary Pill */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-50 to-cyan-50/60 dark:from-indigo-950/50 dark:to-slate-800/80 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Total Debit Saldo:</span>
          </div>
          <span className="text-base font-black text-primary font-mono">
            Rp {formatCurrency(amount ?? 0)}
          </span>
        </div>

        {/* 6-Digit PIN Display Box with Shake */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              PIN Keamanan (6 Digit)
            </span>
            <button
              type="button"
              onClick={() => setShowDigits(!showDigits)}
              className="text-[11px] font-semibold text-slate-500 hover:text-primary flex items-center gap-1 transition"
            >
              {showDigits ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Sembunyikan</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Lihat PIN</span>
                </>
              )}
            </button>
          </div>

          <div
            className={`grid grid-cols-6 gap-2 sm:gap-2.5 transition-all ${
              isShaking ? 'animate-shake' : ''
            }`}
          >
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const digit = pin[idx];
              const isFilled = digit !== undefined;
              const isCurrent = pin.length === idx;

              return (
                <div
                  key={idx}
                  className={`h-12 sm:h-13 rounded-2xl border-2 flex items-center justify-center font-mono text-lg font-black transition-all ${
                    errorText
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-600'
                      : isFilled
                      ? 'border-primary bg-indigo-50/70 dark:bg-indigo-950/60 text-primary shadow-xs scale-[1.02]'
                      : isCurrent
                      ? 'border-indigo-400 dark:border-indigo-600 bg-slate-50 dark:bg-slate-800'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-400'
                  }`}
                >
                  {isFilled ? (showDigits ? digit : '•') : ''}
                </div>
              );
            })}
          </div>

          {errorText && (
            <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 pt-1 animate-in fade-in">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorText}</span>
            </div>
          )}
        </div>

        {/* Interactive Touch-Friendly NumPad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              disabled={isProcessing}
              onClick={() => handleDigitClick(num)}
              className="touch-target h-13 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 active:scale-95 border border-slate-200/80 dark:border-slate-700 text-lg font-extrabold text-slate-900 dark:text-white transition shadow-2xs flex items-center justify-center cursor-pointer"
            >
              {num}
            </button>
          ))}

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleClear}
            className="touch-target h-13 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 active:scale-95 border border-slate-200/70 dark:border-slate-700 text-xs font-bold text-slate-500 hover:text-rose-600 transition flex items-center justify-center cursor-pointer"
          >
            Reset
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => handleDigitClick('0')}
            className="touch-target h-13 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 active:scale-95 border border-slate-200/80 dark:border-slate-700 text-lg font-extrabold text-slate-900 dark:text-white transition shadow-2xs flex items-center justify-center cursor-pointer"
          >
            0
          </button>

          <button
            type="button"
            disabled={isProcessing || pin.length === 0}
            onClick={handleBackspace}
            className="touch-target h-13 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 border border-slate-200/70 dark:border-slate-700 text-slate-600 dark:text-slate-300 transition flex items-center justify-center disabled:opacity-40 cursor-pointer"
            aria-label="Hapus 1 digit"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {/* Confirm / Cancel Buttons */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            className="touch-target flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={pin.length !== 6 || isProcessing}
            onClick={() => verifyPinCode(pin)}
            className="touch-target flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-40 text-white font-bold text-xs shadow-primary transition flex items-center justify-center gap-1.5"
          >
            {isProcessing ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>Konfirmasi PIN</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
