const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    shortDescription: { type: String, required: true },
    fullDescription: { type: String, default: '' },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    subcategory: { type: String, default: '' },
    tags: [{ type: String, trim: true }],
    instructorName: { type: String, default: 'EduPro Principal Faculty', index: true },
    instructorBio: { type: String, default: '' },
    instructorAvatar: { type: String, default: '' },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'All Levels'],
      default: 'All Levels',
      index: true,
    },
    language: { type: String, default: 'English' },
    duration: { type: String, default: '30 Hours' },
    durationHours: { type: Number, default: 30, index: true },

    // Pricing
    isFree: { type: Boolean, default: false },
    originalPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0, index: true },
    specialPrice: { type: Number, default: 0, min: 0 },
    discountPercentage: { type: Number, default: 0 },
    taxApplicable: { type: Boolean, default: false },
    taxRate: { type: Number, default: 0 },
    availability: {
      type: String,
      enum: ['open', 'upcoming', 'waitlist', 'closed'],
      default: 'open',
    },

    // Access Settings
    lifetimeAccess: { type: Boolean, default: false },
    accessValidityDays: { type: Number, default: 365 },
    customExpiryDate: { type: Date, default: null },
    manualEnrollmentAllowed: { type: Boolean, default: true },
    accessCodeEnabled: { type: Boolean, default: true },
    certificateEnabled: { type: Boolean, default: true },

    // Media & Alt Text
    thumbnail: { type: String, default: '' },
    thumbnailAlt: { type: String, default: '' },
    featuredImage: { type: String, default: '' },
    featuredImageAlt: { type: String, default: '' },
    galleryImages: [{ type: String }],
    previewVideo: { type: String, default: '' },
    promotionalVideo: { type: String, default: '' },
    bannerImage: { type: String, default: '' },
    bannerAlt: { type: String, default: '' },

    whatYouWillLearn: [{ type: String }],
    rating: { type: Number, default: 4.8, min: 0, max: 5, index: true },
    reviewsCount: { type: Number, default: 125 },
    enrolledCount: { type: Number, default: 0 },

    // Publish Status
    publishStatus: {
      type: String,
      enum: ['draft', 'published', 'scheduled'],
      default: 'published',
    },
    scheduledPublishAt: { type: Date, default: null },
    isPublished: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    isPopular: { type: Boolean, default: false, index: true },

    // SEO
    seo: {
      metaTitle: { type: String, default: '' },
      metaDescription: { type: String, default: '' },
      focusKeyword: { type: String, default: '' },
      focusKeywords: [{ type: String }],
      secondaryKeywords: { type: String, default: '' },
      metaRobots: { type: String, default: 'index, follow' },
      ogTitle: { type: String, default: '' },
      ogDescription: { type: String, default: '' },
      ogImage: { type: String, default: '' },
      twitterCard: { type: String, default: 'summary_large_image' },
      canonicalUrl: { type: String, default: '' },
      schemaEnabled: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

courseSchema.index({
  title: 'text',
  shortDescription: 'text',
  fullDescription: 'text',
  tags: 'text',
  instructorName: 'text',
});

courseSchema.pre('save', function (next) {
  if (this.isFree) {
    this.sellingPrice = 0;
  }
  if (this.lifetimeAccess) {
    this.accessValidityDays = 0;
  }
  if (this.publishStatus === 'draft') {
    this.isPublished = false;
  } else if (this.publishStatus === 'published') {
    this.isPublished = true;
  }
  if (this.originalPrice > 0 && this.originalPrice > this.sellingPrice) {
    this.discountPercentage = Math.round(
      ((this.originalPrice - this.sellingPrice) / this.originalPrice) * 100
    );
  } else {
    this.discountPercentage = 0;
  }
  next();
});

module.exports = mongoose.model('Course', courseSchema);
