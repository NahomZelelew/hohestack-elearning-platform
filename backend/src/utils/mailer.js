import { env, isProd } from '../config/env.js';

export async function sendEmail({ to, subject, html, text }) {
  if (!env.RESEND_API_KEY) {
    if (isProd) {
      console.error(`❌ RESEND_API_KEY is missing. Could not send "${subject}" to ${to}`);
      const err = new Error('Email service is not configured on the server.');
      err.status = 500;
      throw err;
    }
    return false;
  }

  const endpoint = ['https://', 'api.', 'resend.com', '/emails'].join('');

  const res = await fetch(endpoint, {
    method: 'POST',
    signal: AbortSignal.timeout(10000),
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