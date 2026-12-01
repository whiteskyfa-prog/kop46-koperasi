import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth, getUsersFromStorage } from '../context/AuthContext';
import { Product, Transaction, Order, HandoverType } from '../types';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  X,
  CheckCircle2,
  ArrowRight,
  Package,
  AlertTriangle,
  Lock,
  Calendar,
  QrCode,
  Banknote,
  Store,
  Clock,
} from 'lucide-react';
import { Pagination } from '../components/common/Pagination';
import { SafeImage } from '../components/common/SafeImage';
import { ProductBadges } from '../components/common/ProductBadges';
import { EmptyState } from '../components/common/EmptyState';
import { DigitalReceiptModal } from '../components/common/DigitalReceiptModal';
import { IndonesianDateInput } from '../components/common/IndonesianDateInput';
import { QrisPaymentModal } from '../components/common/QrisPaymentModal';
import { triggerCelebrationConfetti } from '../utils/confettiUtils';
import { formatIndonesianDateLabel, getLocalTodayDateStr } from '../utils/qrisDefaults';
import {
  formatCurrency,
  getCategoryDisplayEmoji,
  preventNegativeNumberKeyDown,
  runWithCooldown,
  safeArray,
  safeNonNegativeNumber,
} from '../utils/safeDataUtils';

export const POSPage: React.FC = () => {
  const { products, categories: appCategories, qrisConfig, createPosSale, cashierShiftAccess, addToast } = useApp();
  const { currentUser, allUsers } = useAuth();

  // Dynamic real-time sync with localStorage (kop46_users_db)
  const [syncedStorageUsers, setSyncedStorageUsers] = useState<any[]>(() => getUsersFromStorage());

  useEffect(() => {
    const syncFromLocal = () => {
      setSyncedStorageUsers(getUsersFromStorage());
    };
    syncFromLocal();
    window.addEventListener('storage', syncFromLocal);
    window.addEventListener('focus', syncFromLocal);
    window.addEventListener('kop46:users-sync', syncFromLocal);
    return () => {
      window.removeEventListener('storage', syncFromLocal);
      window.removeEventListener('focus', syncFromLocal);
      window.removeEventListener('kop46:users-sync', syncFromLocal);
    };
  }, [allUsers]);

  const buyerAccounts = useMemo(() => {
    const source = syncedStorageUsers.length > 0 ? syncedStorageUsers : safeArray(allUsers);
    return source.filter((u) => u?.role === 'ROLE_SISWA' || u?.role === 'ROLE_PEMBELI');
  }, [syncedStorageUsers, allUsers]);

  // POS State
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS'>('CASH');
  const [cashGiven, setCashGiven] = useState<number>(0);
  const [handoverType, setHandoverType] = useState<HandoverType>('DIRECT');
  const [pickupDate, setPickupDate] = useState<string>(() => getLocalTodayDateStr());
  const [selectedBuyerId, setSelectedBuyerId] = useState<string>(() => buyerAccounts[0]?.id || '__WALKIN__');
  const [manualCustomerName, setManualCustomerName] = useState('Pelanggan Umum');

  useEffect(() => {
    if (selectedBuyerId === '__WALKIN__') return;
    if (buyerAccounts.length === 0) {
      setSelectedBuyerId('__WALKIN__');
      return;
    }
    if (!selectedBuyerId || !buyerAccounts.some((b) => b.id === selectedBuyerId)) {
      setSelectedBuyerId(buyerAccounts[0].id);
    }
  }, [buyerAccounts, selectedBuyerId]);

  const selectedBuyer = buyerAccounts.find((b) => b.id === selectedBuyerId) || null;
  const resolvedCustomerName = selectedBuyer
    ? `${selectedBuyer.fullName}${selectedBuyer.kelas ? ` (${selectedBuyer.kelas})` : ''}`
    : manualCustomerName.trim() || 'Pelanggan Umum';

  // Pagination State for POS Product Catalog (10 items per page)
  const PAGE_SIZE = 10;
  const [productPage, setProductPage] = useState(1);

  // Mobile POS 2-Tab Navigation State ('catalog' vs 'cart')
  const [mobileTab, setMobileTab] = useState<'catalog' | 'cart'>('catalog');

  // Cart Multi-delete & Checkbox State
  const [selectedCartProductIds, setSelectedCartProductIds] = useState<string[]>([]);
  const [cartItemToDelete, setCartItemToDelete] = useState<{ product: Product; quantity: number } | null>(null);
  const [isBatchDeleteCartModalOpen, setIsBatchDeleteCartModalOpen] = useState(false);
  const [isClearCartModalOpen, setIsClearCartModalOpen] = useState(false);

  // Modals state
  const [receiptModal, setReceiptModal] = useState<Transaction | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [showQrisModal, setShowQrisModal] = useState(false);

  // Anti-Double Submit State (min 550ms cooldown)
  const [isProcessing, setIsProcessing] = useState(false);

  const safeProducts = safeArray<Product>(products);
  const safeCategories = safeArray(appCategories);

  // Sync active POS cart in real time when products are edited/deleted/restocked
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
      id: c.id,
      name: c.name,
      icon: getCategoryDisplayEmoji(c.name, c.icon),
    })),
  ];

  // Filter products
  const filteredProducts = safeProducts.filter((p) => {
    const matchesCat =
      selectedCategory === 'All' ||
      (p?.category ?? '').trim().toLowerCase() === selectedCategory.trim().toLowerCase();
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (p?.name ?? '').toLowerCase().includes(q) ||
      (p?.sku ?? '').toLowerCase().includes(q) ||
      (p?.category ?? '').toLowerCase().includes(q) ||
      (p?.barcode && p.barcode.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  // Paginated Products for POS Catalog (10 items per page)
  const totalProductPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safeProductPage = Math.min(Math.max(1, productPage), totalProductPages);
  const startProductIndex = (safeProductPage - 1) * PAGE_SIZE;
  const paginatedProducts = filteredProducts.slice(startProductIndex, startProductIndex + PAGE_SIZE);

  // Cart checkbox select all
  const isAllCartSelected = cart.length > 0 && cart.every((i) => selectedCartProductIds.includes(i.product.id));
  const isSomeCartSelected = cart.some((i) => selectedCartProductIds.includes(i.product.id)) && !isAllCartSelected;

  const handleToggleSelectAllCart = () => {
    if (isAllCartSelected) {
      setSelectedCartProductIds([]);
    } else {
      setSelectedCartProductIds(cart.map((i) => i.product.id));
    }
  };

  const handleToggleSelectCartItem = (productId: string) => {
    setSelectedCartProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  // Cart operations
  const addToCart = (product: Product) => {
    const liveProduct = safeProducts.find((p) => p.id === product.id) || product;
    if (liveProduct.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === liveProduct.id);
      if (existing) {
        if (existing.quantity >= liveProduct.stock) {
          addToast({
            type: 'warning',
            title: 'Batas Stok Tercapai',
            message: `Stok ${liveProduct.name} hanya tersedia ${liveProduct.stock} ${liveProduct.unit || 'unit'}.`,
          });
          return prev;
        }
        return prev.map((i) =>
          i.product.id === liveProduct.id ? { product: liveProduct, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product: liveProduct, quantity: 1 }];
    });
    addToast({
      type: 'success',
      title: 'Masuk Keranjang',
      message: `${liveProduct.name} ditambahkan ke transaksi.`,
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    const liveProduct = safeProducts.find((p) => p.id === productId);
    setCart((prev) => {
      return prev
        .map((i) => {
          if (i.product.id === productId) {
            const productRef = liveProduct || i.product;
            const newQty = i.quantity + delta;
            if (newQty > productRef.stock) {
              addToast({
                type: 'warning',
                title: 'Batas Stok',
                message: `Stok maksimal: ${productRef.stock} ${productRef.unit || 'unit'}.`,
              });
              return { ...i, product: productRef };
            }
            return { product: productRef, quantity: newQty };
          }
          return i;
        })
        .filter((i) => i.quantity > 0);
    });
  };

  const handleConfirmSingleDeleteCart = async () => {
    if (!cartItemToDelete || isProcessing) return;
    await runWithCooldown(setIsProcessing, async () => {
      setCart((prev) => prev.filter((i) => i.product.id !== cartItemToDelete.product.id));
      setSelectedCartProductIds((prev) => prev.filter((id) => id !== cartItemToDelete.product.id));
      addToast({
        type: 'warning',
        title: 'Item Dihapus',
        message: `${cartItemToDelete.product.name} telah dihapus dari keranjang.`,
      });
      setCartItemToDelete(null);
    }, 550);
  };

  const handleConfirmBatchDeleteCart = async () => {
    if (isProcessing) return;
    await runWithCooldown(setIsProcessing, async () => {
      const count = selectedCartProductIds.length;
      setCart((prev) => prev.filter((i) => !selectedCartProductIds.includes(i.product.id)));
      setSelectedCartProductIds([]);
      setIsBatchDeleteCartModalOpen(false);
      addToast({
        type: 'warning',
        title: 'Hapus Massal Berhasil',
        message: `${count} item terpilih berhasil dihapus dari keranjang.`,
      });
    }, 550);
  };

  const handleConfirmClearCart = async () => {
    if (isProcessing) return;
    await runWithCooldown(setIsProcessing, async () => {
      const count = cart.length;
      setCart([]);
      setSelectedCartProductIds([]);
      setIsClearCartModalOpen(false);
      addToast({
        type: 'warning',
        title: 'Keranjang Dikosongkan',
        message: `Seluruh ${count} item transaksi kasir berhasil dihapus.`,
      });
    }, 550);
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item?.product?.sellPrice ?? 0) * (item?.quantity ?? 0), 0);
  const cartTotalItems = cart.reduce((sum, item) => sum + (item?.quantity ?? 0), 0);
  const isCashShort = paymentMethod === 'CASH' && cart.length > 0 && cashGiven < cartTotal;
  const cashShortfall = Math.max(0, cartTotal - cashGiven);
  const changeAmount = paymentMethod === 'CASH' ? Math.max(0, cashGiven - cartTotal) : 0;

  const executePosCheckout = async (methodToProcess: 'CASH' | 'QRIS') => {
    await runWithCooldown(setIsProcessing, async () => {
      const res = await createPosSale(
        cart,
        methodToProcess,
        methodToProcess === 'CASH' ? cashGiven : cartTotal,
        resolvedCustomerName,
        {
          buyerId: selectedBuyer?.id,
          buyerUsername: selectedBuyer?.username,
          buyerNisn: selectedBuyer?.nisn,
          buyerClass: selectedBuyer?.kelas,
          handoverType,
          pickupDate: handoverType === 'PRE_ORDER' ? pickupDate : undefined,
        }
      );
      if (res.success && res.transaction) {
        setShowQrisModal(false);
        setReceiptOrder(res.order || null);
        setReceiptModal(res.transaction);
        setCart([]);
        setSelectedCartProductIds([]);
        setCashGiven(0);
        setHandoverType('DIRECT');
        setPickupDate(getLocalTodayDateStr());
        triggerCelebrationConfetti(0.65);
      }
    }, 550);
  };

  const handleCheckout = async () => {
    if (!cashierShiftAccess.canTransact) {
      addToast({
        type: 'warning',
        title: cashierShiftAccess.isLockedByOther ? 'Shift Kasir Terkunci' : 'Loket Belum Dibuka',
        message: cashierShiftAccess.bannerMessage,
      });
      return;
    }
    if (!cart.length || isProcessing) return;
    for (const item of cart) {
      const liveProd = safeProducts.find((p) => p.id === item.product.id) || item.product;
      if (liveProd.stock <= 0 || item.quantity > liveProd.stock) {
        addToast({
          type: 'warning',
          title: 'Stok Tidak Mencukupi',
          message: `Jumlah ${liveProd.name} di keranjang melebihi sisa stok tersedia (${Math.max(0, liveProd.stock)} ${liveProd.unit || 'unit'}).`,
        });
        return;
      }
    }
    if (handoverType === 'PRE_ORDER' && !pickupDate) {
      addToast({
        type: 'warning',
        title: 'Tanggal Pengambilan Wajib Diisi',
        message: 'Silakan pilih hari & tanggal pengambilan barang Pre-Order.',
      });
      return;
    }
    if (paymentMethod === 'CASH' && cashGiven < cartTotal) {
      addToast({
        type: 'warning',
        title: 'Uang Tunai Kurang',
        message: `Uang tunai belum mencukupi. Kurang: Rp ${formatCurrency(cartTotal - cashGiven)}`,
      });
      return;
    }

    if (paymentMethod === 'QRIS') {
      setShowQrisModal(true);
      return;
    }

    await executePosCheckout('CASH');
  };

  return (
    <div className="space-y-5">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5 flex-wrap">
            <span>Kasir Penjualan (POS)</span>
            {cashierShiftAccess.canTransact ? (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Loket Buka</span>
              </span>
            ) : cashierShiftAccess.isLockedByOther ? (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 font-bold border border-amber-300 dark:border-amber-800 inline-flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>Shift Terkunci</span>
              </span>
            ) : (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 font-bold border border-rose-200 dark:border-rose-800 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                <span>Loket Tutup</span>
              </span>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Selamat bertugas, <strong className="text-slate-800 dark:text-slate-200">{currentUser?.fullName}</strong>! 👋 Siap melayani transaksi koperasi hari ini.
          </p>
        </div>
      </div>

      {!cashierShiftAccess.canTransact && (
        <div
          className={`p-4 rounded-2xl border flex items-start gap-3 text-xs sm:text-sm ${
            cashierShiftAccess.isLockedByOther
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
          }`}
        >
          <Lock className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-extrabold">
              {cashierShiftAccess.isLockedByOther
                ? 'Akses Transaksi POS Dinonaktifkan'
                : 'Loket Kasir Belum Dibuka'}
            </div>
            <div className="text-xs leading-relaxed">
              {cashierShiftAccess.bannerMessage}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Segmented 2-Tab Navigation for Cashier */}
      <div className="lg:hidden flex items-center p-1 rounded-2xl bg-slate-200/80 dark:bg-slate-800/80 border border-slate-300/80 dark:border-slate-700 shadow-inner mb-4">
        <button
          onClick={() => setMobileTab('catalog')}
          className={`touch-target flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
            mobileTab === 'catalog'
              ? 'bg-primary text-white shadow-primary'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Daftar Barang</span>
        </button>
        <button
          onClick={() => setMobileTab('cart')}
          className={`touch-target flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all relative ${
            mobileTab === 'cart'
              ? 'bg-primary text-white shadow-primary'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>🧾 Ringkasan Struk / Keranjang</span>
          {cartTotalItems > 0 && (
            <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
              {cartTotalItems}
            </span>
          )}
        </button>
      </div>

      {/* Main POS Interface: Left Product Grid (65%), Right Cart Drawer (35%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Category Pills, Search, and Product Grid */}
        <div className={`${mobileTab === 'catalog' ? 'block' : 'hidden'} lg:block lg:col-span-8 space-y-4`}>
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
                placeholder="Cari nama barang, kode SKU, atau scan barcode..."
                className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
              />
            </div>

            {/* Category Filter Horizontal Scroll */}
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

          {/* Product Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {paginatedProducts.map((prod) => {
              const inCart = cart.find((i) => i.product.id === prod.id);
              const isOut = prod.stock <= 0;
              const isLow = prod.stock > 0 && prod.stock <= prod.minStock;
              const unitLabel = prod.unit || 'unit';

              return (
                <div
                  key={prod.id}
                  onClick={() => !isOut && addToCart(prod)}
                  className={`p-3 rounded-2xl bg-white dark:bg-slate-900 border transition-all relative flex flex-col justify-between group ${
                    isOut
                      ? 'opacity-65 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                      : 'border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-md cursor-pointer'
                  }`}
                >
                  <div>
                    {/* Thumbnail Image */}
                    <div className="h-28 w-full rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 relative mb-2.5">
                      <SafeImage
                        src={prod.imageUrl}
                        alt={prod.name}
                        type="product"
                        productName={prod.name}
                        productCategory={prod.category}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 backdrop-blur-xs z-10 shadow-xs max-w-[55%] truncate">
                        {getCategoryDisplayEmoji(prod.category)} {prod.category}
                      </span>
                      <ProductBadges product={prod} position="top-left" />
                    </div>

                    <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 leading-tight">
                      {prod.name}
                    </h3>
                    <div className="mt-1 flex items-center justify-between gap-1.5 flex-wrap">
                      <p className="text-[10px] text-slate-400 font-mono truncate">{prod.sku}</p>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                          isOut
                            ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                            : isLow
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                            : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {isOut ? `Stok: 0 ${unitLabel}` : `Stok: ${prod.stock} ${unitLabel}`}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="font-extrabold text-xs text-primary">
                      Rp {formatCurrency(prod?.sellPrice)}
                    </div>

                    {inCart ? (
                      <span className="w-6 h-6 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center shadow-primary">
                        {inCart.quantity}
                      </span>
                    ) : isOut ? (
                      <button
                        type="button"
                        disabled
                        className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 text-[10px] font-bold cursor-not-allowed"
                      >
                        Stok Habis
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-primary group-hover:text-white transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Footer for POS Product Catalog */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <Pagination
              currentPage={safeProductPage}
              totalItems={filteredProducts.length}
              pageSize={PAGE_SIZE}
              onPageChange={setProductPage}
              itemLabel="produk"
            />
          </div>
        </div>

        {/* Right Column: Checkout Cart Drawer */}
        <div className={`${mobileTab === 'cart' ? 'block' : 'hidden'} lg:block lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs p-4 sm:p-5 space-y-4 sticky top-4`}>
          {/* Mobile Back Button to Catalog */}
          <div className="lg:hidden flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <button
              onClick={() => setMobileTab('catalog')}
              className="touch-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition active:scale-95"
            >
              <span>← Kembali Pilih Barang</span>
            </button>
            <span className="text-xs font-bold text-primary font-mono">
              {cartTotalItems} Item
            </span>
          </div>

          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-indigo-600" />
              <span>Keranjang Kasir</span>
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

          {/* Selection toolbar in Cart */}
          {cart.length > 0 && (
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 text-xs">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isAllCartSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = isSomeCartSelected;
                  }}
                  onChange={handleToggleSelectAllCart}
                  className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 dark:border-slate-700 cursor-pointer"
                />
                <span>Pilih Semua ({cart.length})</span>
              </label>

              {selectedCartProductIds.length > 0 && (
                <button
                  onClick={() => setIsBatchDeleteCartModalOpen(true)}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Terpilih ({selectedCartProductIds.length})</span>
                </button>
              )}
            </div>
          )}

          {/* Customer / Buyer dynamic selector from localStorage */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
              Nama Siswa / Pembeli
            </label>
            <select
              value={selectedBuyerId}
              onChange={(e) => setSelectedBuyerId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:outline-hidden focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              {buyerAccounts.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.fullName} ({b.nisn || b.username || b.id}{b.kelas ? ` • ${b.kelas}` : ''})
                </option>
              ))}
              <option value="__WALKIN__">Pelanggan Umum / Tamu (Input Manual)</option>
            </select>
            {selectedBuyerId === '__WALKIN__' && (
              <input
                type="text"
                value={manualCustomerName}
                onChange={(e) => setManualCustomerName(e.target.value)}
                placeholder="Ketik nama pembeli umum..."
                className="w-full px-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
            )}
          </div>

          {/* Items list */}
          <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
            {cart.length === 0 ? (
              <EmptyState
                emoji="🛒"
                title="Keranjang kasir masih kosong"
                description="Silakan pilih barang di sebelah kiri untuk memulai transaksi."
              />
            ) : (
              cart.map((item) => {
                const isItemChecked = selectedCartProductIds.includes(item.product.id);
                return (
                  <div
                    key={item.product.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-xs transition ${
                      isItemChecked
                        ? 'bg-rose-50/30 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-100 dark:border-slate-700/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isItemChecked}
                      onChange={() => handleToggleSelectCartItem(item.product.id)}
                      className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 dark:border-slate-700 cursor-pointer mr-2 shrink-0"
                    />

                    <div className="min-w-0 flex-1 mr-2">
                      <h4 className="font-bold text-slate-900 dark:text-white truncate">
                        {item.product.name}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        @ Rp {formatCurrency(item?.product?.sellPrice)}
                      </p>
                    </div>

                    {/* Quantity Controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => updateCartQty(item.product.id, -1)}
                        className="p-1 rounded-md bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center font-bold text-slate-900 dark:text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.product.id, 1)}
                        disabled={item.quantity >= (safeProducts.find((p) => p.id === item.product.id)?.stock ?? item.product.stock)}
                        title="Batas stok maksimal"
                        className="p-1 rounded-md bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => setCartItemToDelete(item)}
                        className="p-1 text-slate-400 hover:text-rose-500 ml-1 transition"
                        title="Hapus dari Keranjang"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Jenis Pengambilan Barang (Ambil Langsung vs Pre-Order) */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Pengambilan Barang
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setHandoverType('DIRECT')}
                className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  handoverType === 'DIRECT'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Ambil Langsung</span>
              </button>
              <button
                type="button"
                onClick={() => setHandoverType('PRE_ORDER')}
                className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  handoverType === 'PRE_ORDER'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Ambil Nanti (PO)</span>
              </button>
            </div>

            {handoverType === 'PRE_ORDER' && (
              <div className="p-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 space-y-1.5">
                <label className="text-[11px] font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" />
                  <span>Hari &amp; Tanggal Pengambilan</span>
                </label>
                <IndonesianDateInput
                  min={getLocalTodayDateStr()}
                  value={pickupDate}
                  onChange={setPickupDate}
                  ariaLabel="Hari & Tanggal Pengambilan POS Pre-Order"
                />
                {pickupDate && (
                  <p className="text-[11px] font-extrabold text-amber-800 dark:text-amber-300">
                    Jadwal: {formatIndonesianDateLabel(pickupDate)}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Payment Method Selector (CASH & QRIS ONLY) */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Metode Pembayaran
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('CASH')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  paymentMethod === 'CASH'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Banknote className="w-4 h-4" />
                <span>Tunai (Cash)</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('QRIS')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  paymentMethod === 'QRIS'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>QRIS Koperasi</span>
              </button>
            </div>
          </div>

          {/* Cash Input & Quick Denomination Buttons (if CASH) */}
          {paymentMethod === 'CASH' ? (
            <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="text-slate-700 dark:text-slate-300 font-bold">Uang Diterima (Rp):</span>
                <div className="relative flex-1 max-w-[175px]">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                    Rp
                  </span>
                  <input
                    type="number"
                    min={0}
                    onKeyDown={preventNegativeNumberKeyDown}
                    value={cashGiven || ''}
                    onChange={(e) => setCashGiven(safeNonNegativeNumber(e.target.value, 0))}
                    placeholder="Contoh: 50000"
                    className="w-full pl-8 pr-2.5 py-1.5 text-right font-black rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white text-xs placeholder:font-normal outline-hidden focus:ring-2 focus:ring-primary shadow-xs"
                  />
                </div>
              </div>

              {/* Quick Cash Buttons */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider block">
                  Pecahan Cepat:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCashGiven(cartTotal)}
                    className={`py-2 px-2 rounded-xl border text-xs font-bold transition active:scale-95 flex items-center justify-center gap-1 cursor-pointer ${
                      cashGiven === cartTotal && cartTotal > 0
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-emerald-500'
                    }`}
                  >
                    <span>⚡</span>
                    <span>Uang Pas</span>
                  </button>
                  {[10000, 20000, 50000, 100000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashGiven(amt)}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold transition active:scale-95 flex items-center justify-center cursor-pointer ${
                        cashGiven === amt
                          ? 'bg-primary text-white border-primary shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-primary'
                      }`}
                    >
                      Rp {formatCurrency(amt)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Change calculation */}
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-400 font-semibold">Kembalian:</span>
                  <span className="font-black text-sm text-emerald-600 dark:text-emerald-400">
                    Rp {formatCurrency(changeAmount)}
                  </span>
                </div>
                {isCashShort && (
                  <div className="px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center justify-between">
                    <span>Uang Tunai Kurang:</span>
                    <span className="font-mono">Rp {formatCurrency(cashShortfall)}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/70 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-sky-800 dark:text-sky-300">
                <QrCode className="w-4 h-4 shrink-0" />
                <span>Pembayaran QRIS Koperasi SMKN 46</span>
              </div>
              <p className="text-[11px] text-sky-700 dark:text-sky-400 leading-relaxed">
                Kode QRIS koperasi akan ditampilkan setelah Anda menekan tombol checkout di bawah.
              </p>
            </div>
          )}

          {/* Subtotal & Checkout Button */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                Total Belanja:
              </span>
              <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                Rp {formatCurrency(cartTotal)}
              </span>
            </div>

            <button
              onClick={handleCheckout}
              disabled={cart.length === 0 || isProcessing || !cashierShiftAccess.canTransact || isCashShort}
              className="w-full py-3 px-4 rounded-2xl bg-primary hover:bg-primary-hover active:scale-98 text-white font-bold text-sm shadow-primary transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {!cashierShiftAccess.canTransact ? (
                <>
                  <Lock className="w-4 h-4" />
                  <span>
                    {cashierShiftAccess.isLockedByOther
                      ? 'Terkunci (Shift Dipegang Kasir Lain)'
                      : 'Buka Loket Shift Terlebih Dahulu'}
                  </span>
                </>
              ) : isCashShort ? (
                <>
                  <Banknote className="w-4 h-4" />
                  <span>Uang Tunai Kurang (Rp {formatCurrency(cashShortfall)})</span>
                </>
              ) : paymentMethod === 'QRIS' ? (
                <>
                  <QrCode className="w-4 h-4" />
                  <span>{isProcessing ? 'Memproses...' : 'Tampilkan QRIS & Bayar'}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isProcessing ? 'Memproses Transaksi...' : 'Selesaikan Transaksi (Cetak Nota)'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Floating Quick Action Bar on Mobile when items are in cart */}
      {cart.length > 0 && mobileTab === 'catalog' && (
        <div className="lg:hidden fixed bottom-4 left-3 right-3 max-w-[calc(100vw-1.5rem)] mx-auto z-30 animate-in slide-in-from-bottom duration-200">
          <div className="p-3 rounded-2xl bg-slate-900 text-white dark:bg-slate-800 shadow-2xl flex items-center justify-between gap-2 border border-slate-700/80 dark:border-slate-700 pb-safe">
            <div className="flex items-center gap-2.5 pl-1 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-primary">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-slate-300 leading-tight">
                  {cartTotalItems} item terpilih
                </div>
                <div className="text-sm font-extrabold text-emerald-400 font-mono leading-tight truncate">
                  Rp {formatCurrency(cartTotal)}
                </div>
              </div>
            </div>
            <button
              onClick={() => setMobileTab('cart')}
              className="touch-target px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-black text-xs shadow-primary transition flex items-center gap-1.5 shrink-0 active:scale-95"
            >
              <span>Lihat Struk</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODAL: Pembayaran QRIS Koperasi */}
      {showQrisModal && (
        <QrisPaymentModal
          totalAmount={cartTotal}
          qrisConfig={qrisConfig}
          buyerName={resolvedCustomerName}
          subtitle={
            handoverType === 'PRE_ORDER'
              ? `POS Pre-Order • Ambil: ${formatIndonesianDateLabel(pickupDate)}`
              : 'Transaksi POS Langsung di Koperasi'
          }
          merchantWarningText="⚠️ Cek notifikasi masuk di HP GoPay Merchant Koperasi sebelum menekan konfirmasi."
          isProcessing={isProcessing}
          onConfirmPaid={() => executePosCheckout('QRIS')}
          onClose={() => setShowQrisModal(false)}
        />
      )}

      {/* MODAL: Cetak Struk / Nota Kasir (Dengan QR Pass jika Pre-Order) */}
      {(receiptModal || receiptOrder) && (
        <DigitalReceiptModal
          order={receiptOrder}
          transaction={receiptModal}
          showPrintButton={true}
          onClose={() => {
            setReceiptModal(null);
            setReceiptOrder(null);
          }}
        />
      )}

      {/* MODAL: Konfirmasi Hapus Item Tunggal dari Keranjang */}
      {cartItemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Hapus Item dari Keranjang?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                Apakah Anda yakin ingin menghapus 1 data ini secara permanen dari keranjang belanja?
                <br />
                <strong className="text-slate-900 dark:text-white font-semibold">
                  {cartItemToDelete.product.name} ({cartItemToDelete.quantity} unit)
                </strong>
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setCartItemToDelete(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleConfirmSingleDeleteCart}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-lg shadow-rose-600/30 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isProcessing ? 'Menghapus...' : 'Hapus Item'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Konfirmasi Hapus Massal Item dari Keranjang */}
      {isBatchDeleteCartModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Hapus {selectedCartProductIds.length} Item Terpilih?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                Apakah Anda yakin ingin menghapus {selectedCartProductIds.length} data ini secara permanen dari keranjang belanja?
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setIsBatchDeleteCartModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleConfirmBatchDeleteCart}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-lg shadow-rose-600/30 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isProcessing ? 'Menghapus...' : 'Hapus Semua Terpilih'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Konfirmasi Kosongkan Seluruh Keranjang */}
      {isClearCartModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Kosongkan Seluruh Keranjang?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                Apakah Anda yakin ingin menghapus seluruh {cart.length} data ini secara permanen dari keranjang belanja transaksi kasir?
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setIsClearCartModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleConfirmClearCart}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-lg shadow-rose-600/30 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isProcessing ? 'Mengosongkan...' : 'Kosongkan Keranjang'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
