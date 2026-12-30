import nodemailer from 'nodemailer';
import config from '../config/index.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

let transporter;

function isInvalidRecipientError(err) {
  const message = [
    err.message,
    err.response,
    err.code,
  ]
    .filter(Boolean)
    .join(' ');

  return /5\.1\.[01]|recipient address rejected|mailbox (?:not found|unavailable)|user unknown|no such user|email account.{0,40}does not exist|(?:email|address|recipient) (?:does not exist|not found|is invalid)|(?:invalid|not a valid) (?:email|recipient)/i.test(
    message
  );
}

function getTransporter() {
  const { smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass, smtpFrom } = config.email;
  if (!smtpHost || !smtpUser || !smtpPass || !smtpFrom) {
    throw new AppError('SMTP settings are incomplete', 503, 'EMAIL_NOT_CONFIGURED');
  }

  if (!transporter) {
    const cleanPass = smtpHost.includes('gmail') ? smtpPass.replace(/\s+/g, '') : smtpPass;
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: { user: smtpUser, pass: cleanPass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
  }
  return transporter;
}

function parseFromAddress(rawFrom) {
  const match = /^(.*)<([^>]+)>$/.exec((rawFrom || '').trim());
  if (match) {
    return { name: match[1].trim().replace(/^["']|["']$/g, ''), email: match[2].trim() };
  }
  return { name: 'CodeClash', email: (rawFrom || '').trim() };
}

async function sendViaBrevo({ to, subject, text, html }) {
  const from = parseFromAddress(config.email.smtpFrom || config.email.smtpUser);
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': config.email.brevoApiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: from,
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Brevo API error ${res.status}: ${body}`);
  }
}

async function sendViaResend({ to, subject, text, html }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.email.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: config.email.smtpFrom || 'CodeClash <onboarding@resend.dev>',
      to: [to],
      subject,
      text,
      html,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Resend API error ${res.status}: ${body}`);
  }
}

async function sendViaWebhook({ to, subject, text, html, code }) {
  const res = await fetch(config.email.webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(config.email.webhookSecret ? { 'x-webhook-secret': config.email.webhookSecret } : {}),
    },
    body: JSON.stringify({ to, subject, text, html, code }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Email webhook error ${res.status}: ${body}`);
  }
}

export async function sendVerificationCode({ to, code, expiresInMinutes }) {
  const subject = 'Verify your CodeClash email';
  const text = `Your CodeClash verification code is ${code}. It expires in ${expiresInMinutes} minutes.`;
  const html = `<p>Your CodeClash verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>This code expires in ${expiresInMinutes} minutes. If you did not create an account, you can ignore this email.</p>`;

  try {
    if (config.email.brevoApiKey) {
      await sendViaBrevo({ to, subject, text, html });
      return;
    }
    if (config.email.resendApiKey) {
      await sendViaResend({ to, subject, text, html });
      return;
    }
    if (config.email.webhookUrl) {
      await sendViaWebhook({ to, subject, text, html, code });
      return;
    }

    const mailer = getTransporter();
    await mailer.sendMail({
      from: config.email.smtpFrom,
      to,
      subject,
      text,
      html,
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (isInvalidRecipientError(err)) {
      throw new AppError('Email address is invalid or does not exist', 400, 'INVALID_EMAIL_ADDRESS');
    }
    logger.error(
      { err: { message: err.message, code: err.code, responseCode: err.responseCode } },
      'Email verification delivery failed'
    );
    throw new AppError('Verification email could not be delivered', 503, 'EMAIL_DELIVERY_FAILED');
  }
}
