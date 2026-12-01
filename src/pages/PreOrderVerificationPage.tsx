import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Order, PaymentMethod, Transaction } from '../types';
import {
  QrCode,
  ScanLine,
  CheckCircle2,
  Search,
  Package,
  Clock,
  X,
  AlertCircle,
  ShieldCheck,
  UserCheck,
  ShoppingBag,
  Ban,
  Camera,
  CameraOff,
  Keyboard,
  Lock,
  Calendar,
  Banknote,
  Printer,
  Image as ImageIcon,
  ZoomIn,
} from 'lucide-react';
import { Pagination } from '../components/common/Pagination';
import { EmptyState } from '../components/common/EmptyState';
import { DigitalReceiptModal } from '../components/common/DigitalReceiptModal';
import { triggerCelebrationConfetti } from '../utils/confettiUtils';
import {
  formatCurrency,
  preventNegativeNumberKeyDown,
  runWithCooldown,
  safeArray,
  safeNonNegativeNumber,
} from '../utils/safeDataUtils';

type QueueTabFilter = 'pending' | 'completed' | 'all';

const getPaymentMethodLabel = (method?: PaymentMethod) => {
  switch (method) {
    case 'QRIS':
      return 'QRIS';
    case 'CASH':
      return 'Tunai (Cash)';
    case 'WALLET':
      return 'E-Wallet (Lama)';
    default:
      return 'Tunai';
  }
};

const getPaymentStatusBadge = (order: Order) => {
  if (order.status === 'CANCELLED') {
    return {
      label: 'Dibatalkan',
      className:
        'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    };
  }
  if (order.status === 'PENDING_VERIFICATION') {
    return {
      label: 'QRIS • Menunggu Verifikasi',
      className:
        'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    };
  }
  if (order.status === 'PENDING_PAYMENT') {
    return {
      label: `Bayar Tunai di Loket`,
      className:
        'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    };
  }
  return {
    label: `Lunas • ${getPaymentMethodLabel(order.paymentMethod)}`,
    className:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  };
};

const getOrderProgressBadge = (order: Order) => {
  switch (order.status) {
    case 'COMPLETED':
      return {
        label: '✅ Pesanan Selesai 🎉',
        className:
          'bg-slate-800 text-white dark:bg-slate-700 dark:text-slate-100 border-slate-700 dark:border-slate-600',
      };
    case 'CANCELLED':
      return {
        label: '❌ Dibatalkan',
        className:
          'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
      };
    case 'PENDING_VERIFICATION':
      return {
        label: '⏳ Menunggu Dicek Kasir 🔍',
        className:
          'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-300 dark:border-amber-800',
      };
    case 'READY_FOR_PICKUP':
      return {
        label: 'Siap Diambil di Loket',
        className:
          'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
      };
    case 'PAID':
      return {
        label: 'Siap Diambil di Loket',
        className:
          'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/70 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
      };
    default:
      return {
        label: 'Bayar Tunai di Loket',
        className:
          'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      };
  }
};

export const PreOrderVerificationPage: React.FC = () => {
  const {
    orders,
    verifyAndDeliverPreOrder,
    approveQrisPreOrder,
    rejectQrisPreOrder,
    cashierShiftAccess,
    addToast,
  } = useApp();
  const { currentUser } = useAuth();

  const [scanInput, setScanInput] = useState('');
  const [verifiedOrder, setVerifiedOrder] = useState<Order | null>(null);
  const [verifiedTrx, setVerifiedTrx] = useState<Transaction | null>(null);
  const [receiptModalOrder, setReceiptModalOrder] = useState<Order | null>(null);
  const [receiptModalTrx, setReceiptModalTrx] = useState<Transaction | null>(null);
  const [cashSettleOrder, setCashSettleOrder] = useState<Order | null>(null);
  const [cashSettleInput, setCashSettleInput] = useState<number>(0);
  const [proofPreviewOrder, setProofPreviewOrder] = useState<Order | null>(null);
  const [verifyError, setVerifyError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Camera QR Scanner state & refs
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isCameraStarting, setIsCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scanRafRef = useRef<number | null>(null);
  const scanHandledRef = useRef<boolean>(false);

  const [queueFilter, setQueueFilter] = useState<QueueTabFilter>('pending');
  const [queueSearch, setQueueSearch] = useState('');
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  const safeOrders = safeArray<Order>(orders);

  const sortedOrders = useMemo(() => {
    return [...safeOrders].sort(
      (a, b) => new Date(b?.createdAt || 0).getTime() - new Date(a?.createdAt || 0).getTime()
    );
  }, [safeOrders]);

  const pendingOrders = useMemo(
    () =>
      sortedOrders.filter(
        (o) =>
          o?.status === 'PENDING_VERIFICATION' ||
          o?.status === 'PAID' ||
          o?.status === 'READY_FOR_PICKUP' ||
          o?.status === 'PENDING_PAYMENT'
      ),
    [sortedOrders]
  );

  const completedOrders = useMemo(
    () => sortedOrders.filter((o) => o?.status === 'COMPLETED'),
    [sortedOrders]
  );

  const totalPendingNominal = useMemo(
    () => pendingOrders.reduce((sum, o) => sum + (o?.totalAmount ?? 0), 0),
    [pendingOrders]
  );

  // Live preview match while cashier types/scans QR Pass or Booking Code
  const matchedScanOrder = useMemo(() => {
    const clean = scanInput.trim().toUpperCase();
    if (!clean) return null;
    return (
      sortedOrders.find(
        (o) =>
          o?.orderCode?.toUpperCase() === clean ||
          o?.qrPassCode?.toUpperCase() === clean
      ) || null
    );
  }, [scanInput, sortedOrders]);

  // Filtered queue list
  const filteredQueueOrders = useMemo(() => {
    const base =
      queueFilter === 'pending'
        ? pendingOrders
        : queueFilter === 'completed'
        ? completedOrders
        : sortedOrders;

    const q = queueSearch.trim().toLowerCase();
    if (!q) return base;

    return base.filter((o) => {
      const matchesCode =
        (o?.orderCode ?? '').toLowerCase().includes(q) ||
        (o?.qrPassCode ?? '').toLowerCase().includes(q);
      const matchesBuyer =
        (o?.userName ?? '').toLowerCase().includes(q) ||
        (o?.userNisn ?? '').toLowerCase().includes(q) ||
        (o?.userClass ?? '').toLowerCase().includes(q);
      const matchesItem = safeArray(o?.items).some((item) =>
        (item?.productName ?? '').toLowerCase().includes(q)
      );
      return matchesCode || matchesBuyer || matchesItem;
    });
  }, [queueFilter, queueSearch, pendingOrders, completedOrders, sortedOrders]);

  const totalPages = Math.max(1, Math.ceil(filteredQueueOrders.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedOrders = filteredQueueOrders.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const stopCamera = useCallback(() => {
    if (scanRafRef.current !== null) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
    setIsCameraStarting(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const executeVerification = useCallback(
    async (orderCodeOrPass: string, keepInputValue = false, cashReceivedAmount?: number) => {
      if (!cashierShiftAccess.canTransact) {
        setVerifyError(cashierShiftAccess.bannerMessage);
        addToast({
          type: 'warning',
          title: cashierShiftAccess.isLockedByOther ? 'Shift Kasir Terkunci' : 'Loket Belum Dibuka',
          message: cashierShiftAccess.bannerMessage,
        });
        return;
      }
      const trimmed = orderCodeOrPass.trim();
      if (!trimmed) {
        setVerifyError('Masukkan kode QR Pass atau kode booking pesanan terlebih dahulu.');
        return;
      }
      if (isProcessing) return;

      // Check if order is PENDING_PAYMENT and cashReceivedAmount not provided yet
      const cleanUpper = trimmed.toUpperCase();
      const targetOrder = sortedOrders.find(
        (o) => o?.orderCode?.toUpperCase() === cleanUpper || o?.qrPassCode?.toUpperCase() === cleanUpper
      );
      if (targetOrder && targetOrder.status === 'PENDING_PAYMENT' && cashReceivedAmount === undefined) {
        setVerifyError('');
        setCashSettleOrder(targetOrder);
        setCashSettleInput(targetOrder.totalAmount);
        return;
      }

      setVerifyError('');
      await runWithCooldown(setIsProcessing, async () => {
        const res = await verifyAndDeliverPreOrder(
          trimmed,
          currentUser?.id || 'kasir',
          currentUser?.fullName || 'Kasir Koperasi',
          cashReceivedAmount !== undefined ? { cashReceived: cashReceivedAmount } : undefined
        );
        if (res.success && res.order) {
          setCashSettleOrder(null);
          setVerifiedOrder(res.order);
          setVerifiedTrx(res.transaction || null);
          if (!keepInputValue) {
            setScanInput('');
          }
          triggerCelebrationConfetti(0.55);
        } else {
          setVerifyError(res.message);
        }
      }, 550);
    },
    [
      cashierShiftAccess.canTransact,
      cashierShiftAccess.isLockedByOther,
      cashierShiftAccess.bannerMessage,
      addToast,
      isProcessing,
      sortedOrders,
      verifyAndDeliverPreOrder,
      currentUser?.id,
      currentUser?.fullName,
    ]
  );

  const handleApproveQrisProof = useCallback(
    async (orderId: string) => {
      if (isProcessing) return;
      await runWithCooldown(setIsProcessing, async () => {
        const res = await approveQrisPreOrder(orderId);
        if (res.success) {
          setProofPreviewOrder(null);
          triggerCelebrationConfetti(0.5);
        } else {
          setVerifyError(res.message);
        }
      }, 450);
    },
    [approveQrisPreOrder, isProcessing]
  );

  const handleRejectQrisProof = useCallback(
    async (orderId: string) => {
      if (isProcessing) return;
      await runWithCooldown(setIsProcessing, async () => {
        const res = await rejectQrisPreOrder(orderId);
        if (res.success) {
          setProofPreviewOrder(null);
        } else {
          setVerifyError(res.message);
        }
      }, 450);
    },
    [rejectQrisPreOrder, isProcessing]
  );

  const extractBookingOrQrCode = (rawText: string): string => {
    const trimmed = rawText.trim();
    const passMatch = trimmed.match(/PASS-KOP46-[A-Z0-9-]+/i);
    if (passMatch) return passMatch[0].toUpperCase();
    const orderMatch = trimmed.match(/KOP-\d{4}-[A-Z0-9-]+/i);
    if (orderMatch) return orderMatch[0].toUpperCase();
    return trimmed;
  };

  useEffect(() => {
    if (!isCameraOpen) return;

    let cancelled = false;
    scanHandledRef.current = false;

    const startCameraAndScan = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Browser atau perangkat ini tidak mendukung akses kamera. Silakan gunakan kolom input manual di atas.'
        );
        setIsCameraOpen(false);
        setIsCameraStarting(false);
        return;
      }

      setIsCameraStarting(true);
      setCameraError('');

      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (primaryErr) {
        const errName = primaryErr instanceof DOMException ? primaryErr.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          if (!cancelled) {
            setCameraError(
              'Izin kamera ditolak oleh browser/perangkat. Izinkan akses kamera atau gunakan input manual kode QR/booking.'
            );
            setIsCameraOpen(false);
            setIsCameraStarting(false);
          }
          return;
        }
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } catch (fallbackErr) {
          if (!cancelled) {
            const fbName = fallbackErr instanceof DOMException ? fallbackErr.name : '';
            setCameraError(
              fbName === 'NotFoundError' || fbName === 'DevicesNotFoundError'
                ? 'Kamera tidak ditemukan pada perangkat ini. Gunakan kolom ketik manual sebagai cadangan.'
                : 'Gagal membuka kamera perangkat. Gunakan kolom ketik manual sebagai cadangan.'
            );
            setIsCameraOpen(false);
            setIsCameraStarting(false);
          }
          return;
        }
      }

      if (cancelled) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      mediaStreamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        // Auto-play handle silently if metadata resolves
      }

      if (!cancelled) {
        setIsCameraStarting(false);
      }

      const tickScan = () => {
        if (cancelled || scanHandledRef.current) return;
        const vid = videoRef.current;
        const canvas = canvasRef.current;

        if (vid && canvas && vid.readyState >= vid.HAVE_ENOUGH_DATA && vid.videoWidth > 0 && vid.videoHeight > 0) {
          canvas.width = vid.videoWidth;
          canvas.height = vid.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'attemptBoth',
            });

            if (decoded && decoded.data && decoded.data.trim()) {
              scanHandledRef.current = true;
              const extractedCode = extractBookingOrQrCode(decoded.data);
              setScanInput(extractedCode);
              stopCamera();
              void executeVerification(extractedCode, true);
              return;
            }
          }
        }

        scanRafRef.current = requestAnimationFrame(tickScan);
      };

      scanRafRef.current = requestAnimationFrame(tickScan);
    };

    void startCameraAndScan();

    return () => {
      cancelled = true;
      if (scanRafRef.current !== null) {
        cancelAnimationFrame(scanRafRef.current);
        scanRafRef.current = null;
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }
    };
  }, [isCameraOpen, stopCamera, executeVerification]);

  const handleToggleCamera = () => {
    if (isCameraOpen) {
      stopCamera();
      return;
    }
    if (!cashierShiftAccess.canTransact) {
      setVerifyError(cashierShiftAccess.bannerMessage);
      addToast({
        type: 'warning',
        title: cashierShiftAccess.isLockedByOther ? 'Shift Kasir Terkunci' : 'Loket Belum Dibuka',
        message: cashierShiftAccess.bannerMessage,
      });
      return;
    }
    setCameraError('');
    setVerifyError('');
    setIsCameraOpen(true);
  };

  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeVerification(scanInput);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/70 text-xs font-bold mb-2">
            <QrCode className="w-3.5 h-3.5" />
            <span>Loket Pengambilan Pre-Order</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Verifikasi QR &amp; Serah Terima Pre-Order
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Selamat bertugas, <strong className="text-slate-800 dark:text-slate-200">{currentUser?.fullName}</strong>! 👋 Siap melayani verifikasi dan serah terima pesanan siswa.
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
          <div className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-900/60 shadow-xs">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Antrean Aktif
            </div>
            <div className="text-lg sm:text-xl font-black text-indigo-600 dark:text-indigo-400 mt-0.5">
              {pendingOrders.length}
            </div>
          </div>
          <div className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-900/60 shadow-xs">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Sudah Diserahkan
            </div>
            <div className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
              {completedOrders.length}
            </div>
          </div>
          <div className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Nilai Antrean
            </div>
            <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-1 truncate">
              Rp {formatCurrency(totalPendingNominal)}
            </div>
          </div>
        </div>
      </div>

      {!cashierShiftAccess.canTransact && (
        <div
          className={`p-4 rounded-2xl border flex items-start gap-3 text-xs sm:text-sm ${
            cashierShiftAccess.isLockedByOther
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
          }`}
        >
          <Lock className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-extrabold">
              {cashierShiftAccess.isLockedByOther
                ? 'Akses Verifikasi QR Pre-Order Dinonaktifkan'
                : 'Loket Kasir Belum Dibuka'}
            </div>
            <div className="text-xs leading-relaxed">
              {cashierShiftAccess.bannerMessage}
            </div>
          </div>
        </div>
      )}

      {/* Top Panel: Pemindai / Input Kode QR & Kode Booking */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-900/60 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 bg-gradient-to-r from-indigo-600/10 via-cyan-500/5 to-transparent border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                <ScanLine className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  Panel Pemindai &amp; Input Kode Booking
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pilih metode verifikasi: pindai QR Pass melalui kamera perangkat atau ketik kode booking secara manual.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 shrink-0 self-start sm:self-auto">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Anti Double-Claim Aktif</span>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <form onSubmit={handleScanSubmit} className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
            {/* Opsi 1: Tombol Scan Kamera */}
            <button
              type="button"
              disabled={!isCameraOpen && !cashierShiftAccess.canTransact}
              onClick={handleToggleCamera}
              className={`px-4 py-3 rounded-2xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 shrink-0 cursor-pointer border active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed ${
                isCameraOpen
                  ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-600 shadow-xs'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600 shadow-md'
              }`}
            >
              {isCameraOpen ? (
                <>
                  <CameraOff className="w-4 h-4" />
                  <span>Tutup Kamera</span>
                </>
              ) : (
                <>
                  <Camera className="w-4 h-4" />
                  <span>Buka Kamera Scan QR</span>
                </>
              )}
            </button>

            {/* Opsi 2: Kolom Input Khusus Ketik Manual */}
            <div className="relative flex-1">
              <Keyboard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-indigo-500" />
              <input
                type="text"
                value={scanInput}
                onChange={(e) => {
                  setScanInput(e.target.value);
                  if (verifyError) setVerifyError('');
                }}
                placeholder="Ketik Kode Booking manual (contoh: KOP-2026-...)"
                className="w-full pl-11 pr-10 py-3 text-sm rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono uppercase placeholder:normal-case placeholder:font-sans placeholder:text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
              {scanInput && (
                <button
                  type="button"
                  onClick={() => {
                    setScanInput('');
                    setVerifyError('');
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  title="Bersihkan input"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isProcessing || !scanInput.trim() || !cashierShiftAccess.canTransact}
              className="px-5 py-3 rounded-2xl bg-primary hover:bg-primary-hover text-white font-bold text-xs sm:text-sm shadow-primary transition flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-98"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isProcessing ? 'Memverifikasi...' : 'Verifikasi & Serahkan Barang'}</span>
            </button>
          </form>

          {/* Camera Error / Fallback Notice */}
          {cameraError && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/70 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2.5">
              <CameraOff className="w-4 h-4 shrink-0" />
              <span className="font-medium">{cameraError}</span>
            </div>
          )}

          {/* Live QR Camera Scanner Viewfinder */}
          {isCameraOpen && (
            <div className="p-4 rounded-2xl bg-slate-950 border border-indigo-500/40 shadow-lg space-y-3 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                  <span>
                    {isCameraStarting
                      ? 'Mengaktifkan kamera perangkat...'
                      : 'Kamera Aktif • Arahkan QR Code (PASS-KOP46 / KOP-2026) ke dalam kotak bidik'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition cursor-pointer self-end sm:self-auto"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Tutup Kamera</span>
                </button>
              </div>

              <div className="relative w-full max-w-lg mx-auto aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-slate-800">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-full object-cover scale-x-100"
                />
                <canvas ref={canvasRef} className="hidden scale-x-100" />

                {/* Targeting Box Reticle Overlay */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center bg-black/25">
                  <div className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-2xl border border-white/25 shadow-[0_0_0_9999px_rgba(2,6,23,0.35)]">
                    {/* 4 Corner Reticle Brackets */}
                    <span className="absolute -top-0.5 -left-0.5 w-7 h-7 border-t-4 border-l-4 border-cyan-400 rounded-tl-xl" />
                    <span className="absolute -top-0.5 -right-0.5 w-7 h-7 border-t-4 border-r-4 border-cyan-400 rounded-tr-xl" />
                    <span className="absolute -bottom-0.5 -left-0.5 w-7 h-7 border-b-4 border-l-4 border-cyan-400 rounded-bl-xl" />
                    <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 border-b-4 border-r-4 border-cyan-400 rounded-br-xl" />

                    {/* Scan Beam */}
                    <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-pulse" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Error Feedback */}
          {verifyError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{verifyError}</span>
            </div>
          )}

          {/* Live Preview of Typed / Scanned Order Before Handover */}
          {matchedScanOrder && verifiedOrder?.id !== matchedScanOrder.id && (
            <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/70 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold font-mono text-indigo-700 dark:text-indigo-300">
                    #{matchedScanOrder.orderCode}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    ({matchedScanOrder.qrPassCode})
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      getPaymentStatusBadge(matchedScanOrder).className
                    }`}
                  >
                    {getPaymentStatusBadge(matchedScanOrder).label}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      getOrderProgressBadge(matchedScanOrder).className
                    }`}
                  >
                    {getOrderProgressBadge(matchedScanOrder).label}
                  </span>
                </div>
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  Total: Rp {formatCurrency(matchedScanOrder.totalAmount)}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-indigo-200/70 dark:border-indigo-800/50 text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                    <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{matchedScanOrder.userName}</span>
                    {matchedScanOrder.userClass && (
                      <span className="text-slate-500 font-normal">({matchedScanOrder.userClass})</span>
                    )}
                    {matchedScanOrder.userNisn && (
                      <span className="text-slate-400 font-mono text-[11px]">
                        • NISN {matchedScanOrder.userNisn}
                      </span>
                    )}
                  </div>
                  {matchedScanOrder.pickupDayLabel && (
                    <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Jadwal Pengambilan: {matchedScanOrder.pickupDayLabel}</span>
                    </div>
                  )}
                  <div className="text-slate-600 dark:text-slate-300">
                    Barang:{' '}
                    {safeArray(matchedScanOrder.items)
                      .map((it) => `${it.productName} (x${it.quantity})`)
                      .join(', ')}
                  </div>
                  {matchedScanOrder.status === 'PENDING_VERIFICATION' && matchedScanOrder.paymentProofUrl && (
                    <div className="pt-2 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setProofPreviewOrder(matchedScanOrder)}
                        className="group relative w-16 h-16 rounded-xl overflow-hidden border border-sky-300 dark:border-sky-700 bg-white shrink-0 cursor-pointer"
                        title="Klik untuk memperbesar foto bukti bayar"
                      >
                        <img
                          src={matchedScanOrder.paymentProofUrl}
                          alt={`Bukti QRIS ${matchedScanOrder.orderCode}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                          <ZoomIn className="w-4 h-4" />
                        </span>
                      </button>
                      <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                        Bukti bayar QRIS diunggah pembeli. Cek mutasi masuk lalu pilih Terima atau Tolak.
                      </span>
                    </div>
                  )}
                </div>

                {matchedScanOrder.status === 'PENDING_VERIFICATION' ? (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isProcessing || !cashierShiftAccess.canTransact}
                      onClick={() => handleApproveQrisProof(matchedScanOrder.id)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                    >
                      ✅ Terima (Dana Masuk)
                    </button>
                    <button
                      type="button"
                      disabled={isProcessing || !cashierShiftAccess.canTransact}
                      onClick={() => handleRejectQrisProof(matchedScanOrder.id)}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                    >
                      ❌ Tolak (Bukti Tidak Valid)
                    </button>
                  </div>
                ) : (
                  matchedScanOrder.status !== 'COMPLETED' &&
                  matchedScanOrder.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      disabled={isProcessing || !cashierShiftAccess.canTransact}
                      onClick={() => executeVerification(matchedScanOrder.orderCode)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {matchedScanOrder.status === 'PENDING_PAYMENT'
                          ? 'Bayar Tunai & Serahkan Barang'
                          : 'Verifikasi & Serahkan Barang'}
                      </span>
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* Last Handover Confirmation Banner */}
          {verifiedOrder && (
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 space-y-3 animate-in fade-in duration-200">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                        Serah Terima Pre-Order Berhasil! 🎉
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-800 text-white">
                        PESANAN SELESAI
                      </span>
                    </div>
                    <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5">
                      Pesanan <strong className="font-mono">#{verifiedOrder.orderCode}</strong> atas nama{' '}
                      <strong>{verifiedOrder.userName}</strong>{' '}
                      {verifiedOrder.userClass ? `(${verifiedOrder.userClass})` : ''} telah diserahkan &amp; dicatat ke log transaksi.
                    </p>
                    {verifiedOrder.pickupTime && (
                      <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 mt-1">
                        ✓ {verifiedOrder.pickupTime}
                      </p>
                    )}
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setReceiptModalOrder(verifiedOrder);
                          setReceiptModalTrx(verifiedTrx);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-primary text-white text-xs font-bold hover:opacity-90 transition cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak Struk Serah Terima</span>
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setVerifiedOrder(null)}
                  className="p-1 rounded-lg text-emerald-600 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                  title="Tutup notifikasi"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-2 border-t border-emerald-200/70 dark:border-emerald-800/50">
                {safeArray(verifiedOrder.items).map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-emerald-200/60 dark:border-emerald-800/50 text-xs"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate mr-2">
                      {item.productName}
                    </span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                      x{item.quantity}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Queue List: Daftar Antrean Pesanan Pre-Order */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-indigo-600" />
              <span>Daftar Antrean Pesanan Pre-Order</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Daftar pesanan masuk dari akun Pembeli (Siswa/Guru) yang siap diverifikasi dan diserahkan di loket.
            </p>
          </div>

          {/* Search Queue */}
          <div className="relative w-full lg:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={queueSearch}
              onChange={(e) => {
                setQueueSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama pembeli, NISN, kode booking, barang..."
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 w-fit">
          <button
            type="button"
            onClick={() => {
              setQueueFilter('pending');
              setCurrentPage(1);
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              queueFilter === 'pending'
                ? 'bg-white dark:bg-slate-900 text-primary shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Antrean Siap Ambil</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                queueFilter === 'pending'
                  ? 'bg-primary-light text-primary'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {pendingOrders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setQueueFilter('completed');
              setCurrentPage(1);
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              queueFilter === 'completed'
                ? 'bg-white dark:bg-slate-900 text-primary shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Selesai Diserahkan</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                queueFilter === 'completed'
                  ? 'bg-primary-light text-primary'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {completedOrders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setQueueFilter('all');
              setCurrentPage(1);
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              queueFilter === 'all'
                ? 'bg-white dark:bg-slate-900 text-primary shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Semua Pesanan</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                queueFilter === 'all'
                  ? 'bg-primary-light text-primary'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {sortedOrders.length}
            </span>
          </button>
        </div>

        {/* Queue Content */}
        {paginatedOrders.length === 0 ? (
          <EmptyState
            emoji={queueFilter === 'pending' ? '📦' : '🧾'}
            title={
              queueFilter === 'pending'
                ? 'Antrean Pre-Order Kosong'
                : 'Belum Ada Data Pesanan Pre-Order'
            }
            description={
              queueSearch
                ? 'Coba ubah kata kunci pencarian kode booking atau nama pembeli.'
                : 'Pesanan Pre-Order dari siswa atau guru akan muncul otomatis di daftar ini.'
            }
          />
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-4">Kode Booking &amp; QR</th>
                    <th className="py-3.5 px-4">Nama Pembeli</th>
                    <th className="py-3.5 px-4">Daftar Barang</th>
                    <th className="py-3.5 px-4 text-right">Total Nominal</th>
                    <th className="py-3.5 px-4">Status Pembayaran</th>
                    <th className="py-3.5 px-4 text-right">Aksi Serah Terima</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {paginatedOrders.map((ord) => {
                    const payBadge = getPaymentStatusBadge(ord);
                    const statusBadge = getOrderProgressBadge(ord);
                    const canDeliver =
                      ord.status !== 'COMPLETED' && ord.status !== 'CANCELLED';

                    return (
                      <tr
                        key={ord.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-mono font-extrabold text-indigo-600 dark:text-indigo-400">
                            {ord.orderCode}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate max-w-[170px]" title={ord.qrPassCode}>
                            {ord.qrPassCode}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1">
                            {new Date(ord.createdAt).toLocaleString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {ord.userName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {ord.userClass || 'Siswa / Guru'}
                            {ord.userNisn ? ` • NISN: ${ord.userNisn}` : ''}
                          </div>
                          {ord.pickupDayLabel && (
                            <div className="text-[10px] font-bold text-amber-700 dark:text-amber-300 mt-1 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>Ambil: {ord.pickupDayLabel}</span>
                            </div>
                          )}
                          {ord.notes && (
                            <div className="text-[11px] text-slate-400 italic mt-1 max-w-[200px]">
                              Catatan: {ord.notes}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <ul className="space-y-1 max-w-xs">
                            {safeArray(ord.items).map((item, idx) => (
                              <li
                                key={idx}
                                className="flex items-center justify-between gap-2 text-[11px] text-slate-700 dark:text-slate-300"
                              >
                                <span className="truncate">
                                  • {item.productName}{' '}
                                  <strong className="text-indigo-600 dark:text-indigo-400">
                                    x{item.quantity}
                                  </strong>
                                </span>
                                <span className="font-mono text-slate-400 shrink-0">
                                  Rp {formatCurrency(item.subtotal)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </td>

                        <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                          <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                            Rp {formatCurrency(ord.totalAmount)}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="flex flex-col gap-1.5 items-start">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${payBadge.className}`}
                            >
                              {payBadge.label}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge.className}`}
                            >
                              {statusBadge.label}
                            </span>
                            {ord.paymentProofUrl && (
                              <button
                                type="button"
                                onClick={() => setProofPreviewOrder(ord)}
                                className="mt-1 group inline-flex items-center gap-2 p-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 hover:border-sky-500 transition cursor-pointer"
                                title="Klik untuk melihat foto bukti bayar QRIS"
                              >
                                <img
                                  src={ord.paymentProofUrl}
                                  alt={`Bukti QRIS ${ord.orderCode}`}
                                  className="w-10 h-10 rounded-lg object-cover border border-white dark:border-slate-700"
                                />
                                <span className="text-[10px] font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1 pr-1">
                                  <ZoomIn className="w-3 h-3" />
                                  Lihat Bukti
                                </span>
                              </button>
                            )}
                            {ord.status === 'COMPLETED' && ord.pickupTime && (
                              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium max-w-[180px]">
                                {ord.pickupTime}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top text-right">
                          {ord.status === 'PENDING_VERIFICATION' ? (
                            <div className="flex flex-col items-end gap-1.5">
                              <button
                                type="button"
                                disabled={isProcessing || !cashierShiftAccess.canTransact}
                                onClick={() => handleApproveQrisProof(ord.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] shadow-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                              >
                                <span>✅ Terima (Dana Masuk)</span>
                              </button>
                              <button
                                type="button"
                                disabled={isProcessing || !cashierShiftAccess.canTransact}
                                onClick={() => handleRejectQrisProof(ord.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] shadow-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                              >
                                <span>❌ Tolak (Bukti Tidak Valid)</span>
                              </button>
                            </div>
                          ) : canDeliver ? (
                            <button
                              type="button"
                              disabled={isProcessing || !cashierShiftAccess.canTransact}
                              onClick={() => executeVerification(ord.orderCode)}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 whitespace-nowrap ${
                                ord.status === 'PENDING_PAYMENT'
                                  ? 'bg-amber-600 hover:bg-amber-500'
                                  : 'bg-emerald-600 hover:bg-emerald-500'
                              }`}
                            >
                              {ord.status === 'PENDING_PAYMENT' ? (
                                <>
                                  <Banknote className="w-3.5 h-3.5" />
                                  <span>Bayar &amp; Serahkan</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Verifikasi &amp; Serahkan Barang</span>
                                </>
                              )}
                            </button>
                          ) : ord.status === 'COMPLETED' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setReceiptModalOrder(ord);
                                  setReceiptModalTrx(null);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] transition cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Struk</span>
                              </button>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-[11px]">
                              <Ban className="w-3.5 h-3.5" />
                              <span>Dibatalkan</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Card View */}
            <div className="lg:hidden space-y-3">
              {paginatedOrders.map((ord) => {
                const payBadge = getPaymentStatusBadge(ord);
                const statusBadge = getOrderProgressBadge(ord);
                const canDeliver =
                  ord.status !== 'COMPLETED' && ord.status !== 'CANCELLED';

                return (
                  <div
                    key={ord.id}
                    className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono font-extrabold text-sm text-indigo-600 dark:text-indigo-400">
                          {ord.orderCode}
                        </div>
                        <div className="text-[11px] font-bold text-slate-900 dark:text-white mt-0.5">
                          {ord.userName}{' '}
                          {ord.userClass ? (
                            <span className="font-normal text-slate-500">({ord.userClass})</span>
                          ) : null}
                        </div>
                        {ord.userNisn && (
                          <div className="text-[10px] font-mono text-slate-400">
                            NISN: {ord.userNisn}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                          Rp {formatCurrency(ord.totalAmount)}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {new Date(ord.createdAt).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${payBadge.className}`}
                      >
                        {payBadge.label}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge.className}`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/60 space-y-1">
                      {safeArray(ord.items).map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300"
                        >
                          <span className="truncate mr-2">
                            {item.productName} <strong>x{item.quantity}</strong>
                          </span>
                          <span className="font-mono text-slate-500 shrink-0">
                            Rp {formatCurrency(item.subtotal)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {ord.pickupDayLabel && (
                      <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Jadwal Ambil: {ord.pickupDayLabel}</span>
                      </div>
                    )}

                    {ord.paymentProofUrl && (
                      <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={ord.paymentProofUrl}
                            alt={`Bukti QRIS ${ord.orderCode}`}
                            className="w-12 h-12 rounded-lg object-cover border border-white dark:border-slate-700 shrink-0"
                          />
                          <div className="text-[11px] text-sky-900 dark:text-sky-200 min-w-0">
                            <span className="font-bold block">📸 Bukti Bayar QRIS</span>
                            <span className="text-[10px] text-sky-700 dark:text-sky-300">
                              Tap Lihat untuk perbesar foto
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setProofPreviewOrder(ord)}
                          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300 font-bold text-[11px] shrink-0 cursor-pointer"
                        >
                          Lihat
                        </button>
                      </div>
                    )}

                    {ord.status === 'COMPLETED' && ord.pickupTime && (
                      <p className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                        ✓ {ord.pickupTime}
                      </p>
                    )}

                    {ord.status === 'PENDING_VERIFICATION' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={isProcessing || !cashierShiftAccess.canTransact}
                          onClick={() => handleApproveQrisProof(ord.id)}
                          className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                        >
                          ✅ Terima (Dana Masuk)
                        </button>
                        <button
                          type="button"
                          disabled={isProcessing || !cashierShiftAccess.canTransact}
                          onClick={() => handleRejectQrisProof(ord.id)}
                          className="w-full py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                        >
                          ❌ Tolak (Bukti Tidak Valid)
                        </button>
                      </div>
                    ) : canDeliver ? (
                      <button
                        type="button"
                        disabled={isProcessing || !cashierShiftAccess.canTransact}
                        onClick={() => executeVerification(ord.orderCode)}
                        className={`w-full py-2.5 px-4 rounded-xl text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          ord.status === 'PENDING_PAYMENT'
                            ? 'bg-amber-600 hover:bg-amber-500'
                            : 'bg-emerald-600 hover:bg-emerald-500'
                        }`}
                      >
                        {ord.status === 'PENDING_PAYMENT' ? (
                          <>
                            <Banknote className="w-4 h-4" />
                            <span>Bayar Tunai &amp; Serahkan Barang</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Verifikasi &amp; Serahkan Barang</span>
                          </>
                        )}
                      </button>
                    ) : ord.status === 'COMPLETED' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setReceiptModalOrder(ord);
                          setReceiptModalTrx(null);
                        }}
                        className="w-full py-2 px-4 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak Struk</span>
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              <Pagination
                currentPage={safePage}
                totalItems={filteredQueueOrders.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
                itemLabel="pesanan"
              />
            </div>
          </>
        )}
      </div>

      {/* MODAL: Pelunasan Tunai di Loket untuk Pre-Order PENDING_PAYMENT */}
      {cashSettleOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Pelunasan Tunai di Loket
                  </h3>
                  <p className="text-[11px] font-mono text-slate-500">
                    #{cashSettleOrder.orderCode} • {cashSettleOrder.userName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCashSettleOrder(null)}
                disabled={isProcessing}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-amber-900 dark:text-amber-200">Total Tagihan Pesanan:</span>
                <span className="font-black text-base text-amber-800 dark:text-amber-300 font-mono">
                  Rp {formatCurrency(cashSettleOrder.totalAmount)}
                </span>
              </div>
              {cashSettleOrder.pickupDayLabel && (
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  Jadwal Pengambilan: <strong>{cashSettleOrder.pickupDayLabel}</strong>
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Uang Tunai Diterima dari Pembeli (Rp):
              </label>
              <input
                type="number"
                min={0}
                onKeyDown={preventNegativeNumberKeyDown}
                value={cashSettleInput || ''}
                onChange={(e) => setCashSettleInput(safeNonNegativeNumber(e.target.value, 0))}
                placeholder="Contoh: 50000"
                className="w-full px-3.5 py-2.5 text-right font-black text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              />

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setCashSettleInput(cashSettleOrder.totalAmount)}
                  className={`py-2 px-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                    cashSettleInput === cashSettleOrder.totalAmount
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  ⚡ Uang Pas
                </button>
                {[10000, 20000, 50000, 100000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCashSettleInput(amt)}
                    className={`py-2 px-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      cashSettleInput === amt
                        ? 'bg-primary text-white border-primary'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    Rp {formatCurrency(amt)}
                  </button>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">Kembalian:</span>
                  <span className="font-black text-sm font-mono text-emerald-600 dark:text-emerald-400">
                    Rp {formatCurrency(Math.max(0, cashSettleInput - cashSettleOrder.totalAmount))}
                  </span>
                </div>
                {cashSettleInput < cashSettleOrder.totalAmount && (
                  <div className="flex items-center justify-between text-[11px] font-bold text-rose-600 dark:text-rose-400 pt-1 border-t border-slate-200 dark:border-slate-700">
                    <span>Uang Tunai Kurang:</span>
                    <span className="font-mono">
                      Rp {formatCurrency(cashSettleOrder.totalAmount - cashSettleInput)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setCashSettleOrder(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isProcessing || cashSettleInput < cashSettleOrder.totalAmount}
                onClick={() => executeVerification(cashSettleOrder.orderCode, false, cashSettleInput)}
                className="flex-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-xs disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isProcessing ? 'Memproses...' : 'Konfirmasi Barang Diserahkan'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Preview Foto Bukti Bayar QRIS Pembeli */}
      {proofPreviewOrder && proofPreviewOrder.paymentProofUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Foto Bukti Pembayaran QRIS
                  </h3>
                  <p className="text-[11px] font-mono text-slate-500">
                    #{proofPreviewOrder.orderCode} • {proofPreviewOrder.userName} • Rp{' '}
                    {formatCurrency(proofPreviewOrder.totalAmount)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProofPreviewOrder(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2 flex items-center justify-center">
              <img
                src={proofPreviewOrder.paymentProofUrl}
                alt={`Bukti Bayar ${proofPreviewOrder.orderCode}`}
                className="max-h-[55vh] w-auto object-contain rounded-xl"
              />
            </div>

            {proofPreviewOrder.status === 'PENDING_VERIFICATION' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isProcessing || !cashierShiftAccess.canTransact}
                  onClick={() => handleRejectQrisProof(proofPreviewOrder.id)}
                  className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  ❌ Tolak (Bukti Tidak Valid)
                </button>
                <button
                  type="button"
                  disabled={isProcessing || !cashierShiftAccess.canTransact}
                  onClick={() => handleApproveQrisProof(proofPreviewOrder.id)}
                  className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  ✅ Terima (Dana Masuk)
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setProofPreviewOrder(null)}
                className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold"
              >
                Tutup
              </button>
            )}
          </div>
        </div>
      )}

      {/* MODAL: Cetak Struk Kasir */}
      {receiptModalOrder && (
        <DigitalReceiptModal
          order={receiptModalOrder}
          transaction={receiptModalTrx}
          showPrintButton={true}
          onClose={() => {
            setReceiptModalOrder(null);
            setReceiptModalTrx(null);
          }}
        />
      )}
    </div>
  );
};
