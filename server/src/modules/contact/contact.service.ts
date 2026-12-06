import { env } from '../../config/env.js';
import logger from '../../core/logger/logger.js';
import { sendRenderedEmail } from '../../infrastructure/mail/mailer.js';
import type { ContactSubmissionInput } from './contact.schema.js';

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export const contactService = {
  async submitInquiry(input: ContactSubmissionInput): Promise<void> {
    const recipient = env.ADMIN_EMAIL || env.SMTP_FROM;
    const phoneDisplay = input.phone?.trim() ? input.phone.trim() : 'Not provided';
    const cleanSubject = input.subject.replace(/[\r\n]+/g, ' ').trim();

    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
        <h2 style="margin-bottom: 12px;">New Contact Us Inquiry — Prem Electronics</h2>
        <p><strong>Name:</strong> ${escapeHtml(input.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(input.email)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(phoneDisplay)}</p>
        <p><strong>Subject:</strong> ${escapeHtml(cleanSubject)}</p>
        <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 16px 0;" />
        <p style="white-space: pre-wrap;">${escapeHtml(input.message)}</p>
      </div>
    `.trim();

    const text = [
      'New Contact Us Inquiry — Prem Electronics',
      `Name: ${input.name}`,
      `Email: ${input.email}`,
      `Phone: ${phoneDisplay}`,
      `Subject: ${cleanSubject}`,
      '',
      input.message,
    ].join('\n');

    await sendRenderedEmail({
      to: recipient,
      replyTo: input.email,
      subject: `[Contact Us] ${cleanSubject} — ${input.name}`,
      html,
      text,
    });

    logger.info('Contact Us inquiry dispatched.', {
      subject: cleanSubject,
      recipientConfiguredViaAdminEmail: Boolean(env.ADMIN_EMAIL),
    });
  },
};
