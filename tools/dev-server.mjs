import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { handle } from '../netlify/lib/room-core.mjs';
import { handleAccount } from '../netlify/lib/account-core.mjs';
import { handleTmdb } from '../netlify/lib/tmdb-core.mjs';
const TMDB = process.env.NO_TMDB ? '' : (fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').match(/TMDB_KEY=(\S+)/) || [])[1] || '';
const dir = path.resolve(new URL('../app', import.meta.url).pathname);
const port = +process.env.PORT || 8797;
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const mem = new Map();
const store = {
  async get(k) { return mem.has(k) ? JSON.parse(mem.get(k)) : null; },
  async setJSON(k, v) { mem.set(k, JSON.stringify(v)); },
  async list({ prefix = '' } = {}) { return { blobs: [...mem.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
  async delete(k) { mem.delete(k); }
};
http.createServer(async (rq, rs) => {
  const u = new URL(rq.url, 'http://localhost:' + port);
  if (u.pathname === '/api/room') {
    const chunks = []; for await (const c of rq) chunks.push(c);
    const r = await handle(store, new Request(u, { method: rq.method, headers: rq.headers, body: rq.method === 'POST' ? Buffer.concat(chunks) : undefined }));
    rs.writeHead(r.status, Object.fromEntries(r.headers)); rs.end(await r.text()); return;
  }
  if (u.pathname === '/api/tmdb') {
    const r = await handleTmdb(new Request(u, { method: rq.method }), TMDB);
    rs.writeHead(r.status, Object.fromEntries(r.headers)); rs.end(await r.text()); return;
  }
  if (u.pathname === '/api/account') {
    const chunks = []; for await (const c of rq) chunks.push(c);
    const r = await handleAccount(store, new Request(u, { method: rq.method, headers: rq.headers, body: rq.method === 'POST' ? Buffer.concat(chunks) : undefined }), 'dev-admin');
    rs.writeHead(r.status, Object.fromEntries(r.headers)); rs.end(await r.text()); return;
  }
  let f = path.join(dir, decodeURIComponent(u.pathname));
  if (!f.startsWith(dir)) { rs.writeHead(403); rs.end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { rs.writeHead(404); rs.end('not found'); return; }
  rs.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(rs);
}).listen(port, () => console.log('http://localhost:' + port));
