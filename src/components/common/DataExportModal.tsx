import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  FileSpreadsheet,
  FileText,
  FileCode,
  Users,
  Package,
  DollarSign,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import {
  exportUsers,
  exportInventory,
  exportFinancialExcel,
  exportKepsekReportExcel,
} from '../../utils/exportImportUtils';
import { generateFinancialPdf } from '../../utils/pdfGenerator';
import {
  formatCurrency,
  runWithCooldown,
  safeArray,
  safeNonNegativeNumber,
} from '../../utils/safeDataUtils';

interface DataExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCategory?: 'users' | 'inventory' | 'reports';
  allowCategorySwitch?: boolean;
  reportType?: 'sales' | 'inventory' | 'topup' | 'shu';
}

export const DataExportModal: React.FC<DataExportModalProps> = ({
  isOpen,
  onClose,
  defaultCategory = 'users',
  allowCategorySwitch = false,
  reportType = 'shu',
}) => {
  const { allUsers, currentUser } = useAuth();
  const { products, wallets, transactions, orders, balanceLogs, addToast } = useApp();
  const isKepsek = currentUser?.role === 'ROLE_KEPSEK' || currentUser?.role === 'ROLE_OWNER';

  const [category, setCategory] = useState<'users' | 'inventory' | 'reports'>(defaultCategory);
  const [format, setFormat] = useState<'xlsx' | 'pdf' | 'csv'>('xlsx');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCategory(defaultCategory);
      if (!allowCategorySwitch && format === 'csv') {
        setFormat('xlsx');
      }
    }
  }, [isOpen, defaultCategory, allowCategorySwitch]);

  if (!isOpen) return null;

  const activeCategory = allowCategorySwitch ? category : defaultCategory;

  const safeAllUsers = safeArray(allUsers);
  const safeProducts = safeArray(products);
  const safeTransactions = safeArray(transactions);
  const safeOrders = safeArray(orders);
  const safeBalanceLogs = safeArray(balanceLogs);
  const safeWallets = wallets ?? {};

  // Compute live metrics for preview
  const totalSalesRevenue = safeTransactions
    .filter((t) => t?.type === 'POS_PURCHASE' || t?.type === 'PRE_ORDER')
    .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0);
  const estimatedHPP = Math.round(totalSalesRevenue * 0.72);
  const grossProfit = totalSalesRevenue - estimatedHPP;
  const operationalExpense = 450000;
  const netSHU = Math.max(0, grossProfit - operationalExpense);
  const shuCadanganKoperasi = Math.round(netSHU * 0.4);
  const shuJasaAnggota = Math.round(netSHU * 0.4);
  const shuPengurusPegawai = Math.round(netSHU * 0.1);
  const shuDanaPendidikan = Math.round(netSHU * 0.1);

  const totalAssetValue = safeProducts.reduce(
    (sum, p) => sum + safeNonNegativeNumber(p?.buyPrice) * safeNonNegativeNumber(p?.stock),
    0
  );

  const getHeaderMeta = () => {
    if (allowCategorySwitch) {
      return {
        title: 'Ekspor & Unduh Data Kop46',
        subtitle: 'Pilih kategori data dan format dokumen yang diinginkan.',
      };
    }
    if (activeCategory === 'inventory') {
      return {
        title: 'Ekspor Data Inventaris & Stok Barang',
        subtitle: 'Pilih format file (Excel .xlsx atau PDF .pdf) untuk mengunduh Data Inventaris & Stok Barang:',
      };
    }
    if (activeCategory === 'reports') {
      return {
        title: 'Ekspor Data Laporan Keuangan & SHU',
        subtitle: 'Pilih format file (Excel .xlsx atau PDF .pdf) untuk mengunduh Data Laporan Keuangan & SHU:',
      };
    }
    return {
      title: 'Ekspor Data Akun Pengguna',
      subtitle: 'Pilih format file (Excel .xlsx atau PDF .pdf) untuk mengunduh Data Akun Pengguna:',
    };
  };

  const headerMeta = getHeaderMeta();

  const handleExecuteExport = async () => {
    if (isExporting) return;
    await runWithCooldown(setIsExporting, async () => {
      try {
        let downloadedFilename = '';
        const selectedFormat: 'xlsx' | 'pdf' | 'csv' =
          !allowCategorySwitch && format === 'csv' ? 'xlsx' : format;

        if (activeCategory === 'users') {
          downloadedFilename = await exportUsers({
            users: safeAllUsers,
            wallets: safeWallets,
            format: selectedFormat,
            adminName: currentUser?.fullName || 'Administrator Kop46',
          });
        } else if (activeCategory === 'inventory') {
          downloadedFilename = await exportInventory({
            products: safeProducts,
            format: selectedFormat,
            adminName: currentUser?.fullName || 'Administrator Kop46',
          });
        } else {
          if (selectedFormat === 'pdf') {
            downloadedFilename = await generateFinancialPdf({
              reportType,
              adminName: currentUser?.fullName || 'Administrator Kop46',
              totalSalesRevenue,
              estimatedHPP,
              grossProfit,
              operationalExpense,
              netSHU,
              shuCadanganKoperasi,
              shuJasaAnggota,
              shuPengurusPegawai,
              shuDanaPendidikan,
              transactions: safeTransactions,
              products: safeProducts,
            });
          } else if (isKepsek) {
            downloadedFilename = exportKepsekReportExcel({
              reportType,
              totalSalesRevenue,
              estimatedHPP,
              grossProfit,
              operationalExpense,
              netSHU,
              shuCadanganKoperasi,
              shuJasaAnggota,
              shuPengurusPegawai,
              shuDanaPendidikan,
              transactions: safeTransactions,
              orders: safeOrders,
              products: safeProducts,
              balanceLogs: safeBalanceLogs,
              users: safeAllUsers,
            });
          } else {
            downloadedFilename = exportFinancialExcel({
              totalSalesRevenue,
              estimatedHPP,
              grossProfit,
              operationalExpense,
              netSHU,
              shuCadanganKoperasi,
              shuJasaAnggota,
              shuPengurusPegawai,
              shuDanaPendidikan,
              transactions: safeTransactions,
              format: selectedFormat,
            });
          }
        }

        addToast({
          type: 'success',
          title: 'Ekspor Data Berhasil!',
          message: `File ${downloadedFilename} berhasil dibuat dan diunduh ke perangkat Anda.`,
        });
        onClose();
      } catch (err: any) {
        console.error('Export error:', err);
        addToast({
          type: 'error',
          title: 'Gagal Mengekspor Data',
          message: err?.message || 'Terjadi kesalahan teknis saat membuat file ekspor.',
        });
      }
    }, 550);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg min-w-0 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[calc(100dvh-1.5rem)]"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center shrink-0">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {headerMeta.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {headerMeta.subtitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {/* 1. Pilih Kategori Data (Hanya tampil di halaman Pusat Data & Ekspor) */}
          {allowCategorySwitch && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                1. Pilih Sumber Data yang Diekspor
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setCategory('users')}
                  className={`p-3 rounded-2xl border text-left transition flex flex-col gap-1.5 min-w-0 ${
                    activeCategory === 'users'
                      ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <div>
                    <div className="text-xs font-bold">Master User</div>
                    <div className="text-[10px] text-slate-400">{safeAllUsers.length} Akun Terdaftar</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setCategory('inventory')}
                  className={`p-3 rounded-2xl border text-left transition flex flex-col gap-1.5 min-w-0 ${
                    activeCategory === 'inventory'
                      ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Package className="w-4 h-4" />
                  <div>
                    <div className="text-xs font-bold">Inventaris</div>
                    <div className="text-[10px] text-slate-400">{safeProducts.length} SKU Barang</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setCategory('reports')}
                  className={`p-3 rounded-2xl border text-left transition flex flex-col gap-1.5 min-w-0 ${
                    activeCategory === 'reports'
                      ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <DollarSign className="w-4 h-4" />
                  <div>
                    <div className="text-xs font-bold">Keuangan & SHU</div>
                    <div className="text-[10px] text-slate-400">{safeTransactions.length} Transaksi</div>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Pilih Format Dokumen */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {allowCategorySwitch
                ? '2. Pilih Format Berkas (File Extension)'
                : 'Pilih Format File Ekspor'}
            </label>
            <div
              className={`grid grid-cols-1 ${
                allowCategorySwitch ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
              } gap-2.5`}
            >
              <button
                type="button"
                onClick={() => setFormat('xlsx')}
                className={`p-3.5 rounded-2xl border text-left transition flex flex-col gap-1.5 min-w-0 ${
                  format === 'xlsx'
                    ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-600'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                }`}
              >
                <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <div className="text-xs font-bold">Excel (.xlsx)</div>
                  <div className="text-[10px] text-slate-400">Spreadsheet rapi</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormat('pdf')}
                className={`p-3.5 rounded-2xl border text-left transition flex flex-col gap-1.5 min-w-0 ${
                  format === 'pdf'
                    ? 'border-rose-600 bg-rose-50/70 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 ring-1 ring-rose-600'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                }`}
              >
                <FileText className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                <div>
                  <div className="text-xs font-bold">PDF Resmi (.pdf)</div>
                  <div className="text-[10px] text-slate-400">KOP Surat & Siap Cetak</div>
                </div>
              </button>

              {allowCategorySwitch && (
                <button
                  type="button"
                  onClick={() => setFormat('csv')}
                  className={`p-3.5 rounded-2xl border text-left transition flex flex-col gap-1.5 min-w-0 ${
                    format === 'csv'
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-1 ring-blue-600'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <FileCode className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <div>
                    <div className="text-xs font-bold">CSV (.csv)</div>
                    <div className="text-[10px] text-slate-400">UTF-8 Kompatibel</div>
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* Info Ringkasan Dokumen */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 text-xs space-y-1.5">
            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span>Ringkasan Berkas yang Akan Dihasilkan:</span>
            </div>
            {activeCategory === 'users' && (
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                Mencakup <strong>{safeAllUsers.length} pengguna</strong> terdaftar (Admin, Kasir, Kepala Sekolah, Siswa/Pembeli),
                lengkap dengan Username, NISN/Jabatan, Kelas/Unit, Hak Akses Role, Saldo E-Wallet, dan status akun.
              </p>
            )}
            {activeCategory === 'inventory' && (
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                Mencakup <strong>{safeProducts.length} komoditas</strong> toko koperasi, sisa stok gudang,
                HPP, harga jual, peringatan batas minimum, dan total valuasi aset fisik sebesar{' '}
                <strong className="text-emerald-600">Rp {formatCurrency(totalAssetValue)}</strong>.
              </p>
            )}
            {activeCategory === 'reports' && (
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                Mencakup Laporan Laba Rugi, Transaksi POS, Omzet (
                <strong>Rp {formatCurrency(totalSalesRevenue)}</strong>), dan Alokasi SHU Bersih (
                <strong>Rp {formatCurrency(netSHU)}</strong>) untuk cadangan, jasa anggota, pengurus & pendidikan.
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Batal
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={handleExecuteExport}
            className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-primary transition flex items-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'Memproses Berkas...' : 'Ekspor & Unduh Sekarang'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
