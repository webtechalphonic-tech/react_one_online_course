const mongoose = require('mongoose');

const accessCodeSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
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
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    redeemedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    redeemedAt: { type: Date, default: null },
    validityDays: { type: Number, default: 365 }, // 0 = Lifetime
    expiresAt: { type: Date, default: null, index: true },
    isRedeemed: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ['unused', 'active', 'redeemed', 'expired', 'revoked'],
      default: 'unused',
      index: true,
    },
    generatedBy: {
      type: String,
      enum: ['checkout', 'admin_single', 'admin_bulk'],
      default: 'checkout',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AccessCode', accessCodeSchema);
