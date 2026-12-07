'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Zap } from 'lucide-react';
import { PSYCHOLOGY_HACKS } from '@/lib/demo-data';
import { useSystem } from '@/components/providers/SystemProvider';

export function PsychologyTerminal() {
  const [index, setIndex] = useState<number>(0);
  const [pressCount, setPressCount] = useState<number>(0);
  const { playSound } = useSystem();

  const current = PSYCHOLOGY_HACKS[index];

  const handlePress = () => {
    playSound('terminal');
    setPressCount((c) => c + 1);
    // Variable reward rotation avoiding immediate duplicate
    setIndex((prev) => {
      if (pressCount < PSYCHOLOGY_HACKS.length - 1) {
        return (prev + 1) % PSYCHOLOGY_HACKS.length;
      }
      let next = Math.floor(Math.random() * PSYCHOLOGY_HACKS.length);
      if (next === prev) next = (prev + 1) % PSYCHOLOGY_HACKS.length;
      return next;
    });
  };

  return (
    <section className="hardware-panel rounded-xl p-5 sm:p-7" aria-labelledby="terminal-heading">
      <div className="grid items-center gap-6 lg:grid-cols-12">
        {/* Left: Hardware Display Screen */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              id="terminal-heading"
              className="font-mono text-[11px] uppercase tracking-[0.22em] text-lemon"
            >
              03 // VARIABLE REWARD PSYCHOLOGY TERMINAL
            </span>
            <span className="font-mono text-[11px] text-silver">
              {`DISPENSED: ${String(pressCount + 1).padStart(2, '0')} // ${current.code}`}
            </span>
          </div>

          <div className="min-h-[146px] rounded-lg border border-hairline bg-matte p-4 sm:p-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${current.id}-${pressCount}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-2.5"
              >
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span className="rounded bg-lemon/15 px-2 py-0.5 font-semibold text-lemon">
                    {current.principle}
                  </span>
                  <span className="text-zinc-500">REF: {current.theorist}</span>
                </div>
                <p className="font-sans text-base font-medium leading-snug text-white sm:text-lg">
                  {current.insight}
                </p>
                <p className="font-mono text-xs text-silver">
                  <span className="text-lemon">PLAYBOOK →</span> {current.application}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Right: Single Tactile Arcade Trigger Button */}
        <div className="flex flex-col items-stretch justify-center gap-3 lg:col-span-4">
          <motion.button
            type="button"
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.94, y: 2 }}
            onClick={handlePress}
            className="group relative flex min-h-[112px] flex-col items-center justify-center gap-2 rounded-lg border-2 border-lemon bg-lemon px-5 py-4 text-center font-mono text-xs font-bold uppercase tracking-wider text-matte shadow-lemon-glow transition-shadow hover:brightness-105"
          >
            <Zap className="h-5 w-5 transition-transform group-hover:scale-110" />
            <span>[ PRESS FOR BRAND PSYCHOLOGY HACK ]</span>
          </motion.button>
          <p className="text-center font-mono text-[10px] uppercase tracking-widest text-zinc-500">
            CIALDINI · KAHNEMAN · LOEWENSTEIN · ZEIGARNIK
          </p>
        </div>
      </div>
    </section>
  );
}
