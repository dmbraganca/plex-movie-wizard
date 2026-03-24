const express = require('express');
const router = express.Router();
const plex = require('../services/plex');

router.post('/scan', async (req, res) => {
  try {
    await plex.refreshLibraries();
    res.json({ success: true, message: 'Plex library scan triggered' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/libraries', async (req, res) => {
  try {
    res.json(await plex.getLibraries());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
