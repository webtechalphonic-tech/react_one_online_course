const mongoose = require('mongoose');

const offerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      default: null,
      index: true,
    },
    coupon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Coupon',
      default: null,
    },
    discountPercentage: { type: Number, default: 0 },
    bannerImage: { type: String, default: '' },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    showOnHomepage: { type: Boolean, default: true },
    showOnCoursePage: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Offer', offerSchema);
