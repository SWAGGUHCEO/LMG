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
      setError('Please complete your name, email, and a short note about your project.');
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="te-panel relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={() => {
                playSound('click');
                closeInquiryModal();
              }}
              aria-label="Close inquiry modal"
              className="absolute right-4 top-4 rounded-full border border-groove bg-chalk p-1.5 text-stone hover:border-ink hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>

            {submitted ? (
              <div className="space-y-4 py-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-signal/10 text-signal">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-signal">
                  INQUIRY RECEIVED
                </p>
                <h3 className="font-sans text-2xl font-semibold text-ink">Thank you, {name}.</h3>
                <p className="mx-auto max-w-sm text-sm text-stone">
                  {isLevelComplete
                    ? 'Your application is marked for Priority Review. We will reply within 24–48 hours.'
                    : 'Every project is reviewed directly by our team. If it is a fit, we will reply within 48 hours.'}
                </p>
                <button
                  type="button"
                  onClick={closeInquiryModal}
                  className="mt-2 rounded-full border border-groove bg-chalk px-5 py-2.5 text-xs font-medium text-ink hover:border-ink"
                >
                  Back to Lemon Studio
                </button>
              </div>
            ) : (
              <div>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
                    STUDIO APPLICATION
                  </span>
                  {isLevelComplete && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-signal/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-signal">
                      <Sparkles className="h-3 w-3" />
                      PRIORITY UNLOCKED
                    </span>
                  )}
                </div>

                <h3 className="font-sans text-2xl font-semibold tracking-tight text-ink">
                  Work With Lemon Studio
                </h3>
                <p className="mt-1.5 text-xs text-stone">
                  Tell us what you are building and what needs sharper direction.
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-stone">
                        Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="w-full rounded-xl border border-groove bg-chalk px-3.5 py-2.5 text-sm text-ink placeholder:text-stone/60 focus:border-ink focus:bg-paper focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-stone">
                        Email
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full rounded-xl border border-groove bg-chalk px-3.5 py-2.5 text-sm text-ink placeholder:text-stone/60 focus:border-ink focus:bg-paper focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-stone">
                        Identity Type
                      </label>
                      <select
                        value={identityType}
                        onChange={(e) => setIdentityType(e.target.value)}
                        className="w-full rounded-xl border border-groove bg-chalk px-3.5 py-2.5 text-sm text-ink focus:border-ink focus:bg-paper focus:outline-none"
                      >
                        <option>Artist / Music Project</option>
                        <option>Consumer / Fashion Brand</option>
                        <option>Tech / Cultural Venture</option>
                        <option>Event / Nightlife Collective</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-stone">
                        Primary Bottleneck
                      </label>
                      <select
                        value={bottleneck}
                        onChange={(e) => setBottleneck(e.target.value)}
                        className="w-full rounded-xl border border-groove bg-chalk px-3.5 py-2.5 text-sm text-ink focus:border-ink focus:bg-paper focus:outline-none"
                      >
                        <option>Blending in — low instant recognition</option>
                        <option>Sound, visuals &amp; story feel disconnected</option>
                        <option>Competing on price instead of status</option>
                        <option>Launch hype dies after 48 hours</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-stone">
                      Project Context
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Current stage, timeline, and where you want to take this next."
                      className="w-full rounded-xl border border-groove bg-chalk px-3.5 py-2.5 text-sm text-ink placeholder:text-stone/60 focus:border-ink focus:bg-paper focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {error}
                    </p>
                  )}

                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileTap={{ scale: 0.98 }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3.5 text-xs font-medium text-paper transition-colors hover:bg-signal disabled:opacity-60"
                  >
                    <span>{submitting ? 'Sending...' : 'Submit Application'}</span>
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
