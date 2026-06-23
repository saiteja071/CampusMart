import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TextField,
  Select,
  MenuItem,
  Button,
  IconButton,
  Alert,
} from '@mui/material';
import { Delete as DeleteIcon, CloudUpload as CloudUploadIcon, ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import API from '../api/axios';
import '../styles/CreateListing.css';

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

const CreateListing = () => {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');

  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];

    if (!file.type.startsWith('image/')) {
      setError('Only image files (JPEG, JPG, PNG) are allowed');
      return;
    }

    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
    setError('');
  };

  const handleRemoveImage = () => {
    if (preview) {
      URL.revokeObjectURL(preview);
    }
    setSelectedFile(null);
    setPreview('');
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

    if (!selectedFile) {
      setError('Please upload an image of the item');
      return;
    }

    setSubmitting(true);

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('price', price);
    formData.append('category', category);
    formData.append('condition', condition);
    formData.append('image', selectedFile);

    try {
      const res = await API.post('/listings', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data.success) {
        navigate(`/listings/${res.data.data._id}`);
      } else {
        setError('Failed to create listing');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Server error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="create-listing-page">
      <div className="page-header">
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/listings')}
          color="inherit"
          className="back-button"
        >
          Back to Marketplace
        </Button>
        <h1 className="page-title">Sell an Item</h1>
      </div>

      <div className="form-card">
        <form onSubmit={handleSubmit} className="listing-form"  noValidate>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Item Title *</label>
              <TextField
                placeholder="What are you selling? (e.g. Milton 1L Water Bottle)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                fullWidth
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Category *</label>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
                displayEmpty
                fullWidth
              >
                <MenuItem value="" disabled>Select Category</MenuItem>
                {CATEGORIES.map((cat) => (
                  <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                ))}
              </Select>
            </div>

            <div className="form-group">
              <label className="form-label">Condition *</label>
              <Select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                required
                displayEmpty
                fullWidth
              >
                <MenuItem value="" disabled>Select Condition</MenuItem>
                {CONDITIONS.map((cond) => (
                  <MenuItem key={cond} value={cond}>{cond}</MenuItem>
                ))}
              </Select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Price (₹) *</label>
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

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Item Description *</label>
              <TextField
                placeholder="Describe your item (condition, usage duration, faults, reason for selling etc.)"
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
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Item Image *</label>

              {!preview ? (
                <div className="upload-box-wrapper">
                  <input
                    type="file"
                    id="listing-image-upload"
                    accept="image/*"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />
                  <label htmlFor="listing-image-upload" className="upload-dropzone">
                    <CloudUploadIcon className="upload-icon" />
                    <span className="upload-text">Click to upload an image</span>
                    <span className="upload-subtext">JPG, JPEG or PNG (Max 2MB)</span>
                  </label>
                </div>
              ) : (
                <div className="single-preview-container">
                  <img src={preview} alt="preview" className="single-preview-img" />
                  <div className="preview-action-row">
                    <Button
                      variant="outlined"
                      color="error"
                      startIcon={<DeleteIcon />}
                      onClick={handleRemoveImage}
                      size="small"
                    >
                      Remove Photo
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {error && <Alert severity="error" className="alert">{error}</Alert>}

          <div className="form-actions">
            <Button
              type="submit"
              variant="contained"
              color="primary"
              size="large"
              disabled={submitting}
              className="submit-button"
            >
              {submitting ? <span className="spinner small"></span> : 'Publish Listing'}
            </Button>
          </div>
        </form>
      </div>

    </div>
  );
};

export default CreateListing;
