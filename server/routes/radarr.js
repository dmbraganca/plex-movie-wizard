const express = require('express');
const router = express.Router();
const radarr = require('../services/radarr');

router.get('/profiles', async (req, res) => {
  try {
    res.json(await radarr.getQualityProfiles());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/rootfolders', async (req, res) => {
  try {
    res.json(await radarr.getRootFolders());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/add', async (req, res) => {
  try {
    res.json(await radarr.addMovie(req.body));
  } catch (err) {
    const status = err.response?.status === 400 ? 400 : 500;
    const message =
      err.response?.data?.[0]?.errorMessage || err.response?.data?.message || err.message;
    res.status(status).json({ error: message });
  }
});

router.get('/queue', async (req, res) => {
  try {
    res.json(await radarr.getQueue());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/queue/:id', async (req, res) => {
  try {
    const blacklist = req.query.blacklist === 'true';
    await radarr.deleteQueueItem(req.params.id, blacklist);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/movies', async (req, res) => {
  try {
    res.json(await radarr.getMovies());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
