import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Avatar, TextField, IconButton, Divider, Alert } from '@mui/material';
import { Send as SendIcon, Forum as ForumIcon } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import API from '../api/axios';
import '../styles/Chats.css';

const formatChatTime = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  return date.toDateString() === now.toDateString()
    ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

const getOtherUser = (convo, currentUserId) =>
  convo.participants.find(p => p._id !== currentUserId) || { fullName: 'User', email: '' };

const upsertConvo = (list, conversationId, patch) =>
  list
    .map(c => (c._id === conversationId ? { ...c, ...patch } : c))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

const UserAvatar = ({ user, className }) => (
  <Avatar
    src={user.profilePicture || undefined}
    className={className}
    sx={!user.profilePicture ? { bgcolor: 'var(--color-primary)' } : undefined}
  >
    {!user.profilePicture && user.fullName.charAt(0).toUpperCase()}
  </Avatar>
);

const Chats = () => {
  const { user: currentUser } = useAuth();
  const socket = useSocket();
  const location = useLocation();

  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState('');

  const messagesEndRef = useRef(null);
  const activeConvoRef = useRef(null);
  activeConvoRef.current = activeConversation;

  const syncUnread = () => window.dispatchEvent(new CustomEvent('sync_unread_messages'));

  const markAsRead = useCallback(async (convoId) => {
    try {
      await API.put(`/conversations/${convoId}/read`);
      setConversations(prev => upsertConvo(prev, convoId, { unreadCount: 0 }));
      syncUnread();
    } catch (err) {
      console.error('Error marking conversation as read:', err);
    }
  }, []);

  const fetchConversations = useCallback(async (selectId) => {
    try {
      const res = await API.get('/conversations');
      setConversations(res.data || []);
      setError('');
      const targetId = selectId || location.state?.selectConversationId;
      const found = targetId && res.data?.find(c => c._id === targetId);
      if (found) setActiveConversation(found);
      return res.data || [];
    } catch (err) {
      console.error('Error fetching conversations:', err);
      setError('Failed to load chat history.');
      return [];
    } finally {
      setLoadingConversations(false);
    }
  }, [location.state]);

  useEffect(() => { fetchConversations(); }, [fetchConversations]);

  useEffect(() => {
    if (!activeConversation) return;
    setLoadingMessages(true);
    API.get(`/conversations/${activeConversation._id}/messages`)
      .then(res => { setMessages(res.data || []); setError(''); })
      .catch(err => { console.error('Error fetching messages:', err); setError('Failed to load message history.'); })
      .finally(() => setLoadingMessages(false));
    if (activeConversation.unreadCount > 0) markAsRead(activeConversation._id);
    socket?.emit('join_room', { conversationId: activeConversation._id });
  }, [activeConversation, socket, markAsRead]);

  useEffect(() => {
    if (!socket) return;
    const handleReceiveMessage = (message) => {
      const active = activeConvoRef.current;
      if (active && message.conversationId === active._id) {
        setMessages(prev => prev.some(m => m._id === message._id) ? prev : [...prev, message]);
        if (message.sender !== currentUser._id) markAsRead(active._id);
      }
      setConversations(prev =>
        upsertConvo(prev, message.conversationId, { lastMessage: message, updatedAt: message.createdAt })
      );
    };
    const handleNewMessageNotification = (message) => {
      const active = activeConvoRef.current;
      if (active && message.conversationId === active._id) { markAsRead(active._id); return; }
      setConversations(prev => {
        if (!prev.some(c => c._id === message.conversationId)) {
          fetchConversations().then(syncUnread);
          return prev;
        }
        syncUnread();
        return upsertConvo(prev, message.conversationId, {
          lastMessage: message,
          unreadCount: (prev.find(c => c._id === message.conversationId)?.unreadCount || 0) + 1,
          updatedAt: message.createdAt,
        });
      });
    };
    socket.on('receive_message', handleReceiveMessage);
    socket.on('new_message_notification', handleNewMessageNotification);
    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('new_message_notification', handleNewMessageNotification);
    };
  }, [socket, currentUser, markAsRead, fetchConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSelectConversation = (convo) => {
    setActiveConversation(convo);
    if (convo.unreadCount > 0) markAsRead(convo._id);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation || !socket) return;
    const otherUser = getOtherUser(activeConversation, currentUser._id);
    socket.emit('send_message', {
      conversationId: activeConversation._id,
      receiverId: otherUser._id,
      content: newMessage.trim(),
    });
    setNewMessage('');
  };

  const activeOtherUser = activeConversation ? getOtherUser(activeConversation, currentUser?._id) : null;

  return (
    <div className="chats-container">
      <div className="chats-sidebar">
        <div className="sidebar-header"><h3>Messages</h3></div>
        <Divider className="sidebar-divider" />

        {error && <Alert severity="error" onClose={() => setError('')} sx={{ m: 1 }}>{error}</Alert>}

        {loadingConversations ? (
          <div className="chats-loading">Loading conversations...</div>
        ) : conversations.length === 0 ? (
          <div className="chats-empty-sidebar">
            <ForumIcon className="empty-icon" />
            <p>No chats started yet. Visit listing details or user profiles to message others!</p>
          </div>
        ) : (
          <div className="conversations-list">
            {conversations.map((convo) => {
              const otherUser = getOtherUser(convo, currentUser?._id);
              const isActive = activeConversation?._id === convo._id;
              return (
                <div key={convo._id} className={`conversation-item ${isActive ? 'active' : ''}`} onClick={() => handleSelectConversation(convo)}>
                  <UserAvatar user={otherUser} className="convo-avatar" />
                  <div className="convo-details">
                    <div className="convo-header">
                      <span className="convo-name">{otherUser.fullName}</span>
                      <span className="convo-time">{formatChatTime(convo.lastMessage?.createdAt || convo.updatedAt)}</span>
                    </div>
                    <div className="convo-body-row">
                      <p className="convo-last-msg">{convo.lastMessage?.content || 'No messages yet'}</p>
                      {convo.unreadCount > 0 && <span className="convo-unread-badge">{convo.unreadCount}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="chat-window">
        {activeConversation && activeOtherUser ? (
          <>
            <div className="chat-header">
              <UserAvatar user={activeOtherUser} className="chat-header-avatar" />
              <div className="chat-header-info">
                <h4>{activeOtherUser.fullName}</h4>
                <p>{activeOtherUser.email}</p>
              </div>
            </div>
            <Divider className="chat-divider" />

            <div className="chat-messages">
              {loadingMessages ? (
                <div className="messages-loading">Loading message history...</div>
              ) : (
                <>
                  {messages.map((msg) => {
                    const isMe = msg.sender === currentUser._id;
                    return (
                      <div key={msg._id} className={`message-bubble-row ${isMe ? 'me' : 'them'}`}>
                        <div className={`message-bubble ${isMe ? 'me' : 'them'}`}>
                          <p className="msg-content">{msg.content}</p>
                          <span className="msg-timestamp">
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            <form onSubmit={handleSendMessage} className="chat-input-form">
              <TextField
                placeholder="Type your message..."
                variant="outlined" fullWidth size="small" autoComplete="off"
                value={newMessage} onChange={(e) => setNewMessage(e.target.value)}
                className="chat-input-field"
              />
              <IconButton type="submit" color="primary" className="send-btn" disabled={!newMessage.trim()}>
                <SendIcon />
              </IconButton>
            </form>
          </>
        ) : (
          <div className="chat-empty-window">
            <ForumIcon className="window-empty-icon" />
            <h3>Your Inbox</h3>
            <p>Select a message thread from the sidebar to view details and start chatting.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chats;
