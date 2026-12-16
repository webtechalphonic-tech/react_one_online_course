const express = require('express');
const enquiryController = require('../controllers/enquiryController');
const { validateBody } = require('../middleware/validateMiddleware');
const { enquirySchema } = require('../validators/schemas');

const router = express.Router();

router.post('/', validateBody(enquirySchema), enquiryController.submitEnquiry);

module.exports = router;
