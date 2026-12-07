import './style.css';
import {
  firebaseReady, watchUser, watchMovies, logIn, signUp, browseAsGuest,
  logOut, resetPassword, addMovie, changeMovie, removeMovie
} from './firebase.js';
import { movieApiReady, searchMovies, findMovieDetails } from './tmdb.js';
import {
  safeText, itemKey, yearFromDate, niceDate, statusName, cleanNumber,
  posterUrl, listByStatus
} from './helpers.js';

const app = document.querySelector('#app');
const state = {
  user: null, loading: true, page: 'list', history: [],
  items: [], watchLoading: true, selected: null, details: null,
  results: [], search: '', searching: false, loadingDetails: false,
  authMode: 'login', authEmail: '', busy: false, notice: '', problem: ''
};
let stopWatching = null;

function saved(movie) {
  if (!movie) return null;
  return state.items.find((item) => itemKey(item) === itemKey(movie));
}

function message(text, error = false) {
  state.notice = error ? '' : text;
  state.problem = error ? text : '';
  render();
}

function readableError(error) {
  const code = error?.code || '';
  if (code.includes('invalid-credential') || code.includes('wrong-password')) return 'Check your email and password.';
  if (code.includes('email-already-in-use')) return 'This email already has an account. Sign in instead.';
  if (code.includes('weak-password')) return 'Your password needs at least 6 characters.';
  if (code.includes('operation-not-allowed')) return 'This sign-in choice needs to be enabled in Firebase.';
  if (code.includes('permission-denied')) return 'Firebase did not allow this change. Check the database rules.';
  if (code.includes('network-request-failed')) return 'Check your internet connection and try again.';
  return error?.message || 'Something went wrong. Please try again.';
}

function goTo(page, selected = null) {
  state.history.push({ page: state.page, selected: state.selected, details: state.details });
  state.page = page;
  state.selected = selected;
  state.details = null;
  state.problem = '';
  state.notice = '';
  render();
  window.scrollTo(0, 0);
  if (page === 'details' && selected) loadDetails(selected);
}

function back() {
  const previous = state.history.pop();
  state.page = previous?.page || 'list';
  state.selected = previous?.selected || null;
  state.details = previous?.details || null;
  state.problem = '';
  render();
  window.scrollTo(0, 0);
}

function topBar() {
  const tabs = [
    ['list', 'My List'], ['search', 'Find Movies'], ['streaming', 'Where to Watch']
  ];
  return `<header class="topbar"><div class="topline">
    <div class="brand"><span class="brand-mark">▶</span> Reelory</div>
    <button class="small-button" type="button" data-action="logout">Log out</button>
  </div><div class="signed-in">${state.user?.isAnonymous ? 'Browsing as guest' : safeText(state.user?.email)}</div>
  <nav class="main-nav" aria-label="Main pages">${tabs.map(([page, label]) =>
    `<button type="button" class="nav-button ${state.page === page ? 'active' : ''}" data-page="${page}">${label}</button>`
  ).join('')}</nav></header>`;
}

function backButton() {
  return `<button class="back-button" type="button" data-action="back">← Back</button>`;
}

function poster(movie) {
  const url = posterUrl(movie.posterPath);
  return url
    ? `<img class="poster" loading="lazy" src="${url}" alt="Poster for ${safeText(movie.title)}">`
    : `<div class="poster poster-empty" aria-label="Poster not available">Poster</div>`;
}

function shortInfo(movie) {
  const type = movie.mediaType === 'tv' ? 'TV Show' : 'Movie';
  return `${type} · ${safeText(yearFromDate(movie.releaseDate))}`;
}

function movieCard(movie, location) {
  const has = Boolean(saved(movie));
  const provider = (movie.providerNames || []).slice(0, 2).join(', ');
  let extra = '';
  if (location === 'list' || location === 'history') {
    extra = `<p class="small-muted">${safeText(statusName(movie.status))}${movie.mediaType === 'tv' && movie.status === 'watching' ? ` · Season ${cleanNumber(movie.season, 1, 999)}, Episode ${cleanNumber(movie.episode, 1, 9999)}` : ''}</p>
    ${provider ? `<p class="small-muted">Watch on: ${safeText(provider)}</p>` : ''}
    <div class="card-buttons"><button class="primary-button" type="button" data-action="open" data-id="${itemKey(movie)}">Open Movie</button>
    <button class="danger-button" type="button" data-action="remove" data-id="${itemKey(movie)}">Remove</button></div>`;
  } else if (location === 'streaming') {
    extra = `<p class="small-muted">${provider ? `Watch on: ${safeText(provider)}` : 'Open to check streaming services'}</p>
    <button class="primary-button" type="button" data-action="open" data-id="${itemKey(movie)}">See Where to Watch</button>`;
  } else {
    extra = `<div class="card-buttons"><button class="primary-button" type="button" data-action="add" data-id="${itemKey(movie)}" ${has ? 'disabled' : ''}>${has ? 'Already in My List' : 'Add to My List'}</button>
    <button class="outline-button" type="button" data-action="open" data-id="${itemKey(movie)}">Details</button></div>`;
  }
  return `<article class="movie-card">${poster(movie)}<div class="movie-info">
    <h3>${safeText(movie.title)}</h3><p class="small-muted">${shortInfo(movie)}</p>${extra}
    </div></article>`;
}

function welcome() {
  const register = state.authMode === 'signup';
  return `<div class="welcome-wrap"><div class="welcome-box">
    <div class="brand center-brand"><span class="brand-mark">▶</span> Reelory</div>
    <h1>Movies and TV shows, all in one place.</h1>
    <p>Save what you want to watch. Keep track of what you finish.</p>
    ${state.problem ? `<p class="alert error" role="alert">${safeText(state.problem)}</p>` : ''}
    ${!firebaseReady ? `<p class="alert error" role="alert">Firebase has not been connected yet. See the setup steps in the README.</p>` : ''}
    <form id="auth-form" class="stack-form">
      <label for="email">Email address</label>
      <input id="email" name="email" type="email" autocomplete="email" placeholder="name@example.com" value="${safeText(state.authEmail)}" required>
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="${register ? 'new-password' : 'current-password'}" placeholder="At least 6 characters" minlength="6" required>
      <button class="primary-button full" type="submit" ${!firebaseReady || state.busy ? 'disabled' : ''}>${register ? 'Create account' : 'Log in'}</button>
    </form>
    <button class="text-button" type="button" data-action="toggle-auth">${register ? 'Already have an account? Log in' : 'New here? Create an account'}</button>
    ${!register ? `<button class="text-button" type="button" data-action="reset-password">Forgot password?</button>` : ''}
    <div class="or-line">or</div>
    <button class="outline-button full" type="button" data-action="guest" ${!firebaseReady || state.busy ? 'disabled' : ''}>Continue as Guest</button>
    <p class="tiny-muted">Guest lists may be lost after you log out. Create an account to keep your list.</p>
  </div></div>`;
}

function listPage() {
  const want = listByStatus(state.items, 'want');
  const watching = listByStatus(state.items, 'watching');
  return `<section class="page-heading"><h1>My List</h1><p>Your saved movies and TV shows.</p></section>
    ${state.watchLoading ? '<p class="info-box">Loading your saved list...</p>' : ''}
    ${!state.watchLoading && state.items.length === 0 ? `<div class="empty"><h2>Your list is empty.</h2><p>Find a movie or TV show and add it here.</p>
      <button class="primary-button" data-page="search" type="button">Find Movies</button></div>` : ''}
    ${watching.length ? `<section><h2>Watching Now</h2><div class="card-grid">${watching.map((m) => movieCard(m, 'list')).join('')}</div></section>` : ''}
    ${want.length ? `<section><h2>Want to Watch</h2><div class="card-grid">${want.map((m) => movieCard(m, 'list')).join('')}</div></section>` : ''}
    <div class="section-actions"><button type="button" class="outline-button" data-page="history">See Watched History</button>
    <button type="button" class="outline-button" data-page="search">Find More Movies</button></div>`;
}

function searchPage() {
  return `${backButton()}<section class="page-heading"><h1>Find Movies & TV Shows</h1><p>Type a name and press Search.</p></section>
    <form id="search-form" class="search-form"><label for="search-text">Movie or TV show name</label>
      <div class="search-row"><input id="search-text" name="search" type="search" placeholder="Example: Toy Story" value="${safeText(state.search)}" required>
      <button class="primary-button" type="submit" ${state.searching || !movieApiReady ? 'disabled' : ''}>Search</button></div></form>
    ${!movieApiReady ? '<p class="alert error">TMDB has not been connected yet. See the README setup steps.</p>' : ''}
    ${state.searching ? '<p class="info-box" role="status">Searching for movies...</p>' : ''}
    ${state.search && !state.searching ? `<h2>Results for “${safeText(state.search)}”</h2>${state.results.length ? `<div class="card-grid">${state.results.map((m) => movieCard(m, 'search')).join('')}</div>` : '<p class="info-box">No movies found. Try another name.</p>'}` : ''}`;
}

function streamingPage() {
  return `${backButton()}<section class="page-heading"><h1>Where to Watch</h1><p>Open a saved movie to see streaming services in the United States.</p></section>
    ${!state.items.length ? `<div class="empty"><p>Save a movie first to check where to watch it.</p>
    <button type="button" class="primary-button" data-page="search">Find Movies</button></div>` :
    `<div class="card-grid">${[...state.items].sort((a, b) => a.title.localeCompare(b.title)).map((m) => movieCard(m, 'streaming')).join('')}</div>`}`;
}

function historyPage() {
  const history = listByStatus(state.items, 'watched');
  return `${backButton()}<section class="page-heading"><h1>Watched History</h1><p>Movies and TV shows you've finished.</p></section>
    ${history.length ? `<div class="card-grid">${history.map((m) => movieCard(m, 'history')).join('')}</div>` :
    '<p class="info-box">Nothing here yet. Mark a movie as Watched to see it here.</p>'}`;
}

function providerLink(link) {
  try {
    const url = new URL(link);
    return url.protocol === 'https:' && (url.hostname === 'themoviedb.org' || url.hostname === 'www.themoviedb.org') ? url.href : '';
  } catch { return ''; }
}

function detailsPage() {
  const movie = state.details || saved(state.selected) || state.selected;
  if (!movie) return `${backButton()}<p>Movie not found.</p>`;
  const isSaved = Boolean(saved(movie));
  const services = movie.providers || [];
  const streamingList = services.length
    ? `<ul class="service-list">${services.map((provider) => `<li><strong>${safeText(provider.name)}</strong> — ${safeText(provider.kind)}</li>`).join('')}</ul>`
    : '<p class="small-muted">No streaming services were listed for the United States.</p>';
  const link = providerLink(movie.providerLink);
  return `${backButton()}<section class="details-head">${poster(movie)}<div>
    <h1>${safeText(movie.title)}</h1><p class="small-muted">${shortInfo(movie)}</p>
    <p>${safeText(movie.description || 'No description available.')}</p>
    <p><strong>Genre:</strong> ${movie.genres?.length ? safeText(movie.genres.join(', ')) : 'Not listed'}</p>
    <p><strong>Release date:</strong> ${safeText(niceDate(movie.releaseDate))}</p>
    <p><strong>TMDB rating:</strong> ${movie.apiRating ? `${Number(movie.apiRating).toFixed(1)}/10` : 'Not rated yet'}</p>
  </div></section>
  <section class="panel"><h2>Where to Watch</h2>${state.loadingDetails ? '<p>Checking streaming services...</p>' : streamingList}
    ${link ? `<p><a class="provider-link" href="${safeText(link)}" target="_blank" rel="noopener noreferrer">More streaming options</a></p>` : ''}
    <p class="tiny-muted">U.S. availability from TMDB / JustWatch. Coming and leaving dates are shown only if a data source provides them.</p>
    <p class="small-muted"><strong>Coming to streaming:</strong> ${movie.comingDate ? safeText(niceDate(movie.comingDate)) : 'Date not provided'}</p>
    <p class="small-muted"><strong>Leaving streaming:</strong> ${movie.leavingDate ? safeText(niceDate(movie.leavingDate)) : 'Date not provided'}</p>
  </section>
  ${isSaved ? `<section class="panel"><h2>My Watchlist Details</h2>
      <p><strong>Status:</strong> ${safeText(statusName(saved(movie).status))}</p>
      <p><strong>My rating:</strong> ${saved(movie).rating ? `${cleanNumber(saved(movie).rating, 0, 10)}/10` : 'Not rated yet'}</p>
      <p><strong>My notes:</strong> ${safeText(saved(movie).notes || 'No notes yet')}</p>
      ${movie.mediaType === 'tv' ? `<p><strong>TV progress:</strong> Season ${cleanNumber(saved(movie).season, 1, 999)}, Episode ${cleanNumber(saved(movie).episode, 1, 9999)}</p>` : ''}
      <button class="primary-button" type="button" data-action="edit">Change My Details</button>
      <button class="danger-button" type="button" data-action="remove" data-id="${itemKey(movie)}">Remove From My List</button>
    </section>` : `<button class="primary-button full" type="button" data-action="add" data-id="${itemKey(movie)}">Add to My List</button>`}`;
}

function editPage() {
  const movie = saved(state.selected);
  if (!movie) return `${backButton()}<p>Movie not found in your list.</p>`;
  return `${backButton()}<section class="page-heading"><h1>Change My Details</h1><p>${safeText(movie.title)}</p></section>
    <form id="edit-form" class="panel stack-form">
      <label for="status">Have you watched this?</label>
      <select id="status" name="status">
        <option value="want" ${movie.status === 'want' ? 'selected' : ''}>Want to Watch</option>
        <option value="watching" ${movie.status === 'watching' ? 'selected' : ''}>Watching Now</option>
        <option value="watched" ${movie.status === 'watched' ? 'selected' : ''}>Watched</option>
      </select>
      ${movie.mediaType === 'tv' ? `<div class="two-fields"><div><label for="season">Season</label><input id="season" name="season" type="number" min="1" max="999" value="${cleanNumber(movie.season, 1, 999)}"></div>
        <div><label for="episode">Episode</label><input id="episode" name="episode" type="number" min="1" max="9999" value="${cleanNumber(movie.episode, 1, 9999)}"></div></div>` : ''}
      <label for="rating">My Rating</label>
      <select name="rating" id="rating">${Array.from({ length: 11 }, (_, number) => `<option value="${number}" ${cleanNumber(movie.rating, 0, 10) === number ? 'selected' : ''}>${number === 0 ? 'Not rated' : `${number} out of 10`}</option>`).join('')}</select>
      <label for="notes">My Notes</label>
      <textarea id="notes" name="notes" rows="4" maxlength="1000" placeholder="What did you think?">${safeText(movie.notes)}</textarea>
      <button class="primary-button full" type="submit" ${state.busy ? 'disabled' : ''}>Save Changes</button>
      <button class="outline-button full" type="button" data-action="back">Back Without Saving</button>
    </form>`;
}

function appFooter() {
  return `<footer class="footer">Movie information from <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">TMDB</a>.
  Streaming information provided by JustWatch via TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.</footer>`;
}

function render() {
  if (state.loading) {
    app.innerHTML = '<div class="loading-screen">Loading Reelory...</div>';
    return;
  }
  if (!state.user || state.page === 'welcome') {
    app.innerHTML = welcome();
    return;
  }
  const pages = {
    list: listPage, search: searchPage, streaming: streamingPage,
    history: historyPage, details: detailsPage, edit: editPage
  };
  const page = (pages[state.page] || listPage)();
  app.innerHTML = `${topBar()}<main class="main-content">
    ${state.notice ? `<div class="alert success" role="status">${safeText(state.notice)}</div>` : ''}
    ${state.problem ? `<div class="alert error" role="alert">${safeText(state.problem)}</div>` : ''}
    ${page}</main>${appFooter()}`;
}

async function loadDetails(movie) {
  if (!movieApiReady) return;
  state.loadingDetails = true;
  render();
  try {
    const details = await findMovieDetails(movie);
    if (state.page !== 'details' || itemKey(movie) !== itemKey(state.selected)) return;
    state.details = details;
    // If this item was already saved, refresh its streaming details in Firestore.
    if (saved(movie)) {
      await changeMovie(state.user.uid, movie, {
        providerNames: details.providerNames,
        providers: details.providers,
        providerLink: details.providerLink,
        genres: details.genres,
        apiRating: details.apiRating,
        posterPath: details.posterPath,
        description: details.description,
        releaseDate: details.releaseDate
      });
    }
  } catch (error) {
    if (state.page === 'details') state.problem = readableError(error);
  } finally {
    state.loadingDetails = false;
    render();
  }
}

function movieFromId(id) {
  return state.items.find((item) => itemKey(item) === id) ||
    state.results.find((item) => itemKey(item) === id) ||
    (state.selected && itemKey(state.selected) === id ? state.selected : null);
}

async function withBusy(action) {
  if (state.busy) return;
  state.busy = true;
  render();
  try { await action(); }
  catch (error) { state.problem = readableError(error); }
  finally { state.busy = false; render(); }
}

app.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const page = button.dataset.page;
  if (page) { if (page !== state.page) goTo(page); return; }
  const action = button.dataset.action;
  if (!action) return;
  if (action === 'back') { back(); return; }
  if (action === 'toggle-auth') {
    state.authMode = state.authMode === 'login' ? 'signup' : 'login';
    state.problem = '';
    render();
    return;
  }
  if (action === 'guest') {
    await withBusy(async () => { await browseAsGuest(); });
    return;
  }
  if (action === 'reset-password') {
    const email = document.querySelector('#email')?.value.trim();
    if (!email) { message('Enter your email address first.', true); return; }
    await withBusy(async () => {
      await resetPassword(email);
      message('If that account exists, a reset email will be sent.');
    });
    return;
  }
  if (action === 'logout') {
    await withBusy(async () => { await logOut(); });
    return;
  }
  if (action === 'open') {
    const movie = movieFromId(button.dataset.id);
    if (movie) goTo('details', movie);
    return;
  }
  if (action === 'add') {
    const movie = movieFromId(button.dataset.id);
    if (!movie || saved(movie)) return;
    await withBusy(async () => {
      let fullMovie = movie;
      if (movieApiReady && !(movie.providers || []).length) {
        fullMovie = await findMovieDetails(movie);
      }
      await addMovie(state.user.uid, fullMovie, 'want');
      state.history = [];
      state.page = 'list';
      state.selected = null;
      state.details = null;
      state.notice = `${fullMovie.title} was added to My List.`;
      state.problem = '';
    });
    return;
  }
  if (action === 'edit') {
    if (state.selected && saved(state.selected)) goTo('edit', state.selected);
    return;
  }
  if (action === 'remove') {
    const movie = movieFromId(button.dataset.id);
    if (!movie) return;
    if (!window.confirm(`Remove ${movie.title} from My List?`)) return;
    await withBusy(async () => {
      await removeMovie(state.user.uid, movie);
      state.history = [];
      state.page = 'list';
      state.selected = null;
      state.details = null;
      state.notice = `${movie.title} was removed.`;
      state.problem = '';
    });
  }
});

app.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'auth-form') {
    if (!firebaseReady) return;
    const fields = new FormData(form);
    const email = String(fields.get('email') || '').trim();
    const password = String(fields.get('password') || '');
    state.authEmail = email;
    await withBusy(async () => {
      if (state.authMode === 'signup') await signUp(email, password);
      else await logIn(email, password);
    });
  }
  if (form.id === 'search-form') {
    const query = String(new FormData(form).get('search') || '').trim();
    if (!query || !movieApiReady) return;
    state.search = query;
    state.searching = true;
    state.results = [];
    state.problem = '';
    render();
    try { state.results = await searchMovies(query); }
    catch (error) { state.problem = readableError(error); }
    finally { state.searching = false; render(); }
  }
  if (form.id === 'edit-form') {
    const movie = saved(state.selected);
    if (!movie) return;
    const fields = new FormData(form);
    await withBusy(async () => {
      const changes = {
        status: ['want', 'watching', 'watched'].includes(fields.get('status')) ? fields.get('status') : 'want',
        rating: cleanNumber(fields.get('rating'), 0, 10),
        notes: String(fields.get('notes') || '').trim().slice(0, 1000)
      };
      if (movie.mediaType === 'tv') {
        changes.season = cleanNumber(fields.get('season'), 1, 999);
        changes.episode = cleanNumber(fields.get('episode'), 1, 9999);
      }
      await changeMovie(state.user.uid, movie, changes);
      back();
      state.notice = 'Your changes were saved.';
      state.problem = '';
    });
  }
});

watchUser((user) => {
  if (stopWatching) stopWatching();
  state.user = user;
  state.loading = false;
  state.problem = '';
  state.notice = '';
  state.items = [];
  state.history = [];
  state.selected = null;
  state.details = null;
  state.page = user ? 'list' : 'welcome';
  state.watchLoading = Boolean(user);
  render();
  if (user) {
    stopWatching = watchMovies(user.uid, (items) => {
      state.items = items;
      state.watchLoading = false;
      render();
    }, (error) => {
      state.watchLoading = false;
      message(readableError(error), true);
    });
  }
});
