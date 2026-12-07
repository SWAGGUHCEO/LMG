'use client';

import { motion } from 'framer-motion';
import { Sparkles, Check } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';
import type { ExplorationMilestone } from '@/lib/types';

const MILESTONE_META: { key: ExplorationMilestone; label: string }[] = [
  { key: 'mode_switch', label: 'SWITCH MODE' },
  { key: 'case_file', label: 'CASE FILE' },
  { key: 'brand_diagnostic', label: 'DIAGNOSTIC' },
  { key: 'ticket_preview', label: 'TICKET LAB' },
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
    <div className="fixed inset-x-0 bottom-3 z-40 px-3 sm:px-6 pointer-events-none">
      <div className="mx-auto max-w-4xl pointer-events-auto">
        <div className="hardware-panel flex flex-wrap items-center justify-between gap-3 rounded-lg bg-carbon/95 px-3.5 py-2.5 backdrop-blur-xl">
          {/* Left Readout & Segmented Bar */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  isLevelComplete
                    ? 'bg-lemon animate-pulse'
                    : isLive
                      ? 'bg-cyan'
                      : 'bg-lemon/80'
                }`}
              />
              <span className="font-mono text-[11px] font-medium tracking-wider text-white">
                SYSTEM EXPLORED: {explorationPercent}%{' '}
                <span className="text-silver">
                  [{unlockedMilestones.length}/4 UNLOCKED]
                </span>
              </span>
            </div>

            {/* 4-Segment Teenage Engineering Progress Bar */}
            <div className="hidden items-center gap-1 sm:flex" aria-hidden="true">
              {MILESTONE_META.map((m, idx) => {
                const done = idx < unlockedMilestones.length;
                return (
                  <motion.span
                    key={m.key}
                    initial={false}
                    animate={{
                      backgroundColor: done
                        ? isLive
                          ? '#00F0FF'
                          : '#DFFF00'
                        : '#262626',
                    }}
                    className="h-1.5 w-6 rounded-[1px]"
                  />
                );
              })}
            </div>
          </div>

          {/* Right Milestone Chips OR 100% Reward Trigger */}
          {isLevelComplete ? (
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                playSound('unlock');
                setRewardModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded bg-lemon px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-matte shadow-lemon-glow"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>LEVEL COMPLETE // CLAIM REWARD</span>
            </motion.button>
          ) : (
            <div className="hidden items-center gap-1.5 md:flex">
              {MILESTONE_META.map((item) => {
                const done = unlockedMilestones.includes(item.key);
                return (
                  <span
                    key={item.key}
                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] tracking-wider transition-colors ${
                      done
                        ? 'border-lemon/40 bg-lemon/10 text-lemon'
                        : 'border-hairline bg-matte text-zinc-500'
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
