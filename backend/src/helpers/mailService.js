const nodemailer = require('nodemailer');
const { config } = require('../config');

let transporter = null;

function getTransporter() {
  if (!config.gmailUser || !config.gmailAppPassword) {
    const err = new Error(
      'Email service is not configured. Set RESEND_API_KEY or GMAIL_USER and GMAIL_APP_PASSWORD.'
    );
    err.statusCode = 503;
    throw err;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: config.gmailUser,
        pass: config.gmailAppPassword,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }
  return transporter;
}

function buildPasswordResetEmail({ fullName, code }) {
  const safeName = fullName || 'AguaVita User';
  return {
    subject: 'Your AguaVita 4-Digit Password Reset Code',
    text: `Hello ${safeName},\n\nYour 4-digit password reset verification code is: ${code}\n\nThis code expires in 10 minutes. If you did not request a password reset, you can ignore this email.\n\n- AguaVita Water Refilling Station`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
        <h2 style="color: #0b1526; margin: 0 0 8px;">Password Reset Verification</h2>
        <p style="color: #475569; font-size: 14px; line-height: 1.5;">
          Hello <strong>${safeName}</strong>, use the 4-digit verification code below to reset your AguaVita account password:
        </p>
        <div style="margin: 24px 0; padding: 18px; text-align: center; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 10px;">
          <span style="font-size: 34px; font-weight: 800; letter-spacing: 10px; color: #0284c7;">${code}</span>
        </div>
        <p style="color: #64748b; font-size: 12.5px;">
          This code expires in <strong>10 minutes</strong>. If you did not request this, please ignore this email.
        </p>
      </div>
    `,
  };
}

async function sendViaResend({ to, subject, text, html }) {
  const from = config.resendFromEmail || 'AguaVita Water Station <onboarding@resend.dev>';
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [to], subject, text, html }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const err = new Error(body.message || `Failed to send email via Resend (${response.status}).`);
    err.statusCode = 502;
    throw err;
  }
}

async function sendViaGmail({ to, subject, text, html }) {
  const mailer = getTransporter();
  await mailer.sendMail({
    from: `"AguaVita Water Station" <${config.gmailUser}>`,
    to,
    subject,
    text,
    html,
  });
}

async function sendPasswordResetCodeEmail({ to, fullName, code }) {
  const email = buildPasswordResetEmail({ fullName, code });

  if (config.resendApiKey) {
    await sendViaResend({ to, ...email });
    return;
  }

  await sendViaGmail({ to, ...email });
}

module.exports = { sendPasswordResetCodeEmail };
