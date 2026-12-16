const mongoose = require('mongoose');

const emailTemplateSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    name: { type: String, required: true },
    subject: { type: String, required: true },
    bodyHtml: { type: String, required: true },
    logoUrl: { type: String, default: '' },
    footerText: {
      type: String,
      default: '© EduPro Academy — Level 8, Cyber Towers, Bengaluru. Need help? Reply to this email.',
    },
    brandColor: { type: String, default: '#6336C7' },
    variables: [{ type: String }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EmailTemplate', emailTemplateSchema);
