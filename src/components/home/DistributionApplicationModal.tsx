'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, CheckCircle2, ArrowRight, Disc3, Link2 } from 'lucide-react';
import type { DistributionDealType } from '@/lib/types';
import { useSystem } from '@/components/providers/SystemProvider';

const DEAL_TYPES: DistributionDealType[] = [
  'Distribution Deal (Royalty Split)',
  'Distribution + Creative Direction',
  'Paid Brand / Creative Direction',
];

const ALLOWED_TRACK_HOSTS = [
  'untitled.stream',
  'soundcloud.com',
  'on.soundcloud.com',
  'dropbox.com',
  'drive.google.com',
];

function isAllowedTrackLink(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_TRACK_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`)
    );
  } catch {
    return false;
  }
}

export function DistributionApplicationModal() {
  const { distributionModalOpen, closeDistributionModal, openInquiryModal } = useSystem();

  const [artistName, setArtistName] = useState('');
  const [email, setEmail] = useState('');
  const [trackUrl, setTrackUrl] = useState('');
  const [profileUrl, setProfileUrl] = useState('');
  const [dealType, setDealType] = useState<DistributionDealType>(
    'Distribution Deal (Royalty Split)'
  );
  const [pitch, setPitch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setSubmitted(false);
    setError(null);
    closeDistributionModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isAllowedTrackLink(trackUrl)) {
      setError(
        'Enter a valid private listening link from Untitled.stream, SoundCloud, Dropbox, or Google Drive (no audio file uploads).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/distribution/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          artistName: artistName.trim(),
          email: email.trim(),
          trackUrl: trackUrl.trim(),
          profileUrl: profileUrl.trim(),
          dealType,
          pitch: pitch.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to submit application.');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {distributionModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/60 p-4 backdrop-blur-sm"
          onClick={handleClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Apply for Distribution and Label Deal"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="lmg-card relative my-8 w-full max-w-lg p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={handleClose}
              className="absolute right-5 top-5 rounded-full p-1.5 text-muted transition-colors hover:bg-pinksoft hover:text-ink"
              aria-label="Close distribution application modal"
            >
              <X className="h-4 w-4" />
            </button>

            {submitted ? (
              <div className="space-y-4 py-6 text-center">
                <CheckCircle2 className="mx-auto h-11 w-11 text-pinkbg" />
                <p className="font-mono text-xs font-bold uppercase tracking-widest text-pinkbg">
                  A&amp;R Submission Logged
                </p>
                <h3 className="font-sans text-2xl font-bold text-ink">
                  Track Received for Review
                </h3>
                <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted">
                  Your private link for <strong>{artistName}</strong> is queued for A&amp;R
                  listening. We respond within 5 days to projects that fit our roster.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="rounded-full border-2 border-ink bg-pinkbg px-7 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ink"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-pinksoft px-3 py-1 font-mono text-[11px] font-bold uppercase text-ink">
                  <Disc3 className="h-3.5 w-3.5 text-pinkbg" />
                  Selective Roster · A&amp;R
                </div>
                <h2 className="mt-3 font-sans text-2xl font-bold tracking-tight text-ink">
                  Apply for Distribution &amp; Label Deal
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Submit a private unreleased listening link (Untitled.stream, private SoundCloud,
                  Dropbox, or Google Drive). Raw audio file uploads are not accepted.
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink">
                        Artist / Project Name
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        value={artistName}
                        onChange={(e) => setArtistName(e.target.value)}
                        placeholder="Artist or act name"
                        className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink">
                        Contact Email
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="artist@domain.com"
                        className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <Link2 className="h-3.5 w-3.5 text-pinkbg" />
                      Private Unreleased Track Link
                    </label>
                    <input
                      type="url"
                      required
                      value={trackUrl}
                      onChange={(e) => setTrackUrl(e.target.value)}
                      placeholder="https://untitled.stream/... or private SoundCloud / Dropbox / Drive"
                      className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">
                      Spotify / Apple Music / Instagram Link
                    </label>
                    <input
                      type="url"
                      required
                      value={profileUrl}
                      onChange={(e) => setProfileUrl(e.target.value)}
                      placeholder="https://open.spotify.com/artist/... or https://instagram.com/..."
                      className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">
                      What are you looking for?
                    </label>
                    <select
                      value={dealType}
                      onChange={(e) => setDealType(e.target.value as DistributionDealType)}
                      aria-label="What are you looking for?"
                      className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm font-medium text-ink focus:border-pinkbg focus:outline-none"
                    >
                      {DEAL_TYPES.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-semibold text-ink">
                        Short Pitch / Release Goal
                      </label>
                      <span className="font-mono text-[10px] font-semibold text-muted">
                        {pitch.length} / 280
                      </span>
                    </div>
                    <textarea
                      required
                      rows={3}
                      maxLength={280}
                      value={pitch}
                      onChange={(e) => setPitch(e.target.value)}
                      placeholder="Release timeline, vision, and why this record stands out (max 280 chars)."
                      className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p className="rounded-xl bg-pinksoft px-3.5 py-2.5 text-xs font-semibold text-ink">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-ink bg-ink px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-pinkbg disabled:opacity-60"
                  >
                    <span>{submitting ? 'Submitting Track...' : 'Submit for A&R Review'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <p className="pt-1 text-center text-[11px] leading-relaxed text-muted">
                    Selective A&amp;R review. We respond within 5 days to projects that fit our
                    roster. Need immediate creative direction or branding?{' '}
                    <button
                      type="button"
                      onClick={() => openInquiryModal()}
                      className="font-semibold text-ink underline hover:text-pinkbg"
                    >
                      Book the Studio directly
                    </button>
                    .
                  </p>
                </form>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
