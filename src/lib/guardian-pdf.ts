import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { getAgePolicy, getCountryConfig, normalizeCountryCode } from './compliance';
import { formatDobDisplay } from './format';
import { generateQrBuffer } from './qrcode';
import type { GuardianPassRecord, TicketRecord } from './types';

function safeWinAnsi(input?: string | null): string {
  if (!input) return '';
  return input
    .replace(/€/g, 'EUR')
    .replace(/[—–]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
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
 * Generates an auto-localized Pink & White editorial A4 PDF:
 * - DE events: German § 1 Abs. 1 Nr. 4 / § 5 JuSchG Muttizettel (Erziehungsbeauftragung)
 * - AT_CH / UK / US / INTL events: International Parental Consent & Adult Companion Authorization
 */
export async function generateGuardianPassPdfBuffer(params: {
  ticket: TicketRecord;
  guardianPass: GuardianPassRecord;
}): Promise<Buffer> {
  const { ticket, guardianPass } = params;
  const countryCode = normalizeCountryCode(
    guardianPass.country_code || ticket.event_country_code || 'DE'
  );
  const countryConfig = getCountryConfig(countryCode);
  const policy = getAgePolicy(
    countryCode,
    ticket.event_age_policy_code,
    ticket.event_min_age ?? 16
  );
  const isGerman = countryCode === 'DE';

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]); // Standard A4 portrait
  const { width, height } = page.getSize();

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const pink = rgb(1, 59 / 255, 154 / 255); // #FF3B9A
  const softPink = rgb(1, 229 / 255, 242 / 255); // #FFE5F2
  const ink = rgb(17 / 255, 17 / 255, 17 / 255); // #111111
  const muted = rgb(82 / 255, 82 / 255, 91 / 255); // #52525B
  const white = rgb(1, 1, 1);

  const margin = 36;
  const contentW = width - margin * 2;

  // Top Editorial Pink Header Band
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

  const badgeLabel = isGerman
    ? '§ 1 ABS. 1 NR. 4 / § 5 JUSCHG'
    : `DIGITAL GUARDIAN PASS · ${countryConfig.shortLabel}`;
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

  const mainTitle = isGerman
    ? 'ERZIEHUNGSBEAUFTRAGUNG (MUTTIZETTEL)'
    : 'PARENTAL CONSENT & GUARDIAN AUTHORIZATION';
  page.drawText(safeWinAnsi(mainTitle), {
    x: margin,
    y: height - 62,
    size: 17,
    font: fontBold,
    color: white,
  });

  const subTitle = isGerman
    ? 'Übertragung von Erziehungsaufgaben gemäß Jugendschutzgesetz (JuSchG)'
    : `Localized Event Companion Authorization · ${policy.label}`;
  page.drawText(safeWinAnsi(subTitle).slice(0, 92), {
    x: margin,
    y: height - 80,
    size: 9.5,
    font: fontRegular,
    color: white,
  });

  // Event & QR Reference Card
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
    ? new Date(ticket.event_date).toLocaleDateString(isGerman ? 'de-DE' : 'en-US', {
        weekday: 'short',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : 'TBA';

  page.drawText(safeWinAnsi(isGerman ? 'VERANSTALTUNG / EVENT' : 'EVENT & TICKET REFERENCE'), {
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
  page.drawText(
    safeWinAnsi(
      `${isGerman ? 'Altersregel' : 'Age Policy'}: ${policy.label}`
    ).slice(0, 68),
    {
      x: margin + 14,
      y: eventBoxY + eventBoxH - 69,
      size: 8.8,
      font: fontBold,
      color: muted,
    }
  );
  page.drawText(
    safeWinAnsi(
      `${isGerman ? 'Ticket Minderjährige/r' : 'Minor Ticket'}: ${ticket.ticket_code}   |   ${
        isGerman ? 'Ticket Begleitperson' : 'Companion Ticket'
      }: ${guardianPass.companion_ticket_code || 'N/A'}`
    ),
    {
      x: margin + 14,
      y: eventBoxY + 12,
      size: 8.8,
      font: fontMono,
      color: ink,
    }
  );

  // Embed QR code pointing to minor's ticket code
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

  // Section 1: Minor
  let cursorY = drawSectionBox({
    topY: eventBoxY - 14,
    boxH: 88,
    heading: isGerman
      ? '1. MINDERJÄHRIGE PERSON (BESUCHER/IN)'
      : '1. MINOR ATTENDEE DETAILS',
    rows: [
      {
        label: isGerman ? 'Vollständiger Name:' : 'Full Legal Name:',
        value: guardianPass.minor_full_name,
      },
      {
        label: isGerman ? 'Geburtsdatum:' : 'Date of Birth:',
        value: formatDobDisplay(guardianPass.minor_dob),
      },
      {
        label: isGerman ? 'Wohnanschrift:' : 'Residential Address:',
        value: guardianPass.minor_address,
      },
    ],
  });

  // Section 2: Parent / Legal Guardian
  const parentConfirmedLabel = guardianPass.parent_confirmed_at
    ? isGerman
      ? `ONLINE BESTÄTIGT (${new Date(guardianPass.parent_confirmed_at).toLocaleDateString('de-DE')})`
      : `DIGITALLY CONFIRMED (${new Date(guardianPass.parent_confirmed_at).toLocaleDateString('en-US')})`
    : isGerman
      ? 'UNTERSCHRIFT ERFORDERLICH'
      : 'PARENT SIGNATURE REQUIRED';

  cursorY = drawSectionBox({
    topY: cursorY - 12,
    boxH: 106,
    heading: isGerman
      ? '2. PERSONENSORGEBERECHTIGTE PERSON (ELTERNTEIL)'
      : '2. PARENT / LEGAL GUARDIAN',
    badge: parentConfirmedLabel,
    rows: [
      {
        label: isGerman ? 'Vollständiger Name:' : 'Full Legal Name:',
        value: guardianPass.parent_full_name,
      },
      {
        label: isGerman ? 'Notfall-Telefon:' : 'Emergency Phone:',
        value: guardianPass.parent_phone,
      },
      {
        label: isGerman ? 'Wohnanschrift:' : 'Address:',
        value: guardianPass.parent_address,
      },
      {
        label: 'E-Mail:',
        value: guardianPass.parent_email || '-',
      },
    ],
  });

  // Section 3: Designated Adult Companion
  cursorY = drawSectionBox({
    topY: cursorY - 12,
    boxH: 106,
    heading: isGerman
      ? `3. ERZIEHUNGSBEAUFTRAGTE PERSON (${policy.adultAge}+ BEGLEITPERSON)`
      : `3. DESIGNATED ADULT COMPANION (${policy.adultAge}+)`,
    badge: guardianPass.companion_ticket_code
      ? `TICKET: ${guardianPass.companion_ticket_code}`
      : undefined,
    rows: [
      {
        label: isGerman ? 'Vollständiger Name:' : 'Full Legal Name:',
        value: guardianPass.companion_full_name,
      },
      {
        label: isGerman ? 'Geburtsdatum:' : 'Date of Birth:',
        value: formatDobDisplay(guardianPass.companion_dob),
      },
      {
        label: isGerman ? 'Verknüpftes Ticket:' : 'Linked Event Ticket:',
        value: guardianPass.companion_ticket_code || 'Pending Link',
      },
      {
        label: 'E-Mail:',
        value: guardianPass.companion_email || '-',
      },
    ],
  });

  // Section 4: Legal Declaration & Strict Privacy / Physical ID Notice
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

  page.drawText(
    safeWinAnsi(
      isGerman
        ? '4. RECHTLICHE ERKLÄRUNG & EINLASS-HINWEIS (DATENSCHUTZ)'
        : '4. AUTHORIZATION STATEMENT & VENUE ENTRY PRIVACY NOTICE'
    ),
    {
      x: margin + 12,
      y: declTopY - 18,
      size: 9,
      font: fontMono,
      color: pink,
    }
  );

  const declarationText = isGerman
    ? 'Hiermit übertrage ich als Personensorgeberechtigte/r für die oben genannte Veranstaltung die Erziehungsaufgaben im Sinne von § 1 Abs. 1 Nr. 4 JuSchG an die unter Punkt 3 genannte volljährige Begleitperson. Ich kenne die Begleitperson persönlich, halte sie für ausreichend reif und zuverlässig, und bin während der Veranstaltung telefonisch erreichbar. Der/die Minderjährige erscheint gemeinsam mit der Begleitperson und verlässt die Veranstaltung gemeinsam mit ihr.'
    : `As parent or legal guardian of the minor named above, I authorize the designated ${policy.adultAge}+ adult companion named in Section 3 to accompany, supervise, and remain responsible for the minor throughout the above event in accordance with local venue policies and applicable law. I confirm I am reachable at the emergency phone number listed above for the duration of the event.`;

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

  const privacyText = isGerman
    ? 'DATENSCHUTZ & AUSWEISKONTROLLE: Es wurden keine Ausweiskopien auf Lemon Music Group hochgeladen oder gespeichert. Bitte beim Einlass vorlegen: (1) dieses ausgefüllte und unterschriebene Formular, (2) Original-Lichtbildausweise der minderjährigen und der volljährigen Person, (3) Ausweiskopie des unterschreibenden Elternteils zur Unterschriftsprüfung gemäß Hausrecht.'
    : 'PRIVACY & PHYSICAL ID CHECK: No ID card images were uploaded to or stored by Lemon Music Group. At venue entry, present: (1) this signed authorization form, (2) original government photo IDs for both the minor and the linked adult companion, and (3) any parent verification required by local law or venue policy.';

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

  // Section 5: Dual Signature Lines
  const sigLineY = declBottomY - 52;
  const colW = (contentW - 24) / 2;

  page.drawLine({
    start: { x: margin, y: sigLineY },
    end: { x: margin + colW, y: sigLineY },
    thickness: 1.2,
    color: ink,
  });
  page.drawText(
    safeWinAnsi(
      isGerman
        ? 'Ort, Datum & Unterschrift Elternteil / Erziehungsberechtigte/r'
        : 'Place, Date & Signature of Parent / Legal Guardian'
    ),
    {
      x: margin,
      y: sigLineY - 13,
      size: 8,
      font: fontBold,
      color: muted,
    }
  );

  const rightColX = margin + colW + 24;
  page.drawLine({
    start: { x: rightColX, y: sigLineY },
    end: { x: rightColX + colW, y: sigLineY },
    thickness: 1.2,
    color: ink,
  });
  page.drawText(
    safeWinAnsi(
      isGerman
        ? `Ort, Datum & Unterschrift Begleitperson (${policy.adultAge}+)`
        : `Place, Date & Signature of Adult Companion (${policy.adultAge}+)`
    ),
    {
      x: rightColX,
      y: sigLineY - 13,
      size: 8,
      font: fontBold,
      color: muted,
    }
  );

  // Footer
  page.drawText(
    safeWinAnsi(
      `Generated by Lemon Music Group (lemonmusicgroup.com)  ·  Minor Ticket: ${ticket.ticket_code}  ·  No ID photos stored online`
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
