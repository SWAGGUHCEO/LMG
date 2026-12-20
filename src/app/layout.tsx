import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { SystemProvider } from '@/components/providers/SystemProvider';
import { TopNav } from '@/components/hud/TopNav';
import { StudioInquiryModal } from '@/components/home/StudioInquiryModal';
import { DistributionApplicationModal } from '@/components/home/DistributionApplicationModal';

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
  alternates: {
    canonical: '/',
  },
  title: {
    default: 'Lemon Music Group — Creative Direction, Production & Event Tickets',
    template: '%s | Lemon Music Group',
  },
  description:
    'We build distinct brands, sound, and cultural presence. Creative Direction, Executive Production, Brand Psychology, and Event Ticketing.',
  authors: [{ name: 'Kingsley Poku — Lemon Music Group' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: 'Lemon Music Group',
    title: 'Lemon Music Group',
    description: 'We build distinct brands, sound, and cultural presence.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#FF3B9A',
  colorScheme: 'light',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-body bg-pinkbg text-ink antialiased">
        <SystemProvider>
          <div className="flex min-h-screen flex-col">
            <TopNav />
            <div className="flex-1 pt-20">{children}</div>
            <StudioInquiryModal />
            <DistributionApplicationModal />
          </div>
        </SystemProvider>
      </body>
    </html>
  );
}
