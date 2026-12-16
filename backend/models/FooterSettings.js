const mongoose = require('mongoose');

const footerColumnSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => Math.random().toString(36).slice(2, 9) },
    heading: { type: String, required: true },
    columnType: {
      type: String,
      enum: ['links', 'popular_courses', 'contact'],
      default: 'links',
    },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    links: [
      {
        id: { type: String, default: () => Math.random().toString(36).slice(2, 9) },
        label: { type: String, required: true },
        url: { type: String, required: true },
        openInNewTab: { type: Boolean, default: false },
        enabled: { type: Boolean, default: true },
      },
    ],
  },
  { _id: false }
);

const footerConfigSubSchema = new mongoose.Schema(
  {
    layout: {
      type: String,
      enum: ['four_column', 'three_column', 'minimal', 'newsletter', 'corporate', 'custom'],
      default: 'four_column',
    },
    content: {
      footerLogo: { type: String, default: '' },
      logoHeight: { type: Number, default: 42 },
      showCompanyNameNextToLogo: { type: Boolean, default: false },
      companyName: { type: String, default: 'IT Learning Institute' },
      companyDescription: {
        type: String,
        default:
          'Industry-focused IT training and online certification platform delivering hands-on coding bootcamps, live projects, instant course access codes, and career mentorship.',
      },
      contactPhone: { type: String, default: '+91 7610541166' },
      contactEmail: { type: String, default: 'support@eduproacademy.com' },
      officeAddress: {
        type: String,
        default: 'Level 8, Cyber Towers, Hitech City, Bengaluru, Karnataka 560103',
      },
      whatsappNumber: { type: String, default: '+91 7610541166' },
      businessHours: { type: String, default: 'Mon – Sat: 9:30 AM – 8:00 PM IST' },
      showWhatsappCard: { type: Boolean, default: true },
      showMobileWhatsappBar: { type: Boolean, default: true },
      showTrustBadge: { type: Boolean, default: true },
      trustBadgeText: { type: String, default: 'Secure Razorpay Verified' },
      showAdminPortalLink: { type: Boolean, default: true },
    },
    columns: [footerColumnSchema],
    socialMedia: {
      facebook: { enabled: { type: Boolean, default: false }, url: { type: String, default: '' }, icon: { type: String, default: '' } },
      instagram: { enabled: { type: Boolean, default: true }, url: { type: String, default: 'https://instagram.com' }, icon: { type: String, default: '' } },
      linkedin: { enabled: { type: Boolean, default: true }, url: { type: String, default: 'https://linkedin.com' }, icon: { type: String, default: '' } },
      youtube: { enabled: { type: Boolean, default: true }, url: { type: String, default: 'https://youtube.com' }, icon: { type: String, default: '' } },
      x: { enabled: { type: Boolean, default: true }, url: { type: String, default: 'https://x.com' }, icon: { type: String, default: '' } },
      pinterest: { enabled: { type: Boolean, default: false }, url: { type: String, default: '' }, icon: { type: String, default: '' } },
      whatsapp: { enabled: { type: Boolean, default: true }, url: { type: String, default: 'https://wa.me/917610541166' }, icon: { type: String, default: '' } },
    },
    newsletter: {
      enabled: { type: Boolean, default: true },
      heading: { type: String, default: 'Get Course Launch Alerts & Exclusive Discount Coupons' },
      description: {
        type: String,
        default: 'Join thousands of developers and learners receiving weekly IT career roadmaps and scholarship offers.',
      },
      placeholder: { type: String, default: 'Enter your email address' },
      buttonText: { type: String, default: 'Subscribe' },
      successMessage: { type: String, default: 'Subscribed to learning updates!' },
      backgroundColor: { type: String, default: '#E05A2B' },
    },
    copyright: {
      copyrightText: { type: String, default: 'All rights reserved.' },
      copyrightYear: { type: String, default: String(new Date().getFullYear()) },
      poweredByText: { type: String, default: '' },
      bottomLinks: [
        {
          label: { type: String },
          url: { type: String },
        },
      ],
    },
    design: {
      fontFamily: { type: String, default: 'Poppins' },
      fontSize: { type: String, default: '14px' },
      fontWeight: { type: String, default: '400' },
      textColor: { type: String, default: '#94A3B8' },
      headingColor: { type: String, default: '#FFFFFF' },
      linkColor: { type: String, default: '#CBD5E1' },
      hoverColor: { type: String, default: '#F97316' },
      backgroundColor: { type: String, default: '#111827' },
      paddingY: { type: Number, default: 64 },
      columnGap: { type: Number, default: 36 },
      borderColor: { type: String, default: '#1E293B' },
      socialIconSize: { type: Number, default: 38 },
    },
  },
  { _id: false }
);

const footerSettingsSchema = new mongoose.Schema(
  {
    published: { type: footerConfigSubSchema, default: () => ({}) },
    draft: { type: footerConfigSubSchema, default: () => ({}) },
    hasUnpublishedChanges: { type: Boolean, default: false },
    lastPublishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('FooterSettings', footerSettingsSchema);
