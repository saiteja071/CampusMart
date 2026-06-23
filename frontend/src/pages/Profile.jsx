import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Avatar, Button, Alert } from '@mui/material';
import { Edit as EditIcon, Email as EmailIcon, School as SchoolIcon, CalendarToday as CalendarTodayIcon, Storefront as StorefrontIcon, Logout as LogoutIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import ReviewCard from '../components/ReviewCard';
import ConfirmModal from '../components/ConfirmModal';
import '../styles/Profile.css';

const Profile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, logout} = useAuth();

  const isPrivate = !id || id === 'me' || id === currentUser?._id;

  const [profileUser, setProfileUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviews, setReviews] = useState([]);
  const [openDeleteConfirm, setOpenDeleteConfirm] = useState(false);
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError('');
      try {
        let userObj = null;
        if (isPrivate) {
          const res = await API.get('/users/me');
          if (res.data.success) {
            userObj = res.data.data;
            setProfileUser(userObj);
          } else {
            setError(res.data.message || 'Failed to fetch profile.');
          }
        } else {
          const res = await API.get(`/users/${id}`);
          if (res.data.success) {
            userObj = res.data.data;
            setProfileUser(userObj);
          } else {
            setError(res.data.message || 'Failed to fetch public profile.');
          }
        }

        if (userObj) {
          const reviewsRes = await API.get(`/reviews/user/${userObj._id}`);
          if (reviewsRes.data) {
            setReviews(reviewsRes.data);
          }
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Failed to load profile. Please make sure you are logged in.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [id, isPrivate, currentUser]);

  if (loading) {
    return <p className="loading-text">Loading...</p>;
  }

  if (error || !profileUser) {
    return (
      <div className="profile-container">
        <div className="profile-card">
          <Alert severity="error">{error || 'User not found.'}</Alert>
          <div style={{ textAlign: 'center', marginTop: '24px' }}>
            <Button component={Link} to="/profile/me" variant="contained">
              Go to My Profile
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    setOpenDeleteConfirm(false);
    setActionError('');
    setSuccess('');
    try {
      const res = await API.delete('/users/me');
      if (res.data.success) {
        setSuccess('Account deleted successfully. Logging out...');
        setTimeout(() => {
          logout();
          navigate('/login');
        }, 1500);
      } else {
        setActionError(res.data.message || 'Failed to delete account');
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Server error. Failed to delete account.');
    }
  };

  const handleStartChat = async () => {
    try {
      const res = await API.post('/conversations', { userId: profileUser._id });
      if (res.data) {
        navigate('/chats', { state: { selectConversationId: res.data._id } });
      }
    } catch (err) {
      console.error('Error starting chat:', err);
      setActionError('Failed to start chat. Please try again.');
    }
  };

  const joinedDate = new Date(profileUser.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="profile-container">
      <div className="profile-card">
        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {success}
          </Alert>
        )}
        {actionError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {actionError}
          </Alert>
        )}
        <div className="profile-header">
          {profileUser.profilePicture ? (
            <Avatar src={profileUser.profilePicture} className="profile-avatar" />
          ) : (
            <Avatar className="profile-avatar" sx={{ bgcolor: 'var(--color-primary)' }}>
              {profileUser.fullName.charAt(0).toUpperCase()}
            </Avatar>
          )}
          <h2 className="profile-name">{profileUser.fullName}</h2>
          <div>
            {isPrivate && (
              <div className="profile-edit-btn-wrapper">
                <Button
                  component={Link}
                  to="/profile/me/edit"
                  variant="outlined"
                  startIcon={<EditIcon />}
                >
                  Edit Profile
                </Button>
                <Button
                  onClick={handleLogout}
                  variant="contained"
                  color="success"
                  startIcon={<LogoutIcon />}
                >
                  Logout
                </Button>
                <Button
                  onClick={() => setOpenDeleteConfirm(true)}
                  variant="contained"
                  color="error"
                  startIcon={<DeleteIcon />}
                >
                  Delete Account
                </Button>
              </div>
            )}
            {!isPrivate && (
              <div className="profile-edit-btn-wrapper">
                <Button
                  onClick={handleStartChat}
                  variant="contained"
                  color="primary"
                >
                  Message
                </Button>
              </div>
            )}
          </div>
        </div>

        <hr className="profile-divider" />

        <div className="profile-details">
          <div className="profile-detail-item">
            <SchoolIcon sx={{ color: 'var(--color-primary)' }} />
            <div>
              <span className="profile-detail-label">Branch & Year: </span>
              <span className="profile-detail-value">
                {profileUser.branch} — {profileUser.year} Year
              </span>
            </div>
          </div>

          <div className="profile-detail-item">
            <CalendarTodayIcon sx={{ color: 'var(--color-primary)' }} />
            <div>
              <span className="profile-detail-label">Member Since: </span>
              <span className="profile-detail-value">{joinedDate}</span>
            </div>
          </div>

          <div className="profile-detail-item">
            <EmailIcon sx={{ color: 'var(--color-primary)' }} />
            <div>
              <span className="profile-detail-label">Email: </span>
              <span className="profile-detail-value">{profileUser.email}</span>
            </div>
          </div>
        </div>

        <div className="profile-stats">
          <div className="profile-stat-box">
            <div className="profile-stat-number">{profileUser.trustScore}/5</div>
            <div className="profile-stat-label">Trust Score</div>
          </div>
          <div className="profile-stat-box">
            <div className="profile-stat-number">{profileUser.totalReviews}</div>
            <div className="profile-stat-label">Total Reviews</div>
          </div>
        </div>
      </div>

      <div className="profile-reviews-card">
        <h3 className="reviews-section-title">User Reviews</h3>
        {reviews.length === 0 ? (
          <p className="no-reviews-text">No reviews yet</p>
        ) : (
          <div className="profile-reviews-list">
            {reviews.map((review) => (
              <ReviewCard key={review._id} review={review} />
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={openDeleteConfirm}
        title="Delete Account"
        message="Are you sure you want to permanently delete your account? This action is final and will delete all your available listings and requests."
        confirmText="Delete Account"
        isDestructive={true}
        onConfirm={handleDeleteAccount}
        onCancel={() => setOpenDeleteConfirm(false)}
      />
    </div>
  );
};

export default Profile;
