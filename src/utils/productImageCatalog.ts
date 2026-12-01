// Smart Product Image Catalog & Keyword Auto-Matcher for Kop46
// Combines photorealistic studio product images (Seragam & Wearpack) with crisp SVG product studio illustrations.

import seragamBatikImg from '../assets/images/seragam_batik_kop46_1796123037398.jpg';
import wearpackPraktikImg from '../assets/images/wearpack_praktik_kop46_1796123036966.jpg';
import bajuOlahragaImg from '../assets/images/baju_olahraga_kop46_1796123036918.jpg';
import jasAlmamaterImg from '../assets/images/jas_almamater_kop46_1796123037426.jpg';
import seragamOsisImg from '../assets/images/seragam_osis_kop46_1796123037625.jpg';
import seragamPramukaImg from '../assets/images/seragam_pramuka_kop46_1796123037556.jpg';

const svgToDataUrl = (svg: string): string =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;

// =========================================================================
// CUSTOM HIGH-DETAIL STUDIO SVG ILLUSTRATIONS (ZERO EXTERNAL DEPENDENCIES)
// =========================================================================

// 1. Dasi Abu-Abu 46 & Dasi/Kacu Pramuka
const SVG_DASI = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#e2e8f0"/>
    </linearGradient>
    <linearGradient id="tie" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#64748b"/>
      <stop offset="100%" stop-color="#334155"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <circle cx="200" cy="200" r="145" fill="#ffffff" opacity="0.7"/>
  <!-- School Grey Tie -->
  <g transform="translate(15, 0)">
    <polygon points="150,55 190,55 182,92 158,92" fill="#475569" stroke="#1e293b" stroke-width="2.5"/>
    <polygon points="158,92 182,92 198,295 170,338 142,295" fill="url(#tie)" stroke="#1e293b" stroke-width="2.5"/>
    <path d="M148 250 L192 250" stroke="#94a3b8" stroke-width="4" opacity="0.6"/>
    <rect x="159" y="190" width="22" height="24" rx="4" fill="#1e293b" stroke="#fbbf24" stroke-width="1.5"/>
    <text x="170" y="206" font-family="system-ui,sans-serif" font-size="10" font-weight="800" fill="#fbbf24" text-anchor="middle">46</text>
  </g>
  <!-- Pramuka Red-White Neckerchief -->
  <g transform="translate(230, 80)">
    <path d="M25,15 C55,-5 85,15 70,55 L92,185 L45,215 L10,175 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="2.5"/>
    <path d="M25,15 L55,22 L76,162 L45,215 L28,185 Z" fill="#dc2626"/>
    <ellipse cx="48" cy="65" rx="14" ry="8" fill="#16a34a" stroke="#14532d" stroke-width="2"/>
  </g>
</svg>`);

// 2. Gesper Logam Logo 46
const SVG_GESPER = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#e2e8f0"/>
    </linearGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f1f5f9"/>
      <stop offset="50%" stop-color="#94a3b8"/>
      <stop offset="100%" stop-color="#475569"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <!-- Coiled Black Nylon Belt Strap -->
  <ellipse cx="215" cy="195" rx="125" ry="95" fill="none" stroke="#1e293b" stroke-width="38"/>
  <ellipse cx="215" cy="195" rx="108" ry="78" fill="none" stroke="#0f172a" stroke-width="14"/>
  <rect x="62" y="165" width="90" height="60" rx="6" fill="#0f172a"/>
  <!-- Metal Buckle Plate -->
  <rect x="120" y="155" width="112" height="80" rx="10" fill="url(#metal)" stroke="#334155" stroke-width="3"/>
  <rect x="132" y="167" width="88" height="56" rx="6" fill="#0f172a"/>
  <circle cx="176" cy="195" r="22" fill="#f59e0b" stroke="#fef3c7" stroke-width="2"/>
  <text x="176" y="201" font-family="system-ui,sans-serif" font-size="16" font-weight="900" fill="#0f172a" text-anchor="middle">46</text>
</svg>`);

// 3. Paket Bet Lokasi & OSIS 46
const SVG_BET_BADGE = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#e0f2fe"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <!-- Top Location Patch -->
  <rect x="85" y="65" width="230" height="60" rx="14" fill="#ffffff" stroke="#1e293b" stroke-width="5"/>
  <rect x="92" y="72" width="216" height="46" rx="10" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
  <text x="200" y="102" font-family="system-ui,sans-serif" font-size="18" font-weight="900" fill="#0f172a" text-anchor="middle">SMKN 46 JAKARTA</text>
  <!-- Bottom Left OSIS Patch -->
  <path d="M75,165 L175,165 L175,260 C175,305 125,335 125,335 C125,335 75,305 75,260 Z" fill="#451a03" stroke="#f59e0b" stroke-width="5"/>
  <circle cx="125" cy="235" r="30" fill="#fef3c7" stroke="#d97706" stroke-width="3"/>
  <text x="125" y="242" font-family="system-ui,sans-serif" font-size="16" font-weight="900" fill="#78350f" text-anchor="middle">OSIS</text>
  <!-- Bottom Right DKI Jakarta Crest -->
  <path d="M225,165 L325,165 L325,260 C325,305 275,335 275,335 C275,335 225,305 225,260 Z" fill="#1d4ed8" stroke="#facc15" stroke-width="5"/>
  <polygon points="275,195 292,240 258,240" fill="#facc15"/>
  <rect x="255" y="248" width="40" height="16" rx="4" fill="#ffffff"/>
  <text x="275" y="260" font-family="system-ui,sans-serif" font-size="10" font-weight="900" fill="#1e3a8a" text-anchor="middle">DKI JKT</text>
</svg>`);

// 4. Topi Sekolah SMKN 46
const SVG_TOPI = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#dbeafe"/>
    </linearGradient>
    <linearGradient id="capNavy" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1e3a8a"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <ellipse cx="205" cy="295" rx="135" ry="20" fill="#94a3b8" opacity="0.3"/>
  <!-- Cap Crown -->
  <path d="M90,225 C90,125 140,85 210,85 C275,85 315,130 315,220 Z" fill="url(#capNavy)" stroke="#0f172a" stroke-width="3"/>
  <!-- White Front Panel -->
  <path d="M125,222 C135,135 170,90 210,90 C248,90 278,135 282,222 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
  <!-- Cap Brim / Visor -->
  <path d="M85,222 C155,205 260,210 345,255 C295,280 185,275 85,222 Z" fill="#1e3a8a" stroke="#0f172a" stroke-width="3"/>
  <!-- Embroidered Emblem -->
  <circle cx="205" cy="158" r="30" fill="#1e3a8a" stroke="#f59e0b" stroke-width="3"/>
  <text x="205" y="165" font-family="system-ui,sans-serif" font-size="20" font-weight="900" fill="#ffffff" text-anchor="middle">46</text>
  <circle cx="210" cy="84" r="6" fill="#0f172a"/>
</svg>`);

// 5. Kaos Kaki Logo 46
const SVG_KAOS_KAKI = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#e2e8f0"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <!-- White School Sock (Back) -->
  <g transform="translate(55, 25)">
    <path d="M165,45 L225,45 L225,215 C225,235 245,250 275,265 C298,277 295,310 265,312 L185,312 C162,312 155,285 165,245 Z" fill="#ffffff" stroke="#94a3b8" stroke-width="3"/>
    <rect x="165" y="65" width="60" height="10" fill="#1e293b"/>
    <rect x="165" y="82" width="60" height="6" fill="#1e293b"/>
    <path d="M248,262 C275,272 282,298 258,311 L232,311 C235,288 238,274 248,262 Z" fill="#1e293b"/>
  </g>
  <!-- Black School Sock (Front) -->
  <g transform="translate(-45, 40)">
    <path d="M115,45 L175,45 L175,215 C175,235 195,250 225,265 C248,277 245,310 215,312 L135,312 C112,312 105,285 115,245 Z" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>
    <rect x="115" y="65" width="60" height="8" fill="#cbd5e1"/>
    <text x="145" y="135" font-family="system-ui,sans-serif" font-size="18" font-weight="900" fill="#ffffff" text-anchor="middle">46</text>
  </g>
</svg>`);

// 6. Kerudung Berlogo SMKN 46
const SVG_KERUDUNG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fdf2f8"/>
      <stop offset="100%" stop-color="#e0e7ff"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <!-- Black Voal Hijab Fold -->
  <path d="M110,95 L295,95 L325,295 L140,295 Z" rx="18" fill="#1e293b" stroke="#0f172a" stroke-width="3" transform="rotate(-8 200 200)"/>
  <!-- Brown Pramuka Hijab Fold -->
  <path d="M95,105 L285,105 L310,300 L120,300 Z" fill="#78350f" stroke="#451a03" stroke-width="3" transform="rotate(-2 200 200)"/>
  <!-- Crisp White OSIS Hijab Fold -->
  <path d="M85,115 L275,115 L295,310 L105,310 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="3" transform="rotate(4 200 200)"/>
  <circle cx="220" cy="245" r="22" fill="#eef2ff" stroke="#4f46e5" stroke-width="2.5"/>
  <text x="220" y="252" font-family="system-ui,sans-serif" font-size="14" font-weight="900" fill="#312e81" text-anchor="middle">46</text>
</svg>`);

// 7. Binder B5 Kulit Kop46
const SVG_BINDER = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#e0e7ff"/>
    </linearGradient>
    <linearGradient id="cover" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#312e81"/>
      <stop offset="100%" stop-color="#1e1b4b"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <!-- Pages edge -->
  <rect x="108" y="68" width="212" height="274" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
  <!-- Front Leather Cover -->
  <rect x="85" y="58" width="215" height="284" rx="16" fill="url(#cover)" stroke="#0f172a" stroke-width="3"/>
  <!-- Magnetic Clasp Strap -->
  <rect x="268" y="170" width="52" height="58" rx="10" fill="#4f46e5" stroke="#c7d2fe" stroke-width="2"/>
  <circle cx="294" cy="199" r="7" fill="#e2e8f0"/>
  <!-- Silver Binder Rings & Spine -->
  <rect x="85" y="58" width="32" height="284" rx="10" fill="#1e1b4b" opacity="0.8"/>
  <g stroke="#cbd5e1" stroke-width="5" fill="none">
    <path d="M75,100 C95,95 95,112 75,107"/>
    <path d="M75,135 C95,130 95,147 75,142"/>
    <path d="M75,255 C95,250 95,267 75,262"/>
    <path d="M75,290 C95,285 95,302 75,297"/>
  </g>
  <rect x="145" y="135" width="110" height="70" rx="10" fill="none" stroke="#818cf8" stroke-width="2"/>
  <text x="200" y="166" font-family="system-ui,sans-serif" font-size="18" font-weight="900" fill="#ffffff" text-anchor="middle">BINDER B5</text>
  <text x="200" y="188" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#a5b4fc" text-anchor="middle">KOP46 EXCLUSIVE</text>
</svg>`);

// 8. Correction Tape / Tipe-X Joyko
const SVG_TIPEX = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f0f9ff"/>
      <stop offset="100%" stop-color="#e0f2fe"/>
    </linearGradient>
    <linearGradient id="body" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0284c7"/>
      <stop offset="100%" stop-color="#0369a1"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <!-- White paper strip behind -->
  <path d="M60,305 L335,305" stroke="#ffffff" stroke-width="24" stroke-linecap="round"/>
  <!-- Correction Tape Dispenser -->
  <g transform="rotate(-18 200 200)">
    <path d="M95,175 C95,125 145,105 215,115 L295,138 C320,145 330,170 322,195 C314,220 290,235 260,238 L145,238 C110,238 95,212 95,175 Z" fill="url(#body)" stroke="#0f172a" stroke-width="3"/>
    <circle cx="155" cy="175" r="34" fill="#ffffff" stroke="#bae6fd" stroke-width="4"/>
    <circle cx="155" cy="175" r="14" fill="#0284c7"/>
    <circle cx="240" cy="175" r="24" fill="#ffffff" stroke="#bae6fd" stroke-width="3"/>
    <circle cx="240" cy="175" r="10" fill="#64748b"/>
    <!-- Tip -->
    <polygon points="318,168 358,176 355,192 314,195" fill="#f8fafc" stroke="#475569" stroke-width="2.5"/>
  </g>
</svg>`);

// 9. Pulpen Gel Black/Blue
const SVG_PULPEN = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#e0f2fe"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <!-- Blue Gel Pen -->
  <g transform="translate(28, -10) rotate(32 200 200)">
    <rect x="184" y="55" width="26" height="225" rx="8" fill="#2563eb" stroke="#1e3a8a" stroke-width="2.5"/>
    <rect x="184" y="210" width="26" height="58" rx="4" fill="#1e40af"/>
    <polygon points="184,280 210,280 200,322 194,322" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>
    <line x1="197" y1="322" x2="197" y2="334" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
    <rect x="208" y="68" width="6" height="65" rx="3" fill="#cbd5e1"/>
  </g>
  <!-- Black Gel Pen -->
  <g transform="translate(-32, 12) rotate(32 200 200)">
    <rect x="184" y="55" width="26" height="225" rx="8" fill="#1e293b" stroke="#0f172a" stroke-width="2.5"/>
    <rect x="184" y="210" width="26" height="58" rx="4" fill="#0f172a"/>
    <polygon points="184,280 210,280 200,322 194,322" fill="#f1f5f9" stroke="#334155" stroke-width="2"/>
    <line x1="197" y1="322" x2="197" y2="334" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
    <rect x="208" y="68" width="6" height="65" rx="3" fill="#94a3b8"/>
  </g>
</svg>`);

// 10. Kertas Double Folio (1 Pack)
const SVG_FOLIO = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#e2e8f0"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <!-- Paper Stack -->
  <rect x="92" y="75" width="230" height="270" rx="6" fill="#cbd5e1" stroke="#94a3b8" stroke-width="2"/>
  <rect x="85" y="68" width="230" height="270" rx="6" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2"/>
  <rect x="78" y="60" width="230" height="270" rx="6" fill="#ffffff" stroke="#64748b" stroke-width="2.5"/>
  <!-- Red Margin & Ruled Lines -->
  <line x1="115" y1="60" x2="115" y2="330" stroke="#ef4444" stroke-width="2" opacity="0.6"/>
  <g stroke="#93c5fd" stroke-width="1.8">
    <line x1="78" y1="98" x2="308" y2="98"/>
    <line x1="78" y1="120" x2="308" y2="120"/>
    <line x1="78" y1="142" x2="308" y2="142"/>
    <line x1="78" y1="164" x2="308" y2="164"/>
    <line x1="78" y1="186" x2="308" y2="186"/>
    <line x1="78" y1="208" x2="308" y2="208"/>
    <line x1="78" y1="230" x2="308" y2="230"/>
    <line x1="78" y1="252" x2="308" y2="252"/>
    <line x1="78" y1="274" x2="308" y2="274"/>
    <line x1="78" y1="296" x2="308" y2="296"/>
  </g>
  <rect x="135" y="160" width="145" height="44" rx="8" fill="#1e293b" opacity="0.9"/>
  <text x="207" y="187" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="#ffffff" text-anchor="middle">DOUBLE FOLIO</text>
</svg>`);

// 11. Modul Pembelajaran Kejuruan 46
const SVG_MODUL = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f5f3ff"/>
      <stop offset="100%" stop-color="#ddd6fe"/>
    </linearGradient>
    <linearGradient id="book" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4f46e5"/>
      <stop offset="100%" stop-color="#312e81"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <!-- Pages Back -->
  <rect x="108" y="65" width="208" height="275" rx="10" fill="#ffffff" stroke="#94a3b8" stroke-width="2.5"/>
  <!-- Textbook Cover -->
  <rect x="92" y="55" width="212" height="278" rx="12" fill="url(#book)" stroke="#1e1b4b" stroke-width="3"/>
  <rect x="92" y="55" width="28" height="278" rx="6" fill="#1e1b4b"/>
  <rect x="138" y="95" width="140" height="105" rx="12" fill="#ffffff" opacity="0.95"/>
  <text x="208" y="138" font-family="system-ui,sans-serif" font-size="20" font-weight="900" fill="#312e81" text-anchor="middle">MODUL</text>
  <text x="208" y="162" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="#4f46e5" text-anchor="middle">KEJURUAN 46</text>
  <rect x="160" y="175" width="96" height="6" rx="3" fill="#f59e0b"/>
  <text x="208" y="268" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#e0e7ff" text-anchor="middle">KURIKULUM MERDEKA</text>
</svg>`);

// 12. Buku LKS Semester
const SVG_LKS = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#eff6ff"/>
      <stop offset="100%" stop-color="#bfdbfe"/>
    </linearGradient>
    <linearGradient id="lksCover" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0284c7"/>
      <stop offset="100%" stop-color="#0369a1"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <rect x="108" y="68" width="205" height="272" rx="8" fill="#ffffff" stroke="#94a3b8" stroke-width="2"/>
  <rect x="94" y="58" width="206" height="274" rx="10" fill="url(#lksCover)" stroke="#0c4a6e" stroke-width="3"/>
  <rect x="120" y="88" width="154" height="82" rx="10" fill="#ffffff"/>
  <text x="197" y="128" font-family="system-ui,sans-serif" font-size="26" font-weight="900" fill="#0369a1" text-anchor="middle">LKS</text>
  <text x="197" y="152" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#475569" text-anchor="middle">LEMBAR KERJA SISWA</text>
  <rect x="125" y="195" width="144" height="10" rx="5" fill="#bae6fd" opacity="0.8"/>
  <rect x="125" y="218" width="110" height="10" rx="5" fill="#bae6fd" opacity="0.6"/>
  <rect x="125" y="241" width="128" height="10" rx="5" fill="#bae6fd" opacity="0.6"/>
</svg>`);

// 13. Buku Jurnal PKL / Prakerin
const SVG_JURNAL_PKL = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ecfdf5"/>
      <stop offset="100%" stop-color="#a7f3d0"/>
    </linearGradient>
    <linearGradient id="jurnal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#059669"/>
      <stop offset="100%" stop-color="#065f46"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <rect x="108" y="66" width="205" height="272" rx="8" fill="#ffffff" stroke="#94a3b8" stroke-width="2"/>
  <rect x="92" y="56" width="208" height="274" rx="12" fill="url(#jurnal)" stroke="#064e3b" stroke-width="3"/>
  <rect x="92" y="56" width="24" height="274" rx="6" fill="#064e3b"/>
  <rect x="132" y="96" width="144" height="86" rx="10" fill="#ffffff"/>
  <text x="204" y="132" font-family="system-ui,sans-serif" font-size="18" font-weight="900" fill="#065f46" text-anchor="middle">JURNAL PKL</text>
  <text x="204" y="156" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#059669" text-anchor="middle">PRAKERIN SMKN 46</text>
  <circle cx="204" cy="245" r="24" fill="#fbbf24" stroke="#fef3c7" stroke-width="2.5"/>
  <text x="204" y="252" font-family="system-ui,sans-serif" font-size="14" font-weight="900" fill="#064e3b" text-anchor="middle">46</text>
</svg>`);

// 14. Roti Aoka Panggang Cokelat / Keju
const SVG_ROTI_AOKA = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fffbeb"/>
      <stop offset="100%" stop-color="#fde68a"/>
    </linearGradient>
    <linearGradient id="bread" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fef3c7"/>
      <stop offset="100%" stop-color="#fde68a"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <ellipse cx="200" cy="308" rx="135" ry="22" fill="#d97706" opacity="0.22"/>
  <!-- Back Toast Slice -->
  <g transform="translate(22, -16) rotate(8 200 200)">
    <rect x="95" y="95" width="190" height="190" rx="28" fill="url(#bread)" stroke="#b45309" stroke-width="8"/>
  </g>
  <!-- Front Sandwich Bread with Chocolate Cream -->
  <g transform="translate(-14, 14) rotate(-5 200 200)">
    <rect x="95" y="95" width="190" height="190" rx="28" fill="url(#bread)" stroke="#b45309" stroke-width="8"/>
    <!-- Chocolate Melting Cream Center -->
    <path d="M135,155 C155,135 235,135 245,170 C252,205 225,245 185,245 C145,245 120,210 135,155 Z" fill="#451a03"/>
    <ellipse cx="170" cy="172" rx="18" ry="8" fill="#78350f" opacity="0.6"/>
  </g>
</svg>`);

// 15. Air Mineral Le Minerale 600ml
const SVG_AIR_MINERAL = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f0f9ff"/>
      <stop offset="100%" stop-color="#bae6fd"/>
    </linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#e0f2fe"/>
      <stop offset="50%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#7dd3fc"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <ellipse cx="200" cy="348" rx="70" ry="12" fill="#0284c7" opacity="0.22"/>
  <!-- Bottle Cap -->
  <rect x="176" y="45" width="48" height="22" rx="5" fill="#0284c7" stroke="#0c4a6e" stroke-width="2.5"/>
  <!-- Bottle Neck & Body -->
  <path d="M180,67 L220,67 L246,120 L246,322 C246,336 234,344 220,344 L180,344 C166,344 154,336 154,322 L154,120 Z" fill="url(#water)" stroke="#0284c7" stroke-width="3.5"/>
  <!-- Bottle Label -->
  <rect x="154" y="165" width="92" height="82" fill="#0284c7"/>
  <rect x="154" y="172" width="92" height="10" fill="#38bdf8"/>
  <text x="200" y="210" font-family="system-ui,sans-serif" font-size="14" font-weight="900" fill="#ffffff" text-anchor="middle">MINERAL</text>
  <text x="200" y="228" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#bae6fd" text-anchor="middle">600 ML</text>
  <!-- Water Gloss Highlight -->
  <line x1="168" y1="125" x2="168" y2="315" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.8"/>
</svg>`);

// 16. Teh Kotak Sosro Melati 200ml
const SVG_TEH_KOTAK = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f0fdf4"/>
      <stop offset="100%" stop-color="#bbf7d0"/>
    </linearGradient>
    <linearGradient id="carton" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#16a34a"/>
      <stop offset="100%" stop-color="#15803d"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <ellipse cx="200" cy="340" rx="85" ry="14" fill="#15803d" opacity="0.22"/>
  <!-- Straw -->
  <path d="M235,88 L235,52 L262,42" fill="none" stroke="#facc15" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- Carton Box -->
  <rect x="135" y="88" width="130" height="240" rx="14" fill="url(#carton)" stroke="#14532d" stroke-width="3.5"/>
  <rect x="148" y="130" width="104" height="115" rx="14" fill="#ffffff"/>
  <!-- Tea Leaf Illustration -->
  <path d="M180,175 C180,150 220,145 225,175 C215,195 190,195 180,175 Z" fill="#22c55e" stroke="#15803d" stroke-width="2"/>
  <text x="200" y="216" font-family="system-ui,sans-serif" font-size="16" font-weight="900" fill="#15803d" text-anchor="middle">TEH KOTAK</text>
  <text x="200" y="233" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#64748b" text-anchor="middle">MELATI 200ML</text>
</svg>`);

// 17. Keripik Singkong Pedas Manis Kop46
const SVG_KERIPIK_SNACK = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fff1f2"/>
      <stop offset="100%" stop-color="#fecdd3"/>
    </linearGradient>
    <linearGradient id="pouch" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ef4444"/>
      <stop offset="100%" stop-color="#b91c1c"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#bg)"/>
  <ellipse cx="200" cy="340" rx="95" ry="14" fill="#b91c1c" opacity="0.22"/>
  <!-- Snack Pouch -->
  <path d="M122,72 L278,72 L292,315 C292,326 282,332 270,332 L130,332 C118,332 108,326 108,315 Z" fill="url(#pouch)" stroke="#7f1d1d" stroke-width="3.5"/>
  <rect x="122" y="64" width="156" height="16" rx="4" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.5"/>
  <circle cx="200" cy="185" r="56" fill="#fef08a" stroke="#f59e0b" stroke-width="4"/>
  <!-- Chips Illustration inside circle -->
  <ellipse cx="185" cy="176" rx="22" ry="13" fill="#f59e0b" transform="rotate(-15 185 176)"/>
  <ellipse cx="215" cy="188" rx="22" ry="13" fill="#eab308" transform="rotate(20 215 188)"/>
  <rect x="135" y="256" width="130" height="36" rx="10" fill="#ffffff"/>
  <text x="200" y="279" font-family="system-ui,sans-serif" font-size="14" font-weight="900" fill="#b91c1c" text-anchor="middle">KERIPIK 46</text>
</svg>`);

// =========================================================================
// SEED PRODUCT IMAGE REGISTRY (100% ACCURATE PER PRODUCT ID)
// =========================================================================
export const SEED_PRODUCT_IMAGES: Record<string, string> = {
  prod_001: seragamBatikImg,
  prod_002: wearpackPraktikImg,
  prod_003: bajuOlahragaImg,
  prod_004: jasAlmamaterImg,
  prod_005: seragamOsisImg,
  prod_006: seragamPramukaImg,
  prod_007: SVG_DASI,
  prod_008: SVG_GESPER,
  prod_009: SVG_BET_BADGE,
  prod_010: SVG_TOPI,
  prod_011: SVG_KAOS_KAKI,
  prod_012: SVG_KERUDUNG,
  prod_013: SVG_BINDER,
  prod_014: SVG_TIPEX,
  prod_015: SVG_PULPEN,
  prod_016: SVG_FOLIO,
  prod_017: SVG_MODUL,
  prod_018: SVG_LKS,
  prod_019: SVG_JURNAL_PKL,
  prod_020: SVG_ROTI_AOKA,
  prod_021: SVG_AIR_MINERAL,
  prod_022: SVG_TEH_KOTAK,
  prod_023: SVG_KERIPIK_SNACK,
};

// =========================================================================
// KEYWORD AUTO-MATCH ENGINE FOR NEW PRODUCTS & SMART FALLBACKS
// =========================================================================
export function getSmartProductImage(productName?: string, category?: string): string {
  const nameLower = (productName || '').toLowerCase();
  const catLower = (category || '').toLowerCase();
  const combined = `${nameLower} ${catLower}`;

  // 1. Seragam & Wearpack Keywords
  if (combined.includes('batik')) return seragamBatikImg;
  if (
    combined.includes('wearpack') ||
    combined.includes('praktik') ||
    combined.includes('bengkel') ||
    combined.includes('lab') ||
    combined.includes('kejuruan')
  ) {
    // Pastikan "modul kejuruan" cocok ke buku dulu sebelum wearpack
    if (combined.includes('modul') || combined.includes('buku') || combined.includes('lks')) {
      return SVG_MODUL;
    }
    return wearpackPraktikImg;
  }
  if (
    combined.includes('olahraga') ||
    combined.includes('training') ||
    combined.includes('sport') ||
    combined.includes('senam')
  ) {
    return bajuOlahragaImg;
  }
  if (
    combined.includes('almamater') ||
    combined.includes('blazer') ||
    /\bjas\b/.test(combined)
  ) {
    return jasAlmamaterImg;
  }
  if (combined.includes('pramuka') || combined.includes('penegak')) {
    if (combined.includes('dasi') || combined.includes('kacu')) return SVG_DASI;
    if (combined.includes('kerudung') || combined.includes('jilbab') || combined.includes('hijab'))
      return SVG_KERUDUNG;
    return seragamPramukaImg;
  }
  if (combined.includes('osis') || combined.includes('putih abu')) {
    if (combined.includes('bet') || combined.includes('badge') || combined.includes('lokasi'))
      return SVG_BET_BADGE;
    if (combined.includes('dasi')) return SVG_DASI;
    return seragamOsisImg;
  }

  // 2. Atribut & Perlengkapan Keywords
  if (combined.includes('dasi') || combined.includes('kacu')) return SVG_DASI;
  if (
    combined.includes('gesper') ||
    combined.includes('sabuk') ||
    combined.includes('ikat pinggang')
  ) {
    return SVG_GESPER;
  }
  if (
    combined.includes('bet') ||
    combined.includes('badge') ||
    combined.includes('lokasi') ||
    combined.includes('emblem') ||
    combined.includes('bordir')
  ) {
    return SVG_BET_BADGE;
  }
  if (combined.includes('topi')) return SVG_TOPI;
  if (combined.includes('kaos kaki') || combined.includes('kaus kaki')) return SVG_KAOS_KAKI;
  if (
    combined.includes('kerudung') ||
    combined.includes('jilbab') ||
    combined.includes('hijab')
  ) {
    return SVG_KERUDUNG;
  }

  // 3. Buku & Modul Pembelajaran Keywords
  if (combined.includes('jurnal') || combined.includes('pkl') || combined.includes('prakerin')) {
    return SVG_JURNAL_PKL;
  }
  if (combined.includes('lks') || combined.includes('lembar kerja')) return SVG_LKS;
  if (
    combined.includes('modul') ||
    combined.includes('diktat') ||
    combined.includes('buku tulis') ||
    combined.includes('buku')
  ) {
    return SVG_MODUL;
  }

  // 4. Alat Tulis Kantor (ATK) Keywords
  if (combined.includes('binder') || combined.includes('map')) return SVG_BINDER;
  if (
    combined.includes('tipe-x') ||
    combined.includes('tipex') ||
    combined.includes('correction')
  ) {
    return SVG_TIPEX;
  }
  if (combined.includes('folio') || combined.includes('kertas') || combined.includes('hvs')) {
    return SVG_FOLIO;
  }
  if (
    combined.includes('pulpen') ||
    combined.includes('pena') ||
    combined.includes('pensil') ||
    combined.includes('spidol') ||
    combined.includes('penggaris') ||
    combined.includes('penghapus') ||
    combined.includes('atk')
  ) {
    return SVG_PULPEN;
  }

  // 5. Makanan & Minuman / Jajanan Koperasi Keywords
  if (
    combined.includes('roti') ||
    combined.includes('aoka') ||
    combined.includes('kue') ||
    combined.includes('donat') ||
    combined.includes('burger')
  ) {
    return SVG_ROTI_AOKA;
  }
  if (
    combined.includes('air mineral') ||
    combined.includes('minerale') ||
    combined.includes('aqua') ||
    /\bair\b/.test(combined)
  ) {
    return SVG_AIR_MINERAL;
  }
  if (
    combined.includes('teh') ||
    combined.includes('minum') ||
    combined.includes('jus') ||
    combined.includes('susu') ||
    combined.includes('kopi')
  ) {
    return SVG_TEH_KOTAK;
  }
  if (
    combined.includes('keripik') ||
    combined.includes('snack') ||
    combined.includes('jajan') ||
    combined.includes('camilan') ||
    combined.includes('gorengan') ||
    combined.includes('makan')
  ) {
    return SVG_KERIPIK_SNACK;
  }

  // 6. Category-Level Fallbacks
  if (catLower.includes('seragam') || catLower.includes('wearpack')) return seragamOsisImg;
  if (catLower.includes('atribut') || catLower.includes('perlengkapan')) return SVG_TOPI;
  if (catLower.includes('buku') || catLower.includes('modul')) return SVG_MODUL;
  if (catLower.includes('tulis') || catLower.includes('atk')) return SVG_PULPEN;
  if (catLower.includes('konsumsi') || catLower.includes('snack')) return SVG_ROTI_AOKA;

  // 7. Generic Koperasi Product Fallback
  return SVG_MODUL;
}
