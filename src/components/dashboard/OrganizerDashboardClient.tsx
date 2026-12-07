'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Plus,
  QrCode,
  ExternalLink,
  CreditCard,
  CheckCircle2,
  Ticket,
  DollarSign,
  Users,
  Trash2,
  Upload,
  LogOut,
  Edit3,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatMoney, slugifyEventTitle } from '@/lib/format';
import type { EventDrop, Profile, TicketRecord } from '@/lib/types';
import { useSystem } from '@/components/providers/SystemProvider';

interface TierDraft {
  id?: string;
  name: string;
  description: string;
  priceDollars: string;
  quantityTotal: string;
}

interface OrganizerDashboardClientProps {
  profile: Profile;
  initialEvents: EventDrop[];
  initialTickets: TicketRecord[];
  isDemo: boolean;
}

export function OrganizerDashboardClient({
  profile: initialProfile,
  initialEvents,
  initialTickets,
  isDemo,
}: OrganizerDashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setMode, playSound } = useSystem();

  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [events, setEvents] = useState<EventDrop[]>(initialEvents);
  const [tickets] = useState<TicketRecord[]>(initialTickets);

  const [showForm, setShowForm] = useState<boolean>(searchParams.get('create') === '1');
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [connectingStripe, setConnectingStripe] = useState<boolean>(false);
  const [savingEvent, setSavingEvent] = useState<boolean>(false);
  const [uploadingCover, setUploadingCover] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Event Form State (supports prefill from Homepage Ticket Previewer!)
  const [title, setTitle] = useState(searchParams.get('title') || '');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState(searchParams.get('date') || '2027-01-24');
  const [doorsTime, setDoorsTime] = useState('22:00');
  const [venueName, setVenueName] = useState(searchParams.get('venue') || '');
  const [city, setCity] = useState('Berlin');
  const [country, setCountry] = useState('Germany');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [tiers, setTiers] = useState<TierDraft[]>([
    {
      name: 'Early-Bird Access',
      description: 'Limited first wave admission.',
      priceDollars: searchParams.get('price') || '29',
      quantityTotal: '60',
    },
    {
      name: 'General Admission',
      description: 'Standard Neo-Arcade QR pass.',
      priceDollars: String(Math.max(15, Number(searchParams.get('price') || 29) + 15)),
      quantityTotal: '140',
    },
  ]);

  useEffect(() => {
    setMode('live', true);
  }, [setMode]);

  // Sync Stripe Connect status when returning from Stripe Express onboarding
  useEffect(() => {
    if (searchParams.get('stripe') === 'connected' && !isDemo) {
      fetch('/api/stripe/connect/status')
        .then((r) => r.json())
        .then((data) => {
          if (data.onboardingComplete) {
            setProfile((prev) => ({
              ...prev,
              stripe_account_id: data.accountId || prev.stripe_account_id,
              stripe_onboarding_complete: true,
            }));
            setStatusMessage('Stripe Express connected! Direct ticket payouts are now active.');
          }
        })
        .catch(() => {});
    }
  }, [searchParams, isDemo]);

  // Aggregated Live Sales Metrics
  const totalTicketsSold = events.reduce(
    (sum, ev) => sum + ev.ticket_tiers.reduce((tSum, t) => tSum + t.quantity_sold, 0),
    0
  );
  const grossRevenueCents = events.reduce(
    (sum, ev) =>
      sum + ev.ticket_tiers.reduce((tSum, t) => tSum + t.quantity_sold * t.price_cents, 0),
    0
  );
  const estPlatformFeesCents = totalTicketsSold * 100;
  const netPayoutCents = Math.max(0, grossRevenueCents - estPlatformFeesCents);

  const handleConnectStripe = async () => {
    playSound('click');
    setConnectingStripe(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/stripe/connect', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to start Stripe onboarding.');

      if (data.url) {
        window.location.href = data.url;
        return;
      }

      if (data.demoConnected) {
        setProfile((prev) => ({
          ...prev,
          stripe_account_id: 'acct_demo_express_01',
          stripe_onboarding_complete: true,
        }));
        setStatusMessage(
          'Demo Mode: Stripe Express payout account simulated. Add STRIPE_SECRET_KEY in .env.local for live Express onboarding.'
        );
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Stripe Connect error.');
    } finally {
      setConnectingStripe(false);
    }
  };

  const handleCoverUpload = async (file: File) => {
    const supabase = createClient();
    if (!supabase || isDemo) {
      // Local browser object preview in demo mode
      setCoverImageUrl(URL.createObjectURL(file));
      setStatusMessage('Cover image preview loaded locally (connect Supabase Storage to persist).');
      return;
    }

    setUploadingCover(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${profile.id}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('event-covers')
        .upload(path, file, { upsert: true });
      if (uploadErr) throw uploadErr;

      const { data: pub } = supabase.storage.from('event-covers').getPublicUrl(path);
      setCoverImageUrl(pub.publicUrl);
      setStatusMessage('Cover image uploaded to Supabase Storage.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const startEditEvent = (ev: EventDrop) => {
    playSound('click');
    setEditingEventId(ev.id);
    setTitle(ev.title);
    setSubtitle(ev.subtitle || '');
    setDescription(ev.description);
    setEventDate(ev.event_date.slice(0, 10));
    setDoorsTime(ev.doors_time || '22:00');
    setVenueName(ev.venue_name);
    setCity(ev.city);
    setCountry(ev.country);
    setCoverImageUrl(ev.cover_image_url || '');
    setTiers(
      ev.ticket_tiers.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description || '',
        priceDollars: String(t.price_cents / 100),
        quantityTotal: String(t.quantity_total),
      }))
    );
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetEventForm = () => {
    setEditingEventId(null);
    setTitle('');
    setSubtitle('');
    setDescription('');
    setVenueName('');
    setCoverImageUrl('');
    setTiers([
      {
        name: 'Early-Bird Access',
        description: 'Limited wave 01 pass.',
        priceDollars: '29',
        quantityTotal: '60',
      },
      {
        name: 'General Admission',
        description: 'Standard QR entry.',
        priceDollars: '45',
        quantityTotal: '140',
      },
    ]);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEvent(true);
    setStatusMessage(null);
    playSound('switch_live');

    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      description: description.trim() || 'Official Lemon Live Event Drop.',
      event_date: new Date(`${eventDate}T21:00:00.000Z`).toISOString(),
      doors_time: doorsTime.trim() || null,
      venue_name: venueName.trim(),
      city: city.trim(),
      country: country.trim() || 'International',
      cover_image_url: coverImageUrl.trim() || null,
      tiers: tiers.map((t, idx) => ({
        id: t.id,
        name: t.name.trim() || `Tier ${idx + 1}`,
        description: t.description.trim() || null,
        price_cents: Math.max(0, Math.round((Number.parseFloat(t.priceDollars) || 0) * 100)),
        quantity_total: Math.max(1, Number.parseInt(t.quantityTotal, 10) || 50),
        sort_order: idx,
      })),
    };

    try {
      if (isDemo) {
        if (editingEventId) {
          setEvents((prev) =>
            prev.map((ev) =>
              ev.id === editingEventId
                ? {
                    ...ev,
                    ...payload,
                    ticket_tiers: payload.tiers.map((t, idx) => ({
                      id: t.id || `demo-tier-${Date.now()}-${idx}`,
                      event_id: ev.id,
                      name: t.name,
                      description: t.description,
                      price_cents: t.price_cents,
                      quantity_total: t.quantity_total,
                      quantity_sold: ev.ticket_tiers[idx]?.quantity_sold || 0,
                      sort_order: idx,
                      is_active: true,
                    })),
                  }
                : ev
            )
          );
          setStatusMessage('Event updated in Demo Dashboard.');
        } else {
          const newId = `demo-evt-${Date.now()}`;
          const newEvent: EventDrop = {
            id: newId,
            organizer_id: profile.id,
            slug: slugifyEventTitle(payload.title),
            title: payload.title,
            subtitle: payload.subtitle,
            description: payload.description,
            event_date: payload.event_date,
            doors_time: payload.doors_time,
            venue_name: payload.venue_name,
            city: payload.city,
            country: payload.country,
            cover_image_url: payload.cover_image_url,
            currency: 'USD',
            status: 'published',
            featured: false,
            ticket_tiers: payload.tiers.map((t, idx) => ({
              id: `demo-tier-${Date.now()}-${idx}`,
              event_id: newId,
              name: t.name,
              description: t.description,
              price_cents: t.price_cents,
              quantity_total: t.quantity_total,
              quantity_sold: 0,
              sort_order: idx,
              is_active: true,
            })),
          };
          setEvents((prev) => [newEvent, ...prev]);
          setStatusMessage('Event drop created in Demo Dashboard!');
        }
        setShowForm(false);
        resetEventForm();
        return;
      }

      const endpoint = editingEventId ? `/api/events/${editingEventId}` : '/api/events';
      const method = editingEventId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save event.');

      if (editingEventId) {
        setEvents((prev) => prev.map((ev) => (ev.id === editingEventId ? data.event : ev)));
        setStatusMessage('Event drop updated live.');
      } else {
        setEvents((prev) => [data.event, ...prev]);
        setStatusMessage('Event drop published live!');
      }
      setShowForm(false);
      resetEventForm();
      router.refresh();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to save event.');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push('/');
    router.refresh();
  };

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em]">
            <span className="text-cyan">ORGANIZER CONTROL ROOM</span>
            {isDemo && (
              <span className="rounded border border-lemon/40 bg-lemon/10 px-2 py-0.5 text-[10px] text-lemon">
                DEMO PREVIEW MODE
              </span>
            )}
          </div>
          <h1 className="mt-1.5 font-sans text-3xl font-semibold tracking-tight text-white">
            Event Drops &amp; Payouts
          </h1>
          <p className="mt-1 font-mono text-xs text-silver">
            Signed in as <span className="text-white">{profile.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              playSound('click');
              if (showForm) {
                setShowForm(false);
                resetEventForm();
              } else {
                setShowForm(true);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-matte shadow-cyan-glow hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            <span>{showForm ? 'Close Builder' : 'New Event Drop'}</span>
          </motion.button>

          {!isDemo && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-carbon px-3.5 py-2.5 font-mono text-xs uppercase tracking-wider text-silver hover:border-zinc-500 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-lg border border-cyan/40 bg-cyan/10 px-4 py-3 font-mono text-xs text-cyan">
          {statusMessage}
        </div>
      )}

      {/* Stripe Connect Express Onboarding Banner */}
      <section className="hardware-panel flex flex-wrap items-center justify-between gap-4 rounded-xl border-lemon/30 p-5">
        <div className="flex items-start gap-3.5">
          <div
            className={`rounded-lg border p-2.5 ${
              profile.stripe_onboarding_complete
                ? 'border-lemon/40 bg-lemon/10 text-lemon'
                : 'border-hairline bg-matte text-silver'
            }`}
          >
            {profile.stripe_onboarding_complete ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <CreditCard className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
              {profile.stripe_onboarding_complete
                ? 'STRIPE EXPRESS PAYOUTS ACTIVE'
                : 'CONNECT STRIPE EXPRESS PAYOUTS'}
            </p>
            <p className="mt-1 text-xs text-silver">
              {profile.stripe_onboarding_complete
                ? `Connected account ${profile.stripe_account_id}. Ticket revenue routes directly to your bank while Lemon takes only $1/ticket.`
                : 'Complete 1-click Stripe Express onboarding so ticket revenue lands straight in your bank account (keep up to 98%).'}
            </p>
          </div>
        </div>

        <motion.button
          type="button"
          disabled={connectingStripe}
          whileTap={{ scale: 0.96 }}
          onClick={handleConnectStripe}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-all ${
            profile.stripe_onboarding_complete
              ? 'border border-hairline bg-matte text-white hover:border-lemon'
              : 'bg-lemon text-matte shadow-lemon-glow hover:brightness-105'
          }`}
        >
          <span>
            {connectingStripe
              ? 'CONNECTING...'
              : profile.stripe_onboarding_complete
                ? 'Manage Stripe Express'
                : 'Connect Stripe Express'}
          </span>
          <ExternalLink className="h-3.5 w-3.5" />
        </motion.button>
      </section>

      {/* Live Sales KPI Tracker */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="hardware-panel rounded-xl p-5">
          <span className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-silver">
            TICKETS SOLD
            <Ticket className="h-4 w-4 text-cyan" />
          </span>
          <p className="mt-3 font-mono text-3xl font-bold text-white">{totalTicketsSold}</p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500">Across {events.length} drops</p>
        </div>

        <div className="hardware-panel rounded-xl p-5">
          <span className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-silver">
            GROSS SALES
            <DollarSign className="h-4 w-4 text-lemon" />
          </span>
          <p className="mt-3 font-mono text-3xl font-bold text-white">
            {formatMoney(grossRevenueCents)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500">Live Stripe volume</p>
        </div>

        <div className="hardware-panel rounded-xl p-5">
          <span className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-silver">
            NET ORGANIZER PAYOUT
            <CheckCircle2 className="h-4 w-4 text-cyan" />
          </span>
          <p className="mt-3 font-mono text-3xl font-bold text-cyan">
            {formatMoney(netPayoutCents)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500">After $1/ticket Lemon fee</p>
        </div>

        <div className="hardware-panel rounded-xl p-5">
          <span className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-silver">
            RECENT PASSES
            <Users className="h-4 w-4 text-lemon" />
          </span>
          <p className="mt-3 font-mono text-3xl font-bold text-lemon">{tickets.length}</p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500">
            {tickets.filter((t) => t.status === 'checked_in').length} checked in
          </p>
        </div>
      </section>

      {/* Create / Edit Event Form */}
      {showForm && (
        <section className="hardware-panel rounded-2xl border-cyan/40 p-6 sm:p-8">
          <h2 className="font-sans text-xl font-semibold text-white">
            {editingEventId ? 'Edit Event Drop' : 'Launch New Event Drop'}
          </h2>
          <p className="mt-1 text-xs text-silver">
            Configure your drop details, upload a cover image to Supabase Storage, and define ticket
            tiers.
          </p>

          <form onSubmit={handleSaveEvent} className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
                  Event Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="FREQUENCY 02 // BERLIN"
                  className="w-full rounded border border-hairline bg-matte px-3.5 py-2.5 text-sm text-white focus:border-cyan focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
                  Subtitle / Lineup Tagline
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Warehouse Showcase & Unreleased Live Sets"
                  className="w-full rounded border border-hairline bg-matte px-3.5 py-2.5 text-sm text-white focus:border-cyan focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
                  Event Date
                </label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full rounded border border-hairline bg-matte px-3 py-2.5 font-mono text-xs text-white focus:border-cyan focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
                  Doors Time
                </label>
                <input
                  type="text"
                  value={doorsTime}
                  onChange={(e) => setDoorsTime(e.target.value)}
                  placeholder="22:00 CET"
                  className="w-full rounded border border-hairline bg-matte px-3 py-2.5 font-mono text-xs text-white focus:border-cyan focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
                  City
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded border border-hairline bg-matte px-3 py-2.5 text-sm text-white focus:border-cyan focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
                  Country
                </label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded border border-hairline bg-matte px-3 py-2.5 text-sm text-white focus:border-cyan focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
                  Venue Name
                </label>
                <input
                  type="text"
                  required
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  placeholder="Kraftwerk Sub-Hall"
                  className="w-full rounded border border-hairline bg-matte px-3.5 py-2.5 text-sm text-white focus:border-cyan focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
                  Cover Image (Supabase Storage)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={coverImageUrl}
                    onChange={(e) => setCoverImageUrl(e.target.value)}
                    placeholder="https://... or upload ->"
                    className="w-full rounded border border-hairline bg-matte px-3 py-2.5 font-mono text-xs text-white focus:border-cyan focus:outline-none"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-hairline bg-matte px-3 py-2 font-mono text-xs text-silver hover:border-cyan hover:text-cyan">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingCover ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleCoverUpload(f);
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
                Event Briefing / Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Sound system specs, dress vibe, secret location unlock timing..."
                className="w-full rounded border border-hairline bg-matte px-3.5 py-2.5 text-sm text-white focus:border-cyan focus:outline-none"
              />
            </div>

            {/* Dynamic Ticket Tiers Builder */}
            <div className="space-y-3 border-t border-hairline pt-5">
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-lemon">
                  TICKET TIERS
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setTiers((prev) => [
                      ...prev,
                      {
                        name: `Wave 0${prev.length + 1}`,
                        description: '',
                        priceDollars: '55',
                        quantityTotal: '100',
                      },
                    ])
                  }
                  className="font-mono text-xs uppercase text-cyan hover:underline"
                >
                  + Add Tier
                </button>
              </div>

              {tiers.map((tier, idx) => (
                <div
                  key={idx}
                  className="grid items-end gap-3 rounded-lg border border-hairline bg-matte p-3.5 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-500">
                      Tier Name
                    </label>
                    <input
                      type="text"
                      required
                      value={tier.name}
                      onChange={(e) =>
                        setTiers((prev) =>
                          prev.map((t, i) => (i === idx ? { ...t, name: e.target.value } : t))
                        )
                      }
                      className="w-full rounded border border-hairline bg-carbon px-2.5 py-2 text-xs text-white focus:border-cyan focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-500">
                      Price (USD)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={tier.priceDollars}
                      onChange={(e) =>
                        setTiers((prev) =>
                          prev.map((t, i) =>
                            i === idx ? { ...t, priceDollars: e.target.value } : t
                          )
                        )
                      }
                      className="w-full rounded border border-hairline bg-carbon px-2.5 py-2 font-mono text-xs text-white focus:border-cyan focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-500">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={tier.quantityTotal}
                      onChange={(e) =>
                        setTiers((prev) =>
                          prev.map((t, i) =>
                            i === idx ? { ...t, quantityTotal: e.target.value } : t
                          )
                        )
                      }
                      className="w-full rounded border border-hairline bg-carbon px-2.5 py-2 font-mono text-xs text-white focus:border-cyan focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end sm:col-span-2">
                    {tiers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setTiers((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded border border-hairline p-2 text-zinc-500 hover:border-red-500/50 hover:text-red-400"
                        aria-label="Remove tier"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <motion.button
                type="submit"
                disabled={savingEvent}
                whileTap={{ scale: 0.97 }}
                className="rounded-lg bg-cyan px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-matte shadow-cyan-glow hover:brightness-110 disabled:opacity-60"
              >
                {savingEvent
                  ? 'PUBLISHING...'
                  : editingEventId
                    ? 'Save Drop Changes'
                    : 'Publish Live Drop'}
              </motion.button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetEventForm();
                }}
                className="rounded-lg border border-hairline px-4 py-3 font-mono text-xs uppercase tracking-wider text-silver hover:text-white"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Your Event Drops Table / Cards */}
      <section className="space-y-4">
        <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-silver">
          YOUR EVENT DROPS ({events.length})
        </h2>

        {events.length === 0 ? (
          <div className="hardware-panel rounded-xl p-10 text-center">
            <p className="font-mono text-sm text-white">No event drops published yet.</p>
            <p className="mt-1 text-xs text-silver">
              Click &ldquo;New Event Drop&rdquo; above to launch your first Neo-Arcade ticket drop.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {events.map((ev) => {
              const sold = ev.ticket_tiers.reduce((s, t) => s + t.quantity_sold, 0);
              const total = ev.ticket_tiers.reduce((s, t) => s + t.quantity_total, 0);
              const rev = ev.ticket_tiers.reduce((s, t) => s + t.quantity_sold * t.price_cents, 0);

              return (
                <div key={ev.id} className="hardware-panel flex flex-col justify-between rounded-xl p-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-cyan">
                          {ev.city} · {new Date(ev.event_date).toLocaleDateString('en-US')}
                        </span>
                        <h3 className="mt-1 font-sans text-lg font-semibold text-white">
                          {ev.title}
                        </h3>
                        <p className="text-xs text-silver">{ev.venue_name}</p>
                      </div>
                      <span className="rounded border border-lemon/40 bg-lemon/10 px-2 py-0.5 font-mono text-[10px] uppercase text-lemon">
                        {ev.status}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-hairline bg-matte p-3 font-mono text-xs">
                      <div>
                        <span className="block text-[10px] text-zinc-500">SOLD / CAP</span>
                        <span className="text-white font-semibold">
                          {sold} / {total}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-zinc-500">GROSS REVENUE</span>
                        <span className="text-lemon font-semibold">{formatMoney(rev, ev.currency)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
                    <Link
                      href={`/dashboard/checkin/${ev.id}`}
                      onClick={() => playSound('click')}
                      className="inline-flex items-center gap-1.5 rounded bg-lemon px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-matte hover:shadow-lemon-glow"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      <span>QR Check-In</span>
                    </Link>

                    <Link
                      href={`/events/${ev.slug}`}
                      className="inline-flex items-center gap-1.5 rounded border border-hairline bg-matte px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-white hover:border-cyan hover:text-cyan"
                    >
                      <span>Public Drop</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => startEditEvent(ev)}
                      className="inline-flex items-center gap-1.5 rounded border border-hairline bg-matte px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-silver hover:border-zinc-500 hover:text-white"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Live Attendee Roster */}
      <section className="space-y-4">
        <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-silver">
          RECENT ATTENDEE PASSES ({tickets.length})
        </h2>

        <div className="hardware-panel overflow-x-auto rounded-xl">
          <table className="w-full text-left font-mono text-xs">
            <thead className="border-b border-hairline bg-matte text-[10px] uppercase tracking-widest text-silver">
              <tr>
                <th className="px-4 py-3">Ticket Code</th>
                <th className="px-4 py-3">Attendee</th>
                <th className="px-4 py-3">Tier</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Pass</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {tickets.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-silver">
                    No tickets sold yet. Share your public drop URL to start selling.
                  </td>
                </tr>
              ) : (
                tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-matte/60">
                    <td className="px-4 py-3 font-semibold text-lemon">{t.ticket_code}</td>
                    <td className="px-4 py-3">
                      <span className="block text-white">{t.attendee_name}</span>
                      <span className="text-[10px] text-zinc-500">{t.attendee_email}</span>
                    </td>
                    <td className="px-4 py-3 text-silver">{t.tier_name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] uppercase ${
                          t.status === 'checked_in'
                            ? 'bg-lemon/15 text-lemon'
                            : 'bg-cyan/15 text-cyan'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/tickets/${t.ticket_code}`}
                        className="text-cyan hover:underline"
                      >
                        View QR →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
