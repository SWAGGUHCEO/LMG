'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Plus,
  QrCode,
  ExternalLink,
  CreditCard,
  CheckCircle2,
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
  const { setMode } = useSystem();

  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [events, setEvents] = useState<EventDrop[]>(initialEvents);
  const [tickets] = useState<TicketRecord[]>(initialTickets);

  const [showForm, setShowForm] = useState<boolean>(searchParams.get('create') === '1');
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [connectingStripe, setConnectingStripe] = useState<boolean>(false);
  const [savingEvent, setSavingEvent] = useState<boolean>(false);
  const [uploadingCover, setUploadingCover] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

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
      name: 'Early Bird',
      description: 'First release.',
      priceDollars: searchParams.get('price') || '29',
      quantityTotal: '60',
    },
    {
      name: 'General Admission',
      description: 'Standard QR entry.',
      priceDollars: String(Math.max(15, Number(searchParams.get('price') || 29) + 15)),
      quantityTotal: '140',
    },
  ]);

  useEffect(() => {
    setMode('live');
  }, [setMode]);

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
            setStatusMessage('Stripe Express connected. Direct payouts are active.');
          }
        })
        .catch(() => {});
    }
  }, [searchParams, isDemo]);

  const totalTicketsSold = events.reduce(
    (sum, ev) => sum + ev.ticket_tiers.reduce((tSum, t) => tSum + t.quantity_sold, 0),
    0
  );
  const grossRevenueCents = events.reduce(
    (sum, ev) =>
      sum + ev.ticket_tiers.reduce((tSum, t) => tSum + t.quantity_sold * t.price_cents, 0),
    0
  );
  const netPayoutCents = Math.max(0, grossRevenueCents - totalTicketsSold * 100);

  const handleConnectStripe = async () => {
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
        setStatusMessage('Demo Mode: Stripe Express simulated. Add STRIPE_SECRET_KEY for live payouts.');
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
      setCoverImageUrl(URL.createObjectURL(file));
      setStatusMessage('Cover preview loaded locally.');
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
      setStatusMessage('Cover image uploaded.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const startEditEvent = (ev: EventDrop) => {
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
      { name: 'Early Bird', description: 'First release.', priceDollars: '29', quantityTotal: '60' },
      { name: 'General Admission', description: 'Standard entry.', priceDollars: '45', quantityTotal: '140' },
    ]);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEvent(true);
    setStatusMessage(null);

    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      description: description.trim() || 'Official Lemon Music Group Event.',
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
          setStatusMessage('Event updated.');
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
          setStatusMessage('Event created.');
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
        setStatusMessage('Event updated.');
      } else {
        setEvents((prev) => [data.event, ...prev]);
        setStatusMessage('Event published.');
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
    if (supabase) await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-sans text-3xl font-bold text-white sm:text-4xl">Event Dashboard</h1>
          <p className="mt-1 text-sm text-white/90">{profile.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (showForm) {
                setShowForm(false);
                resetEventForm();
              } else {
                setShowForm(true);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-white px-5 py-2.5 text-xs font-semibold text-ink shadow-editorial hover:bg-pinksoft"
          >
            <Plus className="h-4 w-4" />
            {showForm ? 'Close' : 'Create Event'}
          </button>

          {!isDemo && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-white/60 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          )}
        </div>
      </div>

      {statusMessage && (
        <div className="lmg-card px-4 py-3 text-xs font-semibold text-ink">{statusMessage}</div>
      )}

      {/* Stripe Connect Banner */}
      <section className="lmg-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-pinksoft p-2.5 text-pinkbg">
            {profile.stripe_onboarding_complete ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <CreditCard className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="font-sans text-sm font-bold text-ink">
              {profile.stripe_onboarding_complete
                ? 'Stripe Express Connected'
                : 'Connect Stripe Express for Payouts'}
            </p>
            <p className="text-xs text-muted">
              Ticket revenue goes directly to your bank account. Keep up to 98%.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={connectingStripe}
          onClick={handleConnectStripe}
          className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-ink"
        >
          {connectingStripe
            ? 'Connecting...'
            : profile.stripe_onboarding_complete
              ? 'Manage Stripe'
              : 'Connect Stripe'}
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </section>

      {/* Metrics */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="lmg-card p-5">
          <p className="text-xs font-semibold text-muted">Tickets Sold</p>
          <p className="mt-2 font-sans text-3xl font-bold text-ink">{totalTicketsSold}</p>
        </div>
        <div className="lmg-card p-5">
          <p className="text-xs font-semibold text-muted">Gross Revenue</p>
          <p className="mt-2 font-sans text-3xl font-bold text-ink">
            {formatMoney(grossRevenueCents)}
          </p>
        </div>
        <div className="lmg-card p-5">
          <p className="text-xs font-semibold text-muted">Net Payout</p>
          <p className="mt-2 font-sans text-3xl font-bold text-pinkbg">
            {formatMoney(netPayoutCents)}
          </p>
        </div>
      </section>

      {/* Create / Edit Form */}
      {showForm && (
        <section className="lmg-card p-6 sm:p-8">
          <h2 className="font-sans text-xl font-bold text-ink">
            {editingEventId ? 'Edit Event' : 'New Event'}
          </h2>

          <form onSubmit={handleSaveEvent} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Event title"
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Short subtitle (optional)"
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
              <input
                type="text"
                value={doorsTime}
                onChange={(e) => setDoorsTime(e.target.value)}
                placeholder="Doors (e.g. 22:00)"
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Country"
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="Venue name"
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="Cover image URL or upload"
                  className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-ink bg-pinksoft px-3.5 py-2 text-xs font-semibold text-ink">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingCover ? '...' : 'Upload'}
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

            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Event description"
              className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
            />

            {/* Ticket Tiers */}
            <div className="space-y-3 border-t border-ink/10 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-ink">Ticket Tiers</p>
                <button
                  type="button"
                  onClick={() =>
                    setTiers((prev) => [
                      ...prev,
                      { name: `Tier ${prev.length + 1}`, description: '', priceDollars: '55', quantityTotal: '100' },
                    ])
                  }
                  className="text-xs font-semibold text-pinkbg hover:underline"
                >
                  + Add Tier
                </button>
              </div>

              {tiers.map((tier, idx) => (
                <div
                  key={idx}
                  className="grid items-center gap-3 rounded-xl bg-pinksoft/50 p-3 sm:grid-cols-12"
                >
                  <input
                    type="text"
                    required
                    value={tier.name}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((t, i) => (i === idx ? { ...t, name: e.target.value } : t))
                      )
                    }
                    placeholder="Tier name"
                    className="rounded-lg border border-ink/20 bg-white px-3 py-2 text-xs text-ink sm:col-span-5"
                  />
                  <input
                    type="number"
                    min="0"
                    required
                    value={tier.priceDollars}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((t, i) => (i === idx ? { ...t, priceDollars: e.target.value } : t))
                      )
                    }
                    placeholder="Price ($)"
                    className="rounded-lg border border-ink/20 bg-white px-3 py-2 font-mono text-xs text-ink sm:col-span-3"
                  />
                  <input
                    type="number"
                    min="1"
                    required
                    value={tier.quantityTotal}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((t, i) => (i === idx ? { ...t, quantityTotal: e.target.value } : t))
                      )
                    }
                    placeholder="Qty"
                    className="rounded-lg border border-ink/20 bg-white px-3 py-2 font-mono text-xs text-ink sm:col-span-3"
                  />
                  <div className="flex justify-end sm:col-span-1">
                    {tiers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setTiers((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-muted hover:text-ink"
                        aria-label="Remove tier"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={savingEvent}
                className="rounded-full border-2 border-ink bg-pinkbg px-6 py-2.5 text-sm font-semibold text-white hover:bg-ink disabled:opacity-60"
              >
                {savingEvent ? 'Saving...' : editingEventId ? 'Save Changes' : 'Publish Event'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetEventForm();
                }}
                className="rounded-full border-2 border-ink/20 px-5 py-2.5 text-sm font-semibold text-ink hover:border-ink"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Event List */}
      <section className="grid gap-5 md:grid-cols-2">
        {events.map((ev) => {
          const sold = ev.ticket_tiers.reduce((s, t) => s + t.quantity_sold, 0);
          const total = ev.ticket_tiers.reduce((s, t) => s + t.quantity_total, 0);
          const rev = ev.ticket_tiers.reduce((s, t) => s + t.quantity_sold * t.price_cents, 0);

          return (
            <div key={ev.id} className="lmg-card flex flex-col justify-between p-6">
              <div>
                <span className="rounded-full bg-pinksoft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ink">
                  {ev.city} · {new Date(ev.event_date).toLocaleDateString('en-US')}
                </span>
                <h3 className="mt-3 font-sans text-xl font-bold text-ink">{ev.title}</h3>
                <p className="text-xs text-muted">{ev.venue_name}</p>

                <div className="mt-4 flex gap-6 font-mono text-xs text-ink">
                  <span>
                    Sold: <strong>{sold}/{total}</strong>
                  </span>
                  <span>
                    Revenue: <strong className="text-pinkbg">{formatMoney(rev, ev.currency)}</strong>
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-ink/10 pt-4">
                <Link
                  href={`/dashboard/checkin/${ev.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-pinkbg px-4 py-2 text-xs font-semibold text-white hover:bg-ink"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  QR Check-In
                </Link>
                <Link
                  href={`/events/${ev.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-pinksoft"
                >
                  View Drop
                  <ExternalLink className="h-3 w-3" />
                </Link>
                <button
                  type="button"
                  onClick={() => startEditEvent(ev)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/25 px-3.5 py-2 text-xs font-semibold text-ink hover:border-ink"
                >
                  <Edit3 className="h-3 w-3" />
                  Edit
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Attendee List */}
      <section className="lmg-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b-2 border-ink bg-pinksoft font-semibold text-ink">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Tier</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Pass</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {tickets.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3 font-mono font-bold text-ink">{t.ticket_code}</td>
                <td className="px-4 py-3">
                  <span className="block font-semibold text-ink">{t.attendee_name}</span>
                  <span className="text-[11px] text-muted">{t.attendee_email}</span>
                </td>
                <td className="px-4 py-3 text-muted">{t.tier_name}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-pinksoft px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-ink">
                    {t.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/tickets/${t.ticket_code}`} className="font-semibold text-pinkbg hover:underline">
                    QR Pass
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
