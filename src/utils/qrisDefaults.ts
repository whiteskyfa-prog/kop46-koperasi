import { QrisConfig } from '../types';

export function buildDefaultQrisSvgDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="360" viewBox="0 0 320 360">
  <rect width="320" height="360" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
  <rect x="0" y="0" width="320" height="58" rx="16" fill="#0f172a"/>
  <rect x="0" y="40" width="320" height="18" fill="#0f172a"/>
  <text x="20" y="27" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="800" fill="#ffffff" letter-spacing="1.5">QRIS</text>
  <text x="72" y="27" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="600" fill="#94a3b8">QR CODE STANDAR INDONESIA</text>
  <text x="20" y="46" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="#38bdf8">KOPERASI SMKN 46 JAKARTA (KOP46)</text>

  <rect x="44" y="76" width="232" height="232" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>

  <!-- Finder Patterns -->
  <rect x="60" y="92" width="48" height="48" rx="4" fill="#0f172a"/>
  <rect x="67" y="99" width="34" height="34" rx="2" fill="#ffffff"/>
  <rect x="74" y="106" width="20" height="20" rx="2" fill="#0f172a"/>

  <rect x="212" y="92" width="48" height="48" rx="4" fill="#0f172a"/>
  <rect x="219" y="99" width="34" height="34" rx="2" fill="#ffffff"/>
  <rect x="226" y="106" width="20" height="20" rx="2" fill="#0f172a"/>

  <rect x="60" y="244" width="48" height="48" rx="4" fill="#0f172a"/>
  <rect x="67" y="251" width="34" height="34" rx="2" fill="#ffffff"/>
  <rect x="74" y="258" width="20" height="20" rx="2" fill="#0f172a"/>

  <!-- Deterministic QR Modules -->
  <g fill="#0f172a">
    <rect x="120" y="94" width="10" height="10"/><rect x="140" y="94" width="10" height="10"/><rect x="160" y="94" width="10" height="10"/><rect x="190" y="94" width="10" height="10"/>
    <rect x="130" y="106" width="10" height="10"/><rect x="150" y="106" width="10" height="10"/><rect x="170" y="106" width="10" height="10"/><rect x="180" y="106" width="10" height="10"/>
    <rect x="120" y="118" width="10" height="10"/><rect x="140" y="118" width="10" height="10"/><rect x="180" y="118" width="10" height="10"/><rect x="195" y="118" width="10" height="10"/>
    <rect x="125" y="132" width="10" height="10"/><rect x="155" y="132" width="10" height="10"/><rect x="175" y="132" width="10" height="10"/>

    <rect x="62" y="154" width="10" height="10"/><rect x="82" y="154" width="10" height="10"/><rect x="102" y="154" width="10" height="10"/>
    <rect x="122" y="154" width="10" height="10"/><rect x="188" y="154" width="10" height="10"/><rect x="210" y="154" width="10" height="10"/>
    <rect x="230" y="154" width="10" height="10"/><rect x="248" y="154" width="10" height="10"/>

    <rect x="62" y="170" width="10" height="10"/><rect x="92" y="170" width="10" height="10"/><rect x="112" y="170" width="10" height="10"/>
    <rect x="196" y="170" width="10" height="10"/><rect x="220" y="170" width="10" height="10"/><rect x="248" y="170" width="10" height="10"/>

    <rect x="72" y="188" width="10" height="10"/><rect x="92" y="188" width="10" height="10"/><rect x="112" y="188" width="10" height="10"/>
    <rect x="188" y="188" width="10" height="10"/><rect x="210" y="188" width="10" height="10"/><rect x="238" y="188" width="10" height="10"/>

    <rect x="62" y="206" width="10" height="10"/><rect x="82" y="206" width="10" height="10"/><rect x="102" y="206" width="10" height="10"/>
    <rect x="198" y="206" width="10" height="10"/><rect x="222" y="206" width="10" height="10"/><rect x="248" y="206" width="10" height="10"/>

    <rect x="72" y="222" width="10" height="10"/><rect x="102" y="222" width="10" height="10"/><rect x="122" y="222" width="10" height="10"/>
    <rect x="142" y="222" width="10" height="10"/><rect x="168" y="222" width="10" height="10"/><rect x="198" y="222" width="10" height="10"/>
    <rect x="218" y="222" width="10" height="10"/><rect x="238" y="222" width="10" height="10"/>

    <rect x="122" y="246" width="10" height="10"/><rect x="144" y="246" width="10" height="10"/><rect x="166" y="246" width="10" height="10"/>
    <rect x="188" y="246" width="10" height="10"/><rect x="212" y="246" width="10" height="10"/><rect x="236" y="246" width="10" height="10"/>

    <rect x="132" y="264" width="10" height="10"/><rect x="154" y="264" width="10" height="10"/><rect x="176" y="264" width="10" height="10"/>
    <rect x="200" y="264" width="10" height="10"/><rect x="224" y="264" width="10" height="10"/><rect x="248" y="264" width="10" height="10"/>

    <rect x="122" y="282" width="10" height="10"/><rect x="144" y="282" width="10" height="10"/><rect x="166" y="282" width="10" height="10"/>
    <rect x="190" y="282" width="10" height="10"/><rect x="216" y="282" width="10" height="10"/><rect x="242" y="282" width="10" height="10"/>
  </g>

  <!-- Center Badge -->
  <rect x="134" y="166" width="52" height="52" rx="10" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
  <rect x="139" y="171" width="42" height="42" rx="7" fill="#0ea5e9"/>
  <text x="160" y="196" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="900" fill="#ffffff">KOP46</text>

  <!-- Footer -->
  <text x="160" y="328" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="#0f172a">NMID: ID1020260046046 • SMKN 46 JAKARTA</text>
  <text x="160" y="345" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="9.5" fill="#64748b">Dapat dipindai via GoPay, OVO, DANA, ShopeePay, &amp; Mobile Banking</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_QRIS_CONFIG: QrisConfig = {
  imageDataUrl: buildDefaultQrisSvgDataUrl(),
  merchantName: 'Koperasi SMKN 46 Jakarta (Kop46)',
  nmid: 'ID1020260046046',
  isCustom: false,
  updatedAt: '2026-01-01T00:00:00.000Z',
  updatedBy: 'Sistem Koperasi Kop46',
};

const INDONESIAN_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function getLocalTodayDateStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function formatIndonesianDateLabel(ymd?: string): string {
  if (!ymd || typeof ymd !== 'string') return '';
  const match = ymd.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return ymd;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, monthIdx, day);
  if (Number.isNaN(dt.getTime())) return ymd;
  const dayName = INDONESIAN_DAYS[dt.getDay()];
  const monthName = INDONESIAN_MONTHS[dt.getMonth()];
  return `${dayName}, ${day} ${monthName} ${year}`;
}

export function formatDdMmYyyy(ymd?: string): string {
  if (!ymd || typeof ymd !== 'string') return '';
  const match = ymd.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return ymd;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

