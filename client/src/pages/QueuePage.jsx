import React, { useState, useEffect, useCallback } from 'react';
import { radarr as radarrApi, plex as plexApi } from '../api/index.js';
import QueueTable from '../components/QueueTable.jsx';
import { useNotification } from '../App.jsx';

export default function QueuePage() {
  const notify = useNotification();
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await radarrApi.queue();
      setQueue(data.records || data || []);
    } catch (err) {
      setError('Failed to fetch queue: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQueue();
    const interval = setInterval(fetchQueue, 30000);
    return () => clearInterval(interval);
  }, [fetchQueue]);

  async function handleDelete(id) {
    try {
      await radarrApi.deleteQueue(id);
      setQueue((q) => q.filter((item) => item.id !== id));
      notify('Item removed from queue', 'success');
    } catch (err) {
      notify('Failed to remove: ' + err.message, 'error');
    }
  }

  async function handlePlexScan() {
    setScanning(true);
    try {
      await plexApi.scan();
      notify('Plex library scan triggered!', 'success');
    } catch (err) {
      notify('Plex scan failed: ' + err.message, 'error');
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="queue-page">
      <div className="queue-toolbar">
        <button className="btn btn-secondary" onClick={fetchQueue} disabled={loading}>
          {loading ? 'Loading...' : '↻ Refresh'}
        </button>
        <button className="btn btn-plex" onClick={handlePlexScan} disabled={scanning}>
          {scanning ? 'Scanning...' : '▶ Trigger Plex Scan'}
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="queue-stats">
        <span>{queue.length} item{queue.length !== 1 ? 's' : ''} in queue</span>
        <span className="muted">Auto-refreshes every 30s</span>
      </div>

      <QueueTable items={queue} onDelete={handleDelete} />
    </div>
  );
}
