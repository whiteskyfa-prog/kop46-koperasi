import React, { useState, useEffect } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { Download, Smartphone, X, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { Kop46Monogram } from './Kop46Logo';

export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { currentUser } = useAuth();
  const { addToast } = useApp();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('kop46_pwa_banner_dismissed') === 'true';
    } catch {
      return false;
    }
  });
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [isMobileDevice, setIsMobileDevice] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    const isMobile = /mobile|android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua) || window.innerWidth < 768;
    setIsMobileDevice(isMobile);
  }, []);

  // Hide if already installed, dismissed in this session, or not mobile/installable
  if (isInstalled || dismissed) {
    return null;
  }

  // Only show if browser supports prompt or is iOS or is on a mobile device screen
  if (!isInstallable && !isIOS && !isMobileDevice) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem('kop46_pwa_banner_dismissed', 'true');
    } catch {}
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    } else {
      // Fallback instruction via Toast
      addToast({
        type: 'info',
        title: 'Pasang Aplikasi Kop46',
        message: 'Buka menu browser Anda (titik 3 di Chrome/Edge), lalu pilih "Instal Aplikasi" atau "Tambahkan ke Layar Utama".',
      });
    }
  };

  const isPembeli = currentUser?.role === 'ROLE_PEMBELI' || currentUser?.role === 'ROLE_SISWA';

  return (
    <>
      <div
        className={`fixed left-3 right-3 sm:left-auto sm:right-6 z-40 max-w-md mx-auto sm:mx-0 transition-all duration-300 animate-in slide-in-from-bottom-5 ${
          isPembeli ? 'bottom-20 md:bottom-4' : 'bottom-4'
        }`}
      >
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border border-indigo-500/40 shadow-2xl shadow-indigo-900/50 backdrop-blur-md flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shrink-0 shadow-md">
              <Smartphone className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded-full bg-cyan-400 text-slate-950">
                  Aplikasi Sekolah
                </span>
                <Sparkles className="w-3 h-3 text-amber-400" />
              </div>
              <h4 className="text-xs font-bold text-white truncate leading-tight mt-0.5">
                Pasang Kop46 di Layar Utama Ponsel
              </h4>
              <p className="text-[10px] text-slate-300 truncate">
                Akses lebih cepat langsung dari layar utama perangkat Anda.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleInstallClick}
              className="touch-target px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover active:scale-95 text-white text-xs font-black shadow-lg shadow-primary/30 transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install</span>
            </button>
            <button
              onClick={handleDismiss}
              className="touch-target p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
              aria-label="Tutup Banner PWA"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* iOS Step-by-Step Guide Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2.5">
                <Kop46Monogram className="w-10 h-10 shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Pasang Kop46 di iPhone / iPad
                  </h3>
                  <p className="text-xs text-slate-500">Panduan Safari iOS</p>
                </div>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 my-4 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/50">
                <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <p>
                  Buka website Kop46 melalui browser <strong>Safari</strong> pada perangkat iOS Anda.
                </p>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/50">
                <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <p>
                  Ketuk ikon <strong>Bagikan (Share)</strong> 📤 di bilah navigasi bawah Safari.
                </p>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/50">
                <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <p>
                  Gulir ke bawah dan ketuk opsi <strong>"Tambah ke Layar Utama" (Add to Home Screen)</strong> ➕.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs transition active:scale-95 shadow-primary"
            >
              Saya Mengerti & Siap Pasang
            </button>
          </div>
        </div>
      )}
    </>
  );
};
