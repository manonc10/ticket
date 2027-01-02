export const GM = { 28: ['action'], 12: ['adventure'], 16: ['animation'], 35: ['comedy'], 80: ['crime'], 99: ['documentary'], 18: ['drama'], 10751: ['family'], 14: ['fantasy'], 36: ['history'], 27: ['horror'], 10402: ['music'], 9648: ['mystery'], 10749: ['romance'], 878: ['scifi'], 53: ['thriller'], 10752: ['war'], 37: ['western'], 10759: ['action', 'adventure'], 10762: ['family'], 10764: ['reality'], 10765: ['scifi', 'fantasy'], 10768: ['war'], 10766: ['drama'] };
export const cut = (s, n = 320) => { s = (s || '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const c = s.slice(0, n); return c.slice(0, c.lastIndexOf(' ')).replace(/[,;:.!?]+$/, '') + '…'; };
export function toRec(d, ty) {
  if (!d) return null;
  const id = d.id, k = ty === 'movie' ? 'm' : 's';
  if ( d.adult || !d.poster_path) return null;
  const g = [...new Set((d.genres || []).flatMap((x) => GM[x.id] || []))];
  const trs = (d.translations && d.translations.translations) || [];
  const fr = trs.find((x) => x.iso_639_1 === 'fr' && x.iso_3166_1 === 'FR') || trs.find((x) => x.iso_639_1 === 'fr');
  const en = d.title || d.name;
  const orig = d.original_title || d.original_name;
  const frt = (fr && (fr.data.title || fr.data.name)) || (d.original_language === 'fr' ? orig : '') || en;
  const date = d.release_date || d.first_air_date || '';
  const rt = ty === 'movie' ? d.runtime : ((d.episode_run_time && d.episode_run_time[0]) || (d.last_episode_to_air && d.last_episode_to_air.runtime) || 0);
  const dir = ty === 'movie' ? (((d.credits || {}).crew || []).filter((c) => c.job === 'Director').map((c) => c.name).slice(0, 2).join(', ')) : ((d.created_by || []).map((c) => c.name).slice(0, 2).join(', '));
  const rec = { i: id, t: k[0], en, fr: frt, oe: cut(d.overview), of: cut((fr && fr.data.overview) || d.overview), y: +date.slice(0, 4) || 0, r: rt || 0, g, p: d.poster_path, v: Math.round(d.vote_average * 10) / 10, vc: d.vote_count, pop: Math.round(d.popularity), l: d.original_language, c: ((d.credits || {}).cast || []).slice(0, 5).map((c) => [c.name, (c.character || '').split(' / ')[0].replace(/\s*\(voice\)/, '')]), d: dir };
  if (ty === 'tv') rec.ns = d.number_of_seasons || 1;
  return rec;
}
