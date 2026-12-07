'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Camera, CameraOff, CheckCircle2, XCircle, Search } from 'lucide-react';
import type { TicketRecord } from '@/lib/types';

interface CheckinScannerClientProps {
  eventId: string;
  eventTitle: string;
  initialTickets: TicketRecord[];
  isDemo: boolean;
}

interface ScanFeedback {
  ok: boolean;
  headline: string;
  detail: string;
  code: string;
}

export function CheckinScannerClient({
  eventId,
  eventTitle,
  initialTickets,
  isDemo,
}: CheckinScannerClientProps) {
  const [tickets, setTickets] = useState<TicketRecord[]>(initialTickets);
  const [codeInput, setCodeInput] = useState('');
  const [search, setSearch] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<ScanFeedback | null>(null);
  const [checking, setChecking] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastScannedRef = useRef<string>('');

  const checkedInCount = tickets.filter((t) => t.status === 'checked_in').length;

  const verifyTicketCode = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim().toUpperCase();
      if (!code || checking) return;
      setChecking(true);

      try {
        if (isDemo) {
          const match = tickets.find((t) => t.ticket_code.toUpperCase() === code);
          if (!match) {
            setFeedback({
              ok: false,
              headline: 'Invalid Ticket',
              detail: 'No matching pass found for this event.',
              code,
            });
            return;
          }
          if (match.status === 'checked_in') {
            setFeedback({
              ok: false,
              headline: 'Already Checked In',
              detail: `${match.attendee_name} (${match.tier_name}) already scanned.`,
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
          setFeedback({
            ok: true,
            headline: 'Checked In',
            detail: `${match.attendee_name} · ${match.tier_name}`,
            code,
          });
          setCodeInput('');
          return;
        }

        const res = await fetch('/api/tickets/checkin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventId, ticketCode: code }),
        });
        const data = await res.json();

        if (!res.ok) {
          setFeedback({
            ok: false,
            headline: data.status === 'already_checked_in' ? 'Already Checked In' : 'Invalid Ticket',
            detail: data.error || 'Ticket could not be verified.',
            code,
          });
          return;
        }

        setTickets((prev) =>
          prev.map((t) =>
            t.ticket_code.toUpperCase() === code
              ? { ...t, status: 'checked_in', checked_in_at: data.checkedInAt }
              : t
          )
        );
        setFeedback({
          ok: true,
          headline: 'Checked In',
          detail: `${data.attendeeName} · ${data.tierName}`,
          code,
        });
        setCodeInput('');
      } finally {
        setChecking(false);
      }
    },
    [checking, eventId, isDemo, tickets]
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
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setCameraError('Camera access denied. Use manual code entry below.');
    }
  };

  useEffect(() => {
    if (!cameraActive || !videoRef.current || !streamRef.current) return;
    const videoEl = videoRef.current;
    videoEl.srcObject = streamRef.current;
    videoEl.play().catch(() => {});

    type BarcodeDetectorCtor = new (opts: { formats: string[] }) => {
      detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
    };
    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
      .BarcodeDetector;

    if (!Detector) {
      setCameraError('Camera active. Enter code manually or tap a guest below.');
      return;
    }

    const detector = new Detector({ formats: ['qr_code'] });
    const interval = window.setInterval(async () => {
      if (!videoEl || videoEl.readyState < 2) return;
      try {
        const codes = await detector.detect(videoEl);
        const value = codes[0]?.rawValue;
        if (value && value !== lastScannedRef.current) {
          lastScannedRef.current = value;
          await verifyTicketCode(value);
          setTimeout(() => {
            lastScannedRef.current = '';
          }, 2500);
        }
      } catch {
        // Ignore single frame misses
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [cameraActive, verifyTicketCode]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const filteredTickets = tickets.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.ticket_code.toLowerCase().includes(q) ||
      t.attendee_name.toLowerCase().includes(q) ||
      t.attendee_email.toLowerCase().includes(q)
    );
  });

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-xs font-semibold text-white hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Dashboard
        </Link>

        <span className="rounded-full border-2 border-ink bg-white px-3.5 py-1 font-mono text-xs font-bold text-ink">
          {checkedInCount} / {tickets.length} Checked In
        </span>
      </div>

      <h1 className="font-sans text-3xl font-bold text-white">{eventTitle}</h1>

      {feedback && (
        <div
          className={`lmg-card flex items-start gap-3 p-4 ${
            feedback.ok ? 'bg-white' : 'bg-pinksoft'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-pinkbg" />
          )}
          <div>
            <p className="font-sans text-sm font-bold text-ink">
              {feedback.headline} — {feedback.code}
            </p>
            <p className="text-xs text-muted">{feedback.detail}</p>
          </div>
        </div>
      )}

      <section className="lmg-card space-y-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-sans text-base font-bold text-ink">QR Scanner</h2>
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
          <div className="overflow-hidden rounded-xl border-2 border-ink bg-ink">
            <video ref={videoRef} playsInline muted className="h-60 w-full object-cover" />
          </div>
        )}

        {cameraError && <p className="text-xs text-muted">{cameraError}</p>}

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
            placeholder="Enter code (e.g. LMG-8K4X-92QP)"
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
            placeholder="Search guests..."
            className="w-full rounded-xl border-2 border-ink/20 bg-white py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
          />
        </div>

        <div className="divide-y divide-ink/10">
          {filteredTickets.map((t) => {
            const done = t.status === 'checked_in';
            return (
              <div key={t.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-bold text-ink">{t.attendee_name}</p>
                  <p className="font-mono text-xs text-muted">
                    {t.ticket_code} · {t.tier_name}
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
          })}
        </div>
      </section>
    </main>
  );
}
