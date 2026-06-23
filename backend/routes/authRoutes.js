const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const uploadMiddleware = require('../middlewares/uploadMiddleware');

const router = express.Router();

const registerValidation = [
    body('fullName')
        .trim()
        .notEmpty()
        .withMessage('Full Name is required'),
    body('email')
        .isEmail()
        .withMessage('Please provide a valid email address')
        .custom((value) => {
            if (!value.endsWith('@student.nitw.ac.in')) {
                throw new Error('Only NIT Warangal student email IDs are allowed');
            }
            return true;
        }),
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long'),
    body('branch')
        .trim()
        .notEmpty()
        .withMessage('Branch is required'),
    body('year')
        .isIn(['1st', '2nd', '3rd', '4th'])
        .withMessage('Year must be 1st, 2nd, 3rd, or 4th'),
];

const verifyOTPValidation = [
    body('email')
        .isEmail()
        .withMessage('Please provide a valid email address'),
    body('otp')
        .isLength({ min: 6, max: 6 })
        .withMessage('OTP must be exactly 6 digits')
        .isNumeric()
        .withMessage('OTP must be exactly 6 digits'),
];

const resendOTPValidation = [
    body('email')
        .isEmail()
        .withMessage('Please provide a valid email address'),
];

const loginValidation = [
    body('email')
        .isEmail()
        .withMessage('Please provide a valid email address')
        .custom((value) => {
            if (!value.endsWith('@student.nitw.ac.in')) {
                throw new Error('Only NIT Warangal student email IDs are allowed');
            }
            return true;
        }),
    body('password')
        .notEmpty()
        .withMessage('Password is required'),
];

router.post('/register', uploadMiddleware, registerValidation, authController.register);
router.post('/verify-otp', verifyOTPValidation, authController.verifyOTP);
router.post('/resend-otp', resendOTPValidation, authController.resendOTP);
router.post('/login', loginValidation, authController.login);

module.exports = router;
