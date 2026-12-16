const User = require('../models/User');
const Course = require('../models/Course');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Enrollment = require('../models/Enrollment');
const AccessCode = require('../models/AccessCode');
const LearningProgress = require('../models/LearningProgress');
const Enquiry = require('../models/Enquiry');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { generateUniqueAccessCode } = require('../services/accessCodeService');
const { recordAuditLog } = require('../services/auditService');

function escapeCsvCell(val) {
  const str = String(val ?? '').replace(/"/g, '""');
  return `"${str}"`;
}

// ==================== D. STUDENT MANAGEMENT ====================

exports.adminListStudents = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).trim(), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  const students = await User.find(filter).sort({ createdAt: -1 }).lean();

  const enrCounts = await Enrollment.aggregate([
    { $group: { _id: '$user', count: { $sum: 1 } } },
  ]);
  const countMap = {};
  enrCounts.forEach((r) => {
    countMap[String(r._id)] = r.count;
  });

  const enriched = students.map((s) => ({
    ...s,
    enrolledCoursesCount: countMap[String(s._id)] || 0,
  }));

  return sendSuccess(res, enriched);
});

exports.adminGetStudentDetail = asyncHandler(async (req, res) => {
  const student = await User.findById(req.params.id).lean();
  if (!student) throw new ApiError(404, 'Student not found');

  const [enrollments, orders, accessCodes, progress] = await Promise.all([
    Enrollment.find({ user: student._id })
      .populate('course', 'title slug thumbnail')
      .sort({ enrolledAt: -1 })
      .lean(),
    Order.find({ user: student._id }).sort({ createdAt: -1 }).lean(),
    AccessCode.find({
      $or: [{ assignedTo: student._id }, { redeemedBy: student._id }],
    })
      .populate('course', 'title slug')
      .sort({ createdAt: -1 })
      .lean(),
    LearningProgress.find({ user: student._id }).populate('course', 'title slug').lean(),
  ]);

  return sendSuccess(res, {
    student,
    enrollments,
    orders,
    accessCodes,
    progress,
  });
});

exports.adminCreateStudent = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }
  const student = await User.create({
    name,
    email: email.toLowerCase(),
    phone: phone || '',
    password,
  });
  return sendSuccess(res, student, 'Student account created', 201);
});

exports.adminUpdateStudent = asyncHandler(async (req, res) => {
  const student = await User.findById(req.params.id).select('+password');
  if (!student) throw new ApiError(404, 'Student not found');

  const { name, email, phone, isActive, password } = req.body;
  if (name) student.name = name;
  if (email) student.email = email.toLowerCase();
  if (phone !== undefined) student.phone = phone;
  if (isActive !== undefined) student.isActive = Boolean(isActive);
  if (password && String(password).length >= 6) {
    student.password = password;
  }
  await student.save();

  return sendSuccess(res, student, 'Student updated');
});

exports.adminDeleteStudent = asyncHandler(async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  await Enrollment.deleteMany({ user: req.params.id });
  return sendSuccess(res, null, 'Student deleted');
});

exports.adminManualEnrollStudent = asyncHandler(async (req, res) => {
  const { userId, courseId, validityDays } = req.body;
  if (!userId || !courseId) {
    throw new ApiError(400, 'userId and courseId are required');
  }
  const course = await Course.findById(courseId);
  if (!course) throw new ApiError(404, 'Course not found');

  const days =
    validityDays !== undefined ? Number(validityDays) : Number(course.accessValidityDays || 365);
  const expiresAt = days > 0 ? new Date(Date.now() + days * 24 * 60 * 60 * 1000) : null;

  const codeStr = await generateUniqueAccessCode();
  const codeDoc = await AccessCode.create({
    code: codeStr,
    course: course._id,
    assignedTo: userId,
    redeemedBy: userId,
    redeemedAt: new Date(),
    validityDays: days,
    expiresAt,
    isRedeemed: true,
    status: 'active',
    generatedBy: 'admin_single',
  });

  const enr = await Enrollment.findOneAndUpdate(
    { user: userId, course: course._id },
    {
      $set: {
        status: 'active',
        source: 'admin_manual',
        accessCode: codeDoc._id,
        expiresAt,
        expiryReminderSent: false,
      },
    },
    { upsert: true, new: true }
  );

  await recordAuditLog(req, {
    action: 'MANUAL_ENROLL',
    entityType: 'Enrollment',
    entityId: enr._id,
    details: `Manually enrolled user ${userId} in ${course.title}`,
  });

  return sendSuccess(res, { enrollment: enr, accessCode: codeDoc }, 'Student enrolled');
});

exports.adminModifyEnrollment = asyncHandler(async (req, res) => {
  const { extendDays, status } = req.body;
  const enr = await Enrollment.findById(req.params.enrollmentId);
  if (!enr) throw new ApiError(404, 'Enrollment not found');

  if (extendDays && Number(extendDays) > 0) {
    const base =
      enr.expiresAt && new Date(enr.expiresAt) > new Date()
        ? new Date(enr.expiresAt)
        : new Date();
    enr.expiresAt = new Date(base.getTime() + Number(extendDays) * 24 * 60 * 60 * 1000);
    enr.status = 'active';
    enr.expiryReminderSent = false;
    if (enr.accessCode) {
      await AccessCode.findByIdAndUpdate(enr.accessCode, {
        expiresAt: enr.expiresAt,
        status: 'active',
      });
    }
  }

  if (status && ['active', 'expired', 'suspended'].includes(status)) {
    enr.status = status;
  }

  await enr.save();
  return sendSuccess(res, enr, 'Enrollment updated');
});

// ==================== E. ORDER MANAGEMENT ====================

exports.adminListOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.paymentStatus) {
    filter.paymentStatus = req.query.paymentStatus;
  }
  if (req.query.courseId) {
    filter['items.course'] = req.query.courseId;
  }
  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
    if (req.query.endDate) {
      const end = new Date(req.query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }
  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).trim(), 'i');
    filter.$or = [
      { orderNumber: rx },
      { 'billingDetails.name': rx },
      { 'billingDetails.email': rx },
      { couponCode: rx },
    ];
  }

  const orders = await Order.find(filter)
    .populate('user', 'name email phone')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, orders);
});

exports.adminGetOrderDetail = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('user', 'name email phone')
    .populate('items.course', 'title slug')
    .lean();
  if (!order) throw new ApiError(404, 'Order not found');

  const [payment, accessCodes] = await Promise.all([
    Payment.findOne({ order: order._id }).lean(),
    AccessCode.find({ order: order._id }).populate('course', 'title').lean(),
  ]);

  return sendSuccess(res, { order, payment, accessCodes });
});

exports.adminUpdateOrderOrRefund = asyncHandler(async (req, res) => {
  const { orderStatus, paymentStatus, refundReason } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  if (orderStatus) order.orderStatus = orderStatus;
  if (paymentStatus) order.paymentStatus = paymentStatus;

  if (paymentStatus === 'refunded' || orderStatus === 'refunded') {
    order.paymentStatus = 'refunded';
    order.orderStatus = 'refunded';
    order.refundReason = refundReason || 'Processed by administrator';
    order.refundedAt = new Date();

    await Promise.all([
      Payment.updateMany({ order: order._id }, { status: 'refunded' }),
      Enrollment.updateMany({ order: order._id }, { status: 'suspended' }),
      AccessCode.updateMany({ order: order._id }, { status: 'revoked' }),
    ]);
  }

  await order.save();
  await recordAuditLog(req, {
    action: 'UPDATE_ORDER',
    entityType: 'Order',
    entityId: order._id,
    details: `Order ${order.orderNumber} status -> ${order.paymentStatus}`,
  });

  return sendSuccess(res, order, 'Order updated');
});

exports.adminExportOrdersCsv = asyncHandler(async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 }).lean();
  const headers = [
    'Order ID',
    'Student Name',
    'Student Email',
    'Courses',
    'Subtotal',
    'Coupon',
    'Coupon Discount',
    'Final Amount',
    'Payment Status',
    'Date',
  ];

  const rows = orders.map((o) =>
    [
      o.orderNumber,
      o.billingDetails?.name,
      o.billingDetails?.email,
      (o.items || []).map((i) => i.title).join('; '),
      o.subtotal,
      o.couponCode,
      o.couponDiscount,
      o.finalAmount,
      o.paymentStatus,
      new Date(o.createdAt).toISOString(),
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="edupro_orders.csv"');
  return res.send(csv);
});

// ==================== F. ACCESS CODE MANAGEMENT ====================

exports.adminListAccessCodes = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.courseId) filter.course = req.query.courseId;

  const list = await AccessCode.find(filter)
    .populate('course', 'title slug')
    .populate('assignedTo', 'name email')
    .populate('redeemedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, list);
});

exports.adminGenerateAccessCodes = asyncHandler(async (req, res) => {
  const { courseId, quantity = 1, validityDays = 365, assignedToUserId } = req.body;
  if (!courseId) throw new ApiError(400, 'courseId is required');

  const course = await Course.findById(courseId);
  if (!course) throw new ApiError(404, 'Course not found');

  const count = Math.min(100, Math.max(1, Number(quantity)));
  const days = Number(validityDays);
  const expiresAt = days > 0 ? new Date(Date.now() + days * 24 * 60 * 60 * 1000) : null;
  const created = [];

  for (let i = 0; i < count; i++) {
    const code = await generateUniqueAccessCode();
    const doc = await AccessCode.create({
      code,
      course: course._id,
      assignedTo: count === 1 && assignedToUserId ? assignedToUserId : null,
      validityDays: days,
      expiresAt,
      isRedeemed: false,
      status: 'unused',
      generatedBy: count > 1 ? 'admin_bulk' : 'admin_single',
    });
    created.push(doc);
  }

  await recordAuditLog(req, {
    action: 'GENERATE_ACCESS_CODES',
    entityType: 'AccessCode',
    entityId: course._id,
    details: `Generated ${count} code(s) for "${course.title}"`,
  });

  return sendSuccess(res, created, `Generated ${count} access code(s)`, 201);
});

exports.adminUpdateAccessCode = asyncHandler(async (req, res) => {
  const { status, extendDays } = req.body;
  const doc = await AccessCode.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Access code not found');

  if (status && ['unused', 'active', 'redeemed', 'expired', 'revoked'].includes(status)) {
    doc.status = status;
    if (status === 'revoked') {
      await Enrollment.updateMany({ accessCode: doc._id }, { status: 'suspended' });
    }
  }

  if (extendDays && Number(extendDays) > 0) {
    const base =
      doc.expiresAt && new Date(doc.expiresAt) > new Date()
        ? new Date(doc.expiresAt)
        : new Date();
    doc.expiresAt = new Date(base.getTime() + Number(extendDays) * 24 * 60 * 60 * 1000);
    if (doc.status === 'expired') {
      doc.status = doc.isRedeemed ? 'active' : 'unused';
    }
    await Enrollment.updateMany(
      { accessCode: doc._id },
      { expiresAt: doc.expiresAt, status: 'active' }
    );
  }

  await doc.save();
  return sendSuccess(res, doc, 'Access code updated');
});

// ==================== G. ENQUIRY MANAGEMENT ====================

exports.adminListEnquiries = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).trim(), 'i');
    filter.$or = [{ enquiryId: rx }, { name: rx }, { email: rx }, { courseName: rx }];
  }
  const enquiries = await Enquiry.find(filter).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, enquiries);
});

exports.adminUpdateEnquiry = asyncHandler(async (req, res) => {
  const { status, assignedStaff, note } = req.body;
  const enq = await Enquiry.findById(req.params.id);
  if (!enq) throw new ApiError(404, 'Enquiry not found');

  if (status) enq.status = status;
  if (assignedStaff !== undefined) enq.assignedStaff = assignedStaff;
  if (note && String(note).trim()) {
    enq.internalNotes.push({
      note: String(note).trim(),
      author: req.admin?.name || 'Admin',
      createdAt: new Date(),
    });
  }
  await enq.save();
  return sendSuccess(res, enq, 'Enquiry updated');
});

exports.adminDeleteEnquiry = asyncHandler(async (req, res) => {
  await Enquiry.findByIdAndDelete(req.params.id);
  return sendSuccess(res, null, 'Enquiry deleted');
});

exports.adminExportEnquiriesCsv = asyncHandler(async (_req, res) => {
  const enquiries = await Enquiry.find().sort({ createdAt: -1 }).lean();
  const headers = ['Enquiry ID', 'Name', 'Email', 'Phone', 'Course', 'Status', 'Staff', 'Date'];
  const rows = enquiries.map((e) =>
    [
      e.enquiryId,
      e.name,
      e.email,
      e.phone,
      e.courseName,
      e.status,
      e.assignedStaff,
      new Date(e.createdAt).toISOString(),
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="edupro_enquiries.csv"');
  return res.send([headers.join(','), ...rows].join('\n'));
});
