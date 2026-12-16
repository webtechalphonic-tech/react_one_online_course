const express = require('express');
const publicController = require('../controllers/publicController');

const router = express.Router();

router.get('/settings', publicController.getPublicSettings);
router.get('/cms-config', publicController.getPublicCmsConfig);
router.get('/home-data', publicController.getHomepageAggregate);
router.get('/offers', publicController.getPublicOffersAndCoupons);
router.get('/pages/:slug', publicController.getPublicPageBySlug);
router.get('/faqs', publicController.getPublicFaqs);
router.get('/testimonials', publicController.getPublicTestimonials);
router.get('/blogs', publicController.getPublicBlogs);
router.get('/blogs/:slug', publicController.getPublicBlogBySlug);
router.post('/newsletter', publicController.subscribeNewsletter);

module.exports = router;
