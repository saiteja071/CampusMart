const express = require('express');
const { body } = require('express-validator');
const listingController = require('../controllers/listingController');
const authMiddleware = require('../middlewares/authMiddleware');
const uploadMiddleware = require('../middlewares/uploadMiddleware');

const router = express.Router();

const createValidation = [
    body('title')
        .trim()
        .notEmpty()
        .withMessage('Title is required'),
    body('description')
        .trim()
        .notEmpty()
        .withMessage('Description is required'),
    body('price')
        .notEmpty()
        .withMessage('Price is required')
        .isNumeric()
        .withMessage('Price must be a number')
        .custom((val) => parseFloat(val) >= 0)
        .withMessage('Price must be a positive number'),
    body('category')
        .notEmpty()
        .withMessage('Category is required')
        .isIn(['Electronics', 'Books', 'Bicycles', 'Hostel Essentials', 'Clothing', 'Sports', 'Others'])
        .withMessage('Invalid category'),
    body('condition')
        .notEmpty()
        .withMessage('Condition is required')
        .isIn(['New', 'Like New', 'Good', 'Fair'])
        .withMessage('Invalid condition'),
];

const updateValidation = [
    body('title')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Title cannot be empty'),
    body('description')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Description cannot be empty'),
    body('price')
        .optional()
        .isNumeric()
        .withMessage('Price must be a number')
        .custom((val) => parseFloat(val) >= 0)
        .withMessage('Price must be a positive number'),
    body('category')
        .optional()
        .isIn(['Electronics', 'Books', 'Bicycles', 'Hostel Essentials', 'Clothing', 'Sports', 'Others'])
        .withMessage('Invalid category'),
    body('condition')
        .optional()
        .isIn(['New', 'Like New', 'Good', 'Fair'])
        .withMessage('Invalid condition'),
    body('status')
        .optional()
        .isIn(['Available', 'Requested', 'Accepted', 'Sold'])
        .withMessage('Status must be Available, Requested, Accepted, or Sold'),
];

router.get('/', listingController.getListings);
router.get('/:id', listingController.getListingById);

router.post('/', authMiddleware, uploadMiddleware, createValidation, listingController.createListing);
router.get('/user/my', authMiddleware, listingController.getMyListings);
router.put('/:id', authMiddleware, uploadMiddleware, updateValidation, listingController.editListing);
router.delete('/:id', authMiddleware, listingController.deleteListing);

module.exports = router;
