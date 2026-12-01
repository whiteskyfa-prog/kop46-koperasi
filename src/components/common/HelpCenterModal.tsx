import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  HelpCircle,
  X,
  ChevronDown,
  MessageCircle,
  Wallet,
  QrCode,
  KeyRound,
  ShieldCheck,
  Inbox,
  Send,
  CheckCircle2,
  Clock,
  Reply,
  Search,
  RotateCcw,
  Shield,
  Store,
  GraduationCap,
  Crown,
  Sparkles,
  FileText,
  ArrowRight,
  Users,
} from 'lucide-react';
import { useApp, normalizeTicketRole, getTicketRoleLabel } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { SupportTicket, SupportTicketStatus, UserRole } from '../../types';
import { safeArray } from '../../utils/safeDataUtils';

interface HelpCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type HelpCenterTab = 'INBOX' | 'SEND';

interface FaqItem {
  id: string;
  title: string;
  icon: React.ElementType;
  colorClass: string;
  steps: string[];
}

const FAQ_ITEMS_PEMBELI: FaqItem[] = [
  {
    id: 'topup',
    title: '1. Cara Top-Up Saldo E-Wallet di Kasir',
    icon: Wallet,
    colorClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
    steps: [
      'Datang ke Loket Kasir Koperasi SMKN 46 pada jam operasional atau istirahat sekolah dengan membawa uang tunai.',
      'Sebutkan Nama Lengkap, Kelas, atau NISN Anda kepada petugas Kasir yang bertugas.',
      'Serahkan uang tunai sesuai nominal Top-Up (bebas biaya admin Rp 0).',
      'Saldo E-Wallet Kop46 Anda akan langsung bertambah secara real-time dan struk bukti mutasi dapat dilihat di menu E-Wallet / Mutasi.',
    ],
  },
  {
    id: 'preorder',
    title: '2. Cara Belanja & Ambil Pesanan Pre-Order',
    icon: QrCode,
    colorClass: 'bg-indigo-50 dark:bg-indigo-950/60 text-primary',
    steps: [
      'Buka menu Katalog Pre-Order, pilih barang kebutuhan sekolah (seragam, modul, ATK, atau snack), lalu klik Pesan.',
      'Buka Keranjang Pre-Order, pastikan item tercentang, lalu tekan tombol "Bayar & Dapatkan QR Pass".',
      'Masukkan 6-digit PIN Keamanan Transaksi Anda untuk memverifikasi pembayaran E-Wallet.',
      'Buka Tiket QR Pass yang berstatus "TIKET VALID - LIVE" dan tunjukkan ke petugas Kasir di loket untuk mengambil barang Anda.',
    ],
  },
  {
    id: 'forgot-pin',
    title: '3. Lupa PIN Transaksi 6-Digit',
    icon: KeyRound,
    colorClass: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
    steps: [
      'PIN Transaksi bawaan (default) untuk seluruh akun siswa/pembeli yang baru terdaftar adalah 201208.',
      'Anda dapat mengganti PIN tersebut kapan saja melalui menu Profil atau E-Wallet dengan menekan tombol "Ubah PIN Transaksi".',
      'Jika lupa PIN setelah mengubahnya, kirim pesan bantuan ke Admin atau Kasir melalui tab "Kirim Bantuan".',
    ],
  },
];

const FAQ_ITEMS_STAFF: FaqItem[] = [
  {
    id: 'kasir-ops',
    title: '1. Verifikasi QR Pass & Pembayaran POS Loket',
    icon: QrCode,
    colorClass: 'bg-indigo-50 dark:bg-indigo-950/60 text-primary',
    steps: [
      'Masuk ke menu POS & Verifikasi QR Pass untuk memproses pembelian tunai/QRIS maupun pengambilan pesanan Pre-Order siswa.',
      'Pastikan status tiket siswa berstatus PAID / READY_FOR_PICKUP sebelum menyerahkan barang fisik.',
      'Gunakan menu Top-Up Saldo Siswa untuk mengisi saldo E-Wallet anggota secara langsung dengan bukti mutasi otomatis.',
    ],
  },
  {
    id: 'stok-admin',
    title: '2. Koordinasi Stok Gudang & Lintas Role',
    icon: FileText,
    colorClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
    steps: [
      'Gunakan tab "Kirim Bantuan" untuk mengirim pesan koordinasi langsung ke Admin, Kasir, Kepala Sekolah, maupun Pembeli/Siswa.',
      'Semua pesan masuk dan balasan otomatis tersinkronisasi dan ditandai status "Dibalas / Selesai" setelah ditindaklanjuti.',
    ],
  },
  {
    id: 'akun-keamanan',
    title: '3. Kendala Akun, Pembekuan, atau Laporan Keuangan',
    icon: ShieldCheck,
    colorClass: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
    steps: [
      'Permintaan reset password akun anggota atau buka blokir akun (FROZEN) ditangani oleh Administrator Kop46.',
      'Gunakan tab "Kirim Bantuan" atau hubungi Admin via WhatsApp resmi untuk eskalasi cepat.',
    ],
  },
];

interface TargetRoleOption {
  value: UserRole;
  label: string;
  desc: string;
}

const ALL_TARGET_ROLE_OPTIONS: TargetRoleOption[] = [
  { value: 'ROLE_ADMIN', label: 'Admin Koperasi', desc: 'Pengelola sistem, stok gudang & akun' },
  { value: 'ROLE_KASIR', label: 'Kasir Loket', desc: 'Operasional kasir, top-up & pengambilan QR Pass' },
  { value: 'ROLE_KEPSEK', label: 'Kepala Sekolah', desc: 'Pimpinan & pengawas laporan eksekutif' },
  { value: 'ROLE_PEMBELI', label: 'Pembeli / Siswa', desc: 'Anggota pembeli & siswa SMKN 46' },
];

function getRoleMeta(role?: UserRole) {
  const canonical = normalizeTicketRole(role);
  switch (canonical) {
    case 'ROLE_ADMIN':
      return {
        label: 'Admin Koperasi',
        shortLabel: 'Admin',
        icon: Shield,
        badgeClass:
          'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800',
      };
    case 'ROLE_KASIR':
      return {
        label: 'Kasir Loket',
        shortLabel: 'Kasir',
        icon: Store,
        badgeClass:
          'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800',
      };
    case 'ROLE_KEPSEK':
      return {
        label: 'Kepala Sekolah',
        shortLabel: 'Kepsek',
        icon: Crown,
        badgeClass:
          'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
      };
    default:
      return {
        label: 'Pembeli / Siswa',
        shortLabel: 'Pembeli',
        icon: GraduationCap,
        badgeClass:
          'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/70 dark:text-cyan-300 dark:border-cyan-800',
      };
  }
}

function formatDateTimeId(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRelativeTimeId(iso?: string): string {
  if (!iso) return '';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} hari lalu`;
}

export const HelpCenterModal: React.FC<HelpCenterModalProps> = ({ isOpen, onClose }) => {
  const { currentUser } = useAuth();
  const {
    headerConfig,
    supportTickets,
    submitSupportTicket,
    replySupportTicket,
    updateSupportTicketStatus,
    addToast,
  } = useApp();

  const myCanonicalRole = normalizeTicketRole(currentUser?.role);
  const isPembeli = myCanonicalRole === 'ROLE_PEMBELI';
  const isAdmin = myCanonicalRole === 'ROLE_ADMIN';

  // Role-based allowed target options:
  // Pembeli CANNOT send to Pembeli (only Admin, Kasir, Kepsek).
  // Admin, Kasir, Kepsek CAN send to Admin, Kasir, Kepsek, and Pembeli.
  const allowedTargetOptions = useMemo(() => {
    if (isPembeli) {
      return ALL_TARGET_ROLE_OPTIONS.filter((opt) => opt.value !== 'ROLE_PEMBELI');
    }
    return ALL_TARGET_ROLE_OPTIONS;
  }, [isPembeli]);

  // Modal Tabs (All roles have both Tabs!)
  const [activeTab, setActiveTab] = useState<HelpCenterTab>('INBOX');

  // Send Tab states
  const [targetRole, setTargetRole] = useState<UserRole>(isAdmin ? 'ROLE_KASIR' : 'ROLE_ADMIN');
  const [ticketCategory, setTicketCategory] = useState<string>(
    isPembeli ? 'Pre-Order & QR Pass' : 'Stok & Operasional Kasir'
  );
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);

  // FAQ Collapsible inside Tab Kirim Bantuan
  const [showFaqSection, setShowFaqSection] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string>(isPembeli ? 'topup' : 'kasir-ops');

  // Inbox Tab states
  const [statusFilter, setStatusFilter] = useState<'ALL' | SupportTicketStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  // Sync default targetRole whenever active user role changes
  useEffect(() => {
    if (isPembeli && targetRole === 'ROLE_PEMBELI') {
      setTargetRole('ROLE_ADMIN');
    } else if (isAdmin && targetRole === 'ROLE_ADMIN') {
      setTargetRole('ROLE_KASIR');
    } else if (!isAdmin && targetRole !== 'ROLE_ADMIN' && !allowedTargetOptions.some((o) => o.value === targetRole)) {
      setTargetRole('ROLE_ADMIN');
    }
  }, [currentUser?.role, isPembeli, isAdmin, allowedTargetOptions, targetRole]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const allTickets = useMemo(() => {
    return [...safeArray(supportTickets)].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [supportTickets]);

  // Tickets addressed to the current user's role (excluding tickets sent by the current user themselves)
  const incomingTickets = useMemo(() => {
    const myUsernameLower = (currentUser?.username || '').toLowerCase();
    return allTickets.filter((t) => {
      const ticketTarget = normalizeTicketRole(t?.targetRole || 'ROLE_ADMIN');
      const isSameSender =
        (currentUser?.id && t?.senderId === currentUser.id) ||
        (myUsernameLower &&
          Boolean(t?.senderUsername) &&
          (t.senderUsername || '').toLowerCase() === myUsernameLower);
      return ticketTarget === myCanonicalRole && !isSameSender;
    });
  }, [allTickets, myCanonicalRole, currentUser?.id, currentUser?.username]);

  // Tickets sent BY the current user
  const mySentTickets = useMemo(() => {
    if (!currentUser) return [];
    const myUsernameLower = (currentUser?.username || '').toLowerCase();
    return allTickets.filter(
      (t) =>
        t?.senderId === currentUser.id ||
        (myUsernameLower &&
          Boolean(t?.senderUsername) &&
          (t.senderUsername || '').toLowerCase() === myUsernameLower)
    );
  }, [allTickets, currentUser]);

  // Replies automatically returned to the original sender (displayed in sender's Inbox + Sent History)
  const myRepliedTickets = useMemo(() => {
    return mySentTickets.filter((t) => Boolean(t.adminReply) || t.status === 'RESOLVED');
  }, [mySentTickets]);

  const incomingWaitingCount = useMemo(
    () => incomingTickets.filter((t) => t.status === 'WAITING').length,
    [incomingTickets]
  );

  const incomingResolvedCount = useMemo(
    () => incomingTickets.filter((t) => t.status === 'RESOLVED').length,
    [incomingTickets]
  );

  const filteredIncomingTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return incomingTickets.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (t.senderName || '').toLowerCase().includes(q) ||
        (t.senderUsername || '').toLowerCase().includes(q) ||
        (t.subject || '').toLowerCase().includes(q) ||
        (t.message || '').toLowerCase().includes(q) ||
        (t.ticketCode || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q)
      );
    });
  }, [incomingTickets, statusFilter, searchQuery]);

  if (!isOpen) return null;

  const currentRoleMeta = getRoleMeta(currentUser?.role);
  const CurrentRoleIcon = currentRoleMeta.icon;
  const faqList = isPembeli ? FAQ_ITEMS_PEMBELI : FAQ_ITEMS_STAFF;

  // Format WhatsApp number cleanly (digits only, fallback 6281234567890)
  const rawNumber = (headerConfig?.csWhatsapp || '6281234567890').replace(/\D/g, '');
  const normalizedWa = rawNumber.startsWith('0')
    ? `62${rawNumber.slice(1)}`
    : rawNumber || '6281234567890';
  const waHref = `https://wa.me/${normalizedWa}?text=Halo%20Admin%20Kop46,%20saya%20${encodeURIComponent(
    currentUser?.fullName || 'Anggota'
  )}%20butuh%20bantuan%20sistem%20koperasi`;

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingTicket) return;

    // Extra defensive check on frontend
    if (isPembeli && normalizeTicketRole(targetRole) === 'ROLE_PEMBELI') {
      addToast({
        type: 'error',
        title: 'Tujuan Tidak Diizinkan',
        message: 'Pembeli hanya dapat mengirim pesan bantuan ke Admin, Kasir, atau Kepala Sekolah.',
      });
      return;
    }

    setSubmittingTicket(true);
    const res = await submitSupportTicket({
      targetRole,
      category: ticketCategory,
      subject: ticketSubject,
      message: ticketMessage,
    });
    setSubmittingTicket(false);

    if (res.success) {
      setTicketSubject('');
      setTicketMessage('');
    } else {
      addToast({
        type: 'error',
        title: 'Gagal Mengirim Pesan',
        message: res.message,
      });
    }
  };

  const handleSendReply = async (ticket: SupportTicket, markResolved: boolean) => {
    if (replySubmitting) return;
    if (!replyDraft.trim()) {
      addToast({
        type: 'warning',
        title: 'Balasan Kosong',
        message: 'Harap tulis pesan balasan untuk pengirim terlebih dahulu.',
      });
      return;
    }
    setReplySubmitting(true);
    const res = await replySupportTicket(ticket.id, replyDraft, markResolved);
    setReplySubmitting(false);

    if (res.success) {
      setActiveReplyId(null);
      setReplyDraft('');
    } else {
      addToast({
        type: 'error',
        title: 'Gagal Membalas',
        message: res.message,
      });
    }
  };

  const modalContent = (
    /* 1. OVERLAY PEMBUNGKUS UTAMA: PRESISI DI TENGAH DENGAN Z-[99999] & BACKDROP BLUR TEBAL */
    <div
      className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-2xl flex items-center justify-center p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-center-modal-title"
    >
      {/* Click outside backdrop overlay listener */}
      <div className="absolute inset-0 -z-10" onClick={onClose} />

      {/* KOTAK MODAL UTAMA: max-w-4xl w-full max-h-[85vh] rounded-2xl */}
      <div className="relative max-w-4xl w-full max-h-[85vh] rounded-2xl overflow-hidden shadow-2xl border border-white/20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl flex flex-col transition-all duration-300">
        {/* HEADER MODAL (SELALU TERLIHAT UTUH DI ATAS) */}
        <div className="p-5 sm:p-6 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50/70 dark:bg-slate-800/40">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-primary to-emerald-500 text-white flex items-center justify-center shadow-lg shadow-primary/25 shrink-0">
              {activeTab === 'INBOX' ? <Inbox className="w-5 h-5" /> : <HelpCircle className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="help-center-modal-title"
                  className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight"
                >
                  Pusat Bantuan Lintas Role Kop46
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black border shadow-xs ${
                    incomingWaitingCount > 0
                      ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800'
                      : 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>
                    {incomingWaitingCount > 0 ? `${incomingWaitingCount} Pesan Masuk` : 'Komunikasi Aktif'}
                  </span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                Kirim & terima pesan bantuan antar role (Admin, Kepala Sekolah, Kasir, dan Pembeli)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold transition active:scale-95 border border-slate-200/60 dark:border-slate-700 shrink-0"
            aria-label="Tutup Pusat Bantuan"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Tutup</span>
          </button>
        </div>

        {/* SUB-BANNER ROLE + 2 TAB NAVIGASI UTAMA */}
        <div className="px-5 sm:px-6 py-3 bg-slate-100/70 dark:bg-slate-800/60 border-b border-slate-200/60 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          {/* 2 Tabs for ALL Roles */}
          <div className="inline-flex p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 shadow-xs self-start">
            <button
              type="button"
              onClick={() => setActiveTab('INBOX')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold transition ${
                activeTab === 'INBOX'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Kotak Masuk (Terima Bantuan)</span>
              {(incomingWaitingCount > 0 || myRepliedTickets.length > 0) && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                    activeTab === 'INBOX'
                      ? 'bg-white text-primary'
                      : incomingWaitingCount > 0
                      ? 'bg-amber-500 text-white'
                      : 'bg-emerald-500 text-white'
                  }`}
                >
                  {incomingWaitingCount > 0 ? incomingWaitingCount : myRepliedTickets.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('SEND')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold transition ${
                activeTab === 'SEND'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim Bantuan</span>
              {mySentTickets.length > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                    activeTab === 'SEND'
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {mySentTickets.length}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-extrabold text-[10px] uppercase tracking-wider">
              <CurrentRoleIcon className="w-3 h-3" />
              <span>{currentRoleMeta.label}</span>
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate hidden md:inline">
              {currentUser?.fullName || 'Pengguna'}
            </span>
          </div>
        </div>

        {/* AREA ISI TENGAH (DAPAT DI-SCROLL RAPI DENGAN SPACE LEGA) */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 custom-scrollbar space-y-5">
          {activeTab === 'INBOX' ? (
            /* =========================================================
               TAB 1: KOTAK MASUK (TERIMA BANTUAN) — SEMUA ROLE
               ========================================================= */
            <>
              {/* Filter & Pencarian Kotak Masuk */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('ALL')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      statusFilter === 'ALL'
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    Semua Masuk ({incomingTickets.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('WAITING')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
                      statusFilter === 'WAITING'
                        ? 'bg-amber-500 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Menunggu ({incomingWaitingCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('RESOLVED')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
                      statusFilter === 'RESOLVED'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Dibalas / Selesai ({incomingResolvedCount})</span>
                  </button>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama pengirim, judul bantuan, atau isi pesan..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-primary"
                  />
                </div>
              </div>

              {/* Daftar Pesan Bantuan Masuk untuk Role Ini */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Pesan Bantuan Masuk ke {currentRoleMeta.label} ({filteredIncomingTickets.length})
                  </span>
                </div>

                {filteredIncomingTickets.length === 0 ? (
                  <div className="py-10 px-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
                    <Inbox className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      Belum ada pesan bantuan masuk untuk role {currentRoleMeta.label}
                    </p>
                    <p className="text-xs text-slate-400">
                      Setiap pesan yang dikirimkan ke {currentRoleMeta.label} akan langsung muncul di sini.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {filteredIncomingTickets.map((ticket) => {
                      const senderMeta = getRoleMeta(ticket.senderRole);
                      const targetMeta = getRoleMeta(ticket.targetRole);
                      const SenderIcon = senderMeta.icon;
                      const isWaiting = ticket.status === 'WAITING';
                      const isReplying = activeReplyId === ticket.id;

                      return (
                        <div
                          key={ticket.id}
                          className={`p-4 sm:p-5 rounded-2xl border transition-all space-y-3 ${
                            isWaiting
                              ? 'border-amber-200/90 dark:border-amber-800/60 bg-white dark:bg-slate-900 shadow-sm'
                              : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60'
                          }`}
                        >
                          {/* Top Bar: Pengirim, Role, Waktu, Status */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                                {ticket.senderName}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${senderMeta.badgeClass}`}
                              >
                                <SenderIcon className="w-3 h-3" />
                                <span>{senderMeta.label}</span>
                              </span>
                              {ticket.senderClass && (
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                                  • {ticket.senderClass}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[11px] font-mono text-slate-400">
                                #{ticket.ticketCode}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                                  isWaiting
                                    ? 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700'
                                }`}
                              >
                                {isWaiting ? (
                                  <>
                                    <Clock className="w-3 h-3" />
                                    <span>Menunggu</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Dibalas / Selesai</span>
                                  </>
                                )}
                              </span>
                            </div>
                          </div>

                          {/* Metadata waktu, tujuan & kategori */}
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-semibold text-slate-600 dark:text-slate-300">
                              {ticket.category}
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-primary">
                              <span>Kepada: {targetMeta.label}</span>
                            </span>
                            <span>•</span>
                            <span>
                              {formatDateTimeId(ticket.createdAt)}{' '}
                              <span className="text-slate-400">
                                ({formatRelativeTimeId(ticket.createdAt)})
                              </span>
                            </span>
                          </div>

                          {/* Judul & Isi Pesan */}
                          <div className="space-y-1">
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                              {ticket.subject}
                            </h4>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                              {ticket.message}
                            </p>
                          </div>

                          {/* Balasan Penerima */}
                          {ticket.adminReply && (
                            <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 space-y-1">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                                  <Reply className="w-3.5 h-3.5" />
                                  <span>
                                    Balasan {getTicketRoleLabel(ticket.repliedByRole || ticket.targetRole)} (
                                    {ticket.repliedBy || currentRoleMeta.label})
                                  </span>
                                </span>
                                {ticket.repliedAt && (
                                  <span className="text-emerald-700/70 dark:text-emerald-400/70">
                                    {formatDateTimeId(ticket.repliedAt)}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-emerald-950 dark:text-emerald-200 leading-relaxed whitespace-pre-line">
                                {ticket.adminReply}
                              </p>
                            </div>
                          )}

                          {/* Form Balas Inline */}
                          {isReplying && (
                            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5 animate-in fade-in duration-150">
                              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                                Tulis Balasan untuk {ticket.senderName} ({senderMeta.label})
                              </label>
                              <textarea
                                rows={3}
                                value={replyDraft}
                                onChange={(e) => setReplyDraft(e.target.value)}
                                placeholder="Ketik balasan atau solusi resmi di sini (otomatis terkirim ke pengirim)..."
                                className="w-full p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-primary"
                              />
                              <div className="flex flex-wrap items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveReplyId(null);
                                    setReplyDraft('');
                                  }}
                                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                                >
                                  Batal
                                </button>
                                <button
                                  type="button"
                                  disabled={replySubmitting}
                                  onClick={() => handleSendReply(ticket, false)}
                                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-bold transition disabled:opacity-50"
                                >
                                  Kirim Balasan Saja
                                </button>
                                <button
                                  type="button"
                                  disabled={replySubmitting}
                                  onClick={() => handleSendReply(ticket, true)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition disabled:opacity-50"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Kirim & Tandai Selesai</span>
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Tombol Aksi */}
                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (isReplying) {
                                  setActiveReplyId(null);
                                  setReplyDraft('');
                                } else {
                                  setActiveReplyId(ticket.id);
                                  setReplyDraft(ticket.adminReply || '');
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition active:scale-95"
                            >
                              <Reply className="w-3.5 h-3.5" />
                              <span>{ticket.adminReply ? 'Perbarui Balasan' : 'Balas Pesan'}</span>
                            </button>

                            {isWaiting ? (
                              <button
                                type="button"
                                onClick={() => updateSupportTicketStatus(ticket.id, 'RESOLVED')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition active:scale-95"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Tandai Selesai</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => updateSupportTicketStatus(ticket.id, 'WAITING')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition active:scale-95"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Buka Kembali</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bagian Otomatis: Balasan yang Kembali ke Pengirim Asli */}
              {myRepliedTickets.length > 0 && (
                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <Reply className="w-3.5 h-3.5" />
                      <span>Balasan Masuk untuk Pesan Bantuan yang Anda Kirim ({myRepliedTickets.length})</span>
                    </span>
                  </div>

                  <div className="space-y-3">
                    {myRepliedTickets.map((t) => {
                      const targetMeta = getRoleMeta(t.targetRole);
                      return (
                        <div
                          key={`reply-${t.id}`}
                          className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/60 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-mono text-slate-400">#{t.ticketCode}</span>
                              <span className="text-slate-400">•</span>
                              <span className="font-bold text-slate-700 dark:text-slate-200">
                                Kepada: {targetMeta.label}
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-700 border border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Dibalas / Selesai</span>
                            </span>
                          </div>

                          <div>
                            <h5 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                              {t.subject}
                            </h5>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                              Pesan Anda: {t.message}
                            </p>
                          </div>

                          {t.adminReply ? (
                            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/70 text-xs text-emerald-950 dark:text-emerald-200 space-y-1">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                                <span>
                                  Balasan dari {getTicketRoleLabel(t.repliedByRole || t.targetRole)} (
                                  {t.repliedBy || targetMeta.label}):
                                </span>
                                {t.repliedAt && (
                                  <span className="font-normal text-emerald-600/80 dark:text-emerald-400/70">
                                    {formatDateTimeId(t.repliedAt)}
                                  </span>
                                )}
                              </div>
                              <p className="whitespace-pre-line leading-relaxed">{t.adminReply}</p>
                            </div>
                          ) : (
                            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                              Pesan Anda telah ditandai selesai oleh {targetMeta.label}.
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* =========================================================
               TAB 2: KIRIM BANTUAN — SEMUA ROLE DENGAN ATURAN TUJUAN
               ========================================================= */
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                {/* KOLOM KIRI: FORM KIRIM BANTUAN LINTAS ROLE */}
                <form
                  onSubmit={handleSubmitTicket}
                  className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-3.5"
                >
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <Send className="w-4 h-4 text-primary" />
                      <span>Kirim Pesan Bantuan Baru</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Pesan langsung masuk ke Kotak Masuk role tujuan lengkap dengan identitas Anda.
                    </p>
                  </div>

                  {/* Dropdown Kirim ke Role */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Kirim ke Role Tujuan
                    </label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-primary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        value={targetRole}
                        onChange={(e) => setTargetRole(e.target.value as UserRole)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-hidden focus:border-primary"
                      >
                        {allowedTargetOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label} — {opt.desc}
                          </option>
                        ))}
                      </select>
                    </div>
                    {isPembeli && (
                      <p className="text-[10px] text-amber-700 dark:text-amber-300 mt-1 font-medium">
                        Pembeli dapat menghubungi Admin, Kasir, atau Kepala Sekolah (tidak ke sesama Pembeli).
                      </p>
                    )}
                  </div>

                  {/* Kategori */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Kategori Pesan / Kendala
                    </label>
                    <select
                      value={ticketCategory}
                      onChange={(e) => setTicketCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-primary"
                    >
                      <option value="Pre-Order & QR Pass">Pre-Order & QR Pass</option>
                      <option value="Top-Up & Saldo E-Wallet">Top-Up & Saldo E-Wallet</option>
                      <option value="Reset PIN / Akun">Reset PIN / Akun</option>
                      <option value="Stok & Operasional Kasir">Stok & Operasional Kasir</option>
                      <option value="Laporan & Pengawasan">Laporan & Pengawasan</option>
                      <option value="Koordinasi Layanan">Koordinasi Layanan</option>
                      <option value="Pertanyaan Umum">Pertanyaan Umum</option>
                    </select>
                  </div>

                  {/* Judul / Subjek */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Judul Pesan Bantuan
                    </label>
                    <input
                      type="text"
                      value={ticketSubject}
                      onChange={(e) => setTicketSubject(e.target.value)}
                      placeholder="Ketik judul bantuan (contoh: Konfirmasi pesanan seragam / Kendala saldo)"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-primary"
                      required
                      minLength={3}
                    />
                  </div>

                  {/* Isi Pesan */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Isi Pesan Lengkap
                    </label>
                    <textarea
                      rows={4}
                      value={ticketMessage}
                      onChange={(e) => setTicketMessage(e.target.value)}
                      placeholder="Ketik detail pertanyaan, kendala, atau instruksi Anda secara jelas..."
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-primary"
                      required
                      minLength={5}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingTicket}
                    className="touch-target w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-hover active:scale-98 text-white font-bold text-xs sm:text-sm shadow-primary transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {submittingTicket
                        ? 'Mengirim Pesan...'
                        : `Kirim Bantuan ke ${getTicketRoleLabel(targetRole)}`}
                    </span>
                  </button>
                </form>

                {/* KOLOM KANAN: RIWAYAT PESAN TERKIRIM + STATUS DIBALAS */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Riwayat Pesan Bantuan Terkirim ({mySentTickets.length})
                    </span>
                  </div>

                  {mySentTickets.length === 0 ? (
                    <div className="p-6 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-1.5">
                      <Send className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                      <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        Belum ada pesan bantuan yang Anda kirim
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Gunakan formulir di sebelah untuk mengirim pesan ke role tujuan.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {mySentTickets.map((t) => {
                        const targetMeta = getRoleMeta(t.targetRole);
                        const TargetIcon = targetMeta.icon;
                        const isWaiting = t.status === 'WAITING';
                        return (
                          <div
                            key={t.id}
                            className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 text-[11px]">
                                <span className="font-mono text-slate-400">#{t.ticketCode}</span>
                                <ArrowRight className="w-3 h-3 text-slate-400" />
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${targetMeta.badgeClass}`}
                                >
                                  <TargetIcon className="w-3 h-3" />
                                  <span>{targetMeta.label}</span>
                                </span>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                  isWaiting
                                    ? 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700'
                                }`}
                              >
                                {isWaiting ? (
                                  <>
                                    <Clock className="w-3 h-3" />
                                    <span>Menunggu</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Dibalas / Selesai</span>
                                  </>
                                )}
                              </span>
                            </div>

                            <div className="text-[11px] text-slate-400">
                              {t.category} • {formatDateTimeId(t.createdAt)}
                            </div>

                            <div>
                              <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                                {t.subject}
                              </h5>
                              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 whitespace-pre-line">
                                {t.message}
                              </p>
                            </div>

                            {t.adminReply && (
                              <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 text-xs text-emerald-900 dark:text-emerald-200 space-y-0.5">
                                <span className="font-bold block text-[11px] text-emerald-700 dark:text-emerald-300">
                                  Balasan {getTicketRoleLabel(t.repliedByRole || t.targetRole)} (
                                  {t.repliedBy || targetMeta.label}):
                                </span>
                                <p className="whitespace-pre-line">{t.adminReply}</p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Panduan Singkat (FAQ) & CS WhatsApp Opsional (Collapsible) */}
              <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowFaqSection((prev) => !prev)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-100/80 hover:bg-slate-200/70 dark:bg-slate-800/60 dark:hover:bg-slate-800 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200 transition"
                >
                  <span>Panduan Cepat (FAQ) & Kontak CS WhatsApp Koperasi</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      showFaqSection ? 'rotate-180 text-primary' : ''
                    }`}
                  />
                </button>

                {showFaqSection && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-in fade-in duration-150">
                    <div className="space-y-2.5">
                      {faqList.map((item) => {
                        const Icon = item.icon;
                        const isExpanded = openFaqId === item.id;
                        return (
                          <div
                            key={item.id}
                            className={`rounded-2xl border transition-all overflow-hidden ${
                              isExpanded
                                ? 'border-primary/40 bg-slate-50/80 dark:bg-slate-800/60'
                                : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setOpenFaqId(isExpanded ? '' : item.id)}
                              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${item.colorClass}`}
                                >
                                  <Icon className="w-4 h-4" />
                                </div>
                                <span className="text-xs font-bold text-slate-900 dark:text-white">
                                  {item.title}
                                </span>
                              </div>
                              <ChevronDown
                                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                                  isExpanded ? 'rotate-180 text-primary' : ''
                                }`}
                              />
                            </button>
                            {isExpanded && (
                              <div className="px-4 pb-3 pt-1.5 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1.5">
                                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                                  {item.steps.map((step, idx) => (
                                    <li key={idx} className="flex items-start gap-2">
                                      <span className="w-4 h-4 rounded-full bg-primary/10 text-primary text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                                        {idx + 1}
                                      </span>
                                      <span>{step}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50/70 dark:from-emerald-950/40 dark:to-slate-800 border border-emerald-200 dark:border-emerald-800/70 space-y-3 self-start">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/25">
                          <MessageCircle className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-extrabold text-emerald-950 dark:text-emerald-200">
                            CS WhatsApp Resmi Koperasi
                          </h4>
                          <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80 mt-0.5 leading-snug">
                            Jika membutuhkan respon darurat di luar sistem tiket, hubungi petugas CS via WhatsApp.
                          </p>
                        </div>
                      </div>

                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="touch-target w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 transition flex items-center justify-center gap-2"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Hubungi Admin Koperasi (WhatsApp)</span>
                      </a>

                      <div className="flex items-center justify-center gap-1.5 text-[10px] text-emerald-700/80 dark:text-emerald-400/80 font-mono">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Nomor CS Terdaftar: +{normalizedWa}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* MODAL FOOTER NOTE (SELALU TERLIHAT UTUH DI BAWAH) */}
        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              Kotak Masuk {currentRoleMeta.shortLabel}:{' '}
              <strong className="text-slate-900 dark:text-white font-bold">
                {incomingWaitingCount} menunggu
              </strong>{' '}
              ({incomingResolvedCount} selesai) • Terkirim: {mySentTickets.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-bold text-xs transition active:scale-95"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
};
