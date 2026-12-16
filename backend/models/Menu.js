const mongoose = require('mongoose');

const menuItemNodeSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => Math.random().toString(36).slice(2, 9) },
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    itemType: {
      type: String,
      enum: ['custom', 'page', 'category', 'course', 'portal'],
      default: 'custom',
    },
    openInNewTab: { type: Boolean, default: false },
    enabled: { type: Boolean, default: true },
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

const menuSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    location: {
      type: String,
      enum: ['header', 'footer', 'mobile', 'custom'],
      default: 'custom',
      index: true,
    },
    isActive: { type: Boolean, default: true },
    items: [menuItemNodeSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Menu', menuSchema);
