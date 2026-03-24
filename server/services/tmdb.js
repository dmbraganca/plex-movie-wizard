const axios = require('axios');
const { getConfig } = require('../config');

const BASE_URL = 'https://api.themoviedb.org/3';

function getClient() {
  const { tmdb } = getConfig();
  return axios.create({
    baseURL: BASE_URL,
    params: { api_key: tmdb.apiKey },
  });
}

async function searchMovies(query) {
  const client = getClient();
  const { data } = await client.get('/search/movie', {
    params: { query, include_adult: false },
  });
  return data.results;
}

async function getMovieDetails(tmdbId) {
  const client = getClient();
  const { data } = await client.get(`/movie/${tmdbId}`);
  return data;
}

module.exports = { searchMovies, getMovieDetails };
