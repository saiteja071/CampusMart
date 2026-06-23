import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button, Alert, IconButton } from '@mui/material';
import { DoneAll as DoneAllIcon, ArrowBack as ArrowBackIcon, Close as CloseIcon } from '@mui/icons-material';

import API from '../api/axios';
import { useSocket } from '../context/SocketContext';
import '../styles/Notifications.css';

const timeAgo = (dateString) => {
  const now = new Date();
  const past = new Date(dateString);
  const diffMs = now - past;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? 'minute' : 'minutes'} ago`;
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
};

const Notifications = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchNotifications = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await API.get('/notifications');
      if (res.data) {
        setNotifications(res.data);
      } else {
        setError('Failed to load notifications');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Server error. Could not load notifications.');
    } finally {
      setLoading(false);
    }
  };

  const socket = useSocket();

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification) => {
      setNotifications(prev => {
        if (prev.some(n => n._id === notification._id)) return prev;
        return [notification, ...prev];
      });
    };

    socket.on('new_notification', handleNewNotification);

    return () => {
      socket.off('new_notification', handleNewNotification);
    };
  }, [socket]);

  const handleNotificationClick = async (notif) => {
    try {
      if (!notif.isRead) {
        await API.put(`/notifications/${notif._id}/read`);
      }
      navigate(notif.link);
    } catch (err) {
      console.error('Error marking notification as read:', err);

      navigate(notif.link);
    }
  };

  const handleMarkAllAsRead = async () => {
    setError('');
    try {
      await API.put('/notifications/read-all');

      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      setError('Failed to mark all as read. Please try again.');
    }
  };

  const handleDeleteNotification = async (e, id) => {
    e.stopPropagation();
    setError('');
    try {
      await API.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete notification.');
    }
  };

  const unreadExists = notifications.some(n => !n.isRead);

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <div className="header-info">
          <Button
            component={Link}
            to="/listings"
            startIcon={<ArrowBackIcon />}
            color="inherit"
            size="small"
            className="back-btn"
          >
            Back to Marketplace
          </Button>
          <h1 className="notifications-title">My Notifications</h1>
          <p className="notifications-subtitle">Keep track of request requests, updates, and reviews</p>
        </div>
        {unreadExists && (
          <Button
            onClick={handleMarkAllAsRead}
            variant="outlined"
            color="primary"
            startIcon={<DoneAllIcon />}
            className="mark-all-btn"
          >
            Mark all as read
          </Button>
        )}
      </div>

      {error && <Alert severity="error" className="alert" onClose={() => setError('')}>{error}</Alert>}

      {loading ? (
        <p className="loading-text">Loading...</p>
      ) : notifications.length === 0 ? (
        <div className="notifications-empty-state">
          <h2>No notifications yet.</h2>
          <p>We'll notify you when someone wants to buy your listing or updates your requests.</p>
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map((notif) => (
            <div
              key={notif._id}
              className={`notification-item ${notif.isRead ? 'read' : 'unread'}`}
              onClick={() => handleNotificationClick(notif)}
            >
              <div className="notification-content">
                <p className="notification-message">{notif.message}</p>
                <span className="notification-time">{timeAgo(notif.createdAt)}</span>
              </div>
              <div className="notification-actions" onClick={(e) => e.stopPropagation()}>
                {!notif.isRead && <span className="unread-dot"></span>}
                <IconButton
                  onClick={(e) => handleDeleteNotification(e, notif._id)}
                  size="small"
                  className="delete-notif-btn"
                  aria-label="delete notification"
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
