const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { recordAuditLog } = require('../services/auditService');
const {
  generateTotpSecret,
  verifyTotpToken,
  buildOtpAuthUrl,
  validateStrongPasswordPolicy,
} = require('../utils/totp');
const {
  generateSixDigitOtp,
  hashOtpCode,
  verifyOtpHash,
  maskPhone,
  maskEmail,
  hasLiveSmtpConfig,
  resolveEffective2FaEmail,
  dispatchAdmin2FaOtp,
} = require('../services/otpDeliveryService');

function signAdminToken(adminDoc) {
  return jwt.sign(
    { id: adminDoc._id, role: adminDoc.role, tv: adminDoc.tokenVersion || 0 },
    process.env.ADMIN_JWT_SECRET || 'edupro_admin_jwt_secret',
    { expiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '12h' }
  );
}

function serializeAdmin(adminDoc) {
  return {
    _id: adminDoc._id,
    name: adminDoc.name,
    username: adminDoc.username || adminDoc.email?.split('@')[0] || 'admin',
    email: adminDoc.email,
    role: adminDoc.role,
    phone: adminDoc.phone || '',
    bio: adminDoc.bio || '',
    avatar: adminDoc.avatar || '',
    mustChangePassword: Boolean(adminDoc.mustChangePassword),
    twoFactorEnabled: Boolean(adminDoc.twoFactorEnabled),
    twoFactorMethod: adminDoc.twoFactorMethod || 'both',
    twoFactorPhone: adminDoc.twoFactorPhone || adminDoc.phone || '',
    twoFactorEmail: adminDoc.twoFactorEmail || adminDoc.email || '',
    passwordChangedAt: adminDoc.passwordChangedAt || null,
    loginHistory: adminDoc.loginHistory || [],
  };
}

function setAdminSessionCookie(res, token) {
  res.cookie('edupro_admin_token', token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    maxAge: 12 * 60 * 60 * 1000,
  });
}

async function findAdminByIdentifier(rawIdentifier, extraSelect = '') {
  const clean = String(rawIdentifier || '').trim().toLowerCase();
  if (!clean) return null;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const digitsOnly = clean.replace(/[^0-9]/g, '');

  const orClauses = [
    { email: clean },
    { username: clean },
    { email: { $regex: new RegExp(`^${escaped}@`, 'i') } },
  ];
  if (digitsOnly.length >= 10) {
    const tail10 = digitsOnly.slice(-10);
    orClauses.push(
      { twoFactorPhone: { $regex: new RegExp(`${tail10}$`) } },
      { phone: { $regex: new RegExp(`${tail10}$`) } }
    );
  }

  const query = Admin.findOne({ $or: orClauses });
  if (extraSelect) query.select(extraSelect);
  return query;
}

async function buildAvailable2FaChannels(admin) {
  const phoneTarget = String(admin.twoFactorPhone || admin.phone || '').trim();
  const emailTarget = await resolveEffective2FaEmail(admin);
  const hasSmsKey = Boolean(
    String(admin.smsGatewayApiKey || process.env.FAST2SMS_API_KEY || '').trim()
  );
  const channels = [];
  if (emailTarget) {
    channels.push({
      id: 'email',
      label: `Email (${maskEmail(emailTarget)})`,
      masked: maskEmail(emailTarget),
      ready: true,
    });
  }
  if (phoneTarget) {
    channels.push({
      id: 'phone',
      label: `Mobile (${maskPhone(phoneTarget)})`,
      masked: maskPhone(phoneTarget),
      ready: hasSmsKey,
    });
  }
  return channels;
}

exports.adminLogin = asyncHandler(async (req, res) => {
  const rawIdentifier = String(
    req.body.identifier || req.body.username || req.body.email || ''
  )
    .trim()
    .toLowerCase();
  const password = String(req.body.password || '');
  const otpCode = req.body.otpCode ? String(req.body.otpCode).trim() : '';
  const requestedChannel = req.body.channel ? String(req.body.channel).trim().toLowerCase() : '';
  const resendOtp = Boolean(req.body.resendOtp);

  if (!rawIdentifier || !password) {
    throw new ApiError(400, 'Username/Email and password are required.');
  }

  const admin = await findAdminByIdentifier(
    rawIdentifier,
    '+password +twoFactorSecret +loginOtpHash +loginOtpExpiresAt +smsGatewayApiKey'
  );

  if (!admin || !(await admin.comparePassword(password))) {
    throw new ApiError(401, 'Invalid username/email or password.');
  }
  if (!admin.isActive) {
    throw new ApiError(403, 'Admin profile is disabled.');
  }

  // Persist derived username if legacy admin record didn't have one stored yet
  if (!admin.username && admin.email) {
    admin.username = admin.email.split('@')[0].toLowerCase();
  }

  const hasAttachedPhone = Boolean(String(admin.twoFactorPhone || admin.phone || '').trim());

  // Enforce 2FA whenever enabled OR whenever a 2FA phone number is attached
  if (admin.twoFactorEnabled || hasAttachedPhone) {
    const method = admin.twoFactorMethod || 'both';

    // Option A: Authenticator App (TOTP)
    if (method === 'totp' && admin.twoFactorSecret && !requestedChannel) {
      if (!otpCode) {
        return sendSuccess(
          res,
          {
            requires2FA: true,
            mode: 'totp',
            availableChannels: [{ id: 'totp', label: 'Authenticator App (6-digit TOTP)' }],
            activeChannel: 'totp',
          },
          'Enter the 6-digit code from your Authenticator App.'
        );
      }
      if (!verifyTotpToken(admin.twoFactorSecret, otpCode, 1)) {
        throw new ApiError(401, 'Invalid or expired 6-digit Authenticator code.');
      }
    } else {
      // Option B: Mobile Phone SMS OTP and/or Email OTP
      const availableChannels = await buildAvailable2FaChannels(admin);
      const validChannelIds = availableChannels.map((c) => c.id);
      const defaultPreferred =
        method === 'phone' && validChannelIds.includes('phone')
          ? 'phone'
          : validChannelIds[0] || 'email';
      const chosenChannel = validChannelIds.includes(requestedChannel)
        ? requestedChannel
        : defaultPreferred;

      // Step 1 or Resend/Switch Channel: Generate & Send 6-Digit OTP
      if (!otpCode || resendOtp) {
        const generatedOtp = generateSixDigitOtp();
        admin.loginOtpHash = hashOtpCode(generatedOtp);
        admin.loginOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
        admin.loginOtpChannel = chosenChannel;
        await admin.save({ validateBeforeSave: false });

        let delivery;
        try {
          delivery = await dispatchAdmin2FaOtp({
            admin,
            channel: chosenChannel,
            otpCode: generatedOtp,
          });
        } catch (err) {
          throw new ApiError(400, err.message || 'Could not dispatch 2FA code.');
        }

        return sendSuccess(
          res,
          {
            requires2FA: true,
            mode: 'otp',
            activeChannel: delivery.channel || chosenChannel,
            availableChannels,
            maskedDestination: delivery.maskedDestination,
            deliveredLive: delivery.deliveredLive,
            deliveryNote: delivery.deliveryNote,
          },
          delivery.deliveryNote
        );
      }

      // Step 2: Verify Submitted 6-Digit OTP
      if (!admin.loginOtpHash || !admin.loginOtpExpiresAt) {
        throw new ApiError(400, 'Please request a 2FA verification code first.');
      }
      if (new Date(admin.loginOtpExpiresAt).getTime() < Date.now()) {
        throw new ApiError(401, 'Verification code has expired. Click Resend Code to get a new one.');
      }
      if (!verifyOtpHash(otpCode, admin.loginOtpHash)) {
        throw new ApiError(401, 'Incorrect 6-digit verification code. Please check and try again.');
      }

      // Consume single-use OTP
      admin.loginOtpHash = '';
      admin.loginOtpExpiresAt = undefined;
    }
  }

  admin.lastLoginAt = new Date();
  const historyEntry = {
    ipAddress: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1',
    userAgent: String(req.headers['user-agent'] || '').slice(0, 140),
    loggedInAt: new Date(),
  };
  admin.loginHistory = [historyEntry, ...(admin.loginHistory || []).slice(0, 19)];
  await admin.save({ validateBeforeSave: false });

  const token = signAdminToken(admin);
  setAdminSessionCookie(res, token);

  req.admin = admin;
  await recordAuditLog(req, {
    action: 'ADMIN_LOGIN',
    entityType: 'Admin',
    entityId: admin._id,
    details: `Admin ${admin.username || admin.email} (${admin.role}) signed in${
      admin.twoFactorEnabled ? ` with 2FA (${admin.loginOtpChannel || admin.twoFactorMethod})` : ''
    }`,
  });

  return sendSuccess(res, {
    token,
    requires2FA: false,
    mustChangePassword: Boolean(admin.mustChangePassword),
    admin: serializeAdmin(admin),
  });
});

/**
 * Dedicated Inside-Admin Login Credentials & 2FA Security Tab Endpoints
 */
exports.getLoginSecuritySettings = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.admin._id).select('+smsGatewayApiKey');
  if (!admin) throw new ApiError(404, 'Admin account not found');
  const liveSmtp = await hasLiveSmtpConfig();

  return sendSuccess(res, {
    admin: serializeAdmin(admin),
    gatewayStatus: {
      hasSmsApiKey: Boolean(admin.smsGatewayApiKey || process.env.FAST2SMS_API_KEY),
      hasLiveSmtp: liveSmtp,
    },
  });
});

exports.updateLoginSecuritySettings = asyncHandler(async (req, res) => {
  const {
    currentPassword,
    name,
    username,
    email,
    newPassword,
    twoFactorEnabled,
    twoFactorMethod,
    twoFactorPhone,
    twoFactorEmail,
    smsGatewayApiKey,
  } = req.body;

  if (!currentPassword) {
    throw new ApiError(
      400,
      'Please enter your current password to authorize security & credential changes.'
    );
  }

  const admin = await Admin.findById(req.admin._id).select('+password +smsGatewayApiKey');
  if (!admin || !(await admin.comparePassword(String(currentPassword)))) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  if (name && String(name).trim()) {
    admin.name = String(name).trim();
  }

  if (username !== undefined) {
    const cleanUser = String(username).trim().toLowerCase();
    if (!cleanUser || cleanUser.length < 3) {
      throw new ApiError(400, 'Username must be at least 3 characters.');
    }
    const existingUser = await Admin.findOne({
      username: cleanUser,
      _id: { $ne: admin._id },
    });
    if (existingUser) {
      throw new ApiError(400, 'That username is already in use by another administrator.');
    }
    admin.username = cleanUser;
  }

  if (email !== undefined) {
    const cleanEmail = String(email).trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new ApiError(400, 'Please enter a valid admin email address.');
    }
    const existingEmail = await Admin.findOne({
      email: cleanEmail,
      _id: { $ne: admin._id },
    });
    if (existingEmail) {
      throw new ApiError(400, 'That email address is already in use.');
    }
    admin.email = cleanEmail;
  }

  if (twoFactorEnabled !== undefined) {
    admin.twoFactorEnabled = Boolean(twoFactorEnabled);
  }
  if (twoFactorMethod && ['both', 'phone', 'email', 'totp'].includes(twoFactorMethod)) {
    admin.twoFactorMethod = twoFactorMethod;
  }
  if (twoFactorPhone !== undefined) {
    const cleanedPhone = String(twoFactorPhone).trim();
    admin.twoFactorPhone = cleanedPhone;
    admin.phone = cleanedPhone || admin.phone;
    // If a 2FA mobile number is attached and user didn't explicitly disable 2FA, ensure 2FA is active
    if (cleanedPhone && twoFactorEnabled === undefined) {
      admin.twoFactorEnabled = true;
    }
  }
  if (twoFactorEmail !== undefined) {
    admin.twoFactorEmail = String(twoFactorEmail).trim().toLowerCase();
  }
  if (smsGatewayApiKey !== undefined && smsGatewayApiKey !== '********') {
    admin.smsGatewayApiKey = String(smsGatewayApiKey).trim();
  }

  let rotatedPassword = false;
  if (newPassword && String(newPassword).trim()) {
    if (String(newPassword).trim().length < 6) {
      throw new ApiError(400, 'New password must be at least 6 characters long.');
    }
    admin.password = String(newPassword);
    admin.mustChangePassword = false;
    admin.passwordChangedAt = new Date();
    admin.tokenVersion = Number(admin.tokenVersion || 0) + 1;
    rotatedPassword = true;
  }

  await admin.save();

  const freshToken = signAdminToken(admin);
  setAdminSessionCookie(res, freshToken);

  await recordAuditLog(req, {
    action: 'ADMIN_SECURITY_CREDENTIALS_UPDATED',
    entityType: 'Admin',
    entityId: admin._id,
    details: `Updated login & 2FA settings for ${admin.username || admin.email} (2FA: ${
      admin.twoFactorEnabled ? admin.twoFactorMethod : 'off'
    }${rotatedPassword ? ', password updated' : ''})`,
  });

  const liveSmtp = await hasLiveSmtpConfig();

  return sendSuccess(
    res,
    {
      token: freshToken,
      admin: serializeAdmin(admin),
      gatewayStatus: {
        hasSmsApiKey: Boolean(admin.smsGatewayApiKey || process.env.FAST2SMS_API_KEY),
        hasLiveSmtp: liveSmtp,
      },
    },
    'Login credentials and 2FA security settings updated!'
  );
});

exports.sendTestTwoFactorOtp = asyncHandler(async (req, res) => {
  const channel = req.body.channel === 'email' ? 'email' : 'phone';
  const admin = await Admin.findById(req.admin._id).select('+smsGatewayApiKey');
  if (!admin) throw new ApiError(404, 'Admin account not found');

  const testCode = generateSixDigitOtp();
  let delivery;
  try {
    delivery = await dispatchAdmin2FaOtp({ admin, channel, otpCode: testCode });
  } catch (err) {
    throw new ApiError(400, err.message || 'Could not send test verification code.');
  }

  return sendSuccess(
    res,
    {
      channel: delivery.channel || channel,
      maskedDestination: delivery.maskedDestination,
      deliveredLive: delivery.deliveredLive,
      deliveryNote: delivery.deliveryNote,
    },
    delivery.deliveryNote
  );
});

/**
 * Login-Panel Self-Service Credential Update / Recovery via 2FA OTP
 * Step 1: POST /api/admin/auth/recover/request-otp
 */
exports.requestCredentialResetOtp = asyncHandler(async (req, res) => {
  const rawIdentifier = String(req.body.identifier || '').trim().toLowerCase();
  const requestedChannel = req.body.channel === 'phone' ? 'phone' : 'email';

  if (!rawIdentifier) {
    throw new ApiError(400, 'Enter your current Username, Email, or 2FA Mobile Number.');
  }

  const admin = await findAdminByIdentifier(
    rawIdentifier,
    '+loginOtpHash +loginOtpExpiresAt +smsGatewayApiKey'
  );
  if (!admin || !admin.isActive) {
    throw new ApiError(404, 'No active admin account matches that Username, Email, or Phone.');
  }

  const availableChannels = await buildAvailable2FaChannels(admin);
  if (availableChannels.length === 0) {
    throw new ApiError(400, 'No 2FA phone or email is configured on this admin account.');
  }

  const validIds = availableChannels.map((c) => c.id);
  const chosenChannel = validIds.includes(requestedChannel) ? requestedChannel : validIds[0];

  const generatedOtp = generateSixDigitOtp();
  admin.loginOtpHash = hashOtpCode(generatedOtp);
  admin.loginOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  admin.loginOtpChannel = chosenChannel;
  await admin.save({ validateBeforeSave: false });

  let delivery;
  try {
    delivery = await dispatchAdmin2FaOtp({
      admin,
      channel: chosenChannel,
      otpCode: generatedOtp,
    });
  } catch (err) {
    throw new ApiError(400, err.message || 'Could not dispatch verification code.');
  }

  return sendSuccess(
    res,
    {
      currentUsername: admin.username || admin.email?.split('@')[0] || 'admin',
      activeChannel: delivery.channel || chosenChannel,
      availableChannels,
      maskedDestination: delivery.maskedDestination,
      deliveredLive: delivery.deliveredLive,
      deliveryNote: delivery.deliveryNote,
    },
    delivery.deliveryNote
  );
});

/**
 * Step 2: POST /api/admin/auth/recover/reset-credentials
 * Verifies the 6-digit 2FA OTP and updates Username and/or Password right from the Login Panel.
 */
exports.resetCredentialsWithOtp = asyncHandler(async (req, res) => {
  const rawIdentifier = String(req.body.identifier || '').trim().toLowerCase();
  const otpCode = String(req.body.otpCode || '').trim();
  const newUsername = req.body.newUsername !== undefined ? String(req.body.newUsername).trim().toLowerCase() : '';
  const newPassword = req.body.newPassword !== undefined ? String(req.body.newPassword) : '';

  if (!rawIdentifier || !otpCode) {
    throw new ApiError(400, 'Account identifier and 6-digit verification code are required.');
  }
  if (!newUsername && !newPassword) {
    throw new ApiError(400, 'Enter a new Username or a new Password to update.');
  }

  const admin = await findAdminByIdentifier(
    rawIdentifier,
    '+password +loginOtpHash +loginOtpExpiresAt'
  );
  if (!admin || !admin.isActive) {
    throw new ApiError(404, 'Admin account not found.');
  }

  if (!admin.loginOtpHash || !admin.loginOtpExpiresAt) {
    throw new ApiError(400, 'Please request a 6-digit verification code first.');
  }
  if (new Date(admin.loginOtpExpiresAt).getTime() < Date.now()) {
    throw new ApiError(401, 'Verification code has expired. Please click Resend Code.');
  }
  if (!verifyOtpHash(otpCode, admin.loginOtpHash)) {
    throw new ApiError(401, 'Incorrect 6-digit verification code.');
  }

  const changes = [];
  if (newUsername) {
    if (newUsername.length < 3) {
      throw new ApiError(400, 'New username must be at least 3 characters.');
    }
    const conflict = await Admin.findOne({
      username: newUsername,
      _id: { $ne: admin._id },
    });
    if (conflict) {
      throw new ApiError(400, 'That username is already used by another admin account.');
    }
    admin.username = newUsername;
    changes.push(`username -> ${newUsername}`);
  }

  if (newPassword && newPassword.trim()) {
    if (newPassword.trim().length < 6) {
      throw new ApiError(400, 'New password must be at least 6 characters.');
    }
    admin.password = newPassword;
    admin.mustChangePassword = false;
    admin.passwordChangedAt = new Date();
    admin.tokenVersion = Number(admin.tokenVersion || 0) + 1;
    changes.push('password updated');
  }

  // Consume OTP and ensure 2FA remains active
  admin.loginOtpHash = '';
  admin.loginOtpExpiresAt = undefined;
  if (admin.twoFactorPhone || admin.phone) {
    admin.twoFactorEnabled = true;
  }
  admin.lastLoginAt = new Date();
  await admin.save();

  const token = signAdminToken(admin);
  setAdminSessionCookie(res, token);

  req.admin = admin;
  await recordAuditLog(req, {
    action: 'ADMIN_LOGIN_PANEL_CREDENTIALS_RESET',
    entityType: 'Admin',
    entityId: admin._id,
    details: `Admin updated credentials via 2FA OTP (${changes.join(', ')})`,
  });

  return sendSuccess(
    res,
    {
      token,
      admin: serializeAdmin(admin),
    },
    'Username & password updated! Signing you in...'
  );
});

exports.completeFirstLoginPasswordChange = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');

  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Current temporary password and new password are required.');
  }

  const policyError = validateStrongPasswordPolicy(newPassword);
  if (policyError) {
    throw new ApiError(400, policyError);
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from the temporary password.');
  }

  const admin = await Admin.findById(req.admin._id).select('+password');
  if (!admin || !(await admin.comparePassword(currentPassword))) {
    throw new ApiError(401, 'Current temporary password is incorrect.');
  }

  admin.password = newPassword;
  admin.mustChangePassword = false;
  admin.passwordChangedAt = new Date();
  admin.tokenVersion = Number(admin.tokenVersion || 0) + 1;
  await admin.save();

  const freshToken = signAdminToken(admin);
  setAdminSessionCookie(res, freshToken);

  await recordAuditLog(req, {
    action: 'ADMIN_FIRST_LOGIN_PASSWORD_CHANGED',
    entityType: 'Admin',
    entityId: admin._id,
    details: `Admin ${admin.email} completed mandatory first-login password rotation`,
  });

  return sendSuccess(
    res,
    {
      token: freshToken,
      admin: serializeAdmin(admin),
    },
    'Password updated successfully.'
  );
});

exports.initiateTwoFactorSetup = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.admin._id).select('+twoFactorTempSecret');
  if (!admin) throw new ApiError(404, 'Admin account not found.');

  const secret = generateTotpSecret(20);
  admin.twoFactorTempSecret = secret;
  await admin.save({ validateBeforeSave: false });

  const otpauthUrl = buildOtpAuthUrl({
    issuer: 'IT Learning Institute',
    accountEmail: admin.email,
    secret,
  });

  return sendSuccess(res, {
    secret,
    otpauthUrl,
    issuer: 'IT Learning Institute',
    accountEmail: admin.email,
  });
});

exports.verifyAndEnableTwoFactor = asyncHandler(async (req, res) => {
  const otpCode = String(req.body.otpCode || '').trim();
  const admin = await Admin.findById(req.admin._id).select(
    '+twoFactorTempSecret +twoFactorSecret'
  );
  if (!admin || !admin.twoFactorTempSecret) {
    throw new ApiError(400, 'Please initiate 2FA setup first.');
  }

  const valid = verifyTotpToken(admin.twoFactorTempSecret, otpCode, 1);
  if (!valid) {
    throw new ApiError(400, 'Invalid 6-digit code. Ensure your device clock is synced.');
  }

  admin.twoFactorSecret = admin.twoFactorTempSecret;
  admin.twoFactorTempSecret = '';
  admin.twoFactorEnabled = true;
  admin.twoFactorMethod = 'totp';
  await admin.save({ validateBeforeSave: false });

  return sendSuccess(
    res,
    { admin: serializeAdmin(admin) },
    'Authenticator App 2FA enabled successfully.'
  );
});

exports.disableTwoFactor = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  if (!currentPassword) {
    throw new ApiError(400, 'Password confirmation is required to disable 2FA.');
  }

  const admin = await Admin.findById(req.admin._id).select(
    '+password +twoFactorSecret +twoFactorTempSecret'
  );
  if (!admin || !(await admin.comparePassword(currentPassword))) {
    throw new ApiError(401, 'Incorrect password.');
  }

  admin.twoFactorEnabled = false;
  admin.twoFactorSecret = '';
  admin.twoFactorTempSecret = '';
  await admin.save({ validateBeforeSave: false });

  return sendSuccess(res, { admin: serializeAdmin(admin) }, 'Two-Factor Authentication disabled.');
});

exports.adminLogout = asyncHandler(async (req, res) => {
  res.clearCookie('edupro_admin_token');
  await recordAuditLog(req, {
    action: 'ADMIN_LOGOUT',
    entityType: 'Admin',
    entityId: req.admin?._id,
  });
  return sendSuccess(res, null, 'Admin logged out');
});

exports.getAdminProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, { admin: serializeAdmin(req.admin) });
});
