const axios = require('axios');
const { getConfig } = require('../config');

function getClient() {
  const { radarr } = getConfig();
  return axios.create({
    baseURL: `${radarr.url}/api/v3`,
    headers: { 'X-Api-Key': radarr.apiKey },
  });
}

async function getQualityProfiles() {
  const { data } = await getClient().get('/qualityProfile');
  return data;
}

async function getRootFolders() {
  const { data } = await getClient().get('/rootFolder');
  return data;
}

async function addMovie({ tmdbId, title, year, qualityProfileId, rootFolderPath }) {
  const { data } = await getClient().post('/movie', {
    tmdbId,
    title,
    year,
    qualityProfileId,
    rootFolderPath,
    monitored: true,
    addOptions: { searchForMovie: true },
  });
  return data;
}

async function getQueue() {
  const { data } = await getClient().get('/queue', { params: { pageSize: 100 } });
  return data;
}

async function deleteQueueItem(id, blacklist = false) {
  await getClient().delete(`/queue/${id}`, { params: { blacklist } });
}

async function getMovies() {
  const { data } = await getClient().get('/movie');
  return data;
}

async function getSystemStatus() {
  const { data } = await getClient().get('/system/status');
  return data;
}

module.exports = {
  getQualityProfiles,
  getRootFolders,
  addMovie,
  getQueue,
  deleteQueueItem,
  getMovies,
  getSystemStatus,
};
