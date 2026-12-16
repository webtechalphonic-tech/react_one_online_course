const mongoose = require('mongoose');

const seoSettingsSchema = new mongoose.Schema(
  {
    websiteMetaTitle: {
      type: String,
      default: 'EduPro Academy — Industry-Ready Online Courses & Bootcamps',
    },
    websiteMetaDescription: {
      type: String,
      default:
        'Master Full-Stack Engineering, Generative AI, Data Science, Cloud Architecture & Product Design with hands-on projects and verified certificates.',
    },
    websiteKeywords: {
      type: String,
      default: 'online courses, coding bootcamp, full stack, AI courses, data science, EduPro Academy',
    },
    websiteLogo: { type: String, default: '' },
    defaultOgImage: {
      type: String,
      default:
        'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=85',
    },
    defaultMetaRobots: { type: String, default: 'index, follow' },
    canonicalBaseUrl: { type: String, default: 'http://localhost:5173' },
    twitterHandle: { type: String, default: '@EduProAcademy' },
    twitterCardType: { type: String, default: 'summary_large_image' },
    organizationSchema: {
      name: { type: String, default: 'EduPro Academy' },
      legalName: { type: String, default: 'EduPro Learning Technologies Pvt. Ltd.' },
      url: { type: String, default: 'http://localhost:5173' },
      contactPhone: { type: String, default: '+91 98765 43210' },
      contactEmail: { type: String, default: 'support@eduproacademy.com' },
      sameAs: [{ type: String }],
    },
    websiteSchemaEnabled: { type: Boolean, default: true },
    organizationSchemaEnabled: { type: Boolean, default: true },
    courseSchemaEnabled: { type: Boolean, default: true },
    breadcrumbSchemaEnabled: { type: Boolean, default: true },
    faqSchemaEnabled: { type: Boolean, default: true },
    robotsTxt: {
      type: String,
      default:
        'User-agent: *\nAllow: /\nDisallow: /dashboard\nDisallow: /checkout\nDisallow: /cart\nSitemap: http://localhost:5000/sitemap.xml',
    },
    redirects: [
      {
        fromPath: { type: String, required: true },
        toPath: { type: String, required: true },
        statusCode: { type: Number, enum: [301, 302], default: 301 },
        enabled: { type: Boolean, default: true },
        hits: { type: Number, default: 0 },
      },
    ],
    brokenLinksReport: {
      lastCheckedAt: { type: Date },
      totalChecked: { type: Number, default: 0 },
      brokenLinks: [
        {
          sourceType: { type: String },
          sourceTitle: { type: String },
          url: { type: String },
          reason: { type: String },
        },
      ],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SEOSettings', seoSettingsSchema);
