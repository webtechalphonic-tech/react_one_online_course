const mongoose = require('mongoose');

const themeConfigSubSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ['light', 'dark'], default: 'light' },
    primaryColor: { type: String, default: '#E05A2B' },
    secondaryColor: { type: String, default: '#C2410C' },
    accentColor: { type: String, default: '#F97316' },
    headingColor: { type: String, default: '#111827' },
    bodyTextColor: { type: String, default: '#334155' },
    linkColor: { type: String, default: '#E05A2B' },
    buttonColor: { type: String, default: '#E05A2B' },
    buttonHoverColor: { type: String, default: '#C2410C' },
    backgroundColor: { type: String, default: '#F8FAFC' },
    cardBackground: { type: String, default: '#FFFFFF' },
    borderColor: { type: String, default: '#E2E8F0' },
    headerBackground: { type: String, default: '#FFFFFF' },
    footerBackground: { type: String, default: '#111827' },
    buttonStyle: { type: String, enum: ['rounded', 'pill', 'sharp'], default: 'rounded' },
    borderRadius: { type: String, default: '20px' },
    containerWidth: { type: String, default: '1400px' },
  },
  { _id: false }
);

const themeSettingsSchema = new mongoose.Schema(
  {
    published: { type: themeConfigSubSchema, default: () => ({}) },
    draft: { type: themeConfigSubSchema, default: () => ({}) },
    customPalettes: [
      {
        name: { type: String },
        primaryColor: { type: String },
        secondaryColor: { type: String },
        accentColor: { type: String },
        backgroundColor: { type: String },
        cardBackground: { type: String },
      },
    ],
    hasUnpublishedChanges: { type: Boolean, default: false },
    lastPublishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ThemeSettings', themeSettingsSchema);
