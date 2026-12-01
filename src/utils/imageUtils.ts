/**
 * Image Utilities: Compression, Fallbacks, and Validation
 * Automatically compresses uploaded image files to max-width 500px Base64
 * to conserve LocalStorage memory and optimize network transmission.
 */

// High-fidelity SVG Fallbacks encoded as clean SVG Data URIs
export const DEFAULT_FALLBACK_IMAGES = {
  product: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%"><rect width="400" height="400" fill="%23f1f5f9"/><rect x="20" y="20" width="360" height="360" rx="24" fill="%23e2e8f0" stroke="%23cbd5e1" stroke-width="4"/><g transform="translate(140, 120)"><rect x="0" y="20" width="120" height="110" rx="16" fill="%236366f1" opacity="0.9"/><path d="M10 20 L60 -15 L110 20 Z" fill="%234f46e5"/><rect x="25" y="45" width="70" height="60" rx="8" fill="%23ffffff" opacity="0.3"/><circle cx="60" cy="75" r="16" fill="%23ffffff"/></g><text x="200" y="295" font-family="system-ui, sans-serif" font-size="20" font-weight="bold" fill="%23475569" text-anchor="middle">KOP46 PRODUK</text><text x="200" y="325" font-family="system-ui, sans-serif" font-size="13" fill="%2394a3b8" text-anchor="middle">SMKN 46 JAKARTA</text></svg>`,

  avatar: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="100%" height="100%"><rect width="300" height="300" fill="%23e0e7ff"/><circle cx="150" cy="115" r="55" fill="%234f46e5"/><path d="M50 260 C50 195 95 180 150 180 C205 180 250 195 250 260 Z" fill="%234338ca"/><circle cx="150" cy="115" r="48" fill="%23c7d2fe"/><path d="M65 260 C65 210 105 195 150 195 C195 195 235 210 235 260 Z" fill="%236366f1"/></svg>`,

  logo: '/assets/kop46-logo.png',
};

/**
 * Compresses an image file down to a maximum width (default 500px)
 * using HTML5 Canvas API and converts it to a compact Base64 JPEG/WebP string.
 */
export const compressAndResizeImage = (
  file: File,
  maxWidth = 500,
  quality = 0.82
): Promise<{ dataUrl: string; originalSize: number; compressedSize: number }> => {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('File yang dipilih bukan merupakan format gambar yang valid.'));
      return;
    }

    const originalSize = file.size;
    const reader = new FileReader();

    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Gagal memproses struktur berkas gambar.'));
      img.onload = () => {
        try {
          let { width, height } = img;

          // Scale down if width exceeds maxWidth
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Tidak dapat menginisialisasi canvas context.'));
            return;
          }

          // Render with smooth scaling
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          // Prefer WebP if supported, fallback to JPEG
          let dataUrl = canvas.toDataURL('image/webp', quality);
          if (!dataUrl.startsWith('data:image/webp')) {
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }

          // Calculate approximate byte size of base64
          const base64Length = dataUrl.length - (dataUrl.indexOf(',') + 1);
          const compressedSize = Math.round((base64Length * 3) / 4);

          resolve({
            dataUrl,
            originalSize,
            compressedSize,
          });
        } catch (err) {
          reject(err);
        }
      };

      img.src = event.target?.result as string;
    };

    reader.readAsDataURL(file);
  });
};

/**
 * Tests whether a URL points to a loadable image.
 */
export const validateImageUrl = (url: string, timeoutMs = 4500): Promise<boolean> => {
  return new Promise((resolve) => {
    if (!url || !url.trim()) {
      resolve(false);
      return;
    }

    // Direct base64 strings are always considered structurally testable
    if (url.startsWith('data:image/')) {
      resolve(true);
      return;
    }

    const timer = setTimeout(() => {
      resolve(false);
    }, timeoutMs);

    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      resolve(true);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
    img.src = url;
  });
};

/**
 * Human-readable byte formatting helper.
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};
