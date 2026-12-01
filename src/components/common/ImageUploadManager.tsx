import React, { useState, useEffect, useRef } from 'react';
import {
  Link as LinkIcon,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  X,
  FileCheck,
  Sparkles,
  ExternalLink,
  Layers,
} from 'lucide-react';
import {
  compressAndResizeImage,
  validateImageUrl,
  formatFileSize,
  DEFAULT_FALLBACK_IMAGES,
} from '../../utils/imageUtils';
import { useApp } from '../../context/AppContext';

export interface ImagePreset {
  label: string;
  url: string;
  description?: string;
}

interface ImageUploadManagerProps {
  value: string;
  onChange: (newValue: string) => void;
  label?: string;
  type?: 'product' | 'avatar' | 'logo';
  helperText?: string;
  aspectRatio?: 'square' | 'video' | 'auto';
  presets?: ImagePreset[];
  required?: boolean;
  fallbackSrc?: string;
}

export const ImageUploadManager: React.FC<ImageUploadManagerProps> = ({
  value,
  onChange,
  label = 'Foto / Gambar',
  type = 'product',
  helperText,
  aspectRatio = 'square',
  presets = [],
  required = false,
  fallbackSrc,
}) => {
  const { addToast } = useApp();
  const [activeMode, setActiveMode] = useState<'url' | 'upload' | 'presets'>(() => {
    if (presets.length > 0 && !value) return 'presets';
    if (value && value.startsWith('data:image/')) return 'upload';
    return 'url';
  });

  const [urlInput, setUrlInput] = useState(value || '');
  const [isTestingUrl, setIsTestingUrl] = useState(false);
  const [urlStatus, setUrlStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');
  const [uploadCompressionInfo, setUploadCompressionInfo] = useState<{
    originalSize: number;
    compressedSize: number;
  } | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [imageLoadError, setImageLoadError] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync internal state with external value changes
  useEffect(() => {
    setUrlInput(value || '');
    if (!value) {
      setUrlStatus('idle');
      setImageLoadError(false);
    }
  }, [value]);

  // Handle URL verification
  const handleTestAndApplyUrl = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setUrlStatus('idle');
      return;
    }

    setIsTestingUrl(true);
    const isValid = await validateImageUrl(trimmed);
    setIsTestingUrl(false);

    if (isValid) {
      setUrlStatus('valid');
      setImageLoadError(false);
      onChange(trimmed);
    } else {
      setUrlStatus('invalid');
      setImageLoadError(true);
      // Still apply to allow user inspection, but with clear fallback
      onChange(trimmed);
    }
  };

  // Handle Local File Upload with Auto-compression to max-width 500px
  const processUploadedFile = async (file: File) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      addToast({
        type: 'warning',
        title: 'Format Berkas Tidak Didukung',
        message: 'Mohon pilih berkas gambar yang valid (PNG, JPG, JPEG, WEBP, atau SVG).',
      });
      return;
    }

    setIsCompressing(true);
    setImageLoadError(false);

    try {
      // Compress & scale to max-width 500px Base64
      const result = await compressAndResizeImage(file, 500, 0.82);
      setUploadCompressionInfo({
        originalSize: result.originalSize,
        compressedSize: result.compressedSize,
      });
      setUrlStatus('valid');
      onChange(result.dataUrl);
      addToast({
        type: 'success',
        title: 'Gambar Berhasil Diunggah & Dikompresi',
        message: `Ukuran dioptimalkan: ${formatFileSize(result.originalSize)} → ${formatFileSize(result.compressedSize)}`,
      });
    } catch (err: any) {
      console.error('Compression error:', err);
      addToast({
        type: 'error',
        title: 'Gagal Memproses Gambar',
        message: err.message || 'Gagal memproses dan mengompresi gambar.',
      });
    } finally {
      setIsCompressing(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processUploadedFile(file);
    }
  };

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processUploadedFile(file);
    }
  };

  // Reset image
  const handleClear = () => {
    onChange('');
    setUrlInput('');
    setUrlStatus('idle');
    setUploadCompressionInfo(null);
    setImageLoadError(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const isBase64 = value?.startsWith('data:image/');
  const currentFallback = fallbackSrc || DEFAULT_FALLBACK_IMAGES[type];

  // Aspect ratio class
  const getAspectRatioClass = () => {
    if (aspectRatio === 'square') return 'aspect-square';
    if (aspectRatio === 'video') return 'aspect-video';
    return 'aspect-square sm:aspect-video';
  };

  return (
    <div className="space-y-3.5">
      {/* Label and Header */}
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
          <ImageIcon className="w-3.5 h-3.5 text-primary" />
          <span>{label}</span>
          {required && <span className="text-rose-500">*</span>}
        </label>
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="text-[11px] font-bold text-rose-500 hover:text-rose-700 dark:hover:text-rose-400 flex items-center gap-1 transition"
            title="Hapus gambar saat ini"
          >
            <X className="w-3.5 h-3.5" />
            <span>Hapus / Ganti Gambar</span>
          </button>
        )}
      </div>

      {/* Main Grid: Controls (Left) + Interactive Live Preview (Right) */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-start">
        {/* Left Column: Dual Input Mode Tabs & Controls (7 or 8 cols) */}
        <div className="sm:col-span-7 lg:col-span-8 space-y-3">
          {/* Dual Input Mode Selector Buttons */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => setActiveMode('url')}
              className={`flex-1 py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                activeMode === 'url'
                  ? 'bg-white dark:bg-slate-700 text-primary shadow-xs font-bold'
                  : 'hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LinkIcon className="w-3.5 h-3.5" />
              <span>URL File Address</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMode('upload')}
              className={`flex-1 py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                activeMode === 'upload'
                  ? 'bg-white dark:bg-slate-700 text-primary shadow-xs font-bold'
                  : 'hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload File Lokal</span>
            </button>

            {presets.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveMode('presets')}
                className={`py-1.5 px-2.5 rounded-lg flex items-center justify-center gap-1.5 transition ${
                  activeMode === 'presets'
                    ? 'bg-white dark:bg-slate-700 text-primary shadow-xs font-bold'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Preset</span>
              </button>
            )}
          </div>

          {/* MODE 1: Input URL / File Address */}
          {activeMode === 'url' && (
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    setUrlStatus('idle');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleTestAndApplyUrl();
                    }
                  }}
                  placeholder="https://domain.com/foto-profil.png atau /assets/avatar.png"
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent outline-hidden transition"
                />

                <button
                  type="button"
                  onClick={handleTestAndApplyUrl}
                  disabled={isTestingUrl || !urlInput.trim()}
                  className="shrink-0 px-3 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-[11px] font-bold shadow-xs transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  {isTestingUrl ? (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <ExternalLink className="w-3.5 h-3.5" />
                  )}
                  <span>Pratinjau / Load URL</span>
                </button>
              </div>

              {/* URL Status Feedback */}
              {urlStatus === 'valid' && (
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Alamat URL gambar valid dan berhasil dimuat.</span>
                </div>
              )}
              {urlStatus === 'invalid' && (
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Gambar tidak dapat dimuat dari URL ini. Menampilkan fallback default.</span>
                </div>
              )}

              <p className="text-[10.5px] text-slate-400">
                Mendukung link gambar langsung (HTTPS) dari Unsplash, CDN, atau path aset lokal.
              </p>
            </div>
          )}

          {/* MODE 2: Upload File Lokal (Drag & Drop + Canvas Auto-compression) */}
          {activeMode === 'upload' && (
            <div className="space-y-2">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`p-5 rounded-2xl border-2 border-dashed text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 ${
                  isDragging
                    ? 'border-primary bg-primary/10 scale-101'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/40 hover:border-primary/60 hover:bg-slate-100/80 dark:hover:bg-slate-800/70'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleFileInputChange}
                  className="hidden"
                />

                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  {isCompressing ? (
                    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5" />
                  )}
                </div>

                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isCompressing
                      ? 'Mengompresi Gambar (Max-Width 500px)...'
                      : 'Drag & Drop Gambar ke Sini atau Klik untuk Memilih'}
                  </div>
                  <div className="text-[10.5px] text-slate-400 mt-0.5">
                    Mendukung PNG, JPG, JPEG, WEBP • Otomatis dikompresi agar hemat LocalStorage
                  </div>
                </div>
              </div>

              {/* Compression Ratio Badge */}
              {uploadCompressionInfo && (
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <FileCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Kompresi Berhasil:</span>
                  </div>
                  <div className="font-mono text-[10.5px]">
                    <span className="line-through text-slate-400 mr-1.5">
                      {formatFileSize(uploadCompressionInfo.originalSize)}
                    </span>
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {formatFileSize(uploadCompressionInfo.compressedSize)}
                    </strong>
                    <span className="ml-1 text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">
                      ({Math.round((1 - uploadCompressionInfo.compressedSize / uploadCompressionInfo.originalSize) * 100)}% hemat)
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MODE 3: Presets (Optional) */}
          {activeMode === 'presets' && presets.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {presets.map((p, idx) => {
                const isSelected = value === p.url;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      onChange(p.url);
                      setUrlInput(p.url);
                      setUrlStatus('valid');
                      setImageLoadError(false);
                    }}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition ${
                      isSelected
                        ? 'border-primary bg-primary/10 shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-white dark:bg-slate-800'
                    }`}
                  >
                    <img
                      src={p.url}
                      alt={p.label}
                      className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                        {p.label}
                      </div>
                      {p.description && (
                        <div className="text-[10px] text-slate-400 truncate">{p.description}</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {helperText && <p className="text-[10.5px] text-slate-400">{helperText}</p>}
        </div>

        {/* Right Column: Interactive Live Preview Box (5 or 4 cols) */}
        <div className="sm:col-span-5 lg:col-span-4 flex flex-col items-center">
          <div className="w-full p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 text-center space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase px-1">
              <span>Preview Gambar</span>
              {value && (
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                  {isBase64 ? 'BASE64' : 'URL LINK'}
                </span>
              )}
            </div>

            {/* Visual Container */}
            <div
              className={`w-full ${getAspectRatioClass()} rounded-xl overflow-hidden relative border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center shadow-xs group`}
            >
              {value && !imageLoadError ? (
                <img
                  src={value}
                  alt="Preview"
                  referrerPolicy="no-referrer"
                  onError={() => setImageLoadError(true)}
                  className="w-full h-full object-cover transition duration-200 group-hover:scale-102"
                />
              ) : fallbackSrc ? (
                <img
                  src={currentFallback}
                  alt="Smart Auto-Match Preview"
                  className="w-full h-full object-cover transition duration-200 group-hover:scale-102"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-slate-50 dark:bg-slate-800/40">
                  <img
                    src={currentFallback}
                    alt="Fallback"
                    className="w-16 h-16 object-contain mb-1 opacity-70"
                  />
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    {imageLoadError ? 'Fallback Default' : 'Belum Ada Gambar'}
                  </span>
                </div>
              )}

              {/* Error overlay badge */}
              {imageLoadError && (
                <div className="absolute inset-x-2 bottom-2 p-1.5 rounded-lg bg-rose-900/90 text-rose-100 text-[9.5px] font-semibold backdrop-blur-xs flex items-center justify-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-rose-300 shrink-0" />
                  <span>URL Rusak • Fallback Aktif</span>
                </div>
              )}
            </div>

            {/* Quick Status Pill */}
            <div className="text-[10px] text-slate-400 truncate">
              {value ? (
                imageLoadError ? (
                  <span className="text-amber-500 font-semibold">Menggunakan Fallback Kop46</span>
                ) : (
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    ✓ Gambar Siap Digunakan
                  </span>
                )
              ) : fallbackSrc ? (
                <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                  ✨ Auto-Match Sesuai Nama Barang
                </span>
              ) : (
                'Gunakan URL atau Upload File'
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
