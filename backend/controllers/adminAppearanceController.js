const slugify = require('slugify');
const HeaderSettings = require('../models/HeaderSettings');
const FooterSettings = require('../models/FooterSettings');
const Menu = require('../models/Menu');
const ThemeSettings = require('../models/ThemeSettings');
const TypographySettings = require('../models/TypographySettings');
const WebsiteSettings = require('../models/WebsiteSettings');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { processUploadedFile } = require('../middleware/uploadMiddleware');
const { recordAuditLog } = require('../services/auditService');

const DEFAULT_NAV_ITEMS = [
  { id: 'nav-home', label: 'Home', url: '/', enabled: true, order: 0, children: [] },
  {
    id: 'nav-courses',
    label: 'Courses',
    url: '/courses',
    enabled: true,
    order: 1,
    children: [
      { id: 'nav-all', label: 'All Industry Tracks', url: '/courses', enabled: true, children: [] },
      { id: 'nav-cats', label: 'Course Categories', url: '/categories', enabled: true, children: [] },
      { id: 'nav-offers', label: 'Special Scholarships', url: '/offers', enabled: true, children: [] },
    ],
  },
  { id: 'nav-shop', label: 'Shop', url: '/shop', enabled: true, order: 2, children: [] },
  { id: 'nav-offers-top', label: 'Offers', url: '/offers', enabled: true, order: 3, children: [] },
  { id: 'nav-blog', label: 'Blog', url: '/blog', enabled: true, order: 4, children: [] },
  { id: 'nav-dash', label: 'Student Dashboard', url: '/dashboard', enabled: true, order: 5, children: [] },
  { id: 'nav-enq', label: 'Enquire Now', url: '/enquiry', enabled: true, order: 6, children: [] },
];

const DEFAULT_FOOTER_COLUMNS = [
  {
    id: 'col-popular',
    heading: 'Popular Courses',
    columnType: 'popular_courses',
    enabled: true,
    order: 0,
    links: [],
  },
  {
    id: 'col-quick',
    heading: 'Quick Links',
    columnType: 'links',
    enabled: true,
    order: 1,
    links: [
      { id: 'fl-1', label: 'About Us', url: '/about', enabled: true },
      { id: 'fl-2', label: 'All Courses', url: '/courses', enabled: true },
      { id: 'fl-3', label: 'Categories', url: '/categories', enabled: true },
      { id: 'fl-4', label: 'Offers & Coupons', url: '/offers', enabled: true },
      { id: 'fl-5', label: 'Engineering Blog', url: '/blog', enabled: true },
      { id: 'fl-6', label: 'FAQs', url: '/faq', enabled: true },
      { id: 'fl-7', label: 'Contact Us', url: '/contact', enabled: true },
    ],
  },
  {
    id: 'col-contact',
    heading: 'Contact & Support',
    columnType: 'contact',
    enabled: true,
    order: 2,
    links: [],
  },
];

const DEFAULT_COPYRIGHT_LINKS = [
  { label: 'Privacy Policy', url: '/privacy-policy' },
  { label: 'Terms & Conditions', url: '/terms-and-conditions' },
  { label: 'Refund Policy', url: '/refund-policy' },
];

async function ensureHeaderDoc() {
  let doc = await HeaderSettings.findOne();
  if (!doc) {
    doc = await HeaderSettings.create({
      published: { menuItems: DEFAULT_NAV_ITEMS },
      draft: { menuItems: DEFAULT_NAV_ITEMS },
      hasUnpublishedChanges: false,
    });
  } else if (!doc.published?.menuItems?.length && !doc.draft?.menuItems?.length) {
    doc.published.menuItems = DEFAULT_NAV_ITEMS;
    doc.draft.menuItems = DEFAULT_NAV_ITEMS;
    await doc.save();
  }
  return doc;
}

async function ensureFooterDoc() {
  let doc = await FooterSettings.findOne();
  if (!doc) {
    doc = await FooterSettings.create({
      published: {
        columns: DEFAULT_FOOTER_COLUMNS,
        copyright: {
          copyrightText: 'All rights reserved.',
          copyrightYear: String(new Date().getFullYear()),
          poweredByText: 'Powered by EduPro Enterprise LMS',
          bottomLinks: DEFAULT_COPYRIGHT_LINKS,
        },
      },
      draft: {
        columns: DEFAULT_FOOTER_COLUMNS,
        copyright: {
          copyrightText: 'All rights reserved.',
          copyrightYear: String(new Date().getFullYear()),
          poweredByText: 'Powered by EduPro Enterprise LMS',
          bottomLinks: DEFAULT_COPYRIGHT_LINKS,
        },
      },
      hasUnpublishedChanges: false,
    });
  }
  return doc;
}

async function ensureThemeDoc() {
  let doc = await ThemeSettings.findOne();
  if (!doc) {
    doc = await ThemeSettings.create({
      customPalettes: [
        {
          name: 'EduPro Royal Indigo',
          primaryColor: '#6336C7',
          secondaryColor: '#302C83',
          accentColor: '#8B5CF6',
          backgroundColor: '#F7F8FC',
          cardBackground: '#FFFFFF',
        },
        {
          name: 'Midnight Dark SaaS',
          primaryColor: '#8B5CF6',
          secondaryColor: '#6366F1',
          accentColor: '#38BDF8',
          backgroundColor: '#0B0F19',
          cardBackground: '#111827',
        },
      ],
    });
  }
  return doc;
}

async function ensureTypographyDoc() {
  let doc = await TypographySettings.findOne();
  if (!doc) {
    doc = await TypographySettings.create({});
  }
  return doc;
}

// ==================== 3. HEADER BUILDER ====================

exports.getHeaderSettings = asyncHandler(async (_req, res) => {
  const doc = await ensureHeaderDoc();
  return sendSuccess(res, doc);
});

exports.saveHeaderDraft = asyncHandler(async (req, res) => {
  const doc = await ensureHeaderDoc();
  doc.draft = { ...(doc.draft?.toObject?.() || {}), ...req.body };
  doc.hasUnpublishedChanges = true;
  await doc.save();

  await recordAuditLog(req, {
    action: 'SAVE_HEADER_DRAFT',
    entityType: 'HeaderSettings',
    entityId: doc._id,
    details: 'Saved Header Builder draft configuration',
  });

  return sendSuccess(res, doc, 'Header draft saved');
});

exports.publishHeaderSettings = asyncHandler(async (req, res) => {
  const doc = await ensureHeaderDoc();
  if (req.body && Object.keys(req.body).length > 0) {
    doc.draft = { ...(doc.draft?.toObject?.() || {}), ...req.body };
  }
  doc.published = doc.draft;
  doc.hasUnpublishedChanges = false;
  doc.lastPublishedAt = new Date();
  await doc.save();

  // Sync logo/favicon & header Menu for backward compatibility
  const logos = doc.published?.logos || {};
  const updateSite = {};
  if (logos.mainLogo !== undefined) updateSite.logo = logos.mainLogo;
  if (logos.favicon !== undefined && logos.favicon) updateSite.favicon = logos.favicon;
  if (Object.keys(updateSite).length) {
    await WebsiteSettings.findOneAndUpdate({}, { $set: updateSite }, { upsert: true });
  }

  if (doc.published?.menuItems?.length) {
    await Menu.findOneAndUpdate(
      { slug: 'header-menu' },
      {
        name: 'Main Header Navigation',
        slug: 'header-menu',
        location: 'header',
        isActive: true,
        items: doc.published.menuItems,
      },
      { upsert: true }
    );
  }

  await recordAuditLog(req, {
    action: 'PUBLISH_HEADER',
    entityType: 'HeaderSettings',
    entityId: doc._id,
    details: 'Published Header configuration to live website',
  });

  return sendSuccess(res, doc, 'Header published to live website!');
});

exports.resetHeaderSettings = asyncHandler(async (req, res) => {
  await HeaderSettings.deleteMany({});
  const fresh = await ensureHeaderDoc();
  await recordAuditLog(req, {
    action: 'RESET_HEADER',
    entityType: 'HeaderSettings',
    entityId: fresh._id,
  });
  return sendSuccess(res, fresh, 'Header reset to defaults');
});

// ==================== 4. FOOTER BUILDER ====================

exports.getFooterSettings = asyncHandler(async (_req, res) => {
  const doc = await ensureFooterDoc();
  return sendSuccess(res, doc);
});

exports.saveFooterDraft = asyncHandler(async (req, res) => {
  const doc = await ensureFooterDoc();
  doc.draft = { ...(doc.draft?.toObject?.() || {}), ...req.body };
  doc.hasUnpublishedChanges = true;
  await doc.save();
  return sendSuccess(res, doc, 'Footer draft saved');
});

exports.publishFooterSettings = asyncHandler(async (req, res) => {
  const doc = await ensureFooterDoc();
  if (req.body && Object.keys(req.body).length > 0) {
    doc.draft = { ...(doc.draft?.toObject?.() || {}), ...req.body };
  }
  doc.published = doc.draft;
  doc.hasUnpublishedChanges = false;
  doc.lastPublishedAt = new Date();
  await doc.save();

  if (doc.published?.content?.companyDescription) {
    await WebsiteSettings.findOneAndUpdate(
      {},
      { $set: { footerDescription: doc.published.content.companyDescription } },
      { upsert: true }
    );
  }

  await recordAuditLog(req, {
    action: 'PUBLISH_FOOTER',
    entityType: 'FooterSettings',
    entityId: doc._id,
    details: 'Published Footer configuration to live website',
  });

  return sendSuccess(res, doc, 'Footer published to live website!');
});

exports.resetFooterSettings = asyncHandler(async (req, res) => {
  await FooterSettings.deleteMany({});
  const fresh = await ensureFooterDoc();
  await recordAuditLog(req, {
    action: 'RESET_FOOTER',
    entityType: 'FooterSettings',
    entityId: fresh._id,
  });
  return sendSuccess(res, fresh, 'Footer reset to defaults');
});

// ==================== 11. NAVIGATION MENU MANAGER ====================

exports.listMenus = asyncHandler(async (_req, res) => {
  let menus = await Menu.find().sort({ createdAt: 1 }).lean();
  if (menus.length === 0) {
    await Menu.insertMany([
      {
        name: 'Primary Header Menu',
        slug: 'header-menu',
        location: 'header',
        isActive: true,
        items: DEFAULT_NAV_ITEMS,
      },
      {
        name: 'Footer Quick Links Menu',
        slug: 'footer-menu',
        location: 'footer',
        isActive: true,
        items: DEFAULT_FOOTER_COLUMNS[1].links,
      },
      {
        name: 'Mobile Drawer Menu',
        slug: 'mobile-menu',
        location: 'mobile',
        isActive: true,
        items: DEFAULT_NAV_ITEMS,
      },
    ]);
    menus = await Menu.find().sort({ createdAt: 1 }).lean();
  }
  return sendSuccess(res, menus);
});

exports.createMenu = asyncHandler(async (req, res) => {
  const { name, location, items, isActive } = req.body;
  if (!name) throw new ApiError(400, 'Menu name is required');
  const slug = slugify(req.body.slug || name, { lower: true, strict: true });
  const menu = await Menu.create({
    name,
    slug,
    location: location || 'custom',
    isActive: isActive !== false,
    items: Array.isArray(items) ? items : [],
  });
  return sendSuccess(res, menu, 'Menu created', 201);
});

exports.updateMenu = asyncHandler(async (req, res) => {
  const menu = await Menu.findById(req.params.id);
  if (!menu) throw new ApiError(404, 'Menu not found');

  const { name, location, items, isActive } = req.body;
  if (name) menu.name = name;
  if (location) menu.location = location;
  if (isActive !== undefined) menu.isActive = Boolean(isActive);
  if (Array.isArray(items)) menu.items = items;
  await menu.save();

  // Keep HeaderSettings synced if updating active header menu
  if (menu.location === 'header' && menu.isActive) {
    const hDoc = await ensureHeaderDoc();
    hDoc.draft.menuItems = menu.items;
    hDoc.published.menuItems = menu.items;
    await hDoc.save();
  }

  await recordAuditLog(req, {
    action: 'UPDATE_MENU',
    entityType: 'Menu',
    entityId: menu._id,
    details: `Updated navigation menu "${menu.name}" (${menu.location})`,
  });

  return sendSuccess(res, menu, 'Menu saved and published');
});

exports.deleteMenu = asyncHandler(async (req, res) => {
  const menu = await Menu.findById(req.params.id);
  if (!menu) throw new ApiError(404, 'Menu not found');
  if (['header-menu', 'footer-menu', 'mobile-menu'].includes(menu.slug)) {
    throw new ApiError(400, 'System default menus cannot be deleted (you can edit their items).');
  }
  await menu.deleteOne();
  return sendSuccess(res, null, 'Menu deleted');
});

// ==================== 6. THEME CUSTOMIZER ====================

exports.getThemeSettings = asyncHandler(async (_req, res) => {
  const doc = await ensureThemeDoc();
  return sendSuccess(res, doc);
});

exports.saveThemeDraft = asyncHandler(async (req, res) => {
  const doc = await ensureThemeDoc();
  const { customPalettes, ...draftColors } = req.body;
  doc.draft = { ...(doc.draft?.toObject?.() || {}), ...draftColors };
  if (Array.isArray(customPalettes)) {
    doc.customPalettes = customPalettes;
  }
  doc.hasUnpublishedChanges = true;
  await doc.save();
  return sendSuccess(res, doc, 'Theme draft saved');
});

exports.publishThemeSettings = asyncHandler(async (req, res) => {
  const doc = await ensureThemeDoc();
  if (req.body && Object.keys(req.body).length > 0) {
    const { customPalettes, ...draftColors } = req.body;
    doc.draft = { ...(doc.draft?.toObject?.() || {}), ...draftColors };
    if (Array.isArray(customPalettes)) doc.customPalettes = customPalettes;
  }
  doc.published = doc.draft;
  doc.hasUnpublishedChanges = false;
  doc.lastPublishedAt = new Date();
  await doc.save();

  // Keep legacy WebsiteSettings.theme synchronized
  await WebsiteSettings.findOneAndUpdate(
    {},
    {
      $set: {
        'theme.primaryColor': doc.published.primaryColor,
        'theme.secondaryColor': doc.published.secondaryColor,
        'theme.accentColor': doc.published.accentColor,
        'theme.backgroundColor': doc.published.backgroundColor,
        'theme.buttonStyle': doc.published.buttonStyle,
        'theme.borderRadius': doc.published.borderRadius,
        'theme.containerWidth': doc.published.containerWidth,
      },
    },
    { upsert: true }
  );

  await recordAuditLog(req, {
    action: 'PUBLISH_THEME',
    entityType: 'ThemeSettings',
    entityId: doc._id,
    details: `Published global color theme (${doc.published.mode} mode)`,
  });

  return sendSuccess(res, doc, 'Global color theme published!');
});

exports.resetThemeSettings = asyncHandler(async (_req, res) => {
  await ThemeSettings.deleteMany({});
  const fresh = await ensureThemeDoc();
  return sendSuccess(res, fresh, 'Theme reset to defaults');
});

// ==================== 5. GLOBAL TYPOGRAPHY MANAGER ====================

exports.getTypographySettings = asyncHandler(async (_req, res) => {
  const doc = await ensureTypographyDoc();
  return sendSuccess(res, doc);
});

exports.saveTypographyDraft = asyncHandler(async (req, res) => {
  const doc = await ensureTypographyDoc();
  const { customFonts, ...typoDraft } = req.body;
  doc.draft = {
    ...(doc.draft?.toObject?.() || {}),
    ...typoDraft,
    elements: {
      ...(doc.draft?.elements?.toObject?.() || {}),
      ...(typoDraft.elements || {}),
    },
  };
  if (Array.isArray(customFonts)) {
    doc.customFonts = customFonts;
  }
  doc.hasUnpublishedChanges = true;
  await doc.save();
  return sendSuccess(res, doc, 'Typography draft saved');
});

exports.publishTypographySettings = asyncHandler(async (req, res) => {
  const doc = await ensureTypographyDoc();
  if (req.body && Object.keys(req.body).length > 0) {
    const { customFonts, ...typoDraft } = req.body;
    doc.draft = {
      ...(doc.draft?.toObject?.() || {}),
      ...typoDraft,
      elements: {
        ...(doc.draft?.elements?.toObject?.() || {}),
        ...(typoDraft.elements || {}),
      },
    };
    if (Array.isArray(customFonts)) doc.customFonts = customFonts;
  }
  doc.published = doc.draft;
  doc.hasUnpublishedChanges = false;
  doc.lastPublishedAt = new Date();
  await doc.save();

  await WebsiteSettings.findOneAndUpdate(
    {},
    {
      $set: {
        'theme.headingFontFamily': doc.published.headingFontFamily,
        'theme.bodyFontFamily': doc.published.bodyFontFamily,
        'theme.baseFontSize': doc.published.baseFontSize,
      },
    },
    { upsert: true }
  );

  await recordAuditLog(req, {
    action: 'PUBLISH_TYPOGRAPHY',
    entityType: 'TypographySettings',
    entityId: doc._id,
    details: 'Published global responsive typography rules',
  });

  return sendSuccess(res, doc, 'Global typography published!');
});

exports.resetTypographySettings = asyncHandler(async (_req, res) => {
  await TypographySettings.deleteMany({});
  const fresh = await ensureTypographyDoc();
  return sendSuccess(res, fresh, 'Typography reset to defaults');
});

exports.uploadCustomFont = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please upload a .woff2, .woff, .ttf, or .otf font file');
  const fontName = String(req.body.name || req.file.originalname.split('.')[0]).trim();
  const ext = req.file.originalname.split('.').pop().toLowerCase();
  const formatMap = { woff2: 'woff2', woff: 'woff', ttf: 'truetype', otf: 'opentype' };

  const uploaded = await processUploadedFile(req.file, 'edupro/fonts');
  const doc = await ensureTypographyDoc();
  doc.customFonts.push({
    name: fontName,
    url: uploaded.url,
    format: formatMap[ext] || 'woff2',
  });
  await doc.save();

  return sendSuccess(res, doc, `Custom font "${fontName}" uploaded`, 201);
});

module.exports.ensureHeaderDoc = ensureHeaderDoc;
module.exports.ensureFooterDoc = ensureFooterDoc;
module.exports.ensureThemeDoc = ensureThemeDoc;
module.exports.ensureTypographyDoc = ensureTypographyDoc;
