'use client';

import Link from 'next/link';
import { ArrowUpRight, Globe2, Radio, Layers } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';

export function EcosystemFooter() {
  const { playSound } = useSystem();

  return (
    <footer className="mt-20 border-t border-groove bg-paper">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Global Ventures & Imprints */}
        <div className="mb-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
                CONNECT THE WORLD · GLOBAL ECOSYSTEM
              </p>
              <h2 className="mt-1.5 font-sans text-xl font-semibold text-ink sm:text-2xl">
                Lemon Music Group Ventures &amp; Imprints
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-stone">
              <Globe2 className="h-3.5 w-3.5 text-ink" />
              INTERNATIONAL PARENT BRAND
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {/* Skopepact */}
            <a
              href="https://skopepact.com"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSound('click')}
              className="group flex flex-col justify-between rounded-2xl border border-groove bg-chalk p-5 transition-all hover:border-ink/40 hover:bg-paper hover:shadow-panel"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-signal">
                    AI VENTURE
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-stone transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
                </div>
                <h3 className="mt-3 font-sans text-lg font-semibold text-ink">Skopepact</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone">
                  Interactive AI Proposals engineered for studios, agencies, and high-ticket
                  closers.
                </p>
              </div>
              <p className="mt-4 font-mono text-[11px] text-ink">skopepact.com →</p>
            </a>

            {/* V3ctR */}
            <div className="flex flex-col justify-between rounded-2xl border border-groove bg-chalk p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-cobalt">
                    IMPRINT
                  </span>
                  <Layers className="h-4 w-4 text-stone" />
                </div>
                <h3 className="mt-3 font-sans text-lg font-semibold text-ink">V3ctR</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone">
                  Experimental audio-visual imprint dedicated to forward sound design, spatial
                  curation, and live drops.
                </p>
              </div>
              <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-stone">
                LEMON MUSIC GROUP IMPRINT
              </p>
            </div>

            {/* Uncut Brand Psychology */}
            <a
              href="https://youtube.com/@ugucccio?si=VwLJ8h-khiq6jD3-"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSound('click')}
              className="group flex flex-col justify-between rounded-2xl border border-groove bg-chalk p-5 transition-all hover:border-ink/40 hover:bg-paper hover:shadow-panel"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-stone">
                    YOUTUBE
                  </span>
                  <Radio className="h-4 w-4 text-signal" />
                </div>
                <h3 className="mt-3 font-sans text-lg font-semibold text-ink">
                  Uncut Psychology (@ugucccio)
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone">
                  Unscripted one-take videos on brand psychology, perception, and cultural gravity.
                </p>
              </div>
              <p className="mt-4 font-mono text-[11px] text-ink">youtube.com/@ugucccio →</p>
            </a>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-groove pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-stone">
            &copy; {new Date().getFullYear()} Lemon Music Group. International.
          </p>

          <nav className="flex flex-wrap items-center gap-5 text-xs text-stone">
            <Link href="/terms" className="transition-colors hover:text-ink">
              Terms
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-ink">
              Privacy
            </Link>
            <Link href="/imprint" className="transition-colors hover:text-ink">
              Imprint
            </Link>
            <a
              href="mailto:contact@lemonmusicgroup.com"
              className="font-mono text-ink hover:text-signal transition-colors"
            >
              contact@lemonmusicgroup.com
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
