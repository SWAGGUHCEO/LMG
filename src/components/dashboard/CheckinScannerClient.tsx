'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  XCircle,
  Search,
  ScanLine,
} from 'lucide-react';
import type { TicketRecord } from '@/lib/types';
import { useSystem } from '@/components/providers/SystemProvider';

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
  const { playSound } = useSystem();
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
            playSound('scan_err');
            setFeedback({
              ok: false,
              headline: 'INVALID TICKET CODE',
              detail: 'No matching pass found for this event drop.',
              code,
            });
            return;
          }
          if (match.status === 'checked_in') {
            playSound('scan_err');
            setFeedback({
              ok: false,
              headline: 'ALREADY CHECKED IN',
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
          playSound('scan_ok');
          setFeedback({
            ok: true,
            headline: 'ACCESS GRANTED',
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
          playSound('scan_err');
          setFeedback({
            ok: false,
            headline: data.status === 'already_checked_in' ? 'ALREADY CHECKED IN' : 'ACCESS DENIED',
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
        playSound('scan_ok');
        setFeedback({
          ok: true,
          headline: 'ACCESS GRANTED',
          detail: `${data.attendeeName} · ${data.tierName}`,
          code,
        });
        setCodeInput('');
      } finally {
        setChecking(false);
      }
    },
    [checking, eventId, isDemo, playSound, tickets]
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
    playSound('click');

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API not available in this browser. Use manual code entry below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setCameraError('Camera access denied. Grant permission or enter ticket codes below.');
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
      setCameraError(
        'Live camera active. Your browser lacks native BarcodeDetector — enter code manually or tap guests below.'
      );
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
        // Ignore single frame detection misses
      }
    }, 500);

    return () => {
      window.clearInterval(interval);
    };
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
    <main className="mx-auto max-w-3xl space-y-6 px-4 pt-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-silver hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Organizer Hub
        </Link>

        <span className="rounded border border-lemon/40 bg-lemon/10 px-2.5 py-1 font-mono text-xs font-bold text-lemon">
          CHECKED IN: {checkedInCount} / {tickets.length}
        </span>
      </div>

      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">
          DOOR CHECK-IN SCANNER
        </p>
        <h1 className="mt-1 font-sans text-2xl font-bold text-white sm:text-3xl">{eventTitle}</h1>
      </div>

      {/* Instant Verification Banner */}
      {feedback && (
        <motion.div
          key={`${feedback.code}-${feedback.headline}`}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`flex items-start gap-3 rounded-xl border p-4 ${
            feedback.ok
              ? 'border-lemon bg-lemon/15 text-lemon'
              : 'border-red-500 bg-red-500/15 text-red-400'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" />
          ) : (
            <XCircle className="mt-0.5 h-6 w-6 shrink-0" />
          )}
          <div>
            <p className="font-mono text-sm font-bold uppercase tracking-wider">
              {feedback.headline} — {feedback.code}
            </p>
            <p className="mt-0.5 text-xs text-white">{feedback.detail}</p>
          </div>
        </motion.div>
      )}

      {/* Camera Viewfinder & Code Entry */}
      <section className="hardware-panel space-y-4 rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-white">
            <ScanLine className="h-4 w-4 text-cyan" />
            QR CAMERA VIEWFINDER
          </span>
          <button
            type="button"
            onClick={cameraActive ? stopCamera : startCamera}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider ${
              cameraActive
                ? 'border border-red-500/50 bg-red-500/10 text-red-400'
                : 'bg-cyan text-matte'
            }`}
          >
            {cameraActive ? <CameraOff className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
            <span>{cameraActive ? 'Stop Camera' : 'Activate Camera'}</span>
          </button>
        </div>

        {cameraActive && (
          <div className="relative overflow-hidden rounded-xl border border-cyan/50 bg-black">
            <video ref={videoRef} playsInline muted className="h-64 w-full object-cover" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-40 w-40 rounded-lg border-2 border-lemon/80" />
            </div>
          </div>
        )}

        {cameraError && (
          <p className="rounded border border-hairline bg-matte px-3 py-2 font-mono text-[11px] text-silver">
            {cameraError}
          </p>
        )}

        {/* Manual / USB Scanner Code Entry */}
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
            placeholder="Scan or type ticket code (e.g. LMG-8K4X-92QP)"
            className="flex-1 rounded-lg border border-hairline bg-matte px-3.5 py-2.5 font-mono text-xs uppercase tracking-wider text-white placeholder:text-zinc-600 focus:border-lemon focus:outline-none"
          />
          <button
            type="submit"
            disabled={checking || !codeInput.trim()}
            className="rounded-lg bg-lemon px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-matte disabled:opacity-50"
          >
            Verify
          </button>
        </form>
      </section>

      {/* Tap-to-Check-In Guest List */}
      <section className="hardware-panel space-y-4 rounded-2xl p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guest name, email, or ticket code..."
            className="w-full rounded-lg border border-hairline bg-matte py-2.5 pl-9 pr-3 text-xs text-white placeholder:text-zinc-600 focus:border-cyan focus:outline-none"
          />
        </div>

        <div className="divide-y divide-hairline">
          {filteredTickets.map((t) => {
            const done = t.status === 'checked_in';
            return (
              <div key={t.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-sans text-sm font-medium text-white">{t.attendee_name}</p>
                  <p className="font-mono text-[11px] text-silver">
                    <span className="text-lemon">{t.ticket_code}</span> · {t.tier_name}
                  </p>
                </div>

                {done ? (
                  <span className="rounded border border-lemon/40 bg-lemon/10 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-lemon">
                    CHECKED IN
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => verifyTicketCode(t.ticket_code)}
                    className="rounded border border-cyan/50 bg-cyan/10 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-cyan hover:bg-cyan hover:text-matte transition-colors"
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
