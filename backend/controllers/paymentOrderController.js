const crypto = require('crypto');
const Razorpay = require('razorpay');
const Course = require('../models/Course');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Enrollment = require('../models/Enrollment');
const AccessCode = require('../models/AccessCode');
const Cart = require('../models/Cart');
const Notification = require('../models/Notification');
const WebsiteSettings = require('../models/WebsiteSettings');
const { ApiError, sendSuccess, asyncHandler } = require('../utils/apiResponse');
const {
  validateAndCalculateCoupon,
  recordCouponRedemption,
} = require('../services/couponService');
const {
  generateUniqueAccessCode,
  generateUniqueOrderNumber,
} = require('../services/accessCodeService');
const { sendTemplatedEmail } = require('../services/emailService');

async function resolveRazorpayKeys() {
  let keyId = process.env.RAZORPAY_KEY_ID || '';
  let keySecret = process.env.RAZORPAY_KEY_SECRET || '';

  const settings = await WebsiteSettings.findOne()
    .select('+integrations.razorpayKeySecret')
    .lean();

  if (settings?.integrations?.razorpayKeyId && settings?.integrations?.razorpayKeySecret) {
    keyId = settings.integrations.razorpayKeyId;
    keySecret = settings.integrations.razorpayKeySecret;
  }

  const isLiveConfigured =
    Boolean(keyId && keySecret) &&
    !keyId.includes('your_key_id') &&
    !keySecret.includes('your_razorpay');

  return {
    isLiveConfigured,
    keyId,
    keySecret: isLiveConfigured
      ? keySecret
      : process.env.JWT_SECRET || 'edupro_sandbox_hmac_secret_2026',
  };
}

async function fulfillPaidOrder(order) {
  const settings = await WebsiteSettings.findOne().lean();
  const defaultValidity = Number(settings?.defaultCourseValidityDays ?? 365);
  const generatedCodes = [];

  for (const item of order.items) {
    const course = await Course.findById(item.course);
    if (!course) continue;

    const validityDays =
      course.accessValidityDays !== undefined && course.accessValidityDays !== null
        ? Number(course.accessValidityDays)
        : defaultValidity;

    const expiresAt =
      validityDays > 0
        ? new Date(Date.now() + validityDays * 24 * 60 * 60 * 1000)
        : null;

    const uniqueCode = await generateUniqueAccessCode();

    const accessCodeDoc = await AccessCode.create({
      code: uniqueCode,
      course: course._id,
      order: order._id,
      assignedTo: order.user,
      redeemedBy: order.user,
      redeemedAt: new Date(),
      validityDays,
      expiresAt,
      isRedeemed: true,
      status: 'active',
      generatedBy: 'checkout',
    });

    // Upsert or extend enrollment idempotently
    const existingEnr = await Enrollment.findOne({
      user: order.user,
      course: course._id,
    });

    if (existingEnr) {
      existingEnr.status = 'active';
      existingEnr.order = order._id;
      existingEnr.accessCode = accessCodeDoc._id;
      existingEnr.expiresAt = expiresAt;
      existingEnr.expiryReminderSent = false;
      await existingEnr.save();
    } else {
      await Enrollment.create({
        user: order.user,
        course: course._id,
        order: order._id,
        accessCode: accessCodeDoc._id,
        source: 'purchase',
        status: 'active',
        enrolledAt: new Date(),
        expiresAt,
      });
      course.enrolledCount = (course.enrolledCount || 0) + 1;
      await course.save();
    }

    generatedCodes.push({
      code: uniqueCode,
      courseId: course._id,
      courseTitle: course.title,
      courseSlug: course.slug,
      expiresAt,
    });
  }

  if (order.coupon) {
    await recordCouponRedemption(order.coupon, order.user);
  }

  await Cart.findOneAndUpdate({ user: order.user }, { $set: { courses: [] } });

  await Notification.create({
    recipientType: 'admin',
    title: `New Course Order ${order.orderNumber}`,
    message: `${order.billingDetails.name} purchased ${order.items.length} course(s) for ₹${order.finalAmount}.`,
    type: 'order',
    link: '/admin/orders',
  });

  const codeListText = generatedCodes
    .map((c) => `${c.courseTitle}: ${c.code}`)
    .join(' | ');

  await sendTemplatedEmail({
    to: order.billingDetails.email,
    templateSlug: 'order-confirmation',
    variables: {
      name: order.billingDetails.name,
      orderId: order.orderNumber,
      amount: `₹${order.finalAmount}`,
      courses: order.items.map((i) => i.title).join(', '),
      accessCodes: codeListText,
    },
    fallbackSubject: 'Order Confirmed ({{orderId}}) — Your EduPro Course Access is Live!',
    fallbackHtml:
      '<h2>Thank you, {{name}}!</h2><p>Your order <strong>{{orderId}}</strong> ({{amount}}) for <strong>{{courses}}</strong> is confirmed.</p><p><strong>Access Code(s):</strong> {{accessCodes}}</p>',
  });

  for (const ac of generatedCodes) {
    await sendTemplatedEmail({
      to: order.billingDetails.email,
      templateSlug: 'course-access-code',
      variables: {
        name: order.billingDetails.name,
        courseName: ac.courseTitle,
        accessCode: ac.code,
        orderId: order.orderNumber,
      },
      fallbackSubject: 'Your Course Access Code for {{courseName}}: {{accessCode}}',
      fallbackHtml:
        '<p>Hi {{name}},</p><p>Your unique access code for <strong>{{courseName}}</strong> is: <strong>{{accessCode}}</strong>. Your course is already active in your Student Dashboard.</p>',
    });
  }

  return generatedCodes;
}

exports.createPaymentOrder = asyncHandler(async (req, res) => {
  const { courseIds, couponCode, billingDetails, paymentMethod } = req.validatedBody;
  const uniqueIds = [...new Set(courseIds.map(String))];

  const courses = await Course.find({ _id: { $in: uniqueIds }, isPublished: true });
  if (courses.length !== uniqueIds.length) {
    throw new ApiError(400, 'One or more selected courses are unavailable.');
  }

  const settings = await WebsiteSettings.findOne().lean();
  if (!settings?.allowRepurchase) {
    const existingActive = await Enrollment.findOne({
      user: req.user._id,
      course: { $in: uniqueIds },
      status: 'active',
      $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
    }).populate('course', 'title');

    if (existingActive) {
      throw new ApiError(
        400,
        `You already have active access to "${existingActive.course?.title || 'this course'}".`
      );
    }
  }

  const originalTotal = courses.reduce(
    (sum, c) => sum + Number(c.originalPrice || c.sellingPrice || 0),
    0
  );
  const subtotal = courses.reduce(
    (sum, c) => sum + Number(c.sellingPrice ?? c.originalPrice ?? 0),
    0
  );

  let couponDoc = null;
  let couponDiscount = 0;
  let appliedCode = '';

  if (couponCode && String(couponCode).trim()) {
    const validated = await validateAndCalculateCoupon({
      code: couponCode,
      courseIds: uniqueIds,
      userId: req.user._id,
    });
    couponDoc = validated.couponDoc;
    couponDiscount = validated.discountAmount;
    appliedCode = validated.code;
  }

  const discountedSubtotal = Math.max(0, subtotal - couponDiscount);
  const taxRate = Number(settings?.taxPercentage || 0);
  const taxAmount = taxRate > 0 ? Math.round((discountedSubtotal * taxRate) / 100) : 0;
  const finalAmount = Math.max(0, discountedSubtotal + taxAmount);

  const orderNumber = await generateUniqueOrderNumber();

  const order = await Order.create({
    orderNumber,
    user: req.user._id,
    items: courses.map((c) => ({
      course: c._id,
      title: c.title,
      originalPrice: c.originalPrice || c.sellingPrice,
      sellingPrice: c.sellingPrice,
    })),
    billingDetails,
    originalTotal,
    subtotal,
    coupon: couponDoc?._id || null,
    couponCode: appliedCode,
    couponDiscount,
    taxRate,
    taxAmount,
    finalAmount,
    paymentMethod: paymentMethod || 'razorpay',
    paymentStatus: finalAmount === 0 ? 'paid' : 'pending',
    orderStatus: finalAmount === 0 ? 'completed' : 'created',
    paidAt: finalAmount === 0 ? new Date() : undefined,
  });

  if (finalAmount === 0) {
    const accessCodes = await fulfillPaidOrder(order);
    return sendSuccess(res, {
      isFreeCompleted: true,
      orderDbId: order._id,
      orderNumber: order.orderNumber,
      finalAmount: 0,
      accessCodes,
    });
  }

  const rzpConfig = await resolveRazorpayKeys();
  const amountInPaise = Math.round(finalAmount * 100);

  if (rzpConfig.isLiveConfigured) {
    const razorpay = new Razorpay({
      key_id: rzpConfig.keyId,
      key_secret: rzpConfig.keySecret,
    });

    const rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: settings?.currencyCode || 'INR',
      receipt: order.orderNumber,
    });

    order.razorpayOrderId = rzpOrder.id;
    await order.save();

    await Payment.create({
      order: order._id,
      user: req.user._id,
      razorpayOrderId: rzpOrder.id,
      amount: finalAmount,
      currency: settings?.currencyCode || 'INR',
      method: paymentMethod || 'razorpay',
      status: 'created',
    });

    return sendSuccess(res, {
      mode: 'razorpay_live',
      razorpayKeyId: rzpConfig.keyId,
      razorpayOrderId: rzpOrder.id,
      orderDbId: order._id,
      orderNumber: order.orderNumber,
      amount: finalAmount,
      amountInPaise,
      currency: settings?.currencyCode || 'INR',
    });
  }

  // Signed Sandbox / Dev Gateway Order
  const simOrderId = `order_sim_${crypto.randomBytes(6).toString('hex')}`;
  const simPaymentId = `pay_sim_${crypto.randomBytes(6).toString('hex')}`;
  const simSignature = crypto
    .createHmac('sha256', rzpConfig.keySecret)
    .update(`${simOrderId}|${simPaymentId}`)
    .digest('hex');

  order.razorpayOrderId = simOrderId;
  await order.save();

  await Payment.create({
    order: order._id,
    user: req.user._id,
    razorpayOrderId: simOrderId,
    amount: finalAmount,
    currency: settings?.currencyCode || 'INR',
    method: paymentMethod || 'razorpay',
    status: 'created',
  });

  return sendSuccess(res, {
    mode: 'razorpay_test_simulator',
    razorpayOrderId: simOrderId,
    testPaymentId: simPaymentId,
    testSignature: simSignature,
    orderDbId: order._id,
    orderNumber: order.orderNumber,
    amount: finalAmount,
    amountInPaise,
    currency: settings?.currencyCode || 'INR',
  });
});

exports.verifyPaymentAndEnroll = asyncHandler(async (req, res) => {
  const {
    orderDbId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(400, 'Missing payment verification parameters.');
  }

  const order = await Order.findOne(
    orderDbId ? { _id: orderDbId } : { razorpayOrderId: razorpay_order_id }
  );
  if (!order) {
    throw new ApiError(404, 'Order record not found.');
  }

  // Idempotency guard: prevent duplicate processing if already verified
  if (order.paymentStatus === 'paid') {
    const existingCodes = await AccessCode.find({ order: order._id })
      .populate('course', 'title slug')
      .lean();
    return sendSuccess(
      res,
      {
        orderNumber: order.orderNumber,
        finalAmount: order.finalAmount,
        accessCodes: existingCodes.map((ac) => ({
          code: ac.code,
          courseTitle: ac.course?.title,
          courseSlug: ac.course?.slug,
          expiresAt: ac.expiresAt,
        })),
      },
      'Order already verified'
    );
  }

  if (order.razorpayOrderId !== razorpay_order_id) {
    throw new ApiError(400, 'Gateway order ID mismatch.');
  }

  const rzpConfig = await resolveRazorpayKeys();
  const expectedSig = crypto
    .createHmac('sha256', rzpConfig.keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expectedSig !== razorpay_signature) {
    order.paymentStatus = 'failed';
    await order.save();
    await Payment.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      { status: 'failed' }
    );
    throw new ApiError(400, 'Cryptographic payment signature verification failed.');
  }

  // Prevent duplicate payment ID reuse across orders
  const duplicatePayment = await Payment.findOne({
    razorpayPaymentId: razorpay_payment_id,
    status: 'captured',
  });
  if (duplicatePayment) {
    throw new ApiError(409, 'This payment transaction ID has already been processed.');
  }

  order.paymentStatus = 'paid';
  order.orderStatus = 'completed';
  order.razorpayPaymentId = razorpay_payment_id;
  order.paidAt = new Date();
  await order.save();

  await Payment.findOneAndUpdate(
    { razorpayOrderId: razorpay_order_id },
    {
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      status: 'captured',
    },
    { upsert: true }
  );

  const accessCodes = await fulfillPaidOrder(order);

  return sendSuccess(
    res,
    {
      orderDbId: order._id,
      orderNumber: order.orderNumber,
      finalAmount: order.finalAmount,
      accessCodes,
    },
    'Payment verified and course enrollment activated!'
  );
});

exports.getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .populate('items.course', 'title slug thumbnail')
    .sort({ createdAt: -1 })
    .lean();
  return sendSuccess(res, orders);
});

exports.getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    user: req.user._id,
  })
    .populate('items.course', 'title slug thumbnail')
    .lean();

  if (!order) throw new ApiError(404, 'Order not found');
  return sendSuccess(res, order);
});
