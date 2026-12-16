const express = require('express');
const courseController = require('../controllers/courseController');
const adminCatalogController = require('../controllers/adminCatalogController');
const { protectAdmin, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', courseController.listPublicCourses);
router.get('/search', courseController.liveSearchCourses);
router.get('/:slug', courseController.getCourseDetailBySlug);

// Admin REST aliases on /api/courses
router.post(
  '/',
  protectAdmin,
  authorizeRoles('admin', 'course_manager', 'editor'),
  adminCatalogController.adminCreateCourse
);
router.put(
  '/:id',
  protectAdmin,
  authorizeRoles('admin', 'course_manager', 'editor'),
  adminCatalogController.adminUpdateCourse
);
router.delete(
  '/:id',
  protectAdmin,
  authorizeRoles('admin', 'course_manager'),
  adminCatalogController.adminDeleteCourse
);

module.exports = router;
