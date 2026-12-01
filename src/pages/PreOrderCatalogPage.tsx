import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Product, ProductCategory, Order } from '../types';
import {
  ShoppingBag,
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  QrCode,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  AlertTriangle,
  Calendar,
  Banknote,
  Receipt,
} from 'lucide-react';
import { Pagination } from '../components/common/Pagination';
import { QrisPaymentModal } from '../components/common/QrisPaymentModal';
import { DigitalReceiptModal } from '../components/common/DigitalReceiptModal';
import { IndonesianDateInput } from '../components/common/IndonesianDateInput';
import { SafeImage } from '../components/common/SafeImage';
import { ProductBadges } from '../components/common/ProductBadges';
import { EmptyState } from '../components/common/EmptyState';
import { triggerCelebrationConfetti } from '../utils/confettiUtils';
import { formatCurrency, getCategoryDisplayEmoji, runWithCooldown, safeArray, safeNonNegativeNumber } from '../utils/safeDataUtils';
import { formatIndonesianDateLabel, getLocalTodayDateStr } from '../utils/qrisDefaults';

interface PreOrderCatalogPageProps {
  onOpenOrders?: () => void;
}

export const PreOrderCatalogPage: React.FC<PreOrderCatalogPageProps> = ({ onOpenOrders }) => {
  const { products, categories: appCategories, qrisConfig, createPreOrder, addToast } = useApp();
  const { currentUser } = useAuth();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [selectedCartProductIds, setSelectedCartProductIds] = useState<string[]>([]);
  const [orderNotes, setOrderNotes] = useState('');
  const [pickupDate, setPickupDate] = useState<string>(() => getLocalTodayDateStr());
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS'>('CASH');
  const [showQrisModal, setShowQrisModal] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [lastCreatedOrder, setLastCreatedOrder] = useState<Order | null>(null);

  // Modals for CRUD Cart
  const [cartItemToDelete, setCartItemToDelete] = useState<{ product: Product; quantity: number } | null>(null);
  const [isBatchDeleteCartModalOpen, setIsBatchDeleteCartModalOpen] = useState(false);
  const [isClearCartModalOpen, setIsClearCartModalOpen] = useState(false);
  const [isDeletingCart, setIsDeletingCart] = useState(false);

  // Pagination for Product Catalog (10 per page)
  const PRODUCT_PAGE_SIZE = 10;
  const [productPage, setProductPage] = useState(1);

  const safeProducts = safeArray<Product>(products);
  const safeCategories = safeArray(appCategories);

  // Sync active Pre-Order cart in real time when products are edited/deleted/restocked
  useEffect(() => {
    setCart((prevCart) => {
      if (prevCart.length === 0) return prevCart;
      let changed = false;
      const nextCart: { product: Product; quantity: number }[] = [];
      for (const item of prevCart) {
        const live = safeProducts.find((p) => p.id === item.product.id);
        if (!live || live.stock <= 0) {
          changed = true;
          continue;
        }
        const clampedQty = Math.min(item.quantity, live.stock);
        if (
          clampedQty !== item.quantity ||
          live.sellPrice !== item.product.sellPrice ||
          live.name !== item.product.name ||
          live.sku !== item.product.sku ||
          live.category !== item.product.category ||
          live.imageUrl !== item.product.imageUrl ||
          live.stock !== item.product.stock ||
          live.unit !== item.product.unit
        ) {
          changed = true;
        }
        nextCart.push({ product: live, quantity: clampedQty });
      }
      return changed ? nextCart : prevCart;
    });

    setSelectedCartProductIds((prevIds) => {
      if (prevIds.length === 0) return prevIds;
      const liveIds = new Set(safeProducts.filter((p) => p.stock > 0).map((p) => p.id));
      const filtered = prevIds.filter((id) => liveIds.has(id));
      return filtered.length !== prevIds.length ? filtered : prevIds;
    });
  }, [safeProducts]);

  // Reset selected category to All if deleted/renamed externally
  useEffect(() => {
    if (
      selectedCategory !== 'All' &&
      !safeCategories.some((c) => (c?.name || '').trim().toLowerCase() === selectedCategory.trim().toLowerCase())
    ) {
      setSelectedCategory('All');
    }
  }, [safeCategories, selectedCategory]);

  const categoryTabs = [
    { id: 'all', name: 'All', icon: '🏪' },
    ...safeCategories.map((c) => ({
      id: c?.id || c?.name || 'cat',
      name: c?.name || 'Kategori',
      icon: getCategoryDisplayEmoji(c?.name, c?.icon),
    })),
  ];

  const filteredProducts = safeProducts.filter((p) => {
    const matchesCat =
      selectedCategory === 'All' ||
      (p?.category || '').trim().toLowerCase() === selectedCategory.trim().toLowerCase();
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (p?.name || '').toLowerCase().includes(q) ||
      (p?.sku || '').toLowerCase().includes(q) ||
      (p?.category || '').toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const totalProductPages = Math.max(1, Math.ceil(filteredProducts.length / PRODUCT_PAGE_SIZE));
  const safeProductPage = Math.min(Math.max(1, productPage), totalProductPages);
  const paginatedProducts = filteredProducts.slice(
    (safeProductPage - 1) * PRODUCT_PAGE_SIZE,
    safeProductPage * PRODUCT_PAGE_SIZE
  );

  const addToCart = (product: Product) => {
    const liveProduct = safeProducts.find((p) => p.id === product.id) || product;
    if (liveProduct.stock <= 0) {
      addToast({
        type: 'warning',
        title: 'Stok Habis',
        message: `Produk ${liveProduct.name} sedang tidak tersedia di gudang.`,
      });
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === liveProduct.id);
      if (existing) {
        if (existing.quantity >= liveProduct.stock) {
          addToast({
            type: 'warning',
            title: 'Stok Tidak Mencukupi',
            message: `Hanya tersisa ${liveProduct.stock} ${liveProduct.unit || 'unit'} untuk ${liveProduct.name}.`,
          });
          return prev;
        }
        return prev.map((i) =>
          i.product.id === liveProduct.id ? { product: liveProduct, quantity: i.quantity + 1 } : i
        );
      }
      addToast({
        type: 'success',
        title: 'Ditambahkan ke Keranjang',
        message: `${liveProduct.name} telah dimasukkan ke keranjang pre-order.`,
      });
      return [...prev, { product: liveProduct, quantity: 1 }];
    });

    // AUTO-CHECK ITEM: Otomatis centang item yang baru ditambahkan ke keranjang (selected: true)
    setSelectedCartProductIds((prev) =>
      prev.includes(liveProduct.id) ? prev : [...prev, liveProduct.id]
    );
  };

  const updateCartQty = (productId: string, delta: number) => {
    const liveProduct = safeProducts.find((p) => p.id === productId);
    if (delta > 0) {
      setSelectedCartProductIds((prev) =>
        prev.includes(productId) ? prev : [...prev, productId]
      );
    }
    setCart((prev) => {
      const target = prev.find((i) => i.product.id === productId);
      if (target && target.quantity + delta <= 0) {
        // Trigger single delete modal
        setCartItemToDelete(target);
        return prev;
      }
      return prev
        .map((i) => {
          if (i.product.id === productId) {
            const productRef = liveProduct || i.product;
            const nextQty = i.quantity + delta;
            if (nextQty > productRef.stock) {
              addToast({
                type: 'warning',
                title: 'Batas Stok Tercapai',
                message: `Maksimal pembelian ${productRef.stock} ${productRef.unit || 'unit'} untuk ${productRef.name}.`,
              });
              return { ...i, product: productRef };
            }
            return { product: productRef, quantity: nextQty };
          }
          return i;
        })
        .filter((i) => i.quantity > 0);
    });
  };

  // Cart Checkbox Selection
  const isAllCartSelected =
    cart.length > 0 && cart.every((i) => selectedCartProductIds.includes(i.product.id));
  const isSomeCartSelected =
    cart.some((i) => selectedCartProductIds.includes(i.product.id)) && !isAllCartSelected;

  const handleToggleSelectAllCart = () => {
    if (isAllCartSelected) {
      setSelectedCartProductIds([]);
    } else {
      setSelectedCartProductIds(cart.map((i) => i.product.id));
    }
  };

  const handleToggleSelectCartRow = (productId: string) => {
    setSelectedCartProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleConfirmSingleDeleteCart = async () => {
    if (!cartItemToDelete || isDeletingCart) return;
    await runWithCooldown(setIsDeletingCart, () => {
      const name = cartItemToDelete.product?.name || 'Produk';
      setCart((prev) => prev.filter((i) => i.product.id !== cartItemToDelete.product.id));
      setSelectedCartProductIds((prev) =>
        prev.filter((id) => id !== cartItemToDelete.product.id)
      );
      setCartItemToDelete(null);
      addToast({
        type: 'warning',
        title: 'Item Dihapus',
        message: `${name} telah dihapus dari keranjang pre-order.`,
      });
    }, 550);
  };

  const handleConfirmBatchDeleteCart = async () => {
    if (isDeletingCart) return;
    await runWithCooldown(setIsDeletingCart, () => {
      const count = selectedCartProductIds.length;
      setCart((prev) => prev.filter((i) => !selectedCartProductIds.includes(i.product.id)));
      setSelectedCartProductIds([]);
      setIsBatchDeleteCartModalOpen(false);
      addToast({
        type: 'warning',
        title: 'Hapus Massal Berhasil',
        message: `${count} item terpilih berhasil dihapus dari keranjang pre-order.`,
      });
    }, 550);
  };

  const handleConfirmClearCart = async () => {
    if (isDeletingCart) return;
    await runWithCooldown(setIsDeletingCart, () => {
      const count = cart.length;
      setCart([]);
      setSelectedCartProductIds([]);
      setIsClearCartModalOpen(false);
      addToast({
        type: 'warning',
        title: 'Keranjang Dikosongkan',
        message: `Seluruh ${count} item berhasil dihapus dari keranjang pre-order.`,
      });
    }, 550);
  };

  // Hitung Total Pembayaran hanya dari barang-barang yang sedang dicentang
  const selectedCartItems = safeArray(cart).filter((i) => selectedCartProductIds.includes(i?.product?.id));
  const cartTotal = selectedCartItems.reduce(
    (sum, item) => sum + safeNonNegativeNumber(item?.product?.sellPrice, 0) * safeNonNegativeNumber(item?.quantity, 0),
    0
  );

  const executePreOrderCheckout = async (method: 'CASH' | 'QRIS', paymentProofUrl?: string) => {
    if (isCheckingOut) return;
    setIsCheckingOut(true);
    try {
      const res = await createPreOrder(selectedCartItems, {
        notes: orderNotes,
        paymentMethod: method,
        pickupDate,
        paymentProofUrl,
      });
      if (res.success && res.order) {
        setShowQrisModal(false);
        setCart((prev) => prev.filter((i) => !selectedCartProductIds.includes(i.product.id)));
        setSelectedCartProductIds([]);
        setOrderNotes('');

        setLastCreatedOrder(res.order);
        setReceiptOrder(res.order);
        triggerCelebrationConfetti(0.6);
        addToast({
          type: 'success',
          title: 'Pesanan Berhasil Dibuat! 🎉',
          message: `Kode ${res.order.orderCode} tersimpan di menu "Riwayat Pesanan & Struk".`,
        });
      } else {
        setShowQrisModal(false);
        addToast({
          type: 'error',
          title: 'Gagal Memproses Pesanan',
          message: res.message || 'Terjadi kesalahan sistem saat membuat pre-order.',
        });
      }
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleCheckout = () => {
    // 1. Cek jika keranjang kosong
    if (cart.length === 0) {
      addToast({
        type: 'warning',
        title: 'Keranjang Masih Kosong',
        message: 'Silakan pilih produk dari katalog terlebih dahulu.',
      });
      return;
    }

    // 2. VALIDASI SEBELUM BAYAR: Jika tidak ada barang yang dicentang
    if (selectedCartProductIds.length === 0 || selectedCartItems.length === 0) {
      addToast({
        type: 'warning',
        title: 'Item Belum Dipilih',
        message: 'Pilih setidaknya 1 item yang ingin dipesan!',
      });
      return;
    }

    // 3. Validasi tanggal pengambilan wajib diisi
    if (!pickupDate) {
      addToast({
        type: 'warning',
        title: 'Tanggal Pengambilan Wajib Diisi',
        message: 'Silakan pilih Hari & Tanggal Pengambilan barang terlebih dahulu.',
      });
      return;
    }

    // 4. Validasi stok maksimal sebelum checkout
    for (const item of selectedCartItems) {
      const liveProd = safeProducts.find((p) => p.id === item.product.id) || item.product;
      if (liveProd.stock <= 0 || item.quantity > liveProd.stock) {
        addToast({
          type: 'warning',
          title: 'Stok Tidak Mencukupi',
          message: `Jumlah pesanan ${liveProd.name} melebihi sisa stok tersedia (${Math.max(0, liveProd.stock)} ${liveProd.unit || 'unit'}).`,
        });
        return;
      }
    }

    // 5. Jalankan sesuai metode pembayaran (QRIS atau Tunai di Loket)
    if (paymentMethod === 'QRIS') {
      setShowQrisModal(true);
    } else {
      executePreOrderCheckout('CASH');
    }
  };

  const todayMinDate = getLocalTodayDateStr();
  const formattedPickupLabel = pickupDate ? formatIndonesianDateLabel(pickupDate) : '-';

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Header Banner */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white shadow-xl relative overflow-hidden w-full min-w-0">
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 min-w-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-cyan-300 text-xs font-semibold backdrop-blur-xs mb-3">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Koperasi Digital Siswa SMKN 46</span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight break-words">
              Katalog Pre-Order &amp; Toko Sekolah
            </h1>
            <p className="text-xs sm:text-sm text-cyan-200 font-semibold mt-1">
              Halo, {currentUser?.fullName || 'Pembeli'}! 👋 Silakan pilih perlengkapan sekolah atau kebutuhan harian yang ingin dipesan.
            </p>
            <p className="text-xs text-indigo-200 mt-1 max-w-xl">
              Pesan seragam, modul praktikum, dan ATK tanpa antre di jam istirahat. Pilih hari pengambilan dan bayar via QRIS atau Tunai di Loket.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 w-full md:w-auto md:min-w-[230px] min-w-0 space-y-2">
            <div className="flex items-center justify-between text-xs text-cyan-200 font-bold">
              <span>Metode Pembayaran Praktis</span>
              <QrCode className="w-4 h-4 text-cyan-300" />
            </div>
            <div className="text-sm font-extrabold text-white">
              QRIS Koperasi & Tunai di Loket
            </div>
            <p className="text-[11px] text-indigo-200 leading-relaxed">
              Struk Digital & QR Pass terbit otomatis setelah pesanan dikonfirmasi.
            </p>
          </div>
        </div>
      </div>

      {/* Main Catalog Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start min-w-0">
        {/* Products column (8 cols) */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {/* Search & Categories */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setProductPage(1);
                }}
                placeholder="Cari nama barang, kategori, atau kode SKU..."
                className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {categoryTabs.map((cat) => (
                <button
                  key={cat.name}
                  onClick={() => {
                    setSelectedCategory(cat.name);
                    setProductPage(1);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 flex items-center gap-1.5 ${
                    selectedCategory === cat.name
                      ? 'bg-primary text-white shadow-primary'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <span className="text-sm">{cat.icon}</span>
                  <span>{cat.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Product Items */}
          {filteredProducts.length === 0 ? (
            <EmptyState
              emoji="🔍"
              title="Produk Tidak Ditemukan"
              description={`Tidak ada produk yang cocok dengan kata kunci atau filter kategori.`}
              actionText="Tampilkan Semua Produk"
              onAction={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setProductPage(1);
              }}
              className="py-12 bg-white dark:bg-slate-900"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {paginatedProducts.map((prod) => {
              const inCart = cart.find((i) => i.product.id === prod.id);
              const isOut = prod.stock <= 0;
              const isLow = prod.stock > 0 && prod.stock <= prod.minStock;
              const unitLabel = prod.unit || 'unit';

              return (
                <div
                  key={prod.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs hover:border-indigo-400 dark:hover:border-indigo-600 hover:shadow-md transition flex flex-col justify-between group"
                >
                  <div>
                    <div className="h-40 w-full overflow-hidden relative bg-slate-100 dark:bg-slate-800">
                      <SafeImage
                        src={prod.imageUrl}
                        alt={prod.name}
                        type="product"
                        productName={prod.name}
                        productCategory={prod.category}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 backdrop-blur-xs z-10 shadow-xs max-w-[55%] truncate">
                        {getCategoryDisplayEmoji(prod.category)} {prod.category}
                      </span>
                      <ProductBadges product={prod} position="top-left" />
                    </div>

                    <div className="p-4 space-y-1.5">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                        {prod.name}
                      </h3>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-mono text-slate-400">{prod.sku}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            isOut
                              ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                              : isLow
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {isOut ? `Habis (0 ${unitLabel})` : `Sisa Stok: ${prod.stock} ${unitLabel}`}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {prod.description}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 pt-0 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 mt-3 pt-3">
                    <div className="text-sm font-extrabold text-primary">
                      Rp {formatCurrency(prod?.sellPrice ?? 0)}
                    </div>

                    {inCart ? (
                      <div className="flex items-center gap-1.5 bg-primary-light p-1 rounded-xl border border-primary">
                        <button
                          onClick={() => updateCartQty(prod.id, -1)}
                          className="p-1 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold text-primary">
                          {inCart.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(prod.id, 1)}
                          disabled={inCart.quantity >= prod.stock}
                          title={inCart.quantity >= prod.stock ? 'Batas stok maksimal tercapai' : 'Tambah jumlah'}
                          className="p-1 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(prod)}
                        disabled={isOut}
                        className="py-1.5 px-3 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-600 dark:disabled:text-slate-400 text-white font-semibold text-xs transition-all flex items-center gap-1.5 active:scale-95 shadow-primary disabled:shadow-none"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>{isOut ? 'Stok Habis' : 'Pesan'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          )}

          {/* Product Catalog Pagination */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <Pagination
              currentPage={safeProductPage}
              totalItems={filteredProducts.length}
              pageSize={PRODUCT_PAGE_SIZE}
              onPageChange={setProductPage}
              itemLabel="produk"
            />
          </div>
        </div>

        {/* Checkout Cart Drawer (4 cols) */}
        <div id="mobile-checkout-drawer" className="lg:col-span-4 space-y-4 min-w-0">
          {/* Post-Checkout Shortcut Banner to Riwayat Pesanan & Struk */}
          {lastCreatedOrder && (
            <div className="p-4 rounded-3xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 shadow-xs space-y-2.5 animate-in fade-in duration-200">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Pesanan #{lastCreatedOrder.orderCode} Dibuat!</span>
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-1">
                    Struk Digital &amp; QR Pass sudah tersedia di menu Riwayat Pesanan &amp; Struk.
                  </p>
                </div>
              </div>
              {onOpenOrders && (
                <button
                  type="button"
                  onClick={onOpenOrders}
                  className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Receipt className="w-3.5 h-3.5 shrink-0" />
                  <span>Lihat di Riwayat Pesanan &amp; Struk</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              )}
            </div>
          )}

          {/* Checkout Cart Drawer */}
          <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 w-full min-w-0">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-indigo-600" />
                <span>Keranjang Pre-Order</span>
              </h2>
              {cart.length > 0 && (
                <button
                  onClick={() => setIsClearCartModalOpen(true)}
                  className="text-xs text-rose-500 hover:text-rose-700 font-semibold"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {/* Checkbox Select All in Cart Header */}
            {cart.length > 0 && (
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={isAllCartSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = isSomeCartSelected;
                    }}
                    onChange={handleToggleSelectAllCart}
                    className="w-4 h-4 rounded-md text-primary border-slate-300 focus:ring-primary focus:ring-offset-0"
                  />
                  <span>Pilih Semua ({cart.length} item)</span>
                </label>

                {selectedCartProductIds.length > 0 && (
                  <button
                    onClick={() => setIsBatchDeleteCartModalOpen(true)}
                    className="flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 dark:bg-rose-950/60 px-2 py-1 rounded-lg transition"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Hapus ({selectedCartProductIds.length})</span>
                  </button>
                )}
              </div>
            )}

            {/* Cart Items */}
            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {cart.length === 0 ? (
                <EmptyState
                  emoji="🛒"
                  title="Keranjang masih kosong"
                  description="Silakan pilih perlengkapan sekolah atau kebutuhan harian dari daftar produk."
                  className="py-8 my-2 border-indigo-200/50 dark:border-indigo-900/40"
                />
              ) : (
                cart.map((item) => {
                  const isChecked = selectedCartProductIds.includes(item.product.id);
                  return (
                    <div
                      key={item.product.id}
                      className={`flex items-center justify-between p-2.5 rounded-xl border text-xs transition ${
                        isChecked
                          ? 'bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-100 dark:border-slate-700/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSelectCartRow(item.product.id)}
                          className="w-4 h-4 rounded-md text-primary border-slate-300 focus:ring-primary focus:ring-offset-0"
                        />
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 dark:text-white truncate">
                            {item.product.name}
                          </h4>
                          <p className="text-[11px] text-slate-400">
                            @ Rp {formatCurrency(item?.product?.sellPrice ?? 0)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product.id, -1)}
                          className="p-1 rounded-md bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-4 text-center font-bold text-slate-900 dark:text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product.id, 1)}
                          disabled={item.quantity >= (safeProducts.find((p) => p.id === item.product.id)?.stock ?? item.product.stock)}
                          title="Batas stok maksimal"
                          className="p-1 rounded-md bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCartItemToDelete(item)}
                          className="p-1 rounded-md text-slate-400 hover:text-rose-600 ml-1"
                          title="Hapus dari keranjang"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Hari & Tanggal Pengambilan + Catatan + Metode Bayar */}
            {cart.length > 0 && (
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/70 space-y-1.5">
                  <label className="text-[11px] font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-600" />
                    <span>Hari & Tanggal Pengambilan</span>
                  </label>
                  <IndonesianDateInput
                    min={todayMinDate}
                    value={pickupDate}
                    onChange={setPickupDate}
                    ariaLabel="Hari & Tanggal Pengambilan Pre-Order"
                  />
                  <div className="text-[11px] font-bold text-amber-800 dark:text-amber-200">
                    Jadwal: {formattedPickupLabel}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                    Catatan Pesanan (Ukuran / Warna / Keterangan)
                  </label>
                  <input
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Contoh: Ukuran L, warna putih"
                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                    Metode Pembayaran
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('CASH')}
                      className={`p-2.5 rounded-xl border text-left transition flex flex-col gap-1 ${
                        paymentMethod === 'CASH'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-200 ring-1 ring-emerald-500'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-extrabold">
                        <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Tunai di Loket</span>
                      </div>
                      <span className="text-[10px] opacity-80">Bayar saat ambil barang</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('QRIS')}
                      className={`p-2.5 rounded-xl border text-left transition flex flex-col gap-1 ${
                        paymentMethod === 'QRIS'
                          ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-500 text-sky-800 dark:text-sky-200 ring-1 ring-sky-500'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-extrabold">
                        <QrCode className="w-3.5 h-3.5 text-sky-600" />
                        <span>QRIS Koperasi</span>
                      </div>
                      <span className="text-[10px] opacity-80">Scan QR langsung lunas</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Total and Checkout */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 font-semibold block">Total Pembayaran:</span>
                  <span className="text-[10px] text-slate-400">
                    ({selectedCartItems.length} dari {cart.length} item dipilih)
                  </span>
                </div>
                <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Rp {formatCurrency(cartTotal)}
                </span>
              </div>

              <button
                type="button"
                disabled={isCheckingOut}
                onClick={handleCheckout}
                className="w-full py-3 px-4 rounded-2xl bg-primary hover:bg-primary-hover active:scale-98 disabled:opacity-60 text-white font-bold text-sm shadow-primary transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isCheckingOut
                    ? 'Memproses Pesanan...'
                    : paymentMethod === 'QRIS'
                    ? 'Bayar via QRIS & Terbitkan QR Pass'
                    : 'Pesan Sekarang (Bayar Tunai di Loket)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Floating Quick Cart Action Bar */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-20 left-3 right-3 max-w-[calc(100vw-1.5rem)] mx-auto z-30 animate-in slide-in-from-bottom duration-200">
          <div className="p-2.5 sm:p-3 rounded-2xl bg-slate-900 text-white dark:bg-slate-800 shadow-2xl flex items-center justify-between gap-2.5 border border-slate-700/80 dark:border-slate-700 min-w-0">
            <div className="flex items-center gap-2 pl-1 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-primary">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-slate-300 leading-tight truncate">
                  {safeArray(cart).reduce((a, b) => a + safeNonNegativeNumber(b?.quantity, 0), 0)} item terpilih
                </div>
                <div className="text-sm font-extrabold text-emerald-400 font-mono leading-tight truncate">
                  Rp {formatCurrency(safeArray(cart).reduce((a, b) => a + safeNonNegativeNumber(b?.product?.sellPrice, 0) * safeNonNegativeNumber(b?.quantity, 0), 0))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('mobile-checkout-drawer');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="touch-target px-3.5 sm:px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-black text-xs shadow-primary transition flex items-center gap-1.5 shrink-0 active:scale-95"
            >
              <span>Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* QRIS PAYMENT MODAL */}
      {showQrisModal && (
        <QrisPaymentModal
          totalAmount={cartTotal}
          qrisConfig={qrisConfig}
          buyerName={currentUser?.fullName}
          subtitle={`Jadwal Pengambilan: ${formattedPickupLabel}`}
          isProcessing={isCheckingOut}
          requirePaymentProof={true}
          confirmLabel="Kirim Bukti QRIS & Buat Pesanan"
          onConfirmPaid={(proofUrl) => executePreOrderCheckout('QRIS', proofUrl)}
          onClose={() => setShowQrisModal(false)}
        />
      )}

      {/* DIGITAL RECEIPT MODAL (PEMBELI: STRICTLY NO PRINT BUTTON) */}
      {receiptOrder && (
        <DigitalReceiptModal
          order={receiptOrder}
          showPrintButton={false}
          onClose={() => setReceiptOrder(null)}
        />
      )}

      {/* MODAL 1: Hapus 1 Item dari Keranjang Pre-Order */}
      {cartItemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Konfirmasi Hapus Item
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Apakah Anda yakin ingin menghapus 1 data ini secara permanen dari keranjang pre-order?
              </p>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-xs text-left">
                <span className="font-bold text-slate-800 dark:text-white block truncate">
                  {cartItemToDelete.product?.name}
                </span>
                <span className="text-[11px] text-slate-400">
                  {cartItemToDelete.quantity} unit • Rp {formatCurrency((cartItemToDelete.product?.sellPrice ?? 0) * (cartItemToDelete.quantity ?? 0))}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isDeletingCart}
                onClick={() => setCartItemToDelete(null)}
                className="touch-target flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-200 transition disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeletingCart}
                onClick={handleConfirmSingleDeleteCart}
                className="touch-target flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-rose-600/30 transition flex items-center justify-center gap-1.5"
              >
                {isDeletingCart ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Hapus Banyak / Multi-Delete Keranjang Pre-Order */}
      {isBatchDeleteCartModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Konfirmasi Hapus Massal
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Apakah Anda yakin ingin menghapus <strong className="text-rose-600 font-bold">{selectedCartProductIds.length} data ini</strong> secara permanen dari keranjang pre-order?
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isDeletingCart}
                onClick={() => setIsBatchDeleteCartModalOpen(false)}
                className="touch-target flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-200 transition disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeletingCart}
                onClick={handleConfirmBatchDeleteCart}
                className="touch-target flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-rose-600/30 transition"
              >
                {isDeletingCart ? 'Menghapus...' : 'Ya, Hapus Semua'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Kosongkan Seluruh Keranjang Pre-Order */}
      {isClearCartModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Kosongkan Keranjang Pre-Order
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Apakah Anda yakin ingin menghapus seluruh <strong className="text-rose-600 font-bold">{cart.length} data ini</strong> secara permanen dari keranjang pre-order?
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isDeletingCart}
                onClick={() => setIsClearCartModalOpen(false)}
                className="touch-target flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-200 transition disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeletingCart}
                onClick={handleConfirmClearCart}
                className="touch-target flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-rose-600/30 transition"
              >
                {isDeletingCart ? 'Mengosongkan...' : 'Kosongkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
