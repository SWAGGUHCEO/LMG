'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, ArrowUpRight, LayoutDashboard } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';

export function TopNav() {
  const pathname = usePathname();
  const { mode, sfxEnabled, toggleSfx, playSound, openInquiryModal } = useSystem();
  const isLive = mode === 'live';

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-matte/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Hardware Brand Mark */}
        <Link
          href="/"
          onClick={() => playSound('click')}
          className="group inline-flex items-center gap-3"
        >
          <span
            className={`h-2.5 w-2.5 rounded-[2px] transition-colors duration-300 ${
              isLive ? 'bg-cyan shadow-cyan-glow' : 'bg-lemon shadow-lemon-glow'
            }`}
          />
          <span className="font-mono text-xs font-medium tracking-[0.22em] text-white">
            LEMON MUSIC GROUP
          </span>
          <span className="hidden rounded border border-hairline bg-carbon px-1.5 py-0.5 font-mono text-[10px] tracking-widest text-silver sm:inline-block">
            {isLive ? '02 // LIVE' : '01 // STUDIO'}
          </span>
        </Link>

        {/* Center Navigation */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
          <Link
            href="/"
            onClick={() => playSound('click')}
            className={`font-mono text-xs uppercase tracking-wider transition-colors ${
              pathname === '/' ? 'text-white' : 'text-silver hover:text-white'
            }`}
          >
            Ecosystem
          </Link>
          <Link
            href="/events/berlin-frequency-01"
            onClick={() => playSound('click')}
            className={`font-mono text-xs uppercase tracking-wider transition-colors ${
              pathname.startsWith('/events') ? 'text-white' : 'text-silver hover:text-white'
            }`}
          >
            Live Drops
          </Link>
          <Link
            href="/dashboard"
            onClick={() => playSound('click')}
            className={`inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider transition-colors ${
              pathname.startsWith('/dashboard') ? 'text-white' : 'text-silver hover:text-white'
            }`}
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            Organizer Hub
          </Link>
        </nav>

        {/* Right Hardware Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Web Audio SFX Hardware Toggle (Muted by Default) */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={toggleSfx}
            aria-pressed={sfxEnabled}
            title="Toggle minimalist synthesizer click audio"
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
              sfxEnabled
                ? isLive
                  ? 'border-cyan/60 bg-cyan/10 text-cyan'
                  : 'border-lemon/60 bg-lemon/10 text-lemon'
                : 'border-hairline bg-carbon text-silver hover:border-zinc-600 hover:text-white'
            }`}
          >
            {sfxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>SFX: {sfxEnabled ? 'ON' : 'OFF'}</span>
          </motion.button>

          {isLive ? (
            <Link
              href="/dashboard"
              onClick={() => playSound('click')}
              className="inline-flex items-center gap-1.5 rounded bg-cyan px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-matte transition-transform active:scale-95 hover:brightness-110"
            >
              <span>Host Event</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => openInquiryModal()}
              className="inline-flex items-center gap-1.5 rounded bg-lemon px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-matte transition-all hover:shadow-lemon-glow"
            >
              <span>Inquire</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </motion.button>
          )}
        </div>
      </div>
    </header>
  );
}
