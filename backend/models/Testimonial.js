const mongoose = require('mongoose');

const testimonialSchema = new mongoose.Schema(
  {
    studentName: { type: String, required: true, trim: true },
    role: { type: String, default: '' },
    studentImage: { type: String, default: '' },
    review: { type: String, required: true },
    rating: { type: Number, default: 5, min: 1, max: 5 },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      default: null,
    },
    isPublished: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Testimonial', testimonialSchema);
