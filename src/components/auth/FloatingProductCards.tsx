import React, { useMemo, useState } from 'react';
import {
  BajuPutihCutout,
  CelanaAbuCutout,
  RokAbuCutout,
  Batik46Cutout,
  AlmamaterCutout,
  WearpackCutout,
  PramukaCutout,
  OlahragaCutout,
  DasiOsisCutout,
  DasiPramukaCutout,
  TopiOsisCutout,
  Gesper46Cutout,
  BetLogoCutout,
  KaosKakiCutout,
  Lanyard46Cutout,
  BukuModulCutout,
  BinderB5Cutout,
  PensilAtkCutout,
  PenggarisCutout,
  PulpenGelCutout,
  PenghapusCutout,
} from './ProductCutouts';

interface CutoutMeta {
  id: string;
  name: string;
  sizeCategory: 'large' | 'medium' | 'small';
  component: React.ComponentType<{ className?: string }>;
}

// 22 Pure Physical Cutouts Pool
const COMMODITY_CATALOG_POOL: CutoutMeta[] = [
  // Besar (Seragam, Wearpack, Almet, Celana, Rok)
  { id: 'baju-putih', name: 'Baju OSIS Putih', sizeCategory: 'large', component: BajuPutihCutout },
  { id: 'celana-abu', name: 'Celana Abu SMK', sizeCategory: 'large', component: CelanaAbuCutout },
  { id: 'rok-abu', name: 'Rok Abu Siswi', sizeCategory: 'large', component: RokAbuCutout },
  { id: 'batik-46', name: 'Batik Resmi 46', sizeCategory: 'large', component: Batik46Cutout },
  { id: 'almet-46', name: 'Jas Almamater 46', sizeCategory: 'large', component: AlmamaterCutout },
  { id: 'wearpack-46', name: 'Wearpack Kejuruan', sizeCategory: 'large', component: WearpackCutout },
  { id: 'pramuka-46', name: 'Baju Pramuka', sizeCategory: 'large', component: PramukaCutout },
  { id: 'olahraga-46', name: 'Jersey Olahraga', sizeCategory: 'large', component: OlahragaCutout },

  // Sedang (Buku, Modul, Binder, Topi, Penggaris, Hasduk)
  { id: 'buku-modul', name: 'Modul Pembelajaran', sizeCategory: 'medium', component: BukuModulCutout },
  { id: 'binder-b5', name: 'Binder B5 Kop46', sizeCategory: 'medium', component: BinderB5Cutout },
  { id: 'topi-osis', name: 'Topi OSIS 46', sizeCategory: 'medium', component: TopiOsisCutout },
  { id: 'dasi-pramuka', name: 'Hasduk Pramuka', sizeCategory: 'medium', component: DasiPramukaCutout },
  { id: 'penggaris-set', name: 'Penggaris Segitiga', sizeCategory: 'medium', component: PenggarisCutout },

  // Kecil (Dasi, Gesper, Bet, Kaos Kaki, Lanyard, Pensil, Pulpen, Tipe-X, Penghapus)
  { id: 'dasi-osis', name: 'Dasi OSIS Abu', sizeCategory: 'small', component: DasiOsisCutout },
  { id: 'gesper-46', name: 'Gesper Logam 46', sizeCategory: 'small', component: Gesper46Cutout },
  { id: 'bet-logo', name: 'Bet Lokasi & OSIS', sizeCategory: 'small', component: BetLogoCutout },
  { id: 'kaos-kaki', name: 'Kaos Kaki 46', sizeCategory: 'small', component: KaosKakiCutout },
  { id: 'lanyard-46', name: 'Lanyard Kop46', sizeCategory: 'small', component: Lanyard46Cutout },
  { id: 'pensil-atk', name: 'Pensil 2B Ujian', sizeCategory: 'small', component: PensilAtkCutout },
  { id: 'pulpen-gel', name: 'Pulpen Faster 0.5', sizeCategory: 'small', component: PulpenGelCutout },
  { id: 'penghapus-2b', name: 'Penghapus 2B', sizeCategory: 'small', component: PenghapusCutout },
];

interface ZoneDefinition {
  id: string;
  name: string;
  // CSS percentage coordinates placed strictly in perimeter away from center login card (w-full max-w-lg)
  positionStyle: React.CSSProperties;
  preferredSize: 'large' | 'medium' | 'small';
  animationClass: string;
  animationDelay: string;
  initialRotate: number;
  depthClass: string;
  responsiveClass: string;
}

// 12-ZONE PERIMETER GRID MATRIX (ANTI-COLLISION & SPREAD MATRIX)
const PERIMETER_12_ZONES: ZoneDefinition[] = [
  // 1. ZONA LEFT-TOP (Kiri Atas)
  {
    id: 'zone-1',
    name: 'Left-Top',
    positionStyle: { top: '3.5%', left: '2.5%' },
    preferredSize: 'large',
    animationClass: 'animate-cutout-1',
    animationDelay: '-0.8s',
    initialRotate: -12,
    depthClass: 'opacity-95 dark:opacity-90 z-10',
    responsiveClass: 'block',
  },
  // 2. ZONA LEFT-MID-UPPER (Kiri Tengah Atas)
  {
    id: 'zone-2',
    name: 'Left-Mid-Upper',
    positionStyle: { top: '26%', left: '1.5%' },
    preferredSize: 'medium',
    animationClass: 'animate-cutout-3',
    animationDelay: '-2.4s',
    initialRotate: 8,
    depthClass: 'opacity-85 dark:opacity-75 z-10',
    responsiveClass: 'hidden sm:block',
  },
  // 3. ZONA LEFT-MID-LOWER (Kiri Tengah Bawah)
  {
    id: 'zone-3',
    name: 'Left-Mid-Lower',
    positionStyle: { top: '50%', left: '2%' },
    preferredSize: 'small',
    animationClass: 'animate-cutout-5',
    animationDelay: '-4.1s',
    initialRotate: -7,
    depthClass: 'opacity-80 dark:opacity-65 z-10',
    responsiveClass: 'hidden md:block',
  },
  // 4. ZONA LEFT-BOTTOM (Kiri Bawah)
  {
    id: 'zone-4',
    name: 'Left-Bottom',
    positionStyle: { bottom: '4%', left: '2.5%' },
    preferredSize: 'large',
    animationClass: 'animate-cutout-7',
    animationDelay: '-1.6s',
    initialRotate: 14,
    depthClass: 'opacity-95 dark:opacity-90 z-10',
    responsiveClass: 'block',
  },

  // 5. ZONA RIGHT-TOP (Kanan Atas)
  {
    id: 'zone-5',
    name: 'Right-Top',
    positionStyle: { top: '3.5%', right: '2.5%' },
    preferredSize: 'large',
    animationClass: 'animate-cutout-2',
    animationDelay: '-3.2s',
    initialRotate: 10,
    depthClass: 'opacity-95 dark:opacity-90 z-10',
    responsiveClass: 'block',
  },
  // 6. ZONA RIGHT-MID-UPPER (Kanan Tengah Atas)
  {
    id: 'zone-6',
    name: 'Right-Mid-Upper',
    positionStyle: { top: '26%', right: '1.5%' },
    preferredSize: 'medium',
    animationClass: 'animate-cutout-4',
    animationDelay: '-5.0s',
    initialRotate: -8,
    depthClass: 'opacity-85 dark:opacity-75 z-10',
    responsiveClass: 'hidden sm:block',
  },
  // 7. ZONA RIGHT-MID-LOWER (Kanan Tengah Bawah)
  {
    id: 'zone-7',
    name: 'Right-Mid-Lower',
    positionStyle: { top: '50%', right: '2%' },
    preferredSize: 'small',
    animationClass: 'animate-cutout-6',
    animationDelay: '-1.2s',
    initialRotate: 11,
    depthClass: 'opacity-80 dark:opacity-65 z-10',
    responsiveClass: 'hidden md:block',
  },
  // 8. ZONA RIGHT-BOTTOM (Kanan Bawah)
  {
    id: 'zone-8',
    name: 'Right-Bottom',
    positionStyle: { bottom: '4%', right: '2.5%' },
    preferredSize: 'large',
    animationClass: 'animate-cutout-8',
    animationDelay: '-3.7s',
    initialRotate: -14,
    depthClass: 'opacity-95 dark:opacity-90 z-10',
    responsiveClass: 'block',
  },

  // 9. ZONA TOP-CENTER-LEFT (Atas Kiri Form)
  {
    id: 'zone-9',
    name: 'Top-Center-Left',
    positionStyle: { top: '2%', left: '22%' },
    preferredSize: 'medium',
    animationClass: 'animate-cutout-1',
    animationDelay: '-2.9s',
    initialRotate: -5,
    depthClass: 'opacity-85 dark:opacity-70 z-10',
    responsiveClass: 'hidden lg:block',
  },
  // 10. ZONA TOP-CENTER-RIGHT (Atas Kanan Form)
  {
    id: 'zone-10',
    name: 'Top-Center-Right',
    positionStyle: { top: '2%', right: '22%' },
    preferredSize: 'small',
    animationClass: 'animate-cutout-3',
    animationDelay: '-4.5s',
    initialRotate: 7,
    depthClass: 'opacity-85 dark:opacity-70 z-10',
    responsiveClass: 'hidden lg:block',
  },
  // 11. ZONA BOTTOM-CENTER-LEFT (Bawah Kiri Form)
  {
    id: 'zone-11',
    name: 'Bottom-Center-Left',
    positionStyle: { bottom: '2%', left: '22%' },
    preferredSize: 'small',
    animationClass: 'animate-cutout-5',
    animationDelay: '-0.5s',
    initialRotate: 9,
    depthClass: 'opacity-85 dark:opacity-70 z-10',
    responsiveClass: 'hidden lg:block',
  },
  // 12. ZONA BOTTOM-CENTER-RIGHT (Bawah Kanan Form)
  {
    id: 'zone-12',
    name: 'Bottom-Center-Right',
    positionStyle: { bottom: '2%', right: '22%' },
    preferredSize: 'medium',
    animationClass: 'animate-cutout-7',
    animationDelay: '-2.1s',
    initialRotate: -10,
    depthClass: 'opacity-85 dark:opacity-70 z-10',
    responsiveClass: 'hidden lg:block',
  },
];

export const FloatingProductCards: React.FC = () => {
  // Dynamic seed generated on mount / page refresh
  const [randomSeed] = useState(() => {
    return Math.floor(Math.random() * 1000) + new Date().getHours() * 7;
  });

  // Assign 12 unique items to the 12 zones without repetition
  const assignedZoneItems = useMemo(() => {
    // Separate by size categories
    const largePool = COMMODITY_CATALOG_POOL.filter((i) => i.sizeCategory === 'large');
    const mediumPool = COMMODITY_CATALOG_POOL.filter((i) => i.sizeCategory === 'medium');
    const smallPool = COMMODITY_CATALOG_POOL.filter((i) => i.sizeCategory === 'small');

    // Pseudo-random shuffler
    const shuffleArray = <T,>(arr: T[], seedOffset: number): T[] => {
      const copy = [...arr];
      return copy.sort((a, b) => {
        const hashA = (JSON.stringify(a).length * 19 + randomSeed + seedOffset) % 101;
        const hashB = (JSON.stringify(b).length * 19 + randomSeed + seedOffset) % 101;
        return hashA - hashB;
      });
    };

    const shuffledLarge = shuffleArray(largePool, 1);
    const shuffledMedium = shuffleArray(mediumPool, 2);
    const shuffledSmall = shuffleArray(smallPool, 3);

    let largeIdx = 0;
    let mediumIdx = 0;
    let smallIdx = 0;

    return PERIMETER_12_ZONES.map((zone) => {
      let chosenItem: CutoutMeta;
      if (zone.preferredSize === 'large') {
        chosenItem = shuffledLarge[largeIdx % shuffledLarge.length];
        largeIdx++;
      } else if (zone.preferredSize === 'medium') {
        chosenItem = shuffledMedium[mediumIdx % shuffledMedium.length];
        mediumIdx++;
      } else {
        chosenItem = shuffledSmall[smallIdx % shuffledSmall.length];
        smallIdx++;
      }

      return {
        zone,
        item: chosenItem,
      };
    });
  }, [randomSeed]);

  const getSizeClasses = (size: 'large' | 'medium' | 'small') => {
    switch (size) {
      case 'large':
        return 'w-26 sm:w-30 xl:w-34 h-auto'; // ~100px - 130px
      case 'medium':
        return 'w-20 sm:w-22 xl:w-24 h-auto'; // ~75px - 90px
      case 'small':
        return 'w-14 sm:w-16 xl:w-18 h-auto'; // ~48px - 60px
    }
  };

  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden z-0 select-none"
      aria-hidden="true"
      style={{ perspective: '1200px' }}
    >
      {assignedZoneItems.map(({ zone, item }, idx) => {
        const Component = item.component;
        const sizeClass = getSizeClasses(item.sizeCategory);

        return (
          <div
            key={`${zone.id}-${item.id}-${idx}`}
            className={`absolute pointer-events-auto cursor-default transition-all duration-700 ${zone.animationClass} ${zone.depthClass} ${zone.responsiveClass}`}
            style={{
              ...zone.positionStyle,
              animationDelay: zone.animationDelay,
            }}
          >
            {/* Pure Physical Cutout Graphic with realistic drop-shadow silhouette & unique angle */}
            <div
              className="cutout-floating-shadow"
              style={{
                transform: `rotate(${zone.initialRotate}deg)`,
              }}
            >
              <Component className={sizeClass} />
            </div>
          </div>
        );
      })}
    </div>
  );
};
