import React, { useState, useRef } from 'react';
import {
  Database,
  Download,
  FileDown,
  Upload,
  FileJson,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  RefreshCw,
  Check,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { isPlainObject, runWithCooldown, safeArray, safeJsonParse } from '../../utils/safeDataUtils';

interface DisasterRecoveryPanelProps {
  allowDownloadBackup?: boolean;
}

export const DisasterRecoveryPanel: React.FC<DisasterRecoveryPanelProps> = ({
  allowDownloadBackup = false,
}) => {
  const {
    products,
    categories,
    wallets,
    balanceLogs,
    orders,
    transactions,
    auditLogs,
    headerConfig,
    restoreBackupData,
    addToast,
  } = useApp();
  const { currentUser, allUsers, restoreUsers } = useAuth();

  const [isExporting, setIsExporting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedBackup, setParsedBackup] = useState<any | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [confirmAgreement, setConfirmAgreement] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadBackup = async () => {
    if (isExporting) return;
    try {
      setIsExporting(true);

      const todayStr = new Date().toISOString().split('T')[0];
      const filename = `backup-kop46-${todayStr}.json`;

      const backupData = {
        system: 'KOPERASI KONSUMEN SMKN 46 JAKARTA (KOP46)',
        version: '2.6.0',
        backupDate: new Date().toISOString(),
        backupDateFormatted: new Date().toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        exportedBy: {
          id: currentUser?.id,
          username: currentUser?.username,
          fullName: currentUser?.fullName,
          role: currentUser?.role,
        },
        stats: {
          totalUsers: safeArray(allUsers).length,
          totalProducts: safeArray(products).length,
          totalCategories: safeArray(categories).length,
          totalWallets: Object.keys(wallets ?? {}).length,
          totalBalanceLogs: safeArray(balanceLogs).length,
          totalOrders: safeArray(orders).length,
          totalTransactions: safeArray(transactions).length,
          totalAuditLogs: safeArray(auditLogs).length,
        },
        data: {
          users: safeArray(allUsers),
          products: safeArray(products),
          categories: safeArray(categories),
          wallets: wallets ?? {},
          balanceLogs: safeArray(balanceLogs),
          orders: safeArray(orders),
          transactions: safeArray(transactions),
          auditLogs: safeArray(auditLogs),
          headerConfig,
        },
      };

      const jsonStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      addToast({
        type: 'success',
        title: 'Backup Penuh Berhasil Diunduh!',
        message: `File cadangan "${filename}" berisi seluruh data Kop46 berhasil disimpan.`,
      });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Terjadi kesalahan saat membuat file cadangan.';
      addToast({
        type: 'error',
        title: 'Gagal Mengunduh Backup',
        message: errorMsg,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const processBackupFile = (file: File) => {
    setParseError(null);
    setParsedBackup(null);
    setSelectedFile(file);

    if (!file.name.endsWith('.json') && file.type !== 'application/json') {
      setParseError('Format file tidak valid. Harap unggah file cadangan berekstensi .json');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = (event.target?.result as string) || '';
        const parsed = safeJsonParse<any>(content, null);
        if (!isPlainObject(parsed)) {
          throw new Error('Isi JSON tidak valid atau file backup rusak.');
        }
        const dataPayload = isPlainObject(parsed.data) ? parsed.data : parsed;

        const hasProducts = Array.isArray(dataPayload.products);
        const hasWallets = isPlainObject(dataPayload.wallets);
        const hasUsers = Array.isArray(dataPayload.users);
        const hasTransactions = Array.isArray(dataPayload.transactions);

        if (!hasProducts && !hasWallets && !hasUsers && !hasTransactions) {
          throw new Error('Struktur file tidak dikenali sebagai format cadangan sistem Kop46.');
        }

        const safeUsers = Array.isArray(dataPayload.users) ? dataPayload.users : [];
        const safeProductsList = Array.isArray(dataPayload.products) ? dataPayload.products : [];
        const safeCats = Array.isArray(dataPayload.categories) ? dataPayload.categories : undefined;
        const safeWalletsObj = isPlainObject(dataPayload.wallets) ? dataPayload.wallets : {};
        const safeBalLogs = Array.isArray(dataPayload.balanceLogs) ? dataPayload.balanceLogs : undefined;
        const safeOrdersList = Array.isArray(dataPayload.orders) ? dataPayload.orders : [];
        const safeTrxList = Array.isArray(dataPayload.transactions) ? dataPayload.transactions : [];
        const safeAuditList = Array.isArray(dataPayload.auditLogs) ? dataPayload.auditLogs : [];

        setParsedBackup({
          system: parsed.system || 'Koperasi SMKN 46 Jakarta',
          backupDate: parsed.backupDateFormatted || parsed.backupDate || 'Tidak tercatat',
          exportedBy: (parsed.exportedBy as any)?.fullName || (parsed.exportedBy as any)?.name || 'Admin / Kepsek',
          data: {
            users: safeUsers,
            products: safeProductsList,
            categories: safeCats,
            wallets: safeWalletsObj,
            balanceLogs: safeBalLogs,
            orders: safeOrdersList,
            transactions: safeTrxList,
            auditLogs: safeAuditList,
            headerConfig: isPlainObject(dataPayload.headerConfig) ? dataPayload.headerConfig : undefined,
          },
          counts: {
            users: safeUsers.length,
            products: safeProductsList.length,
            categories: (safeCats ?? []).length,
            wallets: Object.keys(safeWalletsObj).length,
            balanceLogs: (safeBalLogs ?? []).length,
            orders: safeOrdersList.length,
            transactions: safeTrxList.length,
            auditLogs: safeAuditList.length,
          },
        });
      } catch (err: any) {
        setParseError(`Gagal membaca file JSON: ${err?.message || 'File rusak atau format tidak sesuai.'}`);
      }
    };
    reader.onerror = () => {
      setParseError('Terjadi kesalahan saat membaca file dari perangkat.');
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processBackupFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    processBackupFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleConfirmRestore = async () => {
    if (!parsedBackup || !confirmAgreement || isRestoring) return;
    await runWithCooldown(setIsRestoring, () => {
      try {
        if (Array.isArray(parsedBackup.data?.users) && parsedBackup.data.users.length > 0) {
          restoreUsers(parsedBackup.data.users);
        }
        restoreBackupData(parsedBackup.data);

        setShowRestoreModal(false);
        setSelectedFile(null);
        setParsedBackup(null);
        setConfirmAgreement(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } catch (err: any) {
        addToast({
          type: 'error',
          title: 'Pemulihan Gagal',
          message: err?.message || 'Gagal menerapkan pemulihan database.',
        });
      }
    }, 550);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150 w-full min-w-0">
      {/* Header Card */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 text-white shadow-xl relative overflow-hidden border border-indigo-800/40">
        <div className="absolute top-0 right-0 w-72 h-72 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-cyan-300 text-xs font-semibold backdrop-blur-xs">
              <Database className="w-3.5 h-3.5" />
              <span>Disaster Recovery & Pemulihan Database</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black tracking-tight">
              Pemulihan Data Sistem (Disaster Recovery)
            </h2>
            <p className="text-xs sm:text-sm text-indigo-200 max-w-2xl leading-relaxed">
              Pulihkan seluruh data <code className="font-mono text-cyan-300">localStorage</code> koperasi (Akun, Produk, Saldo E-Wallet, Mutasi, Pesanan, Audit Log & Pengaturan Sistem) dari file arsip <strong className="text-white">.json</strong> seketika.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="p-2.5 sm:p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-center">
              <span className="text-[10px] text-indigo-200 uppercase font-bold block">Akun</span>
              <span className="text-base sm:text-lg font-black text-white">{allUsers.length}</span>
            </div>
            <div className="p-2.5 sm:p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-center">
              <span className="text-[10px] text-indigo-200 uppercase font-bold block">Produk</span>
              <span className="text-base sm:text-lg font-black text-white">{products.length}</span>
            </div>
            <div className="p-2.5 sm:p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-center">
              <span className="text-[10px] text-indigo-200 uppercase font-bold block">Mutasi/Trx</span>
              <span className="text-base sm:text-lg font-black text-white">{transactions.length + balanceLogs.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Side-by-Side Backup & Restore Panels (or Restore-only when allowDownloadBackup is false) */}
      <div className={`grid grid-cols-1 ${allowDownloadBackup ? 'lg:grid-cols-2' : ''} gap-6 items-stretch`}>
        {/* Kartu Kiri — Cadangkan Database (Backup .json) */}
        {allowDownloadBackup && (
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <FileDown className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Cadangkan Database (Backup .json)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Simpan arsip cadangan lengkap sistem ke perangkat Anda
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/60 space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  Seluruh data <code className="font-mono text-rose-600 dark:text-rose-400 font-semibold">localStorage</code> koperasi (<strong>Akun</strong>, <strong>Produk</strong>, <strong>Saldo E-Wallet</strong>, <strong>Mutasi</strong>, <strong>Pesanan</strong>, dan <strong>Audit Log</strong>) akan diunduh ke dalam 1 file arsip cadangan.
                </p>
                <ul className="space-y-1 text-[11px] list-disc list-inside text-slate-500 dark:text-slate-400">
                  <li>Data Akun Pengguna & Keamanan ({allUsers.length} akun)</li>
                  <li>Master Produk ({products.length} item) & Kategori ({categories.length} kategori)</li>
                  <li>Saldo E-Wallet ({Object.keys(wallets).length} akun) & Mutasi Saldo ({balanceLogs.length} log)</li>
                  <li>Pesanan & Transaksi Kasir ({orders.length + transactions.length} entri)</li>
                  <li>Jejak Audit Trail ({auditLogs.length} log)</li>
                </ul>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="text-[11px]">
                  Format file arsip: <strong className="font-mono">backup-kop46-[tanggal].json</strong>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadBackup}
              disabled={isExporting}
              className="touch-target w-full py-3 px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-bold text-xs sm:text-sm shadow-md shadow-rose-600/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Mempersiapkan Backup...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download Full Backup (.json)</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Kartu Kanan — Pulihkan Database (Restore .json) */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Pulihkan Database (Restore .json)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Unggah file arsip cadangan .json untuk mengembalikan seluruh data seketika
                </p>
              </div>
            </div>

            {/* Drag & Drop Zone */}
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => fileInputRef.current?.click()}
              className="p-6 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-primary dark:hover:border-primary bg-slate-50/60 dark:bg-slate-800/40 text-center cursor-pointer transition space-y-2.5 group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 group-hover:text-primary flex items-center justify-center mx-auto shadow-xs transition">
                <FileJson className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  Klik atau Tarik File Cadangan (.json) ke Sini
                </span>
                <p className="text-[11px] text-slate-400">
                  Mendukung file <code className="font-mono">backup-kop46-*.json</code>
                </p>
              </div>
            </div>

            {parseError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{parseError}</span>
              </div>
            )}

            {parsedBackup && !parseError && (
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200 truncate">
                      {selectedFile?.name}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold shrink-0">
                    {(Number(selectedFile?.size) / 1024).toFixed(1)} KB
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-600 dark:text-slate-300">
                  <div className="p-1.5 rounded-lg bg-white/70 dark:bg-slate-900/60 text-center">
                    <span className="block text-slate-400">Pengguna</span>
                    <strong className="text-xs text-slate-900 dark:text-white">{parsedBackup.counts.users}</strong>
                  </div>
                  <div className="p-1.5 rounded-lg bg-white/70 dark:bg-slate-900/60 text-center">
                    <span className="block text-slate-400">Produk</span>
                    <strong className="text-xs text-slate-900 dark:text-white">{parsedBackup.counts.products}</strong>
                  </div>
                  <div className="p-1.5 rounded-lg bg-white/70 dark:bg-slate-900/60 text-center">
                    <span className="block text-slate-400">Transaksi</span>
                    <strong className="text-xs text-slate-900 dark:text-white">{parsedBackup.counts.transactions}</strong>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-emerald-200/60 dark:border-emerald-800/60">
                  <span>Tanggal: {parsedBackup.backupDate}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setParsedBackup(null);
                    }}
                    className="text-rose-600 hover:underline text-[10px] font-semibold"
                  >
                    Ganti File
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (!parsedBackup) return;
              setConfirmAgreement(false);
              setShowRestoreModal(true);
            }}
            disabled={!parsedBackup || !!parseError}
            className="touch-target w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Restore Database (.json)</span>
          </button>
        </div>
      </div>

      {/* Restore Confirmation Modal */}
      {showRestoreModal && parsedBackup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div role="dialog" aria-modal="true" className="w-full max-w-lg min-w-0 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-5 max-h-[calc(100dvh-1.5rem)] overflow-y-auto">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Konfirmasi Pemulihan Database Penuh
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Otorisasi Pimpinan / Administrator Kop46
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRestoreModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-900 dark:text-rose-300 space-y-2">
              <div className="flex items-center gap-2 font-bold text-rose-700 dark:text-rose-400">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>PERINGATAN OVERWRITE DATABASE AKTIF:</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Tindakan ini akan menimpa seluruh data sistem saat ini dengan data dari file <strong className="font-mono">{selectedFile?.name}</strong> secara seketika.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-300 text-[11px]">
                <div className="flex justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                  <span>Akun User:</span>
                  <strong className="text-slate-900 dark:text-white">{parsedBackup.counts.users}</strong>
                </div>
                <div className="flex justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                  <span>Produk:</span>
                  <strong className="text-slate-900 dark:text-white">{parsedBackup.counts.products}</strong>
                </div>
                <div className="flex justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                  <span>Rekening Wallet:</span>
                  <strong className="text-slate-900 dark:text-white">{parsedBackup.counts.wallets}</strong>
                </div>
                <div className="flex justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                  <span>Order & Trx:</span>
                  <strong className="text-slate-900 dark:text-white">{parsedBackup.counts.transactions + parsedBackup.counts.orders}</strong>
                </div>
              </div>
            </div>

            <label className="flex items-start gap-3 p-3 rounded-2xl bg-slate-100/80 dark:bg-slate-800/80 cursor-pointer select-none border border-slate-200 dark:border-slate-700">
              <input
                type="checkbox"
                checked={confirmAgreement}
                onChange={(e) => setConfirmAgreement(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded text-rose-600 focus:ring-rose-500 border-slate-300"
              />
              <span className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
                Saya telah memverifikasi file cadangan ini dan menyetujui pemulihan seluruh data sistem.
              </span>
            </label>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={isRestoring}
                onClick={() => setShowRestoreModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold transition"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!confirmAgreement || isRestoring}
                onClick={handleConfirmRestore}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/25 transition flex items-center justify-center gap-2 disabled:opacity-40"
              >
                {isRestoring ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Memulihkan...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Pulihkan Data Sekarang</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
