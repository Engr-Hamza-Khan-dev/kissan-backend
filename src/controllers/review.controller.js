const Review = require('../models/Review');
const Product = require('../models/Product');

exports.getProductReviews = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const reviews = await Review.find({ productId, isApproved: true })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      reviews
    });
  } catch (error) {
    next(error);
  }
};

exports.createProductReview = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { authorName, authorEmail, rating, comment } = req.body;

    if (!authorName || !comment || !rating) {
      return res.status(400).json({ error: 'Name, rating, and comment are required' });
    }

    const numericRating = Number(rating);
    if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const review = await Review.create({
      productId,
      authorName: authorName.trim(),
      authorEmail: authorEmail ? authorEmail.trim() : '',
      rating: numericRating,
      comment: comment.trim()
    });

    // Update product average rating
    const approvedReviews = await Review.find({ productId, isApproved: true });
    const avgRating =
      approvedReviews.reduce((sum, r) => sum + r.rating, 0) / approvedReviews.length;

    await Product.findByIdAndUpdate(productId, {
      rating: Math.round(avgRating * 10) / 10
    });

    res.status(201).json({
      success: true,
      review
    });
  } catch (error) {
    next(error);
  }
};

exports.getAllReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find()
      .populate('productId', 'name')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      reviews
    });
  } catch (error) {
    next(error);
  }
};

exports.updateReviewStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isApproved } = req.body;
    const review = await Review.findByIdAndUpdate(
      id,
      { isApproved: Boolean(isApproved) },
      { new: true }
    );
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    res.json({ success: true, review });
  } catch (error) {
    next(error);
  }
};

exports.deleteReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const review = await Review.findByIdAndDelete(id);
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    res.json({ success: true, message: 'Review deleted' });
  } catch (error) {
    next(error);
  }
};
