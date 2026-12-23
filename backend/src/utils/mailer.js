import { env, isProd } from '../config/env.js';

export async function sendEmail({ to, subject, html, text }) {
  if (!env.RESEND_API_KEY) {
    if (isProd) {
      console.error(`❌ RESEND_API_KEY is missing. Could not send "${subject}" to ${to}`);
      throw new Error('Email service is not configured on the server.');
    }
    return false;
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [to],
      subject,
      html,
      text,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`❌ Resend email failed (${res.status}):`, errText);
    const err = new Error(`Resend (${res.status}): ${errText}`);
    err.status = 400;
    throw err;
  }

  return true;
}