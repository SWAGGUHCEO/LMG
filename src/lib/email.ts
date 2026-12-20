import nodemailer from 'nodemailer';
import { getGuardianDocumentTitle, getTicketComplianceBadge } from './compliance';
import { calculateAgeOnDate, formatDobDisplay } from './format';
import { generateQrBuffer } from './qrcode';
import { generateTicketPdfBuffer } from './ticket-pdf';
import type { TicketRecord } from './types';
import { getWalletCapabilities } from './wallet';

export function getEmailProvider(): 'resend' | 'smtp' | 'unconfigured' {
  if (process.env.RESEND_API_KEY?.trim()) return 'resend';
  if (
    process.env.SMTP_HOST?.trim() &&
    process.env.SMTP_USER?.trim() &&
    process.env.SMTP_PASS?.trim()
  ) {
    return 'smtp';
  }
  return 'unconfigured';
}

export function isEmailConfigured(): boolean {
  return getEmailProvider() !== 'unconfigured';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function sendTicketEmail(params: {
  to: string;
  tickets: TicketRecord[];
}): Promise<{ sent: boolean; provider: string; error?: string }> {
  const provider = getEmailProvider();
  if (provider === 'unconfigured' || params.tickets.length === 0) {
    return { sent: false, provider, error: 'Email provider not configured.' };
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.lemonmusicgroup.com').replace(
    /\/+$/,
    ''
  );
  const wallet = getWalletCapabilities();
  const primary = params.tickets[0];
  const eventTitle = primary.event_title || 'Lemon Music Group Event';
  const formattedDate = primary.event_date
    ? new Date(primary.event_date).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'TBA';
  const venueLine = [primary.venue_name, primary.city].filter(Boolean).join(', ');

  const qrItems = await Promise.all(
    params.tickets.map(async (t, idx) => ({
      ticket: t,
      cid: `lmg-qr-${idx}@lemonmusicgroup.com`,
      filename: `lemon-ticket-${t.ticket_code}.png`,
      pdfFilename: `lemon-ticket-${t.ticket_code}.pdf`,
      buffer: await generateQrBuffer(t.ticket_code),
      pdfBuffer: await generateTicketPdfBuffer(t),
    }))
  );

  const ticketCardsHtml = qrItems
    .map(({ ticket, cid }, idx) => {
      const passUrl = `${siteUrl}/tickets/${encodeURIComponent(ticket.ticket_code)}`;
      const guardianUrl = `${siteUrl}/tickets/${encodeURIComponent(ticket.ticket_code)}/guardian-pass`;
      const downloadUrl = `${siteUrl}/api/tickets/${encodeURIComponent(ticket.ticket_code)}/download`;
      const calendarUrl = `${siteUrl}/api/tickets/${encodeURIComponent(ticket.ticket_code)}/calendar`;
      const appleUrl = `${siteUrl}/api/tickets/${encodeURIComponent(ticket.ticket_code)}/wallet/apple`;
      const googleUrl = `${siteUrl}/api/tickets/${encodeURIComponent(ticket.ticket_code)}/wallet/google`;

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
      const showGuardianLink = Boolean(
        compliance.isMinor || ticket.event_guardian_pass_enabled || ticket.guardian_pass
      );
      const guardianLabel = getGuardianDocumentTitle(ticket.event_country_code);

      return `
        <div style="background:#FFFFFF;border:2px solid #111111;border-radius:16px;padding:24px;margin-bottom:20px;">
          <div style="font-size:12px;font-weight:700;color:#FF3B9A;text-transform:uppercase;letter-spacing:0.08em;">
            ${params.tickets.length > 1 ? `Ticket ${idx + 1} of ${params.tickets.length} · ` : ''}${escapeHtml(ticket.tier_name || 'General Admission')} · ${escapeHtml(compliance.badge)}
          </div>
          <h2 style="margin:8px 0 4px;font-size:22px;color:#111111;">${escapeHtml(eventTitle)}</h2>
          <p style="margin:0 0 18px;font-size:13px;color:#52525B;">${escapeHtml(formattedDate)} · ${escapeHtml(venueLine || 'TBA')}</p>

          <div style="background:#FFE5F2;border:2px dashed #111111;border-radius:14px;padding:20px;text-align:center;">
            <img src="cid:${cid}" alt="Ticket QR ${escapeHtml(ticket.ticket_code)}" width="220" height="220" style="display:block;margin:0 auto;border:2px solid #111111;border-radius:12px;background:#FFFFFF;padding:8px;" />
            <div style="margin-top:14px;font-family:monospace;font-size:20px;font-weight:700;letter-spacing:0.12em;color:#111111;">
              ${escapeHtml(ticket.ticket_code)}
            </div>
            <div style="margin-top:6px;font-size:15px;font-weight:700;color:#111111;">
              ${escapeHtml(ticket.attendee_name)}
            </div>
            ${
              ticket.attendee_dob
                ? `<div style="margin-top:2px;font-family:monospace;font-size:12px;color:#52525B;">DOB: ${escapeHtml(formatDobDisplay(ticket.attendee_dob))}</div>`
                : ''
            }
          </div>

          <p style="margin:16px 0;font-size:12px;color:#111111;background:#FFE5F2;padding:10px 12px;border-radius:10px;">
            <strong>Government ID Check:</strong> Bring valid official photo ID matching <strong>${escapeHtml(ticket.attendee_name)}</strong> at entry.
          </p>

          ${
            showGuardianLink
              ? `<p style="margin:0 0 16px;font-size:12px;color:#FFFFFF;background:#111111;padding:12px 14px;border-radius:10px;">
                  <strong>${escapeHtml(guardianLabel)}:</strong> ${escapeHtml(compliance.detail)}<br/>
                  <a href="${guardianUrl}" style="display:inline-block;margin-top:8px;color:#FFE5F2;font-weight:700;text-decoration:underline;">Open Digital Guardian Pass / Muttizettel Builder &rarr;</a>
                </p>`
              : ''
          }

          <div style="text-align:center;margin-top:16px;">
            <a href="${downloadUrl}" style="display:inline-block;background:#FF3B9A;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;padding:12px 22px;border-radius:999px;border:2px solid #111111;margin:4px;">
              Download Ticket (PDF)
            </a>
            <a href="${passUrl}" style="display:inline-block;background:#FFFFFF;color:#111111;text-decoration:none;font-weight:700;font-size:13px;padding:12px 18px;border-radius:999px;border:2px solid #111111;margin:4px;">
              Open Live Pass
            </a>
            ${
              wallet.apple
                ? `<a href="${appleUrl}" style="display:inline-block;background:#111111;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;padding:12px 18px;border-radius:999px;border:2px solid #111111;margin:4px;">Add to Apple Wallet</a>`
                : ''
            }
            ${
              wallet.google
                ? `<a href="${googleUrl}" style="display:inline-block;background:#111111;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;padding:12px 18px;border-radius:999px;border:2px solid #111111;margin:4px;">Add to Google Wallet</a>`
                : ''
            }
            <a href="${calendarUrl}" style="display:inline-block;background:#FFFFFF;color:#111111;text-decoration:none;font-weight:700;font-size:13px;padding:12px 18px;border-radius:999px;border:2px solid #111111;margin:4px;">
              Add to Calendar
            </a>
          </div>
        </div>
      `;
    })
    .join('');

  const html = `
    <!doctype html>
    <html>
      <body style="margin:0;padding:24px 16px;background:#FF3B9A;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111111;">
        <div style="max-width:560px;margin:0 auto;">
          <div style="text-align:center;padding:8px 0 20px;">
            <span style="font-size:13px;font-weight:800;letter-spacing:0.18em;color:#FFFFFF;">LEMON MUSIC GROUP</span>
            <h1 style="margin:10px 0 4px;font-size:28px;color:#FFFFFF;">Your QR Ticket${params.tickets.length > 1 ? 's Are' : ' Is'} Ready</h1>
          </div>
          ${ticketCardsHtml}
          <p style="text-align:center;font-size:11px;color:#FFFFFF;opacity:0.9;margin-top:16px;">
            Lemon Music Group · ${escapeHtml(siteUrl)}
          </p>
        </div>
      </body>
    </html>
  `;

  const subject = `Your Ticket: ${eventTitle} (${primary.ticket_code})`;
  const fromAddress =
    process.env.EMAIL_FROM?.trim() ||
    (provider === 'smtp'
      ? `Lemon Music Group <${process.env.SMTP_USER}>`
      : 'Lemon Music Group <tickets@lemonmusicgroup.com>');

  try {
    if (provider === 'resend') {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [params.to],
          subject,
          html,
          attachments: [
            ...qrItems.map((item) => ({
              filename: item.filename,
              content: item.buffer.toString('base64'),
              content_id: item.cid,
            })),
            ...qrItems.map((item) => ({
              filename: item.pdfFilename,
              content: item.pdfBuffer.toString('base64'),
            })),
          ],
        }),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        return { sent: false, provider, error: `Resend ${res.status}: ${errBody}` };
      }
      return { sent: true, provider };
    }

    const port = Number.parseInt(process.env.SMTP_PORT || '587', 10);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST!.trim(),
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER!.trim(),
        pass: process.env.SMTP_PASS!.trim(),
      },
    });

    await transporter.sendMail({
      from: fromAddress,
      to: params.to,
      subject,
      html,
      attachments: [
        ...qrItems.map((item) => ({
          filename: item.filename,
          content: item.buffer,
          cid: item.cid,
        })),
        ...qrItems.map((item) => ({
          filename: item.pdfFilename,
          content: item.pdfBuffer,
        })),
      ],
    });

    return { sent: true, provider };
  } catch (err) {
    return {
      sent: false,
      provider,
      error: err instanceof Error ? err.message : 'Email send failed.',
    };
  }
}

export async function sendStudioInquiryAlert(params: {
  name: string;
  email: string;
  identityType: string;
  engagement?: string;
  message: string;
}): Promise<void> {
  const provider = getEmailProvider();
  if (provider === 'unconfigured') return;

  const adminRecipient = process.env.ADMIN_NOTIFY_EMAIL?.trim() || 'contact@lemonmusicgroup.com';
  const fromAddress =
    process.env.EMAIL_FROM?.trim() ||
    (provider === 'smtp'
      ? `Lemon Music Group <${process.env.SMTP_USER}>`
      : 'Lemon Music Group <tickets@lemonmusicgroup.com>');

  const subject = `New Studio Inquiry: ${params.name} (${params.engagement || params.identityType})`;
  const html = `
    <div style="font-family:sans-serif;padding:20px;color:#111111;">
      <h2 style="margin:0 0 12px;">New Studio Inquiry</h2>
      <p><strong>Name:</strong> ${escapeHtml(params.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(params.email)}</p>
      <p><strong>Type:</strong> ${escapeHtml(params.identityType)}</p>
      ${params.engagement ? `<p><strong>Engagement:</strong> ${escapeHtml(params.engagement)}</p>` : ''}
      <p><strong>Message:</strong><br/>${escapeHtml(params.message).replace(/\n/g, '<br/>')}</p>
      <p style="margin-top:20px;"><a href="https://www.lemonmusicgroup.com/dashboard">Open Admin Dashboard</a></p>
    </div>
  `;

  try {
    if (provider === 'resend') {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [adminRecipient],
          reply_to: params.email,
          subject,
          html,
        }),
      });
      return;
    }

    const port = Number.parseInt(process.env.SMTP_PORT || '587', 10);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST!.trim(),
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER!.trim(),
        pass: process.env.SMTP_PASS!.trim(),
      },
    });
    await transporter.sendMail({
      from: fromAddress,
      to: adminRecipient,
      replyTo: params.email,
      subject,
      html,
    });
  } catch {
    // Non-blocking admin notification
  }
}

export async function sendDistributionApplicationAlert(params: {
  artistName: string;
  email: string;
  trackUrl: string;
  profileUrl: string;
  dealType: string;
  pitch: string;
}): Promise<void> {
  const provider = getEmailProvider();
  if (provider === 'unconfigured') return;

  const adminRecipient = process.env.ADMIN_NOTIFY_EMAIL?.trim() || 'contact@lemonmusicgroup.com';
  const fromAddress =
    process.env.EMAIL_FROM?.trim() ||
    (provider === 'smtp'
      ? `Lemon Music Group <${process.env.SMTP_USER}>`
      : 'Lemon Music Group <tickets@lemonmusicgroup.com>');

  const subject = `New A&R Submission: ${params.artistName} (${params.dealType})`;
  const html = `
    <div style="font-family:sans-serif;padding:20px;color:#111111;">
      <h2 style="margin:0 0 12px;">New Distribution / Roster Application</h2>
      <p><strong>Artist / Project:</strong> ${escapeHtml(params.artistName)}</p>
      <p><strong>Email:</strong> ${escapeHtml(params.email)}</p>
      <p><strong>Deal Type:</strong> ${escapeHtml(params.dealType)}</p>
      <p><strong>Private Track Link:</strong> <a href="${escapeHtml(params.trackUrl)}">${escapeHtml(params.trackUrl)}</a></p>
      <p><strong>Artist Profile:</strong> <a href="${escapeHtml(params.profileUrl)}">${escapeHtml(params.profileUrl)}</a></p>
      <p><strong>Pitch / Goal:</strong><br/>${escapeHtml(params.pitch).replace(/\n/g, '<br/>')}</p>
      <p style="margin-top:20px;"><a href="https://www.lemonmusicgroup.com/dashboard">Review in A&amp;R Dashboard</a></p>
    </div>
  `;

  try {
    if (provider === 'resend') {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [adminRecipient],
          reply_to: params.email,
          subject,
          html,
        }),
      });
      return;
    }

    const port = Number.parseInt(process.env.SMTP_PORT || '587', 10);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST!.trim(),
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER!.trim(),
        pass: process.env.SMTP_PASS!.trim(),
      },
    });
    await transporter.sendMail({
      from: fromAddress,
      to: adminRecipient,
      replyTo: params.email,
      subject,
      html,
    });
  } catch {
    // Non-blocking admin notification
  }
}
