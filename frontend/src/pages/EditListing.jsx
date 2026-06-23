import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  TextField,
  Select,
  MenuItem,
  Button,
  Alert,
} from '@mui/material';
import { CloudUpload as CloudUploadIcon, ArrowBack as ArrowBackIcon, Cancel as CancelIcon } from '@mui/icons-material';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';
import '../styles/EditListing.css';

const CATEGORIES = [
  'Electronics',
  'Books',
  'Bicycles',
  'Hostel Essentials',
  'Clothing',
  'Sports',
  'Others',
];

const CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];

const EditListing = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [isOwner, setIsOwner] = useState(false);

  const [existingImage, setExistingImage] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [newPreview, setNewPreview] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchListing = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await API.get(`/listings/${id}`);
        if (res.data.success) {
          const item = res.data.data;

          const sellerId = item.seller?._id || item.seller;
          const ownerCheck=user && (sellerId?.toString() === user._id?.toString());
          setIsOwner(ownerCheck);
          if (!ownerCheck) {
            setError('You are not authorized to edit this listing');
            setLoading(false);
            return;
          }

          setTitle(item.title);
          setDescription(item.description);
          setPrice(item.price.toString());
          setCategory(item.category);
          setCondition(item.condition);
          setExistingImage(item.image);
        } else {
          setError('Failed to fetch listing details');
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Server error. Could not retrieve listing details.');
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchListing();
    }
  }, [id, user]);

  const handleFileChange = (e) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];

    if (!file.type.startsWith('image/')) {
      setError('Only image files (JPEG, JPG, PNG) are allowed');
      return;
    }

    if (newPreview) {
      URL.revokeObjectURL(newPreview);
    }

    setSelectedFile(file);
    setNewPreview(URL.createObjectURL(file));
    setError('');
  };

  const handleCancelReplacement = () => {
    if (newPreview) {
      URL.revokeObjectURL(newPreview);
    }
    setSelectedFile(null);
    setNewPreview('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !description.trim() || !price || !category || !condition) {
      setError('Please fill in all details');
      return;
    }

    if (parseFloat(price) < 0) {
      setError('Price cannot be negative');
      return;
    }

    setSubmitting(true);

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('price', price);
    formData.append('category', category);
    formData.append('condition', condition);

    if (selectedFile) {
      formData.append('image', selectedFile);
    }

    try {
      const res = await API.put(`/listings/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data.success) {
        navigate(`/listings/${id}`);
      } else {
        setError('Failed to update listing');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Server error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-spinner">
        <span className="spinner"></span>
      </div>
    )
  }

  return (
    <>
      {!isOwner ? (
        <div className="alertBox">
          {error && <Alert severity="error" className="alert">{error}</Alert>}
          <div>
            <Button
              startIcon={<ArrowBackIcon />}
              onClick={() => navigate(`/listings/${id}`)}
              color="inherit"
              className="back-button"
            >
              Back
            </Button>
          </div>
        </div>) : (
        <div className="edit-listing-page">
          <div className="edit-header">
            <Button
              startIcon={<ArrowBackIcon />}
              onClick={() => navigate(`/listings/${id}`)}
              color="inherit"
              className="back-button"
            >
              Cancel
            </Button>
            <h1 className="edit-title">Edit Listing</h1>
          </div>

          <div className="edit-card">
            <form onSubmit={handleSubmit} className="edit-form">
              <div className="edit-row">
                <div className="edit-group">
                  <label className="edit-label">Item Title *</label>
                  <TextField
                    placeholder="What are you selling?"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    fullWidth
                  />
                </div>
              </div>

              <div className="edit-grid-3">
                <div className="edit-group">
                  <label className="edit-label">Category *</label>
                  <Select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                    fullWidth
                  >
                    {CATEGORIES.map((cat) => (
                      <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                    ))}
                  </Select>
                </div>

                <div className="edit-group">
                  <label className="edit-label">Condition *</label>
                  <Select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    required
                    fullWidth
                  >
                    {CONDITIONS.map((cond) => (
                      <MenuItem key={cond} value={cond}>{cond}</MenuItem>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="edit-row">
                <div className="edit-group">
                  <label className="edit-label">Price (₹) *</label>
                  <TextField
                    type="number"
                    placeholder="Enter price in INR"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                    fullWidth
                  />
                </div>
              </div>

              <div className="edit-row">
                <div className="edit-group">
                  <label className="edit-label">Item Description *</label>
                  <TextField
                    placeholder="Describe your item"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    multiline
                    rows={4}
                    required
                    fullWidth
                  />
                </div>
              </div>

              {}
              <div className="edit-row">
                <div className="edit-group">
                  <label className="edit-label">Item Image</label>

                  {!newPreview ? (
                    <div className="image-edit-block">
                      <div className="image-preview-wrapper">
                        <span className="image-label">Current Photo:</span>
                        <img
                          src={existingImage}
                          alt="current"
                          className="edit-image-preview"
                        />
                      </div>

                      <div className="edit-upload-box">
                        <input
                          type="file"
                          id="edit-image-upload"
                          accept="image/*"
                          onChange={handleFileChange}
                          style={{ display: 'none' }}
                        />
                        <label htmlFor="edit-image-upload" className="edit-upload-dropzone">
                          <CloudUploadIcon className="upload-icon" />
                          <span className="upload-text">Upload new image to replace</span>
                          <span className="upload-subtext">JPG, JPEG or PNG (Max 2MB)</span>
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div className="image-edit-block">
                      <div className="image-preview-wrapper">
                        <span className="image-label">New Photo Preview:</span>
                        <img src={newPreview} alt="new preview" className="edit-image-preview" />
                      </div>
                      <Button
                        variant="outlined"
                        color="secondary"
                        startIcon={<CancelIcon />}
                        onClick={handleCancelReplacement}
                        size="small"
                        style={{ marginTop: '12px' }}
                      >
                        Cancel Replacement
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {error && <Alert severity="error" className="alert">{error}</Alert>}

              <div className="edit-actions">
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  size="large"
                  disabled={submitting}
                  className="save-button"
                >
                  {submitting ? <span className="spinner small"></span> : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>

        </div>
      )}
    </>
  );
};

export default EditListing;
