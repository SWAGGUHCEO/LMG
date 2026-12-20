'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useSystem } from '@/components/providers/SystemProvider';

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, setMode, openInquiryModal } = useSystem();
  const isStudio = mode === 'studio';

  const handleSwitch = (next: 'studio' | 'live') => {
    setMode(next);
    if (pathname !== '/') {
      router.push('/');
    }
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-20 border-b border-white/25 bg-pinkbg/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Bold Minimal Wordmark */}
        <Link
          href="/"
          className="font-sans text-xs font-bold tracking-[0.16em] text-white sm:text-sm"
        >
          LEMON MUSIC GROUP
        </Link>

        {/* Center: ONE Clean Pill Toggle Switch (STUDIO | TICKETS) */}
        <div
          role="tablist"
          aria-label="Switch between Studio and Tickets"
          className="relative inline-flex items-center rounded-full border-2 border-ink bg-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isStudio}
            onClick={() => handleSwitch('studio')}
            className={`relative z-10 rounded-full px-4 py-1.5 font-sans text-xs font-semibold tracking-wider transition-colors sm:px-5 ${
              isStudio ? 'text-white' : 'text-ink hover:text-pinkbg'
            }`}
          >
            {isStudio && (
              <motion.span
                layoutId="top-pill-active"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-full bg-ink"
              />
            )}
            STUDIO
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={!isStudio}
            onClick={() => handleSwitch('live')}
            className={`relative z-10 rounded-full px-4 py-1.5 font-sans text-xs font-semibold tracking-wider transition-colors sm:px-5 ${
              !isStudio ? 'text-white' : 'text-ink hover:text-pinkbg'
            }`}
          >
            {!isStudio && (
              <motion.span
                layoutId="top-pill-active"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-full bg-ink"
              />
            )}
            TICKETS
          </button>
        </div>

        {/* Right: One Simple Button */}
        {isStudio ? (
          <button
            type="button"
            onClick={() => openInquiryModal()}
            className="rounded-full border-2 border-ink bg-white px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-pinksoft sm:px-5"
          >
            Contact
          </button>
        ) : (
          <Link
            href="/host"
            className={`rounded-full border-2 border-ink px-4 py-2 text-xs font-semibold transition-colors sm:px-5 ${
              pathname === '/host'
                ? 'bg-ink text-white hover:bg-white hover:text-ink'
                : 'bg-white text-ink hover:bg-pinksoft'
            }`}
          >
            Host Event
          </Link>
        )}
      </div>
    </header>
  );
}
