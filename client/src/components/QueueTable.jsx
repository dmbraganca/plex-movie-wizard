import React from 'react';
import StatusBadge from './StatusBadge.jsx';

function formatSize(bytes) {
  if (!bytes) return 'N/A';
  const gb = bytes / 1024 / 1024 / 1024;
  if (gb >= 1) return gb.toFixed(2) + ' GB';
  return (bytes / 1024 / 1024).toFixed(0) + ' MB';
}

export default function QueueTable({ items, onDelete }) {
  if (!items || items.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📭</div>
        <p>No items in download queue</p>
      </div>
    );
  }

  return (
    <div className="queue-table-wrapper">
      <table className="queue-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Size</th>
            <th>Status</th>
            <th>Progress</th>
            <th>ETA</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const progress =
              item.size > 0
                ? (((item.size - item.sizeleft) / item.size) * 100).toFixed(1)
                : 0;
            const eta = item.timeleft ? item.timeleft.split('.')[0] : '—';

            return (
              <tr key={item.id}>
                <td className="queue-title">{item.title}</td>
                <td className="queue-size">{formatSize(item.size)}</td>
                <td><StatusBadge status={item.status} /></td>
                <td className="queue-progress">
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                  <span className="progress-text">{progress}%</span>
                </td>
                <td className="queue-eta">{eta}</td>
                <td>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => onDelete(item.id)}
                    title="Remove from queue"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
