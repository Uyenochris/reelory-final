import { normalizeMovie } from './helpers.js';

const apiKey = import.meta.env.VITE_TMDB_API_KEY;
export const movieApiReady = Boolean(apiKey);

async function getFromTmdb(path, values = {}) {
  if (!apiKey) throw new Error('Movie search needs a TMDB API key.');
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  url.searchParams.set('api_key', apiKey);
  url.searchParams.set('language', 'en-US');
  for (const [key, value] of Object.entries(values)) url.searchParams.set(key, String(value));
  const response = await fetch(url);
  if (!response.ok) throw new Error('Movie information is unavailable. Try again.');
  return response.json();
}

export async function searchMovies(text) {
  const result = await getFromTmdb('/search/multi', {
    query: text.trim(), include_adult: 'false', page: 1
  });
  return (result.results || [])
    .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
    .slice(0, 18)
    .map(normalizeMovie);
}

export async function findMovieDetails(movie) {
  const path = `/${movie.mediaType}/${movie.tmdbId}`;
  const [details, providers] = await Promise.all([
    getFromTmdb(path), getFromTmdb(`${path}/watch/providers`)
  ]);
  const current = normalizeMovie({ ...details, media_type: movie.mediaType });
  const usa = providers.results?.US || {};
  const services = [];
  const seen = new Set();
  // Streaming is shown first. Rental and purchase options are separate.
  for (const [kind, label] of [
    ['flatrate', 'Subscription'], ['free', 'Free'],
    ['ads', 'Free with ads'], ['rent', 'Rent'], ['buy', 'Buy']
  ]) {
    for (const provider of usa[kind] || []) {
      const key = `${kind}:${provider.provider_id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      services.push({ name: provider.provider_name, kind: label });
    }
  }
  return {
    ...current,
    providers: services,
    providerNames: services.filter((service) => service.kind === 'Subscription').map((service) => service.name),
    providerLink: typeof usa.link === 'string' ? usa.link : '',
    // TMDB does not provide dependable arrival/departure dates.
    comingDate: '',
    leavingDate: ''
  };
}
