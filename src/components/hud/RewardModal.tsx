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
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="te-panel relative w-full max-w-xl rounded-2xl p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setRewardModalOpen(false);
              }}
              aria-label="Close reward modal"
              className="absolute right-4 top-4 rounded-full border border-groove bg-chalk p-1.5 text-stone hover:border-ink hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-signal/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-signal">
              <Sparkles className="h-3 w-3" />
              <span>100% EXPLORED · LEVEL COMPLETE</span>
            </div>

            <h2 className="font-sans text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              3-Minute Brand Psychology Cheatcode
            </h2>
            <p className="mt-2 text-sm text-stone">
              Unlocked: <span className="font-medium text-ink">Priority Studio Access</span> +{' '}
              <span className="font-medium text-cobalt">0% Fee on Your First 25 Event Tickets</span>.
            </p>

            <div className="mt-6 space-y-3 rounded-xl border border-groove bg-chalk p-5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-signal">
                FIELD NOTES // 01–03
              </p>
              <div className="space-y-3 text-xs leading-relaxed text-stone">
                <p>
                  <strong className="font-mono text-ink">01. ISOLATION CODE:</strong> Pick one
                  visual rule nobody in your category uses and obey it across every touchpoint.
                  Memory encodes contrast, not polish.
                </p>
                <p>
                  <strong className="font-mono text-ink">02. MICRO-INVESTMENT LOOP:</strong> Give
                  visitors one 15-second tactile interaction (diagnostic or live preview) so the
                  IKEA Effect creates ownership before the call-to-action.
                </p>
                <p>
                  <strong className="font-mono text-ink">03. ARCHITECTURAL SCARCITY:</strong> Cap
                  slots or early-bird waves honestly and display real remaining capacity.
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
                      'Priority Inquiry unlocked via 100% Exploration. Looking to discuss Creative Direction & Brand Psychology.',
                  });
                }}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-4 py-3 text-xs font-medium text-paper transition-colors hover:bg-signal"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Claim Priority Inquiry</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.button>

              <Link
                href="/dashboard?reward=zero_fee_25"
                onClick={() => {
                  playSound('click');
                  setRewardModalOpen(false);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-cobalt px-4 py-3 text-xs font-medium text-paper shadow-cobalt-key hover:brightness-110"
              >
                <Ticket className="h-4 w-4" />
                <span>Claim 0% Fee (25 Tickets)</span>
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
