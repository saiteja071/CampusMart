import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextField, Button, MenuItem, Alert, Avatar } from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import '../styles/Profile.css';
import '../styles/Auth.css';

const BRANCH_OPTIONS = [
  'CSE', 'ECE', 'EEE', 'ME', 'CE', 'CHE', 'MME', 'BT', 'MCA', 'MBA', 'Other'
];

const YEAR_OPTIONS = ['1st', '2nd', '3rd', '4th'];

const EditProfile = () => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    branch: '',
    year: '',
    profilePicture: '',
  });

  const [newFile, setNewFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        fullName: user.fullName || '',
        branch: user.branch || '',
        year: user.year || '',
        profilePicture: user.profilePicture || '',
      });
      setPreviewUrl(user.profilePicture || '');
    }
  }, [user]);

  const handleChange = (e) => {
    let value = e.target.value;
    setFormData({
      ...formData,
      [e.target.name]: value,
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setError('File size must be under 2MB');
        return;
      }
      if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
        setError('Only image files (jpg, jpeg, png) are allowed');
        return;
      }
      setError('');
      setNewFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.fullName.trim()) {
      setError('Full Name is required');
      return;
    }

    setLoading(true);

    try {
      let currentPicUrl = formData.profilePicture;

      if (newFile) {
        const fileData = new FormData();
        fileData.append('profilePicture', newFile);
        const uploadRes = await API.post('/users/me/upload-picture', fileData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (uploadRes.data.success) {
          currentPicUrl = uploadRes.data.data.profilePicture;
        } else {
          throw new Error(uploadRes.data.message || 'Image upload failed');
        }
      }

      const res = await API.put('/users/me', {
        fullName: formData.fullName,
        branch: formData.branch,
        year: formData.year,
        profilePicture: currentPicUrl,
      });

      if (res.data.success) {
        setUser(res.data.data);
        setSuccess('Profile updated successfully!');
        setTimeout(() => {
          navigate('/profile/me');
        }, 1500);
      } else {
        setError(res.data.message || 'Failed to update profile');
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Failed to save changes. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-container">
      <div className="profile-card">
        <div className="back-btn-wrapper">
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate('/profile/me')}
            color="inherit"
          >
            Back
          </Button>
        </div>

        <h1 className="auth-title">Edit Profile</h1>
        <p className="auth-subtitle">Keep your student details up to date</p>

        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {success}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          {/* Avatar Upload */}
          <div className="avatar-upload-wrapper">
            <Avatar src={previewUrl} sx={{ width: 80, height: 80, mb: 1 }} />
            <Button
              variant="outlined"
              component="label"
              size="small"
            >
              Change Photo
              <input
                type="file"
                hidden
                accept="image/*"
                onChange={handleFileChange}
              />
            </Button>
          </div>

          <TextField
            required
            fullWidth
            label="Full Name"
            name="fullName"
            value={formData.fullName}
            onChange={handleChange}
            variant="outlined"
          />

          <TextField
            required
            fullWidth
            select
            label="Branch"
            name="branch"
            value={formData.branch}
            onChange={handleChange}
            variant="outlined"
          >
            {BRANCH_OPTIONS.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            required
            fullWidth
            select
            label="Year"
            name="year"
            value={formData.year}
            onChange={handleChange}
            variant="outlined"
          >
            {YEAR_OPTIONS.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Button
            type="submit"
            fullWidth
            variant="contained"
            color="primary"
            disabled={loading}
          >
            {loading ? 'Saving Changes...' : 'Save Changes'}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default EditProfile;
