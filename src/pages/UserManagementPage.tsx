import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import {
  Users,
  ShieldAlert,
  ShieldCheck,
  Search,
  KeyRound,
  UserX,
  UserCheck,
  CheckCircle2,
  X,
  Shield,
  Laptop,
  UserPlus,
  Edit,
  Trash2,
  AlertTriangle,
  UploadCloud,
  Download,
  FileSpreadsheet,
  Crown,
  Layers,
  Wallet,
  GraduationCap,
  Store,
} from 'lucide-react';
import { User, UserRole } from '../types';
import { Pagination } from '../components/common/Pagination';
import { DataImportModal } from '../components/common/DataImportModal';
import { exportUsers, exportUsersToDocx } from '../utils/exportImportUtils';
import { Zap, FileText, Receipt, FileEdit, Loader2 } from 'lucide-react';
import { UserBalanceMutationModal } from '../components/user/UserBalanceMutationModal';
import { ImageUploadManager } from '../components/common/ImageUploadManager';
import { SafeImage } from '../components/common/SafeImage';
import {
  formatCurrency,
  isTreasurerCashier,
  preventNegativeNumberKeyDown,
  runWithCooldown,
  safeArray,
  safeNonNegativeNumber,
} from '../utils/safeDataUtils';

export const PRESET_CLASSES = [
  'X PPLG 1 (Pengembangan Perangkat Lunak)',
  'X PPLG 2 (Pengembangan Perangkat Lunak)',
  'X AKL 1 (Akuntansi Lembaga)',
  'X AKL 2 (Akuntansi Lembaga)',
  'X BR 1 (Bisnis Retail)',
  'X BR 2 (Bisnis Retail)',
  'X MP 1 (Manajemen Perkantoran)',
  'X MP 2 (Manajemen Perkantoran)',
  'XI PPLG 1',
  'XI PPLG 2',
  'XI AKL 1',
  'XI AKL 2',
  'XI BR 1',
  'XI BR 2',
  'XI MP 1',
  'XI MP 2',
  'XII PPLG 1',
  'XII PPLG 2',
  'XII AKL 1',
  'XII AKL 2',
  'XII BR 1',
  'XII BR 2',
  'XII MP 1',
  'Lainnya (Ketik Manual)',
];

export const UserManagementPage: React.FC = () => {
  const {
    currentUser,
    allUsers,
    toggleUserFreeze,
    resetUserPassword,
    updateUserRole,
    createUser,
    updateUser,
    deleteUser,
    deleteUsersBatch,
  } = useAuth();
  const { wallets, addToast, setUserWalletBalance } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');

  // Pagination (10 item per halaman)
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  // Checkbox multi-select state
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  // Modal 1: Reset Password
  const [selectedUserForReset, setSelectedUserForReset] = useState<User | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  // Modal 2: Ubah Role
  const [selectedUserForRole, setSelectedUserForRole] = useState<User | null>(null);
  const [newRoleInput, setNewRoleInput] = useState<UserRole>('ROLE_PEMBELI');

  // Modal 3: Tambah Akun Baru (Manual 1-by-1 untuk Semua Role)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    nisn: '',
    fullName: '',
    kelas: 'X PPLG 1 (Pengembangan Perangkat Lunak)',
    customKelas: '',
    jabatan: '',
    isBendahara: false,
    username: '',
    password: 'SiswaPass2026!',
    initialBalance: 0,
    role: 'ROLE_PEMBELI' as UserRole,
    spendingLimit: 50000,
    avatarUrl: '',
  });
  const [isCreating, setIsCreating] = useState(false);

  // Modal 4: Edit Pengguna
  const [userToEdit, setUserToEdit] = useState<User | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: '',
    email: '',
    role: 'ROLE_PEMBELI' as UserRole,
    nisn: '',
    kelas: '',
    jabatan: '',
    isBendahara: false,
    status: 'ACTIVE' as 'ACTIVE' | 'FROZEN',
    spendingLimit: 50000,
    walletBalance: 0,
    avatarUrl: '',
  });
  const [isUpdating, setIsUpdating] = useState(false);

  // Modal 5: Konfirmasi Hapus (Single atau Batch)
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isBatchDeleteModalOpen, setIsBatchDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Modal 6: Impor & Ekspor Data
  const [showImportModal, setShowImportModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);

  // Modal 7: Mutasi Saldo & Rekening Koran Siswa
  const [selectedUserForMutation, setSelectedUserForMutation] = useState<User | null>(null);

  const safeAllUsers = safeArray<User>(allUsers);

  // Filtering (Real-time Search by Nama, NISN, Kelas, or Username)
  const filteredUsers = safeAllUsers.filter((u) => {
    const matchesRole =
      roleFilter === 'ALL' ||
      u?.role === roleFilter ||
      (roleFilter === 'ROLE_PEMBELI' && (u?.role === 'ROLE_PEMBELI' || u?.role === 'ROLE_SISWA')) ||
      (roleFilter === 'ROLE_KEPSEK' && (u?.role === 'ROLE_KEPSEK' || u?.role === 'ROLE_OWNER'));

    const query = searchQuery.toLowerCase().trim();
    if (!query) return matchesRole;

    const matchesSearch =
      (u?.fullName ?? '').toLowerCase().includes(query) ||
      (u?.username ?? '').toLowerCase().includes(query) ||
      (u?.email ?? '').toLowerCase().includes(query) ||
      (u?.nisn && u.nisn.toLowerCase().includes(query)) ||
      (u?.kelas && u.kelas.toLowerCase().includes(query));

    return matchesRole && matchesSearch;
  });

  // Paginated users (10 per page)
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * PAGE_SIZE;
  const paginatedUsers = filteredUsers.slice(startIndex, startIndex + PAGE_SIZE);

  // Selectable users on CURRENT PAGE only (exclude super admin admin_kop46, kepsek_kop46, and logged-in user)
  const selectableCurrentPageUsers = paginatedUsers.filter(
    (u) =>
      u.username !== 'admin_kop46' &&
      u.username !== 'kepsek_kop46' &&
      u.role !== 'ROLE_KEPSEK' &&
      u.role !== 'ROLE_OWNER' &&
      (!currentUser || u.id !== currentUser.id)
  );

  const isAllSelected =
    selectableCurrentPageUsers.length > 0 &&
    selectableCurrentPageUsers.every((u) => selectedUserIds.includes(u.id));
  const isSomeSelected =
    selectableCurrentPageUsers.some((u) => selectedUserIds.includes(u.id)) && !isAllSelected;

  const handleToggleSelectAll = () => {
    const currentPageIds = selectableCurrentPageUsers.map((u) => u.id);
    if (isAllSelected) {
      // Unselect only the items on this page, preserve selections on other pages
      setSelectedUserIds((prev) => prev.filter((id) => !currentPageIds.includes(id)));
    } else {
      // Add all selectable items on current page to selection
      setSelectedUserIds((prev) => Array.from(new Set([...prev, ...currentPageIds])));
    }
  };

  const handleToggleSelectRow = (userId: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const getRoleBadge = (role?: string, userObj?: User) => {
    if (role === 'ROLE_KEPSEK' || role === 'ROLE_OWNER') {
      return {
        label: 'Kepala Sekolah',
        badgeClass: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300',
      };
    }
    if (role === 'ROLE_ADMIN') {
      return {
        label: 'Admin Koperasi',
        badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200',
      };
    }
    if (role === 'ROLE_KASIR') {
      const isBendahara = isTreasurerCashier(userObj);
      return {
        label: isBendahara ? 'Kasir & Bendahara' : 'Kasir Piket',
        badgeClass: isBendahara
          ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300'
          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200',
      };
    }
    return {
      label: 'Pembeli (Siswa/Guru)',
      badgeClass: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-200',
    };
  };

  const totalUsers = safeAllUsers.length;
  const activeUsersCount = safeAllUsers.filter((u) => u?.status !== 'FROZEN').length;
  const frozenUsersCount = safeAllUsers.filter((u) => u?.status === 'FROZEN').length;

  // Toggle freeze
  const handleToggleFreeze = (user: User) => {
    if (
      (user.role === 'ROLE_ADMIN' && user.username === 'admin_kop46') ||
      user.role === 'ROLE_KEPSEK' ||
      user.role === 'ROLE_OWNER' ||
      user.username === 'kepsek_kop46'
    ) {
      addToast({
        type: 'error',
        title: 'Operasi Ditolak',
        message: 'Akun pimpinan eksekutif dan Super Admin utama tidak dapat dibekukan demi integritas sistem.',
      });
      return;
    }

    toggleUserFreeze(user.id);
    const newStatus = user.status === 'FROZEN' ? 'diaktifkan kembali' : 'dibekukan';
    addToast({
      type: user.status === 'FROZEN' ? 'success' : 'warning',
      title: `Status Akun Berubah`,
      message: `Akun ${user.fullName} telah berhasil ${newStatus}.`,
    });
  };

  // Reset Password Save
  const handleSaveResetPassword = async () => {
    if (!selectedUserForReset || isResetting) return;
    const targetUser = selectedUserForReset;
    const targetPassword = newPasswordInput.trim();

    if (!targetPassword) {
      addToast({
        type: 'warning',
        title: 'Password Kosong',
        message: 'Harap masukkan password baru untuk akun.',
      });
      return;
    }

    if (targetPassword.length < 6) {
      addToast({
        type: 'warning',
        title: 'Password Terlalu Pendek',
        message: 'Password baru minimal harus terdiri dari 6 karakter.',
      });
      return;
    }

    await runWithCooldown(setIsResetting, async () => {
      try {
        await resetUserPassword(targetUser.id, targetPassword);
        addToast({
          type: 'success',
          title: 'Password Berhasil Diperbarui!',
          message: `Password untuk akun @${targetUser.username} berhasil diperbarui!`,
        });
        setSelectedUserForReset(null);
        setNewPasswordInput('');
      } catch {
        addToast({
          type: 'error',
          title: 'Gagal Mereset Password',
          message: 'Terjadi kesalahan sistem saat memperbarui password pengguna.',
        });
      }
    }, 550);
  };

  // Change Role Save
  const handleSaveRole = () => {
    if (!selectedUserForRole) return;
    updateUserRole(selectedUserForRole.id, newRoleInput);
    addToast({
      type: 'success',
      title: 'Role Berhasil Diperbarui',
      message: `Hak akses ${selectedUserForRole.fullName} diubah menjadi ${newRoleInput}.`,
    });
    setSelectedUserForRole(null);
  };

  // Open Create Modal (Tambah Akun Baru)
  const handleOpenCreate = () => {
    setCreateForm({
      nisn: '',
      fullName: '',
      kelas: PRESET_CLASSES[0],
      customKelas: '',
      jabatan: '',
      isBendahara: false,
      username: '',
      password: 'SiswaPass2026!',
      initialBalance: 0,
      role: 'ROLE_PEMBELI',
      spendingLimit: 50000,
      avatarUrl: '',
    });
    setShowCreateModal(true);
  };

  // Switch role inside Create Modal and adapt fields cleanly
  const handleCreateRoleChange = (nextRole: UserRole) => {
    const nextIsPembeli = nextRole === 'ROLE_PEMBELI' || nextRole === 'ROLE_SISWA';
    setCreateForm((prev) => {
      const usingDefaultPass =
        prev.password === 'SiswaPass2026!' || prev.password === 'Kop46Staff2026!' || !prev.password.trim();
      const nextPassword = usingDefaultPass
        ? nextIsPembeli
          ? 'SiswaPass2026!'
          : 'Kop46Staff2026!'
        : prev.password;

      return {
        ...prev,
        role: nextRole,
        password: nextPassword,
        nisn: nextIsPembeli ? prev.nisn : '',
        initialBalance: nextIsPembeli ? prev.initialBalance : 0,
        isBendahara: nextRole === 'ROLE_KASIR' ? prev.isBendahara : false,
      };
    });
  };

  // Submit Create Akun Baru (Semua Role)
  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const isPembeliRole = createForm.role === 'ROLE_PEMBELI' || createForm.role === 'ROLE_SISWA';

    if (isPembeliRole && !createForm.nisn.trim()) {
      addToast({
        type: 'warning',
        title: 'NISN Wajib Diisi',
        message: 'Harap masukkan NISN siswa terlebih dahulu.',
      });
      return;
    }

    if (!createForm.username.trim()) {
      addToast({
        type: 'warning',
        title: 'Username Login Wajib Diisi',
        message: 'Harap masukkan username unik tanpa spasi untuk login akun.',
      });
      return;
    }

    if (!createForm.fullName.trim()) {
      addToast({
        type: 'warning',
        title: 'Nama Lengkap Wajib Diisi',
        message: 'Harap masukkan nama lengkap pengguna.',
      });
      return;
    }

    if (!isPembeliRole && !createForm.jabatan.trim()) {
      addToast({
        type: 'warning',
        title: 'Jabatan / Unit Kerja Wajib Diisi',
        message: 'Harap masukkan jabatan atau unit kerja untuk akun staf/pimpinan.',
      });
      return;
    }

    if (createForm.password.trim().length < 6) {
      addToast({
        type: 'warning',
        title: 'Password Terlalu Pendek',
        message: 'Password akun baru minimal harus 6 karakter.',
      });
      return;
    }

    const effectiveKelasOrJabatan = isPembeliRole
      ? createForm.kelas === 'Lainnya (Ketik Manual)'
        ? createForm.customKelas.trim() || 'Umum'
        : createForm.kelas
      : createForm.jabatan.trim();

    const rawUsername = createForm.username.trim().toLowerCase();
    const effectiveEmail = isPembeliRole
      ? `${rawUsername}@siswa.smkn46jkt.sch.id`
      : `${rawUsername}@smkn46jkt.sch.id`;

    const roleDisplay =
      createForm.role === 'ROLE_KASIR'
        ? 'Kasir'
        : createForm.role === 'ROLE_ADMIN'
        ? 'Admin'
        : createForm.role === 'ROLE_KEPSEK'
        ? 'Kepala Sekolah'
        : 'Pembeli (Siswa)';

    await runWithCooldown(setIsCreating, async () => {
      const safeInitialBalance = isPembeliRole ? safeNonNegativeNumber(createForm.initialBalance, 0) : 0;
      const res = await createUser({
        fullName: createForm.fullName.trim(),
        username: rawUsername,
        email: effectiveEmail,
        role: createForm.role,
        password: createForm.password.trim(),
        nisn: isPembeliRole ? createForm.nisn.trim() : undefined,
        kelas: effectiveKelasOrJabatan,
        jabatan: !isPembeliRole ? createForm.jabatan.trim() : undefined,
        isBendahara: createForm.role === 'ROLE_KASIR' ? Boolean(createForm.isBendahara) : undefined,
        initialBalance: safeInitialBalance,
        spendingLimit: isPembeliRole ? safeNonNegativeNumber(createForm.spendingLimit, 50000) : 0,
        avatarUrl:
          createForm.avatarUrl ||
          `https://images.unsplash.com/photo-${1535713875002 + Math.floor(Math.random() * 1000)}?w=150&auto=format&fit=crop&q=80`,
      });

      if (res.success && res.user) {
        if (isPembeliRole && safeInitialBalance > 0) {
          setUserWalletBalance(res.user.id, safeInitialBalance);
        }
        addToast({
          type: 'success',
          title: `Akun ${roleDisplay} Berhasil Dibuat!`,
          message: isPembeliRole
            ? `${res.user.fullName} tersimpan di kop46_users_db. Login dengan NISN "${createForm.nisn.trim()}" atau Username "@${res.user.username}".`
            : `${res.user.fullName} (${effectiveKelasOrJabatan}) tersimpan sebagai ${roleDisplay}. Login dengan Username "@${res.user.username}".`,
          duration: 6000,
        });
        setShowCreateModal(false);
      } else {
        addToast({
          type: 'error',
          title: 'Gagal Menambah Akun',
          message: res.message || 'Terjadi kesalahan.',
        });
      }
    }, 550);
  };

  // Open Edit Modal
  const handleOpenEdit = (user: User) => {
    setUserToEdit(user);
    const wal = wallets?.[user.id];
    setEditForm({
      fullName: user.fullName,
      email: user.email,
      role: user.role === 'ROLE_SISWA' ? 'ROLE_PEMBELI' : user.role,
      nisn: user.nisn || '',
      kelas: user.kelas || '',
      jabatan: user.jabatan || '',
      isBendahara: isTreasurerCashier(user),
      status: user.status || 'ACTIVE',
      spendingLimit: user.spendingLimit || 50000,
      walletBalance: wal ? safeNonNegativeNumber(wal.balance, 0) : 0,
      avatarUrl: user.avatarUrl || '',
    });
  };

  // Submit Edit User
  const handleSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userToEdit || isUpdating) return;
    const nextIsPembeli = editForm.role === 'ROLE_PEMBELI' || editForm.role === 'ROLE_SISWA';

    await runWithCooldown(setIsUpdating, async () => {
      const res = await updateUser(userToEdit.id, {
        fullName: editForm.fullName.trim(),
        email: editForm.email.trim(),
        role: editForm.role,
        nisn: editForm.nisn.trim() || undefined,
        kelas: editForm.kelas.trim() || undefined,
        jabatan: nextIsPembeli ? undefined : editForm.jabatan.trim() || editForm.kelas.trim() || undefined,
        isBendahara: editForm.role === 'ROLE_KASIR' ? Boolean(editForm.isBendahara) : false,
        status: editForm.status,
        spendingLimit: safeNonNegativeNumber(editForm.spendingLimit, 50000),
        avatarUrl: editForm.avatarUrl || userToEdit.avatarUrl,
      });

      if (editForm.walletBalance !== undefined && userToEdit.role === 'ROLE_PEMBELI') {
        setUserWalletBalance(userToEdit.id, safeNonNegativeNumber(editForm.walletBalance, 0));
      }

      if (res.success) {
        addToast({
          type: 'success',
          title: 'Data Siswa Diperbarui!',
          message: res.message || 'Data pengguna berhasil diperbarui.',
        });
        setUserToEdit(null);
      } else {
        addToast({
          type: 'error',
          title: 'Gagal Memperbarui',
          message: res.message || 'Terjadi kesalahan sistem.',
        });
      }
    }, 550);
  };

  // Confirm Single Delete
  const handleConfirmSingleDelete = async () => {
    if (!userToDelete || isDeleting) return;
    await runWithCooldown(setIsDeleting, async () => {
      const res = await deleteUser(userToDelete.id);

      if (res.success) {
        addToast({
          type: 'success',
          title: 'Pengguna Dihapus',
          message: res.message || 'Akun pengguna berhasil dihapus.',
        });
        setSelectedUserIds((prev) => prev.filter((id) => id !== userToDelete.id));
        setUserToDelete(null);
      } else {
        addToast({
          type: 'error',
          title: 'Gagal Menghapus',
          message: res.message || 'Tidak dapat menghapus akun.',
        });
      }
    }, 550);
  };

  // Confirm Batch Delete
  const handleConfirmBatchDelete = async () => {
    if (selectedUserIds.length === 0 || isDeleting) return;
    await runWithCooldown(setIsDeleting, async () => {
      const res = await deleteUsersBatch(selectedUserIds);

      if (res.success) {
        addToast({
          type: 'success',
          title: 'Hapus Massal Berhasil!',
          message: res.message || `${res.count} pengguna berhasil dihapus.`,
        });
        setSelectedUserIds([]);
        setIsBatchDeleteModalOpen(false);
      } else {
        addToast({
          type: 'error',
          title: 'Gagal Hapus Massal',
          message: res.message || 'Terjadi kesalahan saat menghapus pengguna.',
        });
      }
    }, 550);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Users className="w-6 h-6 text-primary" />
            <span>Master User Control & Keamanan Akun</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            CRUD Lengkap: Tambah Pengguna, Edit Profil & Role, Multi-Delete Checkbox, serta Reset Kredensial Kop46.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tombol Impor Akun Massal */}
          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-xs transition active:scale-95 shrink-0"
          >
            <UploadCloud className="w-4 h-4 text-primary" />
            <span>Impor Akun (.xlsx)</span>
          </button>

          {/* Tombol Ekspor Data */}
          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-xs transition active:scale-95 shrink-0"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Ekspor Data</span>
          </button>

          {/* Tambah Akun Baru */}
          <button
            onClick={handleOpenCreate}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-primary transition active:scale-95 shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Tambah Akun Baru</span>
          </button>
        </div>
      </div>

      {/* Security Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400">Total Akun Terdaftar</span>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
              {totalUsers} Pengguna
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">Kepala Sekolah, Admin, Kasir, & Siswa/Pembeli</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-primary-light flex items-center justify-center text-primary">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400">Akun Aktif & Terverifikasi</span>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
              {activeUsersCount} Akun
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">Memiliki izin akses sistem</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400">Akun Dibekukan (Frozen)</span>
            <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">
              {frozenUsersCount} Akun
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">Akses login ditutup sementara</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600">
            <UserX className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama siswa, username, atau NISN..."
              className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-hidden focus:border-primary transition"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'ALL', label: `Semua (${allUsers.length})` },
              {
                id: 'ROLE_PEMBELI',
                label: `Siswa (${allUsers.filter((u) => u.role === 'ROLE_PEMBELI' || u.role === 'ROLE_SISWA').length})`,
              },
              {
                id: 'ROLE_KASIR',
                label: `Kasir (${allUsers.filter((u) => u.role === 'ROLE_KASIR').length})`,
              },
              {
                id: 'ROLE_ADMIN',
                label: `Admin (${allUsers.filter((u) => u.role === 'ROLE_ADMIN').length})`,
              },
              {
                id: 'ROLE_KEPSEK',
                label: `Kepsek (${allUsers.filter((u) => u.role === 'ROLE_KEPSEK' || u.role === 'ROLE_OWNER').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setRoleFilter(tab.id);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  roleFilter === tab.id
                    ? 'bg-primary text-white shadow-primary'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* View Mode Toggle (Table vs Card for Mobile) */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs shrink-0">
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
              <Users className="w-3.5 h-3.5" />
              <span>Kartu</span>
            </button>
          </div>
        </div>

        {/* Users Content (Table or Card View) */}
        {viewMode === 'card' ? (
          /* Card View Grid */
          <div className="space-y-4">
            {/* Mobile Select-All Toolbar */}
            <div className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 text-xs">
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = isSomeSelected;
                  }}
                  onChange={handleToggleSelectAll}
                  className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 dark:border-slate-700 cursor-pointer"
                />
                <span>Pilih Semua di Halaman Ini ({paginatedUsers.length})</span>
              </label>

              {selectedUserIds.length > 0 && (
                <span className="text-xs font-bold text-primary font-mono">
                  {selectedUserIds.length} Terpilih
                </span>
              )}
            </div>

            {filteredUsers.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                Tidak ditemukan pengguna yang sesuai kriteria pencarian.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {paginatedUsers.map((u) => {
                  const isPembeli = u.role === 'ROLE_PEMBELI' || u.role === 'ROLE_SISWA';
                  const isFrozen = u.status === 'FROZEN';
                  const wal = wallets[u.id];
                  const isSuperAdmin = u.username === 'admin_kop46';
                  const isKepsekAccount =
                    u.role === 'ROLE_KEPSEK' ||
                    u.role === 'ROLE_OWNER' ||
                    u.username === 'kepsek_kop46';
                  const isCurrentAuthUser = currentUser?.id === u.id;
                  const isProtected = isSuperAdmin || isKepsekAccount || isCurrentAuthUser;
                  const isChecked = selectedUserIds.includes(u.id);

                  return (
                    <div
                      key={u.id}
                      className={`p-4 rounded-2xl border transition-all duration-200 flex flex-col justify-between ${
                        isFrozen
                          ? 'bg-rose-50/20 dark:bg-rose-950/10 border-rose-200 dark:border-rose-900/40'
                          : isChecked
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-300 dark:border-indigo-700 shadow-xs'
                          : 'bg-white dark:bg-slate-850 border-slate-200/80 dark:border-slate-700/80 hover:shadow-md'
                      }`}
                    >
                      <div>
                        {/* Header card with Avatar and Identity */}
                        <div className="flex items-start justify-between gap-2.5 mb-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              disabled={isProtected}
                              checked={isChecked}
                              onChange={() => handleToggleSelectRow(u.id)}
                              className="w-5 h-5 rounded text-primary focus:ring-primary border-slate-300 dark:border-slate-600 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
                            />
                            <SafeImage
                              src={u.avatarUrl}
                              alt={u.fullName}
                              type="avatar"
                              className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                            />
                            <div className="min-w-0">
                              <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                                {u.fullName}
                              </h4>
                              <p className="text-[10px] text-slate-400 font-mono">@{u.username}</p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1 shrink-0">
                            {isSuperAdmin && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200">
                                SUPERADMIN
                              </span>
                            )}
                            {isKepsekAccount && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 inline-flex items-center gap-0.5">
                                <Crown className="w-2.5 h-2.5 text-amber-500" />
                                <span>EXECUTIVE</span>
                              </span>
                            )}
                            {isFrozen ? (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-200">
                                DIBEKUKAN
                              </span>
                            ) : (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200">
                                AKTIF
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Details */}
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700 text-[11px] space-y-1 my-2">
                          <div className="flex justify-between">
                            <span className="text-slate-400">Role:</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {getRoleBadge(u.role, u).label}
                            </span>
                          </div>
                          {u.nisn && (
                            <div className="flex justify-between">
                              <span className="text-slate-400">NISN / Kelas:</span>
                              <span className="font-mono text-slate-700 dark:text-slate-300 truncate max-w-[170px]">
                                {u.nisn} ({u.kelas})
                              </span>
                            </div>
                          )}
                          {(u.password || u.plainPassHint) && (
                            <div className="flex justify-between items-center text-indigo-600 dark:text-indigo-400 font-mono text-[10px]">
                              <span className="flex items-center gap-1">
                                <KeyRound className="w-3 h-3 text-amber-500" />
                                <span>Password:</span>
                              </span>
                              <span className="font-bold">{u.password || u.plainPassHint}</span>
                            </div>
                          )}
                        </div>

                        {/* Wallet Balance for Siswa */}
                        {isPembeli && wal && (
                          <div className="flex items-center justify-between p-2 rounded-xl bg-cyan-50/60 dark:bg-cyan-950/20 border border-cyan-200/60 dark:border-cyan-800/40 text-xs my-1">
                            <span className="text-[11px] font-bold text-cyan-800 dark:text-cyan-300 flex items-center gap-1">
                              <Wallet className="w-3.5 h-3.5" />
                              <span>Saldo E-Wallet:</span>
                            </span>
                            <span className="font-black text-cyan-900 dark:text-cyan-200 font-mono">
                              Rp {formatCurrency(wal?.balance ?? 0)}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Action buttons with touch targets */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-3 mt-2 border-t border-slate-100 dark:border-slate-700/80">
                        {isPembeli && (
                          <button
                            onClick={() => setSelectedUserForMutation(u)}
                            className="touch-target flex-1 py-1.5 px-2.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 dark:bg-cyan-950/60 dark:hover:bg-cyan-900/60 text-cyan-700 dark:text-cyan-300 font-bold text-[11px] border border-cyan-200 dark:border-cyan-800 transition flex items-center justify-center gap-1 active:scale-95"
                            title="Lihat Log Mutasi Saldo"
                          >
                            <Receipt className="w-3.5 h-3.5 text-cyan-600" />
                            <span>Mutasi</span>
                          </button>
                        )}
                        <button
                          onClick={() => handleOpenEdit(u)}
                          className="touch-target p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center justify-center active:scale-95"
                          title="Edit Pengguna"
                        >
                          <Edit className="w-3.5 h-3.5 text-primary" />
                        </button>
                        <button
                          disabled={isProtected}
                          onClick={() => toggleUserFreeze(u.id)}
                          className={`touch-target p-2 rounded-xl border text-xs font-bold transition flex items-center justify-center active:scale-95 disabled:opacity-30 ${
                            isFrozen
                              ? 'bg-rose-500 text-white border-rose-500'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                          title={isFrozen ? 'Buka Pembekuan Akun' : 'Bekukan Akun Sementara'}
                        >
                          <UserX className="w-3.5 h-3.5" />
                        </button>
                        <button
                          disabled={isProtected}
                          onClick={() => {
                            setSelectedUserForReset(u);
                            setNewPasswordInput('');
                          }}
                          className="touch-target p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center justify-center active:scale-95 disabled:opacity-30"
                          title="Reset Password"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                        </button>
                        <button
                          disabled={isProtected}
                          onClick={() => {
                            setSelectedUserForRole(u);
                            setNewRoleInput(u.role === 'ROLE_SISWA' ? 'ROLE_PEMBELI' : u.role);
                          }}
                          className="touch-target p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center justify-center active:scale-95 disabled:opacity-30"
                          title="Ubah Role"
                        >
                          <Shield className="w-3.5 h-3.5 text-indigo-500" />
                        </button>
                        <button
                          disabled={isProtected}
                          onClick={() => setUserToDelete(u)}
                          className="touch-target p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-800 transition active:scale-95 disabled:opacity-30 flex items-center justify-center"
                          title="Hapus Akun"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
            <table className="w-full text-xs text-left min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = isSomeSelected;
                    }}
                    onChange={handleToggleSelectAll}
                    className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 dark:border-slate-700 cursor-pointer"
                    title={isAllSelected ? 'Batalkan Pilihan Halaman Ini' : 'Pilih Semua di Halaman Ini'}
                  />
                </th>
                <th className="py-3 px-3">Identitas Pengguna</th>
                <th className="py-3 px-3">Role Akses</th>
                <th className="py-3 px-3">Status Akun</th>
                <th className="py-3 px-3">Saldo E-Wallet</th>
                <th className="py-3 px-3">Sesi & IP Terakhir</th>
                <th className="py-3 px-3 text-right">Tindakan Kontrol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Tidak ditemukan pengguna yang sesuai kriteria pencarian.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const isPembeli = u.role === 'ROLE_PEMBELI' || u.role === 'ROLE_SISWA';
                  const isFrozen = u.status === 'FROZEN';
                  const wal = wallets[u.id];
                  const isSuperAdmin = u.username === 'admin_kop46';
                  const isKepsekAccount =
                    u.role === 'ROLE_KEPSEK' ||
                    u.role === 'ROLE_OWNER' ||
                    u.username === 'kepsek_kop46';
                  const isCurrentAuthUser = currentUser?.id === u.id;
                  const isProtected = isSuperAdmin || isKepsekAccount || isCurrentAuthUser;
                  const isChecked = selectedUserIds.includes(u.id);

                  return (
                    <tr
                      key={u.id}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition ${
                        isFrozen ? 'bg-rose-50/20 dark:bg-rose-950/10' : ''
                      } ${isChecked ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''}`}
                    >
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          disabled={isProtected}
                          checked={isChecked}
                          onChange={() => handleToggleSelectRow(u.id)}
                          className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 dark:border-slate-700 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          title={
                            isSuperAdmin
                              ? 'Super Admin dilindungi'
                              : isKepsekAccount
                              ? 'Akun Kepala Sekolah (Executive) dilindungi'
                              : isCurrentAuthUser
                              ? 'Akun aktif saat ini dilindungi'
                              : 'Pilih baris ini'
                          }
                        />
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <SafeImage
                            src={u.avatarUrl}
                            alt={u.fullName}
                            type="avatar"
                            className="w-9 h-9 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                          />
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <span>{u.fullName}</span>
                              {isFrozen && (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-100 dark:bg-rose-950 text-rose-600 border border-rose-200">
                                  DIBEKUKAN
                                </span>
                              )}
                              {isSuperAdmin && (
                                <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                                  SUPERADMIN
                                </span>
                              )}
                              {isKepsekAccount && (
                                <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-800 inline-flex items-center gap-0.5">
                                  <Crown className="w-2.5 h-2.5 text-amber-500" />
                                  <span>EXECUTIVE</span>
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              @{u.username} • {u.email}
                            </div>
                            {(u.password || u.plainPassHint) && (
                              <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono mt-0.5 flex items-center gap-1 font-semibold">
                                <KeyRound className="w-3 h-3 text-amber-500 shrink-0" />
                                <span>Pass: {u.password || u.plainPassHint}</span>
                              </div>
                            )}
                            {u.nisn && (
                              <div className="text-[10px] text-slate-500 font-mono">
                                NISN: {u.nisn} ({u.kelas})
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${
                            u.role === 'ROLE_KEPSEK' || u.role === 'ROLE_OWNER'
                              ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300'
                              : u.role === 'ROLE_ADMIN'
                              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200'
                              : u.role === 'ROLE_KASIR'
                              ? isTreasurerCashier(u)
                                ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300'
                                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200'
                              : 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-200'
                          }`}
                        >
                          {(u.role === 'ROLE_KEPSEK' || u.role === 'ROLE_OWNER') && (
                            <Crown className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                          )}
                          {u.role === 'ROLE_KEPSEK' || u.role === 'ROLE_OWNER'
                            ? 'Kepala Sekolah'
                            : u.role === 'ROLE_ADMIN'
                            ? 'Admin Koperasi'
                            : u.role === 'ROLE_KASIR'
                            ? isTreasurerCashier(u)
                              ? 'Kasir & Bendahara'
                              : 'Kasir Piket'
                            : 'Pembeli (Siswa/Guru)'}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        {isFrozen ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Dibekukan</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Aktif Normal</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        {isPembeli ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-slate-900 dark:text-white">
                              Rp {formatCurrency(wal?.balance ?? 0)}
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedUserForMutation(u)}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition shadow-xs"
                              title="Lihat Rekening Koran / Mutasi Saldo Lengkap"
                            >
                              <Receipt className="w-3 h-3" />
                              <span>Mutasi</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 font-medium">-</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-1 font-mono text-[11px]">
                          <Laptop className="w-3.5 h-3.5 text-slate-400" />
                          <span>{u.lastLoginIp || '192.168.46.10'}</span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {u.lastLoginAt
                            ? new Date(u.lastLoginAt).toLocaleString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Baru saja'}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Mutasi Saldo (Khusus Siswa/Pembeli) */}
                          {isPembeli && (
                            <button
                              onClick={() => setSelectedUserForMutation(u)}
                              className="p-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 transition"
                              title="Lihat Mutasi Saldo & Rekening Koran Siswa"
                            >
                              <Receipt className="w-4 h-4" />
                            </button>
                          )}

                          {/* Toggle Freeze */}
                          <button
                            onClick={() => handleToggleFreeze(u)}
                            className={`p-1.5 rounded-lg border text-xs font-semibold transition ${
                              isFrozen
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 border-rose-200 hover:bg-rose-100'
                            }`}
                            title={isFrozen ? 'Aktifkan Kembali Akun' : 'Bekukan Akun (Anti-Fraud)'}
                          >
                            {isFrozen ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
                          </button>

                          {/* Reset Password */}
                          <button
                            onClick={() => {
                              const activePassword = u.password || u.plainPassHint || '';
                              setSelectedUserForReset(u);
                              setNewPasswordInput(activePassword);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition"
                            title="Reset Password Akun"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>

                          {/* Edit User Profile */}
                          <button
                            onClick={() => handleOpenEdit(u)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-700 transition"
                            title="Edit Data Pengguna"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {/* Change Role Button */}
                          <button
                            onClick={() => {
                              setSelectedUserForRole(u);
                              setNewRoleInput(u.role === 'ROLE_SISWA' ? 'ROLE_PEMBELI' : u.role);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition"
                            title="Ubah Role Pengguna"
                          >
                            <Shield className="w-4 h-4" />
                          </button>

                          {/* Delete Single User */}
                          <button
                            disabled={isProtected}
                            onClick={() => setUserToDelete(u)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition disabled:opacity-30 disabled:cursor-not-allowed"
                            title={isProtected ? 'Akun utama dilindungi' : 'Hapus Akun Pengguna'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-4">
        <Pagination
          currentPage={safeCurrentPage}
          totalItems={filteredUsers.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
          itemLabel="pengguna"
        />
      </div>
    </div>

      {/* FLOATING BULK ACTION BAR */}
      {selectedUserIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.5rem)] flex items-center gap-2 sm:gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-slate-900/95 dark:bg-slate-800/95 text-white shadow-2xl backdrop-blur-md border border-slate-700 animate-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center gap-2 pr-2 sm:pr-3 border-r border-slate-700 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
            <span className="text-xs font-bold font-mono whitespace-nowrap">
              {selectedUserIds.length} Pengguna
            </span>
          </div>

          <button
            onClick={() => setSelectedUserIds([])}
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

      {/* MODAL 1: Reset Password Akun */}
      {selectedUserForReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Reset Password Akun
                </h3>
              </div>
              <button
                onClick={() => setSelectedUserForReset(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mereset password untuk akun: <strong>{selectedUserForReset.fullName}</strong> (
                <span className="font-mono text-primary font-bold">@{selectedUserForReset.username}</span>)
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Password Akun Baru
              </label>
              <input
                type="text"
                autoFocus
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                placeholder="Buat password minimal 6 karakter"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold placeholder:font-sans placeholder:font-normal focus:ring-2 focus:ring-primary focus:outline-hidden"
              />
              <div className="flex items-center justify-between gap-2 mt-2">
                <p className="text-[10px] text-slate-400">
                  Minimal 6 karakter.
                </p>
                <button
                  type="button"
                  onClick={() => setNewPasswordInput('SiswaPass2026!')}
                  className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 text-[11px] font-bold flex items-center gap-1 transition"
                >
                  <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
                  <span>⚡ Reset ke SiswaPass2026!</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isResetting}
                onClick={() => setSelectedUserForReset(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isResetting}
                onClick={handleSaveResetPassword}
                className="flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-white font-semibold text-xs shadow-primary flex items-center justify-center gap-1.5 transition"
              >
                {isResetting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <span>Simpan Password Baru</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Ubah Role Akses Pengguna */}
      {selectedUserForRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Ubah Role Akses Pengguna
                </h3>
              </div>
              <button
                onClick={() => setSelectedUserForRole(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Pilih hak akses sistem baru untuk <strong>{selectedUserForRole.fullName}</strong>:
              </p>
            </div>

            <div className="space-y-2">
              {[
                {
                  id: 'ROLE_KEPSEK',
                  label: 'Kepala Sekolah',
                  desc: 'Pengawasan Omzet, Persetujuan SHU & Laporan PDF',
                },
                {
                  id: 'ROLE_ADMIN',
                  label: 'Admin Koperasi',
                  desc: 'Pengelolaan Pengguna, Stok Barang, Catatan Aktivitas & Laporan',
                },
                {
                  id: 'ROLE_KASIR',
                  label: 'Kasir Koperasi',
                  desc: 'Operasional POS Langsung, Verifikasi QR Pre-Order & Top-Up Tunai',
                },
                {
                  id: 'ROLE_PEMBELI',
                  label: 'Pembeli (Siswa/Guru)',
                  desc: 'Pemesanan Pre-Order, Riwayat Transaksi & QR Pengambilan Barang',
                },
              ].map((r) => (
                <div
                  key={r.id}
                  onClick={() => setNewRoleInput(r.id as UserRole)}
                  className={`p-3 rounded-2xl border cursor-pointer transition ${
                    newRoleInput === r.id
                      ? 'border-primary bg-primary-light/50 dark:bg-primary/10'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {r.label}
                    </span>
                    {newRoleInput === r.id && (
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {r.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setSelectedUserForRole(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs"
              >
                Batal
              </button>
              <button
                onClick={handleSaveRole}
                className="flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-xs shadow-primary"
              >
                Simpan Perubahan Role
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Tambah Akun Baru (Manual 1-by-1 untuk Semua Role) */}
      {showCreateModal && (() => {
        const isPembeliRole = createForm.role === 'ROLE_PEMBELI' || createForm.role === 'ROLE_SISWA';
        const roleOptions: Array<{
          id: UserRole;
          label: string;
          icon: React.ComponentType<{ className?: string }>;
        }> = [
          { id: 'ROLE_PEMBELI', label: 'Pembeli (Siswa)', icon: GraduationCap },
          { id: 'ROLE_KASIR', label: 'Kasir', icon: Store },
          { id: 'ROLE_ADMIN', label: 'Admin', icon: Shield },
          { id: 'ROLE_KEPSEK', label: 'Kepala Sekolah', icon: Crown },
        ];

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto custom-scrollbar">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Tambah Akun Baru
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Input manual akun baru tersimpan langsung ke database <span className="font-mono text-primary">kop46_users_db</span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitCreate} className="space-y-3.5">
                {/* Pilihan Role Akun (Bagian Paling Atas Form) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Role Akun <span className="text-primary font-bold">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {roleOptions.map((opt) => {
                      const Icon = opt.icon;
                      const isActive = createForm.role === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleCreateRoleChange(opt.id)}
                          className={`px-2.5 py-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                            isActive
                              ? 'border-primary bg-primary/10 dark:bg-primary/15 text-primary shadow-xs ring-1 ring-primary/30'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-slate-400'}`} />
                          <span className="text-[11px] font-bold leading-tight">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 1: NISN + Username (untuk Pembeli) OR Username saja (untuk Kasir/Admin/Kepsek) */}
                {isPembeliRole ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        NISN (10 digit) <span className="text-primary font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ketik 10 digit NISN siswa (contoh: 0081234501)"
                        value={createForm.nisn}
                        onChange={(e) => {
                          const val = e.target.value;
                          const nextForm = { ...createForm, nisn: val };
                          if (!createForm.username || createForm.username.startsWith('siswa_')) {
                            nextForm.username = val ? `siswa_${val}` : '';
                          }
                          setCreateForm(nextForm);
                        }}
                        className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono placeholder:font-sans focus:ring-2 focus:ring-primary focus:outline-hidden"
                      />
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Nomor Induk Siswa Nasional (Unik)
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Username Login <span className="text-primary font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ketik username unik tanpa spasi (contoh: siswa_rizky)"
                        value={createForm.username}
                        onChange={(e) =>
                          setCreateForm({
                            ...createForm,
                            username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
                          })
                        }
                        className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono placeholder:font-sans focus:ring-2 focus:ring-primary focus:outline-hidden"
                      />
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        ID login siswa di aplikasi
                      </p>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Username Login <span className="text-primary font-bold">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={
                        createForm.role === 'ROLE_KASIR'
                          ? 'Ketik username unik tanpa spasi (contoh: kasir_rina)'
                          : createForm.role === 'ROLE_ADMIN'
                          ? 'Ketik username unik tanpa spasi (contoh: admin_hendra)'
                          : 'Ketik username unik tanpa spasi (contoh: kepsek_surya)'
                      }
                      value={createForm.username}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
                        })
                      }
                      className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono placeholder:font-sans focus:ring-2 focus:ring-primary focus:outline-hidden"
                    />
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      ID login staf/pimpinan tanpa spasi
                    </p>
                  </div>
                )}

                {/* Row 2: Nama Lengkap */}
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Nama Lengkap <span className="text-primary font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={
                      isPembeliRole
                        ? 'Masukkan nama lengkap siswa'
                        : 'Masukkan nama lengkap beserta gelar staf/pimpinan'
                    }
                    value={createForm.fullName}
                    onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:outline-hidden"
                  />
                </div>

                {/* Row 3: Kelas (Pembeli) OR Jabatan / Unit Kerja (Kasir/Admin/Kepala Sekolah) */}
                {isPembeliRole ? (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                      Kelas <span className="text-primary font-bold">*</span>
                    </label>
                    <select
                      value={createForm.kelas}
                      onChange={(e) => setCreateForm({ ...createForm, kelas: e.target.value })}
                      className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:outline-hidden font-medium"
                    >
                      {PRESET_CLASSES.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>

                    {createForm.kelas === 'Lainnya (Ketik Manual)' && (
                      <input
                        type="text"
                        required
                        placeholder="Ketik kelas siswa (contoh: XI PPLG 1)"
                        value={createForm.customKelas}
                        onChange={(e) => setCreateForm({ ...createForm, customKelas: e.target.value })}
                        className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-primary text-slate-900 dark:text-white mt-1.5 focus:ring-2 focus:ring-primary focus:outline-hidden"
                      />
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Jabatan / Unit Kerja <span className="text-primary font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Contoh: Staf Kasir Koperasi, Admin Koperasi, Kepala SMKN 46 Jakarta"
                        value={createForm.jabatan}
                        onChange={(e) => setCreateForm({ ...createForm, jabatan: e.target.value })}
                        className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:outline-hidden"
                      />
                    </div>

                    {createForm.role === 'ROLE_KASIR' && (
                      <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 cursor-pointer hover:bg-amber-100/60 dark:hover:bg-amber-950/50 transition">
                        <input
                          type="checkbox"
                          checked={createForm.isBendahara}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setCreateForm((prev) => ({
                              ...prev,
                              isBendahara: checked,
                              jabatan:
                                checked && !prev.jabatan.trim()
                                  ? 'Kasir & Bendahara Koperasi'
                                  : !checked && prev.jabatan === 'Kasir & Bendahara Koperasi'
                                  ? 'Kasir Piket Koperasi'
                                  : prev.jabatan,
                            }));
                          }}
                          className="mt-0.5 w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-amber-300 dark:border-amber-700 cursor-pointer"
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-extrabold text-amber-900 dark:text-amber-200 block">
                            👑 Tetapkan sebagai Kasir Bendahara
                          </span>
                          <span className="text-[10px] text-amber-800/80 dark:text-amber-300/80 leading-relaxed block mt-0.5">
                            Mengaktifkan akses menu khusus &ldquo;💰 Kas &amp; Bendahara&rdquo; untuk validasi setoran shift &amp; catat uang keluar operasional.
                          </span>
                        </div>
                      </label>
                    )}
                  </div>
                )}

                {/* Row 4: Password Akun */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Password Akun <span className="text-primary font-bold">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setCreateForm({
                          ...createForm,
                          password: isPembeliRole ? 'SiswaPass2026!' : 'Kop46Staff2026!',
                        })
                      }
                      className="text-[10px] font-bold text-amber-600 hover:text-amber-700 dark:text-amber-400 flex items-center gap-1"
                    >
                      <Zap className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <span>
                        Gunakan Default ({isPembeliRole ? 'SiswaPass2026!' : 'Kop46Staff2026!'})
                      </span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Buat password minimal 6 karakter"
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold placeholder:font-sans placeholder:font-normal focus:ring-2 focus:ring-primary focus:outline-hidden"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Minimal 6 karakter untuk keamanan login pengguna.
                  </p>
                </div>

                {/* Row 5: Saldo Awal E-Wallet (KHUSUS Role Pembeli / Siswa) */}
                {isPembeliRole && (
                  <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                        <span>Saldo Awal (Rp)</span>
                      </label>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                        Tersimpan di kop46_wallets
                      </span>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        Rp
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        onKeyDown={preventNegativeNumberKeyDown}
                        value={createForm.initialBalance || ''}
                        placeholder="Ketik nominal angka tanpa titik (contoh: 50000)"
                        onChange={(e) =>
                          setCreateForm({
                            ...createForm,
                            initialBalance: safeNonNegativeNumber(e.target.value, 0),
                          })
                        }
                        className="w-full pl-10 pr-3.5 py-2 text-xs font-bold font-mono rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-slate-900 dark:text-white placeholder:font-sans placeholder:font-normal focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                    {/* Quick Chips */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <span className="text-[10px] text-slate-500">Pilihan Cepat:</span>
                      {[0, 25000, 50000, 100000].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setCreateForm({ ...createForm, initialBalance: amt })}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold font-mono transition ${
                            createForm.initialBalance === amt
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100/50'
                          }`}
                        >
                          {amt === 0 ? 'Rp 0' : `Rp ${formatCurrency(amt)}`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Foto Profil / Avatar User */}
                <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-850/50 border border-slate-200/80 dark:border-slate-800">
                  <ImageUploadManager
                    value={createForm.avatarUrl}
                    onChange={(val) => setCreateForm((prev) => ({ ...prev, avatarUrl: val }))}
                    type="avatar"
                    label="Foto Profil / Avatar"
                    helperText="Gunakan URL foto atau upload berkas foto dari komputer/HP (otomatis dikompresi ke 500px Base64)."
                  />
                </div>

                {/* Notice Box */}
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {isPembeliRole ? (
                      <>
                        Akun pembeli langsung aktif di sistem dan dapat login menggunakan{' '}
                        <strong>NISN</strong> atau <strong>Username</strong> dengan password yang ditentukan.
                      </>
                    ) : (
                      <>
                        Akun staf/pimpinan langsung aktif di sistem dan dapat login menggunakan{' '}
                        <strong>Username</strong> dengan hak akses sesuai role yang dipilih.
                      </>
                    )}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={isCreating}
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-xs shadow-primary flex items-center justify-center gap-1.5 transition"
                  >
                    {isCreating ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Menyimpan Akun...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        <span>Simpan Akun Baru</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* MODAL 4: Edit Data Siswa / Pengguna (UPDATE) */}
      {userToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-1.5rem)] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit Profil Pengguna
                </h3>
              </div>
              <button
                onClick={() => setUserToEdit(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitEdit} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Masukkan nama lengkap siswa/staf"
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    NISN (Khusus Siswa)
                  </label>
                  <input
                    type="text"
                    placeholder="Ketik 10 digit NISN siswa (contoh: 0081234501)"
                    value={editForm.nisn}
                    onChange={(e) => setEditForm({ ...editForm, nisn: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono placeholder:font-sans focus:ring-2 focus:ring-primary focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Kelas / Jabatan
                  </label>
                  <input
                    type="text"
                    placeholder="Ketik kelas siswa (contoh: XI PPLG 1)"
                    value={editForm.kelas}
                    onChange={(e) => setEditForm({ ...editForm, kelas: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Email Akun
                </label>
                <input
                  type="email"
                  required
                  placeholder="Ketik email aktif (contoh: nama@smkn46jkt.sch.id)"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:outline-hidden"
                />
              </div>

              {/* Foto Profil / Avatar User */}
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-850/50 border border-slate-200/80 dark:border-slate-800">
                <ImageUploadManager
                  value={editForm.avatarUrl}
                  onChange={(val) => setEditForm((prev) => ({ ...prev, avatarUrl: val }))}
                  type="avatar"
                  label="Foto Profil / Avatar Pengguna"
                  helperText="Pilih URL foto baru atau upload foto siswa (otomatis dikompresi ke 500px Base64)."
                />
              </div>

              {/* Adjust E-Wallet Balance directly for Pembeli/Siswa */}
              {userToEdit.role === 'ROLE_PEMBELI' && (
                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
                  <label className="text-xs font-bold text-emerald-800 dark:text-emerald-300 block mb-1">
                    Saldo Awal / Penyesuaian Saldo (Rp)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      Rp
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      onKeyDown={preventNegativeNumberKeyDown}
                      value={editForm.walletBalance || ''}
                      placeholder="Ketik nominal angka tanpa titik (contoh: 50000)"
                      onChange={(e) => setEditForm({ ...editForm, walletBalance: safeNonNegativeNumber(e.target.value, 0) })}
                      className="w-full pl-9 pr-3 py-1.5 text-xs font-mono font-bold rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-slate-900 dark:text-white placeholder:font-sans placeholder:font-normal focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1">
                    Saldo langsung disinkronkan ke database e-wallet pengguna.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Role Akses
                  </label>
                  <select
                    disabled={userToEdit.username === 'admin_kop46'}
                    value={editForm.role}
                    onChange={(e) => {
                      const nextRole = e.target.value as UserRole;
                      setEditForm({
                        ...editForm,
                        role: nextRole,
                        isBendahara: nextRole === 'ROLE_KASIR' ? editForm.isBendahara : false,
                      });
                    }}
                    className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-50"
                  >
                    <option value="ROLE_PEMBELI">Pembeli (Siswa/Guru)</option>
                    <option value="ROLE_KASIR">Kasir Loket</option>
                    <option value="ROLE_ADMIN">Admin Koperasi</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Status Akun
                  </label>
                  <select
                    disabled={userToEdit.username === 'admin_kop46'}
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as 'ACTIVE' | 'FROZEN' })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-50"
                  >
                    <option value="ACTIVE">Aktif Normal</option>
                    <option value="FROZEN">Dibekukan (Frozen)</option>
                  </select>
                </div>
              </div>

              {editForm.role === 'ROLE_KASIR' && (
                <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 cursor-pointer hover:bg-amber-100/60 dark:hover:bg-amber-950/50 transition">
                  <input
                    type="checkbox"
                    checked={editForm.isBendahara}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setEditForm((prev) => ({
                        ...prev,
                        isBendahara: checked,
                        jabatan: checked
                          ? prev.jabatan || 'Kasir & Bendahara Koperasi'
                          : prev.jabatan === 'Kasir & Bendahara Koperasi'
                          ? 'Kasir Piket Koperasi'
                          : prev.jabatan,
                      }));
                    }}
                    className="mt-0.5 w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-amber-300 dark:border-amber-700 cursor-pointer"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-extrabold text-amber-900 dark:text-amber-200 block">
                      👑 Tetapkan sebagai Kasir Bendahara
                    </span>
                    <span className="text-[10px] text-amber-800/80 dark:text-amber-300/80 leading-relaxed block mt-0.5">
                      Centang untuk mengaktifkan status Bendahara &amp; menu &ldquo;💰 Kas &amp; Bendahara&rdquo; pada akun kasir ini.
                    </span>
                  </div>
                </label>
              )}

              <div className="flex items-center gap-2 pt-3">
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => setUserToEdit(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-xs shadow-primary flex items-center justify-center gap-1.5 transition"
                >
                  {isUpdating ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Simpan Perubahan</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5A: Konfirmasi Hapus Tunggal (DELETE) */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Hapus Akun Pengguna?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                Apakah Anda yakin ingin menghapus akun{' '}
                <strong className="text-slate-900 dark:text-white">{userToDelete.fullName}</strong> (@{userToDelete.username}) secara permanen? Data akun dan riwayat login akan terhapus.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setUserToDelete(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmSingleDelete}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-lg shadow-rose-600/30 flex items-center justify-center gap-1.5 transition"
              >
                {isDeleting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <span>Hapus Permanen</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5B: Konfirmasi Hapus Massal (MULTI-DELETE) */}
      {isBatchDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Hapus {selectedUserIds.length} Pengguna Terpilih?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                Apakah Anda yakin ingin menghapus <strong>{selectedUserIds.length} data akun</strong> yang dicentang secara permanen? Akun Super Admin dan akun login Anda yang sedang aktif dilindungi secara otomatis.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setIsBatchDeleteModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmBatchDelete}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-lg shadow-rose-600/30 flex items-center justify-center gap-1.5 transition"
              >
                {isDeleting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <span>Hapus Semua Terpilih</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 6: Impor Data Excel/CSV */}
      <DataImportModal
        isOpen={showImportModal}
        type="users"
        onClose={() => setShowImportModal(false)}
      />

      {/* Modal 7: Ekspor Data Siswa (2 Pilihan Format: Excel & PDF Resmi) */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-3xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5 max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Ekspor Data Akun Semua Role
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Pilih format dokumen rekapitulasi seluruh akun lintas role Kop46:
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowExportModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 3 Format Option Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {/* Option 1: Excel (.xlsx) */}
              <div className="p-4 rounded-2xl border-2 border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 hover:border-emerald-500 transition flex flex-col justify-between group">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center mb-3 shadow-md shadow-emerald-500/20">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 transition">
                    Ekspor ke Excel (.xlsx)
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Rekap lengkap seluruh akun lintas role (Pembeli/Siswa, Kasir, Admin, Kepala Sekolah) beserta Role, NISN/Jabatan, Kelas/Unit Kerja, dan Saldo E-Wallet.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const fname = await exportUsers({
                      users: allUsers,
                      wallets,
                      format: 'xlsx',
                      adminName: currentUser?.fullName || 'Administrator Kop46',
                    });
                    addToast({
                      type: 'success',
                      title: 'File Excel Berhasil Diunduh!',
                      message: `File "${fname}" telah siap dibuka di perangkat Anda.`,
                    });
                    setShowExportModal(false);
                  }}
                  className="mt-4 w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh File Excel</span>
                </button>
              </div>

              {/* Option 2: PDF Resmi (.pdf) */}
              <div className="p-4 rounded-2xl border-2 border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 hover:border-indigo-500 transition flex flex-col justify-between group">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-3 shadow-md shadow-indigo-600/20">
                    <FileText className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 transition">
                    Ekspor ke PDF (.pdf)
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Format dokumen resmi dengan KOP Surat Koperasi Konsumen SMKN 46 Jakarta, tabel tersusun rapi siap cetak dan diarsipkan sekolah.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const fname = await exportUsers({
                      users: allUsers,
                      wallets,
                      format: 'pdf',
                      adminName: currentUser?.fullName || 'Administrator Kop46',
                    });
                    addToast({
                      type: 'success',
                      title: 'Dokumen PDF Berhasil Dibuat!',
                      message: `Dokumen "${fname}" telah diunduh siap cetak.`,
                    });
                    setShowExportModal(false);
                  }}
                  className="mt-4 w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/20 flex items-center justify-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Dokumen PDF</span>
                </button>
              </div>

              {/* Option 3: Word (.docx) */}
              <div className="p-4 rounded-2xl border-2 border-sky-500/30 bg-sky-50/40 dark:bg-sky-950/20 hover:border-sky-500 transition flex flex-col justify-between group">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center mb-3 shadow-md shadow-sky-600/20">
                    <FileEdit className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-sky-600 transition">
                    Ekspor ke Word (.docx)
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Dokumen Microsoft Word yang dapat diedit, lengkap dengan KOP Koperasi, tabel akun semua role (NISN/Jabatan, Kelas/Unit, Saldo), dan siap disesuaikan Admin.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isExportingDocx}
                  onClick={async () => {
                    if (isExportingDocx) return;
                    setIsExportingDocx(true);
                    try {
                      const fname = await exportUsersToDocx({
                        users: allUsers,
                        wallets,
                        adminName: currentUser?.fullName || 'Administrator Kop46',
                      });
                      addToast({
                        type: 'success',
                        title: 'Dokumen Word Berhasil Dibuat!',
                        message: `File "${fname}" telah diunduh dan siap diedit di Microsoft Word.`,
                      });
                      setShowExportModal(false);
                    } catch (err: any) {
                      addToast({
                        type: 'error',
                        title: 'Gagal Mengekspor Word',
                        message: err?.message || 'Terjadi kesalahan saat membuat dokumen .docx.',
                      });
                    } finally {
                      setIsExportingDocx(false);
                    }
                  }}
                  className="mt-4 w-full py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md shadow-sky-600/20 flex items-center justify-center gap-1.5 transition disabled:opacity-60"
                >
                  {isExportingDocx ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Membuat File...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh Dokumen Word</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                Tutup Jendela
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 7: Riwayat Mutasi Saldo & Rekening Koran Siswa */}
      {selectedUserForMutation && (
        <UserBalanceMutationModal
          user={selectedUserForMutation}
          onClose={() => setSelectedUserForMutation(null)}
        />
      )}
    </div>
  );
};
