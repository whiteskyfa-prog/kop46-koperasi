import React, { useState, useRef } from 'react';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  Download,
  AlertCircle,
  Loader2,
  Zap,
  GraduationCap,
  Store,
  Shield,
  Crown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import {
  parseExcelOrCsvFile,
  parseMultiSheetUsersWorkbook,
  parseProductsImportData,
  downloadUserTemplate,
  downloadProductTemplate,
  ImportRoleKey,
} from '../../utils/exportImportUtils';
import { safeArray, safeNonNegativeNumber } from '../../utils/safeDataUtils';

interface DataImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'users' | 'products';
  onSuccess?: () => void;
}

const SHEET_STRUCTURE_GUIDE: Array<{
  roleKey: ImportRoleKey;
  sheetName: string;
  label: string;
  columns: string;
  badgeClass: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    roleKey: 'ROLE_PEMBELI',
    sheetName: 'Sheet 1: Pembeli',
    label: 'Pembeli',
    columns: 'NISN, Username Login, Nama Lengkap, Kelas, Password Akun, Saldo Awal, Foto Profil URL (opsional)',
    badgeClass: 'bg-cyan-50 dark:bg-cyan-950/70 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
    icon: GraduationCap,
  },
  {
    roleKey: 'ROLE_KASIR',
    sheetName: 'Sheet 2: Kasir',
    label: 'Kasir',
    columns: 'Username Login, Nama Lengkap, Jabatan / Unit Kerja, Password Akun, Foto Profil URL (opsional)',
    badgeClass: 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    icon: Store,
  },
  {
    roleKey: 'ROLE_ADMIN',
    sheetName: 'Sheet 3: Admin',
    label: 'Admin',
    columns: 'Username Login, Nama Lengkap, Jabatan / Unit Kerja, Password Akun, Foto Profil URL (opsional)',
    badgeClass: 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    icon: Shield,
  },
  {
    roleKey: 'ROLE_KEPSEK',
    sheetName: 'Sheet 4: Kepala Sekolah',
    label: 'Kepala Sekolah',
    columns: 'Username Login, Nama Lengkap, Jabatan / Unit Kerja, Password Akun, Foto Profil URL (opsional)',
    badgeClass: 'bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    icon: Crown,
  },
];

export const DataImportModal: React.FC<DataImportModalProps> = ({
  isOpen,
  onClose,
  type,
  onSuccess,
}) => {
  const { bulkImportUsers } = useAuth();
  const { categories, bulkImportProducts, setUserWalletBalance, addToast } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  if (!isOpen) return null;

  const resetModalState = () => {
    setSelectedFileName('');
    setValidationErrors([]);
    setIsProcessing(false);
    setDragOver(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const buildRoleSummaryText = (counts: Record<ImportRoleKey, number>, total: number): string => {
    const parts: string[] = [];
    if (counts.ROLE_PEMBELI > 0) parts.push(`${counts.ROLE_PEMBELI} Pembeli`);
    if (counts.ROLE_KASIR > 0) parts.push(`${counts.ROLE_KASIR} Kasir`);
    if (counts.ROLE_ADMIN > 0) parts.push(`${counts.ROLE_ADMIN} Admin`);
    if (counts.ROLE_KEPSEK > 0) parts.push(`${counts.ROLE_KEPSEK} Kepala Sekolah`);
    if (parts.length === 0) return `Total ${total} Akun`;
    return `${parts.join(', ')} (Total ${total} Akun)`;
  };

  const handleFileProcess = async (file: File) => {
    if (isProcessing) return;
    setSelectedFileName(file.name);
    setIsProcessing(true);
    setValidationErrors([]);

    try {
      if (type === 'users') {
        const result = await parseMultiSheetUsersWorkbook(file);
        const safeUsers = safeArray(result.validUsers);

        if (safeUsers.length === 0) {
          setValidationErrors(
            result.errors.length > 0
              ? result.errors
              : [
                  'Tidak ada baris akun yang valid pada sheet Pembeli, Kasir, Admin, maupun Kepala Sekolah. Silakan gunakan Template_Impor_Akun_Kop46.xlsx.',
                ]
          );
          return;
        }

        const res = await bulkImportUsers(safeUsers);
        if (!res.success) {
          setValidationErrors([res.message || 'Gagal menyimpan data akun ke database.']);
          addToast({
            type: 'error',
            title: 'Gagal Mengimpor Akun',
            message: res.message,
          });
          return;
        }

        for (const u of safeArray(res.importedUsers)) {
          const rowData = safeUsers.find(
            (p) => (p?.username ?? '').toLowerCase() === (u?.username ?? '').toLowerCase()
          );
          if (rowData && rowData.role === 'ROLE_PEMBELI' && rowData.initialBalance !== undefined) {
            setUserWalletBalance(u.id, safeNonNegativeNumber(rowData.initialBalance));
          }
        }

        const summaryText = buildRoleSummaryText(result.roleCounts, safeUsers.length);
        const skipNote =
          result.errors.length > 0 ? ` (${result.errors.length} baris tidak valid dilewati)` : '';

        addToast({
          type: 'success',
          title: 'Impor Akun Otomatis Berhasil!',
          message: `${res.addedCount} akun baru ditambahkan, ${res.updatedCount} akun diperbarui — ${summaryText}${skipNote}.`,
        });

        onSuccess?.();
        resetModalState();
        onClose();
        return;
      }

      // Auto-import Produk (.xlsx)
      const rawRows = await parseExcelOrCsvFile(file);
      if (!rawRows || rawRows.length === 0) {
        setValidationErrors(['File Excel kosong atau tidak memiliki baris data produk.']);
        return;
      }

      const existingCategoryNames = safeArray(categories).map((c) => c.name);
      const { validProducts, errors, newCategories } = parseProductsImportData(
        rawRows,
        existingCategoryNames
      );

      if (validProducts.length === 0) {
        setValidationErrors(
          errors.length > 0
            ? errors
            : ['Tidak ada data produk valid yang dapat dikenali. Silakan gunakan Template_Impor_Produk_Kop46.xlsx.']
        );
        return;
      }

      const res = await bulkImportProducts(validProducts);
      if (!res.success) {
        setValidationErrors([res.message || 'Gagal menyimpan katalog produk ke database.']);
        addToast({
          type: 'error',
          title: 'Gagal Mengimpor Produk',
          message: res.message,
        });
        return;
      }

      const newCatNote =
        newCategories.length > 0 ? ` Kategori baru dibuat: ${newCategories.join(', ')}.` : '';
      const skipNote = errors.length > 0 ? ` (${errors.length} baris tidak valid dilewati)` : '';

      addToast({
        type: 'success',
        title: 'Impor Katalog Produk Berhasil!',
        message: `${res.addedCount} produk baru ditambahkan, ${res.updatedCount} produk diperbarui.${newCatNote}${skipNote}`,
      });

      onSuccess?.();
      resetModalState();
      onClose();
    } catch (err: any) {
      console.error('File auto-import error:', err);
      const errMsg = err?.message || 'Gagal membaca format file. Pastikan file berupa .xlsx yang valid.';
      setValidationErrors([errMsg]);
      addToast({
        type: 'error',
        title: 'Gagal Memproses File',
        message: errMsg,
      });
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFileProcess(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileProcess(file);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-3xl min-w-0 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[calc(100dvh-1.5rem)]"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {type === 'users'
                  ? 'Impor Akun Massal (Excel Multi-Sheet)'
                  : 'Impor Katalog Produk (.xlsx)'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {type === 'users'
                  ? 'Pilih atau tarik file Excel (.xlsx) 4 sheet (Pembeli, Kasir, Admin, Kepala Sekolah) — langsung diproses otomatis.'
                  : 'Pilih atau tarik file Excel (.xlsx) — seluruh produk divalidasi dan langsung masuk ke katalog otomatis.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => {
              resetModalState();
              onClose();
            }}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Template download notice (Hanya .xlsx) */}
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <FileSpreadsheet className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                    {type === 'users'
                      ? 'Struktur 4 Sheet: Template_Impor_Akun_Kop46.xlsx'
                      : 'Struktur Kolom: Template_Impor_Produk_Kop46.xlsx'}
                  </p>
                  <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80 mt-0.5 leading-relaxed">
                    {type === 'users'
                      ? 'Kolom tiap sheet identik dengan form Tambah Akun Baru. Role akun otomatis mengikuti nama sheet.'
                      : 'Urutan kolom identik dengan form Tambah Produk Baru: Nama Barang, Kode Barcode / SKU, Kategori Produk, Harga Beli (Rp), Harga Jual (Rp), Stok Saat Ini (Unit), Min. Stok (Unit), Foto / Gambar Produk (URL), Deskripsi Singkat Produk.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    type === 'users'
                      ? downloadUserTemplate('xlsx')
                      : downloadProductTemplate('xlsx')
                  }
                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 text-[11px] font-bold flex items-center gap-1.5 shadow-xs transition active:scale-95"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Template .xlsx</span>
                </button>
              </div>
            </div>

            {type === 'users' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {SHEET_STRUCTURE_GUIDE.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.roleKey}
                      className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-indigo-100 dark:border-indigo-900/40 flex items-start gap-2"
                    >
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${item.badgeClass}`}
                      >
                        <Icon className="w-3 h-3" />
                        {item.sheetName}
                      </span>
                      <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.columns}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Drag & Drop Auto-Import Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isProcessing) setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => {
              if (!isProcessing) fileInputRef.current?.click();
            }}
            className={`border-2 border-dashed rounded-3xl p-8 text-center transition flex flex-col items-center justify-center gap-3 ${
              isProcessing
                ? 'border-primary/50 bg-primary/5 cursor-wait'
                : dragOver
                ? 'border-primary bg-primary/10 cursor-pointer'
                : 'border-slate-300 dark:border-slate-700 hover:border-primary/60 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              disabled={isProcessing}
              className="hidden"
              onChange={handleFileChange}
            />

            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              {isProcessing ? (
                <Loader2 className="w-7 h-7 animate-spin text-primary" />
              ) : (
                <UploadCloud className="w-7 h-7" />
              )}
            </div>

            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {isProcessing
                  ? `Memproses & Mengimpor ${selectedFileName || 'file'}...`
                  : type === 'users'
                  ? 'Pilih atau Tarik File Template_Impor_Akun_Kop46.xlsx ke Sini'
                  : 'Pilih atau Tarik File Template_Impor_Produk_Kop46.xlsx ke Sini'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {isProcessing
                  ? 'Mohon tunggu sebentar, sistem sedang memvalidasi dan menyimpan data ke database.'
                  : type === 'users'
                  ? 'Begitu file .xlsx dimasukkan, seluruh sheet (Pembeli, Kasir, Admin, Kepala Sekolah) otomatis divalidasi & disimpan.'
                  : 'Begitu file .xlsx dimasukkan, produk otomatis divalidasi, kategori baru dibuat jika belum ada, dan langsung tersimpan.'}
              </p>
            </div>
          </div>

          {/* Validation errors if file had 0 valid rows or failed */}
          {validationErrors.length > 0 && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-800 dark:text-rose-200">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Impor Dibatalkan — Periksa Kesalahan Berikut ({validationErrors.length} catatan):</span>
              </div>
              <ul className="list-disc list-inside text-[11px] text-rose-700 dark:text-rose-300 space-y-0.5 pl-1 max-h-36 overflow-y-auto">
                {validationErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer controls */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <Zap className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>Auto-Impor Aktif: Data otomatis tersimpan ke database begitu file .xlsx diunggah.</span>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => {
              resetModalState();
              onClose();
            }}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition disabled:opacity-50"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
