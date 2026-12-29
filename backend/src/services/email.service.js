import nodemailer from 'nodemailer';
import config from '../config/index.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

let transporter;

function getTransporter() {
  const { smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass, smtpFrom } = config.email;
  if (!smtpHost || !smtpUser || !smtpPass || !smtpFrom) {
    throw new AppError('SMTP settings are incomplete', 503, 'EMAIL_NOT_CONFIGURED');
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: { user: smtpUser, pass: smtpPass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
  }
  return transporter;
}

export async function sendVerificationCode({ to, code, expiresInMinutes }) {
  const mailer = getTransporter();
  try {
    await mailer.sendMail({
      from: config.email.smtpFrom,
      to,
      subject: 'Verify your CodeClash email',
      text: `Your CodeClash verification code is ${code}. It expires in ${expiresInMinutes} minutes.`,
      html: `<p>Your CodeClash verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>This code expires in ${expiresInMinutes} minutes. If you did not create an account, you can ignore this email.</p>`,
    });
  } catch (err) {
    logger.error(
      { err: { message: err.message, code: err.code } },
      'Email verification delivery failed'
    );
    throw new AppError('Verification email could not be delivered', 503, 'EMAIL_DELIVERY_FAILED');
  }
}
