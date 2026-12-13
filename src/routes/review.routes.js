const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/review.controller');
const { authMiddleware } = require('../middleware/auth');

router.get('/product/:productId', reviewController.getProductReviews);
router.post('/product/:productId', reviewController.createProductReview);

// Admin routes
router.get('/', authMiddleware, reviewController.getAllReviews);
router.patch('/:id', authMiddleware, reviewController.updateReviewStatus);
router.delete('/:id', authMiddleware, reviewController.deleteReview);

module.exports = router;
