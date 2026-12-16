const express = require('express');
const rateLimit = require('express-rate-limit');
const adminAuthController = require('../controllers/adminAuthController');
const adminDashboardController = require('../controllers/adminDashboardController');
const adminCatalogController = require('../controllers/adminCatalogController');
const adminOperationsController = require('../controllers/adminOperationsController');
const adminCmsSettingsController = require('../controllers/adminCmsSettingsController');
const adminAppearanceController = require('../controllers/adminAppearanceController');
const adminSeoBlogSystemController = require('../controllers/adminSeoBlogSystemController');
const { protectAdmin, authorizeRoles } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: { success: false, message: 'Too many admin login attempts. Please wait 15 minutes.' },
});

// Admin Authentication & 2FA / Login Security Hub
router.post('/auth/login', adminLoginLimiter, adminAuthController.adminLogin);
router.post(
  '/auth/recover/request-otp',
  adminLoginLimiter,
  adminAuthController.requestCredentialResetOtp
);
router.post(
  '/auth/recover/reset-credentials',
  adminLoginLimiter,
  adminAuthController.resetCredentialsWithOtp
);
router.post('/auth/logout', protectAdmin, adminAuthController.adminLogout);
router.get('/auth/me', protectAdmin, adminAuthController.getAdminProfile);
router.get('/auth/security-settings', protectAdmin, adminAuthController.getLoginSecuritySettings);
router.put(
  '/auth/security-settings',
  protectAdmin,
  adminAuthController.updateLoginSecuritySettings
);
router.post(
  '/auth/security-settings/test-otp',
  protectAdmin,
  adminAuthController.sendTestTwoFactorOtp
);
router.post(
  '/auth/first-password-change',
  protectAdmin,
  adminAuthController.completeFirstLoginPasswordChange
);
router.post('/auth/2fa/setup', protectAdmin, adminAuthController.initiateTwoFactorSetup);
router.post(
  '/auth/2fa/verify-enable',
  protectAdmin,
  adminAuthController.verifyAndEnableTwoFactor
);
router.post('/auth/2fa/disable', protectAdmin, adminAuthController.disableTwoFactor);

// All routes below require Admin JWT
router.use(protectAdmin);

// Dashboard Analytics & Global Search & Notifications & System Health
router.get('/dashboard', adminDashboardController.getDashboardOverview);
router.get('/search', adminSeoBlogSystemController.globalAdminSearch);
router.get('/notifications', adminSeoBlogSystemController.listAdminNotifications);
router.post('/notifications/read-all', adminSeoBlogSystemController.markNotificationsRead);
router.get('/system/health', adminSeoBlogSystemController.getSystemHealth);
router.get(
  '/system/backup',
  authorizeRoles('admin'),
  adminSeoBlogSystemController.exportDatabaseBackup
);

// Own Admin Profile, Password & Session Management
router.put('/profile', adminSeoBlogSystemController.updateOwnAdminProfile);
router.put('/profile/password', adminSeoBlogSystemController.changeOwnAdminPassword);
router.post('/profile/revoke-sessions', adminSeoBlogSystemController.revokeOtherAdminSessions);

// Global Contact, WhatsApp & SMTP App Password Hub
router.get('/contact-smtp', adminSeoBlogSystemController.getContactAndSmtpHub);
router.put(
  '/contact-smtp',
  authorizeRoles('admin', 'editor'),
  adminSeoBlogSystemController.updateContactAndSmtpHub
);
router.post('/contact-smtp/test-email', adminSeoBlogSystemController.sendTestSmtpEmail);

// 3. Header Builder
router.get('/header', adminAppearanceController.getHeaderSettings);
router.put(
  '/header',
  authorizeRoles('admin', 'editor'),
  adminAppearanceController.saveHeaderDraft
);
router.post(
  '/header/publish',
  authorizeRoles('admin', 'editor'),
  adminAppearanceController.publishHeaderSettings
);
router.post(
  '/header/reset',
  authorizeRoles('admin'),
  adminAppearanceController.resetHeaderSettings
);

// 4. Footer Builder
router.get('/footer', adminAppearanceController.getFooterSettings);
router.put(
  '/footer',
  authorizeRoles('admin', 'editor'),
  adminAppearanceController.saveFooterDraft
);
router.post(
  '/footer/publish',
  authorizeRoles('admin', 'editor'),
  adminAppearanceController.publishFooterSettings
);
router.post(
  '/footer/reset',
  authorizeRoles('admin'),
  adminAppearanceController.resetFooterSettings
);

// 4.5. Marquee Builder
router.get('/marquee', adminAppearanceController.getMarqueeSettings);
router.put(
  '/marquee',
  authorizeRoles('admin', 'editor'),
  adminAppearanceController.saveMarqueeDraft
);
router.post(
  '/marquee/publish',
  authorizeRoles('admin', 'editor'),
  adminAppearanceController.publishMarqueeSettings
);
router.post(
  '/marquee/reset',
  authorizeRoles('admin'),
  adminAppearanceController.resetMarqueeSettings
);

// 11. Menus Manager
router.get('/menus', adminAppearanceController.listMenus);
router.post('/menus', authorizeRoles('admin', 'editor'), adminAppearanceController.createMenu);
router.put('/menus/:id', authorizeRoles('admin', 'editor'), adminAppearanceController.updateMenu);
router.delete('/menus/:id', authorizeRoles('admin'), adminAppearanceController.deleteMenu);

// 6. Theme Customizer
router.get('/theme', adminAppearanceController.getThemeSettings);
router.put('/theme', authorizeRoles('admin', 'editor'), adminAppearanceController.saveThemeDraft);
router.post(
  '/theme/publish',
  authorizeRoles('admin', 'editor'),
  adminAppearanceController.publishThemeSettings
);
router.post('/theme/reset', authorizeRoles('admin'), adminAppearanceController.resetThemeSettings);

// 5. Global Typography Manager
router.get('/typography', adminAppearanceController.getTypographySettings);
router.put(
  '/typography',
  authorizeRoles('admin', 'editor'),
  adminAppearanceController.saveTypographyDraft
);
router.post(
  '/typography/publish',
  authorizeRoles('admin', 'editor'),
  adminAppearanceController.publishTypographySettings
);
router.post(
  '/typography/reset',
  authorizeRoles('admin'),
  adminAppearanceController.resetTypographySettings
);
router.post(
  '/typography/upload-font',
  authorizeRoles('admin', 'editor'),
  upload.single('file'),
  adminAppearanceController.uploadCustomFont
);

// 9. SEO Management
router.get('/seo', adminSeoBlogSystemController.getSeoSettings);
router.put('/seo', authorizeRoles('admin', 'editor'), adminSeoBlogSystemController.updateSeoSettings);
router.post(
  '/seo/scan-links',
  authorizeRoles('admin', 'editor'),
  adminSeoBlogSystemController.scanSeoAndBrokenLinks
);

// 16. Blog CMS
router.get('/blogs', adminSeoBlogSystemController.adminListBlogs);
router.post(
  '/blogs',
  authorizeRoles('admin', 'editor'),
  adminSeoBlogSystemController.adminCreateBlog
);
router.put(
  '/blogs/:id',
  authorizeRoles('admin', 'editor'),
  adminSeoBlogSystemController.adminUpdateBlog
);
router.delete(
  '/blogs/:id',
  authorizeRoles('admin', 'editor'),
  adminSeoBlogSystemController.adminDeleteBlog
);

// 19. Roles & Granular Permissions
router.get('/roles', authorizeRoles('admin'), adminSeoBlogSystemController.listRoles);
router.put(
  '/roles/:id',
  authorizeRoles('super_admin'),
  adminSeoBlogSystemController.updateRolePermissions
);

// 8. Courses & LMS
router.get('/courses', adminCatalogController.adminListCourses);
router.get('/courses/:id', adminCatalogController.adminGetCourseById);
router.post(
  '/courses',
  authorizeRoles('admin', 'course_manager', 'editor'),
  adminCatalogController.adminCreateCourse
);
router.put(
  '/courses/:id',
  authorizeRoles('admin', 'course_manager', 'editor'),
  adminCatalogController.adminUpdateCourse
);
router.post(
  '/courses/:id/duplicate',
  authorizeRoles('admin', 'course_manager'),
  adminCatalogController.adminDuplicateCourse
);
router.delete(
  '/courses/:id',
  authorizeRoles('admin', 'course_manager'),
  adminCatalogController.adminDeleteCourse
);

// Categories
router.get('/categories', adminCatalogController.adminListCategories);
router.post(
  '/categories',
  authorizeRoles('admin', 'course_manager', 'editor'),
  adminCatalogController.adminCreateCategory
);
router.put(
  '/categories/:id',
  authorizeRoles('admin', 'course_manager', 'editor'),
  adminCatalogController.adminUpdateCategory
);
router.delete(
  '/categories/:id',
  authorizeRoles('admin', 'course_manager'),
  adminCatalogController.adminDeleteCategory
);

// Coupons
router.get('/coupons', adminCatalogController.adminListCoupons);
router.post(
  '/coupons',
  authorizeRoles('admin', 'course_manager', 'order_manager'),
  adminCatalogController.adminCreateCoupon
);
router.put(
  '/coupons/:id',
  authorizeRoles('admin', 'course_manager', 'order_manager'),
  adminCatalogController.adminUpdateCoupon
);
router.delete(
  '/coupons/:id',
  authorizeRoles('admin', 'course_manager'),
  adminCatalogController.adminDeleteCoupon
);

// Course Offers
router.get('/offers', adminCatalogController.adminListOffers);
router.post(
  '/offers',
  authorizeRoles('admin', 'course_manager', 'editor'),
  adminCatalogController.adminCreateOffer
);
router.put(
  '/offers/:id',
  authorizeRoles('admin', 'course_manager', 'editor'),
  adminCatalogController.adminUpdateOffer
);
router.delete(
  '/offers/:id',
  authorizeRoles('admin', 'course_manager'),
  adminCatalogController.adminDeleteOffer
);

// Students
router.get('/students', adminOperationsController.adminListStudents);
router.get('/students/:id', adminOperationsController.adminGetStudentDetail);
router.post('/students', authorizeRoles('admin'), adminOperationsController.adminCreateStudent);
router.put('/students/:id', authorizeRoles('admin'), adminOperationsController.adminUpdateStudent);
router.delete('/students/:id', authorizeRoles('admin'), adminOperationsController.adminDeleteStudent);
router.post(
  '/students/enroll',
  authorizeRoles('admin', 'course_manager', 'order_manager'),
  adminOperationsController.adminManualEnrollStudent
);
router.put(
  '/enrollments/:enrollmentId',
  authorizeRoles('admin', 'course_manager', 'order_manager'),
  adminOperationsController.adminModifyEnrollment
);

// Orders
router.get('/orders', adminOperationsController.adminListOrders);
router.get('/orders/export/csv', adminOperationsController.adminExportOrdersCsv);
router.get('/orders/:id', adminOperationsController.adminGetOrderDetail);
router.put(
  '/orders/:id',
  authorizeRoles('admin', 'order_manager'),
  adminOperationsController.adminUpdateOrderOrRefund
);

// Access Codes
router.get('/access-codes', adminOperationsController.adminListAccessCodes);
router.post(
  '/access-codes/generate',
  authorizeRoles('admin', 'course_manager', 'order_manager'),
  adminOperationsController.adminGenerateAccessCodes
);
router.put(
  '/access-codes/:id',
  authorizeRoles('admin', 'course_manager', 'order_manager'),
  adminOperationsController.adminUpdateAccessCode
);

// Enquiries CRM
router.get('/enquiries', adminOperationsController.adminListEnquiries);
router.get('/enquiries/export/csv', adminOperationsController.adminExportEnquiriesCsv);
router.put('/enquiries/:id', adminOperationsController.adminUpdateEnquiry);
router.delete(
  '/enquiries/:id',
  authorizeRoles('admin'),
  adminOperationsController.adminDeleteEnquiry
);

// Website Settings
router.get('/settings', adminCmsSettingsController.adminGetSettings);
router.put(
  '/settings',
  authorizeRoles('admin', 'editor'),
  adminCmsSettingsController.adminUpdateSettings
);

// 7. Page Builder CMS
router.get('/pages', adminCmsSettingsController.adminListPages);
router.post('/pages', authorizeRoles('admin', 'editor'), adminCmsSettingsController.adminCreatePage);
router.get('/pages/:slug', adminCmsSettingsController.adminGetPage);
router.put(
  '/pages/:slug',
  authorizeRoles('admin', 'editor'),
  adminCmsSettingsController.adminUpsertPage
);
router.post(
  '/pages/:slug/duplicate',
  authorizeRoles('admin', 'editor'),
  adminCmsSettingsController.adminDuplicatePage
);
router.delete(
  '/pages/:slug',
  authorizeRoles('admin', 'editor'),
  adminCmsSettingsController.adminDeletePage
);

// 10. Media Library (single + multi-file upload + metadata rename/altText)
router.get('/media', adminCmsSettingsController.adminListMedia);
router.post('/media/upload', upload.single('file'), adminCmsSettingsController.adminUploadMedia);
router.post(
  '/media/upload-multiple',
  upload.array('files', 15),
  adminCmsSettingsController.adminUploadMedia
);
router.patch('/media/:id', adminCmsSettingsController.adminUpdateMediaMeta);
router.put('/media/:id', upload.single('file'), adminCmsSettingsController.adminReplaceMedia);
router.delete(
  '/media/:id',
  authorizeRoles('admin', 'editor', 'course_manager'),
  adminCmsSettingsController.adminDeleteMedia
);

// Testimonials, FAQs & Email Templates
router.get('/testimonials', adminCmsSettingsController.adminListTestimonials);
router.post(
  '/testimonials',
  authorizeRoles('admin', 'editor'),
  adminCmsSettingsController.adminCreateTestimonial
);
router.put(
  '/testimonials/:id',
  authorizeRoles('admin', 'editor'),
  adminCmsSettingsController.adminUpdateTestimonial
);
router.delete(
  '/testimonials/:id',
  authorizeRoles('admin', 'editor'),
  adminCmsSettingsController.adminDeleteTestimonial
);

router.get('/faqs', adminCmsSettingsController.adminListFaqs);
router.post('/faqs', authorizeRoles('admin', 'editor'), adminCmsSettingsController.adminCreateFaq);
router.put(
  '/faqs/reorder',
  authorizeRoles('admin', 'editor'),
  adminCmsSettingsController.adminReorderFaqs
);
router.put(
  '/faqs/:id',
  authorizeRoles('admin', 'editor'),
  adminCmsSettingsController.adminUpdateFaq
);
router.delete(
  '/faqs/:id',
  authorizeRoles('admin', 'editor'),
  adminCmsSettingsController.adminDeleteFaq
);

router.get('/email-templates', adminCmsSettingsController.adminListEmailTemplates);
router.put(
  '/email-templates/:id',
  authorizeRoles('admin', 'editor'),
  adminCmsSettingsController.adminUpdateEmailTemplate
);

// Staff & Audit Logs
router.get('/staff', authorizeRoles('admin'), adminCmsSettingsController.adminListStaff);
router.post('/staff', authorizeRoles('super_admin'), adminCmsSettingsController.adminCreateStaff);
router.put('/staff/:id', authorizeRoles('super_admin'), adminCmsSettingsController.adminUpdateStaff);
router.get('/audit-logs', authorizeRoles('admin'), adminCmsSettingsController.adminListAuditLogs);

module.exports = router;
