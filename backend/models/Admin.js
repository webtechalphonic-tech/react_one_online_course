const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    username: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      unique: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: { type: String, default: '7610541166' },
    bio: { type: String, default: '' },
    password: { type: String, required: true, minlength: 6, select: false },
    mustChangePassword: { type: Boolean, default: false },
    passwordChangedAt: { type: Date },

    // Multi-Channel 2FA Configuration (Mobile OTP, Email OTP, or Authenticator TOTP)
    twoFactorEnabled: { type: Boolean, default: true },
    twoFactorMethod: {
      type: String,
      enum: ['both', 'phone', 'email', 'totp'],
      default: 'both',
    },
    twoFactorPhone: { type: String, default: '7610541166' },
    twoFactorEmail: { type: String, default: '' },
    smsGatewayApiKey: { type: String, default: '', select: false },

    // Ephemeral Hashed Login OTP State
    loginOtpHash: { type: String, default: '', select: false },
    loginOtpExpiresAt: { type: Date, select: false },
    loginOtpChannel: { type: String, default: 'phone' },

    // Optional Authenticator App TOTP Secrets
    twoFactorSecret: { type: String, default: '', select: false },
    twoFactorTempSecret: { type: String, default: '', select: false },

    role: {
      type: String,
      enum: [
        'super_admin',
        'admin',
        'course_manager',
        'order_manager',
        'editor',
        'support_staff',
      ],
      default: 'admin',
      index: true,
    },
    avatar: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: { type: Date },
    loginHistory: [
      {
        ipAddress: { type: String, default: '' },
        userAgent: { type: String, default: '' },
        loggedInAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

adminSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

adminSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('Admin', adminSchema);
