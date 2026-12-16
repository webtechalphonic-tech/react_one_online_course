const mongoose = require('mongoose');

const marqueeItemSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => Math.random().toString(36).slice(2, 9) },
    label: { type: String, required: true, trim: true },
    badge: { type: String, default: '', trim: true },
    icon: { type: String, default: 'Sparkles', trim: true },
    accentHex: { type: String, default: '#E05A2B', trim: true },
    url: { type: String, default: '', trim: true },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const marqueeConfigSubSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: true },
    showBelowHero: { type: Boolean, default: true },
    showOnAllPagesTop: { type: Boolean, default: false },
    dualRow: { type: Boolean, default: false },
    stylePreset: {
      type: String,
      enum: ['obsidian_luxury', 'brand_gradient', 'frosted_light', 'custom'],
      default: 'obsidian_luxury',
    },
    speedSeconds: { type: Number, default: 34, min: 10, max: 90 },
    direction: { type: String, enum: ['left', 'right'], default: 'left' },
    pauseOnHover: { type: Boolean, default: true },
    showIcons: { type: Boolean, default: true },
    showBadges: { type: Boolean, default: true },
    showSeparators: { type: Boolean, default: true },
    pillShape: { type: String, enum: ['capsule', 'rounded', 'minimal'], default: 'capsule' },
    verticalPadding: { type: Number, default: 18, min: 8, max: 44 },
    customColors: {
      backgroundColor: { type: String, default: '#0F172A' },
      textColor: { type: String, default: '#F8FAFC' },
      pillBackground: { type: String, default: 'rgba(255,255,255,0.07)' },
      pillBorder: { type: String, default: 'rgba(255,255,255,0.14)' },
      accentColor: { type: String, default: '#E05A2B' },
    },
    items: [marqueeItemSchema],
  },
  { _id: false }
);

const marqueeSettingsSchema = new mongoose.Schema(
  {
    published: { type: marqueeConfigSubSchema, default: () => ({}) },
    draft: { type: marqueeConfigSubSchema, default: () => ({}) },
    hasUnpublishedChanges: { type: Boolean, default: false },
    lastPublishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MarqueeSettings', marqueeSettingsSchema);
