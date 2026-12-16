const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Course = require('../models/Course');
const CourseModule = require('../models/CourseModule');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const AccessCode = require('../models/AccessCode');
const LearningProgress = require('../models/LearningProgress');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { syncCourseExpiries } = require('../services/expiryService');
const { createSignedVideoToken, verifySignedVideoToken } = require('../utils/videoSigner');
const { processUploadedFile } = require('../middleware/uploadMiddleware');

exports.getStudentDashboard = asyncHandler(async (req, res) => {
  await syncCourseExpiries(req.user._id);

  const [enrollments, recentAccessCodes] = await Promise.all([
    Enrollment.find({ user: req.user._id })
      .populate('course', 'title slug thumbnail duration level')
      .sort({ updatedAt: -1 })
      .lean(),
    AccessCode.find({
      $or: [{ assignedTo: req.user._id }, { redeemedBy: req.user._id }],
    })
      .populate('course', 'title slug')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
  ]);

  const validEnrollments = enrollments.filter((e) => e.course);
  const totalCourses = validEnrollments.length;
  const activeCourses = validEnrollments.filter((e) => e.status === 'active').length;
  const expiredCourses = validEnrollments.filter((e) => e.status === 'expired').length;
  const averageProgress =
    totalCourses > 0
      ? Math.round(
          validEnrollments.reduce((acc, e) => acc + Number(e.progressPercentage || 0), 0) /
            totalCourses
        )
      : 0;

  return sendSuccess(res, {
    stats: {
      totalCourses,
      activeCourses,
      expiredCourses,
      averageProgress,
    },
    enrollments: validEnrollments,
    recentAccessCodes,
  });
});

exports.getStudentCourses = asyncHandler(async (req, res) => {
  await syncCourseExpiries(req.user._id);

  const filter = { user: req.user._id };
  if (req.query.status === 'active' || req.query.status === 'expired') {
    filter.status = req.query.status;
  }

  const list = await Enrollment.find(filter)
    .populate('course', 'title slug thumbnail duration level instructorName')
    .sort({ enrolledAt: -1 })
    .lean();

  return sendSuccess(
    res,
    list.filter((item) => Boolean(item.course))
  );
});

exports.getStudentAccessCodes = asyncHandler(async (req, res) => {
  await syncCourseExpiries(req.user._id);

  const list = await AccessCode.find({
    $or: [{ assignedTo: req.user._id }, { redeemedBy: req.user._id }],
  })
    .populate('course', 'title slug')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, list);
});

exports.redeemAccessCode = asyncHandler(async (req, res) => {
  const cleanCode = String(req.body.code || '').trim().toUpperCase();
  if (!cleanCode) {
    throw new ApiError(400, 'Please enter an access code.');
  }

  const codeDoc = await AccessCode.findOne({ code: cleanCode }).populate(
    'course',
    'title slug accessValidityDays'
  );
  if (!codeDoc || !codeDoc.course) {
    throw new ApiError(404, 'Invalid course access code.');
  }

  if (codeDoc.status === 'revoked') {
    throw new ApiError(400, 'This access code has been revoked by an administrator.');
  }
  if (codeDoc.expiresAt && new Date(codeDoc.expiresAt) <= new Date()) {
    codeDoc.status = 'expired';
    await codeDoc.save();
    throw new ApiError(400, 'This access code has expired.');
  }
  if (codeDoc.isRedeemed) {
    throw new ApiError(409, 'This access code has already been redeemed.');
  }
  if (codeDoc.assignedTo && String(codeDoc.assignedTo) !== String(req.user._id)) {
    throw new ApiError(403, 'This access code is assigned to another student account.');
  }

  const validityDays =
    codeDoc.validityDays !== undefined && codeDoc.validityDays !== null
      ? Number(codeDoc.validityDays)
      : Number(codeDoc.course.accessValidityDays || 365);

  const computedExpiry =
    codeDoc.expiresAt ||
    (validityDays > 0 ? new Date(Date.now() + validityDays * 24 * 60 * 60 * 1000) : null);

  codeDoc.isRedeemed = true;
  codeDoc.redeemedBy = req.user._id;
  codeDoc.assignedTo = req.user._id;
  codeDoc.redeemedAt = new Date();
  codeDoc.expiresAt = computedExpiry;
  codeDoc.status = 'active';
  await codeDoc.save();

  let enrollment = await Enrollment.findOne({
    user: req.user._id,
    course: codeDoc.course._id,
  });

  if (enrollment) {
    enrollment.status = 'active';
    enrollment.accessCode = codeDoc._id;
    enrollment.expiresAt = computedExpiry;
    enrollment.expiryReminderSent = false;
    await enrollment.save();
  } else {
    enrollment = await Enrollment.create({
      user: req.user._id,
      course: codeDoc.course._id,
      accessCode: codeDoc._id,
      source: 'access_code',
      status: 'active',
      enrolledAt: new Date(),
      expiresAt: computedExpiry,
    });
    await Course.findByIdAndUpdate(codeDoc.course._id, { $inc: { enrolledCount: 1 } });
  }

  return sendSuccess(
    res,
    {
      course: {
        _id: codeDoc.course._id,
        title: codeDoc.course.title,
        slug: codeDoc.course.slug,
      },
      expiresAt: computedExpiry,
    },
    'Course activated!'
  );
});

exports.getStudentLearningProgress = asyncHandler(async (req, res) => {
  await syncCourseExpiries(req.user._id);

  const enrollments = await Enrollment.find({
    user: req.user._id,
    status: 'active',
  })
    .populate('course', 'title slug')
    .lean();

  const items = [];
  for (const enr of enrollments) {
    if (!enr.course) continue;
    const [totalLessons, prog] = await Promise.all([
      Lesson.countDocuments({ course: enr.course._id }),
      LearningProgress.findOne({ user: req.user._id, course: enr.course._id })
        .populate('lastWatchedLesson', 'title')
        .lean(),
    ]);

    const completedCount = prog?.completedLessons?.length || 0;
    const pct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

    items.push({
      courseId: enr.course._id,
      courseTitle: enr.course.title,
      courseSlug: enr.course.slug,
      totalLessons,
      completedLessons: completedCount,
      completionPercentage: pct,
      lastWatchedLessonId: prog?.lastWatchedLesson?._id || null,
      lastWatchedLessonTitle: prog?.lastWatchedLesson?.title || null,
    });
  }

  return sendSuccess(res, items);
});

async function assertActiveCourseAccess(userId, slug) {
  await syncCourseExpiries(userId);
  const course = await Course.findOne({ slug: slug.toLowerCase() }).lean();
  if (!course) {
    throw new ApiError(404, 'Course not found');
  }

  const enrollment = await Enrollment.findOne({
    user: userId,
    course: course._id,
  }).lean();

  if (!enrollment) {
    throw new ApiError(403, 'You are not enrolled in this course.');
  }
  if (enrollment.status === 'suspended') {
    throw new ApiError(403, 'Your access to this course has been suspended.');
  }
  if (
    enrollment.status === 'expired' ||
    (enrollment.expiresAt && new Date(enrollment.expiresAt) <= new Date())
  ) {
    throw new ApiError(403, 'Your course access validity has expired.');
  }

  return { course, enrollment };
}

exports.getCourseClassroom = asyncHandler(async (req, res) => {
  const { course, enrollment } = await assertActiveCourseAccess(req.user._id, req.params.slug);

  const [modules, lessons, progressDoc] = await Promise.all([
    CourseModule.find({ course: course._id }).sort({ order: 1, createdAt: 1 }).lean(),
    // Omit raw videoUrl; signed stream endpoint delivers protected playback URLs
    Lesson.find({ course: course._id })
      .select('module title description thumbnail duration order resources')
      .sort({ order: 1, createdAt: 1 })
      .lean(),
    LearningProgress.findOne({ user: req.user._id, course: course._id }).lean(),
  ]);

  const structuredModules = modules.map((mod) => ({
    ...mod,
    lessons: lessons.filter((l) => String(l.module) === String(mod._id)),
  }));

  const notesObj = {};
  (progressDoc?.notes || []).forEach((n) => {
    notesObj[String(n.lesson)] = n.content;
  });

  return sendSuccess(res, {
    course: {
      _id: course._id,
      title: course.title,
      slug: course.slug,
      thumbnail: course.thumbnail,
      expiresAt: enrollment.expiresAt,
    },
    modules: structuredModules,
    completedLessonIds: (progressDoc?.completedLessons || []).map(String),
    notes: notesObj,
  });
});

exports.getSignedLessonVideo = asyncHandler(async (req, res) => {
  const { slug, lessonId } = req.params;
  const { course } = await assertActiveCourseAccess(req.user._id, slug);

  const lesson = await Lesson.findOne({ _id: lessonId, course: course._id });
  if (!lesson) {
    throw new ApiError(404, 'Lesson not found in this course');
  }

  // Record last watched lesson
  await LearningProgress.findOneAndUpdate(
    { user: req.user._id, course: course._id },
    { $set: { lastWatchedLesson: lesson._id } },
    { upsert: true }
  );

  const rawUrl = lesson.videoUrl || '';
  if (!rawUrl) {
    return sendSuccess(res, { streamUrl: '', embedType: 'none' });
  }

  if (rawUrl.includes('youtube.com') || rawUrl.includes('youtu.be')) {
    const embedUrl = rawUrl
      .replace('watch?v=', 'embed/')
      .replace('youtu.be/', 'youtube.com/embed/');
    return sendSuccess(res, { streamUrl: embedUrl, embedType: 'youtube' });
  }

  if (rawUrl.startsWith('/uploads/')) {
    const token = createSignedVideoToken({
      userId: req.user._id,
      courseId: course._id,
      lessonId: lesson._id,
      ttlSeconds: 3600,
    });
    return sendSuccess(res, {
      streamUrl: `/api/student/video-file?token=${encodeURIComponent(token)}`,
      embedType: 'html5',
    });
  }

  // External MP4 / Cloudinary video signed access response
  return sendSuccess(res, {
    streamUrl: rawUrl,
    embedType: 'html5',
  });
});

exports.serveSignedVideoFile = asyncHandler(async (req, res) => {
  const verified = verifySignedVideoToken(String(req.query.token || ''));
  if (!verified) {
    throw new ApiError(403, 'Expired or invalid video stream token.');
  }
  const lesson = await Lesson.findById(verified.l).select('videoUrl').lean();
  if (!lesson?.videoUrl || !lesson.videoUrl.startsWith('/uploads/')) {
    throw new ApiError(404, 'Media file unavailable');
  }
  const safeName = path.basename(lesson.videoUrl);
  const absPath = path.join(__dirname, '..', 'uploads', safeName);
  if (!fs.existsSync(absPath)) {
    throw new ApiError(404, 'Uploaded video file not found on disk');
  }
  return res.sendFile(absPath);
});

exports.toggleLessonProgress = asyncHandler(async (req, res) => {
  const { courseId, lessonId } = req.body;
  if (!courseId || !lessonId) {
    throw new ApiError(400, 'courseId and lessonId are required');
  }

  const enrollment = await Enrollment.findOne({
    user: req.user._id,
    course: courseId,
    status: 'active',
  });
  if (!enrollment) {
    throw new ApiError(403, 'Active enrollment required to record progress.');
  }

  let progress = await LearningProgress.findOne({
    user: req.user._id,
    course: courseId,
  });
  if (!progress) {
    progress = new LearningProgress({
      user: req.user._id,
      course: courseId,
      completedLessons: [],
    });
  }

  const existsIdx = progress.completedLessons.findIndex(
    (id) => String(id) === String(lessonId)
  );
  let isCompleted = false;
  if (existsIdx >= 0) {
    progress.completedLessons.splice(existsIdx, 1);
  } else {
    progress.completedLessons.push(lessonId);
    isCompleted = true;
  }
  progress.lastWatchedLesson = lessonId;

  const totalLessons = await Lesson.countDocuments({ course: courseId });
  const pct =
    totalLessons > 0
      ? Math.min(100, Math.round((progress.completedLessons.length / totalLessons) * 100))
      : 100;

  progress.completionPercentage = pct;
  await progress.save();

  enrollment.progressPercentage = pct;
  await enrollment.save();

  return sendSuccess(res, {
    isCompleted,
    completionPercentage: pct,
    completedLessonIds: progress.completedLessons.map(String),
  });
});

exports.saveLessonNote = asyncHandler(async (req, res) => {
  const { courseId, lessonId, content } = req.body;
  if (!courseId || !lessonId) {
    throw new ApiError(400, 'courseId and lessonId are required');
  }

  let progress = await LearningProgress.findOne({
    user: req.user._id,
    course: courseId,
  });
  if (!progress) {
    progress = new LearningProgress({
      user: req.user._id,
      course: courseId,
      completedLessons: [],
      notes: [],
    });
  }

  const noteIdx = progress.notes.findIndex((n) => String(n.lesson) === String(lessonId));
  if (noteIdx >= 0) {
    progress.notes[noteIdx].content = String(content || '');
    progress.notes[noteIdx].updatedAt = new Date();
  } else {
    progress.notes.push({
      lesson: lessonId,
      content: String(content || ''),
      updatedAt: new Date(),
    });
  }
  await progress.save();

  return sendSuccess(res, { saved: true }, 'Note saved');
});

exports.updateStudentProfile = asyncHandler(async (req, res) => {
  const { name, phone, avatar } = req.body;
  const student = await User.findById(req.user._id);
  if (name) student.name = String(name).trim();
  if (phone !== undefined) student.phone = String(phone).trim();
  if (avatar !== undefined) student.avatar = String(avatar).trim();
  await student.save();
  return sendSuccess(res, { user: student }, 'Profile updated');
});

exports.changeStudentPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    throw new ApiError(400, 'Valid current and new passwords (6+ chars) are required.');
  }

  const student = await User.findById(req.user._id).select('+password');
  const match = await student.comparePassword(currentPassword);
  if (!match) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  student.password = newPassword;
  await student.save();
  return sendSuccess(res, null, 'Password changed');
});

exports.uploadStudentAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload.');
  }
  const uploaded = await processUploadedFile(req.file, 'edupro/avatars');
  await User.findByIdAndUpdate(req.user._id, { avatar: uploaded.url });
  return sendSuccess(res, uploaded, 'Avatar uploaded');
});
