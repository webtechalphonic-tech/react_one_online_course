const Course = require('../models/Course');
const Category = require('../models/Category');
const CourseModule = require('../models/CourseModule');
const Lesson = require('../models/Lesson');
const Coupon = require('../models/Coupon');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');

exports.listPublicCourses = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 9)));
  const skip = (page - 1) * limit;

  const filter = { isPublished: true };

  if (req.query.featured === 'true') {
    filter.isFeatured = true;
  }

  if (req.query.category) {
    filter.category = req.query.category;
  }

  if (req.query.level && req.query.level !== 'All Levels') {
    filter.level = req.query.level;
  }

  if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
    filter.sellingPrice = {};
    if (req.query.minPrice !== undefined && req.query.minPrice !== '') {
      filter.sellingPrice.$gte = Number(req.query.minPrice);
    }
    if (req.query.maxPrice !== undefined && req.query.maxPrice !== '') {
      filter.sellingPrice.$lte = Number(req.query.maxPrice);
    }
  }

  if (req.query.hasDiscount === 'true') {
    filter.discountPercentage = { $gt: 0 };
  }

  if (req.query.minRating) {
    filter.rating = { $gte: Number(req.query.minRating) };
  }

  if (req.query.durationBucket === 'short') {
    filter.durationHours = { $lt: 15 };
  } else if (req.query.durationBucket === 'medium') {
    filter.durationHours = { $gte: 15, $lte: 40 };
  } else if (req.query.durationBucket === 'long') {
    filter.durationHours = { $gt: 40 };
  }

  if (req.query.search) {
    const regex = new RegExp(String(req.query.search).trim(), 'i');
    const matchingCats = await Category.find({ name: regex }).select('_id').lean();
    const catIds = matchingCats.map((c) => c._id);

    filter.$or = [
      { title: regex },
      { shortDescription: regex },
      { fullDescription: regex },
      { instructorName: regex },
      { tags: regex },
      ...(catIds.length ? [{ category: { $in: catIds } }] : []),
    ];
  }

  let sortSpec = { createdAt: -1 };
  if (req.query.sort === 'price_asc') sortSpec = { sellingPrice: 1 };
  else if (req.query.sort === 'price_desc') sortSpec = { sellingPrice: -1 };
  else if (req.query.sort === 'popular') sortSpec = { isPopular: -1, enrolledCount: -1 };
  else if (req.query.sort === 'rating') sortSpec = { rating: -1, reviewsCount: -1 };

  const [total, courses, activeCourseCoupons] = await Promise.all([
    Course.countDocuments(filter),
    Course.find(filter).populate('category', 'name slug').sort(sortSpec).skip(skip).limit(limit).lean(),
    Coupon.find({
      isActive: true,
      isGlobal: false,
      expiryDate: { $gte: new Date() },
    })
      .select('code applicableCourses discountValue discountType')
      .lean(),
  ]);

  // Attach featuredCouponCode hint if a course has a dedicated coupon
  const enriched = courses.map((c) => {
    const matchCpn = activeCourseCoupons.find((cpn) =>
      (cpn.applicableCourses || []).some((cid) => String(cid) === String(c._id))
    );
    return {
      ...c,
      featuredCouponCode: matchCpn ? matchCpn.code : null,
    };
  });

  return sendSuccess(res, {
    courses: enriched,
    pagination: {
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

exports.liveSearchCourses = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) {
    return sendSuccess(res, []);
  }
  const regex = new RegExp(q, 'i');
  const matchingCats = await Category.find({ name: regex }).select('_id').lean();
  const catIds = matchingCats.map((c) => c._id);

  const suggestions = await Course.find({
    isPublished: true,
    $or: [
      { title: regex },
      { shortDescription: regex },
      { instructorName: regex },
      { tags: regex },
      ...(catIds.length ? [{ category: { $in: catIds } }] : []),
    ],
  })
    .populate('category', 'name slug')
    .select('title slug thumbnail sellingPrice originalPrice instructorName category')
    .limit(6)
    .lean();

  return sendSuccess(res, suggestions);
});

exports.getCourseDetailBySlug = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '').toLowerCase();
  const course = await Course.findOne({ slug, isPublished: true })
    .populate('category', 'name slug')
    .lean();

  if (!course) {
    throw new ApiError(404, 'Course not found');
  }

  const [modules, lessons] = await Promise.all([
    CourseModule.find({ course: course._id }).sort({ order: 1, createdAt: 1 }).lean(),
    // Never expose private lesson videoUrl on public course detail endpoint
    Lesson.find({ course: course._id })
      .select('module title description duration isFreePreview order resources thumbnail')
      .sort({ order: 1, createdAt: 1 })
      .lean(),
  ]);

  const structuredModules = modules.map((mod) => ({
    ...mod,
    lessons: lessons
      .filter((les) => String(les.module) === String(mod._id))
      .map((les) => ({
        _id: les._id,
        title: les.title,
        duration: les.duration,
        isFreePreview: les.isFreePreview,
        hasResources: (les.resources || []).length > 0,
        resources: les.isFreePreview ? les.resources : [],
      })),
  }));

  return sendSuccess(res, {
    course,
    modules: structuredModules,
  });
});

exports.listPublicCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ order: 1, name: 1 }).lean();
  const counts = await Course.aggregate([
    { $match: { isPublished: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = {};
  counts.forEach((row) => {
    countMap[String(row._id)] = row.count;
  });

  const result = categories.map((cat) => ({
    ...cat,
    courseCount: countMap[String(cat._id)] || 0,
  }));

  return sendSuccess(res, result);
});
