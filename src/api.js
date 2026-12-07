const cache = new Map();
const IMG = 'https://image.tmdb.org/t/p/';
const EMPTY = { results: [], genres: [] };
const API = import.meta.env.VITE_APP_API_ENDPOINT_URL || 'https://api.themoviedb.org/3';
const KEY = import.meta.env.VITE_APP_TMDB_V3_API_KEY || '';
// Same pattern as the original project: the TMDB key is read from a Vite env variable at build time
const get = (p) => {
  if (!KEY) return Promise.resolve(EMPTY);
  const url = `${API}/${p}${p.includes('?') ? '&' : '?'}api_key=${KEY}`;
  return fetch(url).then((r) => (r.ok ? r.json() : EMPTY)).catch(() => EMPTY);
};

export async function loadAll() {
  const [gm, gt, ...lists] = await Promise.all([
    get('genre/movie/list'), get('genre/tv/list'), get('trending/movie/week'), get('movie/top_rated'),
    get('movie/popular'), get('movie/now_playing'), get('movie/popular?page=2'), get('trending/tv/week'), get('tv/popular'),
  ]);
  const names = {};
  [...gm.genres, ...gt.genres].forEach((g) => (names[g.id] = g.name === 'Science Fiction' ? 'Sci‑Fi' : g.name));
  const seen = new Set();
  const out = [];
  lists.forEach((l, i) => l.results.forEach((r) => {
    const tv = i > 4, k = (tv ? 't' : 'm') + r.id;
    if (seen.has(k) || !r.poster_path) return;
    seen.add(k);
    const d = r.release_date || r.first_air_date || '', h = (r.id * 47) % 360;
    out.push({
      id: out.length, tid: r.id, tv, t: r.title || r.name, h, g: names[r.genre_ids[0]] || 'Drama',
      y: d.slice(0, 4), m: Math.round(r.vote_average * 10), s: r.overview || 'No description available.',
      p: IMG + 'w342' + r.poster_path, bd: r.backdrop_path ? IMG + 'w1280' + r.backdrop_path : null,
    });
  }));
  return out;
}

export async function trailerKey(m) {
  const ck = (m.tv ? 't' : 'm') + m.tid;
  if (cache.has(ck)) return cache.get(ck);
  const r = await get(`${m.tv ? 'tv' : 'movie'}/${m.tid}/videos`);
  const v = r.results.filter((x) => x.site === 'YouTube');
  const p = v.find((x) => x.type === 'Trailer') || v.find((x) => x.type === 'Teaser') || v[0];
  cache.set(ck, p ? p.key : null);
  return cache.get(ck);
}

export const ytSrc = (k, full) =>
  `https://www.youtube-nocookie.com/embed/${k}?autoplay=1&modestbranding=1&rel=0&playsinline=1` +
  (full ? '&controls=1' : `&mute=1&controls=0&loop=1&playlist=${k}`);
