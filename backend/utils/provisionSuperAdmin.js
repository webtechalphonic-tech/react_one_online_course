const Admin = require('../models/Admin');
const Role = require('../models/Role');
const { generateStrongTempPassword } = require('./totp');

/**
 * Ensures an active Super Admin account exists in MongoDB with super_admin permissions
 * and mandatory first-login password rotation (mustChangePassword: true).
 * Reads initial credentials from environment variables (never hardcoded, never logged).
 */
async function ensureInitialSuperAdmin({ forceProvisionFromEnv = false } = {}) {
  const targetEmail = String(
    process.env.INITIAL_SUPER_ADMIN_EMAIL || 'superadmin@eduproacademy.com'
  )
    .trim()
    .toLowerCase();
  const targetName = String(
    process.env.INITIAL_SUPER_ADMIN_NAME || 'EduPro Super Admin'
  ).trim();
  const envPassword = String(process.env.INITIAL_SUPER_ADMIN_PASSWORD || '').trim();

  // Ensure super_admin Role matrix record exists
  await Role.findOneAndUpdate(
    { slug: 'super_admin' },
    {
      $setOnInsert: {
        name: 'Super Admin',
        slug: 'super_admin',
        description: 'Full unrestricted control across all EduPro CMS, LMS, RBAC, and System modules.',
        isSystem: true,
      },
    },
    { upsert: true, new: true }
  );

  let admin = await Admin.findOne({ email: targetEmail }).select('+password');

  if (!admin) {
    const initialTempPassword = envPassword || generateStrongTempPassword(18);
    admin = new Admin({
      name: targetName,
      email: targetEmail,
      password: initialTempPassword,
      role: 'super_admin',
      isActive: true,
      mustChangePassword: true,
    });
    await admin.save();
    return { created: true, email: admin.email, role: admin.role };
  }

  // Ensure role & active status on the designated Super Admin
  let modified = false;
  if (admin.role !== 'super_admin') {
    admin.role = 'super_admin';
    modified = true;
  }
  if (!admin.isActive) {
    admin.isActive = true;
    modified = true;
  }

  // One-time secure bootstrap sync when administrator has not yet rotated their temporary password
  if (forceProvisionFromEnv && envPassword && !admin.passwordChangedAt) {
    const alreadyMatches = await admin.comparePassword(envPassword);
    if (!alreadyMatches || !admin.mustChangePassword) {
      admin.password = envPassword;
      admin.mustChangePassword = true;
      modified = true;
    }
  }

  if (modified) {
    await admin.save();
  }

  return { created: false, updated: modified, email: admin.email, role: admin.role };
}

module.exports = { ensureInitialSuperAdmin };
