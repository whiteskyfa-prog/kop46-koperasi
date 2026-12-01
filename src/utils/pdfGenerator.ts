import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Product, Transaction } from '../types';
import { formatCurrency, safeArray, safeNonNegativeNumber } from './safeDataUtils';
import { renderOfficialKopSuratPdf } from './kopSuratLogo';

export interface GeneratePdfParams {
  reportType: 'shu' | 'sales' | 'inventory' | 'topup';
  adminName: string;
  totalSalesRevenue: number;
  estimatedHPP: number;
  grossProfit: number;
  operationalExpense: number;
  netSHU: number;
  shuCadanganKoperasi: number;
  shuJasaAnggota: number;
  shuPengurusPegawai: number;
  shuDanaPendidikan: number;
  transactions: Transaction[];
  products: Product[];
}

export const generateFinancialPdf = async ({
  reportType,
  adminName,
  totalSalesRevenue,
  estimatedHPP,
  grossProfit,
  operationalExpense,
  netSHU,
  shuCadanganKoperasi,
  shuJasaAnggota,
  shuPengurusPegawai,
  shuDanaPendidikan,
  transactions,
  products,
}: GeneratePdfParams): Promise<string> => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const now = new Date();
  const dateFormatted = now.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const dateIso = now.toISOString().split('T')[0];

  // 1. KOP SURAT RESMI SMKN 46 JAKARTA & KOPERASI 46
  const titleY = await renderOfficialKopSuratPdf(doc, { pageWidth });

  // 2. JUDUL DOKUMEN & METADATA
  let documentTitle = 'LAPORAN KEUANGAN & SHU';
  let documentSubtitle = 'Sisa Hasil Usaha, Perputaran Omzet Toko & Pembagian Jasa Anggota';

  if (reportType === 'sales') {
    documentTitle = 'LAPORAN PENJUALAN & ARUS KAS POS KASIR';
    documentSubtitle = 'Rekapitulasi Transaksi Pembelian Langsung POS & Pre-Order Siswa';
  } else if (reportType === 'inventory') {
    documentTitle = 'LAPORAN NILAI STOK & VALUASI ASET FISIK';
    documentSubtitle = 'Inventaris Komoditas Sekolah, Harga Pokok Penjualan (HPP) & Sisa Unit';
  } else if (reportType === 'topup') {
    documentTitle = 'LAPORAN PENERIMAAN KAS TUNAI TOP-UP SALDO';
    documentSubtitle = 'Log Pengisian Saldo Pembeli Non-Tunai di Loket Kasir Koperasi';
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(30, 58, 138);
  doc.text(documentTitle, pageWidth / 2, titleY, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(documentSubtitle, pageWidth / 2, titleY + 4.2, { align: 'center' });

  // Metadata Bar
  const metaY = titleY + 7;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, metaY, pageWidth - 28, 7, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text(`Tanggal Cetak: ${dateFormatted}`, 17, metaY + 4.5);
  doc.text(`Dicetak oleh: ${adminName || 'Admin Koperasi'}`, pageWidth / 2, metaY + 4.5, { align: 'center' });
  doc.text('Status: Terverifikasi Digital (Kop46 System)', pageWidth - 17, metaY + 4.5, { align: 'right' });

  // 3. RINGKASAN EKSEKUTIF (EXECUTIVE SUMMARY CARD)
  const summaryBoxY = metaY + 10;
  const summaryBoxHeight = 17;
  const colWidth = (pageWidth - 28) / 3;

  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, summaryBoxY, pageWidth - 28, summaryBoxHeight, 2, 2, 'FD');

  // Col 1: Omzet
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text('OMZET PENJUALAN KOTOR', 18, summaryBoxY + 5);
  doc.setFontSize(9.5);
  doc.setTextColor(30, 27, 75);
  doc.text(`Rp ${formatCurrency(totalSalesRevenue)}`, 18, summaryBoxY + 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(148, 163, 184);
  doc.text('Total Kasir POS & Pre-Order', 18, summaryBoxY + 14);

  // Col 2: HPP
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text('ESTIMASI HPP (MODAL BARANG)', 18 + colWidth, summaryBoxY + 5);
  doc.setFontSize(9.5);
  doc.setTextColor(30, 27, 75);
  doc.text(`Rp ${formatCurrency(estimatedHPP)}`, 18 + colWidth, summaryBoxY + 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(148, 163, 184);
  doc.text('Beban Pokok Penjualan (72%)', 18 + colWidth, summaryBoxY + 14);

  // Col 3: SHU Bersih
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(4, 120, 87);
  doc.text('ESTIMASI SHU BERSIH SIAP BAGI', 18 + colWidth * 2, summaryBoxY + 5);
  doc.setFontSize(9.5);
  doc.setTextColor(5, 150, 105);
  doc.text(`Rp ${formatCurrency(netSHU)}`, 18 + colWidth * 2, summaryBoxY + 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(16, 185, 129);
  doc.text('Setelah Beban Operasional', 18 + colWidth * 2, summaryBoxY + 14);

  // 4. TABEL DATA RESMI (AUTOTABLE)
  const startTableY = summaryBoxY + summaryBoxHeight + 4;
  const safeTransactions = safeArray(transactions);
  const safeProducts = safeArray(products);

  if (reportType === 'shu') {
    const tableData = [
      ['1', 'Total Pendapatan Penjualan (Omzet Kotor)', '100%', `Rp ${formatCurrency(totalSalesRevenue)}`, 'Seluruh akumulasi penjualan kasir POS & pre-order'],
      ['2', 'Harga Pokok Penjualan (HPP)', '72%', `Rp ${formatCurrency(estimatedHPP)}`, 'Biaya modal pengadaan komoditas seragam, ATK & modul'],
      ['3', 'Laba Kotor Operasional Koperasi', '28%', `Rp ${formatCurrency(grossProfit)}`, 'Laba kotor sebelum dikurangi utilitas & beban'],
      ['4', 'Beban Operasional & Pemeliharaan Toko', '-', `Rp ${formatCurrency(operationalExpense)}`, 'Listrik pendingin, plastik kemasan, roll kertas thermal struk'],
      ['5', 'Sisa Hasil Usaha (SHU) Bersih Terverifikasi', '100%', `Rp ${formatCurrency(netSHU)}`, 'Laba bersih siap dialokasikan sesuai AD/ART Koperasi'],
      ['6', ' - Alokasi Dana Cadangan Koperasi', '40%', `Rp ${formatCurrency(shuCadanganKoperasi)}`, 'Pengembangan modal kerja & pengadaan sarana koperasi'],
      ['7', ' - Alokasi Jasa Anggota & Belanja Siswa', '40%', `Rp ${formatCurrency(shuJasaAnggota)}`, 'Dibagikan proporsional sesuai nominal belanja anggota'],
      ['8', ' - Alokasi Jasa Pengurus & Petugas Kasir', '10%', `Rp ${formatCurrency(shuPengurusPegawai)}`, 'Insentif pembinaan pengelolaan koperasi sekolah'],
      ['9', ' - Alokasi Dana Pendidikan & Sosial SMKN 46', '10%', `Rp ${formatCurrency(shuDanaPendidikan)}`, 'Beasiswa siswa berprestasi & bantuan sarana kejuruan'],
    ];

    autoTable(doc, {
      startY: startTableY,
      margin: { left: 14, right: 14 },
      head: [['No', 'Pos Anggaran & Rekapitulasi SHU', 'Porsi', 'Nominal (IDR)', 'Keterangan Sesuai AD/ART']],
      body: tableData,
      theme: 'striped',
      headStyles: {
        fillColor: [30, 27, 75],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.5,
        halign: 'left',
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 62, fontStyle: 'bold' },
        2: { cellWidth: 15, halign: 'center' },
        3: { cellWidth: 35, halign: 'right', fontStyle: 'bold' },
        4: { cellWidth: 60, fontSize: 7, textColor: [100, 116, 139] },
      },
      styles: {
        fontSize: 7.5,
        cellPadding: 2.2,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });
  } else if (reportType === 'sales') {
    const tableData = safeTransactions.map((t, idx) => [
      String(idx + 1),
      t?.transactionNumber ?? '-',
      new Date(t?.createdAt ?? Date.now()).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      t?.userName ?? '-',
      t?.type === 'POS_PURCHASE' ? 'Kasir POS' : t?.type === 'PRE_ORDER' ? 'Pre-Order' : t?.type ?? '-',
      t?.paymentMethod ?? '-',
      `Rp ${formatCurrency(t?.amount)}`,
      t?.cashierName || '-',
    ]);

    autoTable(doc, {
      startY: startTableY,
      margin: { left: 14, right: 14 },
      head: [['No', 'No. TRX', 'Waktu Transaksi', 'Pelanggan / Siswa', 'Jenis', 'Metode', 'Nominal', 'Kasir']],
      body: tableData,
      theme: 'striped',
      headStyles: {
        fillColor: [30, 27, 75],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 28, fontStyle: 'bold' },
        2: { cellWidth: 26 },
        3: { cellWidth: 36 },
        4: { cellWidth: 20 },
        5: { cellWidth: 16, halign: 'center' },
        6: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
        7: { cellWidth: 22 },
      },
      styles: {
        fontSize: 7,
        cellPadding: 2,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });
  } else if (reportType === 'inventory') {
    const tableData = safeProducts.map((p, idx) => {
      const buyPrice = safeNonNegativeNumber(p?.buyPrice);
      const sellPrice = safeNonNegativeNumber(p?.sellPrice);
      const stock = safeNonNegativeNumber(p?.stock);
      return [
        String(idx + 1),
        p?.sku ?? '-',
        p?.name ?? '-',
        p?.category ?? '-',
        `${stock} unit`,
        `Rp ${formatCurrency(buyPrice)}`,
        `Rp ${formatCurrency(sellPrice)}`,
        `Rp ${formatCurrency(buyPrice * stock)}`,
      ];
    });

    autoTable(doc, {
      startY: startTableY,
      margin: { left: 14, right: 14 },
      head: [['No', 'SKU', 'Nama Barang', 'Kategori', 'Stok', 'HPP Modal', 'Harga Jual', 'Total Nilai Aset']],
      body: tableData,
      theme: 'striped',
      headStyles: {
        fillColor: [30, 27, 75],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 24, fontStyle: 'bold' },
        2: { cellWidth: 42 },
        3: { cellWidth: 32 },
        4: { cellWidth: 16, halign: 'center' },
        5: { cellWidth: 20, halign: 'right' },
        6: { cellWidth: 20, halign: 'right' },
        7: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
      },
      styles: {
        fontSize: 7,
        cellPadding: 2,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });
  } else if (reportType === 'topup') {
    const topUpTrx = safeTransactions.filter((t) => t?.type === 'TOP_UP');
    const tableData = topUpTrx.map((t, idx) => [
      String(idx + 1),
      t?.transactionNumber ?? '-',
      new Date(t?.createdAt ?? Date.now()).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      t?.userName ?? '-',
      t?.paymentMethod ?? '-',
      `+Rp ${formatCurrency(t?.amount)}`,
      t?.cashierName || 'Kasir Koperasi',
    ]);

    autoTable(doc, {
      startY: startTableY,
      margin: { left: 14, right: 14 },
      head: [['No', 'No. TRX', 'Waktu Transaksi', 'Nama Siswa / Pembeli', 'Metode Bayar', 'Nominal Top-Up', 'Kasir Penerima']],
      body: tableData,
      theme: 'striped',
      headStyles: {
        fillColor: [30, 27, 75],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 32, fontStyle: 'bold' },
        2: { cellWidth: 32 },
        3: { cellWidth: 42 },
        4: { cellWidth: 20, halign: 'center' },
        5: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
        6: { cellWidth: 20 },
      },
      styles: {
        fontSize: 7.5,
        cellPadding: 2.2,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });
  }

  // 5. LEMBAR PENGESAHAN / FOOTER TANDA TANGAN
  const lastTableY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY : startTableY + 40;
  let signatureY = lastTableY + 8;

  // If signature box exceeds current page, create a new page
  if (signatureY + 36 > pageHeight - 15) {
    doc.addPage();
    signatureY = 20;
  }

  // Left Signature: Petugas Admin Koperasi
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Dibuat & Diverifikasi oleh:', 18, signatureY);
  doc.text('Pengelola Administrasi Koperasi,', 18, signatureY + 4);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`( ${adminName || 'Drs. H. Bambang Subagyo, M.Pd.'} )`, 18, signatureY + 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('NIP. 19680815 199412 1 002 / Petugas Kop46', 18, signatureY + 28);

  // Right Signature: Pembina Koperasi SMKN 46
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Jakarta, ${dateFormatted}`, pageWidth - 18, signatureY, { align: 'right' });
  doc.text('Mengetahui,', pageWidth - 18, signatureY + 4, { align: 'right' });
  doc.text('Pembina Koperasi SMKN 46 Jakarta,', pageWidth - 18, signatureY + 8, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text('( Dra. Hj. Sri Wahyuni, M.Pd. )', pageWidth - 18, signatureY + 24, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('NIP. 19740512 199903 2 004', pageWidth - 18, signatureY + 28, { align: 'right' });

  // 6. PAGE NUMBERING FOOTER ON ALL PAGES
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(14, pageHeight - 10, pageWidth - 14, pageHeight - 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Sistem Informasi Manajemen Koperasi SMKN 46 Jakarta (Kop46) • Dicetak otomatis pada ${new Date().toLocaleTimeString('id-ID')}`,
      14,
      pageHeight - 6.5
    );
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - 14, pageHeight - 6.5, { align: 'right' });
  }

  // 7. SAVE FILE
  const filename = `Laporan_Keuangan_Kop46_${dateIso}.pdf`;
  doc.save(filename);
  return filename;
};
