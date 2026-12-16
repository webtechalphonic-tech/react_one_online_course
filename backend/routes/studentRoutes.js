const express = require('express');
const studentController = require('../controllers/studentController');
const { protectStudent } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Token-verified video stream route (can be requested by HTML5 <video> element directly via signed token)
router.get('/video-file', studentController.serveSignedVideoFile);

router.use(protectStudent);
router.get('/dashboard', studentController.getStudentDashboard);
router.get('/courses', studentController.getStudentCourses);
router.get('/access-codes', studentController.getStudentAccessCodes);
router.post('/redeem-code', studentController.redeemAccessCode);
router.get('/progress', studentController.getStudentLearningProgress);
router.post('/progress/toggle', studentController.toggleLessonProgress);
router.post('/notes', studentController.saveLessonNote);
router.get('/learn/:slug', studentController.getCourseClassroom);
router.get('/learn/:slug/stream/:lessonId', studentController.getSignedLessonVideo);
router.put('/profile', studentController.updateStudentProfile);
router.put('/change-password', studentController.changeStudentPassword);
router.post('/upload-avatar', upload.single('file'), studentController.uploadStudentAvatar);

module.exports = router;
