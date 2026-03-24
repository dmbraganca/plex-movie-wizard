const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Request failed: ${res.status}`);
  return data;
}

export const movies = {
  search: (q) => request(`/movies/search?q=${encodeURIComponent(q)}`),
  details: (tmdbId) => request(`/movies/${tmdbId}`),
};

export const radarr = {
  profiles: () => request('/radarr/profiles'),
  rootFolders: () => request('/radarr/rootfolders'),
  add: (movie) => request('/radarr/add', { method: 'POST', body: movie }),
  queue: () => request('/radarr/queue'),
  deleteQueue: (id, blacklist = false) =>
    request(`/radarr/queue/${id}?blacklist=${blacklist}`, { method: 'DELETE' }),
  movies: () => request('/radarr/movies'),
};

export const plex = {
  scan: () => request('/plex/scan', { method: 'POST' }),
  libraries: () => request('/plex/libraries'),
};

export const settings = {
  get: () => request('/settings'),
  save: (config) => request('/settings', { method: 'PUT', body: config }),
  testTmdb: () => request('/settings/test/tmdb', { method: 'POST' }),
  testRadarr: () => request('/settings/test/radarr', { method: 'POST' }),
  testPlex: () => request('/settings/test/plex', { method: 'POST' }),
};
