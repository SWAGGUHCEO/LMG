'use client';

import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { STUDIO_OFFERS, STUDIO_PROOFS, STUDIO_SERVICES } from '@/lib/studio-content';
import { useSystem } from '@/components/providers/SystemProvider';

export function StudioModeView() {
  const { openInquiryModal } = useSystem();

  return (
    <motion.div
      key="studio-view"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] as const }}
      className="space-y-16 sm:space-y-24"
    >
      {/* 1. Hero Section */}
      <section className="max-w-4xl pt-6 sm:pt-12">
        <h1 className="font-sans text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-[64px]">
          Creative Direction. Executive Production. Brand Psychology.
        </h1>

        <p className="mt-6 max-w-2xl text-lg font-medium leading-relaxed text-white/95 sm:text-xl">
          We build distinct brands, sound, and cultural presence.
        </p>

        <div className="mt-9 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => openInquiryModal()}
            className="inline-flex items-center gap-2.5 rounded-full border-2 border-ink bg-white px-7 py-3.5 text-sm font-semibold text-ink shadow-editorial transition-transform active:translate-y-0.5 hover:bg-pinksoft"
          >
            <span>Start a Project</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <a
            href="#studio-offers"
            className="inline-flex items-center gap-2 rounded-full border-2 border-white/80 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-ink"
          >
            <span>View Engagements</span>
          </a>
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
      <section aria-label="Selected Proof and Teardowns" className="space-y-6">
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
                      targetScale: 'Signal & Perception Audit (€2,500 fixed)',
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

      {/* 4. High-Ticket Offer Anchors */}
      <section id="studio-offers" aria-label="Studio Engagements" className="space-y-6">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white/90">
            Direct Engagements
          </p>
          <h2 className="mt-2 font-sans text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Two ways to work with Lemon Music Group.
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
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
