import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { SystemProvider } from '@/components/providers/SystemProvider';
import { TopNav } from '@/components/hud/TopNav';
import { ExplorationHud } from '@/components/hud/ExplorationHud';
import { RewardModal } from '@/components/hud/RewardModal';
import { StudioInquiryModal } from '@/components/home/StudioInquiryModal';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lemonmusicgroup.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Lemon Music Group — Creative Direction, Brand Psychology & Event Drops',
    template: '%s | Lemon Music Group',
  },
  description:
    'We build cultural gravity. Global creative ecosystem combining Creative Direction, Executive Production, Brand Psychology, and next-gen Event Ticketing ("Connect the World").',
  keywords: [
    'Lemon Music Group',
    'Creative Direction',
    'Executive Production',
    'Brand Psychology',
    'Event Ticketing Platform',
    'Connect the World',
    'Stripe Connect Ticketing',
    'V3ctR',
    'Skopepact',
  ],
  authors: [{ name: 'Kingsley Poku — Lemon Music Group' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: 'Lemon Music Group',
    title: 'Lemon Music Group — We Build Cultural Gravity',
    description:
      'Dual-mode global ecosystem: High-Ticket Creative Direction & Brand Psychology Studio + Next-Gen Event Ticketing ($1/ticket, organizers keep up to 98%).',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lemon Music Group — Studio & Live Tickets',
    description:
      'Creative Direction, Executive Production, Brand Psychology & Connect the World Event Drops.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#0A0A0A',
  colorScheme: 'dark',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-mode="studio"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-body bg-matte text-white antialiased selection:bg-lemon selection:text-matte">
        <SystemProvider>
          <div className="relative min-h-screen flex flex-col neo-grid-bg">
            <TopNav />
            <div className="flex-1 pb-24">{children}</div>
            <ExplorationHud />
            <RewardModal />
            <StudioInquiryModal />
          </div>
        </SystemProvider>
      </body>
    </html>
  );
}
