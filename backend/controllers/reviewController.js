const Review = require('../models/Review');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const createNotification = require('../utils/createNotification');

exports.submitReview = async (req, res) => {
  try {
    const { transactionId, listingId, rating, comment } = req.body;

    if (!transactionId || !listingId || !rating) {
      return res.status(400).json({
        success: false,
        message: 'Transaction ID, listing ID, and rating are required',
      });
    }

    const transaction = await Transaction.findById(transactionId);
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
    }

    if (transaction.status !== 'Sold') {
      return res.status(400).json({
        success: false,
        message: 'Can only review after item is sold',
      });
    }

    const isBuyer = transaction.buyer.toString() === req.user.id;
    const isSeller = transaction.seller.toString() === req.user.id;

    if (!isBuyer && !isSeller) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to perform this action',
      });
    }

    const existingReview = await Review.findOne({
      transaction: transactionId,
      reviewer: req.user.id,
    });
    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this transaction',
      });
    }

    const role = isBuyer ? 'buyer' : 'seller';
    const revieweeId = isBuyer ? transaction.seller : transaction.buyer;

    const review = new Review({
      transaction: transactionId,
      listing: listingId,
      reviewer: req.user.id,
      reviewee: revieweeId,
      role,
      rating: parseInt(rating),
      comment: comment || '',
    });

    await review.save();

    const reviews = await Review.find({ reviewee: revieweeId });
    const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    await User.findByIdAndUpdate(revieweeId, {
      trustScore: Math.round(avg * 10) / 10,
      totalReviews: reviews.length,
    });

    const reviewerUser = await User.findById(req.user.id);
    const reviewerName = reviewerUser ? reviewerUser.fullName : 'Someone';
    await createNotification(
      revieweeId,
      `${reviewerName} left you a review`,
      `/profile/me`
    );

    return res.status(201).json(review);
  } catch (error) {
    console.error('submitReview error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};

exports.getReviewsForUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const reviews = await Review.find({ reviewee: userId })
      .populate('reviewer', 'fullName branch year profilePicture')
      .sort({ createdAt: -1 });

    const mappedReviews = reviews.map((r) => {
      const rObj = r.toObject();
      if (rObj.reviewer) {
        rObj.reviewer.name = rObj.reviewer.fullName;
      }
      return rObj;
    });

    return res.status(200).json(mappedReviews);
  } catch (error) {
    console.error('getReviewsForUser error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};

exports.getMyReviewForTransaction = async (req, res) => {
  try {
    const { transactionId } = req.params;

    const review = await Review.findOne({
      transaction: transactionId,
      reviewer: req.user.id,
    });

    return res.status(200).json(review);
  } catch (error) {
    console.error('getMyReviewForTransaction error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};
