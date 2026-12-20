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
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Sparkles,
} from 'lucide-react';
import {
  AGE_POLICIES_BY_COUNTRY,
  COUNTRY_OPTIONS,
  getAgePolicy,
  getCountryConfig,
  getDefaultPolicyForCountry,
  type EventCountryCode,
} from '@/lib/compliance';
import { createClient } from '@/lib/supabase/client';
import { formatDobDisplay, formatMoney, slugifyEventTitle } from '@/lib/format';
import {
  calculatePerTicketPlatformFeeCents,
  calculateTotalPaidCapacity,
  formatFeeMoney,
  getCapacityFeeSummary,
} from '@/lib/pricing';
import type {
  DistributionApplicationRecord,
  EventDrop,
  FreeTicketCodeRecord,
  Profile,
  StudioInquiryRecord,
  TicketRecord,
} from '@/lib/types';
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
  initialApplications?: DistributionApplicationRecord[];
  initialFreeCodes?: FreeTicketCodeRecord[];
  isAdmin: boolean;
  isDemo: boolean;
  stripeMode: 'live' | 'test' | 'unconfigured';
}

function generateRandomFreeCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `FREE-${suffix}`;
}

export function OrganizerDashboardClient({
  profile: initialProfile,
  initialEvents,
  initialTickets,
  initialInquiries,
  initialApplications = [],
  initialFreeCodes = [],
  isAdmin,
  isDemo,
  stripeMode,
}: OrganizerDashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setMode } = useSystem();

  const [activeTab, setActiveTab] = useState<'events' | 'inquiries' | 'roster'>('events');
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [events, setEvents] = useState<EventDrop[]>(initialEvents);
  const [tickets] = useState<TicketRecord[]>(initialTickets);
  const [inquiries, setInquiries] = useState<StudioInquiryRecord[]>(initialInquiries);
  const [applications, setApplications] =
    useState<DistributionApplicationRecord[]>(initialApplications);
  const [freeCodes, setFreeCodes] = useState<FreeTicketCodeRecord[]>(initialFreeCodes);
  const [activeCodeEventId, setActiveCodeEventId] = useState<string | null>(null);
  const [newCardCode, setNewCardCode] = useState('');
  const [newCardCodeQty, setNewCardCodeQty] = useState('10');
  const [savingFreeCode, setSavingFreeCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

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
  const [city, setCity] = useState('New York');
  const [countryCode, setCountryCode] = useState<EventCountryCode>('US');
  const [country, setCountry] = useState('United States');
  const [currency, setCurrency] = useState<'USD' | 'GBP'>('USD');
  const [agePolicyCode, setAgePolicyCode] = useState<string>('us_21_only');
  const [maxMinorsPerAdult, setMaxMinorsPerAdult] = useState<number>(1);
  const [refundPolicySummary, setRefundPolicySummary] = useState<string>('');
  const [passFeesToBuyer, setPassFeesToBuyer] = useState<boolean>(true);
  const [includeFreeTickets, setIncludeFreeTickets] = useState<boolean>(false);
  const [freeTicketsQuantity, setFreeTicketsQuantity] = useState<string>('10');
  const [freeTicketsCode, setFreeTicketsCode] = useState<string>('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [tiers, setTiers] = useState<TierDraft[]>([
    {
      name: 'General Admission',
      description: 'Standard QR entry.',
      priceAmount: searchParams.get('price') || '20',
      quantityTotal: '80',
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
          setProfile((prev) => ({
            ...prev,
            stripe_account_id: data.accountId || prev.stripe_account_id,
            stripe_onboarding_complete: Boolean(data.onboardingComplete),
            stripe_charges_enabled: Boolean(data.chargesEnabled),
            stripe_payouts_enabled: Boolean(data.payoutsEnabled),
          }));
          if (data.onboardingComplete && data.chargesEnabled && data.payoutsEnabled) {
            setStatusMessage(
              'Stripe Express verified. Charges and direct payouts are now active.'
            );
          } else {
            setStatusMessage(
              'Stripe Express onboarding started — finish identity & bank verification to enable paid tickets.'
            );
          }
        })
        .catch(() => {});
    }
  }, [searchParams, isDemo]);

  const connectFullyActive = Boolean(
    profile.stripe_account_id &&
      profile.stripe_charges_enabled &&
      profile.stripe_payouts_enabled
  );

  const selectedCountryConfig = getCountryConfig(countryCode);
  const availableAgePolicies = AGE_POLICIES_BY_COUNTRY[countryCode];
  const selectedPolicy = getAgePolicy(countryCode, agePolicyCode);
  const hasPaidDraftTier = tiers.some((t) => (Number.parseFloat(t.priceAmount) || 0) > 0);
  const draftPaidCapacity = calculateTotalPaidCapacity(
    tiers.map((t) => ({
      price_cents: Math.max(0, Math.round((Number.parseFloat(t.priceAmount) || 0) * 100)),
      quantity_total: Math.max(0, Number.parseInt(t.quantityTotal, 10) || 0),
    }))
  );
  const draftFeeSummary = getCapacityFeeSummary(draftPaidCapacity);
  const firstPaidTierCents =
    tiers
      .map((t) => Math.max(0, Math.round((Number.parseFloat(t.priceAmount) || 0) * 100)))
      .find((p) => p > 0) || 0;
  const samplePerTicketFeeCents = calculatePerTicketPlatformFeeCents({
    unitPriceCents: firstPaidTierCents,
    totalPaidCapacity: draftPaidCapacity,
  });
  const blockedByConnectGate = !isAdmin && !isDemo && hasPaidDraftTier && !connectFullyActive;

  const handleCountryCodeChange = (nextCode: EventCountryCode) => {
    setCountryCode(nextCode);
    const cfg = getCountryConfig(nextCode);
    const defaultPolicy = getDefaultPolicyForCountry(nextCode);
    setCountry(cfg.defaultCountryName);
    setCurrency(cfg.defaultCurrency);
    setAgePolicyCode(defaultPolicy.code);
  };

  const totalTicketsSold = events.reduce(
    (sum, ev) => sum + ev.ticket_tiers.reduce((tSum, t) => tSum + t.quantity_sold, 0),
    0
  );
  const grossRevenueCents = events.reduce(
    (sum, ev) =>
      sum + ev.ticket_tiers.reduce((tSum, t) => tSum + t.quantity_sold * t.price_cents, 0),
    0
  );
  const displayCurrency = events[0]?.currency || 'USD';
  const estimatedFeesCents = events.reduce((sum, ev) => {
    if (ev.pass_fees_to_buyer !== false) return sum;
    const evPaidCapacity = calculateTotalPaidCapacity(ev.ticket_tiers);
    return (
      sum +
      ev.ticket_tiers.reduce(
        (tSum, t) =>
          tSum +
          t.quantity_sold *
            calculatePerTicketPlatformFeeCents({
              unitPriceCents: t.price_cents,
              totalPaidCapacity: evPaidCapacity,
            }),
        0
      )
    );
  }, 0);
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
          stripe_charges_enabled: true,
          stripe_payouts_enabled: true,
        }));
        setStatusMessage('Demo Mode: Stripe Express simulated (Charges & Payouts active).');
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
    setCountryCode(ev.country_code || 'US');
    setCountry(ev.country);
    setCurrency(ev.currency === 'GBP' ? 'GBP' : 'USD');
    const resolvedPolicy = getAgePolicy(ev.country_code, ev.age_policy_code, ev.min_age);
    setAgePolicyCode(resolvedPolicy.code);
    setMaxMinorsPerAdult(ev.max_minors_per_adult || 1);
    setRefundPolicySummary(ev.refund_policy_summary || '');
    setPassFeesToBuyer(ev.pass_fees_to_buyer !== false);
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
    setCountryCode('US');
    setCountry('United States');
    setCurrency('USD');
    setAgePolicyCode('us_21_only');
    setMaxMinorsPerAdult(1);
    setRefundPolicySummary('');
    setPassFeesToBuyer(true);
    setIncludeFreeTickets(false);
    setFreeTicketsQuantity('10');
    setFreeTicketsCode('');
    setTiers([
      {
        name: 'General Admission',
        description: 'Standard QR entry.',
        priceAmount: '20',
        quantityTotal: '80',
      },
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
    if (blockedByConnectGate) {
      setStatusMessage(
        'Connect and verify Stripe Express (charges & payouts active) before publishing paid events.'
      );
      return;
    }

    setSavingEvent(true);
    setStatusMessage(null);

    const parsedFreeQty = Math.max(1, Number.parseInt(freeTicketsQuantity, 10) || 10);
    const cleanedFreeCode = freeTicketsCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');

    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      description: description.trim() || 'Official Lemon Music Group Event.',
      event_date: new Date(`${eventDate}T21:00:00.000Z`).toISOString(),
      doors_time: doorsTime.trim() || null,
      venue_name: venueName.trim(),
      city: city.trim(),
      country: country.trim() || selectedCountryConfig.defaultCountryName,
      country_code: countryCode,
      age_policy_code: selectedPolicy.code,
      guardian_pass_enabled: selectedPolicy.allowMinorWithGuardian,
      max_minors_per_adult: maxMinorsPerAdult,
      curfew_time: selectedPolicy.curfewTime,
      refund_policy_summary: refundPolicySummary.trim() || null,
      pass_fees_to_buyer: passFeesToBuyer,
      currency,
      min_age: selectedPolicy.minAge,
      cover_image_url: coverImageUrl.trim() || null,
      tiers: tiers.map((t, idx) => ({
        id: t.id,
        name: t.name.trim() || `Tier ${idx + 1}`,
        description: t.description.trim() || null,
        price_cents: Math.max(0, Math.round((Number.parseFloat(t.priceAmount) || 0) * 100)),
        quantity_total: Math.max(1, Number.parseInt(t.quantityTotal, 10) || 50),
        sort_order: idx,
      })),
      ...(!editingEventId && includeFreeTickets
        ? {
            free_tickets: {
              enabled: true,
              quantity: parsedFreeQty,
              code: cleanedFreeCode || '',
            },
          }
        : {}),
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
          country_code: payload.country_code,
          age_policy_code: payload.age_policy_code,
          guardian_pass_enabled: payload.guardian_pass_enabled,
          max_minors_per_adult: payload.max_minors_per_adult,
          curfew_time: payload.curfew_time,
          refund_policy_summary: payload.refund_policy_summary,
          pass_fees_to_buyer: payload.pass_fees_to_buyer,
          cover_image_url: payload.cover_image_url,
          currency: payload.currency,
          min_age: payload.min_age,
          status: 'published',
          featured: false,
          ticket_tiers: [
            ...payload.tiers.map((t, idx) => ({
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
            ...(!editingEventId && includeFreeTickets && !cleanedFreeCode
              ? [
                  {
                    id: `demo-free-tier-${Date.now()}`,
                    event_id: newId,
                    name: 'Free Guestlist',
                    description: 'Complimentary free admission.',
                    price_cents: 0,
                    quantity_total: parsedFreeQty,
                    quantity_sold: 0,
                    sort_order: payload.tiers.length,
                    is_active: true,
                  },
                ]
              : []),
          ],
        };
        if (!editingEventId && includeFreeTickets && cleanedFreeCode) {
          setFreeCodes((prev) => [
            {
              id: `demo-code-${Date.now()}`,
              event_id: newId,
              code: cleanedFreeCode,
              percent_off: 100,
              max_redemptions: parsedFreeQty,
              times_redeemed: 0,
              is_active: true,
              created_at: new Date().toISOString(),
            },
            ...prev,
          ]);
        }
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
        if (data.freeCode) {
          setFreeCodes((prev) => [data.freeCode, ...prev]);
          setStatusMessage(
            `Event published live! Free ticket code "${data.freeCode.code}" (${data.freeCode.max_redemptions} free tickets) is active.`
          );
        } else {
          setStatusMessage('Event published live!');
        }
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

  const handleUpdateApplicationStatus = async (
    id: string,
    status: DistributionApplicationRecord['status']
  ) => {
    const res = await fetch(`/api/distribution/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setApplications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
    }
  };

  const handleCreateEventFreeCode = async (eventId: string) => {
    const cleaned = newCardCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const qty = Math.max(1, Number.parseInt(newCardCodeQty, 10) || 1);
    if (cleaned.length < 3) {
      setStatusMessage('Enter a free ticket code with at least 3 letters/numbers.');
      return;
    }

    setSavingFreeCode(true);
    setStatusMessage(null);
    try {
      if (isDemo) {
        setFreeCodes((prev) => [
          {
            id: `demo-code-${Date.now()}`,
            event_id: eventId,
            code: cleaned,
            percent_off: 100,
            max_redemptions: qty,
            times_redeemed: 0,
            is_active: true,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        setNewCardCode('');
        setNewCardCodeQty('10');
        setActiveCodeEventId(null);
        setStatusMessage(`Free ticket code "${cleaned}" created for ${qty} free tickets.`);
        return;
      }

      const res = await fetch(`/api/events/${eventId}/free-codes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: cleaned, maxRedemptions: qty }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create free ticket code.');
      setFreeCodes((prev) => [data.freeCode, ...prev]);
      setNewCardCode('');
      setNewCardCodeQty('10');
      setActiveCodeEventId(null);
      setStatusMessage(`Free ticket code "${data.freeCode.code}" created for ${qty} free tickets.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Could not create free code.');
    } finally {
      setSavingFreeCode(false);
    }
  };

  const handleDeleteEventFreeCode = async (eventId: string, codeId: string, codeLabel: string) => {
    if (isDemo) {
      setFreeCodes((prev) => prev.filter((c) => c.id !== codeId));
      return;
    }
    const res = await fetch(
      `/api/events/${eventId}/free-codes?codeId=${encodeURIComponent(codeId)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      setFreeCodes((prev) => prev.filter((c) => c.id !== codeId));
      setStatusMessage(`Removed free ticket code "${codeLabel}".`);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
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
              <button
                type="button"
                onClick={() => setActiveTab('roster')}
                className={`rounded-full px-3.5 py-1.5 ${
                  activeTab === 'roster' ? 'bg-ink text-white' : 'text-ink'
                }`}
              >
                A&amp;R Roster ({applications.length})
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

      {activeTab === 'roster' ? (
        <section className="space-y-4">
          {applications.length === 0 ? (
            <div className="lmg-card p-10 text-center text-sm text-muted">
              No distribution / roster track submissions yet.
            </div>
          ) : (
            applications.map((app) => (
              <div key={app.id} className="lmg-card space-y-3 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-sans text-lg font-bold text-ink">{app.artist_name}</h2>
                      <span className="rounded-full bg-pinksoft px-2.5 py-0.5 text-xs font-semibold text-ink">
                        {app.deal_type}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-muted">
                      {app.email} · {new Date(app.created_at).toLocaleDateString('en-US')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={app.status}
                      onChange={(e) =>
                        handleUpdateApplicationStatus(
                          app.id,
                          e.target.value as DistributionApplicationRecord['status']
                        )
                      }
                      className="rounded-full border-2 border-ink bg-white px-3 py-1 text-xs font-semibold text-ink"
                    >
                      <option value="new">New</option>
                      <option value="reviewing">Reviewing</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="declined">Declined</option>
                    </select>
                    <a
                      href={`mailto:${app.email}?subject=${encodeURIComponent(`Lemon Music Group A&R — ${app.artist_name}`)}`}
                      className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-pinkbg px-3.5 py-1 text-xs font-semibold text-white hover:bg-ink"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Reply
                    </a>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-ink">{app.pitch}</p>

                <div className="flex flex-wrap gap-3 pt-1 font-mono text-xs">
                  <a
                    href={app.track_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-ink px-3.5 py-1.5 font-semibold text-white hover:bg-pinkbg"
                  >
                    Listen to Track
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={app.profile_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-white px-3.5 py-1.5 font-semibold text-ink hover:bg-pinksoft"
                  >
                    Artist Profile
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))
          )}
        </section>
      ) : activeTab === 'inquiries' ? (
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
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-sans text-lg font-bold text-ink">{inq.name}</h2>
                      <span className="rounded-full bg-pinksoft px-2.5 py-0.5 text-xs font-semibold text-ink">
                        {inq.identity_type}
                      </span>
                      {inq.bottleneck && (
                        <span className="rounded-full border border-ink/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ink">
                          {inq.bottleneck}
                        </span>
                      )}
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
          {/* Stripe Connect Express Compliance Gate Banner */}
          <section className="lmg-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-pinksoft p-2.5 text-pinkbg">
                {stripeMode === 'live' && (isAdmin || connectFullyActive) ? (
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
                        Live Stripe Active — Platform Admin &amp; Connect Enforced
                      </p>
                      <p className="text-xs text-muted">
                        Official Lemon Music Group drops settle directly to your live Stripe
                        account. Third-party organizers must verify Stripe Express (charges +
                        payouts enabled) before publishing paid events.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-sans text-sm font-bold text-ink">
                        Stripe Live Keys Status: {stripeMode.toUpperCase()}
                      </p>
                      <p className="text-xs text-muted">
                        Configure <code className="font-mono font-semibold">STRIPE_LIVE_SECRET_KEY</code>{' '}
                        in production for live settlements.
                      </p>
                    </>
                  )
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-sans text-sm font-bold text-ink">
                        {connectFullyActive
                          ? 'Stripe Express Active — Paid Events Unlocked'
                          : 'Stripe Express Required for Paid Events'}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                          profile.stripe_charges_enabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-pinksoft text-ink'
                        }`}
                      >
                        Charges: {profile.stripe_charges_enabled ? 'Active' : 'Pending'}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                          profile.stripe_payouts_enabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-pinksoft text-ink'
                        }`}
                      >
                        Payouts: {profile.stripe_payouts_enabled ? 'Active' : 'Pending'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      Ticket funds settle directly into your bank account in 2–7 days via Stripe
                      Connect Express (never pooled on the platform). Free ($0) events can publish
                      anytime.
                    </p>
                  </>
                )}
              </div>
            </div>

            {isAdmin ? (
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="https://dashboard.stripe.com/connect/accounts/overview"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-pinksoft"
                >
                  Connect Accounts
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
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
                  : connectFullyActive
                    ? 'Stripe Express Dashboard'
                    : 'Verify Stripe Express'}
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

              <form onSubmit={handleSaveEvent} className="mt-5 space-y-5">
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

                {/* Regional Compliance & Age Policy Module */}
                <div className="rounded-2xl border-2 border-ink bg-pinksoft/55 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 font-sans text-sm font-bold text-ink">
                      <ShieldCheck className="h-4 w-4 text-pinkbg" />
                      Country / Region &amp; Age Policy Compliance
                    </p>
                    <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-white">
                      {selectedPolicy.shortBadge}
                    </span>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <label className="mb-1 block font-mono text-[11px] font-semibold uppercase text-ink">
                        Event Jurisdiction
                      </label>
                      <select
                        value={countryCode}
                        onChange={(e) =>
                          handleCountryCodeChange(e.target.value as EventCountryCode)
                        }
                        aria-label="Event jurisdiction"
                        className="w-full rounded-xl border-2 border-ink/25 bg-white px-3 py-2.5 text-sm font-semibold text-ink focus:border-pinkbg focus:outline-none"
                      >
                        {COUNTRY_OPTIONS.map((opt) => (
                          <option key={opt.code} value={opt.code}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-6">
                      <label className="mb-1 block font-mono text-[11px] font-semibold uppercase text-ink">
                        Age &amp; Admission Policy
                      </label>
                      <select
                        value={selectedPolicy.code}
                        onChange={(e) => setAgePolicyCode(e.target.value)}
                        aria-label="Age and admission policy"
                        className="w-full rounded-xl border-2 border-ink/25 bg-white px-3 py-2.5 text-sm font-semibold text-ink focus:border-pinkbg focus:outline-none"
                      >
                        {availableAgePolicies.map((preset) => (
                          <option key={preset.code} value={preset.code}>
                            {preset.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block font-mono text-[11px] font-semibold uppercase text-ink">
                        Currency
                      </label>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value as 'USD' | 'GBP')}
                        aria-label="Ticket currency"
                        className="w-full rounded-xl border-2 border-ink/25 bg-white px-3 py-2.5 text-sm font-semibold text-ink focus:border-pinkbg focus:outline-none"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="GBP">GBP (£)</option>
                      </select>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-ink">
                    {selectedPolicy.description}
                  </p>

                  {selectedPolicy.allowMinorWithGuardian && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/20 bg-white px-3.5 py-2.5">
                      <div>
                        <p className="text-xs font-bold text-ink">
                          {`Digital Guardian Pass Enabled (${selectedPolicy.adultAge}+ Companion Linking)`}
                        </p>
                        <p className="text-[11px] text-muted">
                          Buyers can link an adult companion ticket and export a venue-ready
                          localized PDF without uploading raw ID photos.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="font-mono text-[11px] font-semibold text-ink">
                          Max minors / adult:
                        </label>
                        <select
                          value={maxMinorsPerAdult}
                          onChange={(e) =>
                            setMaxMinorsPerAdult(Number.parseInt(e.target.value, 10) || 1)
                          }
                          aria-label="Max minors per adult companion"
                          className="rounded-lg border-2 border-ink/25 bg-white px-2.5 py-1 font-mono text-xs font-bold text-ink"
                        >
                          <option value={1}>1 minor</option>
                          <option value={2}>2 minors</option>
                        </select>
                      </div>
                    </div>
                  )}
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
                    placeholder="Country display name"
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

                <div className="grid gap-4 sm:grid-cols-2">
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Event description"
                    className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
                  />
                  <textarea
                    rows={3}
                    value={refundPolicySummary}
                    onChange={(e) => setRefundPolicySummary(e.target.value)}
                    placeholder="Organizer refund policy note (optional — shown in checkout legal notice)"
                    className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
                  />
                </div>

                <div className="space-y-3 border-t border-ink/10 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-ink">Ticket Tiers ({currency})</p>
                    <button
                      type="button"
                      onClick={() =>
                        setTiers((prev) => [
                          ...prev,
                          {
                            name: `Tier ${prev.length + 1}`,
                            description: '',
                            priceAmount: '20',
                            quantityTotal: '40',
                          },
                        ])
                      }
                      className="text-xs font-semibold text-pinkbg hover:underline"
                    >
                      + Add Tier
                    </button>
                  </div>

                  {/* Live Capacity-Based Platform Fee Indicator */}
                  <div
                    data-testid="capacity-fee-indicator"
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-ink p-3.5 ${
                      draftFeeSummary.tier === 'volume_2pct' ? 'bg-ink text-white' : 'bg-pinksoft text-ink'
                    }`}
                  >
                    <div>
                      <p className="font-mono text-xs font-bold uppercase tracking-wide">
                        {draftFeeSummary.badgeText}
                      </p>
                      <p
                        className={`mt-0.5 text-xs ${
                          draftFeeSummary.tier === 'volume_2pct' ? 'text-white/85' : 'text-ink/80'
                        }`}
                      >
                        Listed paid capacity: <strong>{draftPaidCapacity} tickets</strong>
                        {firstPaidTierCents > 0
                          ? ` · Platform fee on ${formatMoney(firstPaidTierCents, currency)} ticket: ${formatFeeMoney(samplePerTicketFeeCents, currency)} / ticket${
                              draftFeeSummary.tier === 'volume_2pct' ? ' (2% from ticket #1)' : ''
                            }`
                          : ' · Free tickets are always $0'}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 font-mono text-[11px] font-bold uppercase ${
                        draftFeeSummary.tier === 'volume_2pct'
                          ? 'bg-pinkbg text-white'
                          : 'bg-white text-ink border border-ink'
                      }`}
                    >
                      {draftFeeSummary.tier === 'volume_2pct'
                        ? '2% Rate Active'
                        : draftFeeSummary.tier === 'free'
                          ? 'Free ($0)'
                          : '1–99 Cap Rate'}
                    </span>
                  </div>

                  {tiers.map((tier, idx) => (
                    <div
                      key={idx}
                      className="grid items-end gap-3 rounded-xl bg-pinksoft/50 p-3.5 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-5">
                        <label className="mb-1 block font-mono text-[10px] font-bold uppercase text-ink">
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
                          placeholder="e.g. General Admission"
                          className="w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-xs text-ink"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="mb-1 block font-mono text-[10px] font-bold uppercase text-ink">
                          Price ({currency} {currency === 'GBP' ? '£' : '$'})
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          required
                          aria-label={`Tier ${idx + 1} price`}
                          value={tier.priceAmount}
                          onChange={(e) =>
                            setTiers((prev) =>
                              prev.map((t, i) =>
                                i === idx ? { ...t, priceAmount: e.target.value } : t
                              )
                            )
                          }
                          placeholder="0 = Free"
                          className="w-full rounded-lg border border-ink/20 bg-white px-3 py-2 font-mono text-xs text-ink"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="mb-1 block font-mono text-[10px] font-bold uppercase text-ink">
                          Quantity (Tickets)
                        </label>
                        <input
                          type="number"
                          min="1"
                          required
                          aria-label={`Tier ${idx + 1} quantity`}
                          value={tier.quantityTotal}
                          onChange={(e) =>
                            setTiers((prev) =>
                              prev.map((t, i) =>
                                i === idx ? { ...t, quantityTotal: e.target.value } : t
                              )
                            )
                          }
                          placeholder="e.g. 80"
                          className="w-full rounded-lg border border-ink/20 bg-white px-3 py-2 font-mono text-xs text-ink"
                        />
                      </div>
                      <div className="flex justify-end pb-1 sm:col-span-1">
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

                  {/* Optional Free Tickets & Free Access Code Allocation */}
                  {!editingEventId && (
                    <div className="rounded-xl border-2 border-ink/20 bg-white p-4 space-y-3">
                      <label className="flex cursor-pointer items-start gap-3 text-xs text-ink">
                        <input
                          type="checkbox"
                          checked={includeFreeTickets}
                          onChange={(e) => {
                            setIncludeFreeTickets(e.target.checked);
                            if (e.target.checked && !freeTicketsCode) {
                              setFreeTicketsCode(generateRandomFreeCode());
                            }
                          }}
                          className="mt-0.5 h-4 w-4 accent-pinkbg"
                        />
                        <span>
                          <span className="flex items-center gap-1.5 font-bold text-ink">
                            <Ticket className="h-3.5 w-3.5 text-pinkbg" />
                            Include Free Tickets &amp; Free Access Code (Optional — Always $0 Fee)
                          </span>
                          <span className="mt-0.5 block text-[11px] text-muted">
                            Set how many free tickets to allow and optionally create a code so only
                            invited guests with the code can claim them at $0.
                          </span>
                        </span>
                      </label>

                      {includeFreeTickets && (
                        <div className="grid gap-3 border-t border-ink/10 pt-3 sm:grid-cols-12">
                          <div className="sm:col-span-4">
                            <label className="mb-1 block font-mono text-[10px] font-bold uppercase text-ink">
                              Free Tickets Quantity
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="10000"
                              required={includeFreeTickets}
                              value={freeTicketsQuantity}
                              onChange={(e) => setFreeTicketsQuantity(e.target.value)}
                              placeholder="e.g. 15"
                              className="w-full rounded-lg border border-ink/25 bg-white px-3 py-2 font-mono text-xs text-ink"
                            />
                          </div>

                          <div className="sm:col-span-8">
                            <label className="mb-1 block font-mono text-[10px] font-bold uppercase text-ink">
                              Free Ticket Code (Leave blank for open public free tier)
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={freeTicketsCode}
                                onChange={(e) =>
                                  setFreeTicketsCode(
                                    e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '')
                                  )
                                }
                                placeholder="e.g. FREE-VIP2026"
                                maxLength={32}
                                className="flex-1 rounded-lg border border-ink/25 bg-white px-3 py-2 font-mono text-xs uppercase text-ink"
                              />
                              <button
                                type="button"
                                onClick={() => setFreeTicketsCode(generateRandomFreeCode())}
                                className="inline-flex items-center gap-1 rounded-lg border-2 border-ink bg-pinksoft px-3 py-2 text-xs font-semibold text-ink hover:bg-ink hover:text-white"
                              >
                                <Sparkles className="h-3.5 w-3.5" />
                                Generate
                              </button>
                            </div>
                          </div>

                          <p className="text-[11px] text-muted sm:col-span-12">
                            {freeTicketsCode.trim()
                              ? `Code "${freeTicketsCode.trim().toUpperCase()}" will unlock up to ${freeTicketsQuantity || '1'} free ($0) tickets at checkout.`
                              : `Creates a public "Free Guestlist" ($0) tier with ${freeTicketsQuantity || '1'} free tickets.`}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Pass Fees to Buyer Toggle (default ON) */}
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-ink/20 bg-white p-3.5 text-xs text-ink hover:border-ink">
                    <input
                      type="checkbox"
                      checked={passFeesToBuyer}
                      onChange={(e) => setPassFeesToBuyer(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-pinkbg"
                    />
                    <span>
                      <span className="block font-bold text-ink">
                        Pass platform &amp; payment fees to ticket buyer ($0 cost to organizer)
                      </span>
                      <span className="mt-0.5 block text-[11px] text-muted">
                        {passFeesToBuyer
                          ? 'Enabled: Buyer sees an itemized Service Fee at checkout and you keep 100% of face value.'
                          : 'Disabled: Buyer sees "No extra fees" at checkout and platform fees are deducted from your payout.'}
                      </span>
                    </span>
                  </label>
                </div>

                {blockedByConnectGate && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-ink bg-pinksoft p-4">
                    <div className="flex items-start gap-2.5">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
                      <p className="text-xs font-semibold text-ink">
                        Paid events require active Stripe Express verification (charges &amp;
                        payouts enabled). Connect Stripe Express or set all tiers to 0 for a free
                        event.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleConnectStripe}
                      disabled={connectingStripe}
                      className="rounded-full border-2 border-ink bg-ink px-4 py-1.5 text-xs font-semibold text-white hover:bg-pinkbg"
                    >
                      Verify Stripe Express
                    </button>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={savingEvent || blockedByConnectGate}
                    className="rounded-full border-2 border-ink bg-pinkbg px-6 py-2.5 text-sm font-semibold text-white hover:bg-ink disabled:opacity-50"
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
                const evPolicy = getAgePolicy(ev.country_code, ev.age_policy_code, ev.min_age);

                return (
                  <div key={ev.id} className="lmg-card flex flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-pinksoft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ink">
                          {ev.city} · {new Date(ev.event_date).toLocaleDateString('en-US')}
                        </span>
                        <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                          {evPolicy.shortBadge}
                        </span>
                        {ev.guardian_pass_enabled && (
                          <span className="rounded-full border border-ink/25 bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink">
                            Guardian Pass
                          </span>
                        )}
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

                      {/* Event Free Ticket Codes Manager */}
                      {(() => {
                        const evCodes = freeCodes.filter((c) => c.event_id === ev.id);
                        const isAddingCode = activeCodeEventId === ev.id;
                        return (
                          <div className="mt-4 space-y-2 rounded-xl border border-ink/15 bg-pinksoft/35 p-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] font-bold uppercase text-ink">
                                Free Ticket Codes ({evCodes.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isAddingCode) {
                                    setActiveCodeEventId(null);
                                  } else {
                                    setActiveCodeEventId(ev.id);
                                    setNewCardCode(generateRandomFreeCode());
                                    setNewCardCodeQty('10');
                                  }
                                }}
                                className="text-[11px] font-semibold text-pinkbg hover:underline"
                              >
                                {isAddingCode ? 'Close' : '+ Free Ticket Code'}
                              </button>
                            </div>

                            {evCodes.length > 0 && (
                              <div className="space-y-1.5">
                                {evCodes.map((fc) => (
                                  <div
                                    key={fc.id}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/15 bg-white px-2.5 py-1.5 text-xs"
                                  >
                                    <div className="flex items-center gap-2 font-mono">
                                      <span className="font-bold text-ink">{fc.code}</span>
                                      <span className="text-[10px] text-muted">
                                        {fc.times_redeemed}/{fc.max_redemptions} free claimed
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleCopyCode(fc.code)}
                                        className="rounded border border-ink/20 px-2 py-0.5 text-[10px] font-semibold text-ink hover:bg-pinksoft"
                                      >
                                        {copiedCode === fc.code ? 'Copied' : 'Copy'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDeleteEventFreeCode(ev.id, fc.id, fc.code)
                                        }
                                        className="p-0.5 text-muted hover:text-ink"
                                        aria-label={`Delete free code ${fc.code}`}
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {isAddingCode && (
                              <div className="grid gap-2 pt-1 sm:grid-cols-12">
                                <div className="sm:col-span-5">
                                  <label className="mb-0.5 block font-mono text-[9px] font-bold uppercase text-muted">
                                    Code
                                  </label>
                                  <input
                                    type="text"
                                    value={newCardCode}
                                    onChange={(e) =>
                                      setNewCardCode(
                                        e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '')
                                      )
                                    }
                                    placeholder="FREE-VIP"
                                    className="w-full rounded-lg border border-ink/25 bg-white px-2.5 py-1.5 font-mono text-xs uppercase text-ink"
                                  />
                                </div>
                                <div className="sm:col-span-3">
                                  <label className="mb-0.5 block font-mono text-[9px] font-bold uppercase text-muted">
                                    Free Qty
                                  </label>
                                  <input
                                    type="number"
                                    min="1"
                                    max="10000"
                                    value={newCardCodeQty}
                                    onChange={(e) => setNewCardCodeQty(e.target.value)}
                                    className="w-full rounded-lg border border-ink/25 bg-white px-2.5 py-1.5 font-mono text-xs text-ink"
                                  />
                                </div>
                                <div className="flex items-end sm:col-span-4">
                                  <button
                                    type="button"
                                    disabled={savingFreeCode}
                                    onClick={() => handleCreateEventFreeCode(ev.id)}
                                    className="w-full rounded-lg border-2 border-ink bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-pinkbg disabled:opacity-50"
                                  >
                                    {savingFreeCode ? 'Saving...' : 'Create Code'}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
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
                        {(t.is_minor_ticket || t.guardian_pass) && (
                          <span className="mt-1 inline-block rounded-full bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                            {t.guardian_pass
                              ? `U18 · Guardian: ${t.guardian_pass.companion_full_name}`
                              : 'U18 · Guardian Pending'}
                          </span>
                        )}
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
