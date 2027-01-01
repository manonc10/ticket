import fs from 'node:fs';
const root = new URL('../', import.meta.url);
const KEY = process.env.TMDB_KEY || fs.readFileSync(new URL('.env', root), 'utf8').match(/TMDB_KEY=(\S+)/)[1];
const REGIONS = {
  NZ: [8, 337, 119, 350, 273, 395, 440, 357, 87, 11, 283, 99],
  FR: [8, 337, 119, 350, 381, 234, 1754, 147, 531, 1899, 283, 11]
};
const PAGES = { movie: 9, tv: 6 };
const GM = { 28: ['action'], 12: ['adventure'], 16: ['animation'], 35: ['comedy'], 80: ['crime'], 99: ['documentary'], 18: ['drama'], 10751: ['family'], 14: ['fantasy'], 36: ['history'], 27: ['horror'], 10402: ['music'], 9648: ['mystery'], 10749: ['romance'], 878: ['scifi'], 53: ['thriller'], 10752: ['war'], 37: ['western'], 10759: ['action', 'adventure'], 10762: ['family'], 10764: ['reality'], 10765: ['scifi', 'fantasy'], 10768: ['war'], 10766: ['drama'] };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(path, q = {}) {
  const u = new URL('https://api.themoviedb.org/3' + path);
  u.searchParams.set('api_key', KEY);
  for (const k in q) u.searchParams.set(k, q[k]);
  for (let n = 0; n < 6; n++) {
    try {
      const r = await fetch(u);
      if (r.status === 429 || r.status >= 500) { await sleep(1500 * (n + 1)); continue; }
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(path + ' ' + r.status);
      return await r.json();
    } catch (e) { if (n === 5) throw e; await sleep(1000 * (n + 1)); }
  }
  throw new Error('abandon ' + path);
}
async function pool(items, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}
const cut = (s, n = 320) => { s = (s || '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const c = s.slice(0, n); return c.slice(0, c.lastIndexOf(' ')).replace(/[,;:.!?]+$/, '') + '…'; };

const avail = {}; const provs = {}; const xmas = {};
for (const reg in REGIONS) {
  provs[reg] = [];
  const names = {};
  for (const ty of ['movie', 'tv']) for (const p of (await get('/watch/providers/' + ty, { watch_region: reg })).results) names[p.provider_id] = p.provider_name;
  const jobs = [];
  for (const pid of REGIONS[reg]) {
    if (!names[pid]) continue;
    provs[reg].push({ id: pid, name: names[pid].replace('Disney Plus', 'Disney+').replace('Apple TV', 'Apple TV+').replace('Paramount Plus', 'Paramount+').replace('Neon TV', 'Neon').replace('Amazon Prime Video', 'Prime Video') });
    for (const ty of ['movie', 'tv']) for (let pg = 1; pg <= PAGES[ty]; pg++) jobs.push({ pid, ty, pg });
    for (const ty of ['movie', 'tv']) for (let pg = 1; pg <= (ty === 'movie' ? 4 : 3); pg++) jobs.push({ pid, ty, pg, q: { sort_by: 'vote_average.desc', 'vote_count.gte': ty === 'movie' ? 500 : 250 } });
    for (let pg = 1; pg <= 3; pg++) jobs.push({ pid, ty: 'movie', pg, q: { sort_by: 'vote_average.desc', 'vote_count.gte': 150, with_genres: 16 } });
    for (const ty of ['movie', 'tv']) for (let pg = 1; pg <= (ty === 'movie' ? 3 : 1); pg++) jobs.push({ pid, ty, pg, xmas: true, q: { with_keywords: '207317|1991|260365', 'vote_count.gte': ty === 'movie' ? 40 : 20 } });
  }
  await pool(jobs, 12, async ({ pid, ty, pg, q, xmas: xm }) => {
    const d = await get('/discover/' + ty, Object.assign({ watch_region: reg, with_watch_providers: pid, with_watch_monetization_types: 'flatrate|free|ads', sort_by: 'popularity.desc', 'vote_count.gte': ty === 'movie' ? 60 : 30, include_adult: 'false', page: pg }, q || {}));
    for (const r of (d && d.results) || []) {
      const k = (ty === 'movie' ? 'm' : 's') + r.id;
      if (xm) xmas[k] = 1;
      ((avail[k] ||= {})[reg] ||= []).includes(pid) || avail[k][reg].push(pid);
    }
  });
  console.log(reg, provs[reg].map((p) => p.name).join(', '));
}
const keys = Object.keys(avail);
console.log('titres a detailler :', keys.length);
const recs = {};
await pool(keys, 16, async (k) => {
  const ty = k[0] === 'm' ? 'movie' : 'tv', id = +k.slice(1);
  const d = await get('/' + ty + '/' + id, { language: 'en-US', append_to_response: 'credits,translations' });
  if (!d || d.adult || !d.poster_path || !d.overview) return;
  const g = [...new Set((d.genres || []).flatMap((x) => GM[x.id] || []))];
  if (!g.length) return;
  const trs = (d.translations && d.translations.translations) || [];
  const fr = trs.find((x) => x.iso_639_1 === 'fr' && x.iso_3166_1 === 'FR') || trs.find((x) => x.iso_639_1 === 'fr');
  const en = d.title || d.name;
  const orig = d.original_title || d.original_name;
  const frt = (fr && (fr.data.title || fr.data.name)) || (d.original_language === 'fr' ? orig : '') || en;
  const date = d.release_date || d.first_air_date || '';
  const rt = ty === 'movie' ? d.runtime : ((d.episode_run_time && d.episode_run_time[0]) || (d.last_episode_to_air && d.last_episode_to_air.runtime) || 0);
  const dir = ty === 'movie' ? ((d.credits.crew || []).filter((c) => c.job === 'Director').map((c) => c.name).slice(0, 2).join(', ')) : ((d.created_by || []).map((c) => c.name).slice(0, 2).join(', '));
  const rec = { i: id, t: k[0], en, fr: frt, oe: cut(d.overview), of: cut((fr && fr.data.overview) || d.overview), y: +date.slice(0, 4) || 0, r: rt || 0, g, p: d.poster_path, v: Math.round(d.vote_average * 10) / 10, vc: d.vote_count, pop: Math.round(d.popularity), l: d.original_language, c: (d.credits.cast || []).slice(0, 5).map((c) => [c.name, (c.character || '').split(' / ')[0].replace(/\s*\(voice\)/, '')]), d: dir };
  if (ty === 'tv') rec.ns = d.number_of_seasons || 1;
  if (xmas[k]) rec.x = 1;
  recs[k] = rec;
});
fs.mkdirSync(new URL('app/catalogue/', root), { recursive: true });
const updated = new Date().toISOString().slice(0, 10);
for (const reg in REGIONS) {
  const titles = keys.filter((k) => recs[k] && avail[k][reg]).map((k) => ({ ...recs[k], a: avail[k][reg] })).sort((a, b) => b.pop - a.pop);
  if (titles.length < 300) throw new Error('catalogue ' + reg + ' trop petit (' + titles.length + '), rien ecrit');
  const file = new URL('app/catalogue/' + reg + '.json', root);
  const tmp = new URL('app/catalogue/' + reg + '.json.tmp', root);
  fs.writeFileSync(tmp, JSON.stringify({ updated, providers: provs[reg], titles }));
  fs.renameSync(tmp, file);
  console.log(reg, titles.length, 'titres', Math.round(fs.statSync(file).size / 1024) + ' Ko');
}
