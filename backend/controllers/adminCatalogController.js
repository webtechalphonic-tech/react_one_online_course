const slugify = require('slugify');
const Course = require('../models/Course');
const CourseModule = require('../models/CourseModule');
const Lesson = require('../models/Lesson');
const Category = require('../models/Category');
const Coupon = require('../models/Coupon');
const Offer = require('../models/Offer');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { recordAuditLog } = require('../services/auditService');

function makeSlug(text) {
  return slugify(String(text || ''), { lower: true, strict: true });
}

//Sync nested curriculum modules & lessons when provided in course payload
async function syncCourseCurriculum(courseId, modulesPayload) {
  if (!Array.isArray(modulesPayload)) return;

  await Lesson.deleteMany({ course: courseId });
  await CourseModule.deleteMany({ course: courseId });

  for (let mIdx = 0; mIdx < modulesPayload.length; mIdx++) {
    const modInput = modulesPayload[mIdx];
    if (!modInput.title) continue;

    const createdMod = await CourseModule.create({
      course: courseId,
      title: modInput.title,
      description: modInput.description || '',
      order: mIdx,
    });

    const lessonsInput = Array.isArray(modInput.lessons) ? modInput.lessons : [];
    for (let lIdx = 0; lIdx < lessonsInput.length; lIdx++) {
      const les = lessonsInput[lIdx];
      if (!les.title) continue;
      await Lesson.create({
        course: courseId,
        module: createdMod._id,
        title: les.title,
        lessonType: les.lessonType || 'video',
        description: les.description || '',
        textContent: les.textContent || '',
        videoUrl: les.videoUrl || '',
        pdfUrl: les.pdfUrl || '',
        thumbnail: les.thumbnail || '',
        duration: les.duration || '15:00',
        isFreePreview: Boolean(les.isFreePreview),
        isPublished: les.isPublished !== false,
        assignmentPrompt: les.assignmentPrompt || '',
        quizQuestions: Array.isArray(les.quizQuestions) ? les.quizQuestions : [],
        order: lIdx,
        resources: Array.isArray(les.resources) ? les.resources : [],
      });
    }
  }
}

// ==================== A. COURSE MANAGEMENT ====================

exports.adminListCourses = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    filter.title = new RegExp(String(req.query.search).trim(), 'i');
  }
  if (req.query.category) {
    filter.category = req.query.category;
  }
  const courses = await Course.find(filter)
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })
    .lean();
  return sendSuccess(res, courses);
});

exports.adminGetCourseById = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id).populate('category', 'name slug').lean();
  if (!course) throw new ApiError(404, 'Course not found');

  const [modules, lessons] = await Promise.all([
    CourseModule.find({ course: course._id }).sort({ order: 1 }).lean(),
    Lesson.find({ course: course._id }).sort({ order: 1 }).lean(),
  ]);

  const structuredModules = modules.map((m) => ({
    ...m,
    lessons: lessons.filter((l) => String(l.module) === String(m._id)),
  }));

  return sendSuccess(res, { course, modules: structuredModules });
});

exports.adminCreateCourse = asyncHandler(async (req, res) => {
  const body = req.body;
  let slug = body.slug ? makeSlug(body.slug) : makeSlug(body.title);
  if (!slug) throw new ApiError(400, 'Course title is required');

  const slugExists = await Course.exists({ slug });
  if (slugExists) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const course = await Course.create({
    ...body,
    slug,
    originalPrice: Number(body.originalPrice || 0),
    sellingPrice: Number(body.sellingPrice ?? body.originalPrice ?? 0),
  });

  if (Array.isArray(body.modules)) {
    await syncCourseCurriculum(course._id, body.modules);
  }

  await recordAuditLog(req, {
    action: 'CREATE_COURSE',
    entityType: 'Course',
    entityId: course._id,
    details: `Created course "${course.title}"`,
  });

  return sendSuccess(res, course, 'Course created', 201);
});

exports.adminUpdateCourse = asyncHandler(async (req, res) => {
  const body = req.body;
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found');

  if (body.slug && makeSlug(body.slug) !== course.slug) {
    const candidate = makeSlug(body.slug);
    const conflict = await Course.findOne({ slug: candidate, _id: { $ne: course._id } });
    course.slug = conflict ? `${candidate}-${Date.now().toString(36).slice(-3)}` : candidate;
  }

  const updatableFields = [
    'title',
    'shortDescription',
    'fullDescription',
    'category',
    'subcategory',
    'tags',
    'instructorName',
    'instructorBio',
    'instructorAvatar',
    'level',
    'language',
    'duration',
    'durationHours',
    'isFree',
    'originalPrice',
    'sellingPrice',
    'specialPrice',
    'taxApplicable',
    'taxRate',
    'availability',
    'lifetimeAccess',
    'accessValidityDays',
    'customExpiryDate',
    'manualEnrollmentAllowed',
    'accessCodeEnabled',
    'thumbnail',
    'thumbnailAlt',
    'featuredImage',
    'featuredImageAlt',
    'galleryImages',
    'previewVideo',
    'promotionalVideo',
    'bannerImage',
    'bannerAlt',
    'whatYouWillLearn',
    'rating',
    'reviewsCount',
    'certificateEnabled',
    'publishStatus',
    'scheduledPublishAt',
    'isPublished',
    'isFeatured',
    'isPopular',
    'seo',
  ];

  updatableFields.forEach((field) => {
    if (body[field] !== undefined) {
      course[field] = body[field];
    }
  });

  await course.save();

  if (Array.isArray(body.modules)) {
    await syncCourseCurriculum(course._id, body.modules);
  }

  await recordAuditLog(req, {
    action: 'UPDATE_COURSE',
    entityType: 'Course',
    entityId: course._id,
    details: `Updated course "${course.title}"`,
  });

  return sendSuccess(res, course, 'Course updated');
});

exports.adminDuplicateCourse = asyncHandler(async (req, res) => {
  const source = await Course.findById(req.params.id).lean();
  if (!source) throw new ApiError(404, 'Course not found');

  const copyTitle = `${source.title} (Copy)`;
  const copySlug = `${source.slug}-copy-${Date.now().toString(36).slice(-4)}`;
  const { _id, createdAt, updatedAt, __v, ...rest } = source;

  const duplicated = await Course.create({
    ...rest,
    title: copyTitle,
    slug: copySlug,
    isPublished: false,
    enrolledCount: 0,
  });

  const oldModules = await CourseModule.find({ course: source._id }).sort({ order: 1 }).lean();
  const oldLessons = await Lesson.find({ course: source._id }).sort({ order: 1 }).lean();

  for (const mod of oldModules) {
    const newMod = await CourseModule.create({
      course: duplicated._id,
      title: mod.title,
      description: mod.description,
      order: mod.order,
    });
    const modLessons = oldLessons.filter((l) => String(l.module) === String(mod._id));
    for (const les of modLessons) {
      await Lesson.create({
        course: duplicated._id,
        module: newMod._id,
        title: les.title,
        description: les.description,
        videoUrl: les.videoUrl,
        thumbnail: les.thumbnail,
        duration: les.duration,
        isFreePreview: les.isFreePreview,
        order: les.order,
        resources: les.resources,
      });
    }
  }

  await recordAuditLog(req, {
    action: 'DUPLICATE_COURSE',
    entityType: 'Course',
    entityId: duplicated._id,
    details: `Duplicated from "${source.title}"`,
  });

  return sendSuccess(res, duplicated, 'Course duplicated', 201);
});

exports.adminDeleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findByIdAndDelete(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found');

  await Promise.all([
    CourseModule.deleteMany({ course: course._id }),
    Lesson.deleteMany({ course: course._id }),
  ]);

  await recordAuditLog(req, {
    action: 'DELETE_COURSE',
    entityType: 'Course',
    entityId: course._id,
    details: `Deleted course "${course.title}"`,
  });

  return sendSuccess(res, null, 'Course deleted');
});

// ==================== K. CATEGORY MANAGEMENT ====================

exports.adminListCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ order: 1, name: 1 }).lean();
  return sendSuccess(res, categories);
});

exports.adminCreateCategory = asyncHandler(async (req, res) => {
  const { name, description, image, subcategories, isActive, order } = req.body;
  if (!name) throw new ApiError(400, 'Category name is required');
  const slug = makeSlug(req.body.slug || name);
  const cat = await Category.create({
    name,
    slug,
    description: description || '',
    image: image || '',
    subcategories: Array.isArray(subcategories) ? subcategories : [],
    isActive: isActive !== false,
    order: Number(order || 0),
  });
  return sendSuccess(res, cat, 'Category created', 201);
});

exports.adminUpdateCategory = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new ApiError(404, 'Category not found');

  const { name, slug, description, image, subcategories, isActive, order } = req.body;
  if (name) cat.name = name;
  if (slug) cat.slug = makeSlug(slug);
  if (description !== undefined) cat.description = description;
  if (image !== undefined) cat.image = image;
  if (Array.isArray(subcategories)) cat.subcategories = subcategories;
  if (isActive !== undefined) cat.isActive = isActive;
  if (order !== undefined) cat.order = Number(order);

  await cat.save();
  return sendSuccess(res, cat, 'Category updated');
});

exports.adminDeleteCategory = asyncHandler(async (req, res) => {
  const attachedCount = await Course.countDocuments({ category: req.params.id });
  if (attachedCount > 0) {
    throw new ApiError(
      400,
      `Cannot delete category while ${attachedCount} course(s) are assigned to it.`
    );
  }
  await Category.findByIdAndDelete(req.params.id);
  return sendSuccess(res, null, 'Category deleted');
});

// ==================== B. COUPON MANAGEMENT ====================

exports.adminListCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find()
    .populate('applicableCourses', 'title slug')
    .sort({ createdAt: -1 })
    .lean();
  return sendSuccess(res, coupons);
});

exports.adminCreateCoupon = asyncHandler(async (req, res) => {
  const body = req.body;
  if (!body.code || !body.title || !body.discountValue || !body.expiryDate) {
    throw new ApiError(400, 'Coupon code, title, discount value, and expiry date are required.');
  }
  const coupon = await Coupon.create({
    code: String(body.code).trim().toUpperCase(),
    title: body.title,
    discountType: body.discountType || 'percentage',
    discountValue: Number(body.discountValue),
    minOrderValue: Number(body.minOrderValue || 0),
    maxDiscount: Number(body.maxDiscount || 0),
    isGlobal: Boolean(body.isGlobal),
    applicableCourses: body.isGlobal ? [] : body.applicableCourses || [],
    isExclusiveOffer: Boolean(body.isExclusiveOffer),
    startDate: body.startDate || new Date(),
    expiryDate: body.expiryDate,
    maxUsage: Number(body.maxUsage || 0),
    usagePerStudent: Number(body.usagePerStudent ?? 1),
    isActive: body.isActive !== false,
  });

  await recordAuditLog(req, {
    action: 'CREATE_COUPON',
    entityType: 'Coupon',
    entityId: coupon._id,
    details: `Created coupon ${coupon.code}`,
  });

  return sendSuccess(res, coupon, 'Coupon created', 201);
});

exports.adminUpdateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');

  const body = req.body;
  if (body.code) coupon.code = String(body.code).trim().toUpperCase();
  const fields = [
    'title',
    'discountType',
    'discountValue',
    'minOrderValue',
    'maxDiscount',
    'isGlobal',
    'applicableCourses',
    'isExclusiveOffer',
    'startDate',
    'expiryDate',
    'maxUsage',
    'usagePerStudent',
    'isActive',
  ];
  fields.forEach((f) => {
    if (body[f] !== undefined) coupon[f] = body[f];
  });
  if (coupon.isGlobal) coupon.applicableCourses = [];
  await coupon.save();

  return sendSuccess(res, coupon, 'Coupon updated');
});

exports.adminDeleteCoupon = asyncHandler(async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  return sendSuccess(res, null, 'Coupon deleted');
});

// ==================== C. COURSE OFFERS MANAGEMENT ====================

exports.adminListOffers = asyncHandler(async (_req, res) => {
  const offers = await Offer.find()
    .populate('course', 'title slug')
    .populate('coupon', 'code discountValue discountType')
    .sort({ createdAt: -1 })
    .lean();
  return sendSuccess(res, offers);
});

exports.adminCreateOffer = asyncHandler(async (req, res) => {
  const offer = await Offer.create({
    ...req.body,
    course: req.body.course || null,
    coupon: req.body.coupon || null,
  });
  return sendSuccess(res, offer, 'Offer created', 201);
});

exports.adminUpdateOffer = asyncHandler(async (req, res) => {
  const offer = await Offer.findByIdAndUpdate(
    req.params.id,
    {
      ...req.body,
      course: req.body.course || null,
      coupon: req.body.coupon || null,
    },
    { new: true }
  );
  if (!offer) throw new ApiError(404, 'Offer not found');
  return sendSuccess(res, offer, 'Offer updated');
});

exports.adminDeleteOffer = asyncHandler(async (req, res) => {
  await Offer.findByIdAndDelete(req.params.id);
  return sendSuccess(res, null, 'Offer deleted');
});
