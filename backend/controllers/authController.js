const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const WebsiteSettings = require('../models/WebsiteSettings');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { sendTemplatedEmail } = require('../services/emailService');
const { syncCourseExpiries } = require('../services/expiryService');

function signStudentJwt(userId) {
  return jwt.sign(
    { id: userId, role: 'student' },
    process.env.JWT_SECRET || 'edupro_student_jwt_secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function attachStudentCookie(res, token) {
  res.cookie('edupro_token', token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

async function fetchActiveCourseIds(userId) {
  await syncCourseExpiries(userId);
  const activeEnrollments = await Enrollment.find({
    user: userId,
    status: 'active',
  })
    .select('course')
    .lean();
  return activeEnrollments.map((item) => String(item.course));
}

exports.registerStudent = asyncHandler(async (req, res) => {
  const siteCfg = await WebsiteSettings.findOne().lean();
  if (siteCfg && siteCfg.allowRegistration === false) {
    throw new ApiError(403, 'New student registrations are temporarily closed.');
  }

  const { name, email, phone, password } = req.validatedBody;
  const duplicate = await User.findOne({ email: email.toLowerCase() });
  if (duplicate) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const student = await User.create({
    name,
    email: email.toLowerCase(),
    phone: phone || '',
    password,
    lastLoginAt: new Date(),
  });

  const token = signStudentJwt(student._id);
  attachStudentCookie(res, token);

  await sendTemplatedEmail({
    to: student.email,
    templateSlug: 'welcome-email',
    variables: { name: student.name, email: student.email },
    fallbackSubject: 'Welcome to EduPro Academy, {{name}}!',
    fallbackHtml:
      '<h2>Welcome to EduPro Academy, {{name}}!</h2><p>Your learning account is ready. Explore courses and track your milestones from your dashboard.</p>',
  });

  return sendSuccess(
    res,
    {
      token,
      user: {
        _id: student._id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        avatar: student.avatar,
      },
      activeCourseIds: [],
    },
    'Registration completed',
    201
  );
});

exports.loginStudent = asyncHandler(async (req, res) => {
  const { email, password } = req.validatedBody;
  const student = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!student || !(await student.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email address or password.');
  }
  if (!student.isActive) {
    throw new ApiError(403, 'Your student account has been deactivated. Contact support.');
  }

  student.lastLoginAt = new Date();
  await student.save({ validateBeforeSave: false });

  const token = signStudentJwt(student._id);
  attachStudentCookie(res, token);
  const activeCourseIds = await fetchActiveCourseIds(student._id);

  return sendSuccess(
    res,
    {
      token,
      user: {
        _id: student._id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        avatar: student.avatar,
      },
      activeCourseIds,
    },
    'Signed in'
  );
});

exports.logoutStudent = asyncHandler(async (_req, res) => {
  res.clearCookie('edupro_token');
  return sendSuccess(res, null, 'Signed out');
});

exports.getCurrentStudent = asyncHandler(async (req, res) => {
  const activeCourseIds = await fetchActiveCourseIds(req.user._id);
  return sendSuccess(res, {
    user: req.user,
    activeCourseIds,
  });
});

exports.requestPasswordReset = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!email) throw new ApiError(400, 'Email address is required.');

  const student = await User.findOne({ email });
  if (!student) {
    return sendSuccess(res, { sent: true }, 'If registered, reset instructions have been sent.');
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const hashed = crypto.createHash('sha256').update(rawToken).digest('hex');

  student.resetPasswordToken = hashed;
  student.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await student.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${rawToken}`;

  await sendTemplatedEmail({
    to: student.email,
    templateSlug: 'password-reset',
    variables: { name: student.name, resetUrl },
    fallbackSubject: 'EduPro Academy Password Reset Request',
    fallbackHtml:
      '<p>Hello {{name}},</p><p>Reset your password using this link (valid for 30 minutes): <a href="{{resetUrl}}">{{resetUrl}}</a></p>',
  });

  const payload = { sent: true };
  if (process.env.NODE_ENV !== 'production') {
    payload.devResetToken = rawToken;
  }

  return sendSuccess(res, payload, 'Password reset email sent.');
});

exports.confirmPasswordReset = asyncHandler(async (req, res) => {
  const rawToken = String(req.params.token || '');
  const newPassword = String(req.body.password || '');
  if (newPassword.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters.');
  }

  const hashed = crypto.createHash('sha256').update(rawToken).digest('hex');
  const student = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+password +resetPasswordToken +resetPasswordExpires');

  if (!student) {
    throw new ApiError(400, 'Reset link is invalid or has expired.');
  }

  student.password = newPassword;
  student.resetPasswordToken = undefined;
  student.resetPasswordExpires = undefined;
  await student.save();

  return sendSuccess(res, null, 'Password updated. You may now sign in.');
});
