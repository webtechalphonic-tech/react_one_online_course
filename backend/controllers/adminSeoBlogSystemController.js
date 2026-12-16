const fs = require('fs');
const path = require('path');
const slugify = require('slugify');
const SEOSettings = require('../models/SEOSettings');
const Blog = require('../models/Blog');
const Role = require('../models/Role');
const Course = require('../models/Course');
const PageContent = require('../models/PageContent');
const User = require('../models/User');
const Order = require('../models/Order');
const Enquiry = require('../models/Enquiry');
const Coupon = require('../models/Coupon');
const Media = require('../models/Media');
const Notification = require('../models/Notification');
const Admin = require('../models/Admin');
const WebsiteSettings = require('../models/WebsiteSettings');
const HeaderSettings = require('../models/HeaderSettings');
const FooterSettings = require('../models/FooterSettings');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { sendTemplatedEmail } = require('../services/emailService');
const { recordAuditLog } = require('../services/auditService');
const mongoose = require('mongoose');

async function ensureSeoDoc() {
  let doc = await SEOSettings.findOne();
  if (!doc) doc = await SEOSettings.create({});
  return doc;
}

// ==================== 9. SEO MANAGEMENT ====================

exports.getSeoSettings = asyncHandler(async (_req, res) => {
  const doc = await ensureSeoDoc();
  return sendSuccess(res, doc);
});

exports.updateSeoSettings = asyncHandler(async (req, res) => {
  const doc = await ensureSeoDoc();
  const fields = [
    'websiteMetaTitle',
    'websiteMetaDescription',
    'websiteKeywords',
    'websiteLogo',
    'defaultOgImage',
    'defaultMetaRobots',
    'canonicalBaseUrl',
    'twitterHandle',
    'twitterCardType',
    'organizationSchema',
    'websiteSchemaEnabled',
    'organizationSchemaEnabled',
    'courseSchemaEnabled',
    'breadcrumbSchemaEnabled',
    'faqSchemaEnabled',
    'robotsTxt',
    'redirects',
  ];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) doc[f] = req.body[f];
  });
  await doc.save();

  await WebsiteSettings.findOneAndUpdate(
    {},
    {
      $set: {
        'seo.metaTitle': doc.websiteMetaTitle,
        'seo.metaDescription': doc.websiteMetaDescription,
        'seo.keywords': doc.websiteKeywords,
        'seo.ogImage': doc.defaultOgImage,
        'seo.robotsTxt': doc.robotsTxt,
      },
    },
    { upsert: true }
  );

  await recordAuditLog(req, {
    action: 'UPDATE_SEO_SETTINGS',
    entityType: 'SEOSettings',
    entityId: doc._id,
  });

  return sendSuccess(res, doc, 'Global SEO & technical settings saved!');
});

exports.scanSeoAndBrokenLinks = asyncHandler(async (_req, res) => {
  const [courses, pages, blogs, mediaItems] = await Promise.all([
    Course.find().select('title slug thumbnail thumbnailAlt seo isPublished').lean(),
    PageContent.find().select('title slug sections seo').lean(),
    Blog.find().select('title slug featuredImage featuredImageAlt seo').lean(),
    Media.find({ fileType: 'image' }).select('title url altText').lean(),
  ]);

  const validCourseSlugs = new Set(courses.map((c) => `/course/${c.slug}`));
  const validPageSlugs = new Set([
    '/',
    '/courses',
    '/shop',
    '/categories',
    '/offers',
    '/cart',
    '/checkout',
    '/login',
    '/register',
    '/dashboard',
    '/enquiry',
    '/about',
    '/contact',
    '/faq',
    '/blog',
    '/privacy-policy',
    '/terms-and-conditions',
    '/refund-policy',
    ...pages.map((p) => `/${p.slug}`),
    ...blogs.map((b) => `/blog/${b.slug}`),
  ]);

  const brokenLinks = [];
  let totalChecked = 0;

  pages.forEach((pg) => {
    (pg.sections || []).forEach((sec) => {
      if (sec.buttonLink && sec.buttonLink.startsWith('/')) {
        totalChecked++;
        const cleanPath = sec.buttonLink.split('?')[0];
        if (!validPageSlugs.has(cleanPath) && !validCourseSlugs.has(cleanPath)) {
          brokenLinks.push({
            sourceType: 'Page',
            sourceTitle: pg.title,
            url: sec.buttonLink,
            reason: 'Internal route or slug does not match any published page or course',
          });
        }
      }
    });
  });

  const missingSeoWarnings = [];
  courses.forEach((c) => {
    if (!c.seo?.metaTitle || !c.seo?.metaDescription) {
      missingSeoWarnings.push({
        type: 'Course',
        title: c.title,
        issue: 'Missing custom SEO Meta Title or Meta Description',
      });
    }
    if (c.thumbnail && !c.thumbnailAlt) {
      missingSeoWarnings.push({
        type: 'Course Image',
        title: c.title,
        issue: 'Missing thumbnail image alt text',
      });
    }
  });

  const missingMediaAltCount = mediaItems.filter((m) => !m.altText).length;

  const doc = await ensureSeoDoc();
  doc.brokenLinksReport = {
    lastCheckedAt: new Date(),
    totalChecked,
    brokenLinks,
  };
  await doc.save();

  return sendSuccess(res, {
    lastCheckedAt: doc.brokenLinksReport.lastCheckedAt,
    totalChecked,
    brokenLinks,
    missingSeoWarnings,
    missingMediaAltCount,
  });
});

// ==================== 16. BLOG CMS ====================

async function ensureSeededBlogs() {
  const count = await Blog.countDocuments();
  if (count === 0) {
    await Blog.insertMany([
      {
        title: 'How to Architect Scalable MERN & Cloud Applications in 2026',
        slug: 'architect-scalable-mern-cloud-applications-2026',
        excerpt: 'A practical engineering blueprint covering modular Express APIs, MongoDB compound indexing, caching strategies, and zero-downtime deployments.',
        content: 'Building production-ready full-stack platforms requires far more than connecting components. Start with clean domain boundaries, strict schema validation, idempotent payment pipelines, and layered observability.\n\nIn this guide, our principal faculty breaks down exact patterns taught inside our flagship Full-Stack Bootcamp.',
        featuredImage: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1000&q=80',
        featuredImageAlt: 'Full-Stack Architecture Blueprint',
        category: 'Full-Stack Engineering',
        tags: ['architecture', 'react', 'nodejs', 'mongodb'],
        author: 'Rohan Kulkarni',
        status: 'published',
      },
      {
        title: 'Production RAG & Multi-Agent Workflows: Lessons From Enterprise AI',
        slug: 'production-rag-multi-agent-workflows',
        excerpt: 'Learn how hybrid retrieval, reranking, and deterministic evaluation suites eliminate hallucinations in real-world AI products.',
        content: 'Most Generative AI prototypes fail in production due to poor chunking and zero evaluation harnesses. By pairing hybrid semantic + lexical search with automated faithfulness metrics, engineering teams ship reliable AI copilots.',
        featuredImage: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1000&q=80',
        featuredImageAlt: 'Generative AI Engineering',
        category: 'AI & Machine Learning',
        tags: ['ai', 'rag', 'agents', 'llm'],
        author: 'Dr. Ananya Deshmukh',
        status: 'published',
      },
    ]);
  }
}

exports.adminListBlogs = asyncHandler(async (_req, res) => {
  await ensureSeededBlogs();
  const blogs = await Blog.find()
    .populate('relatedCourses', 'title slug')
    .sort({ createdAt: -1 })
    .lean();
  return sendSuccess(res, blogs);
});

exports.adminCreateBlog = asyncHandler(async (req, res) => {
  const body = req.body;
  if (!body.title || !body.content) {
    throw new ApiError(400, 'Blog title and content are required');
  }
  let slug = slugify(body.slug || body.title, { lower: true, strict: true });
  if (await Blog.exists({ slug })) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }
  const blog = await Blog.create({ ...body, slug });
  return sendSuccess(res, blog, 'Blog post saved', 201);
});

exports.adminUpdateBlog = asyncHandler(async (req, res) => {
  const blog = await Blog.findById(req.params.id);
  if (!blog) throw new ApiError(404, 'Blog post not found');

  Object.assign(blog, req.body);
  if (req.body.slug) {
    blog.slug = slugify(req.body.slug, { lower: true, strict: true });
  }
  await blog.save();
  return sendSuccess(res, blog, 'Blog post updated');
});

exports.adminDeleteBlog = asyncHandler(async (req, res) => {
  await Blog.findByIdAndDelete(req.params.id);
  return sendSuccess(res, null, 'Blog deleted');
});

// ==================== 19. ROLES & PERMISSIONS ====================

const DEFAULT_ROLES = [
  {
    name: 'Super Admin',
    slug: 'super_admin',
    description: 'Unrestricted access to all platform settings, security, and modules.',
    isSystem: true,
  },
  {
    name: 'Administrator',
    slug: 'admin',
    description: 'Full operational management across courses, CMS, orders, and students.',
    isSystem: true,
  },
  {
    name: 'Course Manager',
    slug: 'course_manager',
    description: 'Manages courses, categories, curriculum videos, coupons, and media.',
    isSystem: true,
    permissions: {
      dashboard: { view: true },
      courses: { view: true, create: true, edit: true, delete: true, publish: true },
      media: { view: true, create: true, edit: true, delete: false },
      coupons: { view: true, create: true, edit: true },
    },
  },
  {
    name: 'Order Manager',
    slug: 'order_manager',
    description: 'Handles orders, invoices, refunds, access codes, and student enrollments.',
    isSystem: true,
    permissions: {
      dashboard: { view: true },
      orders: { view: true, edit: true, export: true },
      students: { view: true, edit: true },
      coupons: { view: true },
    },
  },
  {
    name: 'Content Editor',
    slug: 'editor',
    description: 'Edits website pages, header/footer, blogs, FAQs, testimonials, and SEO.',
    isSystem: true,
    permissions: {
      dashboard: { view: true },
      cms: { view: true, create: true, edit: true, publish: true },
      appearance: { view: true, edit: true, publish: true },
      blogs: { view: true, create: true, edit: true, publish: true },
      seo: { view: true, edit: true },
      media: { view: true, create: true, edit: true },
    },
  },
  {
    name: 'Support Staff',
    slug: 'support_staff',
    description: 'Responds to student enquiries and assists learners.',
    isSystem: true,
    permissions: {
      dashboard: { view: true },
      enquiries: { view: true, edit: true, export: true },
      students: { view: true },
    },
  },
];

exports.listRoles = asyncHandler(async (_req, res) => {
  let roles = await Role.find().sort({ createdAt: 1 }).lean();
  if (roles.length === 0) {
    await Role.insertMany(DEFAULT_ROLES);
    roles = await Role.find().sort({ createdAt: 1 }).lean();
  }
  return sendSuccess(res, roles);
});

exports.updateRolePermissions = asyncHandler(async (req, res) => {
  const role = await Role.findById(req.params.id);
  if (!role) throw new ApiError(404, 'Role not found');
  if (role.slug === 'super_admin') {
    throw new ApiError(400, 'Super Admin permissions are permanently unrestricted.');
  }
  if (req.body.name) role.name = req.body.name;
  if (req.body.description !== undefined) role.description = req.body.description;
  if (req.body.permissions) role.permissions = req.body.permissions;
  await role.save();
  return sendSuccess(res, role, 'Role permissions updated');
});

// ==================== GLOBAL CONTACT, WHATSAPP & SMTP HUB ====================

exports.getContactAndSmtpHub = asyncHandler(async (_req, res) => {
  const settings = await WebsiteSettings.findOne()
    .select('+integrations.smtpPass +integrations.razorpayKeySecret')
    .lean();
  return sendSuccess(res, {
    websiteName: settings?.websiteName || 'EduPro Academy',
    contactPhone: settings?.contactPhone || '+91 98765 43210',
    whatsappNumber: settings?.whatsappNumber || '+91 98765 43210',
    contactEmail: settings?.contactEmail || 'support@eduproacademy.com',
    address: settings?.address || '',
    socialLinks: settings?.socialLinks || {},
    smtp: {
      smtpHost: settings?.integrations?.smtpHost || process.env.SMTP_HOST || 'smtp.gmail.com',
      smtpPort: settings?.integrations?.smtpPort || Number(process.env.SMTP_PORT || 587),
      smtpUser: settings?.integrations?.smtpUser || process.env.SMTP_USER || '',
      hasSmtpPass: Boolean(settings?.integrations?.smtpPass || process.env.SMTP_PASS),
    },
  });
});

exports.updateContactAndSmtpHub = asyncHandler(async (req, res) => {
  const {
    websiteName,
    contactPhone,
    whatsappNumber,
    contactEmail,
    address,
    businessHours,
    socialLinks,
    smtpHost,
    smtpPort,
    smtpUser,
    smtpPass,
  } = req.body;

  let settings = await WebsiteSettings.findOne().select('+integrations.smtpPass');
  if (!settings) settings = new WebsiteSettings({});

  if (websiteName !== undefined) settings.websiteName = websiteName;
  if (contactPhone !== undefined) settings.contactPhone = contactPhone;
  if (whatsappNumber !== undefined) settings.whatsappNumber = whatsappNumber;
  if (contactEmail !== undefined) settings.contactEmail = contactEmail;
  if (address !== undefined) settings.address = address;
  if (socialLinks) {
    settings.socialLinks = { ...(settings.socialLinks?.toObject?.() || {}), ...socialLinks };
  }

  const nextInt = { ...(settings.integrations?.toObject?.() || {}) };
  if (smtpHost !== undefined) nextInt.smtpHost = smtpHost;
  if (smtpPort !== undefined) nextInt.smtpPort = Number(smtpPort || 587);
  if (smtpUser !== undefined) nextInt.smtpUser = smtpUser;
  if (smtpPass && String(smtpPass).trim()) {
    nextInt.smtpPass = String(smtpPass).trim();
  }
  settings.integrations = nextInt;
  await settings.save();

  // Propagate phone, whatsapp, email & address to HeaderSettings & FooterSettings so the ENTIRE website reflects it immediately!
  await HeaderSettings.updateMany(
    {},
    {
      $set: {
        'published.components.contactPhone': settings.contactPhone,
        'published.components.contactEmail': settings.contactEmail,
        'draft.components.contactPhone': settings.contactPhone,
        'draft.components.contactEmail': settings.contactEmail,
      },
    }
  );

  const cleanWaDigits = String(settings.whatsappNumber || '').replace(/[^0-9]/g, '');
  const waUrl = cleanWaDigits ? `https://wa.me/${cleanWaDigits}` : '';

  const footerSet = {
    'published.content.companyName': settings.websiteName,
    'published.content.contactPhone': settings.contactPhone,
    'published.content.whatsappNumber': settings.whatsappNumber,
    'published.content.contactEmail': settings.contactEmail,
    'published.content.officeAddress': settings.address,
    'draft.content.companyName': settings.websiteName,
    'draft.content.contactPhone': settings.contactPhone,
    'draft.content.whatsappNumber': settings.whatsappNumber,
    'draft.content.contactEmail': settings.contactEmail,
    'draft.content.officeAddress': settings.address,
  };
  if (businessHours !== undefined) {
    footerSet['published.content.businessHours'] = businessHours;
    footerSet['draft.content.businessHours'] = businessHours;
  }
  if (waUrl) {
    footerSet['published.socialMedia.whatsapp.url'] = waUrl;
    footerSet['draft.socialMedia.whatsapp.url'] = waUrl;
  }
  await FooterSettings.updateMany({}, { $set: footerSet });

  await recordAuditLog(req, {
    action: 'UPDATE_CONTACT_SMTP_HUB',
    entityType: 'WebsiteSettings',
    entityId: settings._id,
    details: 'Updated global phone, WhatsApp, email, and SMTP App Password configuration',
  });

  return sendSuccess(res, { updated: true }, 'Global Contact, WhatsApp & SMTP settings updated across the entire website!');
});

exports.sendTestSmtpEmail = asyncHandler(async (req, res) => {
  const targetEmail = String(req.body.toEmail || req.admin?.email || '').trim();
  if (!targetEmail) throw new ApiError(400, 'Recipient email address is required');

  const result = await sendTemplatedEmail({
    to: targetEmail,
    templateSlug: req.body.templateSlug || 'welcome-email',
    variables: {
      name: req.admin?.name || 'Admin Tester',
      email: targetEmail,
      orderId: 'EDU-TEST-9999',
      amount: '₹2,499',
      courseName: 'Full-Stack Web Development Bootcamp',
      accessCode: 'EDU-TEST-CODE',
      enquiryId: 'ENQ-TEST-101',
    },
    fallbackSubject: 'EduPro Academy — Test SMTP Configuration Successful',
    fallbackHtml:
      '<h2>SMTP Test Successful!</h2><p>Your EduPro Academy email notification pipeline is working properly.</p>',
  });

  return sendSuccess(
    res,
    result,
    result.mode === 'smtp'
      ? `Live SMTP email delivered to ${targetEmail}!`
      : `Simulated email logged for ${targetEmail} (add SMTP App Password to send live emails)`
  );
});

// ==================== 20. GLOBAL SEARCH, NOTIFICATIONS, SYSTEM HEALTH & BACKUP ====================

exports.globalAdminSearch = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return sendSuccess(res, { courses: [], students: [], orders: [], enquiries: [], pages: [] });
  const rx = new RegExp(q, 'i');

  const [courses, students, orders, enquiries, pages] = await Promise.all([
    Course.find({ $or: [{ title: rx }, { slug: rx }] }).select('title slug sellingPrice isPublished').limit(5).lean(),
    User.find({ $or: [{ name: rx }, { email: rx }, { phone: rx }] }).select('name email phone').limit(5).lean(),
    Order.find({ $or: [{ orderNumber: rx }, { 'billingDetails.email': rx }] }).select('orderNumber finalAmount paymentStatus').limit(5).lean(),
    Enquiry.find({ $or: [{ enquiryId: rx }, { name: rx }, { courseName: rx }] }).select('enquiryId name courseName status').limit(5).lean(),
    PageContent.find({ $or: [{ title: rx }, { slug: rx }] }).select('title slug').limit(5).lean(),
  ]);

  return sendSuccess(res, { courses, students, orders, enquiries, pages });
});

exports.listAdminNotifications = asyncHandler(async (_req, res) => {
  const list = await Notification.find({ recipientType: 'admin' })
    .sort({ createdAt: -1 })
    .limit(25)
    .lean();
  const unreadCount = list.filter((n) => !n.isRead).length;
  return sendSuccess(res, { notifications: list, unreadCount });
});

exports.markNotificationsRead = asyncHandler(async (_req, res) => {
  await Notification.updateMany({ recipientType: 'admin', isRead: false }, { isRead: true });
  return sendSuccess(res, { ok: true }, 'All notifications marked read');
});

exports.getSystemHealth = asyncHandler(async (_req, res) => {
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  let diskFilesCount = 0;
  let diskBytes = 0;
  if (fs.existsSync(uploadsDir)) {
    const names = fs.readdirSync(uploadsDir).filter((n) => n !== '.gitkeep');
    diskFilesCount = names.length;
    names.forEach((n) => {
      try {
        diskBytes += fs.statSync(path.join(uploadsDir, n)).size;
      } catch {
        // ignore
      }
    });
  }

  const settings = await WebsiteSettings.findOne()
    .select('+integrations.razorpayKeySecret +integrations.smtpPass +integrations.cloudinaryApiSecret')
    .lean();

  const [coursesCount, usersCount, ordersCount, mediaCount] = await Promise.all([
    Course.countDocuments(),
    User.countDocuments(),
    Order.countDocuments(),
    Media.countDocuments(),
  ]);

  return sendSuccess(res, {
    apiStatus: 'operational',
    uptimeSeconds: Math.round(process.uptime()),
    memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
    database: {
      connected: mongoose.connection.readyState === 1,
      name: mongoose.connection.name || 'edupro_academy',
    },
    storage: {
      localFilesCount: diskFilesCount,
      localSizeMb: Number((diskBytes / (1024 * 1024)).toFixed(2)),
      mediaRecordsCount: mediaCount,
    },
    integrations: {
      razorpayConfigured: Boolean(
        settings?.integrations?.razorpayKeyId || process.env.RAZORPAY_KEY_ID
      ),
      smtpConfigured: Boolean(settings?.integrations?.smtpUser || process.env.SMTP_USER),
      cloudinaryConfigured: Boolean(
        settings?.integrations?.cloudinaryCloudName || process.env.CLOUDINARY_CLOUD_NAME
      ),
    },
    counts: { coursesCount, usersCount, ordersCount },
  });
});

exports.exportDatabaseBackup = asyncHandler(async (req, res) => {
  const [
    websiteSettings,
    headerSettings,
    footerSettings,
    themeSettings,
    typographySettings,
    seoSettings,
    categories,
    courses,
    coupons,
    offers,
    pages,
    faqs,
    testimonials,
    blogs,
    emailTemplates,
  ] = await Promise.all([
    WebsiteSettings.findOne().lean(),
    HeaderSettings.findOne().lean(),
    FooterSettings.findOne().lean(),
    require('../models/ThemeSettings').findOne().lean(),
    require('../models/TypographySettings').findOne().lean(),
    SEOSettings.findOne().lean(),
    require('../models/Category').find().lean(),
    Course.find().lean(),
    Coupon.find().lean(),
    require('../models/Offer').find().lean(),
    PageContent.find().lean(),
    require('../models/FAQ').find().lean(),
    require('../models/Testimonial').find().lean(),
    Blog.find().lean(),
    require('../models/EmailTemplate').find().lean(),
  ]);

  await recordAuditLog(req, {
    action: 'EXPORT_SYSTEM_BACKUP',
    entityType: 'System',
    details: 'Exported JSON platform backup',
  });

  const snapshot = {
    exportedAt: new Date().toISOString(),
    platform: 'EduPro Academy Enterprise CMS',
    data: {
      websiteSettings,
      headerSettings,
      footerSettings,
      themeSettings,
      typographySettings,
      seoSettings,
      categories,
      courses,
      coupons,
      offers,
      pages,
      faqs,
      testimonials,
      blogs,
      emailTemplates,
    },
  };

  res.setHeader('Content-Type', 'application/json');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="edupro_backup_${new Date().toISOString().slice(0, 10)}.json"`
  );
  return res.send(JSON.stringify(snapshot, null, 2));
});

// ==================== ADMIN PROFILE, PASSWORD & SESSION MANAGEMENT ====================

exports.updateOwnAdminProfile = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.admin._id);
  const { name, phone, bio, avatar } = req.body;
  if (name) admin.name = name;
  if (phone !== undefined) admin.phone = phone;
  if (bio !== undefined) admin.bio = bio;
  if (avatar !== undefined) admin.avatar = avatar;
  await admin.save();
  return sendSuccess(res, { admin }, 'Admin profile updated');
});

exports.changeOwnAdminPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    throw new ApiError(400, 'Current and new password (min 6 chars) are required.');
  }
  const admin = await Admin.findById(req.admin._id).select('+password');
  if (!(await admin.comparePassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect.');
  }
  admin.password = newPassword;
  admin.tokenVersion = (admin.tokenVersion || 0) + 1;
  await admin.save();
  return sendSuccess(res, null, 'Password updated and older sessions invalidated.');
});

exports.revokeOtherAdminSessions = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.admin._id);
  admin.tokenVersion = (admin.tokenVersion || 0) + 1;
  await admin.save();

  const jwt = require('jsonwebtoken');
  const freshToken = jwt.sign(
    { id: admin._id, role: admin.role, tv: admin.tokenVersion },
    process.env.ADMIN_JWT_SECRET || 'edupro_admin_jwt_secret',
    { expiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '12h' }
  );

  return sendSuccess(res, { token: freshToken }, 'All other sessions have been signed out.');
});
