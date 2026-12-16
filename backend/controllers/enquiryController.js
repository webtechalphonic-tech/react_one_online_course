const Enquiry = require('../models/Enquiry');
const Notification = require('../models/Notification');
const WebsiteSettings = require('../models/WebsiteSettings');
const { sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { generateUniqueEnquiryId } = require('../services/accessCodeService');
const { sendTemplatedEmail } = require('../services/emailService');

exports.submitEnquiry = asyncHandler(async (req, res) => {
  const { name, email, phone, courseId, courseName, message, source } = req.validatedBody;
  const enquiryId = await generateUniqueEnquiryId();

  const enquiry = await Enquiry.create({
    enquiryId,
    name,
    email: email.toLowerCase(),
    phone,
    course: courseId || null,
    courseName,
    message,
    source: source || 'course_page',
    status: 'New',
  });

  await Notification.create({
    recipientType: 'admin',
    title: `New Enquiry (${enquiryId})`,
    message: `${name} asked about "${courseName}"`,
    type: 'enquiry',
    link: '/admin/enquiries',
  });

  // 1. Send confirmation email to visitor
  await sendTemplatedEmail({
    to: enquiry.email,
    templateSlug: 'enquiry-confirmation',
    variables: {
      name: enquiry.name,
      enquiryId: enquiry.enquiryId,
      courseName: enquiry.courseName,
    },
    fallbackSubject: 'We received your enquiry ({{enquiryId}}) — EduPro Academy',
    fallbackHtml:
      '<p>Hello {{name}},</p><p>Thank you for your interest in <strong>{{courseName}}</strong>. Your reference ID is <strong>{{enquiryId}}</strong>. Our academic counselor will get back to you shortly.</p>',
  });

  // 2. Send notification email to admin
  const settings = await WebsiteSettings.findOne().select('contactEmail').lean();
  const adminEmail =
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    settings?.contactEmail ||
    'admin@eduproacademy.com';

  await sendTemplatedEmail({
    to: adminEmail,
    templateSlug: 'admin-enquiry-alert',
    variables: {
      enquiryId: enquiry.enquiryId,
      name: enquiry.name,
      email: enquiry.email,
      phone: enquiry.phone,
      courseName: enquiry.courseName,
      message: enquiry.message,
    },
    fallbackSubject: 'New Course Enquiry {{enquiryId}}: {{courseName}}',
    fallbackHtml:
      '<h3>New Course Enquiry ({{enquiryId}})</h3><p><strong>Name:</strong> {{name}}<br/><strong>Email:</strong> {{email}}<br/><strong>Phone:</strong> {{phone}}<br/><strong>Course:</strong> {{courseName}}<br/><strong>Message:</strong> {{message}}</p>',
  });

  return sendSuccess(res, enquiry, 'Enquiry submitted', 201);
});
