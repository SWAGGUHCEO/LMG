'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { motion } from 'framer-motion';
import { ArrowUpRight, MapPin, Calendar } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';

export function TicketPreviewer() {
  const [title, setTitle] = useState('MIDNIGHT SIGNAL · BERLIN');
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
      color: { dark: '#111110', light: '#FFFFFF' },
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
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
            INSTANT TICKET LAB
          </p>
          <h2
            id="previewer-heading"
            className="mt-1.5 font-sans text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            Preview your ticket drop in real time.
          </h2>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-stone">
          0€ UPFRONT · DIRECT PAYOUTS
        </span>
      </div>

      <div className="te-panel grid items-center gap-8 rounded-3xl p-6 sm:p-8 lg:grid-cols-12">
        {/* Left: Clean Light Inputs */}
        <div className="space-y-4 lg:col-span-5">
          <div>
            <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-stone">
              Event Name
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                markInteracted();
              }}
              placeholder="e.g. WAREHOUSE 09 · LONDON"
              className="w-full rounded-xl border border-groove bg-chalk px-3.5 py-2.5 text-sm text-ink placeholder:text-stone/60 focus:border-cobalt focus:bg-paper focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-stone">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  markInteracted();
                }}
                className="w-full rounded-xl border border-groove bg-chalk px-3.5 py-2.5 font-mono text-xs text-ink focus:border-cobalt focus:bg-paper focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-stone">
                Price (USD)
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
                className="w-full rounded-xl border border-groove bg-chalk px-3.5 py-2.5 font-mono text-xs text-ink focus:border-cobalt focus:bg-paper focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-wider text-stone">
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
              className="w-full rounded-xl border border-groove bg-chalk px-3.5 py-2.5 text-sm text-ink placeholder:text-stone/60 focus:border-cobalt focus:bg-paper focus:outline-none"
            />
          </div>

          <div className="te-recessed rounded-xl p-3.5 font-mono text-xs">
            <div className="flex items-center justify-between text-stone">
              <span>Lemon Fee</span>
              <span>${platformFee.toFixed(2)} / ticket</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between border-t border-groove pt-2 font-semibold text-ink">
              <span>Direct to Your Stripe</span>
              <span className="text-cobalt">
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
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-cobalt px-5 py-3.5 text-sm font-medium text-paper shadow-cobalt-key transition-transform active:scale-95 hover:brightness-110"
          >
            <span>Launch Event Free</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Right: Luxury Physical Exhibition Boarding Pass */}
        <div className="te-recessed rounded-2xl p-4 sm:p-6 lg:col-span-7">
          <motion.div
            layout
            className="overflow-hidden rounded-2xl border border-groove bg-paper p-6 shadow-panel"
          >
            <div className="mb-5 flex items-center justify-between border-b border-groove pb-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-citrus ring-1 ring-ink/15" />
                <span className="font-mono text-[11px] font-semibold tracking-[0.18em] text-ink">
                  LEMON LIVE PASS
                </span>
              </div>
              <span className="rounded-full bg-cobalt/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-cobalt">
                VERIFIED QR
              </span>
            </div>

            <div className="grid items-center gap-6 sm:grid-cols-12">
              <div className="space-y-4 sm:col-span-8">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-stone">
                    CONNECT THE WORLD · EDITION 01
                  </p>
                  <h3 className="mt-1.5 break-words font-sans text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                    {title || 'Untitled Event Drop'}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                  <div className="rounded-xl border border-groove bg-chalk p-2.5">
                    <span className="flex items-center gap-1 text-[10px] uppercase text-stone">
                      <Calendar className="h-3 w-3 text-cobalt" />
                      Date
                    </span>
                    <span className="mt-1 block font-medium text-ink">{date || 'TBA'}</span>
                  </div>
                  <div className="rounded-xl border border-groove bg-chalk p-2.5">
                    <span className="flex items-center gap-1 text-[10px] uppercase text-stone">
                      <MapPin className="h-3 w-3 text-signal" />
                      Venue
                    </span>
                    <span className="mt-1 block truncate font-medium text-ink">
                      {venue || 'Secret Location'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-dashed border-groove pt-3 font-mono">
                  <div>
                    <span className="block text-[10px] uppercase text-stone">SERIAL</span>
                    <span className="text-xs text-ink">LMG-PRVW-0001</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] uppercase text-stone">ADMISSION</span>
                    <span className="text-xl font-bold text-ink">
                      {numericPrice === 0 ? 'FREE' : `$${numericPrice.toFixed(0)}`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-xl border border-groove bg-chalk p-4 sm:col-span-4">
                {qrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrUrl}
                    alt="Live preview event QR code"
                    className="h-28 w-28 rounded-lg bg-paper p-1.5 shadow-sm"
                  />
                ) : (
                  <div className="h-28 w-28 animate-pulse rounded-lg bg-aluminum" />
                )}
                <span className="mt-2.5 font-mono text-[10px] uppercase tracking-widest text-stone">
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
