const express = require('express');
const cors = require('cors');
const path = require('path');
const { initConfig } = require('./config');

const moviesRouter = require('./routes/movies');
const radarrRouter = require('./routes/radarr');
const plexRouter = require('./routes/plex');
const settingsRouter = require('./routes/settings');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/movies', moviesRouter);
app.use('/api/radarr', radarrRouter);
app.use('/api/plex', plexRouter);
app.use('/api/settings', settingsRouter);

// Serve built client in production
const clientBuildPath = path.join(__dirname, '../client/dist');
app.use(express.static(clientBuildPath));
app.get('*', (req, res) => {
  res.sendFile(path.join(clientBuildPath, 'index.html'));
});

initConfig();

app.listen(PORT, () => {
  console.log(`Plex Movie Wizard running on http://localhost:${PORT}`);
});
