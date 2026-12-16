const Coupon = require('../models/Coupon');
const Course = require('../models/Course');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const {
  evaluateCouponAgainstCourses,
  validateAndCalculateCoupon,
} = require('../services/couponService');

exports.getCouponsForCourse = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const course = await Course.findById(courseId).lean();
  if (!course) {
    throw new ApiError(404, 'Course not found');
  }

  const now = new Date();
  const candidateCoupons = await Coupon.find({
    isActive: true,
    startDate: { $lte: now },
    expiryDate: { $gte: now },
    $or: [{ isGlobal: true }, { applicableCourses: course._id }],
  }).lean();

  const userId = req.user?._id || null;
  const validOffers = [];

  for (const cpn of candidateCoupons) {
    const evalRes = evaluateCouponAgainstCourses(cpn, [course], userId);
    if (evalRes.valid && evalRes.discountAmount > 0) {
      validOffers.push({
        _id: cpn._id,
        code: cpn.code,
        title: cpn.title,
        discountType: cpn.discountType,
        discountValue: cpn.discountValue,
        isGlobal: cpn.isGlobal,
        isExclusiveOffer: cpn.isExclusiveOffer || !cpn.isGlobal,
        expiryDate: cpn.expiryDate,
        calculatedDiscount: evalRes.discountAmount,
        finalPriceAfterCoupon: evalRes.finalSubtotal,
      });
    }
  }

  // Sort best savings first (and prefer course-specific on ties)
  validOffers.sort((a, b) => {
    if (b.calculatedDiscount !== a.calculatedDiscount) {
      return b.calculatedDiscount - a.calculatedDiscount;
    }
    return Number(b.isExclusiveOffer) - Number(a.isExclusiveOffer);
  });

  return sendSuccess(res, {
    coupons: validOffers,
    bestOffer: validOffers[0] || null,
  });
});

exports.validateCouponEndpoint = asyncHandler(async (req, res) => {
  const { code, courseIds } = req.validatedBody;
  const userId = req.user?._id || null;

  const validated = await validateAndCalculateCoupon({
    code,
    courseIds,
    userId,
  });

  return sendSuccess(res, {
    couponId: validated.couponId,
    code: validated.code,
    title: validated.title,
    discountType: validated.discountType,
    discountValue: validated.discountValue,
    discountAmount: validated.discountAmount,
    finalSubtotal: validated.finalSubtotal,
    expiryDate: validated.expiryDate,
  });
});
