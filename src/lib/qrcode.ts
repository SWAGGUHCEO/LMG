import QRCode from 'qrcode';

/**
 * Generates a unique, human-readable Lemon ticket code (e.g. LMG-9X4K-2Q8M).
 * Uses unambiguous uppercase alphanumeric characters.
 */
export function generateTicketCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const segment = (len: number) => {
    let out = '';
    const bytes = new Uint8Array(len);
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
      globalThis.crypto.getRandomValues(bytes);
      for (let i = 0; i < len; i++) {
        out += alphabet[bytes[i] % alphabet.length];
      }
    } else {
      for (let i = 0; i < len; i++) {
        out += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
    return out;
  };
  return `LMG-${segment(4)}-${segment(4)}`;
}

/**
 * Generates a crisp high-contrast PNG data URL QR code for passes & door check-in.
 */
export async function generateQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 320,
    color: {
      dark: '#0A0A0A',
      light: '#FFFFFF',
    },
  });
}

export async function generateQrBuffer(payload: string): Promise<Buffer> {
  return QRCode.toBuffer(payload, {
    type: 'png',
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 360,
    color: {
      dark: '#0A0A0A',
      light: '#FFFFFF',
    },
  });
}

export function slugifyEventTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'event-drop'}-${suffix}`;
}
