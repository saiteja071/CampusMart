import React, { useState, useEffect } from 'react';
import { AppBar, Toolbar, Button, Avatar, Badge, IconButton } from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Logout as LogoutIcon, Storefront as StorefrontIcon, Notifications as NotificationsIcon, Forum as ChatIcon } from '@mui/icons-material';
import { useSocket } from '../context/SocketContext';
import API from '../api/axios';
import '../styles/Navbar.css';

const Navbar = () => {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);

  const fetchUnreadMessagesCount = async () => {
    try {
      const res = await API.get('/conversations/unread-count');
      if (res.data) {
        setUnreadMessagesCount(res.data.count);
      }
    } catch (err) {
      console.error('Error fetching unread messages count:', err);
    }
  };

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setUnreadMessagesCount(0);
      return;
    }

    const fetchUnreadCount = async () => {
      try {
        const res = await API.get('/notifications/unread-count');
        if (res.data) {
          setUnreadCount(res.data.count);
        }
      } catch (err) {
        console.error('Error fetching unread count:', err);
      }
    };

    fetchUnreadCount();
    fetchUnreadMessagesCount();

    const interval = setInterval(() => {
      fetchUnreadCount();
      fetchUnreadMessagesCount();
    }, 30000);

    return () => clearInterval(interval);
  }, [user]);

  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification) => {
      setUnreadCount(prev => prev + 1);
    };

    const handleNewMessageNotification = (message) => {
      if (window.location.pathname !== '/chats') {
        fetchUnreadMessagesCount();
      }
    };

    const handleSyncUnread = () => {
      fetchUnreadMessagesCount();
    };

    socket.on('new_notification', handleNewNotification);
    socket.on('new_message_notification', handleNewMessageNotification);
    window.addEventListener('sync_unread_messages', handleSyncUnread);

    return () => {
      socket.off('new_notification', handleNewNotification);
      socket.off('new_message_notification', handleNewMessageNotification);
      window.removeEventListener('sync_unread_messages', handleSyncUnread);
    };
  }, [socket]);

  return (
    <AppBar position="sticky">
      <Toolbar className="navbar-toolbar">
        {}
        <Link to={user ? "/listings" : "/login"} className="navbar-logo">
          <StorefrontIcon className="navbar-logo-icon" />
          <span className="navbar-logo-text">CampusMart</span>
        </Link>

        {/* Action Buttons */}
        <div className="navbar-actions">
          {user ? (
            <>
              {/* Marketplace Link */}
              <Button
                component={Link}
                to="/listings"
                color="inherit"
              >
                Marketplace
              </Button>

              {/* My Items Link */}
              <Button
                component={Link}
                to="/profile/me/listings"
                color="inherit"
              >
                My Items
              </Button>

              {/* My Requests Link */}
              <Button
                component={Link}
                to="/profile/me/requests"
                color="inherit"
              >
                My Requests
              </Button>

              {/* Chat Link */}
              <IconButton
                component={Link}
                to="/chats"
                color="inherit"
                className="navbar-chat-btn"
                sx={{ mr: 1 }}
              >
                <Badge badgeContent={unreadMessagesCount} color="error">
                  <ChatIcon />
                </Badge>
              </IconButton>

              {}
              <IconButton
                component={Link}
                to="/notifications"
                color="inherit"
                className="navbar-bell-btn"
                sx={{ mr: 1 }}
              >
                <Badge badgeContent={unreadCount} color="error">
                  <NotificationsIcon />
                </Badge>
              </IconButton>

              {}
              <Button
                component={Link}
                to="/profile/me"
                startIcon={
                  user.profilePicture ? (
                    <Avatar
                      src={user.profilePicture}
                      sx={{ width: 30, height: 30 }}
                    />
                  ) : (
                    <Avatar sx={{ width: 30, height: 30 }}>
                      {user.fullName.charAt(0).toUpperCase()}
                    </Avatar>
                  )
                }
                color="inherit"
              >
              </Button>
            </>
          ) : (
            <>
              <Button
                component={Link}
                to="/login"
                color="inherit"
              >
                Login
              </Button>
              <Button
                component={Link}
                to="/register"
                variant="contained"
                color="primary"
              >
                Register
              </Button>
            </>
          )}
        </div>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
