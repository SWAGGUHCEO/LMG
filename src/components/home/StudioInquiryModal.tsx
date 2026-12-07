'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';

export function StudioInquiryModal() {
  const { inquiryModalOpen, closeInquiryModal, inquiryPrefill, isLevelComplete, playSound } =
    useSystem();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [identityType, setIdentityType] = useState('Artist / Music Project');
  const [bottleneck, setBottleneck] = useState('Blending in — low instant recognition');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (inquiryModalOpen) {
      setSubmitted(false);
      setError(null);
      if (inquiryPrefill?.identityType) setIdentityType(inquiryPrefill.identityType);
      if (inquiryPrefill?.bottleneck) setBottleneck(inquiryPrefill.bottleneck);
      if (inquiryPrefill?.message) setMessage(inquiryPrefill.message);
    }
  }, [inquiryModalOpen, inquiryPrefill]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !email.trim() || message.trim().length < 8) {
      setError('Please complete your name, email, and a brief overview of your project.');
      return;
    }

    setSubmitting(true);
    playSound('click');

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          identity_type: identityType,
          bottleneck,
          target_scale: inquiryPrefill?.targetScale || null,
          diagnosis_summary: inquiryPrefill?.diagnosisSummary || null,
          message: message.trim(),
          priority_unlocked: isLevelComplete,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to submit inquiry right now.');
      }

      playSound('unlock');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {inquiryModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeInquiryModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="hardware-panel relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl bg-carbon p-6 sm:p-7"
          >
            <button
              type="button"
              onClick={() => {
                playSound('click');
                closeInquiryModal();
              }}
              aria-label="Close inquiry modal"
              className="absolute right-4 top-4 rounded border border-hairline p-1.5 text-silver hover:border-zinc-500 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {submitted ? (
              <div className="space-y-4 py-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-lemon/40 bg-lemon/10 text-lemon">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-lemon">
                  TRANSMISSION LOGGED
                </p>
                <h3 className="font-sans text-2xl font-semibold text-white">
                  Application Received, {name}.
                </h3>
                <p className="mx-auto max-w-sm text-sm text-silver">
                  {isLevelComplete
                    ? 'Your inquiry is flagged with Priority Review Access. Expect a direct response within 24–48 hours.'
                    : 'Every project is reviewed directly by our studio leadership. If it is a fit, we will reply within 48 hours.'}
                </p>
                <button
                  type="button"
                  onClick={closeInquiryModal}
                  className="mt-2 rounded border border-hairline bg-matte px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-white hover:border-lemon"
                >
                  Return to Lemon Studio
                </button>
              </div>
            ) : (
              <div>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-lemon">
                    01 // HIGH-TICKET STUDIO INQUIRY
                  </span>
                  {isLevelComplete && (
                    <span className="inline-flex items-center gap-1 rounded border border-lemon/50 bg-lemon/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-lemon">
                      <Sparkles className="h-3 w-3" />
                      PRIORITY UNLOCKED
                    </span>
                  )}
                </div>

                <h3 className="font-sans text-2xl font-semibold tracking-tight text-white">
                  Request Creative Direction
                </h3>
                <p className="mt-1.5 text-xs text-silver">
                  Selective quarterly intake. Tell us what you are building and where gravity is
                  leaking.
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-silver">
                        Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="w-full rounded border border-hairline bg-matte px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-lemon focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-silver">
                        Email
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full rounded border border-hairline bg-matte px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-lemon focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-silver">
                        Identity Type
                      </label>
                      <select
                        value={identityType}
                        onChange={(e) => setIdentityType(e.target.value)}
                        className="w-full rounded border border-hairline bg-matte px-3 py-2.5 text-sm text-white focus:border-lemon focus:outline-none"
                      >
                        <option>Artist / Music Project</option>
                        <option>Consumer / Fashion Brand</option>
                        <option>Tech / Cultural Venture</option>
                        <option>Event / Nightlife Collective</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-silver">
                        Primary Bottleneck
                      </label>
                      <select
                        value={bottleneck}
                        onChange={(e) => setBottleneck(e.target.value)}
                        className="w-full rounded border border-hairline bg-matte px-3 py-2.5 text-sm text-white focus:border-lemon focus:outline-none"
                      >
                        <option>Blending in — low instant recognition</option>
                        <option>Sound, visuals &amp; story feel disconnected</option>
                        <option>Competing on price instead of status</option>
                        <option>Launch hype dies after 48 hours</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-silver">
                      Project Context &amp; Goals
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Be direct. Current stage, timeline, and what needs to change."
                      className="w-full rounded border border-hairline bg-matte px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-lemon focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 font-mono text-xs text-red-400">
                      {error}
                    </p>
                  )}

                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileTap={{ scale: 0.98 }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded bg-lemon px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-matte hover:shadow-lemon-glow disabled:opacity-60"
                  >
                    <span>{submitting ? 'TRANSMITTING...' : 'SUBMIT STUDIO APPLICATION'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                </form>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
