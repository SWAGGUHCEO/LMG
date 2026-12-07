import crypto from 'node:crypto';
import { PKPass } from 'passkit-generator';
import { formatAgePolicy, formatDobDisplay } from './format';
import type { TicketRecord } from './types';

const ICON_29_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAB0AAAAdCAYAAABWk2cPAAAAOklEQVR42mMQFBT8T2/MMKCW/reeRXM8aumopSPFUlLAqKWjlo5aOmrpMLR0tJYZtXTU0kHRwqcnBgCNG3QtZt/J+gAAAABJRU5ErkJggg==',
  'base64'
);

const ICON_58_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAADoAAAA6CAYAAADhu0ooAAAAY0lEQVR42u3aQREAIAhFQSqQx6aWxRIcFJeZF2Cvf4jMrB8KUNAh0Fp7RKCgoKCgoKCgoKCgoKDVfqCgoKCgoKCgoKCgoKCgoKCg70OtgKCgoKCgoKCgoKCgoN1QP/WgoFd1ACynb0x2LBELAAAAAElFTkSuQmCC',
  'base64'
);

function decodePemEnv(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (trimmed.includes('-----BEGIN')) {
    return trimmed.replace(/\\n/g, '\n');
  }
  try {
    return Buffer.from(trimmed, 'base64').toString('utf-8');
  } catch {
    return trimmed;
  }
}

export function isAppleWalletConfigured(): boolean {
  return Boolean(
    process.env.APPLE_PASS_TYPE_ID?.trim() &&
      process.env.APPLE_TEAM_ID?.trim() &&
      process.env.APPLE_PASS_WWDR_PEM?.trim() &&
      process.env.APPLE_PASS_CERT_PEM?.trim() &&
      process.env.APPLE_PASS_KEY_PEM?.trim()
  );
}

export function isGoogleWalletConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_WALLET_ISSUER_ID?.trim() &&
      process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL?.trim() &&
      process.env.GOOGLE_WALLET_PRIVATE_KEY?.trim()
  );
}

export function getWalletCapabilities(): { apple: boolean; google: boolean } {
  return {
    apple: isAppleWalletConfigured(),
    google: isGoogleWalletConfigured(),
  };
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

/**
 * Generates a native "Add to Google Wallet" URL (https://pay.google.com/gp/v/save/<jwt>)
 * using Node's built-in RSA-SHA256 signer (zero external JWT dependencies).
 */
export function buildGoogleWalletSaveUrl(ticket: TicketRecord): string | null {
  if (!isGoogleWalletConfigured()) return null;

  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID!.trim();
  const serviceEmail = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL!.trim();
  const privateKey = decodePemEnv(process.env.GOOGLE_WALLET_PRIVATE_KEY);
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.lemonmusicgroup.com').replace(
    /\/+$/,
    ''
  );

  const safeEventSuffix = ticket.event_id.replace(/[^a-zA-Z0-9._-]/g, '_');
  const safeTicketSuffix = ticket.ticket_code.replace(/[^a-zA-Z0-9._-]/g, '_');
  const classId = `${issuerId}.lmg_event_${safeEventSuffix}`;
  const objectId = `${issuerId}.lmg_ticket_${safeTicketSuffix}`;

  const eventTicketClass = {
    id: classId,
    issuerName: 'Lemon Music Group',
    reviewStatus: 'UNDER_REVIEW',
    hexBackgroundColor: '#FF3B9A',
    eventName: {
      defaultValue: {
        language: 'en-US',
        value: ticket.event_title || 'Lemon Music Group Event',
      },
    },
    venue: {
      name: {
        defaultValue: {
          language: 'en-US',
          value: ticket.venue_name || 'TBA',
        },
      },
      address: {
        defaultValue: {
          language: 'en-US',
          value: ticket.city || 'Germany',
        },
      },
    },
    dateTime: ticket.event_date ? { start: ticket.event_date } : undefined,
  };

  const eventTicketObject = {
    id: objectId,
    classId,
    state: 'ACTIVE',
    hexBackgroundColor: '#FF3B9A',
    ticketHolderName: ticket.attendee_name,
    ticketNumber: ticket.ticket_code,
    ticketType: {
      defaultValue: {
        language: 'en-US',
        value: ticket.tier_name || 'General Admission',
      },
    },
    barcode: {
      type: 'QR_CODE',
      value: ticket.ticket_code,
      alternateText: ticket.ticket_code,
    },
    textModulesData: [
      {
        id: 'id_check',
        header: 'GOVERNMENT ID CHECK',
        body: `${ticket.attendee_name}${ticket.attendee_dob ? ` · DOB ${formatDobDisplay(ticket.attendee_dob)}` : ''} · ${formatAgePolicy(ticket.event_min_age)}`,
      },
    ],
    linksModuleData: {
      uris: [
        {
          id: 'pass_link',
          uri: `${siteUrl}/tickets/${encodeURIComponent(ticket.ticket_code)}`,
          description: 'Open Digital Pass',
        },
      ],
    },
  };

  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: serviceEmail,
      aud: 'google',
      typ: 'savetowallet',
      iat: Math.floor(Date.now() / 1000),
      origins: [siteUrl],
      payload: {
        eventTicketClasses: [eventTicketClass],
        eventTicketObjects: [eventTicketObject],
      },
    })
  );

  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(privateKey));

  return `https://pay.google.com/gp/v/save/${signingInput}.${signature}`;
}

/**
 * Generates a cryptographically signed Apple Wallet .pkpass bundle when Apple Developer
 * Pass Type ID certificates are configured in Vercel environment variables.
 */
export async function buildAppleWalletPassBuffer(ticket: TicketRecord): Promise<Buffer | null> {
  if (!isAppleWalletConfigured()) return null;

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.lemonmusicgroup.com').replace(
    /\/+$/,
    ''
  );
  const dateLabel = ticket.event_date
    ? new Date(ticket.event_date).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'TBA';

  const passJson = {
    formatVersion: 1,
    passTypeIdentifier: process.env.APPLE_PASS_TYPE_ID!.trim(),
    teamIdentifier: process.env.APPLE_TEAM_ID!.trim(),
    serialNumber: ticket.ticket_code,
    organizationName: 'Lemon Music Group',
    description: `${ticket.event_title || 'Event'} — Lemon Music Group Ticket`,
    logoText: 'LEMON MUSIC GROUP',
    backgroundColor: 'rgb(255, 59, 154)',
    foregroundColor: 'rgb(255, 255, 255)',
    labelColor: 'rgb(255, 229, 242)',
    relevantDate: ticket.event_date || undefined,
    barcode: {
      format: 'PKBarcodeFormatQR',
      message: ticket.ticket_code,
      messageEncoding: 'iso-8859-1',
      altText: ticket.ticket_code,
    },
    barcodes: [
      {
        format: 'PKBarcodeFormatQR',
        message: ticket.ticket_code,
        messageEncoding: 'iso-8859-1',
        altText: ticket.ticket_code,
      },
    ],
    eventTicket: {
      headerFields: [
        {
          key: 'policy',
          label: 'ENTRY',
          value: formatAgePolicy(ticket.event_min_age),
        },
      ],
      primaryFields: [
        {
          key: 'event',
          label: ticket.tier_name || 'PASS',
          value: ticket.event_title || 'Lemon Music Group Event',
        },
      ],
      secondaryFields: [
        {
          key: 'attendee',
          label: 'LEGAL NAME (ID CHECK)',
          value: ticket.attendee_name,
        },
        {
          key: 'date',
          label: 'DATE',
          value: dateLabel,
        },
      ],
      auxiliaryFields: [
        {
          key: 'venue',
          label: 'VENUE',
          value: `${ticket.venue_name || 'TBA'}, ${ticket.city || ''}`.replace(/,\s*$/, ''),
        },
        ...(ticket.attendee_dob
          ? [
              {
                key: 'dob',
                label: 'DOB',
                value: formatDobDisplay(ticket.attendee_dob),
              },
            ]
          : []),
      ],
      backFields: [
        {
          key: 'id_notice',
          label: 'GOVERNMENT ID REQUIRED',
          value:
            'Present a valid official photo ID (Passport, ID Card, or Driver License) matching the legal name on this pass.',
        },
        {
          key: 'code',
          label: 'TICKET CODE',
          value: ticket.ticket_code,
        },
        {
          key: 'pass_url',
          label: 'DIGITAL PASS LINK',
          value: `${siteUrl}/tickets/${encodeURIComponent(ticket.ticket_code)}`,
        },
      ],
    },
  };

  const pass = new PKPass(
    {
      'pass.json': Buffer.from(JSON.stringify(passJson), 'utf-8'),
      'icon.png': ICON_29_PNG,
      'icon@2x.png': ICON_58_PNG,
    },
    {
      wwdr: Buffer.from(decodePemEnv(process.env.APPLE_PASS_WWDR_PEM), 'utf-8'),
      signerCert: Buffer.from(decodePemEnv(process.env.APPLE_PASS_CERT_PEM), 'utf-8'),
      signerKey: Buffer.from(decodePemEnv(process.env.APPLE_PASS_KEY_PEM), 'utf-8'),
      signerKeyPassphrase: process.env.APPLE_PASS_KEY_PASSPHRASE || undefined,
    }
  );

  return Promise.resolve(pass.getAsBuffer());
}

function escapeIcs(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Generates an RFC 5545 .ics calendar pass that opens natively in Apple Calendar & Google Calendar.
 */
export function buildCalendarIcs(ticket: TicketRecord): string {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.lemonmusicgroup.com').replace(
    /\/+$/,
    ''
  );
  const start = ticket.event_date ? new Date(ticket.event_date) : new Date();
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(safeStart.getTime() + 4 * 60 * 60 * 1000);
  const passUrl = `${siteUrl}/tickets/${encodeURIComponent(ticket.ticket_code)}`;

  const description = [
    `Ticket Code: ${ticket.ticket_code}`,
    `Legal Name (ID Check): ${ticket.attendee_name}`,
    ticket.attendee_dob ? `DOB: ${formatDobDisplay(ticket.attendee_dob)}` : null,
    `Tier: ${ticket.tier_name || 'General Admission'}`,
    `Age Policy: ${formatAgePolicy(ticket.event_min_age)}`,
    `Open QR Ticket Pass: ${passUrl}`,
    'Bring valid government photo ID matching your legal name.',
  ]
    .filter(Boolean)
    .join('\n');

  const location = [ticket.venue_name, ticket.city].filter(Boolean).join(', ');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lemon Music Group//Event Tickets//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${ticket.ticket_code}@lemonmusicgroup.com`,
    `DTSTAMP:${formatIcsUtc(new Date())}`,
    `DTSTART:${formatIcsUtc(safeStart)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcs(`${ticket.event_title || 'Lemon Music Group Event'} (${ticket.ticket_code})`)}`,
    `LOCATION:${escapeIcs(location || 'TBA')}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    `URL:${passUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
