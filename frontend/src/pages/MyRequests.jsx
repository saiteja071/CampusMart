import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Button,
  Alert
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  ArrowBack as ArrowBackIcon
} from '@mui/icons-material';
import API from '../api/axios';
import ConfirmModal from '../components/ConfirmModal';
import '../styles/MyRequests.css';

const MyRequests = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelRequestId, setCancelRequestId] = useState(null);

  const handleCancelRequest = async () => {
    if (!cancelRequestId) return;
    try {
      const res = await API.delete(`/transactions/cancel/${cancelRequestId}`);
      if (res.status === 200) {
        setRequests(prev => prev.filter(r => r._id !== cancelRequestId));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel request');
    } finally {
      setCancelRequestId(null);
    }
  };

  const fetchMyRequests = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await API.get('/transactions/user/my');
      if (res.data) {
        setRequests(res.data);
      } else {
        setError('Failed to load your requests');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Server error. Could not retrieve requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyRequests();
  }, []);

  return (
    <div className="my-requests-page">
      <div className="my-requests-header">
        <div className="header-info">
          <Button
            component={Link}
            to="/profile/me"
            startIcon={<ArrowBackIcon />}
            color="inherit"
            size="small"
            className="back-btn"
          >
            Back to Profile
          </Button>
          <h1 className="my-requests-title">My Buy Requests</h1>
          <p className="my-requests-subtitle">Track status and contact info of items you requested to buy</p>
        </div>
      </div>

      {error && <Alert severity="error" className="alert" onClose={() => { setError('') }}>{error}</Alert>}

      {loading ? (
        <>
          <div className='spinBox'>
            <div className="spinner"></div>
          </div>
        </>
      ) : requests.length === 0 ? (
        <div className="my-empty-state">
          <h2>No requests placed yet</h2>
          <p>Browse the marketplace and request items you are interested in buying!</p>
          <Button
            component={Link}
            to="/listings"
            variant="contained"
            color="primary"
            style={{ marginTop: '16px' }}
          >
            Browse Marketplace
          </Button>
        </div>
      ) : (
        <div className="my-requests-list">
          {requests.map((tx) => {
            const item = tx.listing;
            if (!item) return null;

            const txStatus = tx.status;

            return (
              <div key={tx._id} className="my-request-card">
                <div
                  className="my-request-row"
                >
                  {/* Left Section: Thumbnail */}
                  <div className="row-image-wrapper">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="row-image"
                    />
                  </div>

                  {/* Middle Section: Title, Category, Price, Status */}
                  <div className="row-info">
                    <div className="info-badge-row">
                      <span className="info-category">{item.category}</span>
                      <span className={`status-pill pill-${txStatus.toLowerCase().replace(' ', '-')}`}>
                        {txStatus}
                      </span>
                    </div>
                    <h3 className="row-title">{item.title}</h3>
                    <span className="row-price">₹{item.price}</span>
                  </div>

                  {/* Right Section: View Item Button */}
                  <div className="row-actions" onClick={(e) => e.stopPropagation()}>
                    <Button
                      component={Link}
                      to={`/listings/${item._id}`}
                      variant="outlined"
                      size="small"
                      startIcon={<VisibilityIcon />}
                    >
                      View
                    </Button>
                    {tx.status === 'Requested' && (
                      <Button
                        variant="outlined"
                        color="error"
                        size="small"
                        onClick={() => setCancelRequestId(tx._id)}
                        style={{ marginLeft: '8px' }}
                      >
                        Cancel Request
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <ConfirmModal
        isOpen={!!cancelRequestId}
        title="Cancel Request"
        message="Are you sure you want to cancel this buy request? This will remove your request for this item."
        confirmText="Cancel Request"
        isDestructive={true}
        onConfirm={handleCancelRequest}
        onCancel={() => setCancelRequestId(null)}
      />
    </div>
  );
};

export default MyRequests;
