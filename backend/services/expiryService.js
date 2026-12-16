const Enrollment = require('../models/Enrollment');
const AccessCode = require('../models/AccessCode');
const Notification = require('../models/Notification');
const { sendTemplatedEmail } = require('./emailService');

/**
 * Synchronizes expired enrollments & access codes, blocks expired course access,
 * and sends upcoming expiry reminder emails (within 7 days of expiry).
 */
async function syncCourseExpiries(specificUserId = null) {
  const now = new Date();
  const filter = {
    status: 'active',
    expiresAt: { $ne: null, $lte: now },
  };
  if (specificUserId) {
    filter.user = specificUserId;
  }

  const newlyExpired = await Enrollment.find(filter).populate('course', 'title').populate('user', 'name email');
  for (const enr of newlyExpired) {
    enr.status = 'expired';
    await enr.save();

    if (enr.accessCode) {
      await AccessCode.findByIdAndUpdate(enr.accessCode, { status: 'expired' });
    }

    if (enr.user) {
      await Notification.create({
        recipientType: 'user',
        recipientUser: enr.user._id,
        title: 'Course Access Expired',
        message: `Your access period for "${enr.course?.title || 'Course'}" has ended.`,
        type: 'expiry',
        link: '/dashboard/expired-courses',
      });
    }
  }

  // Upcoming expiry reminders (within 7 days)
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const reminderFilter = {
    status: 'active',
    expiryReminderSent: false,
    expiresAt: { $gt: now, $lte: sevenDaysFromNow },
  };
  if (specificUserId) reminderFilter.user = specificUserId;

  const dueReminders = await Enrollment.find(reminderFilter)
    .populate('course', 'title')
    .populate('user', 'name email');

  for (const enr of dueReminders) {
    enr.expiryReminderSent = true;
    await enr.save();
    if (enr.user?.email) {
      await sendTemplatedEmail({
        to: enr.user.email,
        templateSlug: 'course-expiry-reminder',
        variables: {
          name: enr.user.name,
          courseName: enr.course?.title || 'Your Course',
          expiryDate: enr.expiresAt ? enr.expiresAt.toDateString() : '',
        },
        fallbackSubject: 'Reminder: Your course "{{courseName}}" expires soon',
        fallbackHtml:
          '<p>Hi {{name}},</p><p>Your access to <strong>{{courseName}}</strong> expires on {{expiryDate}}. Complete your remaining lessons or contact support to extend validity.</p>',
      });
    }
  }
}

module.exports = { syncCourseExpiries };
