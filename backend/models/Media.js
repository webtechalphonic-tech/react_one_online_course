const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    fileName: { type: String, required: true },
    altText: { type: String, default: '' },
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    fileType: {
      type: String,
      enum: ['image', 'video', 'pdf', 'document', 'audio'],
      default: 'image',
      index: true,
    },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    folder: { type: String, default: 'Courses', index: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Media', mediaSchema);
