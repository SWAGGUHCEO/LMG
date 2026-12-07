'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sliders, ArrowRight, RotateCcw, CheckCircle2 } from 'lucide-react';
import { DIAGNOSTIC_OPTIONS, generateBrandDiagnosis } from '@/lib/demo-data';
import { useSystem } from '@/components/providers/SystemProvider';

export function BrandDiagnosticMachine() {
  const [identityType, setIdentityType] = useState<string | null>(null);
  const [bottleneck, setBottleneck] = useState<string | null>(null);
  const [targetScale, setTargetScale] = useState<string | null>(null);

  const { playSound, unlockMilestone, openInquiryModal } = useSystem();

  const isComplete = Boolean(identityType && bottleneck && targetScale);
  const diagnosis = isComplete
    ? generateBrandDiagnosis(identityType!, bottleneck!, targetScale!)
    : null;

  const handleSelectIdentity = (val: string) => {
    playSound('click');
    setIdentityType(val);
  };

  const handleSelectBottleneck = (val: string) => {
    playSound('click');
    setBottleneck(val);
  };

  const handleSelectScale = (val: string) => {
    playSound('terminal');
    setTargetScale(val);
    unlockMilestone('brand_diagnostic');
  };

  const handleReset = () => {
    playSound('click');
    setIdentityType(null);
    setBottleneck(null);
    setTargetScale(null);
  };

  return (
    <section className="space-y-6" aria-labelledby="diagnostic-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
            BRAND DIAGNOSTIC · 3 CLICKS
          </p>
          <h2
            id="diagnostic-heading"
            className="mt-1.5 font-sans text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            Find where your brand is losing leverage.
          </h2>
        </div>

        {(identityType || bottleneck || targetScale) && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-stone hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      <div className="te-panel grid gap-6 rounded-3xl p-6 sm:p-8 lg:grid-cols-12">
        {/* Left: Machined Keycap Selectors */}
        <div className="space-y-6 lg:col-span-7">
          <div>
            <p className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
              01 · WHO YOU ARE
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {DIAGNOSTIC_OPTIONS.identityTypes.map((opt) => {
                const active = identityType === opt;
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSelectIdentity(opt)}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-xs font-medium transition-all ${
                      active
                        ? 'border-ink bg-ink text-paper shadow-keycap'
                        : 'border-groove bg-chalk text-ink hover:border-ink/40 hover:bg-paper'
                    }`}
                  >
                    <span>{opt}</span>
                    <span
                      className={`h-2 w-2 rounded-full ${active ? 'bg-signal' : 'bg-groove'}`}
                    />
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className={identityType ? 'opacity-100' : 'opacity-55'}>
            <p className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
              02 · BIGGEST BOTTLENECK
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {DIAGNOSTIC_OPTIONS.bottlenecks.map((opt) => {
                const active = bottleneck === opt;
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      if (!identityType) setIdentityType(DIAGNOSTIC_OPTIONS.identityTypes[0]);
                      handleSelectBottleneck(opt);
                    }}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-xs font-medium transition-all ${
                      active
                        ? 'border-ink bg-ink text-paper shadow-keycap'
                        : 'border-groove bg-chalk text-ink hover:border-ink/40 hover:bg-paper'
                    }`}
                  >
                    <span>{opt}</span>
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        active ? 'bg-signal' : 'bg-groove'
                      }`}
                    />
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className={bottleneck ? 'opacity-100' : 'opacity-55'}>
            <p className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
              03 · TARGET SCALE
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {DIAGNOSTIC_OPTIONS.targetScales.map((opt) => {
                const active = targetScale === opt;
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      if (!identityType) setIdentityType(DIAGNOSTIC_OPTIONS.identityTypes[0]);
                      if (!bottleneck) setBottleneck(DIAGNOSTIC_OPTIONS.bottlenecks[0]);
                      handleSelectScale(opt);
                    }}
                    className={`rounded-xl border px-3.5 py-3 text-left text-xs font-medium transition-all ${
                      active
                        ? 'border-signal bg-signal text-paper shadow-signal-key'
                        : 'border-groove bg-chalk text-ink hover:border-ink/40 hover:bg-paper'
                    }`}
                  >
                    {opt}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Brushed Aluminum Readout Bay */}
        <div className="te-recessed flex flex-col justify-between rounded-2xl p-6 lg:col-span-5">
          {diagnosis ? (
            <motion.div
              key={diagnosis.summary}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex h-full flex-col justify-between space-y-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-groove pb-3">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-signal">
                    {`${diagnosis.code} · READY`}
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-signal" />
                </div>

                <h3 className="font-sans text-lg font-semibold leading-snug text-ink">
                  {diagnosis.headline}
                </h3>

                <ul className="space-y-3 text-xs leading-relaxed text-stone">
                  {diagnosis.points.map((point, idx) => (
                    <li key={idx} className="flex gap-2.5">
                      <span className="font-mono font-semibold text-ink">0{idx + 1}</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() =>
                  openInquiryModal({
                    identityType: identityType || undefined,
                    bottleneck: bottleneck || undefined,
                    targetScale: targetScale || undefined,
                    diagnosisSummary: diagnosis.summary,
                    message: `Diagnostic Output: ${diagnosis.headline}\nTarget Scale: ${targetScale}`,
                  })
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-xs font-medium text-paper transition-colors hover:bg-signal"
              >
                <span>Open Pre-Filled Inquiry</span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </motion.div>
          ) : (
            <div className="flex h-full min-h-[250px] flex-col items-center justify-center text-center">
              <div className="mb-3 rounded-2xl border border-groove bg-paper p-3 text-stone shadow-keycap">
                <Sliders className="h-5 w-5" />
              </div>
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ink">
                SELECT 3 INPUTS
              </p>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-stone">
                Pick your identity type, biggest bottleneck, and target scale for an instant
                tailored studio diagnosis.
              </p>
              <div className="mt-5 flex items-center gap-2 font-mono text-[11px] text-stone/60">
                <span className={identityType ? 'font-bold text-signal' : ''}>01</span>
                <span>&middot;</span>
                <span className={bottleneck ? 'font-bold text-signal' : ''}>02</span>
                <span>&middot;</span>
                <span className={targetScale ? 'font-bold text-signal' : ''}>03</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
