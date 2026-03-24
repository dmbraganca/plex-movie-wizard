import React from 'react';

const IMG_BASE = 'https://image.tmdb.org/t/p/w300';

export default function MovieCard({ movie, onClick }) {
  const { title, release_date, poster_path, vote_average } = movie;
  const year = release_date ? release_date.slice(0, 4) : 'N/A';
  const rating = vote_average ? vote_average.toFixed(1) : null;

  return (
    <div className="movie-card" onClick={() => onClick(movie)}>
      <div className="movie-poster">
        {poster_path ? (
          <img src={`${IMG_BASE}${poster_path}`} alt={title} loading="lazy" />
        ) : (
          <div className="no-poster">No Image</div>
        )}
        {rating && <div className="movie-rating">★ {rating}</div>}
      </div>
      <div className="movie-info">
        <div className="movie-title">{title}</div>
        <div className="movie-year">{year}</div>
      </div>
    </div>
  );
}
