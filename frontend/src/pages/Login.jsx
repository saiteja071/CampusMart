import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { TextField, Button, Alert } from '@mui/material';
import { InputAdornment, IconButton } from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import '../styles/Auth.css';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.email.endsWith('@student.nitw.ac.in')) {
      setError('Only NIT Warangal student email IDs are allowed');
      return;
    }
    if (!formData.password) {
      setError('Password is required');
      return;
    }

    setLoading(true);

    try {
      const res = await API.post('/auth/login', {
        email: formData.email.toLowerCase().trim(),
        password: formData.password,
      });

      if (res.data.success) {
        const { token, user } = res.data.data;
        login(user, token);
        navigate('/listings');
      } else {
        setError(res.data.message || 'Login failed');
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Something went wrong'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Welcome Back</h1>
        <p className="auth-subtitle">Sign in to access your CampusMart account</p>

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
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
            type={showPassword ? "text" : "password"}
            value={formData.password}
            onChange={handleChange}
            variant="outlined"
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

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
            {loading ? 'Logging in...' : 'Login'}
          </Button>

          <div className="auth-link-wrapper">
            <Link to="/register" className="auth-link">
              Don't have an account? <span>Register here</span>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
