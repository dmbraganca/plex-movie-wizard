import React from 'react';

export default function Notification({ message, type }) {
  return (
    <div className={`notification notification-${type}`}>
      <span className="notification-icon">{type === 'success' ? '✓' : '✕'}</span>
      <span>{message}</span>
    </div>
  );
}
