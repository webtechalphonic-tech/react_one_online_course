const mongoose = require('mongoose');

const websiteSettingsSchema = new mongoose.Schema(
  {
    websiteName: { type: String, default: 'EduPro Academy' },
    tagline: { type: String, default: 'Industry-Ready Online Courses & Bootcamps' },
    websiteUrl: { type: String, default: 'http://localhost:5173' },
    logo: { type: String, default: '' },
    favicon: { type: String, default: '' },
    contactEmail: { type: String, default: 'support@eduproacademy.com' },
    contactPhone: { type: String, default: '+91 98765 43210' },
    whatsappNumber: { type: String, default: '+91 98765 43210' },
    address: {
      type: String,
      default: 'Level 8, Cyber Towers, Hitech City, Bengaluru, Karnataka 560103',
    },
    timezone: { type: String, default: 'Asia/Kolkata' },
    footerDescription: {
      type: String,
      default:
        'Premium online learning platform delivering industry-vetted courses, real-world capstone projects, instant course access codes, and career mentorship.',
    },
    currencySymbol: { type: String, default: '₹' },
    currencyCode: { type: String, default: 'INR' },
    taxPercentage: { type: Number, default: 0 },
    defaultCourseValidityDays: { type: Number, default: 365 },
    allowRegistration: { type: Boolean, default: true },
    allowRepurchase: { type: Boolean, default: false },
    razorpayMode: { type: String, enum: ['test', 'live'], default: 'test' },
    paymentEnabled: { type: Boolean, default: true },
    uploadMaxSizeMb: { type: Number, default: 150 },
    allowedFileTypes: {
      type: String,
      default: 'jpg,jpeg,png,webp,svg,gif,mp4,webm,mov,mp3,wav,pdf,doc,docx,zip,woff,woff2,ttf',
    },
    socialLinks: {
      facebook: { type: String, default: '' },
      youtube: { type: String, default: 'https://youtube.com' },
      linkedin: { type: String, default: 'https://linkedin.com' },
      twitter: { type: String, default: 'https://x.com' },
      x: { type: String, default: 'https://x.com' },
      instagram: { type: String, default: 'https://instagram.com' },
      pinterest: { type: String, default: '' },
      whatsapp: { type: String, default: 'https://wa.me/919876543210' },
    },
    theme: {
      primaryColor: { type: String, default: '#6336C7' },
      secondaryColor: { type: String, default: '#302C83' },
      accentColor: { type: String, default: '#8B5CF6' },
      backgroundColor: { type: String, default: '#F7F8FC' },
      headingFontFamily: { type: String, default: 'Poppins' },
      bodyFontFamily: { type: String, default: 'Poppins' },
      headingFontWeight: { type: String, default: '700' },
      bodyFontWeight: { type: String, default: '400' },
      baseFontSize: { type: String, default: '16px' },
      headingScale: { type: Number, default: 1 },
      buttonStyle: { type: String, default: 'rounded' },
      borderRadius: { type: String, default: '16px' },
      containerWidth: { type: String, default: '1280px' },
    },
    statistics: [
      {
        label: { type: String },
        value: { type: String },
        sublabel: { type: String },
      },
    ],
    homepage: {
      heroBadge: { type: String, default: 'Trusted by 48,500+ Ambitious Learners Worldwide' },
      heroHeading: {
        type: String,
        default: 'Accelerate Your Tech Career With Industry-Engineered Courses',
      },
      heroDescription: {
        type: String,
        default:
          'Master production-grade engineering, AI, data science, and product design through structured hands-on projects, real mentorship, and instant course access.',
      },
      heroPrimaryCtaText: { type: String, default: 'Explore Courses' },
      heroPrimaryCtaLink: { type: String, default: '/courses' },
      heroSecondaryCtaText: { type: String, default: 'View All Courses' },
      heroSecondaryCtaLink: { type: String, default: '/shop' },
      heroImage: {
        type: String,
        default:
          'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=85',
      },
      finalCtaHeading: {
        type: String,
        default: 'Ready to Build Production-Grade Skills That Stand Out?',
      },
      finalCtaDescription: {
        type: String,
        default:
          'Join thousands of learners upgrading their careers with structured curricula, downloadable resources, and verified completion certificates.',
      },
      finalCtaButtonText: { type: String, default: 'Browse All Courses' },
    },
    seo: {
      metaTitle: {
        type: String,
        default: 'EduPro Academy — Industry-Ready Online Courses & Bootcamps',
      },
      metaDescription: {
        type: String,
        default:
          'Learn Full-Stack Engineering, Data Science, AI, Product Design & Cloud Architecture from top industry practitioners.',
      },
      keywords: {
        type: String,
        default: 'online courses, coding bootcamp, web development, data science, AI courses',
      },
      ogImage: { type: String, default: '' },
      robotsTxt: {
        type: String,
        default: 'User-agent: *\nAllow: /\nDisallow: /dashboard\nDisallow: /checkout',
      },
    },
    integrations: {
      razorpayKeyId: { type: String, default: '' },
      razorpayKeySecret: { type: String, default: '', select: false },
      smtpHost: { type: String, default: '' },
      smtpPort: { type: Number, default: 587 },
      smtpUser: { type: String, default: '' },
      smtpPass: { type: String, default: '', select: false },
      cloudinaryCloudName: { type: String, default: '' },
      cloudinaryApiKey: { type: String, default: '' },
      cloudinaryApiSecret: { type: String, default: '', select: false },
    },
    newsletterSubscribers: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('WebsiteSettings', websiteSettingsSchema);
