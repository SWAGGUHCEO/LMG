'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import jsQR from 'jsqr';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  XCircle,
  Search,
  ShieldCheck,
  ShieldAlert,
  Plus,
  Phone,
  UserCheck,
} from 'lucide-react';
import {
  getAgePolicy,
  getTicketComplianceBadge,
  type EventCountryCode,
} from '@/lib/compliance';
import { calculateAgeOnDate, formatDobDisplay } from '@/lib/format';
import type { TicketRecord } from '@/lib/types';

export interface ScannerEventOption {
  id: string;
  title: string;
  event_date: string;
  min_age: number;
  country_code?: EventCountryCode;
  age_policy_code?: string;
  curfew_time?: string | null;
}

interface GuardianDoorAlert {
  isMinor: boolean;
  countryCode: EventCountryCode;
  badge: string;
  detail: string;
  curfewTime: string | null;
  companionName: string | null;
  companionTicketCode: string | null;
  companionCheckedIn: boolean;
  parentConfirmed: boolean;
  parentPhone: string | null;
  idReminder: string;
}

interface CheckinScannerClientProps {
  events: ScannerEventOption[];
  initialEventId: string;
  initialTickets: TicketRecord[];
  isDemo: boolean;
}

interface ScanFeedback {
  ok: boolean;
  headline: string;
  attendeeName?: string;
  attendeeDob?: string | null;
  tierName?: string;
  complianceBadge?: string;
  guardianAlert?: GuardianDoorAlert | null;
  detail: string;
  code: string;
}

function playDoorTone(ok: boolean) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = ok ? 'sine' : 'sawtooth';
    osc.frequency.setValueAtTime(ok ? 880 : 210, ctx.currentTime);
    if (ok) osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
  } catch {
    // Audio optional
  }
}

export function CheckinScannerClient({
  events,
  initialEventId,
  initialTickets,
  isDemo,
}: CheckinScannerClientProps) {
  const [selectedEventId, setSelectedEventId] = useState<string>(
    initialEventId || events[0]?.id || ''
  );
  const [tickets, setTickets] = useState<TicketRecord[]>(initialTickets);
  const [codeInput, setCodeInput] = useState('');
  const [search, setSearch] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<ScanFeedback | null>(null);
  const [checking, setChecking] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastScannedRef = useRef<string>('');
  const checkingRef = useRef<boolean>(false);

  const activeEvent = events.find((e) => e.id === selectedEventId) || events[0] || null;
  const activePolicy = activeEvent
    ? getAgePolicy(activeEvent.country_code, activeEvent.age_policy_code, activeEvent.min_age)
    : null;
  const eventTickets = useMemo(
    () => (activeEvent ? tickets.filter((t) => t.event_id === activeEvent.id) : []),
    [activeEvent, tickets]
  );
  const checkedInCount = eventTickets.filter((t) => t.status === 'checked_in').length;

  const buildLocalGuardianAlert = useCallback(
    (match: TicketRecord): { badge: string; alert: GuardianDoorAlert | null } => {
      if (!activeEvent) return { badge: '18+', alert: null };
      const countryCode: EventCountryCode = activeEvent.country_code || 'DE';
      const age = calculateAgeOnDate(match.attendee_dob, activeEvent.event_date);
      const comp = getTicketComplianceBadge({
        countryCode,
        agePolicyCode: activeEvent.age_policy_code,
        minAge: activeEvent.min_age,
        curfewTime: activeEvent.curfew_time,
        isMinorTicket: match.is_minor_ticket,
        requiresGuardianPass: match.requires_guardian_pass,
        attendeeAgeOnEventDate: age,
        guardianPass: match.guardian_pass,
      });

      if (!comp.isMinor) {
        return { badge: comp.badge, alert: null };
      }

      const gp = match.guardian_pass || null;
      const companionTicketLive = gp?.companion_ticket_code
        ? eventTickets.find(
            (t) => t.ticket_code.toUpperCase() === gp.companion_ticket_code?.toUpperCase()
          )
        : null;
      const companionCheckedIn =
        companionTicketLive?.status === 'checked_in' ||
        gp?.companion_ticket_status === 'checked_in';

      return {
        badge: comp.badge,
        alert: {
          isMinor: true,
          countryCode,
          badge: comp.badge,
          detail: comp.detail,
          curfewTime: activeEvent.curfew_time || null,
          companionName: gp?.companion_full_name || null,
          companionTicketCode: gp?.companion_ticket_code || null,
          companionCheckedIn,
          parentConfirmed: Boolean(gp?.parent_confirmed_at),
          parentPhone: gp?.parent_phone || null,
          idReminder:
            countryCode === 'DE'
              ? 'Check original photo IDs (minor & 18+ companion) + signed § 5 JuSchG Muttizettel & parent ID copy.'
              : 'Check original government photo IDs (minor & linked adult companion) + signed Parental Consent PDF.',
        },
      };
    },
    [activeEvent, eventTickets]
  );

  const verifyTicketCode = useCallback(
    async (rawCode: string) => {
      if (!activeEvent) return;
      const trimmed = rawCode.trim().toUpperCase();
      const lmgMatch = trimmed.match(/LMG-[A-Z0-9]{4}-[A-Z0-9]{4}/);
      const code = lmgMatch ? lmgMatch[0] : trimmed;
      if (!code || checkingRef.current) return;

      checkingRef.current = true;
      setChecking(true);

      try {
        if (isDemo) {
          const match = eventTickets.find((t) => t.ticket_code.toUpperCase() === code);
          if (!match) {
            playDoorTone(false);
            setFeedback({
              ok: false,
              headline: 'Invalid Ticket',
              detail: 'No matching pass found for this event.',
              code,
            });
            return;
          }

          const { badge, alert } = buildLocalGuardianAlert(match);

          if (match.status === 'checked_in') {
            playDoorTone(false);
            setFeedback({
              ok: false,
              headline: 'Already Checked In',
              attendeeName: match.attendee_name,
              attendeeDob: match.attendee_dob,
              tierName: match.tier_name,
              complianceBadge: badge,
              guardianAlert: alert,
              detail: 'This QR pass was already scanned.',
              code,
            });
            return;
          }

          setTickets((prev) =>
            prev.map((t) =>
              t.id === match.id
                ? { ...t, status: 'checked_in', checked_in_at: new Date().toISOString() }
                : t
            )
          );
          playDoorTone(true);
          setFeedback({
            ok: true,
            headline: alert
              ? 'MINOR TICKET — Verify Guardian & Photo ID'
              : 'Access Granted — Check Photo ID',
            attendeeName: match.attendee_name,
            attendeeDob: match.attendee_dob,
            tierName: match.tier_name,
            complianceBadge: badge,
            guardianAlert: alert,
            detail: 'Verify legal name & age against physical government ID.',
            code,
          });
          setCodeInput('');
          return;
        }

        const res = await fetch('/api/tickets/checkin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventId: activeEvent.id, ticketCode: code }),
        });
        const data = await res.json();

        if (!res.ok) {
          playDoorTone(false);
          setFeedback({
            ok: false,
            headline: data.status === 'already_checked_in' ? 'Already Checked In' : 'Invalid Ticket',
            attendeeName: data.attendeeName,
            attendeeDob: data.attendeeDob,
            tierName: data.tierName,
            complianceBadge: data.complianceBadge,
            guardianAlert: data.guardianAlert || null,
            detail: data.error || 'Ticket could not be verified.',
            code,
          });
          return;
        }

        setTickets((prev) => {
          const exists = prev.some((t) => t.ticket_code.toUpperCase() === code);
          if (exists) {
            return prev.map((t) =>
              t.ticket_code.toUpperCase() === code
                ? { ...t, status: 'checked_in', checked_in_at: data.checkedInAt }
                : t
            );
          }
          return [
            {
              id: `scanned-${code}`,
              order_id: '',
              event_id: activeEvent.id,
              tier_id: '',
              ticket_code: code,
              attendee_name: data.attendeeName || 'Guest',
              attendee_email: '',
              attendee_dob: data.attendeeDob || null,
              status: 'checked_in',
              checked_in_at: data.checkedInAt,
              created_at: data.checkedInAt,
              tier_name: data.tierName || 'Pass',
            },
            ...prev,
          ];
        });
        playDoorTone(true);
        setFeedback({
          ok: true,
          headline: data.guardianAlert
            ? 'MINOR TICKET — Verify Guardian & Photo ID'
            : 'Access Granted — Check Photo ID',
          attendeeName: data.attendeeName,
          attendeeDob: data.attendeeDob,
          tierName: data.tierName,
          complianceBadge: data.complianceBadge,
          guardianAlert: data.guardianAlert || null,
          detail: 'Verify legal name & age against physical government ID.',
          code,
        });
        setCodeInput('');
      } finally {
        checkingRef.current = false;
        setChecking(false);
      }
    },
    [activeEvent, buildLocalGuardianAlert, eventTickets, isDemo]
  );

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera not available in this browser. Enter ticket code below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 720 },
          height: { ideal: 720 },
        },
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setCameraError('Camera permission denied. Allow camera access or enter codes manually below.');
    }
  };

  useEffect(() => {
    if (!cameraActive || !videoRef.current || !streamRef.current) return;
    const videoEl = videoRef.current;
    videoEl.srcObject = streamRef.current;
    videoEl.play().catch(() => {});

    const interval = window.setInterval(() => {
      if (!videoEl || !canvasRef.current || videoEl.readyState < 2) return;
      const width = videoEl.videoWidth;
      const height = videoEl.videoHeight;
      if (!width || !height) return;

      const canvas = canvasRef.current;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(videoEl, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const qr = jsQR(imageData.data, width, height, { inversionAttempts: 'attemptBoth' });

      if (qr?.data && qr.data !== lastScannedRef.current) {
        lastScannedRef.current = qr.data;
        verifyTicketCode(qr.data);
        window.setTimeout(() => {
          lastScannedRef.current = '';
        }, 2600);
      }
    }, 220);

    return () => window.clearInterval(interval);
  }, [cameraActive, verifyTicketCode]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const filteredTickets = eventTickets.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.ticket_code.toLowerCase().includes(q) ||
      t.attendee_name.toLowerCase().includes(q) ||
      t.attendee_email.toLowerCase().includes(q)
    );
  });

  if (!activeEvent || !activePolicy) {
    return (
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-xs font-semibold text-white hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>

        <section className="lmg-card space-y-4 p-8 text-center">
          <h1 className="font-sans text-2xl font-bold text-ink">Door QR Scanner</h1>
          <p className="text-sm text-muted">
            Publish your first event to start scanning attendee QR tickets and checking government
            IDs at the door.
          </p>
          <div className="pt-2">
            <Link
              href="/dashboard?create=1"
              className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-pinkbg px-6 py-3 text-sm font-semibold text-white hover:bg-ink"
            >
              <Plus className="h-4 w-4" />
              Create Event
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const feedbackAge = feedback?.attendeeDob
    ? calculateAgeOnDate(feedback.attendeeDob, activeEvent.event_date)
    : null;

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-xs font-semibold text-white hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Dashboard
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border-2 border-ink bg-pinksoft px-3 py-1 font-mono text-xs font-bold text-ink">
            {activePolicy.shortBadge} · ID Check
          </span>
          <span className="rounded-full border-2 border-ink bg-white px-3.5 py-1 font-mono text-xs font-bold text-ink">
            {checkedInCount} / {eventTickets.length} Checked In
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-sans text-3xl font-bold text-white">{activeEvent.title}</h1>
        {events.length > 1 && (
          <select
            value={activeEvent.id}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setFeedback(null);
            }}
            className="rounded-full border-2 border-ink bg-white px-4 py-2 text-xs font-semibold text-ink"
          >
            {events.map((ev) => {
              const p = getAgePolicy(ev.country_code, ev.age_policy_code, ev.min_age);
              return (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({p.shortBadge})
                </option>
              );
            })}
          </select>
        )}
      </div>

      {feedback && (
        <div
          className={`lmg-card space-y-3 p-5 ${
            feedback.ok ? 'border-emerald-700 bg-white' : 'bg-pinksoft'
          }`}
        >
          <div className="flex items-start gap-3">
            {feedback.ok ? (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
            ) : (
              <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-pinkbg" />
            )}
            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-sans text-base font-bold text-ink">{feedback.headline}</p>
                {feedback.complianceBadge && (
                  <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                    {feedback.complianceBadge}
                  </span>
                )}
              </div>
              <p className="font-mono text-xs text-muted">{feedback.code}</p>
            </div>
          </div>

          {/* High-Contrast MINOR / GUARDIAN DOOR ALERT */}
          {feedback.guardianAlert && (
            <div className="space-y-3 rounded-xl border-2 border-ink bg-ink p-4 text-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-pinksoft">
                  <ShieldAlert className="h-4 w-4 text-pinkbg" />
                  MINOR DOOR ALERT · {feedback.guardianAlert.badge}
                </p>
                {feedback.guardianAlert.companionName && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      feedback.guardianAlert.companionCheckedIn
                        ? 'bg-emerald-400 text-ink'
                        : 'bg-pinkbg text-white'
                    }`}
                  >
                    {feedback.guardianAlert.companionCheckedIn
                      ? 'Companion Checked In'
                      : 'Companion Not Checked In Yet'}
                  </span>
                )}
              </div>

              {feedback.guardianAlert.companionName ? (
                <div className="grid gap-2 rounded-lg bg-white/10 p-3 text-xs sm:grid-cols-2">
                  <div>
                    <p className="font-mono text-[10px] uppercase text-white/70">
                      Linked Adult Companion
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 font-bold text-white">
                      <UserCheck className="h-3.5 w-3.5 text-pinksoft" />
                      {feedback.guardianAlert.companionName}
                    </p>
                    <p className="font-mono text-[11px] text-pinksoft">
                      Ticket: {feedback.guardianAlert.companionTicketCode || 'Linked'}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase text-white/70">
                      Parent Authorization &amp; Emergency
                    </p>
                    <p className="mt-0.5 font-bold text-white">
                      {feedback.guardianAlert.parentConfirmed
                        ? 'Digitally Confirmed'
                        : 'Check Signed Paper Form'}
                    </p>
                    {feedback.guardianAlert.parentPhone && (
                      <p className="flex items-center gap-1 font-mono text-[11px] text-white/85">
                        <Phone className="h-3 w-3" />
                        {feedback.guardianAlert.parentPhone}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="rounded-lg bg-pinkbg px-3 py-2 text-xs font-bold text-white">
                  NO DIGITAL GUARDIAN PASS LINKED — Enforce curfew ({feedback.guardianAlert.curfewTime || 'local rule'}) or verify physical parent presence.
                </p>
              )}

              <p className="text-[11px] leading-relaxed text-white/90">
                {feedback.guardianAlert.idReminder}
              </p>
            </div>
          )}

          {feedback.attendeeName && (
            <div className="rounded-xl border-2 border-ink bg-pinksoft/60 p-4">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-pinkbg">
                <ShieldCheck className="h-4 w-4" />
                Match Government Photo ID
              </p>
              <p className="mt-1 font-sans text-2xl font-bold text-ink">{feedback.attendeeName}</p>
              <div className="mt-2 flex flex-wrap gap-3 font-mono text-xs font-semibold text-ink">
                {feedback.attendeeDob && (
                  <span>
                    DOB: {formatDobDisplay(feedback.attendeeDob)}
                    {feedbackAge !== null ? ` (${feedbackAge} yrs)` : ''}
                  </span>
                )}
                {feedback.tierName && <span>Tier: {feedback.tierName}</span>}
                <span>Policy: {activePolicy.shortBadge}</span>
              </div>
            </div>
          )}

          <p className="text-xs text-muted">{feedback.detail}</p>
        </div>
      )}

      <section className="lmg-card space-y-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-sans text-base font-bold text-ink">Live QR Camera Scanner</h2>
          <button
            type="button"
            onClick={cameraActive ? stopCamera : startCamera}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-pinkbg px-4 py-1.5 text-xs font-semibold text-white hover:bg-ink"
          >
            {cameraActive ? <CameraOff className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
            {cameraActive ? 'Stop Camera' : 'Open Camera'}
          </button>
        </div>

        {cameraActive && (
          <div className="relative overflow-hidden rounded-xl border-2 border-ink bg-ink">
            <video ref={videoRef} autoPlay playsInline muted className="h-72 w-full object-cover" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-44 w-44 rounded-2xl border-2 border-white shadow-[0_0_0_999px_rgba(17,17,17,0.35)]" />
            </div>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

        {cameraError && <p className="text-xs font-medium text-muted">{cameraError}</p>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            verifyTicketCode(codeInput);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="Scan QR or enter code (e.g. LMG-8K4X-92QP)"
            className="flex-1 rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 font-mono text-xs uppercase text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
          />
          <button
            type="submit"
            disabled={checking || !codeInput.trim()}
            className="rounded-full border-2 border-ink bg-ink px-5 py-2.5 text-xs font-semibold text-white hover:bg-pinkbg disabled:opacity-50"
          >
            Verify
          </button>
        </form>
      </section>

      <section className="lmg-card space-y-4 p-6">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guests by legal name, email, or code..."
            className="w-full rounded-xl border-2 border-ink/20 bg-white py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
          />
        </div>

        <div className="divide-y divide-ink/10">
          {filteredTickets.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted">No matching guests yet.</p>
          ) : (
            filteredTickets.map((t) => {
              const done = t.status === 'checked_in';
              const guestAge = calculateAgeOnDate(t.attendee_dob, activeEvent.event_date);
              const { badge, alert } = buildLocalGuardianAlert(t);
              return (
                <div key={t.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-ink">{t.attendee_name}</p>
                      {alert && (
                        <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                          {badge}
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-xs text-muted">
                      {t.ticket_code} · {t.tier_name}
                      {t.attendee_dob
                        ? ` · DOB ${formatDobDisplay(t.attendee_dob)}${guestAge !== null ? ` (${guestAge}y)` : ''}`
                        : ''}
                    </p>
                  </div>

                  {done ? (
                    <span className="rounded-full bg-pinksoft px-3 py-1 text-xs font-semibold text-ink">
                      Checked In
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => verifyTicketCode(t.ticket_code)}
                      className="rounded-full border-2 border-ink bg-pinkbg px-3.5 py-1 text-xs font-semibold text-white hover:bg-ink"
                    >
                      Check In
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </main>
  );
}
