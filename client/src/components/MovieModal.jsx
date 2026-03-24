import React, { useState, useEffect } from 'react';
import { movies as moviesApi, radarr as radarrApi } from '../api/index.js';
import { useNotification } from '../App.jsx';

const IMG_BASE = 'https://image.tmdb.org/t/p/w500';

export default function MovieModal({ movie, onClose }) {
  const notify = useNotification();
  const [details, setDetails] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [rootFolders, setRootFolders] = useState([]);
  const [selectedProfile, setSelectedProfile] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('');
  const [adding, setAdding] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(true);

  useEffect(() => {
    async function load() {
      setLoadingOptions(true);
      try {
        const [det, profs, folders] = await Promise.all([
          moviesApi.details(movie.id),
          radarrApi.profiles(),
          radarrApi.rootFolders(),
        ]);
        setDetails(det);
        setProfiles(profs);
        setRootFolders(folders);
        if (profs.length > 0) setSelectedProfile(String(profs[0].id));
        if (folders.length > 0) setSelectedFolder(folders[0].path);
      } catch (err) {
        // Details may fail if TMDB key not set; still show basic info
        setDetails(movie);
      } finally {
        setLoadingOptions(false);
      }
    }
    load();
  }, [movie.id]);

  async function handleAdd() {
    if (!selectedProfile || !selectedFolder) {
      notify('Select a quality profile and root folder', 'error');
      return;
    }
    setAdding(true);
    try {
      await radarrApi.add({
        tmdbId: movie.id,
        title: movie.title,
        year: movie.release_date ? parseInt(movie.release_date.slice(0, 4)) : 0,
        qualityProfileId: parseInt(selectedProfile),
        rootFolderPath: selectedFolder,
      });
      notify(`"${movie.title}" added to Radarr!`, 'success');
      onClose();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAdding(false);
    }
  }

  const d = details || movie;
  const year = d.release_date ? d.release_date.slice(0, 4) : 'N/A';
  const genres = details?.genres?.map((g) => g.name).join(', ') || '';
  const runtime = details?.runtime ? `${details.runtime} min` : '';

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <div className="modal-body">
          <div className="modal-poster">
            {d.poster_path ? (
              <img src={`${IMG_BASE}${d.poster_path}`} alt={d.title} />
            ) : (
              <div className="no-poster large">No Image</div>
            )}
          </div>
          <div className="modal-details">
            <h2 className="modal-title">{d.title}</h2>
            <div className="modal-meta">
              <span>{year}</span>
              {runtime && <span>{runtime}</span>}
              {d.vote_average > 0 && <span>★ {d.vote_average.toFixed(1)}</span>}
            </div>
            {genres && <div className="modal-genres">{genres}</div>}
            <p className="modal-overview">{d.overview || 'No description available.'}</p>

            <div className="modal-add-section">
              <h3>Add to Radarr</h3>
              {loadingOptions ? (
                <p className="muted">Loading Radarr options...</p>
              ) : (
                <>
                  <div className="form-group">
                    <label>Quality Profile</label>
                    <select
                      value={selectedProfile}
                      onChange={(e) => setSelectedProfile(e.target.value)}
                      disabled={profiles.length === 0}
                    >
                      {profiles.length === 0 ? (
                        <option>No profiles — configure Radarr in Settings</option>
                      ) : (
                        profiles.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))
                      )}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Root Folder</label>
                    <select
                      value={selectedFolder}
                      onChange={(e) => setSelectedFolder(e.target.value)}
                      disabled={rootFolders.length === 0}
                    >
                      {rootFolders.length === 0 ? (
                        <option>No folders — configure Radarr in Settings</option>
                      ) : (
                        rootFolders.map((f) => (
                          <option key={f.id} value={f.path}>{f.path}</option>
                        ))
                      )}
                    </select>
                  </div>
                  <button
                    className="btn btn-primary"
                    onClick={handleAdd}
                    disabled={adding || profiles.length === 0 || rootFolders.length === 0}
                  >
                    {adding ? 'Adding...' : 'Add to Radarr'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
