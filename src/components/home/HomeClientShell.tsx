'use client';

import { AnimatePresence } from 'framer-motion';
import { useSystem } from '@/components/providers/SystemProvider';
import type { EventDrop } from '@/lib/types';
import { ModeCartridgeSwitch } from './ModeCartridgeSwitch';
import { StudioModeView } from './StudioModeView';
import { LiveTicketsModeView } from './LiveTicketsModeView';
import { EcosystemFooter } from './EcosystemFooter';

interface HomeClientShellProps {
  events: EventDrop[];
  isDemo: boolean;
}

export function HomeClientShell({ events, isDemo }: HomeClientShellProps) {
  const { mode } = useSystem();

  return (
    <>
      <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        {/* Prominent 2-Cartridge Hardware Mode Switch */}
        <div className="mb-10 sm:mb-12">
          <ModeCartridgeSwitch />
        </div>

        <AnimatePresence mode="wait">
          {mode === 'studio' ? (
            <StudioModeView key="studio" />
          ) : (
            <LiveTicketsModeView key="live" events={events} isDemo={isDemo} />
          )}
        </AnimatePresence>
      </main>

      <EcosystemFooter />
    </>
  );
}
