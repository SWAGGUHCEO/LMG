'use client';

import { motion } from 'framer-motion';
import { Sparkles, Ticket } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';

export function ModeCartridgeSwitch() {
  const { mode, setMode } = useSystem();
  const isStudio = mode === 'studio';

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="mb-2 flex items-center justify-between px-1 font-mono text-[10px] uppercase tracking-[0.22em] text-silver">
        <span>SELECT SYSTEM CARTRIDGE</span>
        <span className={isStudio ? 'text-lemon' : 'text-cyan'}>
          ACTIVE: {isStudio ? '01 // STUDIO' : '02 // LIVE TICKETS'}
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Lemon Music Group Dual Mode Switch"
        className="hardware-panel relative grid grid-cols-2 gap-1.5 rounded-xl bg-carbon p-1.5"
      >
        {/* MODE A: STUDIO */}
        <button
          type="button"
          role="tab"
          aria-selected={isStudio}
          onClick={() => setMode('studio')}
          className={`relative z-10 flex items-center justify-between rounded-lg px-3.5 py-3.5 text-left transition-colors sm:px-5 ${
            isStudio ? 'text-matte' : 'text-silver hover:text-white'
          }`}
        >
          {isStudio && (
            <motion.div
              layoutId="cartridge-active-bg"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 -z-10 rounded-lg bg-lemon shadow-lemon-glow"
            />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  isStudio ? 'bg-matte' : 'bg-zinc-600'
                }`}
              />
              <span className="font-mono text-xs font-bold tracking-wider sm:text-sm">
                01 // STUDIO
              </span>
            </div>
            <p
              className={`mt-1 font-mono text-[10px] tracking-wide hidden sm:block ${
                isStudio ? 'text-matte/75' : 'text-zinc-500'
              }`}
            >
              Direction · Production · Psychology
            </p>
          </div>
          <Sparkles className="h-4 w-4 shrink-0" />
        </button>

        {/* MODE B: LIVE TICKETS */}
        <button
          type="button"
          role="tab"
          aria-selected={!isStudio}
          onClick={() => setMode('live')}
          className={`relative z-10 flex items-center justify-between rounded-lg px-3.5 py-3.5 text-left transition-colors sm:px-5 ${
            !isStudio ? 'text-matte' : 'text-silver hover:text-white'
          }`}
        >
          {!isStudio && (
            <motion.div
              layoutId="cartridge-active-bg"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 -z-10 rounded-lg bg-cyan shadow-cyan-glow"
            />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  !isStudio ? 'bg-matte animate-pulse' : 'bg-zinc-600'
                }`}
              />
              <span className="font-mono text-xs font-bold tracking-wider sm:text-sm">
                02 // LIVE TICKETS
              </span>
            </div>
            <p
              className={`mt-1 font-mono text-[10px] tracking-wide hidden sm:block ${
                !isStudio ? 'text-matte/75' : 'text-zinc-500'
              }`}
            >
              Event Drops · $1/Ticket Launchpad
            </p>
          </div>
          <Ticket className="h-4 w-4 shrink-0" />
        </button>
      </div>
    </div>
  );
}
