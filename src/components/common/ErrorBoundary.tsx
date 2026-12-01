import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react';
import { ensureSafeData } from '../../utils/safeDataUtils';

interface Props {
  children: ReactNode;
  onRecover?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Kop46 ErrorBoundary caught an unhandled error:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  private handleRecoverView = () => {
    try {
      ensureSafeData();
    } catch (e) {
      console.warn('Self-healing check during view recovery:', e);
    }
    this.setState({ hasError: false, error: null, errorInfo: null });
    this.props.onRecover?.();
  };

  private handleReload = () => {
    try {
      ensureSafeData();
    } catch (e) {
      console.warn('Self-healing check before reload:', e);
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 sm:p-6 font-['Plus_Jakarta_Sans',sans-serif]">
          <div className="w-full max-w-lg min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-8 shadow-2xl space-y-5 text-center animate-in fade-in duration-300 max-h-[calc(100dvh-2rem)] overflow-y-auto">
            {/* Kop46 Brand Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-primary text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Sistem Perlindungan Tampilan Kop46</span>
            </div>

            {/* Warning Icon */}
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-3xl bg-amber-100 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400 mx-auto shadow-inner">
              <AlertTriangle className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>

            <div className="space-y-2">
              <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight break-words">
                Tampilan Terlindungi dari Gangguan
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Terjadi kendala rendering sementara. Seluruh data transaksi, saldo siswa, dan riwayat mutasi Anda tetap aman tersimpan di perangkat.
              </p>
            </div>

            {/* Error Message Snippet */}
            {this.state.error && (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-left space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Catatan Teknis:
                </span>
                <p className="text-xs font-mono text-rose-600 dark:text-rose-400 break-words line-clamp-3">
                  {this.state.error.message || 'Unknown render exception'}
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
              <button
                type="button"
                onClick={this.handleRecoverView}
                className="w-full sm:flex-1 min-h-[44px] py-3 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-primary flex items-center justify-center gap-2 transition active:scale-95"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Pulihkan Tampilan</span>
              </button>

              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:flex-1 min-h-[44px] py-3 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center justify-center gap-2 transition active:scale-95"
              >
                <RefreshCw className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Muat Ulang Halaman</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400">
              Sistem Informasi Koperasi • SMKN 46 Jakarta
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
