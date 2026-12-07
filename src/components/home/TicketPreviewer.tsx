'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { motion } from 'framer-motion';
import { ArrowUpRight, Sparkles, MapPin, Calendar } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';

export function TicketPreviewer() {
  const [title, setTitle] = useState('MIDNIGHT SIGNAL // BERLIN');
  const [date, setDate] = useState('2027-01-24');
  const [venue, setVenue] = useState('Sector 04 Warehouse');
  const [price, setPrice] = useState('45');
  const [qrUrl, setQrUrl] = useState<string>('');
  const [hasInteracted, setHasInteracted] = useState(false);

  const { playSound, unlockMilestone } = useSystem();

  const numericPrice = Math.max(0, Number.parseFloat(price) || 0);
  const platformFee = numericPrice > 0 ? Math.min(1, Number((numericPrice * 0.2).toFixed(2))) : 0;
  const organizerKeeps = Math.max(0, numericPrice - platformFee);
  const keepPercent =
    numericPrice > 0 ? Math.min(99.9, (organizerKeeps / numericPrice) * 100).toFixed(1) : '100';

  useEffect(() => {
    let active = true;
    const payload = `LEMON-PREVIEW|${title || 'EVENT'}|${date}|$${numericPrice.toFixed(2)}`;
    QRCode.toDataURL(payload, {
      margin: 1,
      width: 140,
      color: { dark: '#0A0A0A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [title, date, numericPrice]);

  const markInteracted = () => {
    if (!hasInteracted) {
      setHasInteracted(true);
      unlockMilestone('ticket_preview');
    }
  };

  const launchHref = `/dashboard?create=1&title=${encodeURIComponent(
    title
  )}&date=${encodeURIComponent(date)}&venue=${encodeURIComponent(
    venue
  )}&price=${encodeURIComponent(String(numericPrice))}`;

  return (
    <section className="space-y-6" aria-labelledby="previewer-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-cyan">
            02 // INSTANT TICKET PREVIEWER
          </p>
          <h2
            id="previewer-heading"
            className="mt-2 font-sans text-2xl font-semibold tracking-tight text-white sm:text-3xl"
          >
            Preview Your Neo-Arcade Drop Before You Launch.
          </h2>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-silver">
          LIVE HARDWARE RENDER · 0€ UPFRONT
        </span>
      </div>

      <div className="hardware-panel grid items-center gap-8 rounded-xl p-5 sm:p-7 lg:grid-cols-12">
        {/* Left: Organizer Inputs */}
        <div className="space-y-4 lg:col-span-5">
          <div>
            <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-silver">
              Event Name
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                markInteracted();
              }}
              placeholder="e.g. WAREHOUSE 09 // LONDON"
              className="w-full rounded border border-hairline bg-matte px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-cyan focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-silver">
                Event Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  markInteracted();
                }}
                className="w-full rounded border border-hairline bg-matte px-3.5 py-2.5 font-mono text-xs text-white focus:border-cyan focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-silver">
                Ticket Price (USD)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  markInteracted();
                }}
                className="w-full rounded border border-hairline bg-matte px-3.5 py-2.5 font-mono text-xs text-white focus:border-cyan focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-silver">
              Venue / City
            </label>
            <input
              type="text"
              value={venue}
              onChange={(e) => {
                setVenue(e.target.value);
                markInteracted();
              }}
              placeholder="Secret Loft, Berlin"
              className="w-full rounded border border-hairline bg-matte px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-cyan focus:outline-none"
            />
          </div>

          {/* Real-time Payout Readout */}
          <div className="rounded border border-hairline bg-matte p-3.5 font-mono text-xs">
            <div className="flex items-center justify-between text-silver">
              <span>Lemon Platform Fee</span>
              <span>${platformFee.toFixed(2)} / ticket</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between border-t border-hairline pt-2 font-semibold text-white">
              <span>Direct to Your Stripe</span>
              <span className="text-cyan">
                ${organizerKeeps.toFixed(2)} ({keepPercent}%)
              </span>
            </div>
          </div>

          <Link
            href={launchHref}
            onClick={() => {
              playSound('switch_live');
              markInteracted();
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-matte shadow-cyan-glow transition-transform active:scale-95 hover:brightness-110"
          >
            <Sparkles className="h-4 w-4" />
            <span>Launch Event Free</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Right: Photorealistic Live Neo-Arcade Ticket Pass */}
        <div className="lg:col-span-7">
          <motion.div
            layout
            className="relative overflow-hidden rounded-2xl border border-cyan/40 bg-gradient-to-br from-[#161616] via-[#0E0E0E] to-[#0A0A0A] p-6 shadow-hardware"
          >
            {/* Subtle Cyan + Lemon Top Hardware Bar */}
            <div className="mb-5 flex items-center justify-between border-b border-hairline pb-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-lemon" />
                <span className="font-mono text-[11px] font-semibold tracking-[0.2em] text-white">
                  LEMON LIVE // DROP PASS
                </span>
              </div>
              <span className="rounded border border-cyan/40 bg-cyan/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-cyan">
                VERIFIED QR
              </span>
            </div>

            <div className="grid items-center gap-6 sm:grid-cols-12">
              <div className="space-y-4 sm:col-span-8">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-silver">
                    CONNECT THE WORLD · EDITION 01
                  </p>
                  <h3 className="mt-1.5 break-words font-sans text-2xl font-bold uppercase tracking-tight text-white sm:text-3xl">
                    {title || 'UNTITLED EVENT DROP'}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                  <div className="rounded border border-hairline bg-matte/80 p-2.5">
                    <span className="flex items-center gap-1 text-[10px] uppercase text-zinc-500">
                      <Calendar className="h-3 w-3 text-cyan" />
                      Date
                    </span>
                    <span className="mt-1 block text-white">{date || 'TBA'}</span>
                  </div>
                  <div className="rounded border border-hairline bg-matte/80 p-2.5">
                    <span className="flex items-center gap-1 text-[10px] uppercase text-zinc-500">
                      <MapPin className="h-3 w-3 text-lemon" />
                      Venue
                    </span>
                    <span className="mt-1 block truncate text-white">{venue || 'Secret Location'}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-dashed border-hairline pt-3 font-mono">
                  <div>
                    <span className="block text-[10px] uppercase text-zinc-500">TICKET ID</span>
                    <span className="text-xs text-silver">LMG-PRVW-0001</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] uppercase text-zinc-500">ADMISSION</span>
                    <span className="text-xl font-bold text-lemon">
                      {numericPrice === 0 ? 'FREE' : `$${numericPrice.toFixed(0)}`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Scannable Live QR Panel */}
              <div className="flex flex-col items-center justify-center rounded-xl border border-hairline bg-matte p-4 sm:col-span-4">
                {qrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrUrl}
                    alt="Live preview event QR code"
                    className="h-28 w-28 rounded bg-white p-1.5"
                  />
                ) : (
                  <div className="h-28 w-28 animate-pulse rounded bg-carbon" />
                )}
                <span className="mt-2.5 font-mono text-[10px] uppercase tracking-widest text-silver">
                  SCAN AT DOOR
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
