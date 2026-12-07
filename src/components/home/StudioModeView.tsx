'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight, Play } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';
import { CaseFiles } from './CaseFiles';
import { BrandDiagnosticMachine } from './BrandDiagnosticMachine';
import { PsychologyTerminal } from './PsychologyTerminal';

export function StudioModeView() {
  const { openInquiryModal, playSound } = useSystem();

  return (
    <motion.div
      key="studio-mode"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }}
      className="space-y-16 sm:space-y-20"
    >
      {/* Airy Luxury Hardware Hero */}
      <section className="te-panel rounded-3xl px-6 py-12 sm:px-12 sm:py-16 lg:px-16">
        <div className="max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-stone">
            <span className="inline-flex items-center gap-2 text-ink">
              <span className="h-2 w-2 rounded-full bg-signal" />
              CREATIVE DIRECTION · PRODUCTION · BRAND PSYCHOLOGY
            </span>
            <span className="rounded-full bg-aluminum px-2.5 py-0.5 text-[10px] text-stone">
              2 SLOTS OPEN
            </span>
          </div>

          <h1 className="font-sans text-4xl font-semibold leading-[1.04] tracking-[-0.03em] text-ink sm:text-6xl">
            We build <span className="text-signal">cultural gravity.</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-stone sm:text-lg">
            Good music and good products get ignored every day. Identity doesn&rsquo;t. Lemon Music
            Group engineers sound, visual worlds, and behavioral strategy for artists and brands who
            refuse to blend in.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => openInquiryModal()}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-medium text-paper transition-colors hover:bg-signal"
            >
              <span>Request Studio Inquiry</span>
              <ArrowUpRight className="h-4 w-4" />
            </motion.button>

            <a
              href="https://youtube.com/@ugucccio?si=VwLJ8h-khiq6jD3-"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSound('click')}
              className="inline-flex items-center gap-2 rounded-full border border-groove bg-chalk px-5 py-3.5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              <Play className="h-3.5 w-3.5 fill-current text-signal" />
              <span>Uncut Psychology (@ugucccio)</span>
            </a>
          </div>

          <div className="grid gap-6 border-t border-groove pt-8 sm:grid-cols-3">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                01 Direct Studio
              </p>
              <p className="mt-1 text-xs leading-relaxed text-stone">
                Zero agency layers. Built directly with creative leadership.
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                02 Behavioral Craft
              </p>
              <p className="mt-1 text-xs leading-relaxed text-stone">
                Rooted in brand psychology so audiences feel the difference in half a second.
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                03 48h Review
              </p>
              <p className="mt-1 text-xs leading-relaxed text-stone">
                Selective quarterly intake for projects built for permanence.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Case Files */}
      <CaseFiles />

      {/* 3-Click Brand Diagnostic Machine */}
      <BrandDiagnosticMachine />

      {/* Teenage Engineering OP-1 Signal Orange Psychology Button */}
      <PsychologyTerminal />
    </motion.div>
  );
}
