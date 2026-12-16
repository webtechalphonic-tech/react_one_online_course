const WebsiteSettings = require('../models/WebsiteSettings');
const HeaderSettings = require('../models/HeaderSettings');
const FooterSettings = require('../models/FooterSettings');
const Menu = require('../models/Menu');
const ThemeSettings = require('../models/ThemeSettings');
const TypographySettings = require('../models/TypographySettings');
const SEOSettings = require('../models/SEOSettings');
const Offer = require('../models/Offer');
const Coupon = require('../models/Coupon');
const Testimonial = require('../models/Testimonial');
const FAQ = require('../models/FAQ');
const Blog = require('../models/Blog');
const PageContent = require('../models/PageContent');
const Course = require('../models/Course');
const {
  ensureHeaderDoc,
  ensureFooterDoc,
  ensureMarqueeDoc,
  ensureThemeDoc,
  ensureTypographyDoc,
} = require('./adminAppearanceController');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');

exports.getPublicSettings = asyncHandler(async (_req, res) => {
  let settings = await WebsiteSettings.findOne().lean();
  if (!settings) settings = await WebsiteSettings.create({});
  if (settings.integrations) {
    delete settings.integrations.razorpayKeySecret;
    delete settings.integrations.smtpPass;
    delete settings.integrations.cloudinaryApiSecret;
  }
  delete settings.newsletterSubscribers;
  return sendSuccess(res, settings);
});

exports.getPublicCmsConfig = asyncHandler(async (req, res) => {
  const isPreviewDraft = req.query.preview === 'draft';

  const [settingsDoc, headerDoc, footerDoc, marqueeDoc, themeDoc, typoDoc, seoDoc, menus] =
    await Promise.all([
      WebsiteSettings.findOne().lean(),
      ensureHeaderDoc(),
      ensureFooterDoc(),
      ensureMarqueeDoc(),
      ensureThemeDoc(),
      ensureTypographyDoc(),
      SEOSettings.findOne().lean(),
      Menu.find({ isActive: true }).lean(),
    ]);

  const settings = settingsDoc || {};
  if (settings.integrations) {
    delete settings.integrations.razorpayKeySecret;
    delete settings.integrations.smtpPass;
    delete settings.integrations.cloudinaryApiSecret;
  }
  delete settings.newsletterSubscribers;

  return sendSuccess(res, {
    settings,
    header: isPreviewDraft ? headerDoc.draft : headerDoc.published,
    footer: isPreviewDraft ? footerDoc.draft : footerDoc.published,
    marquee: isPreviewDraft ? marqueeDoc.draft : marqueeDoc.published,
    theme: isPreviewDraft ? themeDoc.draft : themeDoc.published,
    typography: isPreviewDraft ? typoDoc.draft : typoDoc.published,
    customFonts: typoDoc.customFonts || [],
    seo: seoDoc || {},
    menus: menus || [],
  });
});

exports.getHomepageAggregate = asyncHandler(async (req, res) => {
  const now = new Date();
  const isDraft = req.query.preview === 'draft';
  const [offers, coupons, testimonials, faqs, blogs, homePageDoc] = await Promise.all([
    Offer.find({
      isActive: true,
      showOnHomepage: true,
      $or: [{ endDate: null }, { endDate: { $gte: now } }],
    })
      .populate('course', 'title slug thumbnail sellingPrice originalPrice')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Coupon.find({
      isActive: true,
      expiryDate: { $gte: now },
    })
      .populate('applicableCourses', 'title slug thumbnail sellingPrice originalPrice')
      .sort({ discountValue: -1 })
      .limit(6)
      .lean(),
    Testimonial.find({ isPublished: true })
      .populate('course', 'title slug')
      .sort({ order: 1, createdAt: -1 })
      .limit(9)
      .lean(),
    FAQ.find({ isPublished: true }).sort({ order: 1, createdAt: 1 }).limit(12).lean(),
    Blog.find({ status: 'published' }).sort({ publishedAt: -1 }).limit(3).lean(),
    PageContent.findOne({ slug: 'home' }).lean(),
  ]);

  const formattedCoupons = coupons.map((c) => ({
    ...c,
    applicableCourse: c.applicableCourses?.[0] || null,
  }));

  const rawSections =
    isDraft && homePageDoc?.draftSections?.length
      ? homePageDoc.draftSections
      : homePageDoc?.sections || [];

  const customSections = rawSections
    .filter((s) => s.enabled !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return sendSuccess(res, {
    offers,
    coupons: formattedCoupons,
    testimonials,
    faqs,
    blogs,
    customSections,
  });
});

exports.getPublicOffersAndCoupons = asyncHandler(async (_req, res) => {
  const now = new Date();
  const [offers, coupons] = await Promise.all([
    Offer.find({
      isActive: true,
      $or: [{ endDate: null }, { endDate: { $gte: now } }],
    })
      .populate('course', 'title slug thumbnail sellingPrice originalPrice')
      .sort({ createdAt: -1 })
      .lean(),
    Coupon.find({
      isActive: true,
      expiryDate: { $gte: now },
    })
      .populate('applicableCourses', 'title slug thumbnail sellingPrice originalPrice')
      .sort({ isGlobal: 1, discountValue: -1 })
      .lean(),
  ]);

  const enrichedCoupons = coupons.map((c) => ({
    ...c,
    applicableCourse: c.applicableCourses?.[0] || null,
  }));

  return sendSuccess(res, { offers, coupons: enrichedCoupons });
});

exports.getPublicPageBySlug = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '').toLowerCase();
  const isDraft = req.query.preview === 'draft';
  const filter = isDraft ? { slug } : { slug, isPublished: true };
  const page = await PageContent.findOne(filter).lean();
  if (!page) {
    throw new ApiError(404, 'Page content not configured yet');
  }
  if (isDraft && page.draftSections?.length) {
    page.sections = page.draftSections;
  }
  return sendSuccess(res, page);
});

exports.getPublicFaqs = asyncHandler(async (_req, res) => {
  const faqs = await FAQ.find({ isPublished: true }).sort({ order: 1, createdAt: 1 }).lean();
  return sendSuccess(res, faqs);
});

exports.getPublicTestimonials = asyncHandler(async (_req, res) => {
  const list = await Testimonial.find({ isPublished: true })
    .populate('course', 'title slug')
    .sort({ order: 1, createdAt: -1 })
    .lean();
  return sendSuccess(res, list);
});

exports.getPublicBlogs = asyncHandler(async (req, res) => {
  const filter = { status: 'published' };
  if (req.query.category) filter.category = req.query.category;
  const blogs = await Blog.find(filter)
    .populate('relatedCourses', 'title slug thumbnail sellingPrice')
    .sort({ publishedAt: -1, createdAt: -1 })
    .lean();
  return sendSuccess(res, blogs);
});

exports.getPublicBlogBySlug = asyncHandler(async (req, res) => {
  const blog = await Blog.findOne({
    slug: String(req.params.slug || '').toLowerCase(),
    status: 'published',
  })
    .populate('relatedCourses', 'title slug thumbnail sellingPrice originalPrice duration rating')
    .lean();
  if (!blog) throw new ApiError(404, 'Article not found');
  return sendSuccess(res, blog);
});

exports.subscribeNewsletter = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }
  await WebsiteSettings.findOneAndUpdate(
    {},
    { $addToSet: { newsletterSubscribers: email } },
    { upsert: true }
  );
  return sendSuccess(res, { subscribed: true }, 'Subscribed to newsletter');
});

exports.renderSitemapXml = asyncHandler(async (_req, res) => {
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const [courses, pages, blogs] = await Promise.all([
    Course.find({ isPublished: true }).select('slug updatedAt').lean(),
    PageContent.find({ isPublished: true }).select('slug updatedAt').lean(),
    Blog.find({ status: 'published' }).select('slug updatedAt').lean(),
  ]);

  const staticPaths = [
    '',
    '/courses',
    '/shop',
    '/categories',
    '/offers',
    '/blog',
    '/enquiry',
    '/about',
    '/contact',
    '/faq',
  ];

  const urlsXml = [
    ...staticPaths.map((p) => `<url><loc>${baseUrl}${p}</loc><changefreq>weekly</changefreq></url>`),
    ...pages
      .filter((pg) => pg.slug !== 'home' && !staticPaths.includes(`/${pg.slug}`))
      .map((pg) => `<url><loc>${baseUrl}/page/${pg.slug}</loc></url>`),
    ...courses.map(
      (c) =>
        `<url><loc>${baseUrl}/course/${c.slug}</loc><lastmod>${new Date(
          c.updatedAt || Date.now()
        ).toISOString()}</lastmod></url>`
    ),
    ...blogs.map(
      (b) =>
        `<url><loc>${baseUrl}/blog/${b.slug}</loc><lastmod>${new Date(
          b.updatedAt || Date.now()
        ).toISOString()}</lastmod></url>`
    ),
  ].join('');

  res.header('Content-Type', 'application/xml');
  return res.send(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urlsXml}</urlset>`
  );
});

exports.renderRobotsTxt = asyncHandler(async (_req, res) => {
  const seoDoc = await SEOSettings.findOne().select('robotsTxt').lean();
  const settings = await WebsiteSettings.findOne().select('seo.robotsTxt').lean();
  res.header('Content-Type', 'text/plain');
  return res.send(
    seoDoc?.robotsTxt ||
      settings?.seo?.robotsTxt ||
      `User-agent: *\nAllow: /\nDisallow: /dashboard\nDisallow: /checkout\nSitemap: ${
        process.env.FRONTEND_URL || 'http://localhost:5000'
      }/sitemap.xml`
  );
});
