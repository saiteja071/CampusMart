import React, { useState } from 'react';
import { Button, TextField, Alert } from '@mui/material';
import API from '../api/axios';
import '../styles/ReviewModal.css';

const ReviewModal = ({ transactionId, listingId, revieweeName, onClose, onSubmit }) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      setError('Please select a rating of at least 1 star.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await API.post('/reviews', {
        transactionId,
        listingId,
        rating,
        comment,
      });
      onSubmit();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="review-modal-overlay">
      <div className="review-modal-content">
        <h3 className="review-modal-title">Submit a Review</h3>
        <p className="review-modal-subtitle">
          You are reviewing <strong>{revieweeName}</strong>
        </p>

        {error && (
          <Alert severity="error" className="review-modal-alert" onClose={()=>setError('')}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="review-modal-form">
          <div className="star-rating-container">
            <label className="star-rating-label">Your Rating *</label>
            <div className="star-rating-selector">
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className={`star-element ${
                    star <= (hoverRating || rating) ? 'filled' : ''
                  }`}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                >
                  ★
                </span>
              ))}
            </div>
          </div>

          <TextField
            label="Optional Comment"
            variant="outlined"
            multiline
            rows={3}
            fullWidth
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="review-comment-field"
            InputLabelProps={{
              style: { color: 'var(--color-text-secondary)' }
            }}
            InputProps={{
              style: { color: 'var(--color-text)' }
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: 'var(--color-border)',
                },
                '&:hover fieldset': {
                  borderColor: 'var(--color-primary)',
                },
                '&.Mui-focused fieldset': {
                  borderColor: 'var(--color-primary)',
                },
              }
            }}
          />

          <div className="review-modal-actions">
            <Button
              variant="outlined"
              color="inherit"
              onClick={onClose}
              disabled={loading}
              className="modal-cancel-btn"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={loading}
              className="modal-submit-btn"
            >
              {loading ? 'Submitting...' : 'Submit Review'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReviewModal;
