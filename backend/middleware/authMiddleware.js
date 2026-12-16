const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Admin = require('../models/Admin');
const Role = require('../models/Role');
const { ApiError, asyncHandler } = require('../utils/apiResponse');

function extractBearerOrCookie(req, cookieName) {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    return req.headers.authorization.split(' ')[1];
  }
  if (req.cookies && req.cookies[cookieName]) {
    return req.cookies[cookieName];
  }
  return null;
}

const protectStudent = asyncHandler(async (req, res, next) => {
  const token = extractBearerOrCookie(req, 'edupro_token');
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in to continue.');
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'edupro_student_jwt_secret');
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      throw new ApiError(401, 'Student account is inactive or no longer exists.');
    }
    req.user = user;
    next();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(401, 'Session expired or invalid token. Please sign in again.');
  }
});

const optionalStudent = asyncHandler(async (req, res, next) => {
  const token = extractBearerOrCookie(req, 'edupro_token');
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'edupro_student_jwt_secret');
    const user = await User.findById(decoded.id);
    if (user && user.isActive) req.user = user;
  } catch {
    // ignore
  }
  next();
});

const protectAdmin = asyncHandler(async (req, res, next) => {
  const token = extractBearerOrCookie(req, 'edupro_admin_token');
  if (!token) {
    throw new ApiError(401, 'Admin authentication required.');
  }
  try {
    const decoded = jwt.verify(
      token,
      process.env.ADMIN_JWT_SECRET || 'edupro_admin_jwt_secret'
    );
    const admin = await Admin.findById(decoded.id);
    if (!admin || !admin.isActive) {
      throw new ApiError(401, 'Admin account is deactivated or not found.');
    }
    if (
      decoded.tv !== undefined &&
      Number(decoded.tv) !== Number(admin.tokenVersion || 0)
    ) {
      throw new ApiError(401, 'Session was revoked. Please sign in again.');
    }

    // Enforce mandatory temporary password change on first login before accessing operational APIs
    if (admin.mustChangePassword) {
      const allowedPathsWhilePending = [
        '/auth/me',
        '/auth/logout',
        '/auth/first-password-change',
        '/auth/2fa/setup',
        '/auth/2fa/verify-enable',
      ];
      const reqPath = String(req.path || '');
      const isAllowed = allowedPathsWhilePending.some((p) => reqPath.startsWith(p));
      if (!isAllowed) {
        throw new ApiError(
          403,
          'Mandatory security policy: You must change your temporary password before accessing the Admin Panel.'
        );
      }
    }

    req.admin = admin;
    next();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(401, 'Invalid or expired admin session.');
  }
});

const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.admin) {
    return next(new ApiError(401, 'Admin authentication required'));
  }
  if (req.admin.role === 'super_admin' || allowedRoles.includes(req.admin.role)) {
    return next();
  }
  return next(
    new ApiError(403, `Role "${req.admin.role}" does not have permission for this action.`)
  );
};

const requirePermission = (moduleKey, actionKey = 'view') =>
  asyncHandler(async (req, _res, next) => {
    if (!req.admin) {
      throw new ApiError(401, 'Admin authentication required');
    }
    if (req.admin.role === 'super_admin' || req.admin.role === 'admin') {
      return next();
    }
    const roleDoc = await Role.findOne({ slug: req.admin.role }).lean();
    if (!roleDoc) {
      // Fallback if role matrix isn't seeded yet
      return next();
    }
    const modPerms = roleDoc.permissions?.[moduleKey];
    if (modPerms && modPerms[actionKey]) {
      return next();
    }
    throw new ApiError(
      403,
      `Your role (${roleDoc.name}) lacks "${actionKey}" permission on "${moduleKey}".`
    );
  });

module.exports = {
  protectStudent,
  optionalStudent,
  protectAdmin,
  authorizeRoles,
  requirePermission,
};
