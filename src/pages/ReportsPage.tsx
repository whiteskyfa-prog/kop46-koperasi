import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Layers,
  TrendingUp,
  DollarSign,
  PieChart,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import { Pagination } from '../components/common/Pagination';
import { DataExportModal } from '../components/common/DataExportModal';
import {
  formatCurrency,
  safeArray,
  safeNonNegativeNumber,
} from '../utils/safeDataUtils';

export const ReportsPage: React.FC = () => {
  const { products, transactions, orders, wallets } = useApp();
  const [reportType, setReportType] = useState<'sales' | 'inventory' | 'topup' | 'shu'>('shu');
  const [showExportModal, setShowExportModal] = useState(false);

  const safeProducts = safeArray(products);
  const safeTransactions = safeArray(transactions);

  // Pagination State (10 items per page)
  const PAGE_SIZE = 10;
  const [reportPage, setReportPage] = useState(1);

  // Compute Financials for SHU (memoized)
  const totalSalesRevenue = useMemo(
    () =>
      safeTransactions
        .filter((t) => t?.type === 'POS_PURCHASE' || t?.type === 'PRE_ORDER')
        .reduce((sum, t) => sum + safeNonNegativeNumber(t?.amount), 0),
    [safeTransactions]
  );

  // Estimate HPP as 72% of sales
  const estimatedHPP = Math.round(totalSalesRevenue * 0.72);
  const grossProfit = totalSalesRevenue - estimatedHPP;

  // Operational expenses simulation
  const operationalExpense = 450000;
  const netSHU = Math.max(0, grossProfit - operationalExpense);

  // Distribution of SHU per Anggota
  const shuCadanganKoperasi = Math.round(netSHU * 0.4);
  const shuJasaAnggota = Math.round(netSHU * 0.4);
  const shuPengurusPegawai = Math.round(netSHU * 0.1);
  const shuDanaPendidikan = Math.round(netSHU * 0.1);

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-emerald-500" />
            <span>Laporan Akuntansi & Rekap SHU</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Transparansi pelaporan keuangan, sirkulasi barang, dan pembagian Sisa Hasil Usaha Koperasi SMKN 46.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm shadow-xs transition active:scale-95"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Ekspor Data</span>
          </button>
        </div>
      </div>

      {/* Report Type Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'shu', label: 'Rekapitulasi SHU Koperasi', icon: PieChart },
          { id: 'sales', label: 'Laporan Penjualan', icon: TrendingUp },
          { id: 'inventory', label: 'Laporan Nilai Stok & Aset', icon: Layers },
          { id: 'topup', label: 'Laporan Top-Up Saldo Pembeli', icon: DollarSign },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setReportType(tab.id as any);
                setReportPage(1);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                reportType === tab.id
                  ? 'bg-primary text-white shadow-primary'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SHU (Sisa Hasil Usaha) */}
      {reportType === 'shu' && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 min-w-0">
              <span className="text-xs text-slate-400 font-semibold block truncate">Omzet Penjualan Kotor</span>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 truncate">
                {formatCurrency(totalSalesRevenue)}
              </div>
              <p className="text-[11px] text-slate-400 mt-1 truncate">POS Kasir & Pre-Order</p>
            </div>
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 min-w-0">
              <span className="text-xs text-slate-400 font-semibold block truncate">Estimasi HPP (Modal Barang)</span>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 truncate">
                {formatCurrency(estimatedHPP)}
              </div>
              <p className="text-[11px] text-slate-400 mt-1 truncate">Beban Pokok Penjualan</p>
            </div>
            <div className="p-5 rounded-3xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 min-w-0">
              <span className="text-xs text-emerald-700 dark:text-emerald-300 font-bold block truncate">
                Estimasi SHU Bersih Siap Bagi
              </span>
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 truncate">
                {formatCurrency(netSHU)}
              </div>
              <p className="text-[11px] text-emerald-600/80 mt-1 truncate">Setelah dikurangi beban operasional</p>
            </div>
          </div>

          {/* Detailed SHU Breakdown Table */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Rincian Alokasi Distribusi Sisa Hasil Usaha (SHU) Sesuai AD/ART Koperasi SMKN 46
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
                    <th className="pb-3 font-bold">Pos Alokasi Dana SHU</th>
                    <th className="pb-3 font-bold text-center">Persentase</th>
                    <th className="pb-3 font-bold text-right">Nominal (IDR)</th>
                    <th className="pb-3 font-bold">Tujuan & Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  <tr>
                    <td className="py-3 font-bold text-slate-900 dark:text-white">
                      Dana Cadangan Koperasi
                    </td>
                    <td className="py-3 text-center font-bold">40%</td>
                    <td className="py-3 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                      {formatCurrency(shuCadanganKoperasi)}
                    </td>
                    <td className="py-3 text-slate-500">
                      Pengembangan modal kerja & pengadaan sarana koperasi
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 font-bold text-slate-900 dark:text-white">
                      Jasa Anggota & Belanja Siswa
                    </td>
                    <td className="py-3 text-center font-bold">40%</td>
                    <td className="py-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      {formatCurrency(shuJasaAnggota)}
                    </td>
                    <td className="py-3 text-slate-500">
                      Dibagikan kembali secara proporsional sesuai nominal transaksi belanja
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 font-bold text-slate-900 dark:text-white">
                      Jasa Pengurus & Kasir
                    </td>
                    <td className="py-3 text-center font-bold">10%</td>
                    <td className="py-3 text-right font-mono font-bold text-cyan-600 dark:text-cyan-400 whitespace-nowrap">
                      {formatCurrency(shuPengurusPegawai)}
                    </td>
                    <td className="py-3 text-slate-500">
                      Insentif pembinaan pengelolaan koperasi sekolah
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 font-bold text-slate-900 dark:text-white">
                      Dana Pendidikan & Sosial SMKN 46
                    </td>
                    <td className="py-3 text-center font-bold">10%</td>
                    <td className="py-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                      {formatCurrency(shuDanaPendidikan)}
                    </td>
                    <td className="py-3 text-slate-500">
                      Beasiswa siswa berprestasi & bantuan sarana kejuruan
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Sales Report */}
      {reportType === 'sales' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-x-auto space-y-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
                <th className="pb-3 font-bold">No. TRX</th>
                <th className="pb-3 font-bold">Waktu</th>
                <th className="pb-3 font-bold">Pelanggan</th>
                <th className="pb-3 font-bold">Jenis</th>
                <th className="pb-3 font-bold">Metode</th>
                <th className="pb-3 font-bold text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {safeTransactions
                .slice((reportPage - 1) * PAGE_SIZE, reportPage * PAGE_SIZE)
                .map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 font-mono text-[11px] text-slate-500">
                      {t.transactionNumber}
                    </td>
                    <td className="py-2.5 text-slate-400">
                      {new Date(t.createdAt).toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 font-bold text-slate-900 dark:text-white">{t.userName}</td>
                    <td className="py-2.5">{t.type}</td>
                    <td className="py-2.5">{t.paymentMethod}</td>
                    <td className="py-2.5 text-right font-bold text-slate-900 dark:text-white">
                      {formatCurrency(t.amount)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>

          {/* Pagination Footer */}
          <Pagination
            currentPage={reportPage}
            totalItems={safeTransactions.length}
            pageSize={PAGE_SIZE}
            onPageChange={setReportPage}
            itemLabel="transaksi"
          />
        </div>
      )}

      {/* TAB 3: Inventory Asset Report */}
      {reportType === 'inventory' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-x-auto space-y-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
                <th className="pb-3 font-bold">SKU</th>
                <th className="pb-3 font-bold">Nama Barang</th>
                <th className="pb-3 font-bold text-center">Stok</th>
                <th className="pb-3 font-bold text-right">Harga Pokok (HPP)</th>
                <th className="pb-3 font-bold text-right">Harga Jual</th>
                <th className="pb-3 font-bold text-right">Total Nilai Aset Fisik</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {safeProducts
                .slice((reportPage - 1) * PAGE_SIZE, reportPage * PAGE_SIZE)
                .map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 font-mono text-slate-500">{p.sku}</td>
                    <td className="py-2.5 font-bold text-slate-900 dark:text-white">{p.name}</td>
                    <td className="py-2.5 text-center font-bold">{safeNonNegativeNumber(p.stock)}</td>
                    <td className="py-2.5 text-right font-mono">
                      {formatCurrency(p.buyPrice)}
                    </td>
                    <td className="py-2.5 text-right font-mono">
                      {formatCurrency(p.sellPrice)}
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(safeNonNegativeNumber(p.buyPrice) * safeNonNegativeNumber(p.stock))}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>

          {/* Pagination Footer */}
          <Pagination
            currentPage={reportPage}
            totalItems={safeProducts.length}
            pageSize={PAGE_SIZE}
            onPageChange={setReportPage}
            itemLabel="produk aset"
          />
        </div>
      )}

      {/* TAB 4: Top-Up Report */}
      {reportType === 'topup' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-x-auto space-y-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
                <th className="pb-3 font-bold">No. TRX</th>
                <th className="pb-3 font-bold">Waktu</th>
                <th className="pb-3 font-bold">Nama Siswa</th>
                <th className="pb-3 font-bold">Kasir Penerima Tunai</th>
                <th className="pb-3 font-bold text-right">Nominal Top-Up</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {safeTransactions
                .filter((t) => t?.type === 'TOP_UP')
                .slice((reportPage - 1) * PAGE_SIZE, reportPage * PAGE_SIZE)
                .map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 font-mono text-slate-500">{t.transactionNumber}</td>
                    <td className="py-2.5 text-slate-400">
                      {new Date(t.createdAt).toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 font-bold text-slate-900 dark:text-white">
                      {t.userName}
                    </td>
                    <td className="py-2.5 text-slate-500">{t.cashierName || 'Kasir'}</td>
                    <td className="py-2.5 text-right font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                      +{formatCurrency(t.amount)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>

          {/* Pagination Footer */}
          <Pagination
            currentPage={reportPage}
            totalItems={safeTransactions.filter((t) => t?.type === 'TOP_UP').length}
            pageSize={PAGE_SIZE}
            onPageChange={setReportPage}
            itemLabel="transaksi top-up"
          />
        </div>
      )}

      {/* Modal Ekspor Data Keuangan */}
      <DataExportModal
        isOpen={showExportModal}
        defaultCategory="reports"
        allowCategorySwitch={false}
        reportType={reportType}
        onClose={() => setShowExportModal(false)}
      />
    </div>
  );
};
