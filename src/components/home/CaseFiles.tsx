'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FolderOpen, FolderClosed, ArrowUpRight } from 'lucide-react';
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
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-lemon">
            01 // CLASSIFIED CASE FILES
          </p>
          <h2
            id="case-files-heading"
            className="mt-2 font-sans text-2xl font-semibold tracking-tight text-white sm:text-3xl"
          >
            Open a Dossier. See How Gravity Is Built.
          </h2>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-silver">
          CLICK TO DECLASSIFY [3 FILES]
        </span>
      </div>

      <div className="space-y-3">
        {CASE_FILES.map((file) => {
          const isOpen = openId === file.id;
          return (
            <div
              key={file.id}
              className={`hardware-panel overflow-hidden rounded-lg transition-colors ${
                isOpen ? 'border-lemon/60 bg-carbon-elevated' : 'hover:border-zinc-600'
              }`}
            >
              <button
                type="button"
                onClick={() => handleToggle(file.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
              >
                <div className="flex items-start gap-3.5 sm:items-center">
                  <span
                    className={`mt-0.5 rounded border p-2 sm:mt-0 ${
                      isOpen
                        ? 'border-lemon/40 bg-lemon/10 text-lemon'
                        : 'border-hairline bg-matte text-silver'
                    }`}
                  >
                    {isOpen ? (
                      <FolderOpen className="h-4 w-4" />
                    ) : (
                      <FolderClosed className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-silver">
                      {file.classification} · {file.readTime}
                    </p>
                    <h3 className="mt-1 font-sans text-base font-medium text-white sm:text-lg">
                      <span className="font-mono text-lemon">{file.code}:</span> {file.title}
                    </h3>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ${
                    isOpen
                      ? 'border-lemon bg-lemon text-matte'
                      : 'border-hairline bg-matte text-silver'
                  }`}
                >
                  {isOpen ? '[CLOSE]' : '[OPEN]'}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }}
                    className="overflow-hidden border-t border-hairline"
                  >
                    <div className="grid gap-5 px-5 py-5 sm:grid-cols-3 sm:px-6 sm:py-6">
                      <div className="space-y-1.5">
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-silver">
                          THE REALITY
                        </p>
                        <p className="text-sm leading-relaxed text-zinc-200">{file.thesis}</p>
                      </div>

                      <div className="space-y-1.5">
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-lemon">
                          PSYCHOLOGICAL MECHANISM
                        </p>
                        <p className="text-sm leading-relaxed text-silver">{file.mechanism}</p>
                      </div>

                      <div className="space-y-1.5">
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white">
                          LEMON INTERVENTION
                        </p>
                        <p className="text-sm leading-relaxed text-silver">{file.intervention}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-matte/70 px-5 py-3.5 sm:px-6">
                      <p className="font-mono text-xs text-silver">
                        OUTCOME: <span className="text-white">{file.outcome}</span>
                      </p>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() =>
                          openInquiryModal({
                            message: `Interested in ${file.code}: ${file.title}`,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded bg-lemon px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-matte hover:shadow-lemon-glow"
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
