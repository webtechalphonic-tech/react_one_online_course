const crypto = require('crypto');
const WebsiteSettings = require('../models/WebsiteSettings');
const { sendEmail } = require('./emailService');

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtpCode(otp) {
  return crypto
    .createHash('sha256')
    .update(`${String(otp).trim()}:${process.env.ADMIN_JWT_SECRET || 'edupro_otp_salt'}`)
    .digest('hex');
}

function verifyOtpHash(candidateOtp, storedHash) {
  if (!candidateOtp || !storedHash) return false;
  const candidateHash = hashOtpCode(candidateOtp);
  if (candidateHash.length !== storedHash.length) return false;
  return crypto.timingSafeEqual(Buffer.from(candidateHash), Buffer.from(storedHash));
}

function maskPhone(phone = '') {
  const digits = String(phone).replace(/[^0-9]/g, '');
  if (digits.length <= 4) return digits || 'Not set';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

function maskEmail(email = '') {
  const clean = String(email).trim();
  const [local, domain] = clean.split('@');
  if (!local || !domain) return clean || 'Not set';
  const visible = local.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(3, Math.min(8, local.length - 2)))}@${domain}`;
}

async function getSiteSmtpContext() {
  const site = await WebsiteSettings.findOne().select('+integrations.smtpPass').lean();
  const envLive = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  const dbLive = Boolean(
    site?.integrations?.smtpHost &&
      site?.integrations?.smtpUser &&
      site?.integrations?.smtpPass
  );
  const verifiedSiteEmail =
    (site?.contactEmail && !site.contactEmail.endsWith('@eduproacademy.com')
      ? site.contactEmail
      : '') ||
    site?.integrations?.smtpUser ||
    process.env.SMTP_USER ||
    '';

  return {
    hasLiveSmtp: envLive || dbLive,
    verifiedSiteEmail: String(verifiedSiteEmail).trim().toLowerCase(),
  };
}

async function hasLiveSmtpConfig() {
  const ctx = await getSiteSmtpContext();
  return ctx.hasLiveSmtp;
}

async function resolveEffective2FaEmail(admin) {
  const explicit = String(admin.twoFactorEmail || '').trim().toLowerCase();
  const fallbackAdminEmail = String(admin.email || '').trim().toLowerCase();
  const { verifiedSiteEmail } = await getSiteSmtpContext();

  if (explicit && !explicit.endsWith('@eduproacademy.com')) {
    return explicit;
  }
  if (verifiedSiteEmail) {
    return verifiedSiteEmail;
  }
  return explicit || fallbackAdminEmail;
}

function buildOtpEmailHtml(otpCode, subtitle = 'Use the 6-digit verification code below to sign in to your Admin Portal.') {
  return `
    <div style="font-family:Poppins,Arial,sans-serif;max-width:500px;margin:0 auto;padding:32px;border:1px solid #e2e8f0;border-radius:20px;background:#ffffff;">
      <div style="margin-bottom:18px;">
        <span style="display:inline-block;padding:6px 14px;border-radius:999px;background:#FFF4EF;color:#E05A2B;font-size:11px;font-weight:700;letter-spacing:0.6px;">
          IT LEARNING INSTITUTE • ADMIN SECURITY
        </span>
      </div>
      <h2 style="margin:0 0 8px;color:#111827;font-size:22px;font-weight:800;">Your Verification Code</h2>
      <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 22px;">
        ${subtitle}
      </p>
      <div style="padding:20px;border-radius:16px;background:#111827;color:#ffffff;text-align:center;font-size:32px;font-weight:800;letter-spacing:10px;">
        ${otpCode}
      </div>
      <p style="color:#94a3b8;font-size:12px;margin:20px 0 0;">
        Valid for 10 minutes. Never share this security code with anyone.
      </p>
    </div>
  `;
}

/**
 * Dispatches a 6-digit 2FA verification code strictly to the admin's real Email or Mobile SMS.
 * NEVER returns or exposes the OTP code in the API response or application logs.
 */
async function dispatchAdmin2FaOtp({ admin, channel = 'phone', otpCode }) {
  const targetPhone = String(admin.twoFactorPhone || admin.phone || '').trim();
  const targetEmail = await resolveEffective2FaEmail(admin);
  const { hasLiveSmtp } = await getSiteSmtpContext();

  if (channel === 'email') {
    if (!targetEmail) {
      throw new Error('No 2FA verification email is configured for this account.');
    }
    const mailResult = await sendEmail({
      to: targetEmail,
      subject: `${otpCode} is your IT Learning Admin verification code`,
      html: buildOtpEmailHtml(otpCode),
    });

    if (!mailResult?.sent) {
      throw new Error(
        'Email delivery failed. Please verify your SMTP App Password in Contact & SMTP settings.'
      );
    }

    return {
      channel: 'email',
      maskedDestination: maskEmail(targetEmail),
      deliveredLive: true,
      deliveryNote: `Verification code sent to ${maskEmail(targetEmail)}`,
    };
  }

  // Channel: Mobile Phone SMS (Fast2SMS Gateway)
  const smsApiKey = String(
    admin.smsGatewayApiKey || process.env.FAST2SMS_API_KEY || ''
  ).trim();
  const cleanDigits = targetPhone.replace(/[^0-9]/g, '').slice(-10);

  if (smsApiKey && cleanDigits.length === 10 && typeof fetch === 'function') {
    const resp = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: smsApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'q',
        message: `Your IT Learning Institute Admin verification code is ${otpCode}. Valid for 10 minutes.`,
        language: 'english',
        numbers: cleanDigits,
      }),
    });
    const json = await resp.json().catch(() => ({}));
    if (resp.ok && json.return) {
      return {
        channel: 'phone',
        maskedDestination: maskPhone(targetPhone),
        deliveredLive: true,
        deliveryNote: `Verification code sent via SMS to +91 ${maskPhone(targetPhone)}`,
      };
    }
  }

  // If carrier SMS key isn't linked yet, securely deliver via verified live SMTP email (never show on screen!)
  if (hasLiveSmtp && targetEmail) {
    const mailResult = await sendEmail({
      to: targetEmail,
      subject: `${otpCode} is your IT Learning Admin verification code`,
      html: buildOtpEmailHtml(
        otpCode,
        `Verification requested for mobile +91 ${maskPhone(
          targetPhone
        )}. Because an external SMS carrier key is not yet linked, your 6-digit code has been securely delivered to your verified email.`
      ),
    });

    if (mailResult?.sent) {
      return {
        channel: 'email',
        maskedDestination: maskEmail(targetEmail),
        deliveredLive: true,
        deliveryNote: `SMS carrier key not yet linked — code securely sent to ${maskEmail(
          targetEmail
        )}`,
      };
    }
  }

  throw new Error(
    'Please select Email OTP or add your Fast2SMS API Key inside Login & 2FA Security to send carrier SMS.'
  );
}

module.exports = {
  generateSixDigitOtp,
  hashOtpCode,
  verifyOtpHash,
  maskPhone,
  maskEmail,
  hasLiveSmtpConfig,
  resolveEffective2FaEmail,
  dispatchAdmin2FaOtp,
};
