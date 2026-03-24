const express = require('express');
const router = express.Router();
const { getConfig, saveConfig } = require('../config');
const tmdb = require('../services/tmdb');
const radarr = require('../services/radarr');
const plex = require('../services/plex');

router.get('/', (req, res) => {
  res.json(getConfig());
});

router.put('/', (req, res) => {
  try {
    const current = getConfig();
    const updated = {
      tmdb: { ...current.tmdb, ...req.body.tmdb },
      radarr: { ...current.radarr, ...req.body.radarr },
      plex: { ...current.plex, ...req.body.plex },
    };
    saveConfig(updated);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/test/tmdb', async (req, res) => {
  try {
    await tmdb.searchMovies('test');
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: 'TMDB connection failed: ' + err.message });
  }
});

router.post('/test/radarr', async (req, res) => {
  try {
    await radarr.getSystemStatus();
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: 'Radarr connection failed: ' + err.message });
  }
});

router.post('/test/plex', async (req, res) => {
  try {
    await plex.getIdentity();
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: 'Plex connection failed: ' + err.message });
  }
});

module.exports = router;
