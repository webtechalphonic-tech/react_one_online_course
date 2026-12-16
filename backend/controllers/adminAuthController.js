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
    email: adminDoc.email,
    role: adminDoc.role,
    phone: adminDoc.phone,
    bio: adminDoc.bio,
    avatar: adminDoc.avatar,
    mustChangePassword: Boolean(adminDoc.mustChangePassword),
    twoFactorEnabled: Boolean(adminDoc.twoFactorEnabled),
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

exports.adminLogin = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const otpCode = req.body.otpCode ? String(req.body.otpCode).trim() : '';

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required.');
  }

  const admin = await Admin.findOne({ email }).select('+password +twoFactorSecret');
  if (!admin || !(await admin.comparePassword(password))) {
    throw new ApiError(401, 'Invalid admin credentials.');
  }
  if (!admin.isActive) {
    throw new ApiError(403, 'Admin profile is disabled.');
  }

  // Enforce TOTP 2FA if enabled on this admin account
  if (admin.twoFactorEnabled) {
    if (!otpCode) {
      return sendSuccess(
        res,
        {
          requires2FA: true,
          email: admin.email,
        },
        'Two-factor authentication code required.'
      );
    }
    const validOtp = verifyTotpToken(admin.twoFactorSecret, otpCode, 1);
    if (!validOtp) {
      throw new ApiError(401, 'Invalid or expired 6-digit Authenticator code.');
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
    details: `Admin ${admin.email} (${admin.role}) authenticated${
      admin.mustChangePassword ? ' [first-login password change pending]' : ''
    }`,
  });

  return sendSuccess(res, {
    token,
    requires2FA: false,
    mustChangePassword: Boolean(admin.mustChangePassword),
    admin: serializeAdmin(admin),
  });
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
  if (!admin) {
    throw new ApiError(404, 'Admin account not found.');
  }

  const secret = generateTotpSecret(20);
  admin.twoFactorTempSecret = secret;
  await admin.save({ validateBeforeSave: false });

  const otpauthUrl = buildOtpAuthUrl({
    issuer: 'EduPro Academy',
    accountEmail: admin.email,
    secret,
  });

  await recordAuditLog(req, {
    action: 'ADMIN_2FA_SETUP_INITIATED',
    entityType: 'Admin',
    entityId: admin._id,
    details: `Admin ${admin.email} initiated TOTP 2FA enrollment`,
  });

  return sendSuccess(res, {
    secret,
    otpauthUrl,
    issuer: 'EduPro Academy',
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
  await admin.save({ validateBeforeSave: false });

  await recordAuditLog(req, {
    action: 'ADMIN_2FA_ENABLED',
    entityType: 'Admin',
    entityId: admin._id,
    details: `Admin ${admin.email} enabled TOTP Authenticator 2FA`,
  });

  return sendSuccess(
    res,
    { admin: serializeAdmin(admin) },
    'Two-Factor Authentication (2FA) enabled successfully.'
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

  await recordAuditLog(req, {
    action: 'ADMIN_2FA_DISABLED',
    entityType: 'Admin',
    entityId: admin._id,
    details: `Admin ${admin.email} disabled TOTP Authenticator 2FA`,
  });

  return sendSuccess(
    res,
    { admin: serializeAdmin(admin) },
    'Two-Factor Authentication disabled.'
  );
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
