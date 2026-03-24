import React, { useState, useEffect, useRef } from 'react';
import { movies as moviesApi } from '../api/index.js';
import MovieCard from '../components/MovieCard.jsx';
import MovieModal from '../components/MovieModal.jsx';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) {
      setResults([]);
      setError('');
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const data = await moviesApi.search(query);
        setResults(data);
      } catch (err) {
        setError(err.message);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 400);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  return (
    <div className="search-page">
      <div className="search-bar-wrapper">
        <input
          className="search-input"
          type="text"
          placeholder="Search for a movie..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        {loading && <div className="search-spinner" />}
      </div>

      {error && <div className="error-message">{error}</div>}

      {results.length > 0 && (
        <div className="movie-grid">
          {results.map((movie) => (
            <MovieCard key={movie.id} movie={movie} onClick={setSelected} />
          ))}
        </div>
      )}

      {!loading && query.trim() && results.length === 0 && !error && (
        <div className="empty-state">
          <div className="empty-icon">🎭</div>
          <p>No movies found for &ldquo;{query}&rdquo;</p>
        </div>
      )}

      {!query && (
        <div className="search-hero">
          <div className="hero-icon">🎬</div>
          <h2>Find your next movie</h2>
          <p>Search by title to add movies to your Plex library via Radarr</p>
        </div>
      )}

      {selected && (
        <MovieModal movie={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
