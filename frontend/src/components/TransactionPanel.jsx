import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Alert } from '@mui/material';
import { CheckCircle, Cancel, ShoppingBag } from '@mui/icons-material';
import API from '../api/axios';
import ConfirmModal from './ConfirmModal';
import '../styles/TransactionPanel.css';

const TransactionPanel = ({ listing, transaction, requesters = [], onAction, myReview, onGiveReview }) => {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmDeclineOpen, setConfirmDeclineOpen] = useState(false);
  const [declineTxId, setDeclineTxId] = useState(null);
  const [confirmSoldOpen, setConfirmSoldOpen] = useState(false);

  const handleStartChat = async (buyerUser) => {
    const target = buyerUser?._id ? buyerUser : transaction?.buyer;
    if (!target?._id) return;
    try {
      const res = await API.post('/conversations', { userId: target._id });
      if (res.data) navigate('/chats', { state: { selectConversationId: res.data._id } });
    } catch (err) {
      console.error('Error starting chat with buyer:', err);
    }
  };

  const apiAction = async (fn) => {
    setError('');
    setLoading(true);
    try {
      const res = await fn();
      if (res.data) onAction();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = (transactionId) =>
    apiAction(() => API.put(`/transactions/${listing._id}/accept`, { transactionId }));

  const handleDecline = (transactionId) => {
    setDeclineTxId(transactionId);
    setConfirmDeclineOpen(true);
  };

  const executeDecline = async () => {
    setConfirmDeclineOpen(false);
    await apiAction(() => API.put(`/transactions/${listing._id}/decline`, { transactionId: declineTxId }));
    setDeclineTxId(null);
  };

  const executeMarkAsSold = async () => {
    setConfirmSoldOpen(false);
    await apiAction(() => API.put(`/transactions/${listing._id}/sold`));
  };

  const buyer = transaction?.buyer;
  const status = transaction?.status;

  const BuyerCard = ({ person, heading, onChat, children }) => (
    <div className="buyer-info-box">
      <h4 className="buyer-info-heading">{heading}</h4>
      <p className="buyer-detail-line">
        <strong>Name:</strong>{' '}
        <Link to={`/profile/${person._id}`} className="buyer-profile-link">
          {person.fullName || person.name}
        </Link>
      </p>
      <p className="buyer-detail-line"><strong>Branch:</strong> {person.branch}</p>
      <p className="buyer-detail-line"><strong>Year:</strong> {person.year} Year</p>
      <Button onClick={onChat} variant="contained" color="primary" fullWidth sx={{ mt: 2 }}>
        Chat with Buyer
      </Button>
      {children}
    </div>
  );

  return (
    <div className="transaction-panel">
      <h3 className="panel-title">Transaction Status</h3>

      {error && (
        <Alert severity="error" className="panel-alert" onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {listing.status === 'Requested' ? (
        requesters.length === 0 ? (
          <p className="no-requests-text">No requests yet.</p>
        ) : (
          <div className="requesters-list">
            {requesters.map((req) => {
              const reqBuyer = req.buyer;
              if (!reqBuyer) return null;
              return (
                <div key={req._id} className="status-requested-card" style={{ marginBottom: '16px' }}>
                  <BuyerCard person={reqBuyer} heading="Interested Buyer" onChat={() => handleStartChat(reqBuyer)} />
                  <div className="panel-actions">
                    <Button variant="contained" color="primary" onClick={() => handleAccept(req._id)} disabled={loading} startIcon={<CheckCircle />} className="action-btn">
                      Accept
                    </Button>
                    <Button variant="outlined" color="error" onClick={() => handleDecline(req._id)} disabled={loading} startIcon={<Cancel />} className="action-btn">
                      Decline
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : !transaction ? (
        <p className="no-requests-text">No requests yet.</p>
      ) : (
        <>
          {status === 'Accepted' && buyer && (
            <div className="status-accepted-card">
              <BuyerCard person={buyer} heading="Deal in Progress" onChat={() => handleStartChat()} />
              <div className="panel-actions">
                <Button variant="contained" color="success" onClick={() => setConfirmSoldOpen(true)} disabled={loading} startIcon={<ShoppingBag />} className="action-btn">
                  Mark as Sold
                </Button>
                <Button variant="outlined" color="error" onClick={() => handleDecline(transaction._id)} disabled={loading} startIcon={<Cancel />} className="action-btn">
                  Decline
                </Button>
              </div>
            </div>
          )}

          {status === 'Sold' && buyer && (
            <div className="status-sold-card">
              <div className="status-sold-info">
                <CheckCircle color="success" className="sold-icon" />
                <p className="sold-text">
                  Sold to{' '}
                  <Link to={`/profile/${buyer._id}`} className="buyer-profile-link">
                    <strong>{buyer.name}</strong>
                  </Link>
                </p>
              </div>
              <div className="seller-review-container">
                {myReview ? (
                  <span className="review-submitted-badge">Review Submitted ✓</span>
                ) : (
                  <Button variant="outlined" color="primary" onClick={onGiveReview} size="small" className="review-btn">
                    Give a Review
                  </Button>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        isOpen={confirmDeclineOpen}
        title="Decline Request"
        message="Are you sure you want to decline this request? The transaction will be deleted and the listing will be available again."
        confirmText="Decline"
        isDestructive={true}
        onConfirm={executeDecline}
        onCancel={() => setConfirmDeclineOpen(false)}
      />
      <ConfirmModal
        isOpen={confirmSoldOpen}
        title="Mark as Sold"
        message="Are you sure you want to mark this item as sold? This action is final and closes the transaction."
        confirmText="Mark as Sold"
        onConfirm={executeMarkAsSold}
        onCancel={() => setConfirmSoldOpen(false)}
      />
    </div>
  );
};

export default TransactionPanel;
