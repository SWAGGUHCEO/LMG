'use client';

import { motion } from 'framer-motion';
import { useSystem } from '@/components/providers/SystemProvider';

export function ModeCartridgeSwitch() {
  const { mode, setMode } = useSystem();
  const isStudio = mode === 'studio';

  return (
    <div className="mx-auto w-full max-w-xl">
      <div
        role="tablist"
        aria-label="Lemon Music Group Dual Mode Switch"
        className="te-recessed relative grid grid-cols-2 gap-1.5 rounded-2xl p-1.5"
      >
        {/* MODE A: STUDIO */}
        <button
          type="button"
          role="tab"
          aria-selected={isStudio}
          onClick={() => setMode('studio')}
          className={`relative z-10 flex items-center justify-between rounded-xl px-4 py-3 text-left transition-colors sm:px-5 ${
            isStudio ? 'text-ink' : 'text-stone hover:text-ink'
          }`}
        >
          {isStudio && (
            <motion.div
              layoutId="cartridge-active-bg"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 -z-10 rounded-xl border border-groove bg-paper shadow-keycap"
            />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full transition-colors ${
                  isStudio ? 'bg-signal' : 'bg-stone/35'
                }`}
              />
              <span className="font-mono text-xs font-semibold tracking-wider">01 STUDIO</span>
            </div>
            <p className="mt-0.5 hidden text-[11px] text-stone sm:block">
              Direction &amp; Brand Psychology
            </p>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-stone">A</span>
        </button>

        {/* MODE B: LIVE TICKETS */}
        <button
          type="button"
          role="tab"
          aria-selected={!isStudio}
          onClick={() => setMode('live')}
          className={`relative z-10 flex items-center justify-between rounded-xl px-4 py-3 text-left transition-colors sm:px-5 ${
            !isStudio ? 'text-ink' : 'text-stone hover:text-ink'
          }`}
        >
          {!isStudio && (
            <motion.div
              layoutId="cartridge-active-bg"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 -z-10 rounded-xl border border-groove bg-paper shadow-keycap"
            />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full transition-colors ${
                  !isStudio ? 'bg-cobalt animate-pulse' : 'bg-stone/35'
                }`}
              />
              <span className="font-mono text-xs font-semibold tracking-wider">
                02 LIVE TICKETS
              </span>
            </div>
            <p className="mt-0.5 hidden text-[11px] text-stone sm:block">
              Event Drops &amp; $1 Ticketing
            </p>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-stone">B</span>
        </button>
      </div>
    </div>
  );
}
