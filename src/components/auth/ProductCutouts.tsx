import React from 'react';

// =========================================================================
// PURE SVG CUTOUTS FOR 22+ SMKN 46 PHYSICAL COMMODITIES (NO CARDS / NO TEXT)
// =========================================================================

// --- KATEGORI 1: SERAGAM SEKOLAH & PRAKTIK ---

// 1. Baju Putih OSIS SMKN 46
export const BajuPutihCutout: React.FC<{ className?: string }> = ({ className = 'w-32 h-auto' }) => (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Baju Putih OSIS">
    <defs>
      <linearGradient id="whiteFabric" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FFFFFF" />
        <stop offset="0.6" stopColor="#F8FAFC" />
        <stop offset="1" stopColor="#E2E8F0" />
      </linearGradient>
    </defs>
    <path d="M50 55 L20 85 L45 105 L55 85 L55 180 L145 180 L145 85 L155 105 L180 85 L150 55 L125 35 L75 35 Z" fill="url(#whiteFabric)" stroke="#94A3B8" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M75 35 L100 70 L65 55 Z" fill="#FFFFFF" stroke="#64748B" strokeWidth="2" strokeLinejoin="round" />
    <path d="M125 35 L100 70 L135 55 Z" fill="#F1F5F9" stroke="#64748B" strokeWidth="2" strokeLinejoin="round" />
    <path d="M100 35 L100 70" stroke="#CBD5E1" strokeWidth="2" />
    <path d="M100 70 L100 180" stroke="#94A3B8" strokeWidth="2" strokeDasharray="1 1" />
    <circle cx="100" cy="85" r="2.5" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
    <circle cx="100" cy="110" r="2.5" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
    <circle cx="100" cy="135" r="2.5" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
    <circle cx="100" cy="160" r="2.5" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
    <rect x="68" y="90" width="22" height="26" rx="2" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
    <path d="M74 97 L84 97 L84 105 L79 110 L74 105 Z" fill="#9333EA" />
    <circle cx="79" cy="101" r="2" fill="#FACC15" />
  </svg>
);

// 2. Celana Panjang Abu-Abu SMK
export const CelanaAbuCutout: React.FC<{ className?: string }> = ({ className = 'w-28 h-auto' }) => (
  <svg viewBox="0 0 160 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Celana Abu SMK">
    <defs>
      <linearGradient id="greyPants" x1="0" y1="0" x2="160" y2="220" gradientUnits="userSpaceOnUse">
        <stop stopColor="#64748B" />
        <stop offset="0.6" stopColor="#475569" />
        <stop offset="1" stopColor="#334155" />
      </linearGradient>
    </defs>
    <path d="M35 25 L125 25 L120 40 L135 200 L95 200 L80 85 L65 200 L25 200 L40 40 Z" fill="url(#greyPants)" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
    <rect x="35" y="20" width="90" height="12" rx="2" fill="#334155" stroke="#1E293B" strokeWidth="2" />
    {/* Belt loops & pockets */}
    <line x1="45" y1="20" x2="45" y2="32" stroke="#94A3B8" strokeWidth="2" />
    <line x1="80" y1="20" x2="80" y2="32" stroke="#94A3B8" strokeWidth="2" />
    <line x1="115" y1="20" x2="115" y2="32" stroke="#94A3B8" strokeWidth="2" />
    <path d="M42 38 L60 55" stroke="#1E293B" strokeWidth="2" />
    <path d="M118 38 L100 55" stroke="#1E293B" strokeWidth="2" />
    {/* Center crease line */}
    <line x1="50" y1="65" x2="45" y2="195" stroke="#94A3B8" strokeWidth="1" strokeOpacity="0.4" />
    <line x1="110" y1="65" x2="115" y2="195" stroke="#94A3B8" strokeWidth="1" strokeOpacity="0.4" />
  </svg>
);

// 3. Rok Abu-Abu Rempel Siswi SMKN 46
export const RokAbuCutout: React.FC<{ className?: string }> = ({ className = 'w-28 h-auto' }) => (
  <svg viewBox="0 0 160 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Rok Abu Siswi">
    <defs>
      <linearGradient id="greySkirt" x1="80" y1="20" x2="80" y2="190" gradientUnits="userSpaceOnUse">
        <stop stopColor="#64748B" />
        <stop offset="1" stopColor="#334155" />
      </linearGradient>
    </defs>
    {/* Waistband */}
    <rect x="42" y="20" width="76" height="12" rx="2" fill="#334155" stroke="#1E293B" strokeWidth="2" />
    {/* Skirt Body with Pleats (Rempel) */}
    <path d="M42 32 L20 185 L140 185 L118 32 Z" fill="url(#greySkirt)" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
    {/* Pleat Creases */}
    <line x1="50" y1="32" x2="35" y2="185" stroke="#1E293B" strokeWidth="1.5" />
    <line x1="65" y1="32" x2="60" y2="185" stroke="#1E293B" strokeWidth="1.5" />
    <line x1="80" y1="32" x2="80" y2="185" stroke="#1E293B" strokeWidth="1.5" />
    <line x1="95" y1="32" x2="100" y2="185" stroke="#1E293B" strokeWidth="1.5" />
    <line x1="110" y1="32" x2="125" y2="185" stroke="#1E293B" strokeWidth="1.5" />
  </svg>
);

// 4. Seragam Batik Resmi SMKN 46
export const Batik46Cutout: React.FC<{ className?: string }> = ({ className = 'w-32 h-auto' }) => (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Batik Resmi SMKN 46">
    <defs>
      <linearGradient id="batikBg" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
        <stop stopColor="#78350F" />
        <stop offset="0.5" stopColor="#92400E" />
        <stop offset="1" stopColor="#B45309" />
      </linearGradient>
      <pattern id="batikPatt" width="20" height="20" patternUnits="userSpaceOnUse">
        <circle cx="10" cy="10" r="3" fill="#FDE68A" fillOpacity="0.7" />
        <path d="M10 2 Q14 6 10 10 Q6 6 10 2 Z" fill="#FEF3C7" fillOpacity="0.8" />
        <path d="M10 10 Q14 14 10 18 Q6 14 10 10 Z" fill="#FEF3C7" fillOpacity="0.8" />
        <path d="M2 10 Q6 14 10 10 Q6 6 2 10 Z" fill="#FBBF24" fillOpacity="0.6" />
        <path d="M10 10 Q14 14 18 10 Q14 6 10 10 Z" fill="#FBBF24" fillOpacity="0.6" />
      </pattern>
    </defs>
    <path d="M50 55 L20 85 L45 105 L55 85 L55 180 L145 180 L145 85 L155 105 L180 85 L150 55 L125 35 L75 35 Z" fill="url(#batikBg)" stroke="#451A03" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M50 55 L20 85 L45 105 L55 85 L55 180 L145 180 L145 85 L155 105 L180 85 L150 55 L125 35 L75 35 Z" fill="url(#batikPatt)" />
    <path d="M75 35 L100 70 L65 55 Z" fill="#451A03" stroke="#FDE68A" strokeWidth="1.5" />
    <path d="M125 35 L100 70 L135 55 Z" fill="#78350F" stroke="#FDE68A" strokeWidth="1.5" />
    <path d="M100 70 L100 180" stroke="#FDE68A" strokeWidth="2.5" />
    <circle cx="100" cy="90" r="2.5" fill="#FEF3C7" stroke="#451A03" strokeWidth="1" />
    <circle cx="100" cy="120" r="2.5" fill="#FEF3C7" stroke="#451A03" strokeWidth="1" />
    <circle cx="100" cy="150" r="2.5" fill="#FEF3C7" stroke="#451A03" strokeWidth="1" />
    <rect x="68" y="90" width="22" height="24" rx="2" fill="#451A03" stroke="#FDE68A" strokeWidth="1" />
    <text x="73" y="104" fill="#FDE68A" fontSize="7" fontWeight="bold">46</text>
  </svg>
);

// 5. Jas Almamater SMKN 46
export const AlmamaterCutout: React.FC<{ className?: string }> = ({ className = 'w-32 h-auto' }) => (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Jas Almamater SMKN 46">
    <defs>
      <linearGradient id="almetCrim" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
        <stop stopColor="#881337" />
        <stop offset="0.5" stopColor="#9F1239" />
        <stop offset="1" stopColor="#BE123C" />
      </linearGradient>
    </defs>
    <path d="M50 55 L15 90 L40 110 L52 90 L50 185 L150 185 L148 90 L160 110 L185 90 L150 55 L125 35 L75 35 Z" fill="url(#almetCrim)" stroke="#4C0519" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M85 35 L100 80 L115 35 Z" fill="#F8FAFC" />
    <path d="M97 50 L103 50 L104 80 L100 86 L96 80 Z" fill="#E11D48" />
    <path d="M75 35 L95 105 L60 95 L50 55 Z" fill="#9F1239" stroke="#4C0519" strokeWidth="1.5" />
    <path d="M125 35 L105 105 L140 95 L150 55 Z" fill="#881337" stroke="#4C0519" strokeWidth="1.5" />
    <circle cx="100" cy="120" r="3" fill="#FACC15" stroke="#78350F" strokeWidth="1" />
    <circle cx="100" cy="142" r="3" fill="#FACC15" stroke="#78350F" strokeWidth="1" />
    <circle cx="100" cy="164" r="3" fill="#FACC15" stroke="#78350F" strokeWidth="1" />
    <path d="M68 115 L82 115 L82 125 L75 130 L68 125 Z" fill="#BE123C" stroke="#FACC15" strokeWidth="1.5" />
    <circle cx="75" cy="122" r="2.5" fill="#FACC15" />
  </svg>
);

// 6. Wearpack Kejuruan (PPLG / AKL / BR)
export const WearpackCutout: React.FC<{ className?: string }> = ({ className = 'w-32 h-auto' }) => (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Wearpack Kejuruan">
    <defs>
      <linearGradient id="wpNavy" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0F172A" />
        <stop offset="0.6" stopColor="#1E293B" />
        <stop offset="1" stopColor="#334155" />
      </linearGradient>
    </defs>
    <path d="M50 55 L20 85 L45 105 L55 85 L55 180 L145 180 L145 85 L155 105 L180 85 L150 55 L125 35 L75 35 Z" fill="url(#wpNavy)" stroke="#0284C7" strokeWidth="2" strokeLinejoin="round" />
    <path d="M50 55 L20 85 L32 95 L55 70 L75 35 Z" fill="#0284C7" />
    <path d="M150 55 L180 85 L168 95 L145 70 L125 35 Z" fill="#0284C7" />
    <path d="M55 120 L145 120" stroke="#F1F5F9" strokeWidth="5" />
    <path d="M100 55 L100 180" stroke="#94A3B8" strokeWidth="3" />
    <rect x="65" y="85" width="26" height="24" rx="2" fill="#1E293B" stroke="#0284C7" strokeWidth="1.5" />
    <rect x="109" y="85" width="26" height="24" rx="2" fill="#1E293B" stroke="#0284C7" strokeWidth="1.5" />
    <rect x="113" y="93" width="18" height="8" rx="1" fill="#0284C7" />
    <text x="115" y="99" fill="#FFFFFF" fontSize="5" fontWeight="bold">SMK 46</text>
  </svg>
);

// 7. Baju Pramuka & Hasduk
export const PramukaCutout: React.FC<{ className?: string }> = ({ className = 'w-32 h-auto' }) => (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Baju Pramuka">
    <defs>
      <linearGradient id="scoutBrown" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
        <stop stopColor="#D97706" />
        <stop offset="0.5" stopColor="#B45309" />
        <stop offset="1" stopColor="#92400E" />
      </linearGradient>
    </defs>
    <path d="M50 55 L20 85 L45 105 L55 85 L55 180 L145 180 L145 85 L155 105 L180 85 L150 55 L125 35 L75 35 Z" fill="url(#scoutBrown)" stroke="#78350F" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M75 35 L100 65 L65 55 Z" fill="#92400E" stroke="#78350F" strokeWidth="1.5" />
    <path d="M125 35 L100 65 L135 55 Z" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
    <path d="M80 45 L100 90 L88 140 L100 135 L112 140 L100 90 L120 45 Z" fill="#E11D48" />
    <path d="M85 48 L100 88 L92 135 L100 132 L108 135 L100 88 L115 48 Z" fill="#FFFFFF" />
    <ellipse cx="100" cy="90" rx="9" ry="5" fill="#FACC15" stroke="#78350F" strokeWidth="1.5" />
    <rect x="65" y="95" width="22" height="24" rx="2" fill="#78350F" stroke="#FDE68A" strokeWidth="1" />
    <rect x="113" y="95" width="22" height="24" rx="2" fill="#78350F" stroke="#FDE68A" strokeWidth="1" />
  </svg>
);

// 8. Kaos & Jersey Olahraga SMKN 46
export const OlahragaCutout: React.FC<{ className?: string }> = ({ className = 'w-30 h-auto' }) => (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Baju Olahraga 46">
    <defs>
      <linearGradient id="sportJersey" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0284C7" />
        <stop offset="0.6" stopColor="#0369A1" />
        <stop offset="1" stopColor="#075985" />
      </linearGradient>
    </defs>
    <path d="M50 55 L20 85 L45 105 L55 85 L55 180 L145 180 L145 85 L155 105 L180 85 L150 55 L125 35 L75 35 Z" fill="url(#sportJersey)" stroke="#0C4A6E" strokeWidth="2.5" strokeLinejoin="round" />
    {/* White / Orange V-Neck */}
    <path d="M75 35 L100 75 L125 35 Z" fill="#F8FAFC" stroke="#EA580C" strokeWidth="2" />
    {/* Dynamic Sport Stripes */}
    <path d="M55 95 L145 125" stroke="#EA580C" strokeWidth="6" strokeLinecap="round" />
    <path d="M55 110 L145 140" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" />
    <text x="75" y="165" fill="#FFFFFF" fontSize="16" fontWeight="900" fontFamily="sans-serif">SMK 46</text>
  </svg>
);

// --- KATEGORI 2: ATRIBUT & AKSESORIS SEKOLAH ---

// 9. Dasi OSIS Abu-Abu Panjang
export const DasiOsisCutout: React.FC<{ className?: string }> = ({ className = 'w-18 h-auto' }) => (
  <svg viewBox="0 0 100 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Dasi OSIS">
    <defs>
      <linearGradient id="tieGrad" x1="30" y1="20" x2="70" y2="180" gradientUnits="userSpaceOnUse">
        <stop stopColor="#64748B" />
        <stop offset="0.5" stopColor="#475569" />
        <stop offset="1" stopColor="#334155" />
      </linearGradient>
    </defs>
    <path d="M38 20 L62 20 L58 38 L42 38 Z" fill="#334155" stroke="#1E293B" strokeWidth="2" />
    <path d="M42 38 L58 38 L68 150 L50 185 L32 150 Z" fill="url(#tieGrad)" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
    <rect x="42" y="115" width="16" height="18" rx="2" fill="#F8FAFC" stroke="#FACC15" strokeWidth="1" />
    <path d="M45 120 L55 120 L55 127 L50 130 L45 127 Z" fill="#9333EA" />
    <text x="47" y="125" fill="#FACC15" fontSize="4" fontWeight="bold">46</text>
  </svg>
);

// 10. Dasi Pramuka / Hasduk & Ring Rotan
export const DasiPramukaCutout: React.FC<{ className?: string }> = ({ className = 'w-24 h-auto' }) => (
  <svg viewBox="0 0 140 180" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Hasduk Pramuka">
    {/* Red and White Folded Triangle Scarf */}
    <path d="M30 30 L70 160 L110 30 Z" fill="#E11D48" stroke="#9F1239" strokeWidth="2" strokeLinejoin="round" />
    <path d="M42 30 L70 140 L98 30 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
    <path d="M54 30 L70 120 L86 30 Z" fill="#E11D48" />
    {/* WOSM Ring Rotan */}
    <ellipse cx="70" cy="75" rx="14" ry="7" fill="#FACC15" stroke="#78350F" strokeWidth="2" />
    <circle cx="70" cy="75" r="4" fill="#78350F" />
  </svg>
);

// 11. Topi Sekolah OSIS Abu-Abu Putih
export const TopiOsisCutout: React.FC<{ className?: string }> = ({ className = 'w-26 h-auto' }) => (
  <svg viewBox="0 0 200 160" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Topi OSIS 46">
    <defs>
      <linearGradient id="capGrey2" x1="50" y1="30" x2="150" y2="120" gradientUnits="userSpaceOnUse">
        <stop stopColor="#64748B" />
        <stop offset="1" stopColor="#334155" />
      </linearGradient>
    </defs>
    <path d="M40 95 C40 45 70 30 100 30 C130 30 160 45 160 95 Z" fill="url(#capGrey2)" stroke="#1E293B" strokeWidth="2" />
    <path d="M100 30 L100 95" stroke="#475569" strokeWidth="1.5" strokeDasharray="2 1" />
    <circle cx="100" cy="30" r="4" fill="#94A3B8" stroke="#1E293B" strokeWidth="1" />
    <path d="M30 95 C45 115 155 115 170 95 C175 115 145 130 100 130 C55 130 25 115 30 95 Z" fill="#334155" stroke="#0F172A" strokeWidth="2" />
    <path d="M92 58 L108 58 L108 72 L100 78 L92 72 Z" fill="#FACC15" stroke="#78350F" strokeWidth="1" />
    <circle cx="100" cy="66" r="3" fill="#9333EA" />
    <text x="96" y="68" fill="#FFFFFF" fontSize="4" fontWeight="bold">46</text>
  </svg>
);

// 12. Gesper Logam Logo SMKN 46
export const Gesper46Cutout: React.FC<{ className?: string }> = ({ className = 'w-28 h-auto' }) => (
  <svg viewBox="0 0 200 160" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Gesper Logo 46">
    <defs>
      <linearGradient id="lBelt" x1="0" y1="80" x2="200" y2="80" gradientUnits="userSpaceOnUse">
        <stop stopColor="#18181B" />
        <stop offset="0.5" stopColor="#27272A" />
        <stop offset="1" stopColor="#09090B" />
      </linearGradient>
      <linearGradient id="gBuckle" x1="60" y1="40" x2="140" y2="120" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FEF08A" />
        <stop offset="0.4" stopColor="#EAB308" />
        <stop offset="0.8" stopColor="#CA8A04" />
        <stop offset="1" stopColor="#854D0E" />
      </linearGradient>
    </defs>
    <path d="M20 70 C30 40 170 40 180 80 C185 110 160 130 110 130 C60 130 30 115 25 90" stroke="url(#lBelt)" strokeWidth="24" strokeLinecap="round" />
    <rect x="70" y="55" width="60" height="48" rx="6" fill="url(#gBuckle)" stroke="#713F12" strokeWidth="2.5" />
    <rect x="76" y="61" width="48" height="36" rx="4" fill="#09090B" stroke="#CA8A04" strokeWidth="1.5" />
    <circle cx="100" cy="79" r="11" fill="url(#gBuckle)" />
    <text x="91" y="83" fill="#451A03" fontSize="10" fontWeight="900">46</text>
  </svg>
);

// 13. Paket Bet Lokasi DKI & OSIS 46
export const BetLogoCutout: React.FC<{ className?: string }> = ({ className = 'w-22 h-auto' }) => (
  <svg viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Bet Lokasi OSIS 46">
    {/* Curved Location Patch */}
    <path d="M20 30 C50 15 90 15 120 30 L115 48 C85 36 55 36 25 48 Z" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2" />
    <text x="32" y="38" fill="#1E293B" fontSize="7" fontWeight="bold">DKI JAKARTA</text>
    {/* School Shield Patch */}
    <path d="M35 55 L105 55 L105 90 C105 115 70 130 70 130 C70 130 35 115 35 90 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
    <path d="M42 62 L98 62 L98 88 C98 108 70 120 70 120 C70 120 42 108 42 88 Z" fill="#9333EA" />
    <circle cx="70" cy="88" r="14" fill="#FACC15" />
    <text x="63" y="93" fill="#451A03" fontSize="13" fontWeight="900">46</text>
  </svg>
);

// 14. Kaos Kaki Putih SMKN 46
export const KaosKakiCutout: React.FC<{ className?: string }> = ({ className = 'w-20 h-auto' }) => (
  <svg viewBox="0 0 120 180" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Kaos Kaki 46">
    <path d="M35 20 L75 20 L75 110 L100 135 C108 143 105 155 95 160 C85 165 70 160 55 145 L35 125 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2.5" strokeLinejoin="round" />
    {/* Ribbed Top Cuff */}
    <rect x="35" y="20" width="40" height="15" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
    <line x1="45" y1="20" x2="45" y2="35" stroke="#94A3B8" strokeWidth="1" />
    <line x1="55" y1="20" x2="55" y2="35" stroke="#94A3B8" strokeWidth="1" />
    <line x1="65" y1="20" x2="65" y2="35" stroke="#94A3B8" strokeWidth="1" />
    {/* Knit Logo 46 */}
    <text x="45" y="70" fill="#2563EB" fontSize="10" fontWeight="bold">SMK 46</text>
    {/* Heel & Toe reinforcement */}
    <path d="M35 110 C35 125 45 130 55 130 L35 110 Z" fill="#CBD5E1" />
    <path d="M85 150 C95 155 105 150 100 135 L85 150 Z" fill="#CBD5E1" />
  </svg>
);

// 15. Lanyard Kartu Pelajar Kop46
export const Lanyard46Cutout: React.FC<{ className?: string }> = ({ className = 'w-22 h-auto' }) => (
  <svg viewBox="0 0 140 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Lanyard Kop46">
    {/* Ribbon Strap Loop */}
    <path d="M50 15 C50 60 65 110 65 110 L75 110 C75 110 90 60 90 15" stroke="#E11D48" strokeWidth="12" strokeLinecap="round" />
    <path d="M50 15 C50 60 65 110 65 110 L75 110 C75 110 90 60 90 15" stroke="#FDE047" strokeWidth="2" strokeDasharray="4 4" />
    {/* Metal Carabiner Clip */}
    <circle cx="70" cy="116" r="5" fill="#94A3B8" stroke="#475569" strokeWidth="2" />
    <rect x="67" y="120" width="6" height="10" rx="2" fill="#64748B" />
    {/* Transparent ID Card Holder */}
    <rect x="40" y="130" width="60" height="60" rx="4" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
    <rect x="40" y="130" width="60" height="15" fill="#0284C7" />
    <text x="46" y="141" fill="#FFFFFF" fontSize="6.5" fontWeight="bold">SMKN 46 JAKARTA</text>
    {/* User Avatar Silhouette & lines */}
    <circle cx="55" cy="160" r="8" fill="#E2E8F0" />
    <line x1="68" y1="155" x2="90" y2="155" stroke="#94A3B8" strokeWidth="2" />
    <line x1="68" y1="165" x2="85" y2="165" stroke="#94A3B8" strokeWidth="2" />
  </svg>
);

// --- KATEGORI 3: BUKU, MODUL & ALAT TULIS KANTOR (ATK) ---

// 16. Modul Pembelajaran Kop46
export const BukuModulCutout: React.FC<{ className?: string }> = ({ className = 'w-28 h-auto' }) => (
  <svg viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Buku Modul Kop46">
    <defs>
      <linearGradient id="bkGrad" x1="30" y1="30" x2="160" y2="160" gradientUnits="userSpaceOnUse">
        <stop stopColor="#4F46E5" />
        <stop offset="0.6" stopColor="#4338CA" />
        <stop offset="1" stopColor="#312E81" />
      </linearGradient>
    </defs>
    <path d="M42 38 L152 38 L147 158 L37 158 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
    <path d="M40 30 L150 30 L145 155 L35 155 Z" fill="url(#bkGrad)" stroke="#1E1B4B" strokeWidth="2.5" strokeLinejoin="round" />
    <rect x="55" y="50" width="75" height="40" rx="3" fill="#FFFFFF" fillOpacity="0.95" />
    <text x="63" y="66" fill="#312E81" fontSize="10" fontWeight="900">KOP46</text>
    <text x="63" y="78" fill="#6366F1" fontSize="6.5" fontWeight="bold">SMKN 46 JAKARTA</text>
    <path d="M120 30 L120 170 L125 163 L130 170 L130 30 Z" fill="#E11D48" />
  </svg>
);

// 17. Binder Note B5 Kop46
export const BinderB5Cutout: React.FC<{ className?: string }> = ({ className = 'w-28 h-auto' }) => (
  <svg viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Binder B5 Kop46">
    <defs>
      <linearGradient id="binderSkin" x1="20" y1="20" x2="160" y2="160" gradientUnits="userSpaceOnUse">
        <stop stopColor="#1E293B" />
        <stop offset="1" stopColor="#0F172A" />
      </linearGradient>
    </defs>
    <rect x="35" y="25" width="115" height="135" rx="6" fill="url(#binderSkin)" stroke="#CA8A04" strokeWidth="2" />
    {/* Metallic 26-ring binder spine */}
    <rect x="35" y="25" width="14" height="135" rx="3" fill="#94A3B8" />
    <circle cx="42" cy="40" r="3" fill="#475569" />
    <circle cx="42" cy="65" r="3" fill="#475569" />
    <circle cx="42" cy="90" r="3" fill="#475569" />
    <circle cx="42" cy="115" r="3" fill="#475569" />
    <circle cx="42" cy="140" r="3" fill="#475569" />
    {/* Golden Kop46 Emboss */}
    <rect x="68" y="70" width="55" height="40" rx="3" fill="#0F172A" stroke="#EAB308" strokeWidth="1.5" />
    <text x="75" y="87" fill="#FACC15" fontSize="11" fontWeight="900">BINDER</text>
    <text x="76" y="100" fill="#FEF08A" fontSize="7" fontWeight="bold">SMKN 46</text>
  </svg>
);

// 18. Pensil 2B Ujian Faber-Castell
export const PensilAtkCutout: React.FC<{ className?: string }> = ({ className = 'w-18 h-auto' }) => (
  <svg viewBox="0 0 100 180" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Pensil 2B Ujian">
    <g transform="translate(45, 10) rotate(20)">
      <rect x="0" y="20" width="14" height="130" fill="#15803D" stroke="#052E16" strokeWidth="2" />
      <line x1="5" y1="20" x2="5" y2="150" stroke="#166534" strokeWidth="1.5" />
      <line x1="9" y1="20" x2="9" y2="150" stroke="#166534" strokeWidth="1.5" />
      {/* Tip */}
      <path d="M0 20 L7 0 L14 20 Z" fill="#FDE68A" stroke="#B45309" strokeWidth="1" />
      <path d="M5 10 L7 0 L9 10 Z" fill="#1E293B" />
      {/* Ferrule & Eraser */}
      <rect x="0" y="150" width="14" height="12" fill="#FACC15" stroke="#854D0E" strokeWidth="1.5" />
      <rect x="0" y="162" width="14" height="12" rx="2" fill="#F43F5E" stroke="#9F1239" strokeWidth="1.5" />
      <text x="2" y="80" fill="#FEF08A" fontSize="5" fontWeight="bold" transform="rotate(90, 2, 80)">2B FABER</text>
    </g>
  </svg>
);

// 19. Penggaris Segitiga Akrilik
export const PenggarisCutout: React.FC<{ className?: string }> = ({ className = 'w-26 h-auto' }) => (
  <svg viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Penggaris Segitiga">
    <path d="M25 135 L135 135 L25 25 Z" fill="#38BDF8" fillOpacity="0.25" stroke="#0284C7" strokeWidth="2.5" />
    <path d="M45 120 L105 120 L45 60 Z" fill="#FFFFFF" fillOpacity="0.1" stroke="#0284C7" strokeWidth="1.5" />
    <path d="M30 135 L30 127 M40 135 L40 130 M50 135 L50 127 M60 135 L60 130 M70 135 L70 127 M80 135 L80 130 M90 135 L90 127" stroke="#0369A1" strokeWidth="1.5" />
  </svg>
);

// 20. Correction Tape / Tipe-X Kertas Joyko
export const CorrectionTapeCutout: React.FC<{ className?: string }> = ({ className = 'w-22 h-auto' }) => (
  <svg viewBox="0 0 160 140" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Correction Tape">
    {/* Ergonomic teardrop body */}
    <path d="M40 70 C40 35 75 25 110 40 C140 55 145 95 120 115 C95 135 40 110 40 70 Z" fill="#06B6D4" stroke="#0891B2" strokeWidth="2" />
    <circle cx="80" cy="75" r="22" fill="#FFFFFF" fillOpacity="0.85" stroke="#0891B2" strokeWidth="1.5" />
    <circle cx="80" cy="75" r="9" fill="#0891B2" />
    <circle cx="115" cy="65" r="14" fill="#FFFFFF" fillOpacity="0.85" stroke="#0891B2" strokeWidth="1.5" />
    <circle cx="115" cy="65" r="6" fill="#0891B2" />
    {/* Dispenser Tip */}
    <path d="M30 75 L42 66 L42 84 Z" fill="#FFFFFF" stroke="#0891B2" strokeWidth="1.5" />
    <rect x="25" y="72" width="6" height="6" fill="#F8FAFC" />
  </svg>
);

// 21. Pulpen Gel Faster 0.5mm
export const PulpenGelCutout: React.FC<{ className?: string }> = ({ className = 'w-18 h-auto' }) => (
  <svg viewBox="0 0 80 180" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Pulpen Gel Faster">
    <g transform="translate(35, 10) rotate(-15)">
      {/* Clear plastic barrel */}
      <rect x="0" y="30" width="10" height="120" rx="3" fill="#E2E8F0" fillOpacity="0.7" stroke="#64748B" strokeWidth="1.5" />
      {/* Ink cartridge inside (Black) */}
      <rect x="3" y="35" width="4" height="100" fill="#0F172A" />
      {/* Metal Tip */}
      <path d="M0 150 L5 168 L10 150 Z" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
      <circle cx="5" cy="168" r="1" fill="#0F172A" />
      {/* Rubber grip & Cap clip */}
      <rect x="0" y="115" width="10" height="30" fill="#2563EB" stroke="#1D4ED8" strokeWidth="1" />
      <path d="M10 35 L16 35 L16 65 L10 65" stroke="#2563EB" strokeWidth="2.5" />
    </g>
  </svg>
);

// 22. Penghapus Ujian 2B Hitam Faber
export const PenghapusCutout: React.FC<{ className?: string }> = ({ className = 'w-22 h-auto' }) => (
  <svg viewBox="0 0 140 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Penghapus 2B">
    <rect x="20" y="25" width="100" height="50" rx="4" fill="#09090B" stroke="#27272A" strokeWidth="2" />
    {/* Cardboard Sleeve */}
    <rect x="50" y="23" width="70" height="54" rx="3" fill="#15803D" stroke="#14532D" strokeWidth="1.5" />
    <text x="60" y="45" fill="#FEF08A" fontSize="9" fontWeight="900">FABER</text>
    <text x="60" y="60" fill="#FFFFFF" fontSize="7" fontWeight="bold">DUST-FREE 2B</text>
  </svg>
);
