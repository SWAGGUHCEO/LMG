'use client';

import { motion } from 'framer-motion';
import { Sparkles, Check } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';
import type { ExplorationMilestone } from '@/lib/types';

const MILESTONE_META: { key: ExplorationMilestone; label: string }[] = [
  { key: 'mode_switch', label: 'Mode' },
  { key: 'case_file', label: 'Dossier' },
  { key: 'brand_diagnostic', label: 'Diagnostic' },
  { key: 'ticket_preview', label: 'Ticket Lab' },
];

export function ExplorationHud() {
  const {
    mode,
    unlockedMilestones,
    explorationPercent,
    isLevelComplete,
    setRewardModalOpen,
    playSound,
  } = useSystem();

  const isLive = mode === 'live';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 px-3 sm:px-6">
      <div className="pointer-events-auto mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-full border border-groove bg-paper/95 px-4 py-2.5 shadow-panel backdrop-blur-xl">
          {/* Left Compact Telemetry Readout */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  isLevelComplete
                    ? 'bg-signal animate-pulse'
                    : isLive
                      ? 'bg-cobalt'
                      : 'bg-signal'
                }`}
              />
              <span className="font-mono text-[11px] font-medium tracking-wider text-ink">
                EXPLORED {explorationPercent}%{' '}
                <span className="text-stone">[{unlockedMilestones.length}/4]</span>
              </span>
            </div>

            {/* 4 Minimalist Hardware Pips */}
            <div className="hidden items-center gap-1 sm:flex" aria-hidden="true">
              {MILESTONE_META.map((m, idx) => {
                const done = idx < unlockedMilestones.length;
                return (
                  <motion.span
                    key={m.key}
                    initial={false}
                    animate={{
                      backgroundColor: done ? (isLive ? '#0047FF' : '#E8491C') : '#DCD9D0',
                    }}
                    className="h-1.5 w-5 rounded-full"
                  />
                );
              })}
            </div>
          </div>

          {/* Right Subtle Milestone Chips or 100% Reward Pill */}
          {isLevelComplete ? (
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                playSound('unlock');
                setRewardModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-signal px-3.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-paper shadow-signal-key"
            >
              <Sparkles className="h-3 w-3" />
              <span>100% Unlocked — Open Reward</span>
            </motion.button>
          ) : (
            <div className="hidden items-center gap-1.5 md:flex">
              {MILESTONE_META.map((item) => {
                const done = unlockedMilestones.includes(item.key);
                return (
                  <span
                    key={item.key}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] transition-colors ${
                      done
                        ? 'bg-ink text-paper'
                        : 'bg-aluminum text-stone'
                    }`}
                  >
                    {done && <Check className="h-2.5 w-2.5" />}
                    {item.label}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
