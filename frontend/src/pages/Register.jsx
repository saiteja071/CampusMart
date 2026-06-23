import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { TextField, Button, MenuItem, Alert, Avatar } from '@mui/material';
import { PhotoCamera } from '@mui/icons-material';
import API from '../api/axios';
import '../styles/Auth.css';

const BRANCH_OPTIONS = [
  'CSE', 'ECE', 'EEE', 'ME', 'CE', 'CHE', 'MME', 'BT', 'MCA', 'MBA', 'Other'
];

const YEAR_OPTIONS = ['1st', '2nd', '3rd', '4th'];

const Register = () => {
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      const token = localStorage.getItem('token');
      if (token) {
        const res = await API.get('/users/me');
        if (res.data.success && res.data.data) {
          navigate('/profile/me');
          return
        }
      }
    })()
  }, [navigate]);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    branch: '',
    year: '',
  });

  const [profilePicture, setProfilePicture] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
      setProfilePicture(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.fullName.trim() === '') {
      setError('Please enter your full name');
      return;
    }
    if (formData.email.trim() === '') {
      setError('Please enter your email');
      return;
    }
    if (!formData.email.endsWith('@student.nitw.ac.in')) {
      setError('Only NIT Warangal student email IDs are allowed');
      return;
    }
    if (formData.password.trim() === '') {
      setError('Please enter your password');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);

    const submissionData = new FormData();
    submissionData.append('fullName', formData.fullName);
    submissionData.append('email', formData.email.toLowerCase().trim());
    submissionData.append('password', formData.password);
    submissionData.append('branch', formData.branch);
    submissionData.append('year', formData.year);
    if (profilePicture) {
      submissionData.append('profilePicture', profilePicture);
    }

    try {
      const res = await API.post('/auth/register', submissionData);

      if (res.data.success) {
        navigate('/verify-otp', { state: { email: formData.email.toLowerCase().trim() } });
      } else {
        setError(res.data.message || 'Registration failed');
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Something went wrong during registration. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Create Account</h1>
        <p className="auth-subtitle">Join NITW's exclusive student marketplace</p>

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          {}
          <div className="avatar-upload-wrapper">
            <Avatar src={previewUrl} sx={{ width: 80, height: 80, mb: 1 }}>
              <PhotoCamera />
            </Avatar>
            <Button
              variant="outlined"
              component="label"
              size="small"
              className="avatar-upload-btn"
            >
              Upload Picture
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
            label="Student Email Address"
            name="email"
            type="email"
            placeholder="username@student.nitw.ac.in"
            value={formData.email}
            onChange={handleChange}
            variant="outlined"
          />

          <TextField
            required
            fullWidth
            label="Password"
            name="password"
            type="password"
            value={formData.password}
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
            {loading ? 'Sending OTP...' : 'Register'}
          </Button>

          <div className="auth-link-wrapper">
            <Link to="/login" className="auth-link">
              Already have an account? <span>Login here</span>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register;
