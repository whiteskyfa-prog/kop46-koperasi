import React from 'react';
import { Product } from '../../types';

interface ProductBadgesProps {
  product: Product;
  position?: 'top-left' | 'top-right' | 'inline';
}

export const ProductBadges: React.FC<ProductBadgesProps> = ({ product, position = 'top-left' }) => {
  const safeStock = product?.stock ?? 0;
  const safeCat = product?.category ?? '';
  const isOut = safeStock <= 0;
  const isLow = !isOut && safeStock < 5;
  const isPopular = Boolean(product?.isPopular);
  const isPreOrder = safeCat.toLowerCase().includes('pre-order') || safeCat === 'Pre-Order';

  const positionClass =
    position === 'inline'
      ? 'flex flex-wrap items-center gap-1.5'
      : position === 'top-right'
      ? 'absolute top-2.5 right-2.5 z-10 flex flex-col items-end gap-1 pointer-events-none'
      : 'absolute top-2.5 left-2.5 z-10 flex flex-col items-start gap-1 pointer-events-none';

  return (
    <div className={positionClass}>
      {/* 1. Label Emas: Paling Laris */}
      {isPopular && !isOut && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black tracking-wide bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 shadow-md shadow-amber-500/20 uppercase">
          <span>🔥</span>
          <span>Paling Laris</span>
        </span>
      )}

      {/* 2. Label Merah: Stok Menipis (stok < 5) */}
      {isLow && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black tracking-wide bg-gradient-to-r from-rose-600 to-red-500 text-white shadow-md shadow-rose-600/30 uppercase animate-pulse">
          <span>⚡</span>
          <span>Stok Menipis ({product.stock})</span>
        </span>
      )}

      {/* 3. Label Biru: Pre-Order */}
      {isPreOrder && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-extrabold tracking-wide bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-md shadow-blue-500/20 uppercase">
          <span>📦</span>
          <span>Pre-Order</span>
        </span>
      )}

      {/* 4. Stok Habis */}
      {isOut && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black tracking-wide bg-slate-900/90 text-rose-300 border border-rose-500/40 uppercase shadow-md backdrop-blur-xs">
          <span>⛔</span>
          <span>Stok Habis</span>
        </span>
      )}
    </div>
  );
};
