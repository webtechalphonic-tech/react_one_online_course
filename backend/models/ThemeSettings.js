const mongoose = require('mongoose');

const themeConfigSubSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ['light', 'dark'], default: 'light' },
    primaryColor: { type: String, default: '#6336C7' },
    secondaryColor: { type: String, default: '#302C83' },
    accentColor: { type: String, default: '#8B5CF6' },
    headingColor: { type: String, default: '#101828' },
    bodyTextColor: { type: String, default: '#344054' },
    linkColor: { type: String, default: '#6336C7' },
    buttonColor: { type: String, default: '#6336C7' },
    buttonHoverColor: { type: String, default: '#4E28A3' },
    backgroundColor: { type: String, default: '#F7F8FC' },
    cardBackground: { type: String, default: '#FFFFFF' },
    borderColor: { type: String, default: '#E2E8F0' },
    headerBackground: { type: String, default: '#FFFFFF' },
    footerBackground: { type: String, default: '#101828' },
    buttonStyle: { type: String, enum: ['rounded', 'pill', 'sharp'], default: 'rounded' },
    borderRadius: { type: String, default: '16px' },
    containerWidth: { type: String, default: '1280px' },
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
