'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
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
    <section className="te-panel rounded-3xl p-6 sm:p-8" aria-labelledby="terminal-heading">
      <div className="grid items-center gap-6 lg:grid-cols-12">
        {/* Left: Calm Matte Display */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              id="terminal-heading"
              className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-stone"
            >
              BEHAVIORAL PSYCHOLOGY LAB
            </span>
            <span className="font-mono text-[11px] text-stone">
              {`CARD ${String(pressCount + 1).padStart(2, '0')} · ${current.theorist.toUpperCase()}`}
            </span>
          </div>

          <div className="te-recessed min-h-[144px] rounded-2xl p-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${current.id}-${pressCount}`}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.16 }}
                className="space-y-2.5"
              >
                <span className="inline-block rounded-full bg-paper px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-signal shadow-sm">
                  {current.principle}
                </span>
                <p className="font-sans text-base font-medium leading-snug text-ink sm:text-lg">
                  {current.insight}
                </p>
                <p className="text-xs text-stone">
                  <span className="font-mono font-semibold text-ink">PLAYBOOK: </span>
                  {current.application}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Right: Signature Teenage Engineering Signal-Orange Tactile Keycap */}
        <div className="flex flex-col items-stretch justify-center gap-2.5 lg:col-span-4">
          <motion.button
            type="button"
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.95, y: 2 }}
            onClick={handlePress}
            className="group flex min-h-[116px] flex-col items-center justify-center gap-2 rounded-2xl bg-signal px-6 py-5 text-center font-mono text-xs font-semibold uppercase tracking-wider text-paper shadow-signal-key transition-all hover:brightness-105"
          >
            <Sparkles className="h-5 w-5 transition-transform group-hover:rotate-12" />
            <span>Press for Brand Psychology Hack</span>
          </motion.button>
          <p className="text-center font-mono text-[10px] uppercase tracking-widest text-stone">
            CIALDINI · KAHNEMAN · LOEWENSTEIN
          </p>
        </div>
      </div>
    </section>
  );
}
