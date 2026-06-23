import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Button,
  Alert,
  IconButton,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Visibility as VisibilityIcon, ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import API from '../api/axios';
import ConfirmModal from '../components/ConfirmModal';
import '../styles/MyListings.css';

const MyListings = () => {
  const navigate = useNavigate();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDeleteConfirm, setOpenDeleteConfirm] = useState(false);
  const [deleteListingId, setDeleteListingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchMyListings = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await API.get('/listings/user/my');
      if (res.data.success) {
        setListings(res.data.data);
      } else {
        setError('Failed to load your listings');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Server error. Could not retrieve listings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyListings();
  }, []);

  const handleDeleteTrigger = (id, e) => {
    e.stopPropagation();
    setDeleteListingId(id);
    setOpenDeleteConfirm(true);
  };

  const handleDeleteListing = async () => {
    setOpenDeleteConfirm(false);
    setActionError('');
    setSuccess('');
    try {
      const res = await API.delete(`/listings/${deleteListingId}`);
      if (res.data.success) {
        setSuccess('Listing deleted successfully!');
        setListings(listings.filter((item) => item._id !== deleteListingId));
      } else {
        setActionError(res.data.message || 'Failed to delete listing');
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Server error. Failed to delete listing.');
    } finally {
      setDeleteListingId(null);
    }
  };

  return (
    <div className="my-listings-page">
      <div className="my-listings-header">
        <div className="header-info">
          <h1 className="my-listings-title">My Marketplace Listings</h1>
          <p className="my-listings-subtitle">Manage, edit, or delete items you are selling</p>
        </div>
        <Button
          component={Link}
          to="/listings/create"
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          className="sell-btn"
        >
          Sell New Item
        </Button>
      </div>

      {error && <Alert severity="error" className="alert" onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" className="alert" onClose={() => setSuccess('')}>{success}</Alert>}
      {actionError && <Alert severity="error" className="alert" onClose={() => setActionError('')}>{actionError}</Alert>}

      {loading ? (
        <>
          <div className='spinBox'>
            <div className="spinner"></div>
          </div>
        </>
      ) : listings.length === 0 ? (
        <div className="my-empty-state">
          <h2>No items listed yet</h2>
          <p>Got something you don't use anymore? Put it up for sale on NIT Warangal's marketplace!</p>
          <Button
            component={Link}
            to="/listings/create"
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            style={{ marginTop: '16px' }}
          >
            Sell Your First Item
          </Button>
        </div>
      ) : (
        <div className="my-listings-list">
          {listings.map((item) => (
            <div
              key={item._id}
              className="my-listing-row"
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
                  <span className={`status-pill pill-${item.status.toLowerCase()}`}>
                    {item.status}
                  </span>
                </div>
                <h3 className="row-title">{item.title}</h3>
                <span className="row-price">₹{item.price}</span>
                <span className="row-condition">Condition: {item.condition}</span>
              </div>

              {/* Right Section: Actions */}
              <div className="row-actions" onClick={(e) => e.stopPropagation()}>
                <IconButton
                  component={Link}
                  to={`/listings/${item._id}`}
                  title="View Item"
                  className="action-icon-btn view-btn"
                >
                  <VisibilityIcon />
                </IconButton>
                {item.status !== 'Sold' && (
                  <IconButton
                    component={Link}
                    to={`/listings/${item._id}/edit`}
                    title="Edit Item"
                    className="action-icon-btn edit-btn"
                  >
                    <EditIcon />
                  </IconButton>
                )}
                {item.status !== 'Sold' && (
                  <IconButton
                    onClick={(e) => handleDeleteTrigger(item._id, e)}
                    title="Delete Item"
                    className="action-icon-btn delete-btn"
                  >
                    <DeleteIcon />
                  </IconButton>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <ConfirmModal
        isOpen={openDeleteConfirm}
        title="Delete Listing"
        message="Are you sure you want to permanently delete this listing? This action is final and cannot be undone."
        confirmText="Delete Listing"
        isDestructive={true}
        onConfirm={handleDeleteListing}
        onCancel={() => setOpenDeleteConfirm(false)}
      />
    </div>
  );
};

export default MyListings;
