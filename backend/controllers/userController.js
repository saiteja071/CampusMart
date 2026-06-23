const { validationResult } = require('express-validator');
const User = require('../models/User');
const cloudinary = require('../config/cloudinary');

const uploadToCloudinary = (fileBuffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'campusmart_profiles' },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    stream.end(fileBuffer);
  });
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.user.id, isActive: true }).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile fetched successfully',
      data: user,
    });
  } catch (error) {
    console.error('getMe error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};

exports.getPublicUser = async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.id, isActive: true })
      .select('fullName email branch year profilePicture trustScore totalReviews createdAt');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Public profile fetched successfully',
      data: user,
    });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format',
      });
    }
    console.error('getPublicUser error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }

    const { fullName, branch, year, profilePicture } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (fullName) user.fullName = fullName;
    if (branch) user.branch = branch;
    if (year) user.year = year;
    if (profilePicture !== undefined) user.profilePicture = profilePicture;

    await user.save();

    const updatedUser = await User.findById(req.user.id).select('-password');

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedUser,
    });
  } catch (error) {
    console.error('updateProfile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};

exports.uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an image file to upload.',
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    let profilePictureUrl = '';
    try {
      profilePictureUrl = await uploadToCloudinary(req.file.buffer);
    } catch (uploadErr) {
      console.error('Cloudinary upload error in controller:', uploadErr);
      return res.status(500).json({
        success: false,
        message: 'Failed to upload image to Cloudinary.',
      });
    }

    user.profilePicture = profilePictureUrl;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile picture uploaded successfully',
      data: {
        profilePicture: profilePictureUrl,
      },
    });
  } catch (error) {
    console.error('uploadProfilePicture error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};

exports.deleteAccount = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    user.isActive = false;
    user.email = `deleted_${Date.now()}_${user.email}`;
    await user.save();

    const Listing = require('../models/Listing');
    const Transaction = require('../models/Transaction');

    const sellerListings = await Listing.find({ seller: req.user.id });
    for (const listing of sellerListings) {
      if (listing.status !== 'Sold') {

        await Transaction.deleteMany({ listing: listing._id });

        await listing.deleteOne();
      }
    }

    const buyerTransactions = await Transaction.find({ buyer: req.user.id });
    for (const tx of buyerTransactions) {
      if (tx.status !== 'Sold') {

        await Listing.findByIdAndUpdate(tx.listing, { status: 'Available' });

        await Transaction.deleteMany({ listing: tx.listing, status: 'Declined' });

        await tx.deleteOne();
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Account deleted successfully',
    });
  } catch (error) {
    console.error('deleteAccount error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};
