'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { AppMode, InquiryPrefill } from '@/lib/types';

interface SystemContextValue {
  mode: AppMode;
  setMode: (next: AppMode) => void;
  inquiryModalOpen: boolean;
  openInquiryModal: (prefill?: InquiryPrefill) => void;
  closeInquiryModal: () => void;
  inquiryPrefill: InquiryPrefill | null;
  distributionModalOpen: boolean;
  openDistributionModal: () => void;
  closeDistributionModal: () => void;
}

const SystemContext = createContext<SystemContextValue | null>(null);

export function SystemProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<AppMode>('studio');
  const [inquiryModalOpen, setInquiryModalOpen] = useState<boolean>(false);
  const [inquiryPrefill, setInquiryPrefill] = useState<InquiryPrefill | null>(null);
  const [distributionModalOpen, setDistributionModalOpen] = useState<boolean>(false);

  const setMode = useCallback((next: AppMode) => {
    setModeState(next);
  }, []);

  const openInquiryModal = useCallback((prefill?: InquiryPrefill) => {
    setDistributionModalOpen(false);
    setInquiryPrefill(prefill ?? null);
    setInquiryModalOpen(true);
  }, []);

  const closeInquiryModal = useCallback(() => {
    setInquiryModalOpen(false);
  }, []);

  const openDistributionModal = useCallback(() => {
    setInquiryModalOpen(false);
    setDistributionModalOpen(true);
  }, []);

  const closeDistributionModal = useCallback(() => {
    setDistributionModalOpen(false);
  }, []);

  const value = useMemo<SystemContextValue>(
    () => ({
      mode,
      setMode,
      inquiryModalOpen,
      openInquiryModal,
      closeInquiryModal,
      inquiryPrefill,
      distributionModalOpen,
      openDistributionModal,
      closeDistributionModal,
    }),
    [
      mode,
      setMode,
      inquiryModalOpen,
      openInquiryModal,
      closeInquiryModal,
      inquiryPrefill,
      distributionModalOpen,
      openDistributionModal,
      closeDistributionModal,
    ]
  );

  return <SystemContext.Provider value={value}>{children}</SystemContext.Provider>;
}

export function useSystem(): SystemContextValue {
  const ctx = useContext(SystemContext);
  if (!ctx) {
    throw new Error('useSystem must be used inside SystemProvider');
  }
  return ctx;
}
