const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const authMiddleware = require('../middlewares/authMiddleware');

router.use(authMiddleware);

router.post('/', reviewController.submitReview);
router.get('/user/:userId', reviewController.getReviewsForUser);
router.get('/my/:transactionId', reviewController.getMyReviewForTransaction);

module.exports = router;
