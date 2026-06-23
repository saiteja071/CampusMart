import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Button, Alert, Avatar } from '@mui/material';
import { ArrowBack, Edit, Delete, ShoppingBag } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import TransactionPanel from '../components/TransactionPanel';
import ReviewModal from '../components/ReviewModal';
import ConfirmModal from '../components/ConfirmModal';
import '../styles/ListingDetail.css';

const ListingDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [listing, setListing] = useState(null);
  const [transaction, setTransaction] = useState(null);
  const [requesters, setRequesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [myReview, setMyReview] = useState(null);
  const [openReviewModal, setOpenReviewModal] = useState(false);
  const [openCancelConfirm, setOpenCancelConfirm] = useState(false);
  const [openDeleteConfirm, setOpenDeleteConfirm] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchMyReview = async (transactionId) => {
    try {
      const res = await API.get(`/reviews/my/${transactionId}`);
      setMyReview(res.data);
    } catch (err) {
      console.error('Error fetching review status:', err);
    }
  };

  const fetchListingDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await API.get(`/listings/${id}`);
      if (!res.data) return setError('Failed to load listing details');

      const { listing: listingData, transaction: txn } = res.data;
      setListing(listingData);
      setTransaction(txn);

      if (listingData?.status === 'Requested') {
        try {
          const reqRes = await API.get(`/transactions/${id}/requesters`);
          setRequesters(reqRes.data || []);
        } catch (err) {
          console.error('Error fetching requesters:', err);
        }
      } else {
        setRequesters([]);
      }

      if (txn?.status === 'Sold') await fetchMyReview(txn._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Server error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchListingDetails(); }, [id]);

  const handleCancelRequest = async () => {
    setOpenCancelConfirm(false);
    if (!transaction?._id) return;
    setActionLoading(true);
    try {
      const res = await API.delete(`/transactions/cancel/${transaction._id}`);
      if (res.status === 200) await fetchListingDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteListing = async () => {
    setOpenDeleteConfirm(false);
    setDeleting(true);
    try {
      const res = await API.delete(`/listings/${id}`);
      if (res.data.success) navigate('/listings');
      else setError('Failed to delete listing');
    } catch (err) {
      setError(err.response?.data?.message || 'Server error. Could not delete listing.');
    } finally {
      setDeleting(false);
    }
  };

  const handleRequestBuy = async () => {
    setActionLoading(true);
    try {
      const res = await API.post(`/transactions/${id}/request`);
      if (res.data) await fetchListingDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartChat = async () => {
    try {
      const res = await API.post('/conversations', { userId: listing.createdBy?._id });
      if (res.data) navigate('/chats', { state: { selectConversationId: res.data._id } });
    } catch (err) {
      console.error('Error starting chat with seller:', err);
    }
  };

  if (loading) return <p className="loading-text">Loading...</p>;

  if (error || !listing) {
    return (
      <div className="error-wrapper">
        <Alert severity="error" className="alert">{error || 'Listing not found'}</Alert>
        <Button component={Link} to="/listings" startIcon={<ArrowBack />}>Back to Marketplace</Button>
      </div>
    );
  }

  const isOwner = listing.createdBy?._id === user?._id;
  const isRequester = transaction?.buyer?._id === user?._id;
  const status = listing.status;

  const getImageBadge = () => {
    if (status === 'Sold') return 'Sold';
    if (isOwner) return status;
    if (isRequester && transaction) return transaction.status;
    if (status === 'Accepted') return 'Deal in Progress';
    return 'Available';
  };
  const imageBadgeText = getImageBadge();

  return (
    <div className="listing-detail-page">
      <div className="detail-header">
        <Button component={Link} to="/listings" startIcon={<ArrowBack />} color="inherit" className="back-btn">
          Back to Marketplace
        </Button>
      </div>

      <div className="detail-layout">
        <div className="detail-gallery">
          <div className="main-image-wrapper">
            <img
              src={listing.image || 'https://via.placeholder.com/600x400?text=No+Image'}
              alt={listing.title}
              className="main-image"
            />
            <span className={`status-badge badge-${imageBadgeText?.toLowerCase().replace(/ /g, '-')}`}>
              {imageBadgeText}
            </span>
          </div>
        </div>

        <div className="detail-info">
          <div className="info-main">
            <div className="info-meta">
              <span className="info-category">{listing.category}</span>
              <span className={`info-condition cond-${listing.condition.toLowerCase().replace(' ', '-')}`}>
                Condition: {listing.condition}
              </span>
            </div>
            <h1 className="info-title">{listing.title}</h1>
            <p className="info-price">₹{listing.price}</p>
            <div className="info-section">
              <h3 className="section-heading">Description</h3>
              <p className="description-text">{listing.description}</p>
            </div>
          </div>

          <div className="seller-card">
            <h3 className="seller-heading">Seller Information</h3>
            <div className="seller-profile">
              <Avatar
                src={listing.createdBy?.profilePicture || undefined}
                sx={{ width: 54, height: 54 }}
              >
                {!listing.createdBy?.profilePicture && listing.createdBy?.name?.charAt(0).toUpperCase()}
              </Avatar>
              <div className="seller-details">
                <Link to={`/profile/${listing.createdBy?._id}`} className="seller-name-link">
                  {listing.createdBy?.name}
                </Link>
                <span className="seller-subtext">
                  {listing.createdBy?.branch} • {listing.createdBy?.year} Year
                </span>
              </div>
            </div>

            {!isOwner && (
              <Button onClick={handleStartChat} variant="contained" color="primary" fullWidth sx={{ mt: 2 }}>
                Chat with Seller
              </Button>
            )}

            {status === 'Sold' && isRequester && (
              <div className="buyer-review-box">
                {myReview ? (
                  <span className="review-submitted-badge">Review Submitted ✓</span>
                ) : (
                  <Button variant="outlined" color="primary" onClick={() => setOpenReviewModal(true)} size="small" className="review-btn">
                    Give a Review
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="actions-section">
            {isOwner ? (
              <div className="owner-actions">
                {status !== 'Sold' && (
                  <Button component={Link} to={`/listings/${listing._id}/edit`} variant="outlined" color="primary" startIcon={<Edit />} fullWidth>
                    Edit Item
                  </Button>
                )}
                {status !== 'Sold' && (
                  <Button onClick={() => setOpenDeleteConfirm(true)} variant="outlined" color="error" startIcon={<Delete />} fullWidth disabled={deleting}>
                    Delete Listing
                  </Button>
                )}
              </div>
            ) : (
              <div className="visitor-actions">
                {isRequester && transaction?.status === 'Declined' && (
                  <span className="declined-badge-large">Declined</span>
                )}
                {status === 'Sold' && !(isRequester && transaction?.status === 'Declined') && (
                  <span className="sold-badge-large">Sold</span>
                )}
                {status !== 'Sold' && isRequester && transaction?.status === 'Accepted' && (
                  <span className="accepted-badge-large">Accepted</span>
                )}
                {status !== 'Sold' && isRequester && transaction?.status === 'Requested' && (
                  <Button onClick={() => setOpenCancelConfirm(true)} variant="outlined" color="error" size="large" fullWidth disabled={actionLoading}>
                    Cancel Request
                  </Button>
                )}
                {status !== 'Sold' && !isRequester && status === 'Accepted' && (
                  <span className="deal-in-progress-badge">Deal in Progress</span>
                )}
                {status !== 'Sold' && !isRequester && (status === 'Requested' || status === 'Available') && (
                  <Button onClick={handleRequestBuy} variant="contained" color="primary" size="large" startIcon={<ShoppingBag />} fullWidth disabled={actionLoading}>
                    Want to Buy
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {isOwner && (
        <TransactionPanel
          listing={listing}
          transaction={transaction}
          requesters={requesters}
          onAction={fetchListingDetails}
          myReview={myReview}
          onGiveReview={() => setOpenReviewModal(true)}
        />
      )}

      {openReviewModal && transaction && (
        <ReviewModal
          transactionId={transaction._id}
          listingId={listing._id}
          revieweeName={isOwner ? transaction.buyer?.name : listing.createdBy?.name}
          onClose={() => setOpenReviewModal(false)}
          onSubmit={() => { setOpenReviewModal(false); fetchListingDetails(); }}
        />
      )}

      <ConfirmModal
        isOpen={openCancelConfirm}
        title="Cancel Request"
        message="Are you sure you want to cancel your buy request for this item?"
        confirmText="Cancel Request"
        isDestructive={true}
        onConfirm={handleCancelRequest}
        onCancel={() => setOpenCancelConfirm(false)}
      />

      <ConfirmModal
        isOpen={openDeleteConfirm}
        title="Delete Listing"
        message="Are you sure you want to permanently delete this listing? The image stored on Cloudinary will be removed."
        confirmText="Delete Listing"
        isDestructive={true}
        onConfirm={handleDeleteListing}
        onCancel={() => setOpenDeleteConfirm(false)}
      />
    </div>
  );
};

export default ListingDetail;
