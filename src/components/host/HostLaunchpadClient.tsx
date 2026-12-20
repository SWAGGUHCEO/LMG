'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, Banknote, Check, FileCheck2, LayoutDashboard, QrCode, ShieldCheck } from 'lucide-react';
import { useSystem } from '@/components/providers/SystemProvider';

export function HostLaunchpadClient() {
  const { setMode } = useSystem();

  useEffect(() => {
    setMode('live');
  }, [setMode]);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-14 px-4 py-10 sm:space-y-20 sm:px-6 lg:px-8">
      {/* Organizer Launchpad Hero */}
      <section className="max-w-4xl pt-4 sm:pt-10">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white/90">
          Organizer Launchpad
        </p>
        <h1 className="mt-2 font-sans text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-[64px]">
          Event Tickets. Keep 98%.
        </h1>
        <p className="mt-5 max-w-2xl text-lg font-medium leading-relaxed text-white/95 sm:text-xl">
          Launch your drop in minutes with direct Stripe Connect payouts, built-in QR door
          check-in, and global youth compliance.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard?create=1"
            className="inline-flex items-center gap-2.5 rounded-full border-2 border-ink bg-white px-7 py-3.5 text-sm font-semibold text-ink shadow-editorial transition-transform active:translate-y-0.5 hover:bg-pinksoft"
          >
            <span>Create Event</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard/scanner"
            className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-ink px-6 py-3.5 text-sm font-semibold text-white shadow-editorial transition-colors hover:bg-white hover:text-ink"
          >
            <QrCode className="h-4 w-4" />
            <span>Door Scanner</span>
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full border-2 border-white/85 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-ink"
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Organizer Dashboard</span>
          </Link>
        </div>
      </section>

      {/* 3 Organizer Value Cards */}
      <section aria-label="Organizer Features and Fees" className="grid gap-6 lg:grid-cols-3">
        {/* Card 01 — Crystal-Clear Capacity-Based Pricing */}
        <article className="lmg-card flex flex-col justify-between p-7">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-block rounded-full bg-pinksoft px-3 py-1 font-mono text-xs font-bold text-ink">
                01
              </span>
              <Banknote className="h-5 w-5 text-pinkbg" />
            </div>

            <h2 className="mt-5 font-sans text-xl font-bold tracking-tight text-ink">
              Simple Fees · 2–7 Day Payouts
            </h2>

            <p className="mt-2 text-xs font-medium text-muted">
              Based strictly on the total listed paid ticket capacity set when creating your event:
            </p>

            <ul className="mt-3.5 space-y-2 text-xs leading-relaxed text-ink">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pinkbg" />
                <span>
                  Events with up to 99 tickets: Flat <strong>€1 / $1</strong> per paid ticket (+
                  Stripe)
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pinkbg" />
                <span>
                  Events with 100+ tickets: Only <strong>2%</strong> per paid ticket from the very
                  first ticket sold — regardless of how many tickets end up selling (+ Stripe)
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pinkbg" />
                <span>
                  Free tickets: Always <strong>€0 / $0</strong>
                </span>
              </li>
            </ul>

            {/* Crisp 2-line Visual Example */}
            <div className="mt-4 space-y-1.5 rounded-xl border border-ink/20 bg-pinksoft/70 p-3 font-mono text-[11px] font-semibold text-ink">
              <p>Intimate Drop (80 tickets @ €20): €1.00 / ticket</p>
              <p>Club Night (150 tickets @ €20): €0.40 / ticket (2%)</p>
            </div>
          </div>

          <p className="mt-4 border-t border-ink/10 pt-3 text-xs font-bold text-ink">
            Pass fees to buyers in 1 click so hosting costs you €0.
          </p>
        </article>

        {/* Card 02 — Editorial Tickets & Door QR Scanner */}
        <article className="lmg-card flex flex-col justify-between p-7">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-block rounded-full bg-pinksoft px-3 py-1 font-mono text-xs font-bold text-ink">
                02
              </span>
              <QrCode className="h-5 w-5 text-pinkbg" />
            </div>

            <h2 className="mt-5 font-sans text-xl font-bold tracking-tight text-ink">
              Editorial Tickets &amp; Door QR Scanner
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Every buyer receives a high-contrast Pink/White PDF ticket pass via email with
              government legal name &amp; DOB verification built in. Validate guests in seconds
              using your phone camera at the door.
            </p>
          </div>

          <div className="mt-6 border-t border-ink/10 pt-3">
            <Link
              href="/dashboard/scanner"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-pinkbg hover:text-ink"
            >
              <span>Open Door QR Scanner</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </article>

        {/* Card 03 — Global Guardian Pass & German Muttizettel */}
        <article className="lmg-card flex flex-col justify-between p-7">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-block rounded-full bg-pinksoft px-3 py-1 font-mono text-xs font-bold text-ink">
                03
              </span>
              <FileCheck2 className="h-5 w-5 text-pinkbg" />
            </div>

            <h2 className="mt-5 font-sans text-xl font-bold tracking-tight text-ink">
              Global Guardian Pass &amp; German Muttizettel
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Region-aware age rules for DE (§ 5 JuSchG), AT/CH, UK, US (21+), and EU/Intl. Minors
              link their ticket to an adult companion and export a localized, print-ready
              Muttizettel or Parental Consent PDF — with live alerts on the Door QR Scanner.
            </p>
          </div>

          <p className="mt-6 border-t border-ink/10 pt-3 font-mono text-[11px] font-semibold text-muted">
            Zero ID card photo uploads · Privacy-first compliance
          </p>
        </article>
      </section>

      {/* Stripe Connect Express Direct Payouts & Gate Callout */}
      <section className="lmg-card flex flex-col items-start justify-between gap-6 p-7 sm:flex-row sm:items-center sm:p-9">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-pinkbg">
            <ShieldCheck className="h-4 w-4" />
            Stripe Connect Express · Zero Fund Pooling
          </p>
          <h2 className="mt-2 font-sans text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Direct bank payouts in 2–7 days.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Connect and verify Stripe Express once inside your dashboard (charges &amp; payouts
            active). Ticket funds route directly to your connected account — never pooled on Lemon
            Music Group. Free (€0) drops can publish immediately.
          </p>
        </div>

        <Link
          href="/dashboard?create=1"
          className="inline-flex shrink-0 items-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-ink"
        >
          <span>Create Event</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </main>
  );
}
