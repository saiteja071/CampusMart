const { validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const Listing = require('../models/Listing');
const Transaction = require('../models/Transaction');
const cloudinary = require('../config/cloudinary');

const uploadToCloudinary = (fileBuffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'campusmart_listings' },
      (error, result) => (error ? reject(error) : resolve(result.secure_url))
    );
    stream.end(fileBuffer);
  });

const getPublicIdFromUrl = (url) => {
  try {
    const parts = url.split('/image/upload/');
    if (parts.length < 2) return null;
    const pathParts = parts[1].split('/');
    return pathParts.slice(1).join('/').split('.')[0];
  } catch (error) {
    console.error('Error parsing Cloudinary URL:', error);
    return null;
  }
};

const deleteFromCloudinary = (publicId) =>
  publicId
    ? new Promise((resolve, reject) =>
        cloudinary.uploader.destroy(publicId, (error, result) =>
          error ? reject(error) : resolve(result)
        )
      )
    : Promise.resolve();

const handleListingError = (error, res, context) => {
  if (error.kind === 'ObjectId')
    return res.status(400).json({ success: false, message: 'Invalid listing ID format' });
  console.error(`${context} error:`, error);
  return res.status(500).json({ success: false, message: 'Server error. Please try again later.' });
};

const SERVER_ERROR = { success: false, message: 'Server error. Please try again later.' };

exports.createListing = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, message: errors.array()[0].msg });

    if (!req.file)
      return res.status(400).json({ success: false, message: 'Please upload an image for the listing' });

    let imageUrl;
    try {
      imageUrl = await uploadToCloudinary(req.file.buffer);
    } catch (uploadErr) {
      console.error('Cloudinary upload error:', uploadErr);
      return res.status(500).json({ success: false, message: 'Failed to upload image to Cloudinary.' });
    }

    const { title, description, price, condition, category } = req.body;
    const listing = await new Listing({
      seller: req.user.id,
      title, description,
      price: parseFloat(price),
      condition, category,
      image: imageUrl,
      status: 'Available',
    }).save();

    return res.status(201).json({ success: true, message: 'Listing created successfully', data: listing });
  } catch (error) {
    console.error('createListing error:', error);
    return res.status(500).json(SERVER_ERROR);
  }
};

exports.getListings = async (req, res) => {
  try {
    const { search, category, condition, minPrice, maxPrice } = req.query;
    const query = { status: { $in: ['Available', 'Requested'] } };

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }
    if (category) query.category = category;
    if (condition) query.condition = condition;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    const listings = await Listing.find(query)
      .populate('seller', 'fullName branch year profilePicture trustScore totalReviews createdAt')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, message: 'Listings fetched successfully', data: listings });
  } catch (error) {
    console.error('getListings error:', error);
    return res.status(500).json(SERVER_ERROR);
  }
};

exports.getListingById = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id).populate(
      'seller', 'fullName branch year profilePicture trustScore totalReviews createdAt'
    );
    if (!listing)
      return res.status(404).json({ success: false, message: 'Listing not found' });

    let userId = null;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      try {
        userId = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET).id;
      } catch (_) {}
    }

    const populateFields = 'fullName branch year';
    let transaction = null;
    if (userId) {
      transaction = await Transaction.findOne({ listing: req.params.id, buyer: userId })
        .sort({ createdAt: -1 })
        .populate('buyer', populateFields)
        .populate('seller', populateFields);
    }
    if (!transaction) {
      transaction = await Transaction.findOne({ listing: req.params.id, status: { $ne: 'Declined' } })
        .populate('buyer', populateFields)
        .populate('seller', populateFields);
    }

    const listingObj = listing.toObject();
    listingObj.createdBy = { ...listingObj.seller, name: listingObj.seller?.fullName };

    const transactionObj = transaction
      ? {
          ...transaction.toObject(),
          buyer: transaction.buyer ? { ...transaction.buyer.toObject(), name: transaction.buyer.fullName } : null,
          seller: transaction.seller ? { ...transaction.seller.toObject(), name: transaction.seller.fullName } : null,
        }
      : null;

    return res.json({
      success: true,
      message: 'Listing details fetched successfully',
      data: listingObj,
      listing: listingObj,
      transaction: transactionObj,
    });
  } catch (error) {
    return handleListingError(error, res, 'getListingById');
  }
};

exports.editListing = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, message: errors.array()[0].msg });

    const listing = await Listing.findById(req.params.id);
    if (!listing)
      return res.status(404).json({ success: false, message: 'Listing not found' });
    if (listing.seller.toString() !== req.user.id)
      return res.status(403).json({ success: false, message: 'Not authorized to update this listing' });
    if (listing.status === 'Sold')
      return res.status(400).json({ success: false, message: 'Cannot edit a listing that has already been sold' });

    if (req.file) {
      try {
        const newImageUrl = await uploadToCloudinary(req.file.buffer);
        await deleteFromCloudinary(getPublicIdFromUrl(listing.image));
        listing.image = newImageUrl;
      } catch (uploadErr) {
        console.error('Cloudinary upload error during listing update:', uploadErr);
        return res.status(500).json({ success: false, message: 'Failed to upload new image to Cloudinary.' });
      }
    }

    const { title, description, price, condition, category, status } = req.body;
    if (title) listing.title = title;
    if (description) listing.description = description;
    if (price) listing.price = parseFloat(price);
    if (condition) listing.condition = condition;
    if (category) listing.category = category;
    if (status) listing.status = status;

    await listing.save();
    return res.status(200).json({ success: true, message: 'Listing updated successfully', data: listing });
  } catch (error) {
    return handleListingError(error, res, 'editListing');
  }
};

exports.deleteListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing)
      return res.status(404).json({ success: false, message: 'Listing not found' });
    if (listing.seller.toString() !== req.user.id)
      return res.status(403).json({ success: false, message: 'Not authorized to delete this listing' });
    if (listing.status === 'Sold')
      return res.status(400).json({ success: false, message: 'Cannot delete a listing that has already been sold' });

    if (listing.image) {
      const publicId = getPublicIdFromUrl(listing.image);
      if (publicId) {
        try {
          await deleteFromCloudinary(publicId);
        } catch (cloudinaryErr) {
          console.error(`Failed to delete image ${publicId} from Cloudinary:`, cloudinaryErr);
        }
      }
    }

    await Transaction.deleteMany({ listing: listing._id });
    await listing.deleteOne();

    return res.status(200).json({ success: true, message: 'Listing deleted successfully' });
  } catch (error) {
    return handleListingError(error, res, 'deleteListing');
  }
};

exports.getMyListings = async (req, res) => {
  try {
    const listings = await Listing.find({ seller: req.user.id })
      .populate('seller', 'fullName branch year profilePicture trustScore totalReviews createdAt')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, message: 'My listings fetched successfully', data: listings });
  } catch (error) {
    console.error('getMyListings error:', error);
    return res.status(500).json(SERVER_ERROR);
  }
};