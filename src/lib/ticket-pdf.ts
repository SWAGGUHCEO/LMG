import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { formatAgePolicy, formatDobDisplay } from './format';
import { generateQrBuffer } from './qrcode';
import type { TicketRecord } from './types';

function safePdfText(input?: string | null): string {
  if (!input) return '';
  // WinAnsi-safe sanitization so pdf-lib standard fonts never throw on emojis/non-latin chars
  return input.replace(/[^\x20-\x7E\xA0-\xFF]/g, '').trim();
}

/**
 * Generates a clean Pink & White single-page PDF ticket pass with embedded QR PNG,
 * attendee legal name, date of birth, minimum age policy, and venue metadata.
 */
export async function generateTicketPdfBuffer(ticket: TicketRecord): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([420, 640]); // Mobile-friendly portrait ticket card
  const { width, height } = page.getSize();

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const pink = rgb(1, 59 / 255, 154 / 255); // #FF3B9A
  const softPink = rgb(1, 229 / 255, 242 / 255); // #FFE5F2
  const ink = rgb(17 / 255, 17 / 255, 17 / 255); // #111111
  const muted = rgb(82 / 255, 82 / 255, 91 / 255); // #52525B
  const white = rgb(1, 1, 1);

  // Full pink canvas
  page.drawRectangle({ x: 0, y: 0, width, height, color: pink });

  // Top brand header
  const brand = 'LEMON MUSIC GROUP';
  const brandW = fontBold.widthOfTextAtSize(brand, 13);
  page.drawText(brand, {
    x: (width - brandW) / 2,
    y: height - 38,
    size: 13,
    font: fontBold,
    color: white,
  });

  // Main white ticket card with crisp black border
  const cardX = 24;
  const cardY = 26;
  const cardW = width - 48;
  const cardH = height - 84;
  page.drawRectangle({
    x: cardX,
    y: cardY,
    width: cardW,
    height: cardH,
    color: white,
    borderColor: ink,
    borderWidth: 2,
  });

  // Tier + Age Policy line
  const policyText = safePdfText(
    `${(ticket.tier_name || 'GENERAL ADMISSION').toUpperCase()}  |  ${formatAgePolicy(ticket.event_min_age).toUpperCase()}`
  );
  page.drawText(policyText, {
    x: cardX + 22,
    y: cardY + cardH - 34,
    size: 10,
    font: fontMono,
    color: pink,
  });

  // Event Title
  const titleText = safePdfText(ticket.event_title || 'Lemon Music Group Event').slice(0, 32);
  page.drawText(titleText, {
    x: cardX + 22,
    y: cardY + cardH - 64,
    size: 22,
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
    y: cardY + cardH - 88,
    size: 11,
    font: fontBold,
    color: ink,
  });
  page.drawText(venueLabel, {
    x: cardX + 22,
    y: cardY + cardH - 104,
    size: 11,
    font: fontRegular,
    color: muted,
  });

  // Soft pink QR frame
  const qrBoxX = cardX + 22;
  const qrBoxY = cardY + 178;
  const qrBoxW = cardW - 44;
  const qrBoxH = 248;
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
  const qrSize = 180;
  const qrX = (width - qrSize) / 2;
  const qrY = qrBoxY + 48;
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
  const codeW = fontMono.widthOfTextAtSize(codeText, 17);
  page.drawText(codeText, {
    x: (width - codeW) / 2,
    y: qrBoxY + 16,
    size: 17,
    font: fontMono,
    color: ink,
  });

  // Legal Name & DOB block
  page.drawText('LEGAL NAME (GOVERNMENT PHOTO ID CHECK)', {
    x: cardX + 22,
    y: cardY + 148,
    size: 8.5,
    font: fontMono,
    color: muted,
  });

  page.drawText(safePdfText(ticket.attendee_name), {
    x: cardX + 22,
    y: cardY + 124,
    size: 18,
    font: fontBold,
    color: ink,
  });

  if (ticket.attendee_dob) {
    page.drawText(safePdfText(`DOB: ${formatDobDisplay(ticket.attendee_dob)}`), {
      x: cardX + 22,
      y: cardY + 104,
      size: 10.5,
      font: fontMono,
      color: muted,
    });
  }

  // Bottom Government ID notice box
  page.drawRectangle({
    x: cardX + 22,
    y: cardY + 24,
    width: cardW - 44,
    height: 54,
    color: softPink,
    borderColor: ink,
    borderWidth: 1,
  });
  page.drawText('GOVERNMENT PHOTO ID REQUIRED AT ENTRY', {
    x: cardX + 34,
    y: cardY + 58,
    size: 8.5,
    font: fontBold,
    color: pink,
  });
  page.drawText('Bring valid Passport, ID Card, or Driver License matching this pass.', {
    x: cardX + 34,
    y: cardY + 40,
    size: 9,
    font: fontRegular,
    color: ink,
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
