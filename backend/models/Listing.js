const mongoose = require('mongoose');

const ListingSchema = new mongoose.Schema({
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
  },
  price: {
    type: Number,
    required: true,
    min: [0, 'Price must be a positive number'],
  },
  category: {
    type: String,
    required: true,
    enum: ['Electronics', 'Books', 'Bicycles', 'Hostel Essentials', 'Clothing', 'Sports', 'Others'],
  },
  condition: {
    type: String,
    required: true,
    enum: ['New', 'Like New', 'Good', 'Fair'],
  },
  status: {
    type: String,
    required: true,
    enum: ['Available', 'Requested', 'Accepted', 'Sold'],
    default: 'Available',
  },
  image: {
    type: String,
    required: [true, 'An image is required for the listing'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Listing', ListingSchema);
