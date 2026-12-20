import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { getAgePolicy, getCountryConfig, normalizeCountryCode } from './compliance';
import { formatDobDisplay } from './format';
import { generateQrBuffer } from './qrcode';
import type { GuardianPassRecord, TicketRecord } from './types';

function safeWinAnsi(input?: string | null): string {
  if (!input) return '';
  return input
    .replace(/[—–]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E]/g, '')
    .trim();
}

function drawWrappedText(params: {
  page: PDFPage;
  text: string;
  x: number;
  y: number;
  maxWidth: number;
  font: PDFFont;
  size: number;
  lineHeight: number;
  color: ReturnType<typeof rgb>;
}): number {
  const words = safeWinAnsi(params.text).split(/\s+/).filter(Boolean);
  let line = '';
  let cursorY = params.y;

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (params.font.widthOfTextAtSize(candidate, params.size) <= params.maxWidth) {
      line = candidate;
    } else {
      if (line) {
        params.page.drawText(line, {
          x: params.x,
          y: cursorY,
          size: params.size,
          font: params.font,
          color: params.color,
        });
        cursorY -= params.lineHeight;
      }
      line = word;
    }
  }

  if (line) {
    params.page.drawText(line, {
      x: params.x,
      y: cursorY,
      size: params.size,
      font: params.font,
      color: params.color,
    });
    cursorY -= params.lineHeight;
  }

  return cursorY;
}

/**
 * Generates an English Pink & White editorial A4 Parental Consent & Adult Companion Authorization PDF
 * tailored to the event's country/region age policy and linked companion ticket.
 */
export async function generateGuardianPassPdfBuffer(params: {
  ticket: TicketRecord;
  guardianPass: GuardianPassRecord;
}): Promise<Buffer> {
  const { ticket, guardianPass } = params;
  const countryCode = normalizeCountryCode(
    guardianPass.country_code || ticket.event_country_code || 'US'
  );
  const countryConfig = getCountryConfig(countryCode);
  const policy = getAgePolicy(
    countryCode,
    ticket.event_age_policy_code,
    ticket.event_min_age ?? 16
  );

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]);
  const { width, height } = page.getSize();

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const pink = rgb(1, 59 / 255, 154 / 255);
  const softPink = rgb(1, 229 / 255, 242 / 255);
  const ink = rgb(17 / 255, 17 / 255, 17 / 255);
  const muted = rgb(82 / 255, 82 / 255, 91 / 255);
  const white = rgb(1, 1, 1);

  const margin = 36;
  const contentW = width - margin * 2;

  const headerH = 92;
  page.drawRectangle({ x: 0, y: height - headerH, width, height: headerH, color: pink });
  page.drawLine({
    start: { x: 0, y: height - headerH },
    end: { x: width, y: height - headerH },
    thickness: 2,
    color: ink,
  });

  page.drawText('LEMON MUSIC GROUP', {
    x: margin,
    y: height - 30,
    size: 10,
    font: fontMono,
    color: white,
  });

  const badgeLabel = `DIGITAL GUARDIAN PASS - ${countryConfig.shortLabel}`;
  const badgeW = fontMono.widthOfTextAtSize(safeWinAnsi(badgeLabel), 9) + 18;
  page.drawRectangle({
    x: width - margin - badgeW,
    y: height - 38,
    width: badgeW,
    height: 20,
    color: white,
    borderColor: ink,
    borderWidth: 1.5,
  });
  page.drawText(safeWinAnsi(badgeLabel), {
    x: width - margin - badgeW + 9,
    y: height - 31,
    size: 9,
    font: fontMono,
    color: ink,
  });

  page.drawText('PARENTAL CONSENT & GUARDIAN AUTHORIZATION', {
    x: margin,
    y: height - 62,
    size: 16.5,
    font: fontBold,
    color: white,
  });

  const subTitle = `Event Companion Delegation & Youth Admission Form - ${policy.label}`;
  page.drawText(safeWinAnsi(subTitle).slice(0, 92), {
    x: margin,
    y: height - 80,
    size: 9.5,
    font: fontRegular,
    color: white,
  });

  const eventBoxY = height - headerH - 118;
  const eventBoxH = 102;
  page.drawRectangle({
    x: margin,
    y: eventBoxY,
    width: contentW,
    height: eventBoxH,
    color: softPink,
    borderColor: ink,
    borderWidth: 1.8,
  });

  const formattedDate = ticket.event_date
    ? new Date(ticket.event_date).toLocaleDateString('en-US', {
        weekday: 'short',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : 'TBA';

  page.drawText('EVENT & TICKET REFERENCE', {
    x: margin + 14,
    y: eventBoxY + eventBoxH - 18,
    size: 8.5,
    font: fontMono,
    color: pink,
  });
  page.drawText(safeWinAnsi(ticket.event_title || 'Lemon Music Group Event').slice(0, 44), {
    x: margin + 14,
    y: eventBoxY + eventBoxH - 36,
    size: 14,
    font: fontBold,
    color: ink,
  });
  page.drawText(
    safeWinAnsi(`${formattedDate}  |  ${ticket.venue_name || 'TBA'}, ${ticket.city || ''}`),
    {
      x: margin + 14,
      y: eventBoxY + eventBoxH - 53,
      size: 9.5,
      font: fontRegular,
      color: ink,
    }
  );
  page.drawText(safeWinAnsi(`Age Policy: ${policy.label}`).slice(0, 68), {
    x: margin + 14,
    y: eventBoxY + eventBoxH - 69,
    size: 8.8,
    font: fontBold,
    color: muted,
  });
  page.drawText(
    safeWinAnsi(
      `Minor Ticket: ${ticket.ticket_code}   |   Companion Ticket: ${guardianPass.companion_ticket_code || 'N/A'}`
    ),
    {
      x: margin + 14,
      y: eventBoxY + 12,
      size: 8.8,
      font: fontMono,
      color: ink,
    }
  );

  const qrPng = await generateQrBuffer(ticket.ticket_code);
  const qrImg = await pdfDoc.embedPng(qrPng);
  const qrSize = 78;
  const qrX = margin + contentW - qrSize - 12;
  const qrY = eventBoxY + 12;
  page.drawRectangle({
    x: qrX - 4,
    y: qrY - 4,
    width: qrSize + 8,
    height: qrSize + 8,
    color: white,
    borderColor: ink,
    borderWidth: 1.2,
  });
  page.drawImage(qrImg, { x: qrX, y: qrY, width: qrSize, height: qrSize });

  const drawSectionBox = (opts: {
    topY: number;
    boxH: number;
    heading: string;
    rows: Array<{ label: string; value: string }>;
    badge?: string;
  }) => {
    const bottomY = opts.topY - opts.boxH;
    page.drawRectangle({
      x: margin,
      y: bottomY,
      width: contentW,
      height: opts.boxH,
      color: white,
      borderColor: ink,
      borderWidth: 1.5,
    });
    page.drawRectangle({
      x: margin,
      y: opts.topY - 24,
      width: contentW,
      height: 24,
      color: ink,
    });
    page.drawText(safeWinAnsi(opts.heading), {
      x: margin + 12,
      y: opts.topY - 16,
      size: 9.5,
      font: fontMono,
      color: white,
    });
    if (opts.badge) {
      const bText = safeWinAnsi(opts.badge);
      const bW = fontMono.widthOfTextAtSize(bText, 8);
      page.drawText(bText, {
        x: margin + contentW - bW - 12,
        y: opts.topY - 16,
        size: 8,
        font: fontMono,
        color: softPink,
      });
    }

    let rowY = opts.topY - 42;
    for (const row of opts.rows) {
      page.drawText(safeWinAnsi(row.label), {
        x: margin + 12,
        y: rowY,
        size: 8.5,
        font: fontBold,
        color: muted,
      });
      page.drawText(safeWinAnsi(row.value).slice(0, 68), {
        x: margin + 155,
        y: rowY,
        size: 10,
        font: fontBold,
        color: ink,
      });
      rowY -= 19;
    }
    return bottomY;
  };

  let cursorY = drawSectionBox({
    topY: eventBoxY - 14,
    boxH: 88,
    heading: '1. MINOR ATTENDEE DETAILS',
    rows: [
      { label: 'Full Legal Name:', value: guardianPass.minor_full_name },
      { label: 'Date of Birth:', value: formatDobDisplay(guardianPass.minor_dob) },
      { label: 'Residential Address:', value: guardianPass.minor_address },
    ],
  });

  const parentConfirmedLabel = guardianPass.parent_confirmed_at
    ? `DIGITALLY CONFIRMED (${new Date(guardianPass.parent_confirmed_at).toLocaleDateString('en-US')})`
    : 'PARENT SIGNATURE REQUIRED';

  cursorY = drawSectionBox({
    topY: cursorY - 12,
    boxH: 106,
    heading: '2. PARENT / LEGAL GUARDIAN',
    badge: parentConfirmedLabel,
    rows: [
      { label: 'Full Legal Name:', value: guardianPass.parent_full_name },
      { label: 'Emergency Phone:', value: guardianPass.parent_phone },
      { label: 'Address:', value: guardianPass.parent_address },
      { label: 'Email:', value: guardianPass.parent_email || '-' },
    ],
  });

  cursorY = drawSectionBox({
    topY: cursorY - 12,
    boxH: 106,
    heading: `3. DESIGNATED ADULT COMPANION (${policy.adultAge}+)`,
    badge: guardianPass.companion_ticket_code
      ? `TICKET: ${guardianPass.companion_ticket_code}`
      : undefined,
    rows: [
      { label: 'Full Legal Name:', value: guardianPass.companion_full_name },
      { label: 'Date of Birth:', value: formatDobDisplay(guardianPass.companion_dob) },
      { label: 'Linked Event Ticket:', value: guardianPass.companion_ticket_code || 'Pending Link' },
      { label: 'Email:', value: guardianPass.companion_email || '-' },
    ],
  });

  const declTopY = cursorY - 12;
  const declBoxH = 148;
  const declBottomY = declTopY - declBoxH;

  page.drawRectangle({
    x: margin,
    y: declBottomY,
    width: contentW,
    height: declBoxH,
    color: softPink,
    borderColor: ink,
    borderWidth: 1.5,
  });

  page.drawText('4. AUTHORIZATION STATEMENT & VENUE ENTRY PRIVACY NOTICE', {
    x: margin + 12,
    y: declTopY - 18,
    size: 9,
    font: fontMono,
    color: pink,
  });

  const declarationText = `As parent or legal guardian of the minor named above, I delegate supervision and authorize the designated ${policy.adultAge}+ adult companion named in Section 3 to accompany, supervise, and remain responsible for the minor throughout the above event in accordance with local youth protection laws and venue policies. I confirm I am personally reachable at the emergency phone number listed above for the duration of the event and that both attendees will arrive and depart together.`;

  let textY = drawWrappedText({
    page,
    text: declarationText,
    x: margin + 12,
    y: declTopY - 34,
    maxWidth: contentW - 24,
    font: fontRegular,
    size: 8.6,
    lineHeight: 12,
    color: ink,
  });

  const privacyText =
    'PRIVACY & PHYSICAL ID CHECK: No ID card images were uploaded to or stored by Lemon Music Group. At venue entry, present: (1) this signed authorization form, (2) original government photo IDs for both the minor and the linked adult companion, and (3) any parent verification required by local law or venue policy.';

  textY -= 4;
  drawWrappedText({
    page,
    text: privacyText,
    x: margin + 12,
    y: textY,
    maxWidth: contentW - 24,
    font: fontBold,
    size: 8.2,
    lineHeight: 11.5,
    color: ink,
  });

  const sigLineY = declBottomY - 52;
  const colW = (contentW - 24) / 2;

  page.drawLine({
    start: { x: margin, y: sigLineY },
    end: { x: margin + colW, y: sigLineY },
    thickness: 1.2,
    color: ink,
  });
  page.drawText('Place, Date & Signature of Parent / Legal Guardian', {
    x: margin,
    y: sigLineY - 13,
    size: 8,
    font: fontBold,
    color: muted,
  });

  const rightColX = margin + colW + 24;
  page.drawLine({
    start: { x: rightColX, y: sigLineY },
    end: { x: rightColX + colW, y: sigLineY },
    thickness: 1.2,
    color: ink,
  });
  page.drawText(`Place, Date & Signature of Adult Companion (${policy.adultAge}+)`, {
    x: rightColX,
    y: sigLineY - 13,
    size: 8,
    font: fontBold,
    color: muted,
  });

  page.drawText(
    safeWinAnsi(
      `Generated by Lemon Music Group (lemonmusicgroup.com)  -  Minor Ticket: ${ticket.ticket_code}  -  No ID photos stored online`
    ),
    {
      x: margin,
      y: 22,
      size: 7.5,
      font: fontMono,
      color: muted,
    }
  );

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
