const nodemailer = require('nodemailer');
const EmailTemplate = require('../models/EmailTemplate');
const WebsiteSettings = require('../models/WebsiteSettings');

function interpolateTemplate(text = '', variables = {}) {
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key) => {
    return variables[key] !== undefined && variables[key] !== null ? String(variables[key]) : '';
  });
}

async function getTransporter() {
  let host = process.env.SMTP_HOST;
  let port = Number(process.env.SMTP_PORT || 587);
  let user = process.env.SMTP_USER;
  let pass = process.env.SMTP_PASS;

  try {
    const settings = await WebsiteSettings.findOne()
      .select('+integrations.smtpPass')
      .lean();
    if (settings?.integrations?.smtpHost && settings?.integrations?.smtpUser) {
      host = settings.integrations.smtpHost;
      port = Number(settings.integrations.smtpPort || 587);
      user = settings.integrations.smtpUser;
      pass = settings.integrations.smtpPass || pass;
    }
  } catch {
    // ignore
  }

  if (host && user && pass && !user.startsWith('your_')) {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }
  return null;
}

async function sendTemplatedEmail({ to, templateSlug, variables = {}, fallbackSubject, fallbackHtml }) {
  if (!to) return { sent: false, mode: 'skipped' };

  let subject = fallbackSubject || 'Notification from EduPro Academy';
  let html = fallbackHtml || '<p>Hello from EduPro Academy</p>';

  try {
    const tpl = await EmailTemplate.findOne({ slug: templateSlug, isActive: true }).lean();
    if (tpl) {
      subject = interpolateTemplate(tpl.subject, variables);
      html = interpolateTemplate(tpl.bodyHtml, variables);
    } else {
      subject = interpolateTemplate(subject, variables);
      html = interpolateTemplate(html, variables);
    }
  } catch {
    subject = interpolateTemplate(subject, variables);
    html = interpolateTemplate(html, variables);
  }

  const transporter = await getTransporter();
  const from = process.env.EMAIL_FROM || '"EduPro Academy" <noreply@eduproacademy.com>';

  if (!transporter) {
    console.log(`[EmailService:Simulated] To: ${to} | Subject: ${subject}`);
    return { sent: true, mode: 'simulated', subject };
  }

  try {
    await transporter.sendMail({ from, to, subject, html });
    return { sent: true, mode: 'smtp', subject };
  } catch (err) {
    console.warn(`[EmailService] SMTP error (${err.message}). Logged locally.`);
    return { sent: false, mode: 'error', error: err.message };
  }
}

async function sendEmail({ to, subject, html }) {
  if (!to) return { sent: false, mode: 'skipped' };
  const transporter = await getTransporter();
  const from = process.env.EMAIL_FROM || '"IT Learning Institute" <noreply@eduproacademy.com>';

  if (!transporter) {
    return { sent: false, mode: 'simulated', subject };
  }

  try {
    await transporter.sendMail({ from, to, subject, html });
    return { sent: true, mode: 'smtp', subject };
  } catch (err) {
    console.warn(`[EmailService] SMTP error (${err.message}). Falling back cleanly.`);
    return { sent: false, mode: 'error', error: err.message };
  }
}

module.exports = { sendTemplatedEmail, sendEmail, interpolateTemplate };
