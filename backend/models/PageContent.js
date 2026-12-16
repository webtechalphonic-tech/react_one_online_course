const mongoose = require('mongoose');

const pageSectionSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => Math.random().toString(36).slice(2, 9) },
    sectionType: {
      type: String,
      enum: [
        'hero',
        'banner',
        'image_text',
        'text',
        'course_grid',
        'featured_courses',
        'categories',
        'testimonials',
        'statistics',
        'why_choose_us',
        'faq',
        'cta_banner',
        'contact_form',
        'newsletter',
        'video',
        'gallery',
        'custom_html',
      ],
      default: 'image_text',
    },
    title: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    content: { type: String, default: '' },
    customHtml: { type: String, default: '' },
    image: { type: String, default: '' },
    imageAlt: { type: String, default: '' },
    galleryImages: [{ type: String }],
    videoUrl: { type: String, default: '' },
    backgroundColor: { type: String, default: '#FFFFFF' },
    textColor: { type: String, default: '#101828' },
    headingFontFamily: { type: String, default: '' },
    alignment: { type: String, enum: ['left', 'center', 'right'], default: 'left' },
    buttonText: { type: String, default: '' },
    buttonLink: { type: String, default: '' },
    secondaryButtonText: { type: String, default: '' },
    secondaryButtonLink: { type: String, default: '' },
    highlights: [{ type: String }],
    items: [
      {
        title: { type: String },
        value: { type: String },
        description: { type: String },
      },
    ],
    order: { type: Number, default: 0 },
    enabled: { type: Boolean, default: true },
  },
  { _id: true }
);

const pageContentSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    featuredImage: { type: String, default: '' },
    featuredImageAlt: { type: String, default: '' },
    status: {
      type: String,
      enum: ['draft', 'published', 'scheduled'],
      default: 'published',
      index: true,
    },
    isPublished: { type: Boolean, default: true, index: true },
    scheduledAt: { type: Date, default: null },
    sections: [pageSectionSchema],
    draftSections: [pageSectionSchema],
    hasUnpublishedChanges: { type: Boolean, default: false },
    seo: {
      metaTitle: { type: String, default: '' },
      metaDescription: { type: String, default: '' },
      focusKeyword: { type: String, default: '' },
      secondaryKeywords: { type: String, default: '' },
      ogTitle: { type: String, default: '' },
      ogDescription: { type: String, default: '' },
      ogImage: { type: String, default: '' },
      canonicalUrl: { type: String, default: '' },
      metaRobots: { type: String, default: 'index, follow' },
      twitterCard: { type: String, default: 'summary_large_image' },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PageContent', pageContentSchema);
