const fs = require('fs');
const path = require('path');
const Admin = require('../models/Admin');
const Role = require('../models/Role');
const WebsiteSettings = require('../models/WebsiteSettings');
const ThemeSettings = require('../models/ThemeSettings');
const HeaderSettings = require('../models/HeaderSettings');
const FooterSettings = require('../models/FooterSettings');
const Media = require('../models/Media');
const { generateStrongTempPassword } = require('./totp');

const IT_LEARNING_BRAND_THEME = {
  mode: 'light',
  primaryColor: '#E05A2B',
  secondaryColor: '#C2410C',
  accentColor: '#F97316',
  headingColor: '#111827',
  bodyTextColor: '#334155',
  linkColor: '#E05A2B',
  buttonColor: '#E05A2B',
  buttonHoverColor: '#C2410C',
  backgroundColor: '#F8FAFC',
  cardBackground: '#FFFFFF',
  borderColor: '#E2E8F0',
  headerBackground: '#FFFFFF',
  footerBackground: '#111827',
  buttonStyle: 'rounded',
  borderRadius: '20px',
  containerWidth: '1400px',
};

const IT_LEARNING_PALETTES = [
  {
    name: 'IT Learning Code Orange (Brand)',
    primaryColor: '#E05A2B',
    secondaryColor: '#C2410C',
    accentColor: '#F97316',
    backgroundColor: '#F8FAFC',
    cardBackground: '#FFFFFF',
  },
  {
    name: 'IT Learning Obsidian Dark',
    primaryColor: '#F97316',
    secondaryColor: '#EA580C',
    accentColor: '#FB923C',
    backgroundColor: '#0B1120',
    cardBackground: '#111827',
  },
  {
    name: 'EduPro Royal Indigo',
    primaryColor: '#6336C7',
    secondaryColor: '#302C83',
    accentColor: '#8B5CF6',
    backgroundColor: '#F8FAFC',
    cardBackground: '#FFFFFF',
  },
  {
    name: 'Midnight Cyber Dark',
    primaryColor: '#8B5CF6',
    secondaryColor: '#6366F1',
    accentColor: '#38BDF8',
    backgroundColor: '#0B0F19',
    cardBackground: '#111827',
  },
];

/**
 * Ensures the Super Admin account is provisioned with username, 2FA mobile (7610541166),
 * email OTP support, and syncs the IT Learning Institute brand palette when requested.
 */
async function ensureInitialSuperAdmin({ forceProvisionFromEnv = false } = {}) {
  const targetEmail = String(
    process.env.INITIAL_SUPER_ADMIN_EMAIL || 'superadmin@eduproacademy.com'
  )
    .trim()
    .toLowerCase();
  const targetUsername = String(
    process.env.INITIAL_SUPER_ADMIN_USERNAME || 'itlearning'
  )
    .trim()
    .toLowerCase();
  const targetName = String(
    process.env.INITIAL_SUPER_ADMIN_NAME || 'IT Learning Super Admin'
  ).trim();
  const targetPhone = String(
    process.env.INITIAL_SUPER_ADMIN_PHONE || '7610541166'
  ).trim();
  const existingSite = await WebsiteSettings.findOne().select('+integrations.smtpPass').lean();
  const realVerifiedEmail =
    (existingSite?.contactEmail && !existingSite.contactEmail.endsWith('@eduproacademy.com')
      ? existingSite.contactEmail
      : '') ||
    existingSite?.integrations?.smtpUser ||
    targetEmail;

  const envPassword = String(process.env.INITIAL_SUPER_ADMIN_PASSWORD || '').trim();

  await Role.findOneAndUpdate(
    { slug: 'super_admin' },
    {
      $setOnInsert: {
        name: 'Super Admin',
        slug: 'super_admin',
        description: 'Full unrestricted control across all CMS, LMS, RBAC, and Security modules.',
        isSystem: true,
      },
    },
    { upsert: true, new: true }
  );

  // Sync IT Learning Institute brand colors, uploaded media & primary phone if requested
  if (process.env.SYNC_BRAND_THEME_ON_BOOT === 'true') {
    const uploadsDir = path.resolve(__dirname, '../uploads');
    let detectedLogoUrl = '';
    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir).filter((f) => !f.startsWith('.'));
      for (const fileName of files) {
        const fileUrl = `/uploads/${fileName}`;
        const stat = fs.statSync(path.join(uploadsDir, fileName));
        const isLogo = /logo/i.test(fileName);
        if (isLogo && !detectedLogoUrl) {
          detectedLogoUrl = fileUrl;
        }
        await Media.findOneAndUpdate(
          { url: fileUrl },
          {
            $setOnInsert: {
              title: fileName.replace(/^\d+-[a-z0-9]*-?/i, '').replace(/[_-]+/g, ' '),
              fileName,
              url: fileUrl,
              fileType: 'image',
              mimeType: fileName.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg',
              size: stat.size,
              folder: isLogo ? 'Logos' : 'Courses',
              altText: isLogo ? 'IT Learning Institute' : fileName,
            },
          },
          { upsert: true }
        );
      }
    }

    await ThemeSettings.findOneAndUpdate(
      {},
      {
        $set: {
          published: IT_LEARNING_BRAND_THEME,
          draft: IT_LEARNING_BRAND_THEME,
          customPalettes: IT_LEARNING_PALETTES,
          hasUnpublishedChanges: false,
          lastPublishedAt: new Date(),
        },
      },
      { upsert: true }
    );

    const wsUpdate = {
      websiteName: 'IT Learning Institute',
      contactPhone: `+91 ${targetPhone}`,
      whatsappNumber: `+91 ${targetPhone}`,
      theme: IT_LEARNING_BRAND_THEME,
    };
    if (detectedLogoUrl) {
      wsUpdate.logo = detectedLogoUrl;
    }

    await WebsiteSettings.findOneAndUpdate({}, { $set: wsUpdate }, { upsert: true });

    if (detectedLogoUrl) {
      let headerDoc = await HeaderSettings.findOne();
      if (!headerDoc) {
        headerDoc = await HeaderSettings.create({});
      }
      if (!headerDoc.published?.logos?.mainLogo) {
        headerDoc.published.logos.mainLogo = detectedLogoUrl;
        headerDoc.published.logos.altText = 'IT Learning Institute';
        headerDoc.draft.logos.mainLogo = detectedLogoUrl;
        headerDoc.draft.logos.altText = 'IT Learning Institute';
        headerDoc.markModified('published');
        headerDoc.markModified('draft');
        await headerDoc.save();
      }
    }

    let footerDoc = await FooterSettings.findOne();
    if (!footerDoc) {
      footerDoc = await FooterSettings.create({});
    }
    for (const branch of ['published', 'draft']) {
      if (footerDoc[branch]) {
        footerDoc[branch].content.companyName = 'IT Learning Institute';
        footerDoc[branch].content.contactPhone = `+91 ${targetPhone}`;
        footerDoc[branch].content.whatsappNumber = `+91 ${targetPhone}`;
        if (detectedLogoUrl && !footerDoc[branch].content.footerLogo) {
          footerDoc[branch].content.footerLogo = detectedLogoUrl;
          footerDoc[branch].content.showCompanyNameNextToLogo = false;
        }
        footerDoc[branch].newsletter.backgroundColor = '#E05A2B';
      }
    }
    footerDoc.markModified('published');
    footerDoc.markModified('draft');
    await footerDoc.save();
  }

  let admin = await Admin.findOne({
    $or: [{ email: targetEmail }, { username: targetUsername }],
  }).select('+password');

  if (!admin) {
    const initialPassword = envPassword || generateStrongTempPassword(14);
    admin = new Admin({
      name: targetName,
      username: targetUsername,
      email: targetEmail,
      phone: targetPhone,
      password: initialPassword,
      role: 'super_admin',
      isActive: true,
      mustChangePassword: false,
      twoFactorEnabled: true,
      twoFactorMethod: 'both',
      twoFactorPhone: targetPhone,
      twoFactorEmail: realVerifiedEmail,
    });
    await admin.save();
    return { created: true, username: admin.username, email: admin.email };
  }

  let modified = false;
  if (admin.role !== 'super_admin') {
    admin.role = 'super_admin';
    modified = true;
  }
  if (!admin.isActive) {
    admin.isActive = true;
    modified = true;
  }
  if (!admin.username || forceProvisionFromEnv) {
    admin.username = targetUsername;
    modified = true;
  }
  if (forceProvisionFromEnv) {
    admin.phone = targetPhone;
    admin.twoFactorPhone = targetPhone;
    if (!admin.twoFactorEmail || admin.twoFactorEmail.endsWith('@eduproacademy.com')) {
      admin.twoFactorEmail = realVerifiedEmail;
    }
    admin.twoFactorEnabled = true;
    admin.twoFactorMethod = 'both';
    admin.mustChangePassword = false;
    if (envPassword) {
      admin.password = envPassword;
    }
    modified = true;
  }

  if (modified) {
    await admin.save();
  }

  // Ensure any other pre-existing admin records (e.g. admin@eduproacademy.com) also have
  // a persisted username, 2FA mobile number (7610541166), and 2FA OTP enabled when phone is set
  const otherAdmins = await Admin.find({ _id: { $ne: admin._id } });
  for (const other of otherAdmins) {
    let changed = false;
    if (!other.username && other.email) {
      other.username = other.email.split('@')[0].toLowerCase();
      changed = true;
    }
    if (!other.twoFactorPhone) {
      other.twoFactorPhone = other.phone || targetPhone;
      changed = true;
    }
    if (!other.twoFactorEmail || other.twoFactorEmail.endsWith('@eduproacademy.com')) {
      other.twoFactorEmail = realVerifiedEmail || other.email;
      changed = true;
    }
    if (other.twoFactorPhone && !other.twoFactorEnabled) {
      other.twoFactorEnabled = true;
      other.twoFactorMethod = other.twoFactorMethod || 'both';
      changed = true;
    }
    if (forceProvisionFromEnv && other.email === 'admin@eduproacademy.com' && process.env.SECONDARY_ADMIN_PASSWORD) {
      other.password = process.env.SECONDARY_ADMIN_PASSWORD;
      changed = true;
    }
    if (changed) {
      await other.save({ validateBeforeSave: false });
    }
  }

  return { created: false, updated: modified, username: admin.username, email: admin.email };
}

module.exports = {
  ensureInitialSuperAdmin,
  IT_LEARNING_BRAND_THEME,
  IT_LEARNING_PALETTES,
};
