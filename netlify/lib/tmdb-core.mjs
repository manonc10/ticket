import { toRec } from './tmdb-rec.mjs';
const json = (o, status = 200, cache = 0) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': cache ? 'public, max-age=' + cache : 'no-store' } });
async function get(key, path, q) {
  const u = new URL('https://api.themoviedb.org/3' + path);
  u.searchParams.set('api_key', key);
  for (const k in q) u.searchParams.set(k, q[k]);
  const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('tmdb ' + r.status);
  return r.json();
}
export async function handleTmdb(req, key) {
  if (req.method !== 'GET') return json({ error: 'bad' }, 405);
  if (!key) return json({ error: 'nokey' }, 503);
  const u = new URL(req.url), q = (u.searchParams.get('q') || '').trim().slice(0, 60), k = u.searchParams.get('k') || '';
  const fr = u.searchParams.get('lang') === 'fr', reg = u.searchParams.get('region') === 'FR' ? 'FR' : 'NZ';
  try {
    if (/^[ms]\d{1,9}$/.test(k)) {
      const ty = k[0] === 'm' ? 'movie' : 'tv';
      const d = await get(key, '/' + ty + '/' + k.slice(1), { language: 'en-US', append_to_response: 'credits,translations,watch/providers' });
      const rec = toRec(d, ty);
      if (!rec) return json({ error: 'notfound' }, 404);
      const wp = ((d['watch/providers'] || {}).results || {})[reg] || {};
      rec.a = [...new Set(['flatrate', 'free', 'ads'].flatMap((m) => (wp[m] || []).map((p) => p.provider_id)))];
      return json({ title: rec }, 200, 86400);
    }
    if (q.length < 2) return json({ error: 'bad' }, 400);
    const d = await get(key, '/search/multi', { query: q, language: fr ? 'fr-FR' : 'en-US', include_adult: 'false', page: 1 });
    const results = ((d && d.results) || []).filter((r) => (r.media_type === 'movie' || r.media_type === 'tv') && r.poster_path && !r.adult).slice(0, 20).map((r) => ({ k: (r.media_type === 'movie' ? 'm' : 's') + r.id, ti: r.title || r.name || '', y: +String(r.release_date || r.first_air_date || '').slice(0, 4) || 0, p: r.poster_path }));
    return json({ results }, 200, 3600);
  } catch (e) { return json({ error: 'net' }, 502); }
}
