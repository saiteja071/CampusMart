const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const OTP = require('../models/OTP');
const sendOTP = require('../utils/sendOTP');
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

exports.register = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }

    const { fullName, email, password, branch, year } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let profilePictureUrl = '';
    if (req.file) {
      try {
        profilePictureUrl = await uploadToCloudinary(req.file.buffer);
      } catch (uploadErr) {
        console.error('Cloudinary upload error during registration:', uploadErr);
        return res.status(500).json({
          success: false,
          message: 'Failed to upload profile picture.',
        });
      }
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    await OTP.deleteMany({ email });

    const tempReg = new OTP({
      email,
      otp: otpCode,
      fullName,
      password: hashedPassword,
      branch,
      year,
      profilePicture: profilePictureUrl,
    });

    await tempReg.save();

    try {
      await sendOTP(email, otpCode);
    } catch (mailErr) {
      console.error('Nodemailer send error:', mailErr);
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP email. Please try again.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'OTP sent to your email',
    });
  } catch (error) {
    console.error('Register controller error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};

exports.verifyOTP = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }

    const { email, otp } = req.body;

    const otpRecord = await OTP.findOne({ email });
    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired or invalid',
      });
    }

    if (otpRecord.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP',
      });
    }

    const newUser = new User({
      fullName: otpRecord.fullName,
      email: otpRecord.email,
      password: otpRecord.password,
      branch: otpRecord.branch,
      year: otpRecord.year,
      profilePicture: otpRecord.profilePicture,
      isVerified: true,
    });

    await newUser.save();

    await OTP.deleteMany({ email });

    const token = jwt.sign(
      { id: newUser._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const userResponse = {
      _id: newUser._id,
      fullName: newUser.fullName,
      email: newUser.email,
      branch: newUser.branch,
      year: newUser.year,
      profilePicture: newUser.profilePicture,
      isVerified: newUser.isVerified,
      trustScore: newUser.trustScore,
      totalReviews: newUser.totalReviews,
      createdAt: newUser.createdAt,
    };

    return res.status(200).json({
      success: true,
      message: 'Email verified and account registered successfully',
      data: {
        token,
        user: userResponse,
      },
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};

exports.resendOTP = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }

    const { email } = req.body;

    const existingOTP = await OTP.findOne({ email });
    if (existingOTP) {
      await OTP.deleteOne({ _id: existingOTP._id });
    }

    const newOtpCode = Math.floor(100000 + Math.random() * 900000).toString();

    const newOTP = new OTP({
      email,
      otp: newOtpCode,
      fullName: existingOTP.fullName,
      password: existingOTP.password,
      branch: existingOTP.branch,
      year: existingOTP.year,
      profilePicture: existingOTP.profilePicture,
    });

    await newOTP.save();

    try {
      await sendOTP(email, newOtpCode);
    } catch (mailErr) {
      console.error('Nodemailer resend error:', mailErr);
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP email. Please try again.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'New OTP sent',
    });
  } catch (error) {
    console.error('Resend OTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};

exports.login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !user.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (!user.isVerified) {
      return res.status(400).json({
        success: false,
        message: 'Please verify your email first',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const userResponse = {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      branch: user.branch,
      year: user.year,
      profilePicture: user.profilePicture,
      isVerified: user.isVerified,
      trustScore: user.trustScore,
      totalReviews: user.totalReviews,
      createdAt: user.createdAt,
    };

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: userResponse,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
};
