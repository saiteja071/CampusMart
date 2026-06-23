import React from 'react';
import { Button } from '@mui/material';
import '../styles/ConfirmModal.css';

const ConfirmModal = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDestructive = false
}) => {
  if (!isOpen) return null;

  return (
    <div className="confirm-modal-overlay" onClick={onCancel}>
      <div className="confirm-modal-box" onClick={(e) => e.stopPropagation()}>
        <h3 className="confirm-modal-title">{title}</h3>
        <p className="confirm-modal-message">{message}</p>
        <div className="confirm-modal-actions">
          <Button
            variant="outlined"
            color="inherit"
            onClick={onCancel}
            className="confirm-cancel-btn"
          >
            {cancelText}
          </Button>
          <Button
            variant="contained"
            color={isDestructive ? 'error' : 'success'}
            onClick={onConfirm}
            className="confirm-ok-btn"
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
