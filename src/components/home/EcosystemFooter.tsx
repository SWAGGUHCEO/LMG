'use client';

import Link from 'next/link';
import { ArrowUpRight, Globe2, Radio, Layers } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';

export function EcosystemFooter() {
  const { playSound } = useSystem();

  return (
    <footer className="mt-24 border-t border-hairline bg-matte/90">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Global Ecosystem / Ventures Showcase */}
        <div className="mb-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-lemon">
                CONNECT THE WORLD // GLOBAL ECOSYSTEM
              </p>
              <h2 className="mt-1.5 font-sans text-xl font-semibold text-white sm:text-2xl">
                Lemon Music Group Ventures &amp; Imprints
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-silver">
              <Globe2 className="h-3.5 w-3.5 text-lemon" />
              INTERNATIONAL PARENT BRAND
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {/* Venture 1: Skopepact */}
            <a
              href="https://skopepact.com"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSound('click')}
              className="hardware-panel hardware-panel-hover group flex flex-col justify-between rounded-xl p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded border border-hairline bg-matte px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-lemon">
                    VENTURE // AI SOFTWARE
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-silver transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-lemon" />
                </div>
                <h3 className="mt-4 font-sans text-lg font-semibold text-white">Skopepact</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-silver">
                  Interactive AI Proposals engineered for agencies, studios, and high-ticket
                  closers. Turn static PDFs into living deal rooms.
                </p>
              </div>
              <p className="mt-4 font-mono text-[11px] text-zinc-500 group-hover:text-white">
                skopepact.com →
              </p>
            </a>

            {/* Venture 2: V3ctR Imprint */}
            <div className="hardware-panel flex flex-col justify-between rounded-xl p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded border border-hairline bg-matte px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-cyan">
                    IMPRINT // SONIC &amp; CULTURE
                  </span>
                  <Layers className="h-4 w-4 text-silver" />
                </div>
                <h3 className="mt-4 font-sans text-lg font-semibold text-white">V3ctR</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-silver">
                  Lemon Music Group&rsquo;s experimental audio-visual imprint dedicated to forward
                  electronic sound design, spatial curation, and physical drops.
                </p>
              </div>
              <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                LEMON MUSIC GROUP IMPRINT
              </p>
            </div>

            {/* Venture 3: Uncut Psychology Channel */}
            <a
              href="https://youtube.com/@ugucccio?si=VwLJ8h-khiq6jD3-"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSound('click')}
              className="hardware-panel hardware-panel-hover group flex flex-col justify-between rounded-xl p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded border border-hairline bg-matte px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-white">
                    BROADCAST // YOUTUBE
                  </span>
                  <Radio className="h-4 w-4 text-lemon" />
                </div>
                <h3 className="mt-4 font-sans text-lg font-semibold text-white">
                  Uncut Psychology (@ugucccio)
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-silver">
                  Unscripted one-take dissections on brand psychology, cultural status, and why
                  certain names command instant gravity.
                </p>
              </div>
              <p className="mt-4 font-mono text-[11px] text-zinc-500 group-hover:text-lemon">
                youtube.com/@ugucccio →
              </p>
            </a>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-hairline pt-6 sm:flex-row sm:items-center">
          <p className="font-mono text-xs text-silver">
            &copy; {new Date().getFullYear()} Lemon Music Group. Connect the World.
          </p>

          <nav className="flex flex-wrap items-center gap-5 font-mono text-xs text-silver">
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy
            </Link>
            <Link href="/imprint" className="hover:text-white transition-colors">
              Imprint
            </Link>
            <a
              href="mailto:contact@lemonmusicgroup.com"
              className="text-zinc-400 hover:text-lemon transition-colors"
            >
              contact@lemonmusicgroup.com
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
