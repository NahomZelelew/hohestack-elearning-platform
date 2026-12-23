import { env } from '../config/env.js';

export async function sendEmail({ to, subject, html, text }) {
  if (!env.RESEND_API_KEY) {
    const err = new Error('DIAGNOSTIC: RESEND_API_KEY is empty on hohestack-api Vercel!');
    err.status = 400;
    throw err;
  }

  const res = await fetch('https://resend.com', {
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
    const err = new Error(`DIAGNOSTIC Resend (${res.status}) from="${env.MAIL_FROM}" to="${to}": ${errText}`);
    err.status = 400;
    throw err;
  }

  return true;
}