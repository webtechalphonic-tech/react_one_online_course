const Coupon = require('../models/Coupon');
const Course = require('../models/Course');
const { ApiError } = require('../utils/apiResponse');

/**
 * Computes discount for a single coupon against a list of Course documents.
 * Enforces: active flag, start/expiry dates, global vs course-specific restrictions,
 * minOrderValue, maxDiscount cap, maxUsage limit, and per-student usage limit.
 */
function evaluateCouponAgainstCourses(coupon, courses, userId = null) {
  const now = new Date();

  if (!coupon || !coupon.isActive) {
    return { valid: false, reason: 'This coupon code is invalid or currently disabled.' };
  }
  if (coupon.startDate && new Date(coupon.startDate) > now) {
    return { valid: false, reason: 'This coupon offer has not started yet.' };
  }
  if (coupon.expiryDate && new Date(coupon.expiryDate) < now) {
    return { valid: false, reason: 'This coupon code has expired.' };
  }
  if (coupon.maxUsage > 0 && coupon.usedCount >= coupon.maxUsage) {
    return { valid: false, reason: 'This coupon has reached its maximum redemption limit.' };
  }

  if (userId && coupon.usagePerStudent > 0 && Array.isArray(coupon.usedBy)) {
    const userEntry = coupon.usedBy.find((u) => String(u.user) === String(userId));
    if (userEntry && userEntry.count >= coupon.usagePerStudent) {
      return {
        valid: false,
        reason: 'You have already used this coupon the maximum allowed times.',
      };
    }
  }

  const eligibleCourses = coupon.isGlobal
    ? courses
    : courses.filter((course) =>
        (coupon.applicableCourses || []).some(
          (allowedId) => String(allowedId._id || allowedId) === String(course._id)
        )
      );

  if (eligibleCourses.length === 0) {
    return {
      valid: false,
      reason: 'This coupon is not applicable to the selected course(s).',
    };
  }

  const totalOrderSellingSum = courses.reduce(
    (sum, c) => sum + Number(c.sellingPrice ?? c.originalPrice ?? 0),
    0
  );
  const eligibleSellingSum = eligibleCourses.reduce(
    (sum, c) => sum + Number(c.sellingPrice ?? c.originalPrice ?? 0),
    0
  );

  if (coupon.minOrderValue > 0 && totalOrderSellingSum < coupon.minOrderValue) {
    return {
      valid: false,
      reason: `Minimum order value of ₹${coupon.minOrderValue} is required for this coupon.`,
    };
  }

  let discountAmount = 0;
  if (coupon.discountType === 'percentage') {
    discountAmount = Math.round((eligibleSellingSum * Number(coupon.discountValue)) / 100);
  } else {
    discountAmount = Math.min(eligibleSellingSum, Number(coupon.discountValue));
  }

  if (coupon.maxDiscount > 0 && discountAmount > coupon.maxDiscount) {
    discountAmount = coupon.maxDiscount;
  }

  discountAmount = Math.max(0, Math.min(eligibleSellingSum, discountAmount));

  return {
    valid: true,
    discountAmount,
    eligibleSellingSum,
    finalSubtotal: Math.max(0, totalOrderSellingSum - discountAmount),
    eligibleCourseIds: eligibleCourses.map((c) => c._id),
  };
}

async function validateAndCalculateCoupon({ code, courseIds, userId = null }) {
  const cleanCode = String(code || '').trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: cleanCode });
  if (!coupon) {
    throw new ApiError(404, 'Invalid coupon code.');
  }

  const courses = await Course.find({ _id: { $in: courseIds }, isPublished: true });
  if (!courses.length) {
    throw new ApiError(400, 'No valid published courses selected.');
  }

  const evaluation = evaluateCouponAgainstCourses(coupon, courses, userId);
  if (!evaluation.valid) {
    throw new ApiError(400, evaluation.reason);
  }

  return {
    couponDoc: coupon,
    couponId: coupon._id,
    code: coupon.code,
    title: coupon.title,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    discountAmount: evaluation.discountAmount,
    finalSubtotal: evaluation.finalSubtotal,
    expiryDate: coupon.expiryDate,
  };
}

async function recordCouponRedemption(couponId, userId) {
  if (!couponId) return;
  const coupon = await Coupon.findById(couponId);
  if (!coupon) return;

  coupon.usedCount = (coupon.usedCount || 0) + 1;
  if (userId) {
    const idx = (coupon.usedBy || []).findIndex((u) => String(u.user) === String(userId));
    if (idx >= 0) {
      coupon.usedBy[idx].count += 1;
    } else {
      coupon.usedBy.push({ user: userId, count: 1 });
    }
  }
  await coupon.save();
}

module.exports = {
  evaluateCouponAgainstCourses,
  validateAndCalculateCoupon,
  recordCouponRedemption,
};
