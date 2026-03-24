const axios = require('axios');
const { getConfig } = require('../config');

function getClient() {
  const { plex } = getConfig();
  return axios.create({
    baseURL: plex.url,
    params: { 'X-Plex-Token': plex.token },
    headers: { Accept: 'application/json' },
  });
}

async function refreshLibraries() {
  await getClient().get('/library/sections/all/refresh');
}

async function getLibraries() {
  const { data } = await getClient().get('/library/sections');
  return data?.MediaContainer?.Directory || [];
}

async function getIdentity() {
  const { data } = await getClient().get('/identity');
  return data;
}

module.exports = { refreshLibraries, getLibraries, getIdentity };
