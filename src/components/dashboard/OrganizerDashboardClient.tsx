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
  Copy,
  Mail,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  formatAgePolicy,
  formatDobDisplay,
  formatMoney,
  slugifyEventTitle,
} from '@/lib/format';
import type { EventDrop, Profile, StudioInquiryRecord, TicketRecord } from '@/lib/types';
import { useSystem } from '@/components/providers/SystemProvider';

interface TierDraft {
  id?: string;
  name: string;
  description: string;
  priceAmount: string;
  quantityTotal: string;
}

interface OrganizerDashboardClientProps {
  profile: Profile;
  initialEvents: EventDrop[];
  initialTickets: TicketRecord[];
  initialInquiries: StudioInquiryRecord[];
  isAdmin: boolean;
  isDemo: boolean;
  stripeMode: 'live' | 'test' | 'unconfigured';
}

export function OrganizerDashboardClient({
  profile: initialProfile,
  initialEvents,
  initialTickets,
  initialInquiries,
  isAdmin,
  isDemo,
  stripeMode,
}: OrganizerDashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setMode } = useSystem();

  const [activeTab, setActiveTab] = useState<'events' | 'inquiries'>('events');
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [events, setEvents] = useState<EventDrop[]>(initialEvents);
  const [tickets] = useState<TicketRecord[]>(initialTickets);
  const [inquiries, setInquiries] = useState<StudioInquiryRecord[]>(initialInquiries);

  const [showForm, setShowForm] = useState<boolean>(searchParams.get('create') === '1');
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [connectingStripe, setConnectingStripe] = useState<boolean>(false);
  const [savingEvent, setSavingEvent] = useState<boolean>(false);
  const [uploadingCover, setUploadingCover] = useState<boolean>(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [title, setTitle] = useState(searchParams.get('title') || '');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState(searchParams.get('date') || '2027-01-24');
  const [doorsTime, setDoorsTime] = useState('22:00');
  const [venueName, setVenueName] = useState(searchParams.get('venue') || '');
  const [city, setCity] = useState('Berlin');
  const [country, setCountry] = useState('Germany');
  const [currency, setCurrency] = useState<'EUR' | 'USD' | 'GBP'>('EUR');
  const [minAge, setMinAge] = useState<number>(18);
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [tiers, setTiers] = useState<TierDraft[]>([
    {
      name: 'Early Bird',
      description: 'First release.',
      priceAmount: searchParams.get('price') || '25',
      quantityTotal: '60',
    },
    {
      name: 'General Admission',
      description: 'Standard QR entry.',
      priceAmount: String(Math.max(15, Number(searchParams.get('price') || 25) + 15)),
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
  const displayCurrency = events[0]?.currency || 'EUR';
  const estimatedFeesCents = events.reduce(
    (sum, ev) =>
      sum +
      ev.ticket_tiers.reduce(
        (tSum, t) =>
          tSum +
          (t.price_cents > 0 ? t.quantity_sold * Math.min(100, Math.round(t.price_cents * 0.2)) : 0),
        0
      ),
    0
  );
  const netPayoutCents = Math.max(0, grossRevenueCents - estimatedFeesCents);

  const handleCopyLink = (slug: string) => {
    const url = `${window.location.origin}/events/${slug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedSlug(slug);
    window.setTimeout(() => setCopiedSlug(null), 1800);
  };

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
        setStatusMessage('Demo Mode: Stripe Express simulated.');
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
    setCurrency((ev.currency as 'EUR' | 'USD' | 'GBP') || 'EUR');
    setMinAge(typeof ev.min_age === 'number' ? ev.min_age : 0);
    setCoverImageUrl(ev.cover_image_url || '');
    setTiers(
      ev.ticket_tiers
        .filter((t) => t.is_active)
        .map((t) => ({
          id: t.id,
          name: t.name,
          description: t.description || '',
          priceAmount: String(t.price_cents / 100),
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
    setCurrency('EUR');
    setMinAge(18);
    setTiers([
      { name: 'Early Bird', description: 'First release.', priceAmount: '25', quantityTotal: '60' },
      { name: 'General Admission', description: 'Standard entry.', priceAmount: '40', quantityTotal: '140' },
    ]);
  };

  const handleDeleteEvent = async (eventId: string, eventTitle: string) => {
    if (!window.confirm(`Delete "${eventTitle}"? This cannot be undone.`)) return;
    if (isDemo) {
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      return;
    }

    const res = await fetch(`/api/events/${eventId}`, { method: 'DELETE' });
    if (res.ok) {
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      setStatusMessage(`Deleted "${eventTitle}".`);
    } else {
      const data = await res.json().catch(() => ({}));
      setStatusMessage(data.error || 'Unable to delete event.');
    }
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
      country: country.trim() || 'Germany',
      currency,
      min_age: Math.max(0, Math.min(99, Number.isFinite(minAge) ? Math.floor(minAge) : 0)),
      cover_image_url: coverImageUrl.trim() || null,
      tiers: tiers.map((t, idx) => ({
        id: t.id,
        name: t.name.trim() || `Tier ${idx + 1}`,
        description: t.description.trim() || null,
        price_cents: Math.max(0, Math.round((Number.parseFloat(t.priceAmount) || 0) * 100)),
        quantity_total: Math.max(1, Number.parseInt(t.quantityTotal, 10) || 50),
        sort_order: idx,
      })),
    };

    try {
      if (isDemo) {
        const newId = editingEventId || `demo-evt-${Date.now()}`;
        const built: EventDrop = {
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
          currency: payload.currency,
          min_age: payload.min_age,
          status: 'published',
          featured: false,
          ticket_tiers: payload.tiers.map((t, idx) => ({
            id: t.id || `demo-tier-${Date.now()}-${idx}`,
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
        setEvents((prev) =>
          editingEventId ? prev.map((ev) => (ev.id === editingEventId ? built : ev)) : [built, ...prev]
        );
        setStatusMessage(editingEventId ? 'Event updated.' : 'Event created.');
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
        setStatusMessage('Event published live!');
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

  const handleUpdateInquiryStatus = async (
    id: string,
    status: StudioInquiryRecord['status']
  ) => {
    const res = await fetch(`/api/inquiries/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setInquiries((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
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
          <h1 className="font-sans text-3xl font-bold text-white sm:text-4xl">Dashboard</h1>
          <p className="mt-1 text-sm text-white/90">{profile.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <div className="inline-flex rounded-full border-2 border-ink bg-white p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('events')}
                className={`rounded-full px-3.5 py-1.5 ${
                  activeTab === 'events' ? 'bg-ink text-white' : 'text-ink'
                }`}
              >
                Events ({events.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('inquiries')}
                className={`rounded-full px-3.5 py-1.5 ${
                  activeTab === 'inquiries' ? 'bg-ink text-white' : 'text-ink'
                }`}
              >
                Inquiries ({inquiries.length})
              </button>
            </div>
          )}

          {activeTab === 'events' && (
            <>
              <Link
                href="/dashboard/scanner"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-ink px-5 py-2.5 text-xs font-semibold text-white shadow-editorial hover:bg-white hover:text-ink"
              >
                <QrCode className="h-4 w-4" />
                Door QR Scanner
              </Link>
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
            </>
          )}

          {!isDemo && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-white/70 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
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

      {activeTab === 'inquiries' ? (
        <section className="space-y-4">
          {inquiries.length === 0 ? (
            <div className="lmg-card p-10 text-center text-sm text-muted">
              No studio project inquiries yet.
            </div>
          ) : (
            inquiries.map((inq) => (
              <div key={inq.id} className="lmg-card space-y-3 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-sans text-lg font-bold text-ink">{inq.name}</h2>
                      <span className="rounded-full bg-pinksoft px-2.5 py-0.5 text-xs font-semibold text-ink">
                        {inq.identity_type}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-muted">
                      {inq.email} · {new Date(inq.created_at).toLocaleDateString('en-US')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={inq.status}
                      onChange={(e) =>
                        handleUpdateInquiryStatus(
                          inq.id,
                          e.target.value as StudioInquiryRecord['status']
                        )
                      }
                      className="rounded-full border-2 border-ink bg-white px-3 py-1 text-xs font-semibold text-ink"
                    >
                      <option value="new">New</option>
                      <option value="reviewing">Reviewing</option>
                      <option value="accepted">Accepted</option>
                      <option value="archived">Archived</option>
                    </select>
                    <a
                      href={`mailto:${inq.email}?subject=${encodeURIComponent('Lemon Music Group — Project Inquiry')}`}
                      className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-pinkbg px-3.5 py-1 text-xs font-semibold text-white hover:bg-ink"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Reply
                    </a>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-ink">{inq.message}</p>
              </div>
            ))
          )}
        </section>
      ) : (
        <>
          {/* Stripe Status / Connect Banner */}
          <section className="lmg-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-pinksoft p-2.5 text-pinkbg">
                {stripeMode === 'live' && (isAdmin || profile.stripe_onboarding_complete) ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <CreditCard className="h-5 w-5" />
                )}
              </div>
              <div>
                {isAdmin ? (
                  stripeMode === 'live' ? (
                    <>
                      <p className="font-sans text-sm font-bold text-ink">
                        Live Stripe Active — Direct Payouts Enabled
                      </p>
                      <p className="text-xs text-muted">
                        Your Lemon Music Group events deposit 100% directly into your live Stripe
                        account (no extra onboarding needed). External organizers connect via Stripe
                        Express.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-sans text-sm font-bold text-ink">
                        Action Needed: Switch Vercel Stripe Key from Sandbox to Live
                      </p>
                      <p className="text-xs text-muted">
                        Vercel is currently using a Stripe Sandbox (test) key. Replace{' '}
                        <code className="font-mono font-semibold">STRIPE_SECRET_KEY</code> and{' '}
                        <code className="font-mono font-semibold">
                          NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
                        </code>{' '}
                        in Vercel Production with your live keys (<code className="font-mono">sk_live_...</code>{' '}
                        / <code className="font-mono">pk_live_...</code>) from Stripe Dashboard.
                      </p>
                    </>
                  )
                ) : (
                  <>
                    <p className="font-sans text-sm font-bold text-ink">
                      {profile.stripe_onboarding_complete
                        ? 'Stripe Express Connected'
                        : 'Connect Stripe Express for Direct Payouts'}
                    </p>
                    <p className="text-xs text-muted">
                      Receive automatic payouts straight to your bank account (keep up to 98% of
                      every ticket).
                    </p>
                  </>
                )}
              </div>
            </div>

            {isAdmin ? (
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="https://dashboard.stripe.com/apikeys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-pinksoft"
                >
                  Stripe Live Keys
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                {stripeMode !== 'live' && (
                  <a
                    href="https://vercel.com/swagguhceo/lmg/settings/environment-variables"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-pinkbg px-4 py-2 text-xs font-semibold text-white hover:bg-ink"
                  >
                    Open Vercel Env Vars
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={connectingStripe}
                onClick={handleConnectStripe}
                className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-ink"
              >
                {connectingStripe
                  ? 'Connecting...'
                  : profile.stripe_onboarding_complete
                    ? 'Stripe Express Dashboard'
                    : 'Connect Stripe Express'}
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            )}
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
                {formatMoney(grossRevenueCents, displayCurrency)}
              </p>
            </div>
            <div className="lmg-card p-5">
              <p className="text-xs font-semibold text-muted">Est. Organizer Payout</p>
              <p className="mt-2 font-sans text-3xl font-bold text-pinkbg">
                {formatMoney(netPayoutCents, displayCurrency)}
              </p>
            </div>
          </section>

          {/* Create / Edit Event Form */}
          {showForm && (
            <section className="lmg-card p-6 sm:p-8">
              <h2 className="font-sans text-xl font-bold text-ink">
                {editingEventId ? 'Edit Event' : 'Create Event'}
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

                <div className="grid gap-4 sm:grid-cols-6">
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
                    placeholder="Doors (22:00)"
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
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as 'EUR' | 'USD' | 'GBP')}
                    className="w-full rounded-xl border-2 border-ink/20 bg-white px-3 py-2.5 text-sm font-semibold text-ink focus:border-pinkbg focus:outline-none"
                  >
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                  <select
                    value={[0, 14, 16, 18, 21, 25].includes(minAge) ? String(minAge) : 'custom'}
                    onChange={(e) => {
                      if (e.target.value === 'custom') {
                        const val = window.prompt('Enter minimum age (0–99):', String(minAge || 18));
                        if (val !== null) {
                          const parsed = Number.parseInt(val, 10);
                          if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 99) {
                            setMinAge(parsed);
                          }
                        }
                      } else {
                        setMinAge(Number.parseInt(e.target.value, 10));
                      }
                    }}
                    aria-label="Minimum age requirement"
                    className="w-full rounded-xl border-2 border-ink/20 bg-white px-3 py-2.5 text-sm font-semibold text-ink focus:border-pinkbg focus:outline-none"
                  >
                    <option value="0">All Ages</option>
                    <option value="14">14+ (ID Check)</option>
                    <option value="16">16+ (ID Check)</option>
                    <option value="18">18+ (ID Check)</option>
                    <option value="21">21+ (ID Check)</option>
                    <option value="25">25+ (ID Check)</option>
                    <option value="custom">
                      {![0, 14, 16, 18, 21, 25].includes(minAge)
                        ? `Custom (${minAge}+)`
                        : 'Custom Age...'}
                    </option>
                  </select>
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

                <div className="space-y-3 border-t border-ink/10 pt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-ink">Ticket Tiers ({currency})</p>
                    <button
                      type="button"
                      onClick={() =>
                        setTiers((prev) => [
                          ...prev,
                          {
                            name: `Tier ${prev.length + 1}`,
                            description: '',
                            priceAmount: '45',
                            quantityTotal: '100',
                          },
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
                        step="1"
                        required
                        value={tier.priceAmount}
                        onChange={(e) =>
                          setTiers((prev) =>
                            prev.map((t, i) =>
                              i === idx ? { ...t, priceAmount: e.target.value } : t
                            )
                          )
                        }
                        placeholder={`Price (${currency})`}
                        className="rounded-lg border border-ink/20 bg-white px-3 py-2 font-mono text-xs text-ink sm:col-span-3"
                      />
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
                    {savingEvent ? 'Publishing...' : editingEventId ? 'Save Changes' : 'Publish Event'}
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

          {/* Event Cards */}
          {events.length === 0 ? (
            <div className="lmg-card p-10 text-center">
              <p className="font-sans text-lg font-bold text-ink">No events published yet.</p>
              <p className="mt-1 text-sm text-muted">
                Click &ldquo;Create Event&rdquo; above to launch your first ticket drop.
              </p>
            </div>
          ) : (
            <section className="grid gap-5 md:grid-cols-2">
              {events.map((ev) => {
                const sold = ev.ticket_tiers.reduce((s, t) => s + t.quantity_sold, 0);
                const total = ev.ticket_tiers.reduce((s, t) => s + t.quantity_total, 0);
                const rev = ev.ticket_tiers.reduce(
                  (s, t) => s + t.quantity_sold * t.price_cents,
                  0
                );

                return (
                  <div key={ev.id} className="lmg-card flex flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-pinksoft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ink">
                          {ev.city} · {new Date(ev.event_date).toLocaleDateString('en-US')}
                        </span>
                        <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                          {formatAgePolicy(ev.min_age)}
                        </span>
                      </div>
                      <h3 className="mt-3 font-sans text-xl font-bold text-ink">{ev.title}</h3>
                      <p className="text-xs text-muted">{ev.venue_name}</p>

                      <div className="mt-4 flex gap-6 font-mono text-xs text-ink">
                        <span>
                          Sold:{' '}
                          <strong>
                            {sold}/{total}
                          </strong>
                        </span>
                        <span>
                          Revenue:{' '}
                          <strong className="text-pinkbg">{formatMoney(rev, ev.currency)}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2 border-t border-ink/10 pt-4">
                      <Link
                        href={`/dashboard/checkin/${ev.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-pinkbg px-4 py-2 text-xs font-semibold text-white hover:bg-ink"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        QR Scanner
                      </Link>
                      <Link
                        href={`/events/${ev.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-pinksoft"
                      >
                        View
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleCopyLink(ev.slug)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-ink/25 px-3 py-2 text-xs font-semibold text-ink hover:border-ink"
                      >
                        <Copy className="h-3 w-3" />
                        {copiedSlug === ev.slug ? 'Copied!' : 'Copy Link'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditEvent(ev)}
                        className="inline-flex items-center gap-1 rounded-full border border-ink/25 px-3 py-2 text-xs font-semibold text-ink hover:border-ink"
                      >
                        <Edit3 className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id, ev.title)}
                        className="inline-flex items-center gap-1 rounded-full border border-ink/15 px-3 py-2 text-xs font-semibold text-muted hover:border-ink hover:text-ink"
                        aria-label="Delete event"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Attendee Table */}
          <section className="lmg-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-ink bg-pinksoft font-semibold text-ink">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Event &amp; Tier</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Pass</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {tickets.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted">
                      No tickets issued yet.
                    </td>
                  </tr>
                ) : (
                  tickets.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3 font-mono font-bold text-ink">{t.ticket_code}</td>
                      <td className="px-4 py-3">
                        <span className="block font-semibold text-ink">{t.attendee_name}</span>
                        <span className="text-[11px] text-muted">
                          {t.attendee_email}
                          {t.attendee_dob ? ` · DOB ${formatDobDisplay(t.attendee_dob)}` : ''}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted">
                        <span className="block font-medium text-ink">{t.event_title}</span>
                        <span>{t.tier_name}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-pinksoft px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-ink">
                          {t.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/tickets/${t.ticket_code}`}
                          className="font-semibold text-pinkbg hover:underline"
                        >
                          QR Pass
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        </>
      )}
    </main>
  );
}
