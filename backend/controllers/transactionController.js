const Transaction = require('../models/Transaction');
const Listing = require('../models/Listing');
const User = require('../models/User');
const createNotification = require('../utils/createNotification');

const SERVER_ERROR = { success: false, message: 'Server error. Please try again later.' };

const getUserName = async (userId) => {
  const user = await User.findById(userId);
  return user ? user.fullName : 'Someone';
};

const mapNames = (obj) => {
  if (obj?.buyer) obj.buyer.name = obj.buyer.fullName;
  if (obj?.seller) obj.seller.name = obj.seller.fullName;
  return obj;
};

exports.requestToBuy = async (req, res) => {
  try {
    const { listingId } = req.params;
    const listing = await Listing.findById(listingId);
    if (!listing)
      return res.status(404).json({ success: false, message: 'Listing not found' });
    if (listing.status === 'Accepted' || listing.status === 'Sold')
      return res.status(400).json({ success: false, message: 'This item is no longer available' });
    if (listing.seller.toString() === req.user.id)
      return res.status(400).json({ success: false, message: 'You cannot request your own listing' });

    const existing = await Transaction.findOne({ listing: listing._id, buyer: req.user.id });
    if (existing)
      return res.status(400).json({ success: false, message: 'You have already requested this item' });

    const transaction = await new Transaction({
      listing: listing._id, seller: listing.seller, buyer: req.user.id, status: 'Requested'
    }).save();

    listing.status = 'Requested';
    await listing.save();

    const buyerName = await getUserName(req.user.id);
    await createNotification(listing.seller, `${buyerName} wants to buy your listing "${listing.title}"`, `/listings/${listing._id}`);

    return res.status(200).json(transaction);
  } catch (error) {
    console.error('requestToBuy error:', error);
    return res.status(500).json(SERVER_ERROR);
  }
};

exports.acceptBuyer = async (req, res) => {
  try {
    const { listingId } = req.params;
    const { transactionId } = req.body;
    if (!transactionId)
      return res.status(400).json({ success: false, message: 'transactionId is required' });

    const listing = await Listing.findOneAndUpdate(
      { _id: listingId, status: 'Requested' },
      { status: 'Accepted' },
      { new: true }
    );
    if (!listing)
      return res.status(400).json({ success: false, message: 'This listing is no longer available to accept a buyer' });

    const transaction = await Transaction.findOne({ _id: transactionId, listing: listingId, status: 'Requested' });
    if (!transaction)
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    if (transaction.seller.toString() !== req.user.id)
      return res.status(403).json({ success: false, message: 'Not authorized to perform this action' });

    transaction.status = 'Accepted';
    await transaction.save();

    const others = await Transaction.find({ listing: listingId, status: 'Requested', _id: { $ne: transaction._id } });
    await Promise.all(others.map(async (other) => {
      other.status = 'Declined';
      await other.save();
      await createNotification(other.buyer, `The item you requested has been given to another buyer.`, `/listings/${listing._id}`);
    }));

    await createNotification(transaction.buyer, `Your request for "${listing.title}" has been accepted`, `/listings/${listing._id}`);
    return res.status(200).json(transaction);
  } catch (error) {
    console.error('acceptBuyer error:', error);
    return res.status(500).json(SERVER_ERROR);
  }
};

exports.declineBuyer = async (req, res) => {
  try {
    const { listingId } = req.params;
    const { transactionId } = req.body;
    if (!transactionId)
      return res.status(400).json({ success: false, message: 'transactionId is required' });

    const transaction = await Transaction.findOne({
      _id: transactionId, listing: listingId, status: { $in: ['Requested', 'Accepted'] }
    });
    if (!transaction)
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    if (transaction.seller.toString() !== req.user.id)
      return res.status(403).json({ success: false, message: 'Not authorized to perform this action' });

    const wasAccepted = transaction.status === 'Accepted';
    transaction.status = 'Declined';
    await transaction.save();

    const listing = await Listing.findById(listingId);
    const remainingRequests = await Transaction.countDocuments({ listing: listingId, status: 'Requested' });
    if (wasAccepted || listing.status !== 'Accepted') {
      listing.status = remainingRequests > 0 ? 'Requested' : 'Available';
    }
    await listing.save();

    if (listing.status === 'Available')
      await Transaction.deleteMany({ listing: listingId, status: 'Declined' });

    await createNotification(transaction.buyer, `Your request for "${listing.title}" has been declined`, `/listings/${listing._id}`);
    return res.status(200).json({ message: 'Declined.' });
  } catch (error) {
    console.error('declineBuyer error:', error);
    return res.status(500).json(SERVER_ERROR);
  }
};

exports.markAsSold = async (req, res) => {
  try {
    const { listingId } = req.params;

    const transaction = await Transaction.findOne({ listing: listingId, status: 'Accepted' });
    if (!transaction)
      return res.status(400).json({ success: false, message: 'Transaction not found' });
    if (transaction.seller.toString() !== req.user.id)
      return res.status(403).json({ success: false, message: 'Not authorized to perform this action' });

    const listing = await Listing.findById(listingId);
    if (!listing)
      return res.status(404).json({ success: false, message: 'Listing not found' });

    transaction.status = 'Sold';
    listing.status = 'Sold';
    await Promise.all([listing.save(), transaction.save()]);

    const [buyerName, sellerName] = await Promise.all([
      getUserName(transaction.buyer),
      getUserName(transaction.seller),
    ]);

    await Promise.all([
      createNotification(transaction.buyer, `You got an item from ${sellerName}, Leave a review.`, `/listings/${listing._id}`),
      createNotification(transaction.seller, `You Sold an item to ${buyerName}, Leave a review.`, `/listings/${listing._id}`),
    ]);

    return res.status(200).json(transaction);
  } catch (error) {
    console.error('markAsSold error:', error);
    return res.status(500).json(SERVER_ERROR);
  }
};

exports.getTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      listing: req.params.listingId, status: { $ne: 'Declined' }
    })
      .sort({ createdAt: -1 })
      .populate('buyer', 'fullName email branch year')
      .populate('seller', 'fullName email branch year');

    if (!transaction) return res.status(200).json(null);

    const isSeller = transaction.seller?._id.toString() === req.user.id;
    const isBuyer = transaction.buyer?._id.toString() === req.user.id;
    if (!isSeller && !isBuyer)
      return res.status(403).json({ success: false, message: 'Not authorized to view this transaction' });

    const obj = mapNames(transaction.toObject());
    const showContact = obj.status === 'Accepted' || obj.status === 'Sold';
    if (!showContact) {
      delete obj.buyer?.email;
      delete obj.seller?.email;
    }

    return res.status(200).json(obj);
  } catch (error) {
    console.error('getTransaction error:', error);
    return res.status(500).json(SERVER_ERROR);
  }
};

exports.getMyRequests = async (req, res) => {
  try {
    const transactions = await Transaction.find({ buyer: req.user.id })
      .populate('listing', 'title price image status seller category')
      .populate('seller', 'fullName email branch year profilePicture');

    const mapped = transactions.map(t => {
      const obj = t.toObject();
      if (obj.seller) {
        obj.seller.name = obj.seller.fullName;
        if (obj.status !== 'Accepted' && obj.status !== 'Sold') delete obj.seller.email;
      }
      if (obj.listing) obj.listing.createdBy = obj.listing.seller;
      return obj;
    });

    return res.status(200).json(mapped);
  } catch (error) {
    console.error('getMyRequests error:', error);
    return res.status(500).json(SERVER_ERROR);
  }
};

exports.getRequestersForListing = async (req, res) => {
  try {
    const { listingId } = req.params;
    const listing = await Listing.findById(listingId);
    if (!listing)
      return res.status(404).json({ success: false, message: 'Listing not found' });
    if (listing.seller.toString() !== req.user.id)
      return res.status(403).json({ success: false, message: 'Not authorized to view requesters' });

    const requesters = await Transaction.find({ listing: listingId, status: 'Requested' })
      .populate('buyer', 'fullName branch year profilePicture trustScore');

    return res.status(200).json(requesters);
  } catch (error) {
    console.error('getRequestersForListing error:', error);
    return res.status(500).json(SERVER_ERROR);
  }
};

exports.cancelMyRequest = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const transaction = await Transaction.findOne({ _id: transactionId, status: 'Requested' });
    if (!transaction)
      return res.status(404).json({ success: false, message: 'Request not found or already accepted' });
    if (transaction.buyer.toString() !== req.user.id)
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this request' });

    const listingId = transaction.listing;
    await transaction.deleteOne();

    const listing = await Listing.findById(listingId);
    if (listing && listing.status !== 'Accepted' && listing.status !== 'Sold') {
      const remainingRequests = await Transaction.countDocuments({ listing: listingId, status: 'Requested' });
      listing.status = remainingRequests > 0 ? 'Requested' : 'Available';
      await listing.save();
      if (listing.status === 'Available')
        await Transaction.deleteMany({ listing: listingId, status: 'Declined' });
    }

    return res.status(200).json({ message: 'Request cancelled.' });
  } catch (error) {
    console.error('cancelMyRequest error:', error);
    return res.status(500).json(SERVER_ERROR);
  }
};