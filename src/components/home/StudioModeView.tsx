'use client';

import { motion } from 'framer-motion';
import { ArrowRight, Check, Disc3, Sparkles } from 'lucide-react';
import { STUDIO_OFFERS, STUDIO_PROOFS, STUDIO_SERVICES } from '@/lib/studio-content';
import { useSystem } from '@/components/providers/SystemProvider';

export function StudioModeView() {
  const { openInquiryModal, openDistributionModal } = useSystem();

  const scrollToStudioOffers = () => {
    const target = document.getElementById('studio-offers');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      openInquiryModal();
    }
  };

  return (
    <motion.div
      key="studio-view"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] as const }}
      className="space-y-16 sm:space-y-24"
    >
      {/* 1. Dual-Pathway Top Hero — Selective Distribution Deals + High-Ticket Studio */}
      <section aria-label="Lemon Music Group Studio and Roster" className="space-y-8 pt-4 sm:pt-10">
        <div className="max-w-4xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white/90">
            Lemon Music Group · Roster &amp; Creative Studio
          </p>
          <h1 className="mt-2 font-sans text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-[62px]">
            Selective Distribution. High-Contrast Brand Architecture.
          </h1>
          <p className="mt-4 max-w-2xl text-base font-medium leading-relaxed text-white/95 sm:text-lg">
            Two distinct ways to build with Lemon Music Group — selective roster deals for standout
            records, or direct creative direction and brand psychology engagements.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Pathway 01 — Distribution & Label Deals */}
          <article className="lmg-card flex flex-col justify-between p-7 sm:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 font-mono text-[11px] font-bold uppercase text-white">
                  <Disc3 className="h-3.5 w-3.5 text-pinksoft" />
                  Pathway 01 · Selective Roster
                </span>
                <span className="font-mono text-[11px] font-semibold text-muted">
                  A&amp;R Review · 5 Days
                </span>
              </div>

              <h2 className="mt-5 font-sans text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Distribution &amp; Label Deals
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-muted">
                Global distribution, rollout strategy, and transparent royalty splits for standout
                artists and unreleased tracks. No pay-to-play submissions — private listening links
                only.
              </p>

              <ul className="mt-5 space-y-2 border-t border-ink/10 pt-4 text-xs font-medium text-ink">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pinkbg" />
                  <span>Global DSP distribution &amp; release campaign architecture</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pinkbg" />
                  <span>Transparent royalty splits tailored per release</span>
                </li>
              </ul>
            </div>

            <div className="mt-7 pt-2">
              <button
                type="button"
                onClick={openDistributionModal}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-ink bg-ink px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-pinkbg"
              >
                <span>Apply with Track</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </article>

          {/* Pathway 02 — Creative Direction, Executive Production & Brand Psychology */}
          <article className="lmg-card flex flex-col justify-between p-7 sm:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-pinksoft px-3 py-1 font-mono text-[11px] font-bold uppercase text-ink">
                  <Sparkles className="h-3.5 w-3.5 text-pinkbg" />
                  Pathway 02 · Direct Studio
                </span>
                <span className="font-mono text-[11px] font-semibold text-muted">
                  From $99 · Async
                </span>
              </div>

              <h2 className="mt-5 font-sans text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Creative Direction, Executive Production &amp; Brand Psychology
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-muted">
                Productized brand building for artists and companies ready to command attention —
                three transparent async bundles ($99, $249, and $289) delivered straight to your
                inbox with zero calls required.
              </p>

              <ul className="mt-5 space-y-2 border-t border-ink/10 pt-4 text-xs font-medium text-ink">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pinkbg" />
                  <span>Brand &amp; Release Audit — $99 · Direction &amp; Rollout Kit — $249</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pinkbg" />
                  <span>Full Brand, Rollout &amp; Conversion Kit — $289 (Complete Bundle)</span>
                </li>
              </ul>
            </div>

            <div className="mt-7 flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={scrollToStudioOffers}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-ink"
              >
                <span>Hire Studio</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openInquiryModal()}
                className="inline-flex items-center justify-center rounded-full border-2 border-ink bg-white px-5 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-pinksoft"
              >
                Inquire
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* 2. Core Disciplines Grid */}
      <section aria-label="Studio Services">
        <div className="grid gap-6 md:grid-cols-3">
          {STUDIO_SERVICES.map((card) => (
            <button
              key={card.num}
              type="button"
              onClick={() =>
                openInquiryModal({
                  bottleneck: card.title,
                  message: `Project inquiry — ${card.title}`,
                })
              }
              className="lmg-card lmg-card-interactive flex flex-col justify-between p-7 text-left hover:bg-pinksoft/35"
            >
              <div>
                <span className="inline-block rounded-full bg-pinksoft px-3 py-1 font-mono text-xs font-semibold text-ink">
                  {`${card.num} / ${card.title}`}
                </span>
                <p className="mt-5 text-base leading-relaxed text-ink">{card.description}</p>
              </div>

              <span className="mt-8 inline-flex items-center gap-1.5 text-xs font-semibold text-pinkbg">
                <span>Inquire</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Selected Proof & Brand Psychology Teardowns */}
      <section id="studio-proof" aria-label="Selected Proof and Teardowns" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white/90">
              Selected Proof &amp; Teardowns
            </p>
            <h2 className="mt-2 font-sans text-3xl font-bold tracking-tight text-white sm:text-4xl">
              How perception shifts into demand.
            </h2>
          </div>
          <p className="max-w-md text-sm font-medium text-white/90">
            Three structured teardowns showing the psychological friction, strategic intervention,
            and measurable outcome.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {STUDIO_PROOFS.map((proof) => (
            <article
              key={proof.id}
              className="lmg-card flex flex-col justify-between overflow-hidden p-6"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-pinksoft px-3 py-1 font-mono text-[11px] font-bold text-ink">
                    {proof.code}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-muted">
                    {proof.category}
                  </span>
                </div>

                <div>
                  <h3 className="font-sans text-lg font-bold tracking-tight text-ink">
                    {proof.clientLabel}
                  </h3>
                </div>

                {/* Before / After Visual Comparison Slot */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="overflow-hidden rounded-xl border border-ink/20 bg-zinc-50 p-3">
                    {proof.before.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={proof.before.imageUrl}
                        alt={`${proof.clientLabel} before`}
                        className="mb-2 h-24 w-full rounded-lg object-cover"
                      />
                    ) : (
                      <div className="mb-2 flex h-20 flex-col justify-between rounded-lg border border-dashed border-ink/25 bg-white p-2">
                        <div className="h-2 w-12 rounded bg-zinc-200" />
                        <div className="space-y-1">
                          <div className="h-1.5 w-full rounded bg-zinc-200" />
                          <div className="h-1.5 w-3/4 rounded bg-zinc-200" />
                        </div>
                      </div>
                    )}
                    <span className="block font-mono text-[10px] font-bold uppercase text-muted">
                      {proof.before.label}
                    </span>
                    <p className="mt-1 text-[11px] leading-snug text-muted">
                      {proof.before.caption}
                    </p>
                  </div>

                  <div className="overflow-hidden rounded-xl border-2 border-ink bg-pinksoft/60 p-3">
                    {proof.after.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={proof.after.imageUrl}
                        alt={`${proof.clientLabel} after`}
                        className="mb-2 h-24 w-full rounded-lg object-cover"
                      />
                    ) : (
                      <div className="mb-2 flex h-20 flex-col justify-between rounded-lg border border-ink bg-pinkbg p-2">
                        <div className="h-2 w-14 rounded bg-white" />
                        <div className="flex items-center justify-between">
                          <div className="h-3 w-12 rounded-full bg-white" />
                          <div className="h-3 w-3 rounded-full bg-ink" />
                        </div>
                      </div>
                    )}
                    <span className="block font-mono text-[10px] font-bold uppercase text-pinkbg">
                      {proof.after.label}
                    </span>
                    <p className="mt-1 text-[11px] leading-snug text-ink">{proof.after.caption}</p>
                  </div>
                </div>

                <div className="space-y-3 border-t border-ink/10 pt-4 text-xs leading-relaxed">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                      Psychological Problem
                    </span>
                    <p className="mt-1 text-ink">{proof.problem}</p>
                  </div>

                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-pinkbg">
                      Strategic Fix
                    </span>
                    <p className="mt-1 text-ink">{proof.fix}</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-3 border-t border-ink/10 pt-4">
                <div className="rounded-xl bg-pinksoft px-3.5 py-2.5">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                    Outcome
                  </span>
                  <p className="mt-0.5 text-xs font-semibold text-ink">{proof.outcome}</p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openInquiryModal({
                      targetScale: 'Brand & Release Audit ($99)',
                      bottleneck: proof.category,
                      message: `Interested in a teardown similar to ${proof.code} (${proof.clientLabel}).`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-pinkbg hover:text-ink"
                >
                  <span>Request Similar Audit</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4. Studio Bundles ($99 / $249 / $289 — Async Delivery) */}
      <section id="studio-offers" aria-label="Studio Bundles" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white/90">
              Studio Bundles
            </p>
            <h2 className="mt-2 font-sans text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Three fixed bundles. Delivered asynchronously.
            </h2>
          </div>
          <p className="font-mono text-xs font-medium text-white/90">
            No calls · Clear deliverables · Fast turnaround
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {STUDIO_OFFERS.map((offer) => (
            <div
              key={offer.id}
              className="lmg-card flex flex-col justify-between p-7 sm:p-8"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 font-mono text-[11px] font-bold ${
                      offer.featured ? 'bg-ink text-white' : 'bg-pinksoft text-ink'
                    }`}
                  >
                    {offer.badge}
                  </span>
                  <span className="font-mono text-xs font-semibold text-muted">
                    {offer.cadence}
                  </span>
                </div>

                <h3 className="mt-5 font-sans text-2xl font-bold tracking-tight text-ink">
                  {offer.title}
                </h3>

                <p className="mt-3 font-sans text-4xl font-bold tracking-tight text-pinkbg">
                  {offer.price}
                </p>

                <p className="mt-4 text-sm leading-relaxed text-muted">{offer.summary}</p>

                <ul className="mt-6 space-y-2.5 border-t border-ink/10 pt-5 text-sm text-ink">
                  {offer.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-pinkbg" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    openInquiryModal({
                      targetScale: offer.inquiryValue,
                      bottleneck: offer.title,
                      message: `Inquiry for ${offer.inquiryValue}.`,
                    })
                  }
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-ink px-6 py-3.5 text-sm font-semibold transition-colors ${
                    offer.featured
                      ? 'bg-ink text-white hover:bg-pinkbg'
                      : 'bg-pinkbg text-white hover:bg-ink'
                  }`}
                >
                  <span>{offer.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
