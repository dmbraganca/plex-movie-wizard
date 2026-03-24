import React from 'react';

const STATUS_CLASS = {
  downloading: 'status-downloading',
  paused: 'status-paused',
  completed: 'status-completed',
  failed: 'status-failed',
  warning: 'status-warning',
  queued: 'status-queued',
  importpending: 'status-completed',
};

export default function StatusBadge({ status }) {
  const key = (status || 'queued').toLowerCase().replace(/\s+/g, '');
  const cls = STATUS_CLASS[key] || 'status-queued';
  return <span className={`status-badge ${cls}`}>{status}</span>;
}
