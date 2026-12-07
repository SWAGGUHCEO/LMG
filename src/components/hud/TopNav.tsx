'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, ArrowUpRight } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';

export function TopNav() {
  const pathname = usePathname();
  const { mode, sfxEnabled, toggleSfx, playSound, openInquiryModal } = useSystem();
  const isLive = mode === 'live';

  return (
    <header className="sticky top-0 z-40 border-b border-groove bg-chalk/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Hardware Brand Mark — tiny physical Lemon LED dot on warm light metal */}
        <Link
          href="/"
          onClick={() => playSound('click')}
          className="group inline-flex items-center gap-2.5"
        >
          <span
            className="h-2.5 w-2.5 rounded-full bg-citrus ring-1 ring-ink/15 transition-transform group-hover:scale-110"
            aria-hidden="true"
          />
          <span className="font-sans text-xs font-semibold tracking-[0.18em] text-ink">
            LEMON MUSIC GROUP
          </span>
        </Link>

        {/* Quiet Editorial Navigation */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          <Link
            href="/"
            onClick={() => playSound('click')}
            className={`text-xs font-medium tracking-wide transition-colors ${
              pathname === '/' ? 'text-ink' : 'text-stone hover:text-ink'
            }`}
          >
            Overview
          </Link>
          <Link
            href="/events/berlin-frequency-01"
            onClick={() => playSound('click')}
            className={`text-xs font-medium tracking-wide transition-colors ${
              pathname.startsWith('/events') ? 'text-ink' : 'text-stone hover:text-ink'
            }`}
          >
            Live Drops
          </Link>
          <Link
            href="/dashboard"
            onClick={() => playSound('click')}
            className={`text-xs font-medium tracking-wide transition-colors ${
              pathname.startsWith('/dashboard') ? 'text-ink' : 'text-stone hover:text-ink'
            }`}
          >
            Organizer Hub
          </Link>
        </nav>

        {/* Right Physical Hardware Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={toggleSfx}
            aria-pressed={sfxEnabled}
            title="Toggle subtle synthesizer click feedback"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-wider transition-all ${
              sfxEnabled
                ? 'border-ink bg-ink text-paper'
                : 'border-groove bg-paper text-stone hover:border-ink/40 hover:text-ink'
            }`}
          >
            {sfxEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
            <span>SFX {sfxEnabled ? 'ON' : 'OFF'}</span>
          </motion.button>

          {isLive ? (
            <Link
              href="/dashboard"
              onClick={() => playSound('click')}
              className="inline-flex items-center gap-1 rounded-full bg-cobalt px-4 py-1.5 text-xs font-medium text-paper shadow-cobalt-key transition-transform active:scale-95 hover:brightness-110"
            >
              <span>Host Event</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => openInquiryModal()}
              className="inline-flex items-center gap-1 rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-paper transition-colors hover:bg-signal"
            >
              <span>Work With Us</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </motion.button>
          )}
        </div>
      </div>
    </header>
  );
}
