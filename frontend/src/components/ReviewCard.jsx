import React from 'react';
import { Avatar } from '@mui/material';
import { Link } from 'react-router-dom';
import '../styles/ReviewCard.css';

const ReviewCard = ({ review }) => {
  const reviewer = review.reviewer;
  if (!reviewer) return null;

  const reviewDate = new Date(review.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="review-card-item">
      <div className="review-card-header">
        <div className="reviewer-info">
          {reviewer.profilePicture ? (
            <Avatar src={reviewer.profilePicture} className="reviewer-avatar" />
          ) : (
            <Avatar className="reviewer-avatar">
              {reviewer.name?.charAt(0).toUpperCase()}
            </Avatar>
          )}
          <div className="reviewer-details">
            <Link to={`/profile/${reviewer._id}`} className='reviewer-profile-link'>
              <h4 className="reviewer-name">{reviewer.name}</h4>
            </Link>
            <span className="reviewer-meta">
              {reviewer.branch} • {reviewer.year} Year
            </span>
          </div>
        </div>
        <div className="review-rating-stars">
          {[1, 2, 3, 4, 5].map((star) => (
            <span
              key={star}
              className={`review-card-star ${star <= review.rating ? 'filled' : ''
                }`}
            >
              ★
            </span>
          ))}
        </div>
      </div>

      {review.comment && (
        <div className="review-card-comment">
          <p className="comment-text">"{review.comment}"</p>
        </div>
      )}

      <div className="review-card-footer">
        <span className="review-date">{reviewDate}</span>
        <span className="review-role-badge">
          Reviewed as {review.role === 'buyer' ? 'Buyer' : 'Seller'}
        </span>
      </div>
    </div>
  );
};

export default ReviewCard;
