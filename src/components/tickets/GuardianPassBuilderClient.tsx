'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  getTicketComplianceBadge,
  type AgePolicyPreset,
  type CountryConfig,
} from '@/lib/compliance';
import { calculateAgeOnDate } from '@/lib/format';
import type { GuardianPassRecord, TicketRecord } from '@/lib/types';

interface GuardianPassBuilderClientProps {
  ticket: TicketRecord;
  initialGuardianPass: GuardianPassRecord | null;
  countryConfig: CountryConfig;
  policy: AgePolicyPreset;
  isDemo: boolean;
}

export function GuardianPassBuilderClient({
  ticket,
  initialGuardianPass,
  countryConfig,
  policy,
  isDemo,
}: GuardianPassBuilderClientProps) {
  const isGerman = countryConfig.code === 'DE';
  const maxMinors = ticket.event_max_minors_per_adult || 1;

  const [guardianPass, setGuardianPass] = useState<GuardianPassRecord | null>(
    initialGuardianPass
  );

  const [minorFullName, setMinorFullName] = useState(
    initialGuardianPass?.minor_full_name || ticket.attendee_name || ''
  );
  const [minorDob, setMinorDob] = useState(
    initialGuardianPass?.minor_dob || ticket.attendee_dob || ''
  );
  const [minorAddress, setMinorAddress] = useState(initialGuardianPass?.minor_address || '');

  const [parentFullName, setParentFullName] = useState(
    initialGuardianPass?.parent_full_name || ''
  );
  const [parentPhone, setParentPhone] = useState(initialGuardianPass?.parent_phone || '');
  const [parentEmail, setParentEmail] = useState(initialGuardianPass?.parent_email || '');
  const [parentAddress, setParentAddress] = useState(initialGuardianPass?.parent_address || '');

  const [companionFullName, setCompanionFullName] = useState(
    initialGuardianPass?.companion_full_name || ''
  );
  const [companionDob, setCompanionDob] = useState(initialGuardianPass?.companion_dob || '');
  const [companionEmail, setCompanionEmail] = useState(
    initialGuardianPass?.companion_email || ''
  );
  const [companionTicketQuery, setCompanionTicketQuery] = useState(
    initialGuardianPass?.companion_ticket_code || initialGuardianPass?.companion_email || ''
  );

  const [saving, setSaving] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const minorAge = calculateAgeOnDate(minorDob, ticket.event_date);
  const badge = getTicketComplianceBadge({
    countryCode: countryConfig.code,
    agePolicyCode: policy.code,
    minAge: policy.minAge,
    curfewTime: ticket.event_curfew_time,
    isMinorTicket: true,
    requiresGuardianPass: true,
    attendeeAgeOnEventDate: minorAge,
    guardianPass,
  });

  const confirmLink =
    guardianPass?.parent_confirmation_token && typeof window !== 'undefined'
      ? `${window.location.origin}/guardian-confirm/${guardianPass.parent_confirmation_token}`
      : guardianPass?.parent_confirmation_token
        ? `/guardian-confirm/${guardianPass.parent_confirmation_token}`
        : null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch(
        `/api/tickets/${encodeURIComponent(ticket.ticket_code)}/guardian-pass`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            minorFullName: minorFullName.trim(),
            minorDob,
            minorAddress: minorAddress.trim(),
            parentFullName: parentFullName.trim(),
            parentPhone: parentPhone.trim(),
            parentEmail: parentEmail.trim(),
            parentAddress: parentAddress.trim(),
            companionFullName: companionFullName.trim(),
            companionDob,
            companionEmail: companionEmail.trim(),
            companionTicketQuery: companionTicketQuery.trim(),
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save Digital Guardian Pass.');
      }

      setGuardianPass(data.guardianPass);
      setSuccessMsg(
        isGerman
          ? 'Muttizettel gespeichert & Begleitperson-Ticket verknüpft. Jetzt PDF herunterladen und unterschreiben.'
          : 'Digital Guardian Pass saved & adult companion ticket linked. Download and sign your PDF below.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!guardianPass) return;
    setDownloadingPdf(true);
    setError(null);
    try {
      if (!isDemo) {
        window.location.href = `/api/tickets/${encodeURIComponent(
          ticket.ticket_code
        )}/guardian-pass/pdf`;
        return;
      }

      // In demo preview mode, POST the live state to generate an authentic localized PDF download
      const res = await fetch(
        `/api/tickets/${encodeURIComponent(ticket.ticket_code)}/guardian-pass/pdf`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ guardianPass }),
        }
      );
      if (!res.ok) throw new Error('Could not generate PDF.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = isGerman
        ? `lemon-muttizettel-${ticket.ticket_code}.pdf`
        : `lemon-guardian-pass-${ticket.ticket_code}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleCopyParentLink = () => {
    if (!confirmLink) return;
    navigator.clipboard?.writeText(confirmLink).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/tickets/${encodeURIComponent(ticket.ticket_code)}`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-white hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Ticket Pass ({ticket.ticket_code})
        </Link>

        <span className="rounded-full border-2 border-ink bg-white px-3 py-1 font-mono text-[11px] font-bold uppercase text-ink">
          {countryConfig.shortLabel} · {policy.shortBadge}
        </span>
      </div>

      {/* Header & Live Badge Card */}
      <section className="lmg-card space-y-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-bold uppercase text-pinkbg">
              {isGerman
                ? '§ 1 Abs. 1 Nr. 4 / § 5 JuSchG · Erziehungsbeauftragung'
                : `Universal Digital Guardian Pass · ${countryConfig.label}`}
            </p>
            <h1 className="mt-1 font-sans text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {isGerman
                ? 'Digital Muttizettel Builder'
                : 'Parental Consent & Guardian Companion Pass'}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {ticket.event_title} · {ticket.venue_name}, {ticket.city}
            </p>
          </div>
          <span className="rounded-full bg-ink px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase text-white">
            {badge.badge}
          </span>
        </div>

        {/* Strict Privacy Safeguard Banner (Zero ID Photo Uploads) */}
        <div className="flex items-start gap-3 rounded-xl border-2 border-ink bg-pinksoft p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-ink" />
          <div className="text-xs leading-relaxed text-ink">
            <p className="font-bold">
              {isGerman
                ? 'Datenschutz-Schutz: Keine Ausweisfotos hochladen'
                : 'Privacy Safeguard: Do Not Upload ID Card Photos'}
            </p>
            <p className="mt-0.5">
              {isGerman
                ? 'Lemon Music Group speichert bewusst keine Ausweis-Scans auf dem Server. Bitte am Einlass vorzeigen: (1) das generierte & unterschriebene Muttizettel-PDF, (2) Original-Ausweise der minderjährigen & volljährigen Person, (3) Ausweiskopie eines Elternteils gemäß Hausrecht.'
                : 'Lemon Music Group never stores raw ID card photos on our servers. Present your signed PDF, physical government photo IDs for both attendees, and parent verification directly at venue entry per local law and venue policy.'}
            </p>
          </div>
        </div>

        {guardianPass && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-white p-4">
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 font-sans text-sm font-bold text-ink">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Linked Companion: {guardianPass.companion_full_name} (
                {guardianPass.companion_ticket_code})
              </p>
              <p className="font-mono text-[11px] text-muted">
                Parent status:{' '}
                {guardianPass.parent_confirmed_at
                  ? `Digitally confirmed (${new Date(guardianPass.parent_confirmed_at).toLocaleDateString('en-US')})`
                  : 'Optional digital link ready · Handwritten signature required on PDF'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {confirmLink && (
                <button
                  type="button"
                  onClick={handleCopyParentLink}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-pinksoft"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedLink ? 'Parent Link Copied!' : 'Copy Parent Confirm Link'}
                </button>
              )}
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-5 py-2 text-xs font-semibold text-white hover:bg-ink disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {downloadingPdf
                  ? 'Generating PDF...'
                  : isGerman
                    ? 'Download Muttizettel PDF'
                    : 'Download Guardian Pass PDF'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Localized 3-Section Builder Form */}
      <form onSubmit={handleSave} className="lmg-card space-y-6 p-6 sm:p-8">
        {/* 1. Minor Details */}
        <div className="space-y-3">
          <h2 className="flex items-center gap-2 font-sans text-base font-bold text-ink">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-pinksoft font-mono text-xs font-bold text-ink">
              1
            </span>
            {isGerman ? 'Minderjährige Person (Minor Attendee)' : 'Minor Attendee Details'}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Full Legal Name</label>
              <input
                type="text"
                required
                value={minorFullName}
                onChange={(e) => setMinorFullName(e.target.value)}
                placeholder="Exact name as on ID"
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Date of Birth</label>
              <input
                type="date"
                required
                value={minorDob}
                onChange={(e) => setMinorDob(e.target.value)}
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {isGerman ? 'Wohnanschrift (Street, ZIP, City)' : 'Residential Address'}
            </label>
            <input
              type="text"
              required
              value={minorAddress}
              onChange={(e) => setMinorAddress(e.target.value)}
              placeholder="Street, postal code, city"
              className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
            />
          </div>
        </div>

        {/* 2. Parent / Legal Guardian */}
        <div className="space-y-3 border-t border-ink/15 pt-5">
          <h2 className="flex items-center gap-2 font-sans text-base font-bold text-ink">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-pinksoft font-mono text-xs font-bold text-ink">
              2
            </span>
            {isGerman
              ? 'Personensorgeberechtigte Person (Parent / Legal Guardian)'
              : 'Parent / Legal Guardian Details'}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Parent Full Name</label>
              <input
                type="text"
                required
                value={parentFullName}
                onChange={(e) => setParentFullName(e.target.value)}
                placeholder="Parent or legal guardian name"
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Emergency Phone (Reachable During Event)
              </label>
              <input
                type="tel"
                required
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                placeholder="+49 170 ..."
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Parent Email (Optional)
              </label>
              <input
                type="email"
                value={parentEmail}
                onChange={(e) => setParentEmail(e.target.value)}
                placeholder="parent@example.com"
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Parent Address</label>
              <input
                type="text"
                required
                value={parentAddress}
                onChange={(e) => setParentAddress(e.target.value)}
                placeholder="Street, postal code, city"
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 3. Designated Adult Companion + Ticket Linking */}
        <div className="space-y-3 border-t border-ink/15 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-sans text-base font-bold text-ink">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-pinksoft font-mono text-xs font-bold text-ink">
                3
              </span>
              {isGerman
                ? `Erziehungsbeauftragte Begleitperson (${policy.adultAge}+)`
                : `Designated Adult Companion (${policy.adultAge}+)`}
            </h2>
            <span className="rounded-full bg-pinksoft px-2.5 py-0.5 font-mono text-[10px] font-bold text-ink">
              Max {maxMinors} minor{maxMinors > 1 ? 's' : ''} / adult
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Companion Legal Name
              </label>
              <input
                type="text"
                required
                value={companionFullName}
                onChange={(e) => setCompanionFullName(e.target.value)}
                placeholder={`Full name (${policy.adultAge}+)`}
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Companion Date of Birth ({policy.adultAge}+ required)
              </label>
              <input
                type="date"
                required
                value={companionDob}
                onChange={(e) => setCompanionDob(e.target.value)}
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Companion Ticket Code or Ticket Email (Same Event)
              </label>
              <input
                type="text"
                required
                value={companionTicketQuery}
                onChange={(e) => setCompanionTicketQuery(e.target.value)}
                placeholder="LMG-XXXX-XXXX or companion@email.com"
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 font-mono text-xs text-ink focus:border-pinkbg focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Companion Email (Optional)
              </label>
              <input
                type="email"
                value={companionEmail}
                onChange={(e) => setCompanionEmail(e.target.value)}
                placeholder="companion@example.com"
                className="w-full rounded-xl border-2 border-ink/20 px-3.5 py-2.5 text-sm text-ink focus:border-pinkbg focus:outline-none"
              />
            </div>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-muted">
            <UserCheck className="h-3.5 w-3.5 shrink-0 text-pinkbg" />
            The door scanner links both tickets so security can verify the adult companion&apos;s
            check-in status in real time.
          </p>
        </div>

        {error && (
          <p className="rounded-xl border border-ink bg-pinksoft px-4 py-3 text-xs font-semibold text-ink">
            {error}
          </p>
        )}
        {successMsg && (
          <p className="rounded-xl border border-emerald-700 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
            {successMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-ink px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-pinkbg disabled:opacity-60"
          >
            <FileCheck2 className="h-4 w-4" />
            {saving
              ? 'Linking & Saving...'
              : guardianPass
                ? isGerman
                  ? 'Update Muttizettel'
                  : 'Update Guardian Pass'
                : isGerman
                  ? 'Save & Link Muttizettel'
                  : 'Save & Link Guardian Pass'}
          </button>

          {guardianPass && (
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-ink disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {isGerman ? 'Download Muttizettel PDF' : 'Download Guardian Pass PDF'}
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
