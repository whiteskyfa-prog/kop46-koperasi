import type jsPDF from 'jspdf';

export const KOP46_LOGO_PATH = '/assets/kop46-logo.png';
// Natural aspect ratio of /public/assets/kop46-logo.png (415 x 360 px)
export const KOP46_LOGO_ASPECT_RATIO = 415 / 360;

let cachedLogoDataUrl: string | null = null;
let inflightLogoPromise: Promise<string | null> | null = null;

const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert logo blob to data URL'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });

export const loadKop46LogoDataUrl = async (): Promise<string | null> => {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (typeof window === 'undefined') return null;

  if (!inflightLogoPromise) {
    inflightLogoPromise = (async () => {
      try {
        const res = await fetch(KOP46_LOGO_PATH, { cache: 'force-cache' });
        if (!res.ok) return null;
        const blob = await res.blob();
        const dataUrl = await blobToDataUrl(blob);
        cachedLogoDataUrl = dataUrl;
        return dataUrl;
      } catch {
        return null;
      } finally {
        inflightLogoPromise = null;
      }
    })();
  }

  return inflightLogoPromise;
};

// Preload quietly in browser context so PDF generation is immediate
if (typeof window !== 'undefined') {
  void loadKop46LogoDataUrl();
}

export interface OfficialKopSuratOptions {
  pageWidth: number;
  showTopNavyBar?: boolean;
  unitLine?: string;
  addressLine?: string;
}

/**
 * Renders the official SMKN 46 Jakarta & Koperasi 46 letterhead (Kop Surat Resmi)
 * on a clean white background with the official Koperasi 46 logo vertically aligned
 * with the government text and bordered by a thick blue double line underneath.
 * Returns the Y coordinate (in mm) where the document title should begin.
 */
export const renderOfficialKopSuratPdf = async (
  doc: jsPDF,
  {
    pageWidth,
    showTopNavyBar = true,
    unitLine = 'UNIT USAHA OTONOM: KOPERASI KONSUMEN SMKN 46 JAKARTA (KOPERASI 46)',
    addressLine = 'Jl. Cipinang Pulo No. 19, Cipinang Besar Utara, Jatinegara, Jakarta Timur 13410 • Telp: (021) 856-4646',
  }: OfficialKopSuratOptions
): Promise<number> => {
  // Clean white background for the Kop Surat area
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, 35, 'F');

  if (showTopNavyBar) {
    doc.setFillColor(30, 58, 138); // Royal Sapphire #1e3a8a
    doc.rect(0, 0, pageWidth, 5.5, 'F');
  }

  // Logo position & proportional scaling on the left side of Kop Surat
  const logoX = 14;
  const logoY = showTopNavyBar ? 8.5 : 7.5;
  const logoH = 20; // mm
  const logoW = Number((logoH * KOP46_LOGO_ASPECT_RATIO).toFixed(2)); // ~23.06 mm
  const logoCenterY = logoY + logoH / 2; // ~18.5 mm

  const logoDataUrl = await loadKop46LogoDataUrl();
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', logoX, logoY, logoW, logoH, undefined, 'FAST');
  }

  // Official Government Header Text to the right of the logo, vertically centered
  const textX = logoX + logoW + 4.5; // ~41.56 mm

  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('PEMERINTAH PROVINSI DKI JAKARTA', textX, logoCenterY - 5.2);

  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('DINAS PENDIDIKAN - SEKOLAH MENENGAH KEJURUAN NEGERI 46', textX, logoCenterY - 0.8);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(unitLine, textX, logoCenterY + 3.4);

  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text(addressLine, textX, logoCenterY + 7.2);

  // Thick Blue Double Line underneath Kop Surat
  const lineY = logoY + logoH + 2.5;
  doc.setDrawColor(30, 58, 138); // #1e3a8a Royal Blue
  doc.setLineWidth(1.0);
  doc.line(14, lineY, pageWidth - 14, lineY);

  doc.setDrawColor(30, 58, 138);
  doc.setLineWidth(0.35);
  doc.line(14, lineY + 1.4, pageWidth - 14, lineY + 1.4);

  return lineY + 7.5;
};
