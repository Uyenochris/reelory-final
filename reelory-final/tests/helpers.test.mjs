import test from 'node:test';
import assert from 'node:assert/strict';
import {
  safeText, itemKey, yearFromDate, statusName,
  cleanNumber, posterUrl, normalizeMovie, listByStatus
} from '../src/helpers.js';

test('movie and TV documents have different IDs', () => {
  assert.equal(itemKey({ mediaType: 'movie', tmdbId: 7 }), 'movie_7');
  assert.equal(itemKey({ mediaType: 'tv', tmdbId: 7 }), 'tv_7');
});
test('text is escaped before it is placed in HTML', () => {
  assert.equal(safeText('<img onerror="go()">'), '&lt;img onerror=&quot;go()&quot;&gt;');
});
test('numbers and labels stay in allowed ranges', () => {
  assert.equal(cleanNumber('50', 0, 10), 10);
  assert.equal(cleanNumber('-5', 0, 10), 0);
  assert.equal(statusName('watched'), 'Watched');
  assert.equal(yearFromDate('2024-09-17'), '2024');
});
test('only valid poster paths are accepted', () => {
  assert.equal(posterUrl('javascript:alert(1)'), '');
  assert.match(posterUrl('/abc123.jpg'), /^https:\/\/image.tmdb.org/);
});
test('TMDB movie and TV titles use the right field', () => {
  assert.equal(normalizeMovie({ id: 1, media_type: 'movie', title: 'Film' }).title, 'Film');
  assert.equal(normalizeMovie({ id: 2, media_type: 'tv', name: 'Series' }).title, 'Series');
});
test('history only shows watched titles', () => {
  const data = [{ title: 'B', status: 'watched' }, { title: 'A', status: 'want' }];
  assert.deepEqual(listByStatus(data, 'watched').map((x) => x.title), ['B']);
});
