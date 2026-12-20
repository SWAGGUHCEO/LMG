'use client';

import { Suspense } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSystem } from '@/components/providers/SystemProvider';
import type { EventDrop } from '@/lib/types';
import { StudioModeView } from './StudioModeView';
import { LiveTicketsModeView } from './LiveTicketsModeView';
import { EcosystemFooter } from './EcosystemFooter';

interface HomeClientShellProps {
  events: EventDrop[];
  isDemo?: boolean;
}

export function HomeClientShell({ events, isDemo = false }: HomeClientShellProps) {
  const { mode } = useSystem();

  return (
    <div className="flex min-h-[calc(100vh-5rem)] flex-col justify-between">
      <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          {mode === 'studio' ? (
            <StudioModeView key="studio" />
          ) : (
            <Suspense key="tickets" fallback={null}>
              <LiveTicketsModeView events={events} isDemo={isDemo} />
            </Suspense>
          )}
        </AnimatePresence>
      </main>

      <EcosystemFooter />
    </div>
  );
}
