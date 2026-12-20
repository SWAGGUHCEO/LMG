import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { getTicketComplianceBadge } from './compliance';
import { calculateAgeOnDate, formatDobDisplay } from './format';
import { generateQrBuffer } from './qrcode';
import type { TicketRecord } from './types';

function safePdfText(input?: string | null): string {
  if (!input) return '';
  return input
    .replace(/€/g, 'EUR')
    .replace(/[—–]/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .trim();
}

/**
 * Generates a clean Pink & White single-page PDF ticket pass with embedded QR PNG,
 * attendee legal name, date of birth, localized age/guardian badge, and venue metadata.
 */
export async function generateTicketPdfBuffer(ticket: TicketRecord): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([420, 660]); // Mobile-friendly portrait ticket card
  const { width, height } = page.getSize();

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const pink = rgb(1, 59 / 255, 154 / 255); // #FF3B9A
  const softPink = rgb(1, 229 / 255, 242 / 255); // #FFE5F2
  const ink = rgb(17 / 255, 17 / 255, 17 / 255); // #111111
  const muted = rgb(82 / 255, 82 / 255, 91 / 255); // #52525B
  const white = rgb(1, 1, 1);

  const attendeeAge = calculateAgeOnDate(ticket.attendee_dob, ticket.event_date);
  const compliance = getTicketComplianceBadge({
    countryCode: ticket.event_country_code,
    agePolicyCode: ticket.event_age_policy_code,
    minAge: ticket.event_min_age,
    curfewTime: ticket.event_curfew_time,
    isMinorTicket: ticket.is_minor_ticket,
    requiresGuardianPass: ticket.requires_guardian_pass,
    attendeeAgeOnEventDate: attendeeAge,
    guardianPass: ticket.guardian_pass,
  });

  // Full pink canvas
  page.drawRectangle({ x: 0, y: 0, width, height, color: pink });

  // Top brand header
  const brand = 'LEMON MUSIC GROUP';
  const brandW = fontBold.widthOfTextAtSize(brand, 13);
  page.drawText(brand, {
    x: (width - brandW) / 2,
    y: height - 36,
    size: 13,
    font: fontBold,
    color: white,
  });

  // Main white ticket card with crisp black border
  const cardX = 24;
  const cardY = 24;
  const cardW = width - 48;
  const cardH = height - 80;
  page.drawRectangle({
    x: cardX,
    y: cardY,
    width: cardW,
    height: cardH,
    color: white,
    borderColor: ink,
    borderWidth: 2,
  });

  // Tier label
  page.drawText(safePdfText((ticket.tier_name || 'GENERAL ADMISSION').toUpperCase()), {
    x: cardX + 22,
    y: cardY + cardH - 30,
    size: 9.5,
    font: fontMono,
    color: pink,
  });

  // High-contrast Localized Compliance / Age / Guardian Badge Pill
  const badgeText = safePdfText(compliance.badge).slice(0, 44);
  page.drawRectangle({
    x: cardX + 22,
    y: cardY + cardH - 58,
    width: cardW - 44,
    height: 22,
    color: compliance.isMinor ? ink : softPink,
    borderColor: ink,
    borderWidth: 1.2,
  });
  page.drawText(badgeText, {
    x: cardX + 30,
    y: cardY + cardH - 51,
    size: 8.8,
    font: fontMono,
    color: compliance.isMinor ? white : ink,
  });

  // Event Title
  const titleText = safePdfText(ticket.event_title || 'Lemon Music Group Event').slice(0, 30);
  page.drawText(titleText, {
    x: cardX + 22,
    y: cardY + cardH - 86,
    size: 21,
    font: fontBold,
    color: ink,
  });

  // Date & Venue
  const dateLabel = ticket.event_date
    ? new Date(ticket.event_date).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'TBA';
  const venueLabel = safePdfText(
    [ticket.venue_name, ticket.city].filter(Boolean).join(', ') || 'TBA'
  );

  page.drawText(safePdfText(dateLabel), {
    x: cardX + 22,
    y: cardY + cardH - 108,
    size: 10.5,
    font: fontBold,
    color: ink,
  });
  page.drawText(venueLabel, {
    x: cardX + 22,
    y: cardY + cardH - 123,
    size: 10.5,
    font: fontRegular,
    color: muted,
  });

  // Soft pink QR frame
  const qrBoxX = cardX + 22;
  const qrBoxY = cardY + 188;
  const qrBoxW = cardW - 44;
  const qrBoxH = 242;
  page.drawRectangle({
    x: qrBoxX,
    y: qrBoxY,
    width: qrBoxW,
    height: qrBoxH,
    color: softPink,
    borderColor: ink,
    borderWidth: 1.5,
  });

  // Embed real QR PNG
  const qrPngBytes = await generateQrBuffer(ticket.ticket_code);
  const qrImage = await pdfDoc.embedPng(qrPngBytes);
  const qrSize = 176;
  const qrX = (width - qrSize) / 2;
  const qrY = qrBoxY + 46;
  page.drawRectangle({
    x: qrX - 6,
    y: qrY - 6,
    width: qrSize + 12,
    height: qrSize + 12,
    color: white,
    borderColor: ink,
    borderWidth: 1.5,
  });
  page.drawImage(qrImage, { x: qrX, y: qrY, width: qrSize, height: qrSize });

  // Ticket Code under QR
  const codeText = safePdfText(ticket.ticket_code);
  const codeW = fontMono.widthOfTextAtSize(codeText, 16.5);
  page.drawText(codeText, {
    x: (width - codeW) / 2,
    y: qrBoxY + 15,
    size: 16.5,
    font: fontMono,
    color: ink,
  });

  // Legal Name & DOB block
  page.drawText('LEGAL NAME (GOVERNMENT PHOTO ID CHECK)', {
    x: cardX + 22,
    y: cardY + 162,
    size: 8.2,
    font: fontMono,
    color: muted,
  });

  page.drawText(safePdfText(ticket.attendee_name), {
    x: cardX + 22,
    y: cardY + 139,
    size: 17.5,
    font: fontBold,
    color: ink,
  });

  if (ticket.attendee_dob) {
    page.drawText(safePdfText(`DOB: ${formatDobDisplay(ticket.attendee_dob)}`), {
      x: cardX + 22,
      y: cardY + 120,
      size: 10,
      font: fontMono,
      color: muted,
    });
  }

  // Bottom Government ID & Guardian Compliance Notice Box
  page.drawRectangle({
    x: cardX + 22,
    y: cardY + 20,
    width: cardW - 44,
    height: 82,
    color: softPink,
    borderColor: ink,
    borderWidth: 1.2,
  });
  page.drawText(
    compliance.isMinor
      ? safePdfText(
          ticket.event_country_code === 'DE'
            ? 'MINOR ENTRY & MUTTIZETTEL (§ 5 JUSCHG)'
            : 'MINOR ENTRY & DIGITAL GUARDIAN PASS'
        )
      : 'GOVERNMENT PHOTO ID REQUIRED AT ENTRY',
    {
      x: cardX + 32,
      y: cardY + 84,
      size: 8.2,
      font: fontBold,
      color: pink,
    }
  );
  page.drawText(
    safePdfText(
      ticket.guardian_pass
        ? `Linked Companion: ${ticket.guardian_pass.companion_full_name} (${ticket.guardian_pass.companion_ticket_code || 'Linked'})`
        : 'Bring valid Passport, ID Card, or Driver License matching this pass.'
    ).slice(0, 62),
    {
      x: cardX + 32,
      y: cardY + 66,
      size: 8.6,
      font: fontBold,
      color: ink,
    }
  );
  page.drawText(
    safePdfText(
      compliance.isMinor
        ? ticket.event_country_code === 'DE'
          ? 'Present signed Muttizettel + original IDs (minor & 18+ companion).'
          : 'Present signed Guardian Pass + original IDs for both attendees.'
        : 'Legal name & date of birth are verified against physical ID at door.'
    ).slice(0, 64),
    {
      x: cardX + 32,
      y: cardY + 48,
      size: 8.2,
      font: fontRegular,
      color: ink,
    }
  );
  page.drawText(
    safePdfText(
      compliance.isMinor
        ? 'No ID photos stored online · lemonmusicgroup.com'
        : 'Official QR Pass · lemonmusicgroup.com'
    ),
    {
      x: cardX + 32,
      y: cardY + 32,
      size: 7.8,
      font: fontMono,
      color: muted,
    }
  );

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
