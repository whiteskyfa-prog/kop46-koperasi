import React, { useRef } from 'react';
import { Calendar } from 'lucide-react';
import { formatDdMmYyyy } from '../../utils/qrisDefaults';

interface IndonesianDateInputProps {
  value: string;
  min?: string;
  onChange: (newYmd: string) => void;
  className?: string;
  ariaLabel?: string;
}

export const IndonesianDateInput: React.FC<IndonesianDateInputProps> = ({
  value,
  min,
  onChange,
  className = '',
  ariaLabel = 'Pilih Hari & Tanggal Pengambilan',
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const displayValue = formatDdMmYyyy(value);

  const handleOpenPicker = () => {
    const el = inputRef.current;
    if (!el) return;
    try {
      if (typeof el.showPicker === 'function') {
        el.showPicker();
      } else {
        el.focus();
      }
    } catch {
      el.focus();
    }
  };

  return (
    <div className={`relative w-full ${className}`}>
      <input
        ref={inputRef}
        type="date"
        lang="id-ID"
        min={min}
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        onClick={handleOpenPicker}
        className="peer absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
      />
      <div
        aria-hidden="true"
        className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-slate-900 dark:text-white font-bold flex items-center justify-between gap-2 peer-focus:ring-2 peer-focus:ring-amber-500 transition"
      >
        <span className="font-mono tracking-wide">
          {displayValue || 'DD/MM/YYYY'}
        </span>
        <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
      </div>
    </div>
  );
};
