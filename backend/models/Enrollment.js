const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    accessCode: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AccessCode',
      default: null,
    },
    source: {
      type: String,
      enum: ['purchase', 'access_code', 'admin_manual'],
      default: 'purchase',
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'suspended'],
      default: 'active',
      index: true,
    },
    enrolledAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, default: null, index: true }, // null = Lifetime
    progressPercentage: { type: Number, default: 0, min: 0, max: 100 },
    expiryReminderSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

enrollmentSchema.index({ user: 1, course: 1 });

module.exports = mongoose.model('Enrollment', enrollmentSchema);
