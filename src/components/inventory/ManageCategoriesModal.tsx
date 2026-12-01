import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ProductCategoryItem } from '../../types';
import { safeArray } from '../../utils/safeDataUtils';
import {
  Tag,
  Plus,
  Edit2,
  Trash2,
  Package,
  AlertTriangle,
  CheckCircle2,
  X,
  Sparkles,
  Palette,
  Layers,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';

interface ManageCategoriesModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'list' | 'create' | 'edit';
  initialCategory?: ProductCategoryItem | null;
}

export const PRESET_ICONS = [
  '👔', '🎖️', '📚', '✏️', '🥪',
  '🎒', '💻', '📐', '⚽', '🍪',
  '🥤', '🏷️', '👟', '🧴', '🛠️',
];

export const PRESET_COLORS: { label: string; value: string; bg: string; text: string; border: string }[] = [
  { label: 'Biru (Primary)', value: 'blue', bg: 'bg-blue-50 dark:bg-blue-950/40', text: 'text-blue-700 dark:text-blue-300', border: 'border-blue-200 dark:border-blue-800' },
  { label: 'Emerald (Hijau)', value: 'emerald', bg: 'bg-emerald-50 dark:bg-emerald-950/40', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-200 dark:border-emerald-800' },
  { label: 'Rose (Merah)', value: 'rose', bg: 'bg-rose-50 dark:bg-rose-950/40', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800' },
  { label: 'Kuning (Amber)', value: 'amber', bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800' },
  { label: 'Ungu (Violet)', value: 'purple', bg: 'bg-purple-50 dark:bg-purple-950/40', text: 'text-purple-700 dark:text-purple-300', border: 'border-purple-200 dark:border-purple-800' },
  { label: 'Abu-abu (Slate)', value: 'slate', bg: 'bg-slate-100 dark:bg-slate-800/60', text: 'text-slate-700 dark:text-slate-300', border: 'border-slate-300 dark:border-slate-700' },
  { label: 'Indigo (Formal)', value: 'indigo', bg: 'bg-indigo-50 dark:bg-indigo-950/40', text: 'text-indigo-700 dark:text-indigo-300', border: 'border-indigo-200 dark:border-indigo-800' },
  { label: 'Cyan (Fresh)', value: 'cyan', bg: 'bg-cyan-50 dark:bg-cyan-950/40', text: 'text-cyan-700 dark:text-cyan-300', border: 'border-cyan-200 dark:border-cyan-800' },
];

export const getCategoryColorClasses = (cValue: string) => {
  const found = PRESET_COLORS.find((c) => c.value === cValue);
  return (
    found || {
      label: 'Default',
      value: 'slate',
      bg: 'bg-slate-50 dark:bg-slate-800/40',
      text: 'text-slate-700 dark:text-slate-300',
      border: 'border-slate-200 dark:border-slate-700',
    }
  );
};

export const ManageCategoriesModal: React.FC<ManageCategoriesModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'list',
  initialCategory = null,
}) => {
  const { categories, products, addCategory, updateCategory, deleteCategory } = useApp();

  // Mode: list, create, edit
  const [mode, setMode] = useState<'list' | 'create' | 'edit'>(initialMode);
  const [editingCategory, setEditingCategory] = useState<ProductCategoryItem | null>(initialCategory);

  // Form State
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🏷️');
  const [color, setColor] = useState('blue');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  // Delete Protection Modal State
  const [categoryToDelete, setCategoryToDelete] = useState<ProductCategoryItem | null>(null);
  const [reassignCategoryName, setReassignCategoryName] = useState<string>('');

  React.useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      if (initialMode === 'edit' && initialCategory) {
        setEditingCategory(initialCategory);
        setName(initialCategory.name);
        setIcon(initialCategory.icon || '🏷️');
        setColor(initialCategory.color || 'blue');
        setDescription(initialCategory.description || '');
      } else if (initialMode === 'create') {
        setEditingCategory(null);
        setName('');
        setIcon('🏷️');
        setColor('blue');
        setDescription('');
      } else {
        setEditingCategory(null);
      }
      setFormError('');
      setCategoryToDelete(null);
    }
  }, [isOpen, initialMode, initialCategory]);

  if (!isOpen) return null;

  const safeProducts = safeArray(products);
  const safeCategories = safeArray(categories);

  const countProductsForCategory = (catName: string) => {
    const target = (catName || '').toLowerCase();
    return safeProducts.filter((p) => (p?.category ?? '').toLowerCase() === target).length;
  };

  const handleOpenCreate = () => {
    setName('');
    setIcon('🏷️');
    setColor('blue');
    setDescription('');
    setFormError('');
    setEditingCategory(null);
    setMode('create');
  };

  const handleOpenEdit = (cat: ProductCategoryItem) => {
    setEditingCategory(cat);
    setName(cat.name);
    setIcon(cat.icon || '🏷️');
    setColor(cat.color || 'blue');
    setDescription(cat.description || '');
    setFormError('');
    setMode('edit');
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Nama kategori wajib diisi.');
      return;
    }

    // Check duplicate name
    const isDuplicate = safeCategories.some(
      (c) =>
        (c?.name ?? '').toLowerCase() === trimmedName.toLowerCase() &&
        (mode === 'create' || c?.id !== editingCategory?.id)
    );
    if (isDuplicate) {
      setFormError('Kategori dengan nama ini sudah ada.');
      return;
    }

    if (mode === 'create') {
      addCategory({
        name: trimmedName,
        icon,
        color,
        description: description.trim(),
      });
    } else if (mode === 'edit' && editingCategory) {
      updateCategory(editingCategory.id, {
        name: trimmedName,
        icon,
        color,
        description: description.trim(),
      });
    }

    setMode('list');
    setEditingCategory(null);
  };

  const handleConfirmDelete = () => {
    if (!categoryToDelete) return;
    const attachedCount = countProductsForCategory(categoryToDelete.name);

    if (attachedCount > 0 && !reassignCategoryName) {
      // Must select a fallback category
      return;
    }

    deleteCategory(categoryToDelete.id, attachedCount > 0 ? reassignCategoryName : undefined);
    setCategoryToDelete(null);
    setReassignCategoryName('');
  };

  const getColorClasses = (cValue: string) => {
    const found = PRESET_COLORS.find((c) => c.value === cValue);
    return (
      found || {
        bg: 'bg-slate-50 dark:bg-slate-800/40',
        text: 'text-slate-700 dark:text-slate-300',
        border: 'border-slate-200 dark:border-slate-700',
      }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Master Kategori Produk Koperasi</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                  {safeCategories.length} Kategori
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kelola kategori barang untuk sinkronisasi POS Kasir, Katalog Pembeli, dan Filter Inventaris.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {mode === 'list' ? (
            <>
              {/* Header Action Bar */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Daftar Kategori Aktif
                  </h3>
                  <p className="text-xs text-slate-400">
                    Klik edit untuk mengubah nama/ikon atau tambah kategori baru.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-2 shadow-xs transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Kategori Baru</span>
                </button>
              </div>

              {/* Categories Grid Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {safeCategories.map((cat) => {
                  const productCount = countProductsForCategory(cat.name);
                  const colorStyle = getColorClasses(cat.color);

                  return (
                    <div
                      key={cat.id}
                      className={`p-4 rounded-2xl border transition-all ${colorStyle.bg} ${colorStyle.border} flex flex-col justify-between shadow-xs hover:shadow-md`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="text-3xl select-none p-2 rounded-xl bg-white/70 dark:bg-slate-800/70 shadow-xs border border-black/5 dark:border-white/5" role="img" aria-label={cat.name}>
                              {cat.icon || '🏷️'}
                            </span>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                  {cat.name}
                                </h4>
                                <span className={`text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full border ${colorStyle.bg} ${colorStyle.border} ${colorStyle.text}`}>
                                  {cat.color}
                                </span>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1.5 mt-1 text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 ${colorStyle.text}`}
                              >
                                <Package className="w-3 h-3" />
                                <span>{productCount} Barang Terdaftar</span>
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(cat)}
                              className="px-2.5 py-1.5 rounded-xl bg-white/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold text-xs flex items-center gap-1 transition shadow-xs active:scale-95"
                              title="Edit Kategori"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCategoryToDelete(cat);
                                const otherCat = safeCategories.find((c) => c.id !== cat.id);
                                setReassignCategoryName(otherCat ? otherCat.name : '');
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-white/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 font-semibold text-xs flex items-center gap-1 transition shadow-xs active:scale-95"
                              title="Hapus Kategori"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Hapus</span>
                            </button>
                          </div>
                        </div>

                        {cat.description && (
                          <p className="mt-3 text-xs text-slate-600 dark:text-slate-300/90 line-clamp-2 bg-white/50 dark:bg-slate-900/40 p-2.5 rounded-xl border border-black/5 dark:border-white/5">
                            {cat.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <Package className="w-3.5 h-3.5" />
                          <span>Katalog Sinkron</span>
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">ID: {cat.id}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* Create / Edit Form */
            <form onSubmit={handleSaveForm} className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{icon}</span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {mode === 'create' ? 'Tambah Kategori Produk Baru' : `Edit Kategori: ${editingCategory?.name}`}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Isi rincian nama, simbol visual, warna badge tema, dan deskripsi kategori.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMode('list')}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Kembali ke Daftar
                </button>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Input Nama Kategori */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Nama Kategori <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFormError('');
                  }}
                  placeholder="Ketik nama kategori (contoh: Perlengkapan Olahraga, Snack & Minuman)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              {/* Preset Icon Selection */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Pilihan Ikon Visual
                </label>
                <div className="flex flex-wrap gap-2 items-center">
                  {PRESET_ICONS.map((pIcon) => (
                    <button
                      key={pIcon}
                      type="button"
                      onClick={() => setIcon(pIcon)}
                      className={`w-10 h-10 rounded-xl text-lg flex items-center justify-center transition border ${
                        icon === pIcon
                          ? 'bg-primary/10 border-primary scale-110 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/60'
                      }`}
                    >
                      {pIcon}
                    </button>
                  ))}
                  {/* Custom emoji input */}
                  <input
                    type="text"
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    placeholder="👔"
                    maxLength={4}
                    className="w-16 h-10 text-center text-sm font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary/40"
                    title="Ketik emoji khusus jika diinginkan"
                  />
                </div>
              </div>

              {/* Preset Color Selection */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Warna Tema Badge
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PRESET_COLORS.map((pColor) => {
                    const isSelected = color === pColor.value;
                    return (
                      <button
                        key={pColor.value}
                        type="button"
                        onClick={() => setColor(pColor.value)}
                        className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition ${pColor.bg} ${pColor.border} ${pColor.text} ${
                          isSelected ? 'ring-2 ring-primary ring-offset-1 dark:ring-offset-slate-900' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        <div
                          className={`w-3.5 h-3.5 rounded-full border ${
                            isSelected ? 'bg-current border-white' : 'border-current'
                          }`}
                        />
                        <span>{pColor.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Deskripsi Kategori */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Deskripsi Singkat / Contoh Produk
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ketik contoh barang dalam kategori ini (contoh: Batik 46, Baju OSIS, Wearpack)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              {/* Live Preview */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Preview Tampilan Badge Kategori:
                </span>
                <div className="flex items-center gap-3">
                  <div className={`px-3 py-1.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 ${getColorClasses(color).bg} ${getColorClasses(color).border} ${getColorClasses(color).text}`}>
                    <span>{icon}</span>
                    <span>{name || 'Nama Kategori'}</span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {description || 'Deskripsi singkat kategori produk'}
                  </span>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setMode('list')}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{mode === 'create' ? 'Simpan Kategori Baru' : 'Simpan Perubahan'}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Perubahan kategori otomatis sinkron ke seluruh filter POS Kasir dan Katalog Siswa.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold transition"
          >
            Tutup
          </button>
        </div>
      </div>

      {/* MODAL PROTEKSI HAPUS KATEGORI */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Konfirmasi Hapus Kategori
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Anda akan menghapus kategori <span className="font-bold text-slate-900 dark:text-white">"{categoryToDelete.name}"</span>.
                </p>
              </div>
            </div>

            {countProductsForCategory(categoryToDelete.name) > 0 ? (
              <div className="space-y-3 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Kategori ini masih digunakan oleh {countProductsForCategory(categoryToDelete.name)} produk!</span>
                </div>
                <p className="text-xs text-amber-700 dark:text-amber-300/90 leading-relaxed">
                  Pindahkan produk ke kategori lain sebelum menghapus atau pilih kategori tujuan di bawah ini agar data produk tetap utuh dan terhubung:
                </p>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Alihkan Produk ke Kategori:
                  </label>
                  <select
                    value={reassignCategoryName}
                    onChange={(e) => setReassignCategoryName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {safeCategories
                      .filter((c) => c.id !== categoryToDelete.id)
                      .map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.icon} {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400">
                Kategori ini tidak memiliki produk terikat. Anda dapat menghapusnya dengan aman.
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus & Terapkan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
