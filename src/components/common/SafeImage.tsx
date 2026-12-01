import React, { useState } from 'react';
import { DEFAULT_FALLBACK_IMAGES } from '../../utils/imageUtils';
import { getSmartProductImage } from '../../utils/productImageCatalog';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string;
  alt: string;
  type?: 'product' | 'avatar' | 'logo';
  className?: string;
  fallbackSrc?: string;
  productName?: string;
  productCategory?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  type = 'product',
  className = '',
  fallbackSrc,
  productName,
  productCategory,
  ...rest
}) => {
  const defaultFallback =
    fallbackSrc ||
    (type === 'product'
      ? getSmartProductImage(productName || alt, productCategory)
      : DEFAULT_FALLBACK_IMAGES[type]);
  const normalizedSrc = typeof src === 'string' && src.trim() ? src.trim() : '';
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const resolvedSrc =
    normalizedSrc && failedSrc !== normalizedSrc ? normalizedSrc : defaultFallback;

  const handleError = () => {
    if (normalizedSrc && failedSrc !== normalizedSrc) {
      setFailedSrc(normalizedSrc);
    }
  };

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      onError={handleError}
      className={className}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      {...rest}
    />
  );
};
