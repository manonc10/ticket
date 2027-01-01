const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const TTL = 36 * 3600 * 1000;
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const err = (e, status) => json({ error: e }, status);
const KEY = /^[ms]\d{1,9}$/;
const strs = (a, n, re) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && x.length <= 24 && (!re || re.test(x))).slice(0, n) : []);
function cleanMember(m) {
  if (!m || typeof m.id !== 'string' || !/^[a-z0-9]{8,20}$/.test(m.id)) return null;
  const name = String(m.name || '').replace(/[<>]/g, '').trim().slice(0, 20) || '?';
  return { id: m.id, name, providers: (Array.isArray(m.providers) ? m.providers : []).filter((x) => Number.isInteger(x) && x > 0 && x < 1e6).slice(0, 40), never: strs(m.never, 25, /^[a-z]+$/), likes: strs(m.likes, 25, /^[a-z]+$/), seen: strs(m.seen, 400, KEY) };
}
function cleanTonight(t) {
  t = t || {};
  const one = (v, list, d) => (list.includes(v) ? v : d);
  return { who: one(t.who, ['solo', 'duo', 'friends', 'family'], 'friends'), type: one(t.type, ['movie', 'tv', 'any'], 'any'), time: one(t.time, ['ep', '2h', 'all'], 'all'), era: one(t.era, ['any', 'new', 'mid', 'old'], 'any'), moods: strs(t.moods, 8, /^[a-z]+$/) };
}
async function readRoom(store, code, full) {
  const meta = await store.get('meta/' + code, { type: 'json' });
  if (!meta || Date.now() - meta.created > TTL) return null;
  const { blobs } = await store.list({ prefix: 'm/' + code + '/' });
  const members = (await Promise.all(blobs.map((b) => store.get(b.key, { type: 'json' })))).filter(Boolean).sort((a, b) => a.joined - b.joined);
  for (const m of members) {
    if (m.round !== meta.round) { m.votes = {}; m.done = false; }
    delete m.round;
    if (!full) delete m.seen;
  }
  return { ...meta, members };
}
async function sweep(store) {
  const { blobs } = await store.list({ prefix: 'meta/' });
  for (const b of blobs) {
    const meta = await store.get(b.key, { type: 'json' });
    if (meta && Date.now() - meta.created <= TTL) continue;
    const code = b.key.slice(5);
    const ms = await store.list({ prefix: 'm/' + code + '/' });
    for (const m of ms.blobs) await store.delete(m.key);
    await store.delete(b.key);
  }
}
export async function handle(store, req) {
  const url = new URL(req.url);
  if (req.method === 'GET') {
    const code = (url.searchParams.get('code') || '').toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) return err('bad', 400);
    const room = await readRoom(store, code, url.searchParams.get('full') === '1');
    return room ? json(room) : err('notfound', 404);
  }
  if (req.method !== 'POST') return err('bad', 405);
  let b;
  try { const txt = await req.text(); if (txt.length > 40000) return err('bad', 413); b = JSON.parse(txt); } catch (e) { return err('bad', 400); }
  if (b.a === 'create') {
    const m = cleanMember(b.member);
    if (!m) return err('bad', 400);
    const region = ['NZ', 'FR'].includes(b.region) ? b.region : 'NZ';
    try { await sweep(store); } catch (e) {}
    let code = '';
    for (let n = 0; n < 8; n++) {
      code = Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
      if (!(await store.get('meta/' + code, { type: 'json' }))) break;
      code = '';
    }
    if (!code) return err('busy', 503);
    await store.setJSON('meta/' + code, { code, created: Date.now(), host: m.id, region, tonight: cleanTonight(b.tonight), state: 'lobby', round: 0, picks: [] });
    await store.setJSON('m/' + code + '/' + m.id, { ...m, joined: Date.now(), votes: {}, done: false, round: 0 });
    return json(await readRoom(store, code));
  }
  const code = String(b.code || '').toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(code)) return err('bad', 400);
  const meta = await store.get('meta/' + code, { type: 'json' });
  if (!meta || Date.now() - meta.created > TTL) return err('notfound', 404);
  if (b.a === 'join') {
    const m = cleanMember(b.member);
    if (!m) return err('bad', 400);
    const mk = 'm/' + code + '/' + m.id;
    const old = await store.get(mk, { type: 'json' });
    if (!old) { const { blobs } = await store.list({ prefix: 'm/' + code + '/' }); if (blobs.length >= 8) return err('full', 409); }
    await store.setJSON(mk, { ...m, joined: old ? old.joined : Date.now(), votes: old ? old.votes : {}, done: old ? old.done : false, round: old ? old.round : meta.round });
    return json(await readRoom(store, code));
  }
  if (b.a === 'start') {
    if (meta.host !== b.id) return err('forbidden', 403);
    const picks = strs(b.picks, 30, KEY);
    if (!picks.length) return err('bad', 400);
    await store.setJSON('meta/' + code, { ...meta, state: 'vote', round: meta.round + 1, picks });
    return json(await readRoom(store, code));
  }
  if (b.a === 'vote') {
    const mk = 'm/' + code + '/' + String(b.id || '');
    const old = /^[a-z0-9]{8,20}$/.test(String(b.id || '')) ? await store.get(mk, { type: 'json' }) : null;
    if (!old) return err('notfound', 404);
    if (b.round === meta.round && b.votes && typeof b.votes === 'object') {
      const votes = {};
      for (const k of meta.picks) if (k in b.votes) votes[k] = b.votes[k] === 1 ? 1 : 0;
      await store.setJSON(mk, { ...old, votes, done: !!b.done, round: meta.round });
    }
    return json(await readRoom(store, code));
  }
  return err('bad', 400);
}
