'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { playSynthSfx, type SoundEffect } from '@/lib/sound';
import type { AppMode, ExplorationMilestone, InquiryPrefill } from '@/lib/types';

const ALL_MILESTONES: ExplorationMilestone[] = [
  'mode_switch',
  'case_file',
  'brand_diagnostic',
  'ticket_preview',
];

const STORAGE_KEY_MILESTONES = 'lmg_explored_v1';
const STORAGE_KEY_REWARD_SEEN = 'lmg_reward_seen_v1';

interface SystemContextValue {
  mode: AppMode;
  setMode: (next: AppMode, silent?: boolean) => void;
  sfxEnabled: boolean;
  toggleSfx: () => void;
  playSound: (effect: SoundEffect) => void;
  unlockedMilestones: ExplorationMilestone[];
  unlockMilestone: (milestone: ExplorationMilestone) => void;
  explorationPercent: number;
  isLevelComplete: boolean;
  rewardModalOpen: boolean;
  setRewardModalOpen: (open: boolean) => void;
  inquiryModalOpen: boolean;
  openInquiryModal: (prefill?: InquiryPrefill) => void;
  closeInquiryModal: () => void;
  inquiryPrefill: InquiryPrefill | null;
}

const SystemContext = createContext<SystemContextValue | null>(null);

export function SystemProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<AppMode>('studio');
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(false); // Muted by default
  const [unlockedMilestones, setUnlockedMilestones] = useState<ExplorationMilestone[]>([]);
  const [rewardModalOpen, setRewardModalOpen] = useState<boolean>(false);
  const [inquiryModalOpen, setInquiryModalOpen] = useState<boolean>(false);
  const [inquiryPrefill, setInquiryPrefill] = useState<InquiryPrefill | null>(null);

  // Hydrate exploration progress from localStorage
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_MILESTONES);
      if (saved) {
        const parsed = JSON.parse(saved) as ExplorationMilestone[];
        if (Array.isArray(parsed)) {
          setUnlockedMilestones(parsed.filter((m) => ALL_MILESTONES.includes(m)));
        }
      }
    } catch {
      // Ignore storage failures in private windows
    }
  }, []);

  // Sync HTML data-mode attribute for accent transitions
  useEffect(() => {
    document.documentElement.setAttribute('data-mode', mode);
  }, [mode]);

  const playSound = useCallback(
    (effect: SoundEffect) => {
      if (sfxEnabled) {
        playSynthSfx(effect);
      }
    },
    [sfxEnabled]
  );

  const toggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      if (next) {
        // Immediate tactile confirmation click when turning SFX ON
        playSynthSfx('click');
      }
      return next;
    });
  }, []);

  const unlockMilestone = useCallback(
    (milestone: ExplorationMilestone) => {
      setUnlockedMilestones((prev) => {
        if (prev.includes(milestone)) return prev;
        const next = [...prev, milestone];
        try {
          window.localStorage.setItem(STORAGE_KEY_MILESTONES, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }

        if (next.length === ALL_MILESTONES.length) {
          const alreadyShown = window.localStorage.getItem(STORAGE_KEY_REWARD_SEEN);
          if (!alreadyShown) {
            try {
              window.localStorage.setItem(STORAGE_KEY_REWARD_SEEN, '1');
            } catch {
              // Ignore
            }
            if (sfxEnabled) playSynthSfx('unlock');
            setTimeout(() => setRewardModalOpen(true), 420);
          }
        }
        return next;
      });
    },
    [sfxEnabled]
  );

  const setMode = useCallback(
    (next: AppMode, silent = false) => {
      setModeState((prev) => {
        if (prev !== next) {
          if (!silent && sfxEnabled) {
            playSynthSfx(next === 'studio' ? 'switch_studio' : 'switch_live');
          }
          unlockMilestone('mode_switch');
        }
        return next;
      });
    },
    [sfxEnabled, unlockMilestone]
  );

  const openInquiryModal = useCallback(
    (prefill?: InquiryPrefill) => {
      if (sfxEnabled) playSynthSfx('click');
      setInquiryPrefill(prefill ?? null);
      setInquiryModalOpen(true);
    },
    [sfxEnabled]
  );

  const closeInquiryModal = useCallback(() => {
    setInquiryModalOpen(false);
  }, []);

  const explorationPercent = Math.round(
    (unlockedMilestones.length / ALL_MILESTONES.length) * 100
  );
  const isLevelComplete = unlockedMilestones.length >= ALL_MILESTONES.length;

  const value = useMemo<SystemContextValue>(
    () => ({
      mode,
      setMode,
      sfxEnabled,
      toggleSfx,
      playSound,
      unlockedMilestones,
      unlockMilestone,
      explorationPercent,
      isLevelComplete,
      rewardModalOpen,
      setRewardModalOpen,
      inquiryModalOpen,
      openInquiryModal,
      closeInquiryModal,
      inquiryPrefill,
    }),
    [
      mode,
      setMode,
      sfxEnabled,
      toggleSfx,
      playSound,
      unlockedMilestones,
      unlockMilestone,
      explorationPercent,
      isLevelComplete,
      rewardModalOpen,
      inquiryModalOpen,
      openInquiryModal,
      closeInquiryModal,
      inquiryPrefill,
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
