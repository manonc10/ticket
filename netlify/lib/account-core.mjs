import crypto from 'node:crypto';
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const err = (e, status) => json({ error: e }, status);
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const scrypt = (pw, salt) => new Promise((res, rej) => crypto.scrypt(pw, salt, 32, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? rej(e) : res(k.toString('hex')))));
const MAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,180}\.[a-z]{2,}$/;
const MAX = 400000;
const LOCK = 15 * 60 * 1000;
async function session(store, uid) {
  const token = crypto.randomBytes(32).toString('hex');
  await store.setJSON('t/' + sha(token), { u: uid, created: Date.now() });
  return token;
}
async function who(store, token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
  const t = await store.get('t/' + sha(token), { type: 'json' });
  return t ? t.u : null;
}
export async function handleAccount(store, req, adminKey) {
  if (req.method !== 'POST') return err('bad', 405);
  let b;
  try { const txt = await req.text(); if (txt.length > MAX + 2000) return err('big', 413); b = JSON.parse(txt); } catch (e) { return err('bad', 400); }
  const a = b && b.a;
  if (a === 'signup' || a === 'login' || a === 'reset') {
    const email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
    if (!MAIL.test(email) || pw.length < 8 || pw.length > 200) return err('bad', 400);
    const uid = sha('ticket:' + email), ukey = 'u/' + uid;
    const u = await store.get(ukey, { type: 'json' });
    if (a === 'reset') {
      if (!adminKey || typeof b.admin !== 'string' || sha(b.admin) !== sha(adminKey)) return err('forbidden', 403);
      if (!u) return err('notfound', 404);
      const salt = crypto.randomBytes(16).toString('hex');
      await store.setJSON(ukey, { ...u, salt, hash: await scrypt(pw, salt), fails: 0, lock: 0 });
      return json({ ok: true });
    }
    if (a === 'signup') {
      if (u) return err('exists', 409);
      const salt = crypto.randomBytes(16).toString('hex');
      await store.setJSON(ukey, { email, salt, hash: await scrypt(pw, salt), created: Date.now(), fails: 0, lock: 0 });
      return json({ email, token: await session(store, uid), rev: 0, state: null });
    }
    if (!u) return err('wrong', 401);
    if (u.lock && Date.now() < u.lock) return err('locked', 429);
    const h = await scrypt(pw, u.salt);
    if (!crypto.timingSafeEqual(Buffer.from(h), Buffer.from(u.hash))) {
      const fails = (u.fails || 0) + 1;
      await store.setJSON(ukey, { ...u, fails: fails >= 8 ? 0 : fails, lock: fails >= 8 ? Date.now() + LOCK : 0 });
      return err('wrong', 401);
    }
    if (u.fails || u.lock) await store.setJSON(ukey, { ...u, fails: 0, lock: 0 });
    const d = await store.get('d/' + uid, { type: 'json' });
    return json({ email, token: await session(store, uid), rev: d ? d.rev : 0, state: d ? d.state : null });
  }
  const uid = await who(store, b.token);
  if (!uid) return err('auth', 401);
  if (a === 'passwd') {
    const pw = String(b.password || ''), u = await store.get('u/' + uid, { type: 'json' });
    if (!u || pw.length < 8 || pw.length > 200) return err('bad', 400);
    const h = await scrypt(String(b.old || ''), u.salt);
    if (!crypto.timingSafeEqual(Buffer.from(h), Buffer.from(u.hash))) return err('wrong', 401);
    const salt = crypto.randomBytes(16).toString('hex');
    await store.setJSON('u/' + uid, { ...u, salt, hash: await scrypt(pw, salt) });
    return json({ ok: true });
  }
  if (a === 'delete') {
    const u = await store.get('u/' + uid, { type: 'json' });
    if (!u) return err('bad', 400);
    const h = await scrypt(String(b.password || ''), u.salt);
    if (!crypto.timingSafeEqual(Buffer.from(h), Buffer.from(u.hash))) return err('wrong', 401);
    await store.delete('d/' + uid); await store.delete('u/' + uid); await store.delete('t/' + sha(b.token));
    return json({ ok: true });
  }
  if (a === 'logout') { await store.delete('t/' + sha(b.token)); return json({ ok: true }); }
  if (a === 'get') { const d = await store.get('d/' + uid, { type: 'json' }); return json({ rev: d ? d.rev : 0, state: d ? d.state : null }); }
  if (a === 'put') {
    if (!b.state || typeof b.state !== 'object' || Array.isArray(b.state)) return err('bad', 400);
    const d = await store.get('d/' + uid, { type: 'json' });
    const rev = d ? d.rev : 0;
    if ((b.rev | 0) !== rev) return json({ error: 'conflict', rev, state: d ? d.state : null }, 409);
    await store.setJSON('d/' + uid, { rev: rev + 1, updated: Date.now(), state: b.state });
    return json({ rev: rev + 1 });
  }
  return err('bad', 400);
}
