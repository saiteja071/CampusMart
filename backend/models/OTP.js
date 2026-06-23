const mongoose = require('mongoose');

const OTPSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
  },
  otp: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 600,
  },

  fullName: {
    type: String,
  },
  password: {
    type: String,
  },
  branch: {
    type: String,
  },
  year: {
    type: String,
    enum: ['1st', '2nd', '3rd', '4th'],
  },
  profilePicture: {

    type: String,
    default: '',
  },
});

module.exports = mongoose.model('OTP', OTPSchema);
