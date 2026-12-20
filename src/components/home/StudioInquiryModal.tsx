'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, CheckCircle2 } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';

const ENGAGEMENT_OPTIONS = [
  'Brand & Release Audit ($99)',
  'Release Direction & Rollout Kit ($249)',
  'Full Brand, Rollout & Conversion Kit ($289)',
  'Custom Scope',
] as const;

export function StudioInquiryModal() {
  const { inquiryModalOpen, closeInquiryModal, inquiryPrefill } = useSystem();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [identityType, setIdentityType] = useState('Artist');
  const [selectedOffer, setSelectedOffer] = useState<string>(ENGAGEMENT_OPTIONS[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (inquiryModalOpen) {
      setSubmitted(false);
      setError(null);
      if (inquiryPrefill?.targetScale) {
        setSelectedOffer(inquiryPrefill.targetScale);
      }
      if (inquiryPrefill?.message) {
        setMessage(inquiryPrefill.message);
      } else {
        setMessage('');
      }
    }
  }, [inquiryModalOpen, inquiryPrefill]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !email.trim() || message.trim().length < 6) {
      setError('Please enter your name, email, and a short project note.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          identity_type: identityType,
          bottleneck: inquiryPrefill?.bottleneck || selectedOffer,
          target_scale: selectedOffer,
          message: message.trim(),
          priority_unlocked: false,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not send inquiry.');
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="lmg-card relative max-h-[92vh] w-full max-w-md overflow-y-auto p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={closeInquiryModal}
              aria-label="Close contact dialog"
              className="absolute right-4 top-4 rounded-full border border-ink p-1.5 text-ink hover:bg-pinksoft"
            >
              <X className="h-4 w-4" />
            </button>

            {submitted ? (
              <div className="space-y-4 py-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-pinksoft text-pinkbg">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="font-sans text-2xl font-bold text-ink">Inquiry Received.</h3>
                <p className="text-sm text-muted">
                  Thanks, {name}. We logged your request for{' '}
                  <strong className="text-ink">{selectedOffer}</strong> and will reply to {email}{' '}
                  within 48 hours.
                </p>
                <button
                  type="button"
                  onClick={closeInquiryModal}
                  className="mt-2 rounded-full border-2 border-ink bg-pinkbg px-6 py-2.5 text-xs font-semibold text-white hover:bg-ink"
                >
                  Close
                </button>
              </div>
            ) : (
              <div>
                <h3 className="font-sans text-2xl font-bold text-ink">Order a Bundle</h3>
                <p className="mt-1 text-sm text-muted">
                  Choose a bundle and share your links. All deliverables are completed
                  asynchronously — replies within 48 hours.
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">
                      Bundle
                    </label>
                    <select
                      value={selectedOffer}
                      onChange={(e) => setSelectedOffer(e.target.value)}
                      className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-xs font-semibold text-ink focus:border-pinkbg focus:outline-none"
                    >
                      {ENGAGEMENT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">
                      Artist or Brand?
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {['Artist', 'Brand'].map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setIdentityType(option)}
                          className={`rounded-xl border-2 px-3 py-2 text-xs font-semibold transition-colors ${
                            identityType === option
                              ? 'border-ink bg-pinksoft text-ink'
                              : 'border-ink/15 bg-white text-muted hover:border-ink/40'
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">
                      Project Details &amp; Timeline
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share your release/brand links, target launch window, and goals."
                      className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p className="rounded-xl bg-pinksoft px-3 py-2 text-xs font-medium text-ink">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-full border-2 border-ink bg-pinkbg px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-ink disabled:opacity-60"
                  >
                    {submitting ? 'Sending...' : 'Send Inquiry'}
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
