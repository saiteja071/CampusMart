const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const authMiddleware = require('../middlewares/authMiddleware');
const uploadMiddleware = require('../middlewares/uploadMiddleware');

const router = express.Router();

const updateValidation = [
    body('fullName')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Full Name cannot be empty'),
    body('branch')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Branch cannot be empty'),
    body('year')
        .optional()
        .isIn(['1st', '2nd', '3rd', '4th'])
        .withMessage('Year must be 1st, 2nd, 3rd, or 4th'),
];

router.get('/me', authMiddleware, userController.getMe);
router.get('/:id', authMiddleware, userController.getPublicUser);
router.put('/me', authMiddleware, updateValidation, userController.updateProfile);
router.post('/me/upload-picture', authMiddleware, uploadMiddleware, userController.uploadProfilePicture);
router.delete('/me', authMiddleware, userController.deleteAccount);

module.exports = router;
