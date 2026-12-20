import type { Metadata } from 'next';
import { HostLaunchpadClient } from '@/components/host/HostLaunchpadClient';
import { EcosystemFooter } from '@/components/home/EcosystemFooter';

export const metadata: Metadata = {
  title: 'Host Event — Organizer Launchpad',
  description:
    'Launch your event drop on Lemon Music Group. Simple capacity-based fees (1–99 tickets: €1/$1 flat, 100+ tickets: 2% from ticket #1), 2–7 day Stripe Connect payouts, Door QR Scanner, and Global Digital Guardian Pass / Muttizettel.',
};

export default function HostPage() {
  return (
    <div className="flex min-h-[calc(100vh-5rem)] flex-col justify-between">
      <HostLaunchpadClient />
      <EcosystemFooter />
    </div>
  );
}
