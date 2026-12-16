const mongoose = require('mongoose');

const navItemSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => Math.random().toString(36).slice(2, 9) },
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    openInNewTab: { type: Boolean, default: false },
    enabled: { type: Boolean, default: true },
    badge: { type: String, default: '' },
    order: { type: Number, default: 0 },
    children: [
      {
        id: { type: String, default: () => Math.random().toString(36).slice(2, 9) },
        label: { type: String, required: true },
        url: { type: String, required: true },
        openInNewTab: { type: Boolean, default: false },
        enabled: { type: Boolean, default: true },
        children: [
          {
            id: { type: String, default: () => Math.random().toString(36).slice(2, 9) },
            label: { type: String },
            url: { type: String },
            openInNewTab: { type: Boolean, default: false },
            enabled: { type: Boolean, default: true },
          },
        ],
      },
    ],
  },
  { _id: false }
);

const headerConfigSubSchema = new mongoose.Schema(
  {
    logos: {
      mainLogo: { type: String, default: '' },
      darkLogo: { type: String, default: '' },
      lightLogo: { type: String, default: '' },
      mobileLogo: { type: String, default: '' },
      retinaLogo: { type: String, default: '' },
      favicon: { type: String, default: '' },
      altText: { type: String, default: 'EduPro Academy' },
      width: { type: Number, default: 150 },
      height: { type: Number, default: 40 },
      alignment: { type: String, enum: ['left', 'center', 'right'], default: 'left' },
    },
    layout: {
      type: {
        type: String,
        enum: ['standard', 'centered', 'minimal', 'transparent', 'sticky', 'two_row', 'custom'],
        default: 'standard',
      },
      isSticky: { type: Boolean, default: true },
    },
    menuItems: [navItemSchema],
    components: {
      showSearchIcon: { type: Boolean, default: true },
      showSearchBar: { type: Boolean, default: false },
      showCartIcon: { type: Boolean, default: true },
      showCartCount: { type: Boolean, default: true },
      showWishlistIcon: { type: Boolean, default: true },
      showLoginButton: { type: Boolean, default: true },
      showRegisterButton: { type: Boolean, default: true },
      showDashboardButton: { type: Boolean, default: true },
      showCtaButton: { type: Boolean, default: true },
      ctaButtonText: { type: String, default: 'Explore Courses' },
      ctaButtonUrl: { type: String, default: '/courses' },
      showTopBarContact: { type: Boolean, default: false },
      contactPhone: { type: String, default: '+91 98765 43210' },
      contactEmail: { type: String, default: 'support@eduproacademy.com' },
      showSocialIcons: { type: Boolean, default: false },
      announcementBar: {
        enabled: { type: Boolean, default: true },
        text: {
          type: String,
          default: '🎓 Cohort Admissions Open! Use code EDUPRO15 for 15% scholarship savings.',
        },
        linkText: { type: String, default: 'Claim Offer →' },
        linkUrl: { type: String, default: '/offers' },
        backgroundColor: { type: String, default: '#302C83' },
        textColor: { type: String, default: '#FFFFFF' },
      },
    },
    styling: {
      backgroundColor: { type: String, default: '#FFFFFF' },
      stickyBackgroundColor: { type: String, default: '#FFFFFF' },
      textColor: { type: String, default: '#101828' },
      linkColor: { type: String, default: '#475467' },
      hoverColor: { type: String, default: '#6336C7' },
      activeMenuColor: { type: String, default: '#6336C7' },
      fontFamily: { type: String, default: 'Poppins' },
      fontSize: { type: String, default: '14px' },
      fontWeight: { type: String, default: '500' },
      letterSpacing: { type: String, default: '0px' },
      lineHeight: { type: String, default: '1.5' },
      headerHeight: { type: Number, default: 74 },
      navSpacing: { type: Number, default: 6 },
      buttonBackground: { type: String, default: '#6336C7' },
      buttonTextColor: { type: String, default: '#FFFFFF' },
      buttonRadius: { type: String, default: '12px' },
      paddingX: { type: Number, default: 24 },
      showBorder: { type: Boolean, default: true },
      borderColor: { type: String, default: '#F1F5F9' },
      shadow: { type: String, enum: ['none', 'sm', 'md', 'lg'], default: 'sm' },
    },
    responsive: {
      desktopShowCta: { type: Boolean, default: true },
      tabletCollapseNav: { type: Boolean, default: true },
      mobileDrawerStyle: { type: String, enum: ['slide_down', 'slide_left', 'fullscreen'], default: 'slide_down' },
      hamburgerColor: { type: String, default: '#101828' },
      mobileShowSearch: { type: Boolean, default: true },
      mobileShowCart: { type: Boolean, default: true },
    },
  },
  { _id: false }
);

const headerSettingsSchema = new mongoose.Schema(
  {
    published: { type: headerConfigSubSchema, default: () => ({}) },
    draft: { type: headerConfigSubSchema, default: () => ({}) },
    hasUnpublishedChanges: { type: Boolean, default: false },
    lastPublishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('HeaderSettings', headerSettingsSchema);
