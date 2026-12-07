'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';

const STUDIO_CARDS = [
  {
    num: '01',
    title: 'Creative Direction',
    description:
      'Visual identity, art direction, and cohesive brand worlds designed to stand apart.',
  },
  {
    num: '02',
    title: 'Executive Production',
    description:
      'Audio direction, music curation, and hands-on project leadership from concept to release.',
  },
  {
    num: '03',
    title: 'Brand Psychology',
    description:
      'Sharp audience positioning and clear messaging built to turn attention into demand.',
  },
];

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
      {/* Hero Section */}
      <section className="max-w-4xl pt-6 sm:pt-12">
        <h1 className="font-sans text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-[64px]">
          Creative Direction. Executive Production. Brand Psychology.
        </h1>

        <p className="mt-6 max-w-2xl text-lg font-medium leading-relaxed text-white/95 sm:text-xl">
          We build distinct brands, sound, and cultural presence.
        </p>

        <div className="mt-9">
          <button
            type="button"
            onClick={() => openInquiryModal()}
            className="inline-flex items-center gap-2.5 rounded-full border-2 border-ink bg-white px-7 py-3.5 text-sm font-semibold text-ink shadow-editorial transition-transform active:translate-y-0.5 hover:bg-pinksoft"
          >
            <span>Start a Project</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Main Grid Section: 3 Clean White Cards */}
      <section aria-label="Studio Services">
        <div className="grid gap-6 md:grid-cols-3">
          {STUDIO_CARDS.map((card) => (
            <button
              key={card.num}
              type="button"
              onClick={() =>
                openInquiryModal({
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
    </motion.div>
  );
}
