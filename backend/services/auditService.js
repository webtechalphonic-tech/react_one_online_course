const AuditLog = require('../models/AuditLog');

async function recordAuditLog(req, { action, entityType = '', entityId = '', details = '' }) {
  try {
    await AuditLog.create({
      admin: req.admin?._id || null,
      adminEmail: req.admin?.email || 'system',
      adminRole: req.admin?.role || 'system',
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      details,
      ipAddress: req.ip || req.headers['x-forwarded-for'] || '',
    });
  } catch {
    // non-blocking audit record
  }
}

module.exports = { recordAuditLog };
