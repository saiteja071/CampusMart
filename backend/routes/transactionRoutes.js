const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transactionController');
const authMiddleware = require('../middlewares/authMiddleware');

router.use(authMiddleware);

router.post('/:listingId/request', transactionController.requestToBuy);
router.put('/:listingId/accept', transactionController.acceptBuyer);
router.put('/:listingId/decline', transactionController.declineBuyer);
router.put('/:listingId/sold', transactionController.markAsSold);
router.get('/user/my', transactionController.getMyRequests);
router.get('/:listingId/requesters', transactionController.getRequestersForListing);
router.get('/:listingId', transactionController.getTransaction);
router.delete('/cancel/:transactionId', transactionController.cancelMyRequest);

module.exports = router;
