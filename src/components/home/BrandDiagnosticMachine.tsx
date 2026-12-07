'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, ArrowRight, RotateCcw, CheckCircle2 } from 'lucide-react';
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
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-lemon">
            02 // 3-CLICK BRAND DIAGNOSTIC MACHINE
          </p>
          <h2
            id="diagnostic-heading"
            className="mt-2 font-sans text-2xl font-semibold tracking-tight text-white sm:text-3xl"
          >
            Diagnose Your Bottleneck in 10 Seconds.
          </h2>
        </div>

        {(identityType || bottleneck || targetScale) && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-silver hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Reset Machine
          </button>
        )}
      </div>

      <div className="hardware-panel grid gap-6 rounded-xl p-5 sm:p-7 lg:grid-cols-12">
        {/* Left: 3 Tactile Selector Steps */}
        <div className="space-y-6 lg:col-span-7">
          {/* Step 1 */}
          <div>
            <p className="mb-2.5 font-mono text-[11px] uppercase tracking-widest text-silver">
              STEP 01 // IDENTITY TYPE
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {DIAGNOSTIC_OPTIONS.identityTypes.map((opt) => {
                const active = identityType === opt;
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleSelectIdentity(opt)}
                    className={`flex items-center justify-between rounded border px-3.5 py-2.5 text-left font-mono text-xs transition-colors ${
                      active
                        ? 'border-lemon bg-lemon/15 text-lemon'
                        : 'border-hairline bg-matte text-silver hover:border-zinc-600 hover:text-white'
                    }`}
                  >
                    <span>{opt}</span>
                    <span
                      className={`h-2 w-2 rounded-full ${active ? 'bg-lemon' : 'bg-zinc-700'}`}
                    />
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Step 2 */}
          <div className={identityType ? 'opacity-100' : 'opacity-50'}>
            <p className="mb-2.5 font-mono text-[11px] uppercase tracking-widest text-silver">
              STEP 02 // BIGGEST BOTTLENECK
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {DIAGNOSTIC_OPTIONS.bottlenecks.map((opt) => {
                const active = bottleneck === opt;
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      if (!identityType) setIdentityType(DIAGNOSTIC_OPTIONS.identityTypes[0]);
                      handleSelectBottleneck(opt);
                    }}
                    className={`flex items-center justify-between gap-2 rounded border px-3.5 py-2.5 text-left font-mono text-xs transition-colors ${
                      active
                        ? 'border-lemon bg-lemon/15 text-lemon'
                        : 'border-hairline bg-matte text-silver hover:border-zinc-600 hover:text-white'
                    }`}
                  >
                    <span>{opt}</span>
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        active ? 'bg-lemon' : 'bg-zinc-700'
                      }`}
                    />
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Step 3 */}
          <div className={bottleneck ? 'opacity-100' : 'opacity-50'}>
            <p className="mb-2.5 font-mono text-[11px] uppercase tracking-widest text-silver">
              STEP 03 // TARGET SCALE
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {DIAGNOSTIC_OPTIONS.targetScales.map((opt) => {
                const active = targetScale === opt;
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      if (!identityType) setIdentityType(DIAGNOSTIC_OPTIONS.identityTypes[0]);
                      if (!bottleneck) setBottleneck(DIAGNOSTIC_OPTIONS.bottlenecks[0]);
                      handleSelectScale(opt);
                    }}
                    className={`flex items-center justify-between gap-2 rounded border px-3 py-2.5 text-left font-mono text-xs transition-colors ${
                      active
                        ? 'border-lemon bg-lemon text-matte font-semibold'
                        : 'border-hairline bg-matte text-silver hover:border-zinc-600 hover:text-white'
                    }`}
                  >
                    <span>{opt}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Strategic Output Readout Screen */}
        <div className="flex flex-col justify-between rounded-lg border border-hairline bg-matte p-5 lg:col-span-5">
          {diagnosis ? (
            <motion.div
              key={diagnosis.summary}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex h-full flex-col justify-between space-y-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-hairline pb-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-lemon">
                    {`${diagnosis.code} // READY`}
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-lemon" />
                </div>

                <h3 className="font-sans text-lg font-semibold leading-snug text-white">
                  {diagnosis.headline}
                </h3>

                <ul className="space-y-3 text-xs leading-relaxed text-silver">
                  {diagnosis.points.map((point, idx) => (
                    <li key={idx} className="flex gap-2.5">
                      <span className="font-mono text-lemon">0{idx + 1}</span>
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
                className="inline-flex w-full items-center justify-center gap-2 rounded bg-lemon px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-matte hover:shadow-lemon-glow"
              >
                <span>Open Pre-Filled Studio Inquiry</span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </motion.div>
          ) : (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center">
              <div className="mb-3 rounded-lg border border-hairline bg-carbon p-3 text-silver">
                <Cpu className="h-6 w-6" />
              </div>
              <p className="font-mono text-xs uppercase tracking-widest text-white">
                AWAITING 3 INPUTS
              </p>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-silver">
                Select your Identity Type, Biggest Bottleneck, and Target Scale to generate an
                instant 3-point Lemon Music Group strategic diagnosis.
              </p>
              <div className="mt-5 flex items-center gap-2 font-mono text-[10px] text-zinc-500">
                <span className={identityType ? 'text-lemon' : ''}>[01]</span>
                <span>→</span>
                <span className={bottleneck ? 'text-lemon' : ''}>[02]</span>
                <span>→</span>
                <span className={targetScale ? 'text-lemon' : ''}>[03]</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
