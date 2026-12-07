'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Minus, ArrowUpRight } from 'lucide-react';
import { CASE_FILES } from '@/lib/demo-data';
import { useSystem } from '@/components/providers/SystemProvider';

export function CaseFiles() {
  const [openId, setOpenId] = useState<string | null>(null);
  const { playSound, unlockMilestone, openInquiryModal } = useSystem();

  const handleToggle = (id: string) => {
    playSound('click');
    const next = openId === id ? null : id;
    setOpenId(next);
    if (next) {
      unlockMilestone('case_file');
    }
  };

  return (
    <section className="space-y-6" aria-labelledby="case-files-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
            CASE FILES · 01–03
          </p>
          <h2
            id="case-files-heading"
            className="mt-1.5 font-sans text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            How cultural gravity is engineered.
          </h2>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-stone">
          SELECT A FILE TO OPEN
        </span>
      </div>

      <div className="divide-y divide-groove overflow-hidden rounded-2xl border border-groove bg-paper shadow-panel">
        {CASE_FILES.map((file) => {
          const isOpen = openId === file.id;
          return (
            <div key={file.id} className="transition-colors">
              <button
                type="button"
                onClick={() => handleToggle(file.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-chalk/70 sm:px-8 sm:py-6"
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-5">
                  <span className="font-mono text-xs font-semibold tracking-wider text-signal">
                    {file.code}
                  </span>
                  <h3 className="font-sans text-lg font-medium tracking-tight text-ink sm:text-xl">
                    {file.title}
                  </h3>
                </div>

                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isOpen
                      ? 'border-ink bg-ink text-paper'
                      : 'border-groove bg-chalk text-ink'
                  }`}
                >
                  {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }}
                    className="overflow-hidden border-t border-groove bg-chalk/60"
                  >
                    <div className="grid gap-6 px-6 py-6 sm:grid-cols-3 sm:px-8">
                      <div className="space-y-1.5">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
                          THE REALITY
                        </p>
                        <p className="text-sm leading-relaxed text-ink">{file.thesis}</p>
                      </div>

                      <div className="space-y-1.5">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-signal">
                          PSYCHOLOGY
                        </p>
                        <p className="text-sm leading-relaxed text-stone">{file.mechanism}</p>
                      </div>

                      <div className="space-y-1.5">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink">
                          OUR INTERVENTION
                        </p>
                        <p className="text-sm leading-relaxed text-stone">{file.intervention}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-groove px-6 py-4 sm:px-8">
                      <p className="text-xs text-stone">
                        <span className="font-mono font-semibold uppercase text-ink">Result: </span>
                        {file.outcome}
                      </p>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() =>
                          openInquiryModal({
                            message: `Interested in ${file.code}: ${file.title}`,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-paper transition-colors hover:bg-signal"
                      >
                        <span>{file.ctaLabel}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
