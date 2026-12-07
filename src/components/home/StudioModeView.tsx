'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight, Play, Shield } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';
import { CaseFiles } from './CaseFiles';
import { BrandDiagnosticMachine } from './BrandDiagnosticMachine';
import { PsychologyTerminal } from './PsychologyTerminal';

export function StudioModeView() {
  const { openInquiryModal, playSound } = useSystem();

  return (
    <motion.div
      key="studio-mode"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }}
      className="space-y-20"
    >
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl border border-hairline bg-carbon px-6 py-12 sm:px-10 sm:py-16 lg:px-14">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lemon/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em]">
            <span className="inline-flex items-center gap-2 rounded border border-lemon/40 bg-lemon/10 px-2.5 py-1 text-lemon">
              <span className="h-1.5 w-1.5 rounded-full bg-lemon animate-pulse" />
              CREATIVE DIRECTION · EXECUTIVE PRODUCTION · BRAND PSYCHOLOGY
            </span>
            <span className="text-silver">2 QUARTERLY SLOTS OPEN</span>
          </div>

          <h1 className="font-sans text-4xl font-semibold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-6xl">
            We Build <span className="text-lemon">Cultural Gravity.</span>
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-silver sm:text-lg">
            Good music and good products get ignored every day. Identity doesn&rsquo;t. Lemon Music
            Group engineers sound, perception, and behavioral architecture for artists and global
            brands who refuse to blend in.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => openInquiryModal()}
              className="inline-flex items-center gap-2 rounded-lg bg-lemon px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-matte shadow-lemon-glow transition-all hover:brightness-105"
            >
              <span>Request High-Ticket Inquiry</span>
              <ArrowUpRight className="h-4 w-4" />
            </motion.button>

            <a
              href="https://youtube.com/@ugucccio?si=VwLJ8h-khiq6jD3-"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSound('click')}
              className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-matte px-5 py-3.5 font-mono text-xs uppercase tracking-wider text-white transition-colors hover:border-lemon/60 hover:text-lemon"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Uncut Brand Psychology (@ugucccio)</span>
            </a>
          </div>

          <div className="grid gap-4 border-t border-hairline pt-6 sm:grid-cols-3">
            <div>
              <p className="font-mono text-xs font-semibold text-white">DIRECT LEADERSHIP</p>
              <p className="mt-1 text-xs text-silver">
                Zero agency layers. Built directly with studio direction.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-white">PSYCHOLOGY-FIRST</p>
              <p className="mt-1 text-xs text-silver">
                Grounded in Cialdini, Kahneman, and measurable conversion mechanics.
              </p>
            </div>
            <div className="flex items-start gap-2">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-lemon" />
              <div>
                <p className="font-mono text-xs font-semibold text-white">48H SELECTIVE REVIEW</p>
                <p className="mt-1 text-xs text-silver">
                  We partner exclusively with projects built for permanence.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curiosity Gap: Interactive Case Files */}
      <CaseFiles />

      {/* IKEA Effect: 3-Click Brand Diagnostic Machine */}
      <BrandDiagnosticMachine />

      {/* Variable Rewards: Interactive Psychology Terminal */}
      <PsychologyTerminal />
    </motion.div>
  );
}
