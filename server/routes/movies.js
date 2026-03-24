const express = require('express');
const router = express.Router();
const tmdb = require('../services/tmdb');

router.get('/search', async (req, res) => {
  const { q } = req.query;
  if (!q || !q.trim()) return res.json([]);
  try {
    res.json(await tmdb.searchMovies(q.trim()));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:tmdbId', async (req, res) => {
  try {
    res.json(await tmdb.getMovieDetails(req.params.tmdbId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
