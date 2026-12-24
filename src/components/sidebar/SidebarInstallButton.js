'use client';

import React, { useState, useEffect } from 'react';
import InstallModal from '@/components/pwa/InstallModal';
import { useLanguage } from '@/context/LanguageContext';
import styles from './SidebarInstallButton.module.scss';

export default function SidebarInstallButton({ isCollapsed }) {
  const { t } = useLanguage();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone ||
        document.referrer.includes('android-app://');

      setIsStandalone(Boolean(standalone));

      // Check if global prompt already caught
      if (window.deferredPwaPrompt) {
        setDeferredPrompt(window.deferredPwaPrompt);
      }

      const handlePrompt = (e) => {
        e.preventDefault();
        window.deferredPwaPrompt = e;
        setDeferredPrompt(e);
      };

      const handleInstallableEvent = () => {
        if (window.deferredPwaPrompt) {
          setDeferredPrompt(window.deferredPwaPrompt);
        }
      };

      window.addEventListener('beforeinstallprompt', handlePrompt);
      window.addEventListener('pwa:installable', handleInstallableEvent);

      return () => {
        window.removeEventListener('beforeinstallprompt', handlePrompt);
        window.removeEventListener('pwa:installable', handleInstallableEvent);
      };
    }
  }, []);

  if (isStandalone) {
    return null;
  }

  const label = t('sidebar.installApp', 'Install App');

  return (
    <>
      <div className={isCollapsed ? styles.installWrapperCollapsed : styles.installWrapper}>
        <button
          type="button"
          className={isCollapsed ? `${styles.installBtn} ${styles.collapsedBtn}` : styles.installBtn}
          onClick={() => setShowModal(true)}
          id={isCollapsed ? undefined : 'sidebar-install-app-btn'}
          aria-label={isCollapsed ? label : undefined}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          {isCollapsed
            ? <span className={styles.tooltip} aria-hidden="true">{t('sidebar.installLunarWolfApp', 'Install Lunar Wolf App')}</span>
            : <span>{label}</span>}
        </button>
      </div>

      <InstallModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        deferredPrompt={deferredPrompt}
        onInstalled={() => {
          setIsStandalone(true);
          setShowModal(false);
        }}
      />
    </>
  );
}
