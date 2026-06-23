import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { TextField, Button, Alert } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import '../styles/Auth.css';

const VerifyOTP = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const email = location.state?.email || '';

  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(30);

  useEffect(() => {
    if (!email) {
      navigate('/register');
      return;
    }

    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown, email, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (otp.length !== 6 || !/^\d+$/.test(otp)) {
      setError('OTP must be exactly 6 digits');
      return;
    }

    setLoading(true);

    try {
      const res = await API.post('/auth/verify-otp', { email, otp });
      if (res.data.success) {
        const { token, user } = res.data.data;
        login(user, token);
        navigate('/profile/me');
      } else {
        setError(res.data.message || 'Verification failed');
      }
    } catch (err) {
      setError(err.response?.data?.message ||err.message|| 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await API.post('/auth/resend-otp', { email });
      if (res.data.success) {
        setMessage('New OTP sent to your email');
        setCooldown(30);
      } else {
        setError(res.data.message || 'Resend failed');
      }
    } catch (err) {
      setError(err.response?.data?.message ||err.message||'Failed to resend OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Verify Email</h1>
        <p className="auth-subtitle">
          Enter the 6-digit OTP code sent to: <br />
          <strong style={{ color: 'var(--color-text)' }}>{email}</strong>
        </p>

        {message && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {message}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <TextField
            required
            fullWidth
            label="Verification Code"
            variant="outlined"
            placeholder="123456"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputProps={{
              maxLength: 6,
              style: {
                textAlign: 'center',
                letterSpacing: '8px',
                fontSize: '1.25rem',
                fontWeight: 700,
              }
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
            {loading ? 'Verifying...' : 'Verify OTP'}
          </Button>

          <Button
            fullWidth
            variant="text"
            disabled={cooldown > 0 || loading}
            onClick={handleResend}
            sx={{ mt: 1 }}
          >
            {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default VerifyOTP;
