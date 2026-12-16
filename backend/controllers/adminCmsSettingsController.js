const fs = require('fs');
const path = require('path');
const slugify = require('slugify');
const WebsiteSettings = require('../models/WebsiteSettings');
const PageContent = require('../models/PageContent');
const Media = require('../models/Media');
const Course = require('../models/Course');
const Testimonial = require('../models/Testimonial');
const FAQ = require('../models/FAQ');
const EmailTemplate = require('../models/EmailTemplate');
const Admin = require('../models/Admin');
const AuditLog = require('../models/AuditLog');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { processUploadedFile, detectFileCategory } = require('../middleware/uploadMiddleware');
const { sanitizeCustomHtml } = require('../utils/htmlSanitizer');
const { recordAuditLog } = require('../services/auditService');

// Auto-index any orphaned files in backend/uploads/ + seeded course images so previously uploaded files ALWAYS appear in Media Library!
async function syncDiskUploadsToMediaLibrary() {
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (fs.existsSync(uploadsDir)) {
    const diskFiles = fs.readdirSync(uploadsDir).filter((f) => f !== '.gitkeep');
    if (diskFiles.length > 0) {
      const existingUrls = new Set(
        (await Media.find({ url: { $regex: '^/uploads/' } }).select('url').lean()).map((m) => m.url)
      );
      for (const fname of diskFiles) {
        const url = `/uploads/${fname}`;
        if (!existingUrls.has(url)) {
          const ext = path.extname(fname).toLowerCase();
          let size = 0;
          try {
            size = fs.statSync(path.join(uploadsDir, fname)).size;
          } catch {
            size = 0;
          }
          await Media.create({
            title: fname.replace(/^\d+-[a-z0-9]*-?/i, ''),
            fileName: fname,
            url,
            publicId: fname,
            fileType: detectFileCategory('', ext),
            size,
            folder: 'Courses',
          });
        }
      }
    }
  }

  // Also ensure seeded starter images appear if Media collection is completely empty
  const totalCount = await Media.countDocuments();
  if (totalCount === 0) {
    const courses = await Course.find().select('title thumbnail').limit(6).lean();
    const seedMedia = courses
      .filter((c) => c.thumbnail)
      .map((c) => ({
        title: `${c.title} Cover`,
        fileName: `${c.title.slice(0, 24)}.jpg`,
        altText: c.title,
        url: c.thumbnail,
        fileType: 'image',
        folder: 'Course Images',
      }));
    if (seedMedia.length > 0) {
      await Media.insertMany(seedMedia);
    }
  }
}

// ==================== SETTINGS ====================

exports.adminGetSettings = asyncHandler(async (_req, res) => {
  let settings = await WebsiteSettings.findOne().lean();
  if (!settings) settings = await WebsiteSettings.create({});
  return sendSuccess(res, settings);
});

exports.adminUpdateSettings = asyncHandler(async (req, res) => {
  let settings = await WebsiteSettings.findOne().select(
    '+integrations.razorpayKeySecret +integrations.smtpPass +integrations.cloudinaryApiSecret'
  );
  if (!settings) settings = new WebsiteSettings({});

  const body = req.body;
  const topFields = [
    'websiteName',
    'tagline',
    'websiteUrl',
    'logo',
    'favicon',
    'contactEmail',
    'contactPhone',
    'whatsappNumber',
    'address',
    'timezone',
    'footerDescription',
    'currencySymbol',
    'currencyCode',
    'taxPercentage',
    'defaultCourseValidityDays',
    'allowRegistration',
    'allowRepurchase',
    'razorpayMode',
    'paymentEnabled',
    'uploadMaxSizeMb',
    'allowedFileTypes',
    'statistics',
  ];

  topFields.forEach((f) => {
    if (body[f] !== undefined) settings[f] = body[f];
  });

  if (body.socialLinks) {
    settings.socialLinks = { ...(settings.socialLinks?.toObject?.() || {}), ...body.socialLinks };
  }
  if (body.theme) {
    settings.theme = { ...(settings.theme?.toObject?.() || {}), ...body.theme };
  }
  if (body.homepage) {
    settings.homepage = { ...(settings.homepage?.toObject?.() || {}), ...body.homepage };
  }
  if (body.seo) {
    settings.seo = { ...(settings.seo?.toObject?.() || {}), ...body.seo };
  }
  if (body.integrations) {
    const existingInt = settings.integrations?.toObject?.() || {};
    const nextInt = { ...existingInt };
    Object.keys(body.integrations).forEach((k) => {
      if (body.integrations[k] !== '' && body.integrations[k] !== undefined) {
        nextInt[k] = body.integrations[k];
      }
    });
    settings.integrations = nextInt;
  }

  await settings.save();

  await recordAuditLog(req, {
    action: 'UPDATE_WEBSITE_SETTINGS',
    entityType: 'WebsiteSettings',
    entityId: settings._id,
    details: 'Updated platform settings',
  });

  return sendSuccess(res, settings, 'Settings saved');
});

// ==================== 7. PAGE BUILDER CMS ====================

function normalizeSections(sectionsInput = []) {
  if (!Array.isArray(sectionsInput)) return [];
  return sectionsInput.map((sec, idx) => ({
    ...sec,
    sectionType: sec.sectionType || 'image_text',
    customHtml: sec.customHtml ? sanitizeCustomHtml(sec.customHtml) : '',
    order: sec.order !== undefined ? Number(sec.order) : idx,
    enabled: sec.enabled !== false,
  }));
}

exports.adminListPages = asyncHandler(async (_req, res) => {
  const pages = await PageContent.find().sort({ slug: 1 }).lean();
  return sendSuccess(res, pages);
});

exports.adminCreatePage = asyncHandler(async (req, res) => {
  const title = String(req.body.title || '').trim();
  if (!title) throw new ApiError(400, 'Page title is required');
  let slug = slugify(req.body.slug || title, { lower: true, strict: true });
  if (await PageContent.exists({ slug })) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const normalized = normalizeSections(req.body.sections || []);
  const created = await PageContent.create({
    slug,
    title,
    subtitle: req.body.subtitle || '',
    featuredImage: req.body.featuredImage || '',
    status: req.body.status || 'published',
    isPublished: (req.body.status || 'published') === 'published',
    sections: normalized,
    draftSections: normalized,
    seo: req.body.seo || {},
  });

  await recordAuditLog(req, {
    action: 'CREATE_CMS_PAGE',
    entityType: 'PageContent',
    entityId: created._id,
    details: `Created page "/${created.slug}"`,
  });

  return sendSuccess(res, created, 'Page created', 201);
});

exports.adminGetPage = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '').toLowerCase();
  const page = await PageContent.findOne({ slug }).lean();
  if (!page) {
    return sendSuccess(res, {
      slug,
      title: slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      subtitle: '',
      status: 'published',
      isPublished: true,
      sections: [],
      draftSections: [],
      seo: {},
    });
  }
  return sendSuccess(res, page);
});

exports.adminUpsertPage = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || req.body.slug || '').toLowerCase();
  if (!slug) throw new ApiError(400, 'Page slug is required');

  const {
    title,
    subtitle,
    featuredImage,
    featuredImageAlt,
    status,
    isPublished,
    scheduledAt,
    sections,
    saveAsDraftOnly,
    seo,
  } = req.body;

  const normalizedSections = normalizeSections(sections);
  const targetStatus = status || (isPublished === false ? 'draft' : 'published');
  const publishNow = !saveAsDraftOnly && targetStatus === 'published';

  const updateFields = {
    slug,
    title: title || slug,
    subtitle: subtitle || '',
    featuredImage: featuredImage || '',
    featuredImageAlt: featuredImageAlt || '',
    status: saveAsDraftOnly ? 'draft' : targetStatus,
    scheduledAt: scheduledAt || null,
    draftSections: normalizedSections,
    seo: seo || {},
  };

  if (publishNow) {
    updateFields.sections = normalizedSections;
    updateFields.isPublished = true;
    updateFields.hasUnpublishedChanges = false;
  } else {
    updateFields.hasUnpublishedChanges = true;
    if (targetStatus === 'draft' && !saveAsDraftOnly) {
      updateFields.isPublished = false;
    }
  }

  const updated = await PageContent.findOneAndUpdate(
    { slug },
    { $set: updateFields },
    { upsert: true, new: true }
  );

  await recordAuditLog(req, {
    action: saveAsDraftOnly ? 'SAVE_PAGE_DRAFT' : 'PUBLISH_CMS_PAGE',
    entityType: 'PageContent',
    entityId: updated._id,
    details: `${saveAsDraftOnly ? 'Saved draft' : 'Published'} page "${slug}"`,
  });

  return sendSuccess(
    res,
    updated,
    saveAsDraftOnly ? 'Page draft saved' : 'Page published to live website!'
  );
});

exports.adminDuplicatePage = asyncHandler(async (req, res) => {
  const source = await PageContent.findOne({ slug: req.params.slug.toLowerCase() }).lean();
  if (!source) throw new ApiError(404, 'Source page not found');

  const newSlug = `${source.slug}-copy-${Date.now().toString(36).slice(-4)}`;
  const copy = await PageContent.create({
    slug: newSlug,
    title: `${source.title} (Copy)`,
    subtitle: source.subtitle,
    featuredImage: source.featuredImage,
    status: 'draft',
    isPublished: false,
    sections: source.sections || [],
    draftSections: source.draftSections?.length ? source.draftSections : source.sections || [],
    seo: source.seo || {},
  });
  return sendSuccess(res, copy, 'Page duplicated as draft', 201);
});

exports.adminDeletePage = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '').toLowerCase();
  const protectedSlugs = ['home', 'about', 'contact', 'privacy-policy', 'terms-and-conditions', 'refund-policy'];
  if (protectedSlugs.includes(slug)) {
    throw new ApiError(400, `Core system page "${slug}" cannot be deleted (you can edit or hide its sections).`);
  }
  await PageContent.findOneAndDelete({ slug });
  return sendSuccess(res, null, 'Page deleted');
});

// ==================== 10. CENTRAL MEDIA LIBRARY ====================

exports.adminListMedia = asyncHandler(async (req, res) => {
  await syncDiskUploadsToMediaLibrary();

  const filter = {};
  if (req.query.fileType) filter.fileType = req.query.fileType;
  if (req.query.folder) filter.folder = req.query.folder;
  if (req.query.dateRange) {
    const days = Number(req.query.dateRange);
    if (days > 0) {
      filter.createdAt = { $gte: new Date(Date.now() - days * 86400000) };
    }
  }
  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).trim(), 'i');
    filter.$or = [{ title: rx }, { fileName: rx }, { altText: rx }];
  }

  const items = await Media.find(filter).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, items);
});

exports.adminUploadMedia = asyncHandler(async (req, res) => {
  const files = req.files?.length ? req.files : req.file ? [req.file] : [];
  if (!files.length) throw new ApiError(400, 'Please attach at least one file to upload.');

  const folder = String(req.body.folder || 'Courses').trim();
  const createdDocs = [];

  for (const file of files) {
    const processed = await processUploadedFile(
      file,
      `edupro/${folder.toLowerCase().replace(/\s+/g, '_')}`
    );
    const doc = await Media.create({
      title: files.length === 1 && req.body.title ? req.body.title : processed.fileName,
      fileName: processed.fileName,
      altText: req.body.altText || processed.fileName.split('.')[0],
      url: processed.url,
      publicId: processed.publicId,
      fileType: processed.fileType,
      mimeType: processed.mimeType,
      size: processed.size,
      width: processed.width || 0,
      height: processed.height || 0,
      folder,
      uploadedBy: req.admin?._id || null,
    });
    createdDocs.push(doc);
  }

  return sendSuccess(
    res,
    files.length === 1 && !req.files ? createdDocs[0] : createdDocs,
    `Uploaded ${createdDocs.length} file(s) to Media Library`,
    201
  );
});

exports.adminUpdateMediaMeta = asyncHandler(async (req, res) => {
  const doc = await Media.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Media item not found');

  if (req.body.title !== undefined) doc.title = String(req.body.title).trim();
  if (req.body.altText !== undefined) doc.altText = String(req.body.altText).trim();
  if (req.body.folder !== undefined) doc.folder = String(req.body.folder).trim();
  await doc.save();

  return sendSuccess(res, doc, 'Media details updated');
});

exports.adminReplaceMedia = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please attach a replacement file.');
  const existing = await Media.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Media record not found');

  const processed = await processUploadedFile(
    req.file,
    `edupro/${(existing.folder || 'courses').toLowerCase().replace(/\s+/g, '_')}`
  );

  existing.fileName = processed.fileName;
  existing.url = processed.url;
  existing.publicId = processed.publicId;
  existing.fileType = processed.fileType;
  existing.mimeType = processed.mimeType;
  existing.size = processed.size;
  existing.width = processed.width || 0;
  existing.height = processed.height || 0;
  if (req.body.title) existing.title = req.body.title;
  if (req.body.altText !== undefined) existing.altText = req.body.altText;
  await existing.save();

  return sendSuccess(res, existing, 'Media file replaced');
});

exports.adminDeleteMedia = asyncHandler(async (req, res) => {
  const doc = await Media.findByIdAndDelete(req.params.id);
  if (doc?.url?.startsWith('/uploads/')) {
    const localPath = path.join(__dirname, '..', 'uploads', path.basename(doc.url));
    fs.unlink(localPath, () => {});
  }
  return sendSuccess(res, null, 'Media deleted');
});

// ==================== TESTIMONIALS, FAQS, EMAILS & STAFF ====================

exports.adminListTestimonials = asyncHandler(async (_req, res) => {
  const list = await Testimonial.find()
    .populate('course', 'title slug')
    .sort({ order: 1, createdAt: -1 })
    .lean();
  return sendSuccess(res, list);
});

exports.adminCreateTestimonial = asyncHandler(async (req, res) => {
  const doc = await Testimonial.create({
    ...req.body,
    course: req.body.course || null,
  });
  return sendSuccess(res, doc, 'Testimonial added', 201);
});

exports.adminUpdateTestimonial = asyncHandler(async (req, res) => {
  const doc = await Testimonial.findByIdAndUpdate(
    req.params.id,
    { ...req.body, course: req.body.course || null },
    { new: true }
  );
  if (!doc) throw new ApiError(404, 'Testimonial not found');
  return sendSuccess(res, doc, 'Testimonial updated');
});

exports.adminDeleteTestimonial = asyncHandler(async (req, res) => {
  await Testimonial.findByIdAndDelete(req.params.id);
  return sendSuccess(res, null, 'Testimonial deleted');
});

exports.adminListFaqs = asyncHandler(async (_req, res) => {
  const list = await FAQ.find().sort({ order: 1, createdAt: 1 }).lean();
  return sendSuccess(res, list);
});

exports.adminCreateFaq = asyncHandler(async (req, res) => {
  const count = await FAQ.countDocuments();
  const doc = await FAQ.create({
    ...req.body,
    order: req.body.order !== undefined ? Number(req.body.order) : count,
  });
  return sendSuccess(res, doc, 'FAQ created', 201);
});

exports.adminUpdateFaq = asyncHandler(async (req, res) => {
  const doc = await FAQ.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!doc) throw new ApiError(404, 'FAQ not found');
  return sendSuccess(res, doc, 'FAQ updated');
});

exports.adminReorderFaqs = asyncHandler(async (req, res) => {
  const orderedIds = Array.isArray(req.body.orderedIds) ? req.body.orderedIds : [];
  await Promise.all(orderedIds.map((id, idx) => FAQ.findByIdAndUpdate(id, { order: idx })));
  const list = await FAQ.find().sort({ order: 1 }).lean();
  return sendSuccess(res, list, 'FAQ order updated');
});

exports.adminDeleteFaq = asyncHandler(async (req, res) => {
  await FAQ.findByIdAndDelete(req.params.id);
  return sendSuccess(res, null, 'FAQ deleted');
});

exports.adminListEmailTemplates = asyncHandler(async (_req, res) => {
  let list = await EmailTemplate.find().sort({ name: 1 }).lean();
  const hasRefundTpl = list.some((t) => t.slug === 'refund-notification');
  if (!hasRefundTpl) {
    await EmailTemplate.create({
      slug: 'refund-notification',
      name: 'Refund Notification',
      subject: 'Refund Processed for Order {{orderId}} — EduPro Academy',
      bodyHtml:
        '<h2>Refund Confirmation</h2><p>Hi {{name}}, your refund of {{amount}} for Order <strong>{{orderId}}</strong> has been processed and will reflect in 5–7 business days.</p>',
      variables: ['name', 'orderId', 'amount'],
      isActive: true,
    });
    list = await EmailTemplate.find().sort({ name: 1 }).lean();
  }
  return sendSuccess(res, list);
});

exports.adminUpdateEmailTemplate = asyncHandler(async (req, res) => {
  const doc = await EmailTemplate.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!doc) throw new ApiError(404, 'Email template not found');
  return sendSuccess(res, doc, 'Email template saved');
});

exports.adminListStaff = asyncHandler(async (_req, res) => {
  const staff = await Admin.find().sort({ createdAt: 1 }).lean();
  return sendSuccess(res, staff);
});

exports.adminCreateStaff = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required');
  }
  const staff = await Admin.create({
    name,
    email: email.toLowerCase(),
    password,
    role: role || 'admin',
  });
  await recordAuditLog(req, {
    action: 'CREATE_STAFF_ADMIN',
    entityType: 'Admin',
    entityId: staff._id,
    details: `Added staff ${staff.email} with role ${staff.role}`,
  });
  return sendSuccess(res, staff, 'Staff member created', 201);
});

exports.adminUpdateStaff = asyncHandler(async (req, res) => {
  const staff = await Admin.findById(req.params.id).select('+password');
  if (!staff) throw new ApiError(404, 'Staff member not found');

  const { name, role, isActive, password } = req.body;
  if (name) staff.name = name;
  if (role) staff.role = role;
  if (isActive !== undefined) staff.isActive = Boolean(isActive);
  if (password && String(password).length >= 6) {
    staff.password = password;
  }
  await staff.save();
  return sendSuccess(res, staff, 'Staff member updated');
});

exports.adminListAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(120).lean();
  return sendSuccess(res, logs);
});
