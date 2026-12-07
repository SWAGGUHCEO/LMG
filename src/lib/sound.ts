'use client';

export type SoundEffect =
  | 'click'
  | 'switch_studio'
  | 'switch_live'
  | 'terminal'
  | 'unlock'
  | 'scan_ok'
  | 'scan_err';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  volume: number,
  type: OscillatorType = 'triangle',
  delaySec = 0
) {
  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, start);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 20), start + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + durationSec + 0.01);
}

/**
 * Teenage Engineering inspired tactile Web Audio synthesizer.
 * Zero external audio assets — runs purely on native Web Audio API.
 */
export function playSynthSfx(effect: SoundEffect): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (effect) {
    case 'click':
      // Short damped mechanical keyswitch detent
      playTone(ctx, 920, 260, 0.022, 0.055, 'triangle');
      break;

    case 'switch_studio':
      // Warm cartridge lock into Acid Lemon STUDIO
      playTone(ctx, 320, 480, 0.045, 0.06, 'sine', 0);
      playTone(ctx, 640, 640, 0.05, 0.05, 'triangle', 0.04);
      break;

    case 'switch_live':
      // Crisp high-energy pulse lock into LIVE TICKETS
      playTone(ctx, 440, 660, 0.04, 0.06, 'sine', 0);
      playTone(ctx, 880, 1040, 0.055, 0.05, 'triangle', 0.038);
      break;

    case 'terminal':
      // Variable-reward micro synth chirp
      playTone(ctx, 520, 780, 0.03, 0.05, 'square', 0);
      playTone(ctx, 1040, 1320, 0.04, 0.04, 'triangle', 0.035);
      break;

    case 'unlock':
      // 100% Level Complete minimalist triad
      playTone(ctx, 523.25, 523.25, 0.1, 0.06, 'sine', 0);
      playTone(ctx, 659.25, 659.25, 0.11, 0.06, 'sine', 0.07);
      playTone(ctx, 1046.5, 1046.5, 0.18, 0.065, 'triangle', 0.14);
      break;

    case 'scan_ok':
      // Clean door check-in verification chime
      playTone(ctx, 740, 740, 0.06, 0.07, 'sine', 0);
      playTone(ctx, 1108.73, 1108.73, 0.12, 0.07, 'triangle', 0.06);
      break;

    case 'scan_err':
      // Crisp low error double-buzz
      playTone(ctx, 210, 165, 0.09, 0.075, 'sawtooth', 0);
      playTone(ctx, 175, 135, 0.12, 0.075, 'sawtooth', 0.11);
      break;
  }
}
