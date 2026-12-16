const Cart = require('../models/Cart');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const WebsiteSettings = require('../models/WebsiteSettings');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');

const CART_COURSE_FIELDS =
  'title slug thumbnail featuredImage originalPrice sellingPrice duration level instructorName category';

async function loadFormattedCart(userId) {
  let cart = await Cart.findOne({ user: userId }).populate({
    path: 'courses',
    select: CART_COURSE_FIELDS,
    populate: { path: 'category', select: 'name slug' },
  });
  if (!cart) {
    cart = await Cart.create({ user: userId, courses: [] });
  }
  const publishedItems = (cart.courses || []).filter(Boolean);
  return { items: publishedItems };
}

exports.getMyCart = asyncHandler(async (req, res) => {
  const payload = await loadFormattedCart(req.user._id);
  return sendSuccess(res, payload);
});

exports.addCourseToCart = asyncHandler(async (req, res) => {
  const { courseId } = req.body;
  if (!courseId) throw new ApiError(400, 'courseId is required');

  const course = await Course.findOne({ _id: courseId, isPublished: true });
  if (!course) throw new ApiError(404, 'Course not found');

  const settings = await WebsiteSettings.findOne().lean();
  if (!settings?.allowRepurchase) {
    const activeEnr = await Enrollment.findOne({
      user: req.user._id,
      course: course._id,
      status: 'active',
      $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
    });
    if (activeEnr) {
      throw new ApiError(400, 'You already have active access to this course.');
    }
  }

  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $addToSet: { courses: course._id } },
    { upsert: true, new: true }
  );

  const payload = await loadFormattedCart(req.user._id);
  return sendSuccess(res, payload, 'Added to cart');
});

exports.removeCourseFromCart = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $pull: { courses: courseId } }
  );
  const payload = await loadFormattedCart(req.user._id);
  return sendSuccess(res, payload, 'Removed from cart');
});

exports.syncGuestCart = asyncHandler(async (req, res) => {
  const incomingIds = Array.isArray(req.body.courseIds) ? req.body.courseIds : [];
  if (incomingIds.length > 0) {
    const settings = await WebsiteSettings.findOne().lean();
    let eligibleIds = incomingIds;

    if (!settings?.allowRepurchase) {
      const activeEnrs = await Enrollment.find({
        user: req.user._id,
        status: 'active',
        $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
      }).select('course');
      const ownedSet = new Set(activeEnrs.map((e) => String(e.course)));
      eligibleIds = incomingIds.filter((id) => !ownedSet.has(String(id)));
    }

    if (eligibleIds.length > 0) {
      const validCourses = await Course.find({
        _id: { $in: eligibleIds },
        isPublished: true,
      }).select('_id');
      await Cart.findOneAndUpdate(
        { user: req.user._id },
        { $addToSet: { courses: { $each: validCourses.map((c) => c._id) } } },
        { upsert: true }
      );
    }
  }
  const payload = await loadFormattedCart(req.user._id);
  return sendSuccess(res, payload, 'Cart synchronized');
});

exports.clearMyCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { courses: [] } });
  return sendSuccess(res, { items: [] }, 'Cart cleared');
});
