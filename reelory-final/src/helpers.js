// These small functions are shared by the screens and the tests.
export function safeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

export function itemKey(item) {
  return `${item.mediaType}_${item.tmdbId}`;
}

export function yearFromDate(date) {
  return date ? String(date).slice(0, 4) : 'Year unknown';
}

export function niceDate(date) {
  if (!date) return 'Not listed';
  const parts = String(date).split('-');
  if (parts.length !== 3) return String(date);
  return `${parts[1]}/${parts[2]}/${parts[0]}`;
}

export function statusName(status) {
  return ({ want: 'Want to Watch', watching: 'Watching', watched: 'Watched' })[status] || 'Want to Watch';
}

export function cleanNumber(value, low, high) {
  const number = Number(value);
  if (!Number.isFinite(number)) return low;
  return Math.min(high, Math.max(low, Math.trunc(number)));
}

export function posterUrl(path) {
  if (!path || !/^\/[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp)$/i.test(path)) return '';
  return `https://image.tmdb.org/t/p/w342${path}`;
}

export function normalizeMovie(result) {
  return {
    tmdbId: Number(result.id),
    mediaType: result.media_type,
    title: result.title || result.name || 'Untitled',
    posterPath: result.poster_path || '',
    releaseDate: result.release_date || result.first_air_date || '',
    description: result.overview || 'No description available.',
    genres: Array.isArray(result.genres) ? result.genres.map((genre) => genre.name) : [],
    apiRating: Number(result.vote_average || 0),
    providerNames: [],
    providers: [],
    providerLink: '',
    comingDate: '',
    leavingDate: ''
  };
}

export function prepareWatchlistItem(movie, status = 'want') {
  return {
    ...movie,
    status,
    rating: 0,
    notes: '',
    season: 1,
    episode: 1
  };
}

export function listByStatus(items, status) {
  return items.filter((item) => item.status === status)
    .sort((a, b) => a.title.localeCompare(b.title));
}
