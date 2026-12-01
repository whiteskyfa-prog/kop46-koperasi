import React, { useState } from 'react';
import { useApp, INITIAL_PRODUCTS, CURRENT_DB_VERSION } from '../context/AppContext';
import { Product, ProductCategory, ProductCategoryItem } from '../types';
import {
  Package,
  Search,
  Plus,
  Edit,
  Edit2,
  Trash2,
  AlertTriangle,
  ArrowUpDown,
  Filter,
  CheckCircle2,
  X,
  PlusCircle,
  Sparkles,
  UploadCloud,
  Download,
  FileSpreadsheet,
  FileCode,
  Tag,
  Layers,
  RotateCcw,
  RefreshCw,
  Zap,
  Palette,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { Pagination } from '../components/common/Pagination';
import { DataImportModal } from '../components/common/DataImportModal';
import { DataExportModal } from '../components/common/DataExportModal';
import {
  ManageCategoriesModal,
  PRESET_ICONS,
  PRESET_COLORS,
  getCategoryColorClasses,
} from '../components/inventory/ManageCategoriesModal';
import { downloadProductTemplate } from '../utils/exportImportUtils';
import { ImageUploadManager } from '../components/common/ImageUploadManager';
import { SafeImage } from '../components/common/SafeImage';
import { SEED_PRODUCT_IMAGES, getSmartProductImage } from '../utils/productImageCatalog';
import {
  formatCurrency,
  preventNegativeNumberKeyDown,
  runWithCooldown,
  safeArray,
  safeNonNegativeNumber,
  safeStorageSet,
} from '../utils/safeDataUtils';

export const InventoryPage: React.FC = () => {
  const {
    products,
    categories: appCategories,
    addProduct,
    updateProduct,
    deleteProduct,
    deleteProductsBatch,
    restoreProducts,
    resetDefaultCatalog,
    adjustStock,
    addCategory,
    updateCategory,
    deleteCategory,
    addToast,
  } = useApp();

  // Tab Utama: 'products' (Daftar Produk & Stok) atau 'categories' (Kelola Kategori)
  const [activeMainTab, setActiveMainTab] = useState<'products' | 'categories'>('products');

  // Search & Filter State untuk Produk
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');

  // Search State untuk Kategori
  const [categorySearchQuery, setCategorySearchQuery] = useState('');

  // Pagination State (10 item per halaman)
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  // Checkbox multi-select state untuk produk
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  // Modals state untuk produk
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [restockModalItem, setRestockModalItem] = useState<Product | null>(null);
  const [restockAmount, setRestockAmount] = useState<number>(20);
  const [restockReason, setRestockReason] = useState('Penerimaan Faktur Supplier Baru');

  // Import / Export, Reset & Legacy Category Modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showResetCatalogModal, setShowResetCatalogModal] = useState(false);

  // Delete & Anti-Double Submit Modals State untuk Produk
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isBatchDeleteModalOpen, setIsBatchDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [isRestocking, setIsRestocking] = useState(false);
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  // Category CRUD Modals State
  const [showCategoryFormModal, setShowCategoryFormModal] = useState(false);
  const [categoryFormMode, setCategoryFormMode] = useState<'create' | 'edit'>('create');
  const [categoryToEdit, setCategoryToEdit] = useState<ProductCategoryItem | null>(null);

  // Form inputs untuk Kategori
  const [catNameInput, setCatNameInput] = useState('');
  const [catDescInput, setCatDescInput] = useState('');
  const [catIconInput, setCatIconInput] = useState('👔');
  const [catColorInput, setCatColorInput] = useState('blue');
  const [catFormError, setCatFormError] = useState('');

  // Category Delete Protection Modal
  const [categoryToDelete, setCategoryToDelete] = useState<ProductCategoryItem | null>(null);
  const [reassignCategoryTarget, setReassignCategoryTarget] = useState<string>('');

  const safeProducts = safeArray<Product>(products);
  const safeCategories = safeArray<ProductCategoryItem>(appCategories);

  // Form State
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    category: safeCategories[0]?.name || 'Seragam & Wearpack',
    buyPrice: 3000,
    sellPrice: 4500,
    stock: 50,
    minStock: 15,
    imageUrl: '',
    description: '',
    barcode: '',
  });

  const categories = ['All', ...safeCategories.map((c) => c.name)];

  const filteredProducts = safeProducts.filter((p) => {
    const matchesCat = selectedCategory === 'All' || p?.category === selectedCategory;
    const matchesSearch =
      (p?.name ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p?.sku ?? '').toLowerCase().includes(searchQuery.toLowerCase());

    let matchesStock = true;
    if (stockFilter === 'low') matchesStock = (p?.stock ?? 0) <= (p?.minStock ?? 0) && (p?.stock ?? 0) > 0;
    if (stockFilter === 'out') matchesStock = (p?.stock ?? 0) <= 0;

    return matchesCat && matchesSearch && matchesStock;
  });

  // Paginated products (10 per page)
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * PAGE_SIZE;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + PAGE_SIZE);

  // Checkbox select all for CURRENT PAGE only
  const isAllCurrentPageSelected =
    paginatedProducts.length > 0 &&
    paginatedProducts.every((p) => selectedProductIds.includes(p.id));
  const isSomeCurrentPageSelected =
    paginatedProducts.some((p) => selectedProductIds.includes(p.id)) && !isAllCurrentPageSelected;

  const handleToggleSelectAll = () => {
    const pageIds = paginatedProducts.map((p) => p.id);
    if (isAllCurrentPageSelected) {
      setSelectedProductIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedProductIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormData({
      sku: `KOP-${Math.floor(1000 + Math.random() * 9000)}`,
      name: '',
      category: appCategories[0]?.name || 'Seragam & Wearpack',
      buyPrice: 5000,
      sellPrice: 7000,
      stock: 30,
      minStock: 10,
      imageUrl: '',
      description: '',
      barcode: `899${Math.floor(1000000 + Math.random() * 9000000)}`,
    });
    setShowProductModal(true);
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setFormData({
      sku: p.sku,
      name: p.name,
      category: p.category,
      buyPrice: p.buyPrice,
      sellPrice: p.sellPrice,
      stock: p.stock,
      minStock: p.minStock,
      imageUrl: p.imageUrl,
      description: p.description,
      barcode: p.barcode || '',
    });
    setShowProductModal(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formData.name.trim();
    const cleanSku = formData.sku.trim();
    if (!cleanName || !cleanSku || isSavingProduct) return;

    if (
      formData.buyPrice < 0 ||
      formData.sellPrice <= 0 ||
      formData.stock < 0 ||
      formData.minStock < 0
    ) {
      return;
    }

    await runWithCooldown(setIsSavingProduct, async () => {
      const payload = {
        ...formData,
        name: cleanName,
        sku: cleanSku,
        imageUrl:
          formData.imageUrl.trim() ||
          getSmartProductImage(cleanName, formData.category),
        buyPrice: safeNonNegativeNumber(formData.buyPrice, 0),
        sellPrice: safeNonNegativeNumber(formData.sellPrice, 0),
        stock: safeNonNegativeNumber(formData.stock, 0),
        minStock: safeNonNegativeNumber(formData.minStock, 0),
      };

      if (editingProduct) {
        updateProduct(editingProduct.id, payload);
      } else {
        addProduct(payload);
      }
      setShowProductModal(false);
    }, 550);
  };

  const handleDoRestock = async () => {
    if (!restockModalItem || restockAmount <= 0 || isRestocking) return;
    await runWithCooldown(setIsRestocking, async () => {
      adjustStock(restockModalItem.id, safeNonNegativeNumber(restockAmount, 0), restockReason);
      setRestockModalItem(null);
    }, 550);
  };

  // Filtered categories untuk Tab Kelola Kategori
  const filteredCategories = safeCategories.filter((c) => {
    const q = categorySearchQuery.toLowerCase();
    return (
      (c?.name ?? '').toLowerCase().includes(q) ||
      (c?.description && c.description.toLowerCase().includes(q))
    );
  });

  // Handlers untuk CRUD Kategori
  const handleOpenAddCategory = () => {
    setCategoryFormMode('create');
    setCategoryToEdit(null);
    setCatNameInput('');
    setCatDescInput('');
    setCatIconInput('👔');
    setCatColorInput('blue');
    setCatFormError('');
    setShowCategoryFormModal(true);
  };

  const handleOpenEditCategory = (cat: ProductCategoryItem) => {
    setCategoryFormMode('edit');
    setCategoryToEdit(cat);
    setCatNameInput(cat.name);
    setCatDescInput(cat.description || '');
    setCatIconInput(cat.icon || '🏷️');
    setCatColorInput(cat.color || 'blue');
    setCatFormError('');
    setShowCategoryFormModal(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingCategory) return;
    const trimmedName = catNameInput.trim();
    if (!trimmedName) {
      setCatFormError('Nama kategori wajib diisi!');
      return;
    }

    // Cek duplikasi nama kategori
    const isDuplicate = safeCategories.some(
      (c) => (c?.name ?? '').toLowerCase() === trimmedName.toLowerCase() && c.id !== categoryToEdit?.id
    );
    if (isDuplicate) {
      setCatFormError(`Kategori dengan nama "${trimmedName}" sudah ada! Gunakan nama unik lain.`);
      return;
    }

    await runWithCooldown(setIsSavingCategory, async () => {
      if (categoryFormMode === 'create') {
        addCategory({
          name: trimmedName,
          icon: catIconInput || '🏷️',
          color: catColorInput || 'blue',
          description: catDescInput.trim(),
        });
      } else if (categoryToEdit) {
        updateCategory(categoryToEdit.id, {
          name: trimmedName,
          icon: catIconInput || '🏷️',
          color: catColorInput || 'blue',
          description: catDescInput.trim(),
        });
      }

      setShowCategoryFormModal(false);
    }, 550);
  };

  const handleOpenDeleteCategory = (cat: ProductCategoryItem) => {
    setCategoryToDelete(cat);
    const otherCats = safeCategories.filter((c) => c.id !== cat.id);
    setReassignCategoryTarget(otherCats[0]?.name || '');
  };

  const handleConfirmDeleteCategory = async () => {
    if (!categoryToDelete || isDeleting) return;
    const attachedCount = safeProducts.filter(
      (p) => (p?.category ?? '').toLowerCase() === (categoryToDelete.name ?? '').toLowerCase()
    ).length;

    if (attachedCount > 0 && !reassignCategoryTarget) {
      addToast({
        type: 'warning',
        title: 'Pilih Kategori Pemindahan',
        message: 'Pilih kategori tujuan pemindahan produk terlebih dahulu!',
      });
      return;
    }

    await runWithCooldown(setIsDeleting, async () => {
      if (attachedCount > 0) {
        deleteCategory(categoryToDelete.id, reassignCategoryTarget);
      } else {
        deleteCategory(categoryToDelete.id);
      }
      setCategoryToDelete(null);
    }, 550);
  };

  const handleForceRecoverDefault = () => {
    safeStorageSet('kop46_inventory_db', INITIAL_PRODUCTS);
    safeStorageSet('kop46_products', INITIAL_PRODUCTS);
    try {
      window.localStorage.setItem('kop46_db_version', CURRENT_DB_VERSION);
    } catch (e) {
      console.error(e);
    }
    window.location.reload();
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>
              {activeMainTab === 'products'
                ? 'Manajemen Inventaris & Stok Barang'
                : 'Master List Kategori Produk'}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {activeMainTab === 'products'
              ? 'Pantau persediaan, harga pokok pembelian (HPP), harga jual, dan kelola restock otomatis.'
              : 'Kelola klasifikasi kategori, ikon, tema warna, dan sinkronisasi otomatis ke POS Kasir serta Katalog Pembeli.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeMainTab === 'products' ? (
            <>
              {/* Unduh Template Link */}
              <button
                type="button"
                onClick={() => downloadProductTemplate('xlsx')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition active:scale-95 shrink-0"
                title="Unduh format kolom template Excel untuk impor produk"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-primary" />
                <span>Unduh Template Excel</span>
              </button>

              {/* Tombol Impor Produk (.xlsx) */}
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-xs transition active:scale-95 shrink-0"
              >
                <UploadCloud className="w-4 h-4 text-primary" />
                <span>Impor Produk (.xlsx)</span>
              </button>

              {/* Tombol Ekspor Data Inventaris */}
              <button
                type="button"
                onClick={() => setShowExportModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-xs transition active:scale-95 shrink-0"
              >
                <Download className="w-4 h-4 text-emerald-600" />
                <span>Ekspor Data</span>
              </button>

              {/* Tombol Emergency Force Recover 18 Barang Default */}
              <button
                type="button"
                onClick={handleForceRecoverDefault}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-linear-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-xs shadow-md shadow-amber-500/30 transition active:scale-95 shrink-0 animate-pulse hover:animate-none border border-amber-400"
                title="Paksa pulihkan seluruh 18+ barang bawaan default KOP46 dan timpa LocalStorage sekarang"
              >
                <Zap className="w-4 h-4 fill-white text-white" />
                <span>⚡ PAKSA RECOVER 18 BARANG</span>
              </button>

              {/* Tombol Reset Data Katalog Default */}
              <button
                type="button"
                onClick={() => setShowResetCatalogModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/80 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 font-bold text-xs shadow-xs transition active:scale-95 shrink-0"
                title="Muat ulang seluruh barang bawaan default KOP46"
              >
                <RotateCcw className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>🔄 Reset Katalog</span>
              </button>

              {/* Tambah Produk Baru */}
              <button
                onClick={handleOpenAdd}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-xs sm:text-sm shadow-primary active:scale-95 transition-all duration-200 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Produk Baru</span>
              </button>
            </>
          ) : (
            <>
              {/* Tombol Beralih ke Produk */}
              <button
                type="button"
                onClick={() => setActiveMainTab('products')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition active:scale-95 shrink-0"
              >
                <Package className="w-4 h-4 text-primary" />
                <span>Kembali ke Daftar Produk ({products.length})</span>
              </button>

              {/* Tambah Kategori Baru */}
              <button
                type="button"
                onClick={handleOpenAddCategory}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-xs sm:text-sm shadow-primary active:scale-95 transition-all duration-200 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Kategori Baru</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Tab Switcher Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveMainTab('products')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-200 ${
            activeMainTab === 'products'
              ? 'bg-primary text-white shadow-md shadow-primary/25'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Daftar Produk & Stok</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeMainTab === 'products'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {products.length} Barang
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('categories')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-200 ${
            activeMainTab === 'categories'
              ? 'bg-primary text-white shadow-md shadow-primary/25'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Tag className="w-4 h-4" />
          <span>Kelola Kategori Produk</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeMainTab === 'categories'
                ? 'bg-white/20 text-white'
                : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
            }`}
          >
            {appCategories.length} Kategori
          </span>
        </button>
      </div>

      {/* TAB 1: DAFTAR PRODUK & STOK */}
      {activeMainTab === 'products' && (
        <>
          {/* Filters & Search toolbar */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari nama barang, kode SKU, atau kategori..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Category filter */}
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
          >
            <option value="All">Semua Kategori ({safeProducts.length})</option>
            {appCategories.map((c) => {
              const count = safeProducts.filter(
                (p) => (p?.category ?? '').toLowerCase() === (c?.name ?? '').toLowerCase()
              ).length;
              return (
                <option key={c.id} value={c.name}>
                  {c.icon} {c.name} ({count})
                </option>
              );
            })}
          </select>

          {/* Stock filter */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
            <button
              onClick={() => {
                setStockFilter('all');
                setCurrentPage(1);
              }}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                stockFilter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold'
                  : 'text-slate-500'
              }`}
            >
              Semua ({products.length})
            </button>
            <button
              onClick={() => {
                setStockFilter('low');
                setCurrentPage(1);
              }}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                stockFilter === 'low'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs font-bold'
                  : 'text-slate-500'
              }`}
            >
              Menipis ({products.filter((p) => p.stock <= p.minStock && p.stock > 0).length})
            </button>
            <button
              onClick={() => {
                setStockFilter('out');
                setCurrentPage(1);
              }}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                stockFilter === 'out'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs font-bold'
                  : 'text-slate-500'
              }`}
            >
              Habis ({products.filter((p) => p.stock <= 0).length})
            </button>
          </div>

          {/* View Mode Toggle (Table vs Card for Mobile) */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`touch-target px-2.5 py-1 rounded-lg font-bold transition flex items-center gap-1.5 ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-primary shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
              title="Tampilan Tabel Standar"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Tabel</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('card')}
              className={`touch-target px-2.5 py-1 rounded-lg font-bold transition flex items-center gap-1.5 ${
                viewMode === 'card'
                  ? 'bg-white dark:bg-slate-900 text-primary shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
              title="Tampilan Kartu Ringkas (Optimal untuk Layar HP)"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Kartu</span>
            </button>
          </div>
        </div>
      </div>

      {/* Alert banner if products count is lower than default */}
      {products.length < 18 && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-200 dark:bg-amber-900 text-amber-700 dark:text-amber-200 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Terdeteksi Hanya {products.length} Barang di Database (Stok Bawaan: 18+ Barang)
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Apakah barang bawaan terhapus oleh pengujian sebelumnya? Klik tombol pulihkan untuk mengembalikan seluruh katalog ke versi default.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleForceRecoverDefault}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs shadow-md shadow-amber-500/30 transition active:scale-95 whitespace-nowrap shrink-0"
          >
            <Zap className="w-4 h-4 fill-white text-white" />
            <span>⚡ PAKSA RECOVER 18 BARANG DEFAULT</span>
          </button>
        </div>
      )}

      {/* Main Content (Table or Card View) */}
      <div className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        {viewMode === 'card' ? (
          /* Card View Grid (Optimal for Mobile / HP) */
          <div className="space-y-4">
            {/* Mobile Select-All Toolbar */}
            <div className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 text-xs">
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isAllCurrentPageSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = isSomeCurrentPageSelected;
                  }}
                  onChange={handleToggleSelectAll}
                  className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 dark:border-slate-700 cursor-pointer"
                />
                <span>Pilih Semua di Halaman Ini ({paginatedProducts.length})</span>
              </label>

              {selectedProductIds.length > 0 && (
                <span className="text-xs font-bold text-primary font-mono">
                  {selectedProductIds.length} Terpilih
                </span>
              )}
            </div>

            {paginatedProducts.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                Tidak ada produk yang sesuai dengan kriteria filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {paginatedProducts.map((p) => {
                  const buyP = safeNonNegativeNumber(p?.buyPrice, 0);
                  const sellP = safeNonNegativeNumber(p?.sellPrice, 0);
                  const stockVal = safeNonNegativeNumber(p?.stock, 0);
                  const minStockVal = safeNonNegativeNumber(p?.minStock, 0);
                  const margin = sellP - buyP;
                  const marginPercent = buyP > 0 ? Math.round((margin / buyP) * 100) : 0;
                  const isOut = stockVal <= 0;
                  const isLow = stockVal > 0 && stockVal <= minStockVal;
                  const isChecked = selectedProductIds.includes(p.id);

                  return (
                    <div
                      key={p.id}
                      className={`w-full min-w-0 p-4 rounded-2xl border transition-all duration-200 flex flex-col justify-between ${
                        isChecked
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 shadow-xs'
                          : 'bg-white dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/80 hover:shadow-md'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2.5 mb-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                setSelectedProductIds((prev) =>
                                  prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                                );
                              }}
                              className="w-5 h-5 rounded text-primary focus:ring-primary border-slate-300 dark:border-slate-600 cursor-pointer shrink-0"
                            />
                            <SafeImage
                              src={p.imageUrl}
                              alt={p.name}
                              type="product"
                              productName={p.name}
                              productCategory={p.category}
                              className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                            />
                            <div className="min-w-0">
                              <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                                {p.name}
                              </h4>
                              <p className="text-[10px] text-slate-400 font-mono truncate">{p.sku}</p>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 shrink-0 max-w-[100px] truncate">
                            {p.category}
                          </span>
                        </div>

                        {/* Pricing details */}
                        <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700 text-[11px] my-2">
                          <div>
                            <span className="text-slate-400 text-[10px] block">Harga Beli:</span>
                            <span className="font-medium text-slate-600 dark:text-slate-300">
                              Rp {formatCurrency(buyP)}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[10px] block">Harga Jual:</span>
                            <span className="font-extrabold text-primary">
                              Rp {formatCurrency(sellP)}
                            </span>
                          </div>
                        </div>

                        {/* Stock & Margin */}
                        <div className="flex items-center justify-between text-xs py-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-400">Stok:</span>
                            {isOut ? (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-200">
                                HABIS (0)
                              </span>
                            ) : isLow ? (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300">
                                Sisa {stockVal} {p.unit}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200">
                                {stockVal} {p.unit}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            +{marginPercent}% (+Rp {formatCurrency(margin)})
                          </span>
                        </div>
                      </div>

                      {/* Action Buttons with touch-target friendly size */}
                      <div className="flex items-center gap-2 pt-3 mt-2 border-t border-slate-100 dark:border-slate-700/80">
                        <button
                          onClick={() => {
                            setRestockModalItem(p);
                            setRestockAmount(20);
                          }}
                          className="touch-target flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-xs font-bold transition flex items-center justify-center gap-1 active:scale-95"
                          title="Sesuaikan atau Tambah Stok"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-primary" />
                          <span>Restok</span>
                        </button>
                        <button
                          onClick={() => handleOpenEdit(p)}
                          className="touch-target flex-1 py-2 px-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-primary transition flex items-center justify-center gap-1 active:scale-95"
                          title="Edit Produk"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => setProductToDelete(p)}
                          className="touch-target p-2 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-transparent hover:border-rose-200 dark:hover:border-rose-800 transition active:scale-95 flex items-center justify-center"
                          title="Hapus Produk"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Table View */
          <div className="overflow-x-auto w-full custom-scrollbar">
            <table className="w-full text-left text-xs min-w-[700px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
              <th className="pb-3 font-bold w-10 text-center">
                <input
                  type="checkbox"
                  checked={isAllCurrentPageSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = isSomeCurrentPageSelected;
                  }}
                  onChange={handleToggleSelectAll}
                  className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 dark:border-slate-700 cursor-pointer"
                  title={isAllCurrentPageSelected ? 'Batalkan Pilihan Halaman Ini' : 'Pilih Semua di Halaman Ini'}
                />
              </th>
              <th className="pb-3 font-bold">Produk & SKU</th>
              <th className="pb-3 font-bold">Kategori</th>
              <th className="pb-3 font-bold text-right">Harga Beli</th>
              <th className="pb-3 font-bold text-right">Harga Jual</th>
              <th className="pb-3 font-bold text-right">Margin / Unit</th>
              <th className="pb-3 font-bold text-center">Status Stok</th>
              <th className="pb-3 font-bold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {paginatedProducts.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center">
                  <div className="max-w-md mx-auto space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center mx-auto">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      Tidak ada produk yang ditampilkan
                    </p>
                    <p className="text-xs text-slate-500">
                      Jika inventaris kosong atau barang bawaan terhapus, Anda dapat langsung mengembalikan seluruh 18+ produk bawaan SMKN 46 sekarang.
                    </p>
                    <button
                      type="button"
                      onClick={handleForceRecoverDefault}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md shadow-amber-500/25 transition active:scale-95"
                    >
                      <Zap className="w-4 h-4 fill-white text-white" />
                      <span>⚡ PAKSA RECOVER 18 BARANG DEFAULT</span>
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedProducts.map((p) => {
              const buyP = safeNonNegativeNumber(p?.buyPrice, 0);
              const sellP = safeNonNegativeNumber(p?.sellPrice, 0);
              const stockVal = safeNonNegativeNumber(p?.stock, 0);
              const minStockVal = safeNonNegativeNumber(p?.minStock, 0);
              const margin = sellP - buyP;
              const marginPercent = buyP > 0 ? Math.round((margin / buyP) * 100) : 0;
              const isOut = stockVal <= 0;
              const isLow = stockVal > 0 && stockVal <= minStockVal;
              const isChecked = selectedProductIds.includes(p.id);

              return (
                <tr
                  key={p.id}
                  className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition ${
                    isChecked ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : ''
                  }`}
                >
                  <td className="py-3 px-2 text-center w-10">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {
                        setSelectedProductIds((prev) =>
                          prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                        );
                      }}
                      className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 dark:border-slate-700 cursor-pointer"
                    />
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={p.imageUrl}
                        alt={p.name}
                        type="product"
                        productName={p.name}
                        productCategory={p.category}
                        className="w-10 h-10 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate max-w-[220px]">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">{p.sku}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {p.category}
                    </span>
                  </td>
                  <td className="py-3 text-right font-medium text-slate-500">
                    Rp {formatCurrency(buyP)}
                  </td>
                  <td className="py-3 text-right font-bold text-slate-900 dark:text-white">
                    Rp {formatCurrency(sellP)}
                  </td>
                  <td className="py-3 text-right">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      +Rp {formatCurrency(margin)}
                    </span>
                    <span className="text-[10px] text-slate-400 ml-1">({marginPercent}%)</span>
                  </td>
                  <td className="py-3 text-center">
                    <div className="inline-flex flex-col items-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isOut
                            ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                            : isLow
                            ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                            : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                        }`}
                      >
                        {isOut ? 'Habis (0)' : isLow ? `Menipis (${stockVal})` : `Aman (${stockVal})`}
                      </span>
                      <span className="text-[9px] text-slate-400 mt-0.5">Min: {minStockVal}</span>
                    </div>
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => {
                          setRestockModalItem(p);
                          setRestockAmount(20);
                        }}
                        className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 font-bold text-[10px] transition"
                        title="Tambah Stok Cepat"
                      >
                        + Restock
                      </button>
                      <button
                        onClick={() => handleOpenEdit(p)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950 transition"
                        title="Edit Produk"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setProductToDelete(p)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 transition"
                        title="Hapus Produk"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            }))}
          </tbody>
        </table>
      </div>
    )}

        {/* Pagination Footer */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-4">
          <Pagination
            currentPage={safeCurrentPage}
            totalItems={filteredProducts.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
            itemLabel="produk"
          />
        </div>
      </div>

          {/* FLOATING BULK ACTION BAR UNTUK PRODUK */}
          {selectedProductIds.length > 0 && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.5rem)] flex items-center gap-2 sm:gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-slate-900/95 dark:bg-slate-800/95 text-white shadow-2xl backdrop-blur-md border border-slate-700 animate-in slide-in-from-bottom-5 duration-200">
              <div className="flex items-center gap-2 pr-2 sm:pr-3 border-r border-slate-700 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-bold font-mono whitespace-nowrap">
                  {selectedProductIds.length} Produk
                </span>
              </div>

              <button
                onClick={() => setSelectedProductIds([])}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition shrink-0"
              >
                Batal
              </button>

              <button
                onClick={() => setIsBatchDeleteModalOpen(true)}
                className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition active:scale-95 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Terpilih</span>
              </button>
            </div>
          )}
        </>
      )}

      {/* TAB 2: MASTER LIST KATEGORI PRODUK */}
      {activeMainTab === 'categories' && (
        <div className="space-y-5 animate-in fade-in duration-200">
          {/* Header & Category Action Bar */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
            {/* Search Kategori */}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={categorySearchQuery}
                onChange={(e) => setCategorySearchQuery(e.target.value)}
                placeholder="Cari nama kategori atau deskripsi produk..."
                className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Menampilkan {filteredCategories.length} dari {appCategories.length} Kategori
              </span>
            </div>
          </div>

          {/* Stat Info Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Tag className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-400">Total Kategori Aktif</p>
                <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {appCategories.length} <span className="text-xs font-normal text-slate-400">Klasifikasi</span>
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-400">Total Barang Terdistribusi</p>
                <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {products.length} <span className="text-xs font-normal text-slate-400">Produk</span>
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-400">Sinkronisasi Data</p>
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  POS Kasir &amp; Katalog Pembeli
                </p>
              </div>
            </div>
          </div>

          {/* Grid Kategori Bento Cards */}
          {filteredCategories.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="max-w-md mx-auto space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto text-xl">
                  🏷️
                </div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Tidak Ada Kategori Ditemukan
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {categorySearchQuery
                    ? `Tidak ada kategori yang cocok dengan pencarian "${categorySearchQuery}".`
                    : 'Belum ada kategori yang terdaftar di sistem koperasi.'}
                </p>
                <button
                  type="button"
                  onClick={handleOpenAddCategory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-primary transition active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Kategori Sekarang</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredCategories.map((cat) => {
                const linkedProducts = safeProducts.filter(
                  (p) => (p?.category ?? '').toLowerCase() === (cat?.name ?? '').toLowerCase()
                );
                const colorStyle = getCategoryColorClasses(cat.color);

                return (
                  <div
                    key={cat.id}
                    className="group relative flex flex-col justify-between p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-md transition-all duration-200 hover:border-slate-300 dark:hover:border-slate-700"
                  >
                    <div>
                      {/* Top Badges & Icon */}
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-13 h-13 rounded-2xl flex items-center justify-center text-2xl border shadow-xs transition-transform group-hover:scale-105 duration-200 ${colorStyle.bg} ${colorStyle.border}`}
                          >
                            {cat.icon || '🏷️'}
                          </div>
                          <div>
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${colorStyle.bg} ${colorStyle.text} ${colorStyle.border}`}
                            >
                              {colorStyle.label}
                            </span>
                            <div className="text-[10px] text-slate-400 mt-1">
                              ID: <span className="font-mono">{cat.id}</span>
                            </div>
                          </div>
                        </div>

                        {/* Product Counter Badge */}
                        <div className="text-right">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-extrabold border ${
                              linkedProducts.length > 0
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                            }`}
                          >
                            <Package className="w-3.5 h-3.5 text-primary" />
                            <span>{linkedProducts.length} Produk</span>
                          </span>
                        </div>
                      </div>

                      {/* Name & Description */}
                      <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight group-hover:text-primary transition-colors">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                        {cat.description || 'Tidak ada deskripsi singkat untuk kategori ini.'}
                      </p>

                      {/* Linked Products Preview */}
                      <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800/80">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 mb-2">
                          <span>Contoh Produk Terikat:</span>
                          <span className="font-mono">{linkedProducts.length} barang</span>
                        </div>

                        {linkedProducts.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {linkedProducts.slice(0, 3).map((lp) => (
                              <span
                                key={lp.id}
                                className="px-2 py-0.5 rounded-lg text-[10px] font-medium bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/60 truncate max-w-[130px]"
                                title={lp.name}
                              >
                                {lp.name}
                              </span>
                            ))}
                            {linkedProducts.length > 3 && (
                              <span className="px-1.5 py-0.5 rounded-lg text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                                +{linkedProducts.length - 3} lainnya
                              </span>
                            )}
                          </div>
                        ) : (
                          <p className="text-[11px] italic text-slate-400 py-1">
                            Belum ada produk terikat pada kategori ini.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleOpenEditCategory(cat)}
                        className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition active:scale-95"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-primary" />
                        <span>Edit Kategori</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenDeleteCategory(cat)}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-900 transition active:scale-95"
                        title="Hapus Kategori"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL: Tambah / Edit Produk */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingProduct ? 'Edit Informasi Produk' : 'Tambah Produk Baru'}
              </h3>
              <button
                onClick={() => setShowProductModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Nama Barang <span className="text-primary font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ketik nama barang (contoh: Dasi OSIS SMKN 46)"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Kode Barcode / SKU <span className="text-primary font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="Ketik kode SKU unik (contoh: SRG-TPD-46)"
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:font-sans focus:ring-2 focus:ring-primary focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Kategori Produk <span className="text-primary font-bold">*</span>
                </label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value as ProductCategory })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:outline-hidden"
                >
                  {safeCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.icon} {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* DUAL INPUT GAMBAR PRODUK: URL ADDRESS + UPLOAD FILE BASE64 + LIVE PREVIEW */}
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-850/50 border border-slate-200/80 dark:border-slate-800">
                <ImageUploadManager
                  value={formData.imageUrl}
                  onChange={(newUrl) => setFormData((prev) => ({ ...prev, imageUrl: newUrl }))}
                  type="product"
                  fallbackSrc={getSmartProductImage(formData.name, formData.category)}
                  label="Foto / Gambar Produk"
                  helperText="Kosongkan untuk memilih gambar otomatis sesuai nama & kategori barang, atau gunakan URL/upload file (dikompresi otomatis)."
                  presets={[
                    { label: 'Batik 46', url: SEED_PRODUCT_IMAGES.prod_001, description: 'Seragam Batik Identitas' },
                    { label: 'Wearpack Praktik', url: SEED_PRODUCT_IMAGES.prod_002, description: 'Baju Bengkel & Lab' },
                    { label: 'Buku Modul Kejuruan', url: SEED_PRODUCT_IMAGES.prod_017, description: 'Modul & ATK' },
                    { label: 'Snack Koperasi', url: SEED_PRODUCT_IMAGES.prod_020, description: 'Makanan Ringan' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                    Harga Beli (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    onKeyDown={preventNegativeNumberKeyDown}
                    required
                    value={formData.buyPrice || ''}
                    placeholder="Contoh: 15000"
                    onChange={(e) => setFormData({ ...formData, buyPrice: safeNonNegativeNumber(e.target.value, 0) })}
                    className="w-full px-2 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold placeholder:font-normal"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                    Harga Jual (Rp)
                  </label>
                  <input
                    type="number"
                    min={1}
                    onKeyDown={preventNegativeNumberKeyDown}
                    required
                    value={formData.sellPrice || ''}
                    placeholder="Contoh: 20000"
                    onChange={(e) => setFormData({ ...formData, sellPrice: safeNonNegativeNumber(e.target.value, 0) })}
                    className="w-full px-2 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold placeholder:font-normal"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                    Stok Saat Ini (Unit)
                  </label>
                  <input
                    type="number"
                    min={0}
                    onKeyDown={preventNegativeNumberKeyDown}
                    required
                    value={formData.stock}
                    placeholder="Contoh: 50"
                    onChange={(e) => setFormData({ ...formData, stock: safeNonNegativeNumber(e.target.value, 0) })}
                    className="w-full px-2 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold placeholder:font-normal"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                    Min. Stok (Unit)
                  </label>
                  <input
                    type="number"
                    min={0}
                    onKeyDown={preventNegativeNumberKeyDown}
                    required
                    value={formData.minStock}
                    placeholder="Contoh: 10"
                    onChange={(e) => setFormData({ ...formData, minStock: safeNonNegativeNumber(e.target.value, 0) })}
                    className="w-full px-2 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold placeholder:font-normal"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Deskripsi Singkat Produk
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ketik deskripsi atau spesifikasi barang untuk pembeli (contoh: Bahan katun halus, tersedia ukuran M-XL)..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={isSavingProduct}
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={
                    isSavingProduct ||
                    !formData.name.trim() ||
                    !formData.sku.trim() ||
                    formData.buyPrice < 0 ||
                    formData.sellPrice <= 0 ||
                    formData.stock < 0 ||
                    formData.minStock < 0
                  }
                  className="px-5 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-hover rounded-xl shadow-primary transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSavingProduct ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Restock Cepat */}
      {restockModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate pr-2">
                Restock: {restockModalItem.name}
              </h3>
              <button
                onClick={() => setRestockModalItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Jumlah Tambahan Stok (Unit)
                </label>
                <input
                  type="number"
                  min={1}
                  onKeyDown={preventNegativeNumberKeyDown}
                  value={restockAmount || ''}
                  placeholder="Ketik jumlah unit tambahan (contoh: 25)"
                  onChange={(e) => setRestockAmount(safeNonNegativeNumber(e.target.value, 0))}
                  className="w-full px-3 py-2 text-sm font-bold rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:font-normal placeholder:text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Alasan / Referensi Penerimaan
                </label>
                <input
                  type="text"
                  value={restockReason}
                  placeholder="Ketik keterangan restock (contoh: Restock dari Supplier Batik)"
                  onChange={(e) => setRestockReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs flex justify-between">
                <span>Stok Baru:</span>
                <strong className="text-emerald-600 font-bold">
                  {safeNonNegativeNumber(restockModalItem?.stock, 0) + safeNonNegativeNumber(restockAmount, 0)} unit
                </strong>
              </div>

              <button
                type="button"
                disabled={isRestocking || restockAmount <= 0}
                onClick={handleDoRestock}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRestocking ? 'Menambah Stok...' : 'Konfirmasi Penambahan Stok'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Konfirmasi Hapus Produk Tunggal */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Hapus Item Produk?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                Apakah Anda yakin ingin menghapus <strong className="text-slate-900 dark:text-white">{productToDelete.name}</strong> ({productToDelete.sku}) secara permanen dari katalog inventaris?
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setProductToDelete(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={async () => {
                  if (isDeleting) return;
                  await runWithCooldown(setIsDeleting, async () => {
                    deleteProduct(productToDelete.id);
                    setSelectedProductIds((prev) => prev.filter((id) => id !== productToDelete.id));
                    setProductToDelete(null);
                  }, 550);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-lg shadow-rose-600/30 flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isDeleting ? 'Menghapus...' : 'Hapus Permanen'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Konfirmasi Hapus Massal Produk (Danger Confirmation Modal) */}
      {isBatchDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-400 mx-auto">
              <Trash2 className="w-7 h-7" />
            </div>

            <div className="text-center">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Konfirmasi Hapus {selectedProductIds.length} Barang Terpilih
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                Barang yang dihapus tidak dapat dikembalikan secara otomatis kecuali dilakukan Reset Katalog. Lanjutkan?
              </p>
            </div>

            {/* List Preview Item Yang Dipilih */}
            <div className="max-h-36 overflow-y-auto p-3 rounded-2xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-900/40 text-left space-y-1.5 custom-scrollbar text-xs">
              <span className="text-[10px] uppercase font-bold text-rose-700 dark:text-rose-400 block tracking-wider">
                Daftar Barang Yang Akan Dihapus:
              </span>
              {safeProducts
                .filter((p) => selectedProductIds.includes(p.id))
                .slice(0, 6)
                .map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                    <span className="truncate pr-2 font-medium">• {p.name}</span>
                    <span className="text-[10px] font-mono shrink-0 text-slate-500">Rp {formatCurrency(p?.sellPrice)}</span>
                  </div>
                ))}
              {selectedProductIds.length > 6 && (
                <div className="text-[11px] text-slate-500 italic">
                  ...dan {selectedProductIds.length - 6} produk lainnya.
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setIsBatchDeleteModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={async () => {
                  if (isDeleting) return;
                  await runWithCooldown(setIsDeleting, async () => {
                    deleteProductsBatch(selectedProductIds);
                    setSelectedProductIds([]);
                    setIsBatchDeleteModalOpen(false);
                  }, 550);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-lg shadow-rose-600/30 flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeleting ? 'Menghapus...' : 'Ya, Hapus Permanen'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Konfirmasi Reset Data Katalog Default KOP46 */}
      {showResetCatalogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400 mx-auto">
              <RotateCcw className="w-7 h-7" />
            </div>

            <div className="text-center">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Reset Data Katalog Default KOP46
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                Apakah Anda yakin ingin memuat ulang seluruh barang bawaan Kop46?
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 space-y-2">
              <div className="flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  Sistem akan mengisi ulang seluruh koleksi produk bawaan Koperasi SMKN 46 secara instan ke LocalStorage. Produk baru buatan Admin akan <strong>tetap aman dan tidak terhapus</strong>.
                </span>
              </div>
              <div className="pt-2 border-t border-amber-200/50 dark:border-amber-800/40 text-[11px] text-amber-800 dark:text-amber-300 space-y-0.5">
                <div>• <strong>Seragam & Wearpack</strong>: Batik 46, Wearpack Praktik, Almamater, Baju Olahraga, OSIS, Pramuka</div>
                <div>• <strong>Atribut & Perlengkapan</strong>: Dasi, Gesper Logam, Bet Lokasi & OSIS, Topi, Kaos Kaki, Kerudung</div>
                <div>• <strong>ATK & Buku Modul</strong>: Binder B5 Kulit, Tipe-X Joyko, Pulpen Gel, Double Folio, Modul, LKS, Jurnal PKL</div>
                <div>• <strong>Konsumsi Koperasi</strong>: Roti Aoka, Le Minerale, Teh Kotak, Keripik Singkong</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                disabled={isSavingProduct}
                onClick={() => setShowResetCatalogModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSavingProduct}
                onClick={async () => {
                  if (isSavingProduct) return;
                  await runWithCooldown(setIsSavingProduct, async () => {
                    resetDefaultCatalog();
                    setShowResetCatalogModal(false);
                  }, 550);
                }}
                className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-lg shadow-amber-600/30 flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isSavingProduct ? 'Memuat Ulang...' : 'Ya, Muat Ulang Katalog'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Impor Data Produk */}
      <DataImportModal
        isOpen={showImportModal}
        type="products"
        onClose={() => setShowImportModal(false)}
      />

      {/* Modal Ekspor Data Inventaris */}
      <DataExportModal
        isOpen={showExportModal}
        defaultCategory="inventory"
        allowCategorySwitch={false}
        onClose={() => setShowExportModal(false)}
      />

      {/* MODAL: Tambah / Edit Kategori */}
      {showCategoryFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {categoryFormMode === 'create' ? 'Tambah Kategori Baru' : 'Edit Kategori Produk'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Otomatis tersinkron ke POS Kasir dan Katalog Pembeli
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCategoryFormModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {catFormError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{catFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCategory} className="space-y-4">
              {/* Nama Kategori */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Kategori <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={catNameInput}
                  onChange={(e) => {
                    setCatNameInput(e.target.value);
                    setCatFormError('');
                  }}
                  placeholder="Ketik nama kategori (contoh: Seragam & Wearpack)"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-primary"
                />
              </div>

              {/* Deskripsi */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Deskripsi Singkat Kategori
                </label>
                <textarea
                  rows={2}
                  value={catDescInput}
                  onChange={(e) => setCatDescInput(e.target.value)}
                  placeholder="Ketik penjelasan jenis barang dalam kategori ini (contoh: Baju batik, wearpack praktik, dan atribut)..."
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-primary"
                />
              </div>

              {/* Emoji / Ikon Picker */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Pilihan Emoji / Ikon
                </label>
                <div className="grid grid-cols-5 sm:grid-cols-8 gap-2 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  {PRESET_ICONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setCatIconInput(emoji)}
                      className={`h-10 text-xl rounded-xl flex items-center justify-center transition active:scale-95 ${
                        catIconInput === emoji
                          ? 'bg-primary text-white shadow-md scale-105'
                          : 'bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[11px] text-slate-400">Atau ketik emoji kustom:</span>
                  <input
                    type="text"
                    maxLength={4}
                    value={catIconInput}
                    placeholder="👔"
                    onChange={(e) => setCatIconInput(e.target.value)}
                    className="w-16 px-2 py-1 text-center text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Warna Badge / Theme Picker */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Pilihan Warna Badge & Tema
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setCatColorInput(c.value)}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-medium transition active:scale-95 ${
                        c.bg
                      } ${c.text} ${
                        catColorInput === c.value
                          ? 'ring-2 ring-primary ring-offset-2 dark:ring-offset-slate-900 font-bold border-primary'
                          : c.border
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full shrink-0 border border-current" />
                      <span className="truncate">{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Preview */}
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                  Preview Badge Tampilan Real-Time
                </label>
                {(() => {
                  const previewColor = getCategoryColorClasses(catColorInput);
                  return (
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl border shadow-xs shrink-0 ${previewColor.bg} ${previewColor.border}`}
                        >
                          {catIconInput || '🏷️'}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-xs text-slate-900 dark:text-white truncate">
                            {catNameInput.trim() || 'Nama Kategori'}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {catDescInput.trim() || 'Deskripsi singkat kategori akan tampil di sini'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${previewColor.bg} ${previewColor.text} ${previewColor.border}`}
                      >
                        {previewColor.label}
                      </span>
                    </div>
                  );
                })()}
              </div>

              <div className="flex items-center gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={isSavingCategory}
                  onClick={() => setShowCategoryFormModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingCategory}
                  className="flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-primary transition active:scale-95 disabled:opacity-50"
                >
                  {isSavingCategory
                    ? 'Menyimpan...'
                    : categoryFormMode === 'create'
                    ? 'Simpan Kategori'
                    : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Proteksi Hapus Kategori */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            {(() => {
              const attachedProducts = safeProducts.filter(
                (p) => (p?.category ?? '').toLowerCase() === (categoryToDelete.name ?? '').toLowerCase()
              );
              const hasAttached = attachedProducts.length > 0;
              const remainingCategories = safeCategories.filter((c) => c.id !== categoryToDelete.id);

              return (
                <>
                  <div className="text-center space-y-2">
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto ${
                        hasAttached
                          ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400'
                          : 'bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {hasAttached ? (
                        <ShieldAlert className="w-7 h-7" />
                      ) : (
                        <Trash2 className="w-7 h-7" />
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {hasAttached ? 'Proteksi Hapus Kategori Produk' : 'Konfirmasi Hapus Kategori'}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {hasAttached
                        ? `Kategori "${categoryToDelete.name}" masih memiliki ${attachedProducts.length} produk terikat. Pindahkan produk dulu sebelum menghapus!`
                        : `Apakah Anda yakin ingin menghapus kategori "${categoryToDelete.name}"?`}
                    </p>
                  </div>

                  {hasAttached && (
                    <div className="space-y-3 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs">
                      <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>Pindahkan {attachedProducts.length} Produk Terkait:</span>
                      </div>
                      <p className="text-[11px] text-amber-800 dark:text-amber-300">
                        Pilih kategori pengganti agar barang-barang yang ada tidak kehilangan klasifikasi:
                      </p>
                      <select
                        value={reassignCategoryTarget}
                        onChange={(e) => setReassignCategoryTarget(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-slate-900 dark:text-white"
                      >
                        {remainingCategories.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.icon} {c.name}
                          </option>
                        ))}
                      </select>
                      <div className="pt-2 border-t border-amber-200 dark:border-amber-800/60 text-[10.5px] text-amber-700 dark:text-amber-400">
                        Produk terdampak: {attachedProducts.map((p) => p.name).slice(0, 3).join(', ')}
                        {attachedProducts.length > 3 && ` (+${attachedProducts.length - 3} lainnya)`}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => setCategoryToDelete(null)}
                      className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition"
                    >
                      Batalkan
                    </button>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={handleConfirmDeleteCategory}
                      className={`flex-1 py-2.5 rounded-xl font-bold text-xs text-white shadow-md transition active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                        hasAttached
                          ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/30'
                          : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/30'
                      }`}
                    >
                      {hasAttached ? (
                        <>
                          <ArrowRight className="w-3.5 h-3.5" />
                          <span>{isDeleting ? 'Memproses...' : 'Pindahkan & Hapus'}</span>
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isDeleting ? 'Menghapus...' : 'Ya, Hapus'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Modal Kelola Master Kategori Produk */}
      <ManageCategoriesModal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
      />
    </div>
  );
};
