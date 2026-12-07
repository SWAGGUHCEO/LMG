'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Sparkles, ArrowRight, Ticket, ShieldCheck } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';

export function RewardModal() {
  const { rewardModalOpen, setRewardModalOpen, openInquiryModal, playSound } = useSystem();

  return (
    <AnimatePresence>
      {rewardModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setRewardModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="hardware-panel relative w-full max-w-xl rounded-lg border-lemon/50 bg-carbon p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setRewardModalOpen(false);
              }}
              aria-label="Close reward modal"
              className="absolute right-4 top-4 rounded border border-hairline p-1.5 text-silver hover:border-zinc-500 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-4 inline-flex items-center gap-2 rounded border border-lemon/40 bg-lemon/10 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-lemon">
              <Sparkles className="h-3.5 w-3.5" />
              <span>SYSTEM EXPLORED: 100% // LEVEL COMPLETE</span>
            </div>

            <h2 className="font-sans text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Unlocked: 3-Minute Brand Psychology Cheatcode
            </h2>
            <p className="mt-2 text-sm text-silver">
              Plus <span className="text-white font-medium">Priority Studio Inquiry Access</span>{' '}
              and <span className="text-lemon font-medium">0% Fee on Your First 25 Event Tickets</span>.
            </p>

            {/* The Actual 3-Minute Brand Psychology Cheatcode */}
            <div className="mt-6 space-y-3 rounded border border-hairline bg-matte p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-lemon">
                CLASSIFIED CHEATCODE // 01–03
              </p>
              <div className="space-y-3 text-xs leading-relaxed text-silver">
                <p>
                  <strong className="font-mono text-white">01. ISOLATION CODE:</strong> Pick one
                  visual rule nobody in your category uses and obey it ruthlessly across every
                  touchpoint. Memory encodes contrast, never polish.
                </p>
                <p>
                  <strong className="font-mono text-white">02. MICRO-INVESTMENT LOOP:</strong> Never
                  open with a cold pitch. Give visitors one 15-second interactive input (diagnostic,
                  preview, toggle) so the IKEA Effect builds ownership before the CTA.
                </p>
                <p>
                  <strong className="font-mono text-white">03. SCARCITY WITH ARCHITECTURE:</strong>{' '}
                  Cap slots or early-bird tiers honestly and show live remaining capacity. Real
                  limits amplify status without discounting your craft.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setRewardModalOpen(false);
                  openInquiryModal({
                    message:
                      'Priority Inquiry unlocked via 100% System Exploration. Looking to discuss Creative Direction / Brand Psychology.',
                  });
                }}
                className="inline-flex items-center justify-center gap-2 rounded bg-lemon px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-matte hover:shadow-lemon-glow"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Priority Studio Access</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.button>

              <Link
                href="/dashboard?reward=zero_fee_25"
                onClick={() => {
                  playSound('click');
                  setRewardModalOpen(false);
                }}
                className="inline-flex items-center justify-center gap-2 rounded border border-cyan/50 bg-cyan/10 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-cyan hover:bg-cyan hover:text-matte transition-colors"
              >
                <Ticket className="h-4 w-4" />
                <span>Claim 0% Fee (25 Tix)</span>
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
