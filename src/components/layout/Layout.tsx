import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { AnnouncementBanner } from './AnnouncementBanner';
import { ToastContainer } from '../common/ToastContainer';
import { QrisIncomingAlertBanner } from '../common/QrisIncomingAlertBanner';
import { PWAInstallBanner } from '../common/PWAInstallBanner';
import { MobileBottomNav } from './MobileBottomNav';
import { HelpCenterModal } from '../common/HelpCenterModal';
import { MinimalEasterEggAvatar } from '../common/MinimalEasterEggAvatar';
import { HelpCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';

interface LayoutProps {
  currentTab: string;
  onSelectTab: (tabId: string) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ currentTab, onSelectTab, children }) => {
  const { currentUser } = useAuth();
  const { headerConfig } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const isPembeli = currentUser?.role === 'ROLE_PEMBELI' || currentUser?.role === 'ROLE_SISWA';

  return (
    <div className="h-screen h-dvh w-full max-w-full overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row antialiased">
      <ToastContainer />
      <QrisIncomingAlertBanner />
      <PWAInstallBanner />

      {/* Main Sidebar: Fixed/Sticky full-height on >= lg desktop, Slide-over Drawer on < lg */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={onSelectTab}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Right Shell Column: Pinned Header + Exclusively Scrollable Content Area */}
      <div className="flex-1 min-w-0 w-full h-full min-h-0 flex flex-col overflow-hidden transition-all duration-300 ease-in-out">
        {/* Top Marquee Announcement Banner (Pinned) */}
        <div className="shrink-0">
          <AnnouncementBanner />
        </div>

        {/* Dynamic Topbar (Sticky/Pinned at top of right column) */}
        <div className="shrink-0 sticky top-0 z-30">
          <Topbar onOpenMobile={() => setMobileOpen(true)} />
        </div>

        {/* Exclusively Scrollable Right Content Viewport */}
        <div className="flex-1 min-h-0 h-full w-full overflow-y-auto overflow-x-clip custom-scrollbar flex flex-col">
          {/* Content Viewport with Safe-Area & Mobile Bottom Offset for Siswa */}
          <main
            className={`flex-1 min-w-0 w-full max-w-[1600px] mx-auto p-3 sm:p-5 lg:p-6 ${
              isPembeli ? 'pb-24 lg:pb-8' : 'pb-10'
            }`}
          >
            {children}
          </main>

          {/* Footer */}
          <footer
            className={`shrink-0 py-4 px-4 sm:px-6 border-t border-slate-200/80 dark:border-slate-800 text-center text-xs text-slate-400 dark:text-slate-500 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 min-w-0 ${
              isPembeli ? 'mb-16 lg:mb-0' : ''
            }`}
          >
            <span className="break-words max-w-full">
              {headerConfig?.coopName || 'Kop46 - Koperasi SMKN 46 Jakarta'} • {headerConfig?.slogan || 'Sistem Informasi Koperasi Sekolah'}
            </span>
            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 hover:underline font-bold shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Pusat Bantuan & Kotak Masuk</span>
            </button>
          </footer>
        </div>
      </div>

      {/* Role Pembeli / Siswa App-Like Bottom Navigation */}
      {isPembeli && (
        <MobileBottomNav
          currentTab={currentTab}
          onSelectTab={onSelectTab}
          onOpenCart={() => onSelectTab('catalog')}
        />
      )}

      {/* Pusat Bantuan & FAQ Modal */}
      <HelpCenterModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
      />

      {/* Easter Egg Profil Minimalis di pojok kanan bawah Dashboard */}
      <div
        className={`fixed right-3 sm:right-4 z-40 ${
          isPembeli ? 'bottom-20 lg:bottom-4' : 'bottom-3 sm:bottom-4'
        }`}
      >
        <MinimalEasterEggAvatar />
      </div>
    </div>
  );
};

