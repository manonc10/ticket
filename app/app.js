'use strict';
const VERSION = '1.4.0';
const LS = 'ticket_v1';
const API = '/api/room';
const ACC = '/api/account';
const TMDB = '/api/tmdb';
const IMG = 'https://image.tmdb.org/t/p/';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

const DEF = { v: 1, lang: (navigator.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en', region: 'NZ', providers: [], likes: [], never: [], since: 0, name: '', ratings: {}, seen: {}, favs: [], no: {}, pending: null, onboarded: false, me: rid(), room: null, tonight: null, log: [], logv: 0, acct: null, shows: {}, extra: {} };
let S = Object.assign({}, DEF);
try { Object.assign(S, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) {}
const save = (quiet) => { if (!quiet && S.acct) S.acct.dirty = true; try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} if (!quiet && S.acct) syncSoon(); };
const L = (fr, en) => (S.lang === 'fr' ? fr : en);

const GEN = [
  ['comedy', 'Comédie', 'Comedy', '<circle cx="12" cy="12" r="9"></circle><path d="M8 14c1 2 2.5 3 4 3s3-1 4-3M9 10h.01M15 10h.01"></path>'],
  ['thriller', 'Thriller', 'Thriller', '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle>'],
  ['drama', 'Drame', 'Drama', '<path d="M12 3c3 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-6.5 6-11z"></path>'],
  ['scifi', 'Science-fiction', 'Sci-fi', '<circle cx="12" cy="12" r="6"></circle><ellipse cx="12" cy="12" rx="10.5" ry="3.2" transform="rotate(-20 12 12)"></ellipse>'],
  ['crime', 'Policier', 'Crime', '<circle cx="11" cy="11" r="6"></circle><path d="M16 16l5 5"></path>'],
  ['romance', 'Romance', 'Romance', '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"></path>'],
  ['animation', 'Animation', 'Animation', '<path d="M12 3l2.6 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"></path>'],
  ['documentary', 'Documentaire', 'Documentary', '<circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"></path>'],
  ['fantasy', 'Fantastique', 'Fantasy', '<path d="M12 3v6M12 15v6M3 12h6M15 12h6M6.5 6.5l2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2"></path>'],
  ['action', 'Action', 'Action', '<path d="M13 2L5 14h6l-1 8 8-12h-6z"></path>'],
  ['adventure', 'Aventure', 'Adventure', '<path d="M2 20l7-12 4 7 2-3 7 8z"></path>'],
  ['horror', 'Horreur', 'Horror', '<path d="M6 21V10a6 6 0 0 1 12 0v11l-3-2-3 2-3-2zM10 10h.01M14 10h.01"></path>'],
  ['family', 'Famille', 'Family', '<path d="M3 11l9-7 9 7M6 10v10h12V10"></path>'],
  ['mystery', 'Mystère', 'Mystery', '<path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 18h.01"></path><circle cx="12" cy="12" r="9"></circle>'],
  ['history', 'Historique', 'Period', '<path d="M4 20h16M6 20V9M10 20V9M14 20V9M18 20V9M3 9l9-5 9 5z"></path>'],
  ['music', 'Musique', 'Music', '<path d="M9 18V5l11-2v13"></path><circle cx="6.5" cy="18" r="2.5"></circle><circle cx="17.5" cy="16" r="2.5"></circle>'],
  ['war', 'Guerre', 'War', '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"></path>'],
  ['western', 'Western', 'Western', '<path d="M2 16c3 2 17 2 20 0M6 16c0-5 1-10 3-10s1 3 3 3 1-3 3-3 3 5 3 10"></path>'],
  ['reality', 'Téléréalité', 'Reality', '<rect x="3" y="6" width="18" height="12" rx="2"></rect><path d="M8 21h8M10 10l5 2-5 2z"></path>']
];
const GNAME = (k) => { const g = GEN.find((x) => x[0] === k); return g ? L(g[1], g[2]) : k; };
const MOODS = [['laugh', 'Rire', 'Laugh'], ['thrill', 'Frissonner', 'Thrills'], ['think', 'Réfléchir', 'Think'], ['cry', 'Pleurer un bon coup', 'A good cry'], ['easy', 'Sans prise de tête', 'Easy watch'], ['escape', 'M’évader', 'Escape'], ['safe', 'Valeur sûre', 'Crowd favourite'], ['new', 'Découvrir', 'Something new']];
const MNAME = (k) => { const m = MOODS.find((x) => x[0] === k); return L(m[1], m[2]); };
const REGIONS = [['NZ', 'Nouvelle-Zélande', 'New Zealand'], ['FR', 'France', 'France']];
const SINCE = [0, 1980, 2000, 2015];
const AVC = [['#CF2F23', '#FFFFFF'], ['#FFC83D', '#2A1A1F'], ['#1F7A7A', '#FFFFFF'], ['#5B3FA0', '#FFFFFF'], ['#1F6A9E', '#FFFFFF'], ['#3B6E2A', '#FFFFFF']];

const svg = (inner, sz, sw, col) => `<svg aria-hidden="true" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="${col || 'currentColor'}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const CHECK = (sz = 18, col) => svg('<path d="M5 13l4 4L19 7"></path>', sz, 3.5, col);
const XIC = svg('<path d="M6 6l12 12M18 6L6 18"></path>', 24, 3.5);
const HEART = (sz = 26, fill) => `<svg aria-hidden="true" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="${fill || 'none'}" stroke="#2A1A1F" stroke-width="2.2" stroke-linejoin="round"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"></path></svg>`;
const CHEV = svg('<path d="M9 5l7 7-7 7"></path>', 16, 2.5, '#6B5560');
const GEAR = svg('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"></path><circle cx="16" cy="7" r="2"></circle><circle cx="8" cy="17" r="2"></circle>', 22, 2);
const bucket = (sz) => `<svg aria-hidden="true" width="${sz}" height="${sz}" viewBox="0 0 48 48"><circle cx="14" cy="16" r="5.5" fill="#FFD24A"></circle><circle cx="33" cy="16" r="5.5" fill="#FFD24A"></circle><circle cx="19" cy="10" r="6" fill="#FFF1C2"></circle><circle cx="28" cy="9" r="6.5" fill="#FFD24A"></circle><circle cx="23.5" cy="15" r="6.5" fill="#FFE38A"></circle><circle cx="17" cy="19" r="4.5" fill="#FFF1C2"></circle><circle cx="30" cy="19" r="4.5" fill="#FFF1C2"></circle><path d="M10 22 L13.6 44.2 Q13.9 46 15.8 46 H32.2 Q34.1 46 34.4 44.2 L38 22Z" fill="#FFFFFF"></path><path d="M14.5 22 L17.3 46 H20.6 L19 22Z M22 22 L22.7 46 H25.3 L26 22Z M29 22 L27.4 46 H30.7 L33.5 22Z" fill="#CF2F23"></path><rect x="8" y="19" width="32" height="5.5" rx="2.75" fill="#CF2F23"></rect><rect x="8" y="23" width="32" height="1.5" fill="#A82419"></rect></svg>`;
const kernel = (on, sz = 56) => { const f = on ? '#FFCB3D' : '#EADFC6', h = on ? '#FFF1C2' : '#F3EBD8', u = on ? '#B8742A' : '#D9CBA8'; return `<svg aria-hidden="true" width="${sz}" height="${sz}" viewBox="0 0 48 48"><path d="M20 36 q4 8 11 3 q-5 -1 -6 -6z" fill="${u}"></path><circle cx="15" cy="22" r="9" fill="${f}"></circle><circle cx="32" cy="20" r="10" fill="${f}"></circle><circle cx="23" cy="13" r="9" fill="${f}"></circle><circle cx="21" cy="30" r="9" fill="${f}"></circle><circle cx="32" cy="31" r="8" fill="${f}"></circle><circle cx="20" cy="12" r="3.5" fill="${h}"></circle><circle cx="33" cy="17" r="4" fill="${h}"></circle><circle cx="14" cy="23" r="3" fill="${h}"></circle></svg>`; };

let CAT = null, BYK = {}, catErr = false;
const key = (t) => t.t + t.i;
async function loadCat(region) {
  if (CAT && CAT.region === region) return true;
  try {
    const r = await fetch('catalogue/' + region + '.json');
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    d.region = region; CAT = d; BYK = {};
    for (const t of d.titles) BYK[key(t)] = t;
    extras();
    catErr = false; return true;
  } catch (e) { catErr = true; return false; }
}
function extras() { for (const k in S.extra) if (!BYK[k]) BYK[k] = S.extra[k]; }
function pruneExtra() { const ref = new Set([...S.favs, ...S.log.map((e) => e.k), ...Object.keys(S.ratings), S.pending && S.pending.k]); for (const k in S.extra) if (!ref.has(k)) delete S.extra[k]; }
const pname = (id) => { const p = CAT && CAT.providers.find((x) => x.id === id); return p ? p.name : ''; };
const title = (t) => (S.lang === 'fr' ? t.fr : t.en) || t.en;
const syn = (t) => (S.lang === 'fr' ? t.of : t.oe) || t.oe;
const dur = (m) => (m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') : m + ' min');
const meta = (t) => {
  const a = [t.y || ''];
  if (t.t === 's') { a.push(L('Série', 'Series')); a.push(t.ns + ' ' + (t.ns > 1 ? L('saisons', 'seasons') : L('saison', 'season'))); if (t.r) a.push(t.r + ' min'); } else if (t.r) a.push(dur(t.r));
  return a.filter(Boolean).join(' · ');
};
const genres = (t) => t.g.slice(0, 3).map(GNAME).join(', ');
const where = (t, provs) => { const mine = t.a.filter((p) => !provs || provs.includes(p)); return (mine.length ? mine : t.a).map(pname).filter(Boolean).slice(0, 2).join(', '); };
const img = (t, size, now) => `<img src="${IMG}${size}${t.p}" alt="" decoding="async" ${now ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
const warmed = new Set();
function warm(keys, size) { for (const k of keys) { const t = BYK[k]; if (!t) continue; const u = IMG + size + t.p; if (warmed.has(u)) continue; warmed.add(u); const im = new Image(); im.decoding = 'async'; im.src = u; } }
const ERAS = [['any', 'Toutes les époques', 'Any era'], ['new', 'Depuis 2020', 'Since 2020'], ['mid', '2000 à 2019', '2000 to 2019'], ['old', 'Avant 2000', 'Before 2000']];
const eraOk = (t, e) => !e || e === 'any' || (e === 'new' ? t.y >= 2020 : e === 'mid' ? t.y >= 2000 && t.y < 2020 : t.y > 0 && t.y < 2000);
const LENS = [['any', 'Toutes les durées', 'Any length'], ['90', 'Moins de 1 h 30', 'Under 1 h 30'], ['120', 'Moins de 2 h', 'Under 2 h'], ['long', '2 h et plus', '2 h and over']];
const lenOk = (t, l) => !l || l === 'any' || t.t !== 'm' || (l === 'long' ? t.r >= 120 : t.r > 0 && t.r < +l);

const bayes = (t) => (t.v * t.vc + 6.5 * 300) / (t.vc + 300);
const has = (t, ...gs) => gs.some((g) => t.g.includes(g));
const MOODF = {
  laugh: (t) => has(t, 'comedy'),
  thrill: (t) => has(t, 'thriller', 'horror', 'mystery', 'crime'),
  think: (t) => has(t, 'documentary', 'history') || (has(t, 'drama', 'scifi') && bayes(t) >= 7.3),
  cry: (t) => has(t, 'drama') && (has(t, 'romance') || bayes(t) >= 7.5),
  easy: (t) => has(t, 'comedy', 'action', 'adventure', 'reality') && !has(t, 'war', 'horror') && (t.t === 's' || t.r <= 115),
  escape: (t) => has(t, 'adventure', 'fantasy', 'scifi'),
  safe: (t) => bayes(t) >= 7.5 && t.vc >= 1500,
  new: (t) => t.l !== 'en' || t.y >= new Date().getFullYear() - 1 || t.vc < 800
};
function weights() {
  const w = {};
  for (const k in S.ratings) {
    const r = S.ratings[k];
    const d = (r.n - 3) * 0.6 + (r.m === 'more' ? 0.8 : r.m === 'less' ? -0.8 : 0) + (r.st === 'stopped' ? -1 : 0);
    for (const g of r.g || []) w[g] = Math.max(-2.5, Math.min(2.5, (w[g] || 0) + d));
  }
  return w;
}
function pick(ctx, n = 20) {
  const provs = new Set(ctx.providers), never = new Set(ctx.never), likes = new Set(ctx.likes), ex = ctx.exclude || new Set();
  const w = weights(), favs = new Set(S.favs), moods = ctx.moods || [];
  const now = Date.now();
  const list = [];
  for (const t of CAT.titles) {
    const k = key(t);
    if (ex.has(k) || !t.a.some((p) => provs.has(p)) || t.g.some((g) => never.has(g))) continue;
    if (ctx.since && t.y < ctx.since) continue;
    if (!eraOk(t, ctx.era)) continue;
    if (ctx.type === 'movie' && t.t !== 'm') continue;
    if (ctx.type === 'tv' && t.t !== 's') continue;
    if (ctx.time === 'ep' && ctx.type !== 'movie' && t.t !== 's') continue;
    if (ctx.time === 'ep' && ctx.type === 'movie' && !(t.r && t.r <= 100)) continue;
    if (ctx.time === '2h' && t.t === 'm' && !(t.r && t.r <= 120)) continue;
    if (ctx.who === 'family' && has(t, 'horror')) continue;
    if (!ctx.keepNo && S.no[k] && now - S.no[k] < 30 * 864e5) continue;
    let s = (bayes(t) - 6) * 1.5 + Math.log10(t.pop + 1) * 0.6;
    s += Math.min(2.4, t.g.filter((g) => likes.has(g)).length * 1.2);
    s += t.g.reduce((a, g) => a + (w[g] || 0), 0) / t.g.length;
    if (moods.length) { const m = moods.filter((x) => MOODF[x](t)).length; s += m ? 2.5 + (m - 1) * 0.8 : -2; }
    if (ctx.who === 'family') { if (has(t, 'family', 'animation')) s += 2.5; } else if (has(t, 'family') && !likes.has('family') && !(likes.has('animation') && has(t, 'animation'))) s -= 3;
    const anim = has(t, 'animation') && ctx.who !== 'family', animCap = likes.has('animation') ? 0.25 : 0.1;
    if (anim && animCap < 0.2) s -= t.l === 'ja' ? 3 : 1.5;
    if (favs.has(k)) s += 1.5;
    s += Math.random() * 1.5;
    list.push([k, s, anim ? 'animation' : t.g[0], anim ? animCap : 0.3]);
  }
  list.sort((a, b) => b[1] - a[1]);
  const out = [], cnt = {}, rest = [];
  for (const it of list) { if (out.length >= n) break; if ((cnt[it[2]] || 0) >= Math.ceil(n * it[3])) { rest.push(it); continue; } cnt[it[2]] = (cnt[it[2]] || 0) + 1; out.push(it); }
  for (const it of [...rest.filter((x) => x[2] !== 'animation'), ...rest.filter((x) => x[2] === 'animation')]) { if (out.length >= n) break; out.push(it); }
  const scores = {}; out.forEach((x) => { scores[x[0]] = x[1]; });
  return { keys: out.map((x) => x[0]), scores };
}
const myCtx = (tonight, exclude) => Object.assign({ providers: S.providers, never: S.never, likes: S.likes, since: S.since, exclude: new Set([...Object.keys(S.seen), ...(exclude || [])]) }, tonight || {});

let ui = { screen: 'home' };
let stack = [];
let deck = null, room = null, pollT = null, toastT = null;
const app = document.getElementById('app');
function go(screen, extra, replace) { ui.sy = window.scrollY; if (!replace) stack.push(ui); ui = Object.assign({ screen }, extra || {}); render(true); }
function back() { ui = stack.pop() || { screen: 'home' }; render(true); if (ui.sy) window.scrollTo(0, ui.sy); }
function home() { stack = []; ui = { screen: 'home' }; render(true); }
function toast(msg) { clearTimeout(toastT); let el = document.querySelector('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); } el.textContent = msg; toastT = setTimeout(() => el.remove(), 3200); }

const header = () => `<div class="awning"></div><div class="scal"></div><div class="head"><button class="brand" data-a="home" aria-label="Ticket">${bucket(34)}<span>Ticket</span></button><div class="r">${S.onboarded ? `<button class="icb" data-a="settings" aria-label="${L('Réglages', 'Settings')}">${GEAR}</button>` : ''}<button class="lang" data-a="lang" aria-label="Langue / Language"><span class="${S.lang === 'fr' ? 'on' : ''}">FR</span><span class="${S.lang === 'en' ? 'on' : ''}">EN</span></button></div></div>`;
const backBtn = () => `<button class="link" data-a="back" style="margin-top:6px;text-decoration:none">${L('Retour', 'Back')}</button>`;
const cta = (label, a, extra = '') => `<button class="cta" data-a="${a}" ${extra}>${label}</button>`;
const stepTop = (i, n, q, canBack) => `<div class="steptop">${canBack ? `<button class="link" data-a="stepback" style="text-decoration:none">${L('Retour', 'Back')}</button>` : '<span></span>'}<div class="lab">${i + 1} / ${n}</div></div><div class="bar">${Array.from({ length: n }, (_, j) => `<div class="${j <= i ? 'on' : ''}"></div>`).join('')}</div><h1 class="h1 q">${q}</h1>`;

function provGrid() {
  return `<div class="grid2">${CAT.providers.map((p) => { const on = S.providers.includes(p.id); return `<button class="opt ${on ? 'on' : ''}" data-a="prov" data-id="${p.id}" style="min-height:60px;font-size:16px;padding:0 14px">${esc(p.name)}${on ? CHECK() : ''}</button>`; }).join('')}</div>`;
}
function genreGrid(all) {
  const list = all ? GEN : GEN.slice(0, 12);
  return `<div class="sub">${L('Un appui : j’aime. Appui long : jamais.', 'Tap: I like it. Long press: never.')}</div><div class="grid3">${list.map((g) => `<button class="g ${S.likes.includes(g[0]) ? 'on' : S.never.includes(g[0]) ? 'no' : ''}" data-g="${g[0]}">${svg(g[3], 28, 1.8)}<span>${L(g[1], g[2])}</span></button>`).join('')}</div>${all ? '' : `<button class="rowl" data-a="moregen" style="margin-top:8px"><span>${L(GEN.length - 12 + ' autres genres', GEN.length - 12 + ' more genres')}</span>${CHEV}</button>`}`;
}

const SCREENS = {
  onboard() {
    const i = ui.step || 0;
    if (i === 0) return stepTop(0, 3, L('Tu regardes où ?', 'Where do you watch?'), false) + `<div class="opts">${REGIONS.map((r) => `<button class="opt ${S.region === r[0] ? 'on' : ''}" data-a="region" data-id="${r[0]}">${L(r[1], r[2])}${S.region === r[0] ? CHECK() : ''}</button>`).join('')}</div><div class="push">${cta(L('Suivant', 'Next'), 'obnext')}${S.acct ? '' : `<button class="link" data-a="account" style="align-self:center;margin:8px auto 0;display:flex">${L('J’ai déjà un compte', 'I already have an account')}</button>`}</div>`;
    if (i === 1) return stepTop(1, 3, L('Tes plateformes', 'Your services'), true) + provGrid() + `<div class="push">${cta(L('Suivant', 'Next'), 'obnext', S.providers.length ? '' : 'disabled')}</div>`;
    return stepTop(2, 3, L('Tes genres', 'Your genres'), true) + genreGrid(ui.all) + `<div class="push">${cta(L('Terminer', 'Done'), 'obdone')}</div>`;
  },
  home() {
    const p = S.pending && S.pending.k;
    return `<h1 class="h1 big" style="margin-top:20px">${L('On regarde quoi ce soir ?', 'What are we watching tonight?')}</h1><div class="tk hero"><div class="pic">${bucket(160)}</div><div class="perf"></div><div style="padding:16px">${cta(L('C’est parti', 'Let’s go'), 'start').replace('class="cta"', 'class="cta onw"')}</div></div><div class="tiles"><button class="tk tile" data-a="group"><b>${L('À plusieurs', 'Group night')}</b><span>${S.room ? L('Soirée ', 'Room ') + esc(S.room) : L('Créer ou rejoindre', 'Create or join')}</span></button><button class="tk tile" data-a="favs"><b>${L('Mes favoris', 'Saved')}</b><span>${nt(S.favs.length)}</span></button></div><div class="tiles" style="margin-top:12px"><button class="tk tile" data-a="lists"><b>${L('Les listes', 'Lists')}</b><span>${L('100 meilleurs, Noël', 'Top 100, Christmas')}</span></button><button class="tk tile" data-a="carnet"><b>${L('Mon carnet', 'My diary')}</b><span>${monthCount()} ${L(monthCount() > 1 ? 'vus ce mois-ci' : 'vu ce mois-ci', 'watched this month')}</span></button></div>${p ? `<div class="push"><button class="rowl" data-a="rate" data-k="${p}" style="border-top:1px solid #E5D9BD"><span>${esc(S.pending.ti)}</span><span class="v" style="font-weight:700;color:#CF2F23">${L('Noter', 'Rate')}${CHEV}</span></button></div>` : ''}`;
  },
  questions() {
    const q = ui.q, steps = ui.steps, i = ui.i, n = steps.length, id = steps[i];
    const o = (val, fr, en, sel) => `<button class="opt ${sel ? 'on' : ''}" data-a="qopt" data-v="${val}">${L(fr, en)}${CHEV}</button>`;
    if (id === 'who') return stepTop(i, n, L('Qui regarde ?', 'Who is watching?'), i > 0) + `<div class="opts">${o('solo', 'Moi', 'Just me', q.who === 'solo')}${o('duo', 'À deux', 'Two of us', q.who === 'duo')}${o('friends', 'Entre amis', 'Friends', q.who === 'friends')}${o('family', 'En famille', 'Family', q.who === 'family')}</div>`;
    if (id === 'type') return stepTop(i, n, L('Film ou série ?', 'Film or series?'), i > 0) + `<div class="opts">${o('movie', 'Film', 'Film', q.type === 'movie')}${o('tv', 'Série', 'Series', q.type === 'tv')}${o('any', 'Peu importe', 'Either', q.type === 'any')}</div>`;
    if (id === 'time') return stepTop(i, n, L('Combien de temps ?', 'How much time?'), i > 0) + `<div class="opts">${q.type === 'movie' ? o('ep', 'Moins de 1 h 40', 'Under 1 h 40', q.time === 'ep') : o('ep', 'Un épisode', 'One episode', q.time === 'ep')}${o('2h', 'Moins de 2 h', 'Under 2 h', q.time === '2h')}${o('all', 'Toute la soirée', 'All evening', q.time === 'all')}</div>`;
    if (id === 'era') return stepTop(i, n, L('Quelle époque ?', 'Which era?'), i > 0) + `<div class="opts">${ERAS.map((e) => o(e[0], e[1], e[2], q.era === e[0])).join('')}</div>`;
    return stepTop(i, n, L('Envie de quoi ?', 'In the mood for?'), i > 0) + `<div class="opts two">${MOODS.map((m) => `<button class="opt ${q.moods.includes(m[0]) ? 'on' : ''}" data-a="mood" data-v="${m[0]}">${L(m[1], m[2])}</button>`).join('')}</div><div class="push">${cta(ui.forGroup ? L('Créer la soirée', 'Create the room') : L('Voir 20 propositions', 'Show 20 picks'), 'qdone')}</div>`;
  },
  deck() {
    const d = deck, k = d.keys[d.i], t = BYK[k];
    if (!t) return `<div class="empty">${L('Plus rien à proposer.', 'Nothing left to suggest.')}</div>`;
    const fav = S.favs.includes(k);
    return `<div class="deckbar"><div>${d.i + 1} / ${d.keys.length}</div><button class="link" data-a="${d.mode === 'group' ? 'room' : 'results'}">${d.mode === 'group' ? L('Voir la soirée', 'See the room') : L('Arrêter et voir mes oui', 'Stop and see my picks')}</button></div>
<div class="deck"><div class="under"></div><div class="tk card" id="card"><div class="ph" style="background-image:url(${IMG}w154${t.p})">${img(t, 'w500', true)}<div class="badge">${esc(where(t, d.providers))}</div><div class="stamp y">${L('OUI', 'YES')}</div><div class="stamp n">${L('NON', 'NO')}</div></div><div class="perf"></div><div class="inf"><div class="ttl">${esc(title(t))}</div><div class="meta">${esc(meta(t))} · ${esc(genres(t))}</div>${t.c.length ? `<div class="mut">${L('Avec', 'With')} ${esc(t.c.slice(0, 3).map((c) => c[0]).join(', '))}</div>` : ''}<div class="syn">${esc(syn(t))}</div><button class="link" data-a="fiche" data-k="${k}" data-from="deck">${L('Fiche +', 'More +')}</button></div></div></div>
<div class="acts"><button class="rb n" data-a="vote" data-v="no"><i>${XIC}</i>${L('Non', 'No')}</button><button class="rb l" data-a="vote" data-v="later"><i>${HEART(26, fav ? '#CF2F23' : 'none')}</i>${L('Plus tard', 'Later')}</button><button class="rb y" data-a="vote" data-v="yes"><i>${CHECK(26, '#FFFFFF')}</i>${L('Oui', 'Yes')}</button></div>
<div class="under2"><button class="link" data-a="vote" data-v="seen">${L('Déjà vu', 'Seen it')}</button><button class="link" data-a="favs">${L('Mes favoris', 'Saved')}</button></div>`;
  },
  fiche() {
    const k = ui.k, t = BYK[k];
    if (!t) return backBtn() + `<div class="empty">${L('Ce titre n’est plus au catalogue.', 'This title is no longer in the catalogue.')}</div>`;
    const fav = S.favs.includes(k), from = ui.from;
    let why = '';
    if (from === 'deck' && deck) { const chips = [...(deck.moods || []).filter((m) => MOODF[m](t)).map(MNAME), ...t.g.filter((g) => S.likes.includes(g)).map(GNAME)]; if (chips.length) why = `<div class="lab">${L('Pourquoi ce soir', 'Why tonight')}</div><div class="chips">${chips.map((c) => `<span class="chip on">${esc(c)}</span>`).join('')}</div>`; }
    const favBtn = `<button class="btn2 ${fav ? 'y' : ''}" data-a="fav" data-k="${k}">${HEART(22, fav ? '#CF2F23' : 'none')}${fav ? L('Dans mes favoris', 'Saved') : L('Plus tard', 'Later')}</button>`;
    const acts = from === 'deck' ? `<div class="two">${favBtn}${cta(L('Oui', 'Yes'), 'ficheyes')}</div>` : (from === 'list' || from === 'log') ? `<div class="two">${favBtn}${cta(L('Noter', 'Rate'), 'rate', `data-k="${k}"`)}</div>` : `<div class="two">${favBtn}${cta(L('On regarde ça', 'Watch this'), 'watch', `data-k="${k}"`)}</div>`;
    return backBtn() + `<div class="fhead"><div class="po">${img(t, 'w342')}</div><div class="x"><h1 class="h1" style="margin:0;font-size:38px">${esc(title(t))}</h1><div class="meta">${esc(meta(t))}</div><div class="mut">${esc(genres(t))}</div>${t.d ? `<div class="mut">${L('De', 'By')} ${esc(t.d)}</div>` : ''}<div class="mut">${L('Note du public', 'Audience score')} ${String(t.v).replace('.', L(',', '.'))} / 10</div></div></div>
<div class="lab">${L('L’histoire', 'The story')}</div><div class="body">${esc(syn(t))}</div><a class="link" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(title(t) + ' ' + (t.y || '') + L(' bande-annonce', ' trailer'))}">${L('Bande-annonce', 'Trailer')}</a>
${t.c.length ? `<div class="lab">${L('Avec', 'Cast')}</div><div class="rows">${t.c.map((c) => `<div class="cast"><b>${esc(c[0])}</b><span>${esc(c[1])}</span></div>`).join('')}</div>` : ''}
<div class="lab">${L('Où le voir', 'Where to watch')}</div><div class="rows">${t.a.filter(pname).map((p) => `<div class="cast"><b>${esc(pname(p))}</b><span>${S.providers.includes(p) ? L('dans mes plateformes', 'in my services') : ''}</span></div>`).join('') || `<div class="cast"><span>${L('Pas en streaming sur les plateformes suivies', 'Not streaming on the followed services')}</span></div>`}</div>${why}<div class="push">${acts}</div>`;
  },
  favs() {
    const list = S.favs.map((k) => BYK[k]).filter(Boolean);
    const f = ui.f || 'all', shown = list.filter((t) => f === 'all' || t.t === f);
    return backBtn() + `<h1 class="h1" style="margin-top:0">${L('Pour une prochaine fois', 'Saved for later')}</h1><div class="chips" style="margin-top:16px">${[['all', L('Tout', 'All')], ['m', L('Films', 'Films')], ['s', L('Séries', 'Series')]].map((c) => `<button class="chip ${f === c[0] ? 'on' : ''}" data-a="favf" data-v="${c[0]}">${c[1]}</button>`).join('')}</div>${shown.length ? `<div class="list">${shown.map((t) => favRow(t, 'favs')).join('')}</div><div class="push">${cta(L('Choisir parmi mes favoris', 'Pick from my saved list'), 'favdeck')}</div>` : `<div class="empty">${L('Rien ici pour l’instant. Le cœur « Plus tard » ajoute un titre à cette liste.', 'Nothing here yet. The “Later” heart adds a title to this list.')}</div>`}`;
  },
  results() {
    const yes = deck ? deck.keys.filter((k) => deck.votes[k] === 1).sort((a, b) => (deck.scores[b] || 0) - (deck.scores[a] || 0)) : [];
    if (!yes.length) return `<h1 class="h1">${L('Aucun oui', 'No yes yet')}</h1><div class="empty">${L('Aucune proposition retenue cette fois.', 'No pick made it this time.')}</div><div class="push">${cta(L('20 autres propositions', '20 more picks'), 'more20')}<button class="btn2" data-a="home" style="margin-top:10px">${L('Accueil', 'Home')}</button></div>`;
    return ranking(yes.map((k) => ({ k })), null) + `<div class="push"><button class="btn2" data-a="more20">${L('20 autres propositions', '20 more picks')}</button></div>`;
  },
  rate() {
    const k = ui.k, t = BYK[k], r = ui.r;
    const le = S.log.find((e) => e.k === k);
    const ti = t ? title(t) : (S.pending && S.pending.k === k ? S.pending.ti : (S.ratings[k] || {}).ti || (le ? logTitle(le) : ''));
    return backBtn() + `<div class="fhead">${t ? `<div class="po" style="width:110px;height:165px">${img(t, 'w342')}</div>` : ''}<div class="x"><h1 class="h1" style="margin:0;font-size:38px">${esc(ti)}</h1></div></div>
<div class="lab">${L('Ma note', 'My rating')}</div><div class="kern">${[1, 2, 3, 4, 5].map((n) => `<button data-a="rn" data-v="${n}" aria-label="${n} / 5">${kernel(n <= r.n)}</button>`).join('')}</div>
<div class="lab">${L('Vu le', 'Watched on')}</div><input class="inp" type="date" id="seenon" max="${dk(Date.now())}" value="${r.d}">
<div class="lab">${L('La suite', 'Next time')}</div><div class="chips">${[['more', L('Plus de ce genre', 'More like this')], ['same', L('Pareil', 'Same as now')], ['less', L('Moins', 'Less')]].map((c) => `<button class="chip ${r.m === c[0] ? 'on' : ''}" data-a="rm" data-v="${c[0]}">${c[1]}</button>`).join('')}</div>
<div class="lab">${L('Pas fini', 'Did not finish')}</div><div class="chips">${[['stopped', L('Arrêté en route', 'Stopped halfway')], ['nowatch', L('Pas regardé', 'Did not watch')]].map((c) => `<button class="chip ${r.st === c[0] ? 'on' : ''}" data-a="rst" data-v="${c[0]}">${c[1]}</button>`).join('')}</div>
<div class="push">${cta(L('Enregistrer', 'Save'), 'ratesave', r.n || r.st === 'nowatch' ? '' : 'disabled')}</div>`;
  },
  group() {
    return backBtn() + `<h1 class="h1" style="margin-top:0">${L('Soirée à plusieurs', 'Group night')}</h1>
<div class="lab">${L('Mon prénom', 'My name')}</div><input class="inp" id="name" maxlength="20" autocomplete="given-name" value="${esc(S.name)}">
${S.room ? `<div class="lab">${L('Soirée en cours', 'Current room')}</div><button class="btn2 y" data-a="resume">${L('Reprendre la soirée', 'Back to room')} ${esc(S.room)}</button>` : ''}
<div class="lab">${L('Nouvelle soirée', 'New room')}</div>${cta(L('Créer une soirée', 'Create a room'), 'gcreate')}
<div class="lab">${L('Rejoindre avec un code', 'Join with a code')}</div><input class="inp codein" id="code" maxlength="4" autocapitalize="characters" autocomplete="off" value="${esc(ui.code || '')}"><button class="btn2" data-a="gjoin" style="margin-top:10px">${L('Rejoindre', 'Join')}</button>`;
  },
  room() {
    if (!room) return `<div class="empty">${ui.err ? esc(ui.err) : L('Connexion à la soirée…', 'Connecting to the room…')}</div><div class="push"><button class="btn2" data-a="leave">${L('Quitter la soirée', 'Leave the room')}</button></div>`;
    const ms = room.members, me = ms.find((m) => m.id === S.me), host = room.host === S.me;
    const hostName = (ms.find((m) => m.id === room.host) || {}).name || '';
    const n = room.picks.length;
    const st = (m) => room.state === 'lobby' ? L('prêt', 'ready') : m.done ? L('a fini', 'done') : L('vote, ', 'voting, ') + Object.keys(m.votes || {}).length + L(' sur ', ' of ') + n;
    const members = `<div class="lab">${L('Dans la soirée', 'In the room')}</div><div class="rows">${ms.map((m, i) => `<div class="mrow">${av(i, m.name)}<b>${esc(m.name)}</b><span>${st(m)}</span></div>`).join('')}</div>`;
    const leave = `<button class="link" data-a="leave" style="align-self:center;margin-top:10px">${L('Quitter la soirée', 'Leave the room')}</button>`;
    if (room.state === 'lobby') {
      const provs = [...new Set(ms.flatMap((m) => m.providers))].map(pname).filter(Boolean);
      return `<h1 class="h1">${L('Soirée à plusieurs', 'Group night')}</h1><div class="tk codebox"><div class="c"><div class="lab" style="margin:0">${L('Code de la soirée', 'Room code')}</div><div class="code">${esc(room.code)}</div></div><div class="perf"></div><div style="padding:12px 16px"><button class="btn2 y" data-a="share">${L('Envoyer le lien', 'Send the link')}</button></div></div>${members}<div class="lab">${L('Plateformes mises en commun', 'Shared services')}</div><div style="font-weight:600;line-height:1.5">${esc(provs.join(', '))}</div><div class="push">${host ? cta(L('Lancer les 20 propositions', 'Start the 20 picks'), 'gstart') : `<div class="empty" style="margin:0">${L('En attente de ', 'Waiting for ') + esc(hostName)}</div>`}${leave}</div>`;
    }
    if (!me || !me.done) return `<h1 class="h1">${L('Soirée ', 'Room ') + esc(room.code)}</h1>${members}<div class="push">${cta(L('Voter', 'Vote'), 'gvote')}${leave}</div>`;
    const done = ms.filter((m) => m.done);
    const rows = room.picks.map((k) => ({ k, who: ms.map((m, i) => (m.done && m.votes[k] === 1 ? i : -1)).filter((i) => i >= 0) })).filter((r) => r.who.length && BYK[r.k]).sort((a, b) => b.who.length - a.who.length || bayes(BYK[b.k]) - bayes(BYK[a.k]));
    const wait = done.length < ms.length ? `<div class="sub" style="text-align:center">${done.length} ${done.length > 1 ? L('votes reçus sur', 'votes in out of') : L('vote reçu sur', 'vote in out of')} ${ms.length}</div>` : '';
    return (rows.length ? ranking(rows, { ms, total: done.length }) : `<h1 class="h1">${L('Aucun oui', 'No yes yet')}</h1>`) + wait + members + `<div class="push">${host ? `<button class="btn2" data-a="gagain">${L('20 autres propositions', '20 more picks')}</button>` : ''}${leave}</div>`;
  },
  lists() {
    const row = (id, label) => `<button class="rowl" data-a="toplist" data-id="${id}"><span>${esc(label)}</span>${CHEV}</button>`;
    return backBtn() + `<h1 class="h1" style="margin-top:0">${L('Les listes', 'Lists')}</h1><button class="btn2" data-a="search" data-from="top" style="margin-top:14px;justify-content:flex-start">${SEARCH}${L('Chercher un titre', 'Search a title')}</button><div class="rows" style="margin-top:14px">${LISTS.map((l) => row(l[0], L(l[1], l[2]))).join('')}</div><div class="lab">${L('Les 100 meilleurs par genre', 'Top 100 by genre')}</div><div class="rows">${GEN.filter((g) => !S.never.includes(g[0])).map((g) => row('g:' + g[0], L(g[1], g[2]))).join('')}</div>`;
  },
  toplist() {
    const f = ui.f, keys = listKeys(ui.id, f), mixed = listMixed(ui.id), films = mixed ? f.ty !== 's' : ui.id !== 'series';
    const grp = (name, list, cur) => `<div class="chips fl">${list.map((c) => `<button class="chip sm ${cur === c[0] ? 'on' : ''}" data-a="lf" data-n="${name}" data-v="${c[0]}">${L(c[1], c[2])}</button>`).join('')}</div>`;
    const nf = (f.era !== 'any') + (f.len !== 'any') + (f.ty !== 'all') + (f.mine ? 0 : 1);
    const filt = ui.open ? (mixed ? grp('ty', [['all', 'Films et séries', 'Films and series'], ['m', 'Films', 'Films'], ['s', 'Séries', 'Series']], f.ty) : '') + grp('era', ERAS, f.era) + (films ? grp('len', LENS, f.len) : '') + grp('mine', [['1', 'Mes plateformes', 'My services'], ['0', 'Toutes les plateformes', 'All services']], f.mine ? '1' : '0') : '';
    const rows = keys.map((k, j) => { const t = BYK[k]; return `<button class="rline t" data-a="fiche" data-k="${k}" data-from="top"><span class="n">${j + 1}</span><span class="th2">${img(t, 'w92')}</span><span class="x"><b>${esc(title(t))}</b><span>${esc(meta(t))}</span><span>${esc(where(t, S.providers))}</span></span>${S.seen[k] ? CHECK(18, '#1F7A3A') : ''}</button>`; }).join('');
    return backBtn() + `<h1 class="h1" style="margin-top:0">${esc(listName(ui.id))}</h1><div class="two" style="margin-top:14px"><button class="btn2 ${nf ? 'y' : ''}" data-a="lfopen">${L('Filtrer', 'Filter')}${nf ? ' (' + nf + ')' : ''}</button><button class="btn2" data-a="topdeck" ${keys.length ? '' : 'disabled'}>${L('Piocher 20 titres', 'Draw 20 titles')}</button></div>${filt}${rows ? `<div class="rows" style="margin-top:14px">${rows}</div>` : `<div class="empty">${L('Rien avec ces filtres.', 'Nothing with these filters.')}</div>`}`;
  },
  carnet() {
    const tab = ui.tab || 'cal';
    const tabs = `<div class="chips" style="margin-top:14px">${[['cal', L('Calendrier', 'Calendar')], ['shows', L('Séries', 'Series')], ['stats', 'Stats']].map((c) => `<button class="chip ${tab === c[0] ? 'on' : ''}" data-a="ctab" data-v="${c[0]}">${c[1]}</button>`).join('')}</div>`;
    const top = backBtn() + `<h1 class="h1" style="margin-top:0">${L('Mon carnet', 'My diary')}</h1>` + tabs;
    const loc = L('fr-FR', 'en-NZ');
    if (tab === 'cal') {
      const now = new Date(), y = ui.y ?? now.getFullYear(), m = ui.m ?? now.getMonth();
      const es = S.log.filter((e) => { const d = new Date(e.d); return d.getFullYear() === y && d.getMonth() === m; }).sort((a, b) => b.d - a.d);
      const by = {}; for (const e of es) (by[new Date(e.d).getDate()] ||= []).push(e);
      const lead = (new Date(y, m, 1).getDay() + 6) % 7, nd = new Date(y, m + 1, 0).getDate(), today = now.getFullYear() === y && now.getMonth() === m ? now.getDate() : 0;
      let cells = '<i></i>'.repeat(lead);
      for (let d = 1; d <= nd; d++) { const l = by[d]; cells += l ? `<button class="d has ${ui.day === d ? 'sel' : ''}" data-a="cday" data-v="${d}"><img src="${IMG}w154${l[0].p}" alt="" loading="lazy"><b>${d}</b>${l.length > 1 ? `<em>${l.length}</em>` : ''}</button>` : `<i class="d ${d === today ? 'today' : ''}"><b>${d}</b></i>`; }
      const nf = es.filter((e) => e.t === 'm').length, ns = new Set(es.filter((e) => e.t === 's').map((e) => e.k)).size;
      const shown = ui.day && by[ui.day] ? by[ui.day] : es;
      const rows = shown.map((e) => { const d = new Date(e.d), r = S.ratings[e.k]; return `<button class="rline t" data-a="${BYK[e.k] ? 'fiche' : 'rate'}" data-k="${e.k}" data-from="log"><span class="dt"><b>${d.getDate()}</b>${d.toLocaleDateString(loc, { weekday: 'short' })}</span><span class="th2"><img src="${IMG}w92${e.p}" alt="" loading="lazy"></span><span class="x"><b>${esc(logTitle(e))}</b><span>${[e.t === 's' ? L('Série', 'Series') : 'Film', e.r ? dur(e.r) : '', pname(e.a)].filter(Boolean).map(esc).join(' · ')}</span>${r && r.n ? `<span class="ks">${[1, 2, 3, 4, 5].map((n) => kernel(n <= r.n, 18)).join('')}</span>` : `<span style="font-weight:700;color:#CF2F23">${L('À noter', 'To rate')}</span>`}</span></button>`; }).join('');
      const wd = Array.from({ length: 7 }, (_, j) => new Date(2024, 0, 1 + j).toLocaleDateString(loc, { weekday: 'narrow' }).toUpperCase());
      return top + `<div class="mnav"><button class="icb" data-a="cal" data-v="-1" aria-label="${L('Mois précédent', 'Previous month')}">${CHEVL}</button><b>${esc(new Date(y, m, 1).toLocaleDateString(loc, { month: 'long', year: 'numeric' }))}</b><button class="icb" data-a="cal" data-v="1" aria-label="${L('Mois suivant', 'Next month')}">${CHEV}</button></div><div class="wk">${wd.map((x) => `<span>${x}</span>`).join('')}</div><div class="cal">${cells}</div>${es.length ? `<div class="lab">${shown !== es ? esc(new Date(y, m, ui.day).toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })) : `${L('Vus ce mois-ci', 'Watched this month')} · ${nf} ${L(nf > 1 ? 'films' : 'film', nf > 1 ? 'films' : 'film')} · ${ns} ${L(ns > 1 ? 'séries' : 'série', 'series')}`}</div><div class="rows">${rows}</div>` : ''}<button class="btn2" data-a="search" data-from="log" style="margin-top:18px">${L('Ajouter un titre vu', 'Add a watched title')}</button>`;
    }
    if (tab === 'shows') {
      const last = {}, nights = {};
      for (const e of S.log) if (e.t === 's') { last[e.k] = Math.max(last[e.k] || 0, e.d); nights[e.k] = (nights[e.k] || 0) + 1; }
      const ks = Object.keys(last).sort((a, b) => (showOf(a).done ? 1 : 0) - (showOf(b).done ? 1 : 0) || last[b] - last[a]);
      if (!ks.length) return top + `<div class="empty">${L('Rien ici pour l’instant.', 'Nothing here yet.')}</div>`;
      return top + `<div class="list">${ks.map((k) => { const e = S.log.find((x) => x.k === k), t = BYK[k], sh = showOf(k), ns = t ? t.ns : 0, td = S.log.some((x) => x.k === k && dk(x.d) === dk(Date.now()));
        return `<div class="tk fav show ${sh.done ? 'done' : ''}"><button class="th" data-a="${t ? 'fiche' : 'rate'}" data-k="${k}" data-from="log" aria-label="${esc(logTitle(e))}"><img src="${IMG}w154${e.p}" alt="" loading="lazy"></button><div class="x"><b>${esc(logTitle(e))}</b><span class="meta" style="font-size:13px">${sh.done ? L('Terminée', 'Finished') : L('Saison ', 'Season ') + sh.s + (ns ? L(' sur ', ' of ') + ns : '')} · ${nights[k]} ${L(nights[k] > 1 ? 'soirs' : 'soir', nights[k] > 1 ? 'nights' : 'night')}</span><div class="chips" style="margin-top:6px">${sh.done ? `<button class="chip sm" data-a="shdone" data-k="${k}">${L('Reprendre', 'Resume')}</button>` : `<button class="chip sm ${td ? 'on' : ''}" data-a="shlog" data-k="${k}">${L('Vu ce soir', 'Watched tonight')}</button>${ns && sh.s >= ns ? '' : `<button class="chip sm" data-a="shnext" data-k="${k}">${L('Saison suivante', 'Next season')}</button>`}<button class="chip sm" data-a="shdone" data-k="${k}">${L('Terminée', 'Finished')}</button>`}</div></div></div>`; }).join('')}</div>`;
    }
    const years = [...new Set(S.log.map((e) => new Date(e.d).getFullYear()))].sort((a, b) => b - a);
    if (!years.length) return top + `<div class="empty">${L('Rien ici pour l’instant.', 'Nothing here yet.')}</div>`;
    const yr = ui.yr && (ui.yr === 'all' || years.includes(+ui.yr)) ? ui.yr : String(years[0]);
    const es = S.log.filter((e) => yr === 'all' || new Date(e.d).getFullYear() === +yr);
    const uniq = [...new Map(es.map((e) => [e.k, e])).values()];
    const nf = es.filter((e) => e.t === 'm').length, ns = uniq.filter((e) => e.t === 's').length, hrs = Math.round(es.reduce((a, e) => a + (e.r || 0), 0) / 60);
    const cnt = (f) => { const c = {}; for (const e of uniq) for (const x of f(e)) c[x] = (c[x] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 5); };
    const hb = (rows, col, name) => rows.length ? rows.map((r) => `<div class="hb"><span>${esc(name(r[0]))}</span><div><i style="width:${Math.round(r[1] / rows[0][1] * 100)}%;background:${col}"></i></div><b>${r[1]}</b></div>`).join('') : '';
    const mon = Array(12).fill(0); if (yr !== 'all') for (const e of es) mon[new Date(e.d).getMonth()]++;
    const mx = Math.max(1, ...mon), hi = mon.indexOf(Math.max(...mon));
    const rated = uniq.filter((e) => S.ratings[e.k] && S.ratings[e.k].n), avg = rated.length ? rated.reduce((a, e) => a + S.ratings[e.k].n, 0) / rated.length : 0;
    const best = rated.filter((e) => S.ratings[e.k].n >= 4).sort((a, b) => S.ratings[b.k].n - S.ratings[a.k].n || b.d - a.d).slice(0, 4);
    const plats = cnt((e) => (e.a && pname(e.a) ? [e.a] : []));
    return top + `<div class="chips" style="margin-top:10px">${[...years.map(String), 'all'].map((v) => `<button class="chip sm ${yr === v ? 'on' : ''}" data-a="cyr" data-v="${v}">${v === 'all' ? L('Depuis le début', 'All time') : v}</button>`).join('')}</div>
<div class="nums"><div class="tk"><b>${nf}</b><span>${L(nf > 1 ? 'films' : 'film', nf > 1 ? 'films' : 'film')}</span></div><div class="tk"><b>${ns}</b><span>${L(ns > 1 ? 'séries' : 'série', 'series')}</span></div><div class="tk"><b>${hrs} h</b><span>${L('devant l’écran', 'of screen time')}</span></div></div>
${yr === 'all' && years.length > 1 ? `<div class="lab">${L('Par année', 'By year')}</div><div class="vb">${[...years].reverse().map((v) => { const n = es.filter((e) => new Date(e.d).getFullYear() === v).length, mxy = Math.max(...years.map((w) => es.filter((e) => new Date(e.d).getFullYear() === w).length)); return `<div style="max-width:64px"><i style="height:${Math.round(n / mxy * 84)}px" class="${n === mxy ? 'hi' : ''}"></i><span>${v}</span></div>`; }).join('')}</div>` : ''}
${yr !== 'all' ? `<div class="lab">${L('Par mois', 'By month')}</div><div class="vb">${mon.map((n, j) => `<div><i style="height:${Math.round(n / mx * 84)}px" class="${n && j === hi ? 'hi' : ''}"></i><span>${new Date(2024, j, 1).toLocaleDateString(loc, { month: 'narrow' }).toUpperCase()}</span></div>`).join('')}</div>` : ''}
<div class="lab">${L('Mes genres', 'My genres')}</div>${hb(cnt((e) => e.g || []), '#FFC83D', GNAME)}
${plats.length ? `<div class="lab">${L('Mes plateformes', 'My services')}</div>${hb(plats, '#CF2F23', (id) => pname(+id))}` : ''}
${rated.length ? `<div class="lab">${L('Ma note moyenne', 'My average rating')}</div><div class="avg"><b>${avg.toFixed(1).replace('.', L(',', '.'))}</b><span>/ 5 ${L('sur', 'over')} ${rated.length} ${L(rated.length > 1 ? 'titres notés' : 'titre noté', rated.length > 1 ? 'rated titles' : 'rated title')}</span><span class="ks">${[1, 2, 3, 4, 5].map((n) => kernel(n <= Math.round(avg), 18)).join('')}</span></div>` : ''}
${best.length ? `<div class="lab">${L('Mes préférés', 'My favourites')}</div><div class="best">${best.map((e) => `<button class="po" data-a="${BYK[e.k] ? 'fiche' : 'rate'}" data-k="${e.k}" data-from="log"><img src="${IMG}w154${e.p}" alt="" loading="lazy"></button>`).join('')}${'<i></i>'.repeat(4 - best.length)}</div>` : ''}`;
  },
  account() {
    const h = backBtn() + `<h1 class="h1" style="margin-top:0">${L('Mon compte', 'My account')}</h1>`;
    if (S.acct) return h + `<div class="tk" style="overflow:hidden;margin-top:18px"><div style="padding:16px 18px"><div class="lab" style="margin:0 0 6px">${L('Connecté', 'Signed in')}</div><b style="font-size:17px;word-break:break-all">${esc(S.acct.email)}</b><div class="mut" style="margin-top:4px">${L('Carnet, notes et favoris gardés', 'Diary, ratings and saved titles kept')} · ${S.acct.dirty ? L('envoi en attente', 'upload pending') : L('à jour', 'up to date')}</div></div><div class="perf"></div><div style="padding:12px 16px"><button class="btn2" data-a="passwd">${L('Changer le mot de passe', 'Change password')}</button><button class="btn2" data-a="logout" style="margin-top:10px">${L('Se déconnecter', 'Sign out')}</button></div></div><div style="text-align:center;margin-top:14px"><button class="link" data-a="delacct">${L('Supprimer le compte', 'Delete account')}</button></div>`;
    return h + `<div class="lab">${L('Adresse e-mail', 'Email address')}</div><input class="inp" id="email" type="email" autocomplete="email" autocapitalize="none" maxlength="250" value="${esc(ui.email || '')}"><div class="lab">${L('Mot de passe', 'Password')}</div><input class="inp" id="pw" type="password" autocomplete="current-password" maxlength="200"><div style="margin-top:22px">${cta(L('Se connecter', 'Sign in'), 'login')}</div><button class="btn2" data-a="signup" style="margin-top:10px">${L('Créer un compte', 'Create an account')}</button>`;
  },
  delacct() {
    return backBtn() + `<h1 class="h1" style="margin-top:0">${L('Supprimer le compte', 'Delete account')}</h1><div class="lab">${L('Mot de passe', 'Password')}</div><input class="inp" id="pwdel" type="password" autocomplete="current-password" maxlength="200"><div class="push">${cta(L('Supprimer', 'Delete'), 'delsave')}</div>`;
  },
  passwd() {
    return backBtn() + `<h1 class="h1" style="margin-top:0">${L('Mot de passe', 'Password')}</h1><div class="lab">${L('Mot de passe actuel', 'Current password')}</div><input class="inp" id="pwold" type="password" autocomplete="current-password" maxlength="200"><div class="lab">${L('Nouveau mot de passe', 'New password')}</div><input class="inp" id="pwnew" type="password" autocomplete="new-password" maxlength="200"><div class="push">${cta(L('Enregistrer', 'Save'), 'passwdsave')}</div>`;
  },
  search() {
    return backBtn() + `<h1 class="h1" style="margin-top:0">${ui.from === 'log' ? L('Ajouter un titre vu', 'Add a watched title') : L('Chercher un titre', 'Search a title')}</h1><input class="inp" id="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" maxlength="60" style="margin-top:16px" value="${esc(ui.q || '')}"><div id="sr">${searchRows()}</div>`;
  },
  settings() {
    const reg = REGIONS.find((r) => r[0] === S.region);
    const row = (a, fr, en, v) => `<button class="rowl" data-a="${a}"><span>${L(fr, en)}</span><span class="v">${esc(v)}${CHEV}</span></button>`;
    return backBtn() + `<h1 class="h1" style="margin-top:0">${L('Réglages', 'Settings')}</h1><div class="rows" style="margin-top:14px">${row('setprov', 'Mes plateformes', 'My services', S.providers.map(pname).filter(Boolean).join(', '))}${row('setgen', 'Mes genres', 'My genres', S.likes.length + L(' aimés, ', ' liked, ') + S.never.length + L(' jamais', ' never'))}${row('setsince', 'Époque', 'Era', S.since ? L('Depuis ', 'Since ') + S.since : L('Toutes', 'Any'))}${row('setregion', 'Pays', 'Country', L(reg[1], reg[2]))}${row('lang', 'Langue de l’app', 'App language', L('Français', 'English'))}${row('setname', 'Mon prénom', 'My name', S.name)}${row('account', 'Mon compte', 'My account', S.acct ? S.acct.email : L('Se connecter', 'Sign in'))}${row('ratings', 'Mes notes', 'My ratings', nt(Object.keys(S.ratings).length))}${row('seenlist', 'Déjà vus', 'Seen', nt(Object.keys(S.seen).length))}</div>
<div class="note">Ticket ${VERSION} · ${L('catalogue du', 'catalogue of')} ${CAT ? CAT.updated : ''} · ${CAT ? CAT.titles.length : 0} ${L('titres', 'titles')}<br>${L('Ce produit utilise l’API TMDB mais n’est ni approuvé ni certifié par TMDB. Disponibilités par plateforme : JustWatch.', 'This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability: JustWatch.')}</div>`;
  },
  setprov() { return backBtn() + `<h1 class="h1" style="margin-top:0">${L('Mes plateformes', 'My services')}</h1>` + provGrid() + `<div class="push">${cta('OK', 'back', S.providers.length ? '' : 'disabled')}</div>`; },
  setgen() { return backBtn() + `<h1 class="h1" style="margin-top:0">${L('Mes genres', 'My genres')}</h1>` + genreGrid(true) + `<div class="push">${cta('OK', 'back')}</div>`; },
  setname() { return backBtn() + `<h1 class="h1" style="margin-top:0">${L('Mon prénom', 'My name')}</h1><input class="inp" id="name" maxlength="20" style="margin-top:18px" value="${esc(S.name)}"><div class="push">${cta('OK', 'namesave')}</div>`; },
  tlist() {
    const keys = ui.kind === 'ratings' ? Object.keys(S.ratings) : Object.keys(S.seen);
    const rows = keys.reverse().map((k) => { const t = BYK[k], r = S.ratings[k]; const ti = t ? title(t) : (r && r.ti) || ''; if (!ti) return ''; return `<button class="rline" data-a="fiche" data-k="${k}" data-from="list"><span class="x"><b>${esc(ti)}</b><span>${t ? esc(meta(t)) : ''}</span></span><span style="font-weight:700">${r ? (r.n ? r.n + ' / 5' : L('arrêté', 'stopped')) : L('Noter', 'Rate')}</span></button>`; }).join('');
    return backBtn() + `<h1 class="h1" style="margin-top:0">${ui.kind === 'ratings' ? L('Mes notes', 'My ratings') : L('Déjà vus', 'Seen')}</h1>${rows ? `<div class="rows" style="margin-top:14px">${rows}</div>` : `<div class="empty">${L('Rien ici pour l’instant.', 'Nothing here yet.')}</div>`}`;
  },
  error() { return `<div class="empty">${L('Le catalogue n’a pas pu être chargé. Vérifie la connexion.', 'The catalogue could not be loaded. Check your connection.')}</div><div class="push">${cta(L('Réessayer', 'Try again'), 'retry')}</div>`; }
};
const LISTS = [['films', '100 meilleurs films', 'Top 100 films', (t) => t.t === 'm' && t.vc >= 300], ['series', '100 meilleures séries', 'Top 100 series', (t) => t.t === 's' && t.vc >= 150], ['anim', '100 films d’animation', 'Top 100 animated films', (t) => t.t === 'm' && has(t, 'animation') && t.vc >= 100], ['xmas', 'Films et séries de Noël', 'Christmas films and series', (t) => !!t.x]];
const listMixed = (id) => id === 'xmas' || id.startsWith('g:');
const listName = (id) => { if (id.startsWith('g:')) return L('Les 100 meilleurs : ', 'Top 100: ') + GNAME(id.slice(2)); const l = LISTS.find((x) => x[0] === id); return L(l[1], l[2]); };
const topScore = (t) => (t.v * t.vc + 6.8 * 800) / (t.vc + 800);
function listKeys(id, f) {
  const g = id.startsWith('g:') ? id.slice(2) : '', l = LISTS.find((x) => x[0] === id);
  const test = g ? (t) => t.g.includes(g) && t.vc >= 100 : l[3];
  return CAT.titles.filter((t) => test(t) && (f.ty === 'all' || !listMixed(id) || t.t === f.ty) && eraOk(t, f.era) && lenOk(t, f.len) && (!f.mine || t.a.some((p) => S.providers.includes(p)))).sort((a, b) => topScore(b) - topScore(a)).slice(0, 100).map(key);
}
const SEARCH = svg('<circle cx="11" cy="11" r="6"></circle><path d="M16 16l5 5"></path>', 20, 2.2);
const showOf = (k) => S.shows[k] || { s: 1, done: false };
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
let rem = { q: '', st: '', res: [] }, remT = null;
function remote() {
  clearTimeout(remT);
  const q = (ui.q || '').trim();
  if (norm(q).length < 2) { rem = { q: '', st: '', res: [] }; return; }
  if (rem.q === q) return;
  rem = { q, st: 'wait', res: [] };
  remT = setTimeout(async () => {
    let res = [], st = 'ok';
    try { const r = await fetch(TMDB + '?q=' + encodeURIComponent(q) + '&lang=' + S.lang); if (!r.ok) throw new Error(r.status); res = (await r.json()).results || []; } catch (e) { st = 'off'; }
    if (rem.q !== q) return;
    rem = { q, st, res };
    const sr = document.getElementById('sr'); if (sr && ui.screen === 'search') sr.innerHTML = searchRows();
  }, 350);
}
function searchRows() {
  const q = norm(ui.q);
  if (q.length < 2) return '';
  const hit = [], from = ui.from === 'log' ? 'log' : 'top';
  for (const t of CAT.titles) { const a = norm(t.en), b = norm(t.fr); if (a.includes(q) || b.includes(q)) { hit.push([a.startsWith(q) || b.startsWith(q) ? 0 : 1, t]); } }
  hit.sort((x, y) => x[0] - y[0]);
  const inCat = new Set(hit.map(([, t]) => key(t)));
  const more = rem.q === (ui.q || '').trim() ? rem.res.filter((r) => !inCat.has(r.k)) : [];
  if (!hit.length && !more.length) return rem.st === 'wait' || rem.q !== (ui.q || '').trim() ? '' : `<div class="empty">${rem.st === 'off' ? L('Aucun titre trouvé sur les plateformes suivies par l’app.', 'No title found on the services the app follows.') : L('Aucun titre trouvé.', 'No title found.')}</div>`;
  const row = (k, p, ti, l2, l3, act) => `<button class="rline t" data-a="${act}" data-k="${k}" data-from="${from}"><span class="th2"><img src="${IMG}w92${p}" alt="" decoding="async" loading="lazy"></span><span class="x"><b>${esc(ti)}</b><span>${esc(l2)}</span><span>${esc(l3)}</span></span>${S.seen[k] ? CHECK(18, '#1F7A3A') : ''}</button>`;
  return (hit.length ? `<div class="rows" style="margin-top:14px">${hit.slice(0, 40).map(([, t]) => row(key(t), t.p, title(t), meta(t), where(t, S.providers), 'fiche')).join('')}</div>` : '') + (more.length ? `<div class="lab">${L('Ailleurs', 'Elsewhere')}</div><div class="rows" id="more">${more.map((r) => row(r.k, r.p, r.ti, [r.y || '', r.k[0] === 's' ? L('Série', 'Series') : L('Film', 'Film')].filter(Boolean).join(' · '), '', 'remote')).join('')}</div>` : '');
}
const CHEVL = svg('<path d="M15 5l-7 7 7 7"></path>', 16, 2.5, '#6B5560');
const dk = (ts) => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const logTitle = (e) => (BYK[e.k] ? title(BYK[e.k]) : (S.lang === 'fr' ? e.fr : e.ti) || e.ti);
const monthCount = () => { const n = new Date(); return S.log.filter((e) => { const d = new Date(e.d); return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth(); }).length; };
function logAdd(k, ts) {
  const t = BYK[k]; if (!t) return;
  if (S.log.some((e) => e.k === k && dk(e.d) === dk(ts))) return;
  S.log.push({ k, d: ts, ti: t.en, fr: t.fr, t: t.t, r: t.r || 0, g: t.g, p: t.p, a: t.a.find((p) => S.providers.includes(p)) ?? t.a[0] });
}
function logSet(k, day) {
  const p = day.split('-').map(Number), ts = new Date(p[0], p[1] - 1, p[2], 12).getTime();
  const es = S.log.filter((e) => e.k === k).sort((a, b) => b.d - a.d);
  if (!es.length) logAdd(k, ts); else if (dk(es[0].d) !== day) es[0].d = ts;
}
function migrateLog() {
  if (S.logv) return;
  for (const k in S.ratings) { const r = S.ratings[k]; if (r.d && !S.log.some((e) => e.k === k)) logAdd(k, r.d); }
  if (S.pending && S.pending.d && !S.log.some((e) => e.k === S.pending.k)) logAdd(S.pending.k, S.pending.d);
  S.logv = 1; save(true);
}
const SYNCK = ['lang', 'region', 'providers', 'likes', 'never', 'since', 'name', 'ratings', 'seen', 'favs', 'no', 'pending', 'log', 'logv', 'onboarded', 'shows', 'extra'];
const snap = () => Object.fromEntries(SYNCK.map((k) => [k, S[k]]));
const clean = (r) => { const o = {}; for (const k of SYNCK) if (r && k in r && typeof r[k] === typeof DEF[k] && Array.isArray(r[k]) === Array.isArray(DEF[k])) o[k] = r[k]; if (r && r.pending && typeof r.pending === 'object') o.pending = r.pending; return o; };
async function acc(body) {
  const r = await fetch(ACC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'net'), { data: d });
  return d;
}
function merge(remote) {
  const r = clean(remote), u = (a, b) => [...new Set([...(a || []), ...(b || [])])];
  if (!S.onboarded && r.onboarded) { for (const k of ['lang', 'region', 'since', 'name']) if (k in r) S[k] = r[k]; }
  S.onboarded = S.onboarded || !!r.onboarded;
  S.name = S.name || r.name || '';
  S.never = u(S.never, r.never); S.likes = u(S.likes, r.likes).filter((g) => !S.never.includes(g));
  S.providers = u(S.providers, r.providers); S.favs = u(S.favs, r.favs);
  for (const k in r.ratings || {}) if (!S.ratings[k] || (r.ratings[k].d || 0) > (S.ratings[k].d || 0)) S.ratings[k] = r.ratings[k];
  S.seen = Object.assign({}, r.seen, S.seen);
  S.shows = Object.assign({}, r.shows, S.shows);
  S.extra = Object.assign({}, r.extra, S.extra);
  for (const k in r.no || {}) S.no[k] = Math.max(S.no[k] || 0, r.no[k]);
  for (const e of r.log || []) if (e && e.k && !S.log.some((x) => x.k === e.k && dk(x.d) === dk(e.d))) S.log.push(e);
  S.favs = S.favs.filter((k) => !S.seen[k]);
  S.pending = S.pending || r.pending || null;
  S.logv = Math.max(S.logv || 0, r.logv || 0);
}
let syncT = null, pushing = false;
function syncSoon() { clearTimeout(syncT); syncT = setTimeout(push, 2500); }
async function push(depth = 0) {
  if (!S.acct || pushing) return;
  pushing = true;
  try { const r = await acc({ a: 'put', token: S.acct.token, rev: S.acct.rev, state: snap() }); S.acct.rev = r.rev; S.acct.dirty = false; save(true); if (ui.screen === 'account') render(); }
  catch (e) {
    if (e.message === 'conflict' && depth < 2) { if (e.data.state) merge(e.data.state); S.acct.rev = e.data.rev; save(true); pushing = false; return push(depth + 1); }
    if (e.message === 'auth') { S.acct = null; save(true); }
  }
  pushing = false;
}
async function pull() {
  if (!S.acct) return;
  try {
    const r = await acc({ a: 'get', token: S.acct.token });
    if (r.state && r.rev !== S.acct.rev) {
      const reg = S.region;
      if (S.acct.dirty) merge(r.state); else Object.assign(S, clean(r.state));
      S.acct.rev = r.rev; save(true);
      if (S.region !== reg) await loadCat(S.region);
      if (['home', 'carnet', 'favs', 'settings'].includes(ui.screen)) render();
    }
    if (S.acct.dirty) push();
  } catch (e) { if (e.message === 'auth') { S.acct = null; save(true); } }
}
async function sign(a) {
  const email = (document.getElementById('email').value || '').trim().toLowerCase(), password = document.getElementById('pw').value || '';
  ui.email = email;
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) { toast(L('Un e-mail valide et un mot de passe de 8 caractères au moins', 'A valid email and a password of at least 8 characters')); return; }
  try {
    const r = await acc({ a, email, password });
    const reg = S.region, was = S.onboarded;
    S.acct = { email: r.email, token: r.token, rev: r.rev, dirty: true };
    if (r.state) merge(r.state);
    save(true);
    if (S.region !== reg) await loadCat(S.region);
    migrateLog();
    await push();
    toast(a === 'signup' ? L('Compte créé', 'Account created') : L('Connecté', 'Signed in'));
    if (!was && S.onboarded) home(); else render();
  } catch (e) {
    toast(e.message === 'wrong' ? L('E-mail ou mot de passe incorrect', 'Wrong email or password') : e.message === 'exists' ? L('Un compte existe déjà avec cet e-mail', 'An account already exists with this email') : e.message === 'locked' ? L('Trop d’essais. Réessaie dans 15 minutes.', 'Too many tries. Try again in 15 minutes.') : L('Pas de connexion au compte. Réessaie.', 'Could not reach the account. Try again.'));
  }
}
const nt = (n) => n + ' ' + (n > 1 ? L('titres', 'titles') : L('titre', 'title'));
const av = (i, name, s) => { const c = AVC[i % AVC.length]; return `<div class="av ${s ? 's' : ''}" style="background:${c[0]};color:${c[1]}">${esc((name || '?').trim().charAt(0).toUpperCase())}</div>`; };
function favRow(t, from) { return `<button class="tk fav" data-a="fiche" data-k="${key(t)}" data-from="${from}"><span class="th">${img(t, 'w154')}</span><span class="x"><b>${esc(title(t))}</b><span class="meta" style="font-size:13px">${esc(meta(t))}</span><span class="mut" style="font-size:13px">${esc(genres(t))}</span><span class="w">${esc(where(t, S.providers))}</span></span></button>`; }
function ranking(rows, g) {
  const avs = (r) => (g ? `<div class="avs">${r.who.map((i) => av(i, g.ms[i].name, true)).join('')}</div>` : '');
  const from = g ? 'room' : 'results';
  const w = rows[0], t = BYK[w.k];
  let h = `<div class="marq"><div class="bulbs"></div><h2>${L('À L’AFFICHE CE SOIR', 'NOW SHOWING TONIGHT')}</h2><div class="bulbs"></div><div class="win"><div class="po">${img(t, 'w342')}</div><div class="x"><div class="ttl">${esc(title(t))}</div><div class="meta" style="font-size:13px">${esc(meta(t))}</div><div class="mut" style="font-size:13px">${esc(where(t, g ? null : S.providers))}</div>${g ? `<div style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700">${avs(w)}${w.who.length} ${L('oui sur', 'yes out of')} ${g.total}</div>` : ''}<button class="cta sm" data-a="watch" data-k="${w.k}" style="margin-top:auto">${L('On regarde ça', 'Watch this')}</button><button class="link" data-a="fiche" data-k="${w.k}" data-from="${from}" style="min-height:32px">${L('Fiche +', 'More +')}</button></div></div></div>`;
  const pod = rows.slice(1, 3);
  if (pod.length) h += `<div class="pod">${pod.map((r, j) => { const x = BYK[r.k]; return `<button class="tk pc" data-a="fiche" data-k="${r.k}" data-from="${from}"><div class="po">${img(x, 'w342')}</div><div class="av rank">${j + 2}</div><div class="t">${esc(title(x))}</div><div class="f"><span>${esc(where(x, g ? null : S.providers))}</span>${avs(r)}</div></button>`; }).join('')}${pod.length === 1 ? '<div style="flex:1"></div>' : ''}</div>`;
  const rest = rows.slice(3);
  if (rest.length) h += `<div class="rows" style="margin-top:10px">${rest.map((r, j) => { const x = BYK[r.k]; return `<button class="rline" data-a="fiche" data-k="${r.k}" data-from="${from}"><span class="n">${j + 4}</span><span class="x"><b>${esc(title(x))}</b><span>${esc(where(x, g ? null : S.providers))} · ${esc(meta(x))}</span></span>${avs(r)}</button>`; }).join('')}</div>`;
  return h;
}

function render(top) {
  extras();
  if (ui.screen !== 'room') { clearInterval(pollT); pollT = null; }
  const fn = SCREENS[ui.screen] || SCREENS.home;
  document.documentElement.lang = S.lang;
  app.innerHTML = header() + `<div class="main" data-screen="${ui.screen}">${fn()}</div>`;
  if (top) window.scrollTo(0, 0);
  if (ui.screen === 'deck') { bindCard(); if (deck) warm(deck.keys.slice(deck.i + 1, deck.i + 4), 'w500'); }
  if (ui.screen === 'room' && !pollT) { pollT = setInterval(poll, 3000); }
}

function startDeck(keys, scores, mode, ctx) { warm(keys.slice(0, 3), 'w500'); warm(keys, 'w154'); deck = { keys, scores: scores || {}, i: 0, votes: {}, mode, moods: (ctx && ctx.moods) || [], providers: (ctx && ctx.providers) || S.providers }; }
function newSolo(exclude) {
  const r = pick(myCtx(S.tonight, exclude));
  if (!r.keys.length) { toast(L('Rien ne correspond. Essaie d’autres réponses ou ajoute des plateformes.', 'Nothing matches. Try other answers or add services.')); return false; }
  startDeck(r.keys, r.scores, 'solo', S.tonight); return true;
}
function vote(v) {
  const d = deck; if (!d) return;
  const k = d.keys[d.i], t = BYK[k];
  if (v === 'later') { if (!S.favs.includes(k)) S.favs.unshift(k); d.votes[k] = 0; toast(L('Gardé pour une prochaine fois', 'Saved for later')); }
  else if (v === 'seen') { S.seen[k] = 1; d.votes[k] = 0; if (t && !S.ratings[k]) toast(L('Rangé dans Déjà vus, à noter dans Réglages', 'Filed under Seen, rate it in Settings')); }
  else if (v === 'yes') d.votes[k] = 1;
  else { d.votes[k] = 0; S.no[k] = Date.now(); }
  save(); d.i++;
  const end = d.i >= d.keys.length;
  if (d.mode === 'group') { sendVotes(end); if (end) { go('room', null, true); return; } }
  else if (end) { go('results', null, true); return; }
  render(true);
}
function bindCard() {
  const c = document.getElementById('card'); if (!c) return;
  let x0 = null, dx = 0, y0 = 0, locked = false;
  const sy = c.querySelector('.stamp.y'), sn = c.querySelector('.stamp.n');
  c.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; dx = 0; locked = false; c.style.transition = 'none'; });
  c.addEventListener('pointermove', (e) => {
    if (x0 === null) return;
    dx = e.clientX - x0;
    if (!locked) { if (Math.abs(e.clientY - y0) > 14 && Math.abs(dx) < 14) { x0 = null; return; } if (Math.abs(dx) > 14) { locked = true; try { c.setPointerCapture(e.pointerId); } catch (er) {} } else return; }
    c.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
    sy.style.opacity = Math.max(0, Math.min(1, dx / 90)); sn.style.opacity = Math.max(0, Math.min(1, -dx / 90));
  });
  const end = () => {
    if (x0 === null) return; x0 = null;
    c.style.transition = 'transform .18s ease-out';
    if (Math.abs(dx) > 90) { const yes = dx > 0; c.style.transform = `translateX(${yes ? 520 : -520}px) rotate(${yes ? 20 : -20}deg)`; setTimeout(() => vote(yes ? 'yes' : 'no'), 150); }
    else { c.style.transform = ''; sy.style.opacity = 0; sn.style.opacity = 0; }
  };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
}

async function api(body) {
  const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'net');
  return d;
}
const member = () => ({ id: S.me, name: (S.name || '?').slice(0, 20), providers: S.providers, never: S.never, likes: S.likes, seen: Object.keys(S.seen).slice(-400) });
const apiErr = (e) => toast(e.message === 'notfound' ? L('Cette soirée n’existe plus.', 'This room no longer exists.') : e.message === 'full' ? L('La soirée est complète.', 'The room is full.') : L('Pas de connexion à la soirée. Réessaie.', 'Could not reach the room. Try again.'));
async function setRoom(r) {
  room = r;
  if (r && (!CAT || CAT.region !== r.region)) await loadCat(r.region);
}
async function poll() {
  if (!S.room) return;
  try {
    const r = await fetch(API + '?code=' + encodeURIComponent(S.room));
    if (r.status === 404) { S.room = null; save(); room = null; ui.err = L('Cette soirée n’existe plus.', 'This room no longer exists.'); if (ui.screen === 'room') render(); return; }
    if (!r.ok) return;
    const d = await r.json();
    const before = JSON.stringify(room);
    await setRoom(d);
    if (!d.members.some((m) => m.id === S.me)) { try { await setRoom(await api({ a: 'join', code: d.code, member: member() })); } catch (e) {} }
    if (ui.screen === 'room' && JSON.stringify(room) !== before) render();
  } catch (e) {}
}
let sendT = null;
function sendVotes(done) {
  clearTimeout(sendT);
  const body = { a: 'vote', code: S.room, id: S.me, round: deck.round, votes: Object.assign({}, deck.votes), done: !!done };
  const send = (n) => api(body).then((r) => { if (done) setRoom(r).then(() => { if (ui.screen === 'room') render(); }); }).catch(() => { if (n < 4) setTimeout(() => send(n + 1), 1500); });
  if (done) send(0); else sendT = setTimeout(() => send(3), 600);
}
function groupPicks(exclude) {
  const ms = room.members, u = (f) => [...new Set(ms.flatMap(f))];
  return pick(Object.assign({}, room.tonight, { providers: u((m) => m.providers), never: u((m) => m.never), likes: u((m) => m.likes), since: 0, keepNo: true, exclude: new Set([...u((m) => m.seen || []), ...(exclude || [])]) })).keys;
}
async function leaveRoom() { S.room = null; room = null; save(); await loadCat(S.region); home(); }

const ACT = {
  home() { if (S.onboarded) home(); },
  back,
  lang() { S.lang = S.lang === 'fr' ? 'en' : 'fr'; save(); render(); },
  settings() { if (ui.screen !== 'settings') go('settings'); },
  async region(el) { S.region = el.dataset.id; save(); await loadCat(S.region); const ok = new Set(CAT.providers.map((p) => p.id)); S.providers = S.providers.filter((p) => ok.has(p)); save(); render(); },
  prov(el) { const id = +el.dataset.id, i = S.providers.indexOf(id); if (i >= 0) S.providers.splice(i, 1); else S.providers.push(id); save(); render(); },
  moregen() { ui.all = true; render(); },
  stepback() { if (ui.screen === 'onboard') { ui.step--; render(true); } else if (ui.i > 0) { ui.i--; render(true); } },
  obnext() { ui.step = (ui.step || 0) + 1; render(true); },
  obdone() { S.onboarded = true; save(); stack = []; if (ui.code) go('group', { code: ui.code }, true); else home(); },
  start() { go('questions', { q: { who: 'solo', type: 'any', time: 'all', era: 'any', moods: [] }, steps: ['who', 'type', 'time', 'era', 'mood'], i: 0 }); },
  qopt(el) { const id = ui.steps[ui.i]; ui.q[id] = el.dataset.v; ui.i++; render(true); },
  mood(el) { const v = el.dataset.v, m = ui.q.moods, i = m.indexOf(v); if (i >= 0) m.splice(i, 1); else m.push(v); render(); },
  async qdone() {
    const q = ui.q, tonight = { who: q.who, type: q.type, time: q.time, era: q.era, moods: q.moods };
    if (ui.forGroup) {
      try { const r = await api({ a: 'create', region: S.region, tonight, member: member() }); S.room = r.code; save(); await setRoom(r); stack = []; go('room', null, true); } catch (e) { apiErr(e); }
      return;
    }
    S.tonight = tonight; save();
    if (newSolo()) go('deck', null, true);
  },
  vote(el) { vote(el.dataset.v); },
  fiche(el) { go('fiche', { k: el.dataset.k, from: el.dataset.from }); },
  async remote(el) {
    const k = el.dataset.k, from = el.dataset.from;
    if (!BYK[k]) {
      try { const r = await fetch(TMDB + '?k=' + k + '&region=' + S.region); if (!r.ok) throw new Error(r.status); const t = (await r.json()).title; if (!t || !Array.isArray(t.g) || !Array.isArray(t.a) || !Array.isArray(t.c)) throw new Error('bad'); S.extra[k] = t; BYK[k] = t; save(true); }
      catch (e) { toast(L('Fiche introuvable. Réessaie.', 'Could not load this title. Try again.')); return; }
    }
    go('fiche', { k, from });
  },
  ficheyes() { back(); vote('yes'); },
  fav(el) { const k = el.dataset.k, i = S.favs.indexOf(k); if (i >= 0) S.favs.splice(i, 1); else S.favs.unshift(k); save(); render(); },
  favs() { go('favs'); },
  lists() { go('lists'); },
  carnet() { go('carnet', { tab: 'cal' }); },
  ctab(el) { ui.tab = el.dataset.v; render(true); },
  cyr(el) { ui.yr = el.dataset.v; render(); },
  cal(el) { const n = new Date(); const d = new Date(ui.y ?? n.getFullYear(), (ui.m ?? n.getMonth()) + +el.dataset.v, 1); ui.y = d.getFullYear(); ui.m = d.getMonth(); ui.day = 0; render(); },
  account() { go('account'); },
  passwd() { go('passwd'); },
  delacct() { go('delacct'); },
  async delsave() {
    const password = document.getElementById('pwdel').value || '';
    try { await acc({ a: 'delete', token: S.acct.token, password }); S.acct = null; save(true); toast(L('Compte supprimé', 'Account deleted')); back(); }
    catch (e) { toast(e.message === 'wrong' ? L('Mot de passe incorrect', 'Wrong password') : L('Pas de connexion au compte. Réessaie.', 'Could not reach the account. Try again.')); }
  },
  async passwdsave() {
    const old = document.getElementById('pwold').value || '', password = document.getElementById('pwnew').value || '';
    if (password.length < 8) { toast(L('8 caractères au moins', 'At least 8 characters')); return; }
    try { await acc({ a: 'passwd', token: S.acct.token, old, password }); toast(L('Mot de passe changé', 'Password changed')); back(); }
    catch (e) { toast(e.message === 'wrong' ? L('Mot de passe actuel incorrect', 'Wrong current password') : L('Pas de connexion au compte. Réessaie.', 'Could not reach the account. Try again.')); }
  },
  search(el) { go('search', { from: el.dataset.from, q: '' }); setTimeout(() => { const q = document.getElementById('q'); if (q) q.focus(); }, 50); },
  cday(el) { const d = +el.dataset.v; ui.day = ui.day === d ? 0 : d; render(); },
  shlog(el) { const k = el.dataset.k, now = Date.now(), i = S.log.findIndex((e) => e.k === k && dk(e.d) === dk(now)); if (i >= 0) { if (S.log.filter((e) => e.k === k).length > 1) S.log.splice(i, 1); } else { const o = S.log.find((e) => e.k === k); if (BYK[k]) logAdd(k, now); else if (o) S.log.push(Object.assign({}, o, { d: now })); } save(); render(); },
  shnext(el) { const k = el.dataset.k, sh = showOf(k); S.shows[k] = { s: sh.s + 1, done: false }; save(); render(); },
  shdone(el) { const k = el.dataset.k, sh = showOf(k); S.shows[k] = { s: sh.s, done: !sh.done }; save(); render(); },
  login() { sign('login'); },
  signup() { sign('signup'); },
  async logout() { const t = S.acct && S.acct.token; S.acct = null; save(true); render(); if (t) acc({ a: 'logout', token: t }).catch(() => {}); },
  toplist(el) { go('toplist', { id: el.dataset.id, f: { era: 'any', len: 'any', ty: 'all', mine: true }, open: false }); },
  lfopen() { ui.open = !ui.open; render(); },
  lf(el) { const n = el.dataset.n, v = el.dataset.v; ui.f[n] = n === 'mine' ? v === '1' : v; render(); },
  topdeck() {
    const all = listKeys(ui.id, ui.f), rank = Object.fromEntries(all.map((k, i) => [k, 1000 - i]));
    const pool = all.filter((k) => !S.seen[k]); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const keys = pool.slice(0, 20).sort((a, b) => rank[b] - rank[a]);
    if (!keys.length) { toast(L('Tout est déjà vu dans cette liste.', 'Everything here is already seen.')); return; }
    startDeck(keys, rank, 'solo', null); go('deck');
  },
  favf(el) { ui.f = el.dataset.v; render(); },
  favdeck() { const keys = S.favs.filter((k) => BYK[k]).slice(0, 20); startDeck(keys, Object.fromEntries(keys.map((k, i) => [k, 100 - i])), 'solo', null); go('deck'); },
  results() { go('results', null, true); },
  more20() { if (newSolo(deck ? deck.keys : [])) go('deck', null, true); },
  watch(el) { const k = el.dataset.k, t = BYK[k]; S.pending = { k, ti: title(t), d: Date.now() }; S.seen[k] = 1; logAdd(k, Date.now()); const i = S.favs.indexOf(k); if (i >= 0) S.favs.splice(i, 1); save(); home(); toast(L('Bonne séance ! Sur ', 'Enjoy! On ') + where(t, S.providers)); },
  rate(el) { const k = el.dataset.k, r = S.ratings[k] || {}; const le = S.log.find((e) => e.k === k); go('rate', { k, r: { n: r.n || 0, m: r.m || 'same', st: r.st || '', d: dk(le ? le.d : Date.now()) } }); },
  rn(el) { ui.r.n = +el.dataset.v; if (ui.r.st === 'nowatch') ui.r.st = ''; render(); },
  rm(el) { ui.r.m = el.dataset.v; render(); },
  rst(el) { ui.r.st = ui.r.st === el.dataset.v ? '' : el.dataset.v; render(); },
  ratesave() {
    const k = ui.k, t = BYK[k], r = ui.r;
    const sd = document.getElementById('seenon'); if (sd && /^\d{4}-\d\d-\d\d$/.test(sd.value)) r.d = sd.value;
    if (r.st === 'nowatch') { delete S.seen[k]; delete S.ratings[k]; S.log = S.log.filter((e) => e.k !== k); }
    else { logSet(k, r.d); const old = S.ratings[k] || {}; S.ratings[k] = { n: r.n, m: r.m, st: r.st, g: t ? t.g : old.g || [], ti: t ? t.en : old.ti || '', d: Date.now() }; S.seen[k] = 1; }
    if (S.pending && S.pending.k === k) S.pending = null;
    save(); toast(L('C’est noté', 'Saved')); back();
  },
  group() { go('group'); },
  resume() { go('room'); poll(); },
  readName() { const el = document.getElementById('name'); if (el) { S.name = el.value.trim().slice(0, 20); save(); } return S.name; },
  gcreate() { if (!ACT.readName()) { toast(L('Écris ton prénom d’abord', 'Type your name first')); return; } go('questions', { q: { who: 'friends', type: 'any', time: 'all', era: 'any', moods: [] }, steps: ['type', 'time', 'era', 'mood'], i: 0, forGroup: true }); },
  async gjoin() {
    const code = (document.getElementById('code').value || '').trim().toUpperCase();
    if (!ACT.readName()) { toast(L('Écris ton prénom d’abord', 'Type your name first')); return; }
    if (code.length !== 4) { toast(L('Le code fait 4 caractères', 'The code has 4 characters')); return; }
    try { const r = await api({ a: 'join', code, member: member() }); S.room = r.code; save(); await setRoom(r); stack = []; go('room', null, true); } catch (e) { apiErr(e); }
  },
  async share() {
    const url = location.origin + location.pathname + '#join=' + room.code;
    const text = L('Rejoins ma soirée Ticket avec le code ', 'Join my Ticket room with the code ') + room.code;
    try { if (navigator.share) await navigator.share({ title: 'Ticket', text, url }); else { await navigator.clipboard.writeText(text + ' ' + url); toast(L('Lien copié', 'Link copied')); } } catch (e) {}
  },
  async full() { const r = await fetch(API + '?code=' + room.code + '&full=1'); if (r.ok) await setRoom(await r.json()); },
  async gstart() { await ACT.full(); const picks = groupPicks(); if (!picks.length) { toast(L('Rien ne correspond à tout le monde.', 'Nothing matches everyone.')); return; } try { await setRoom(await api({ a: 'start', code: room.code, id: S.me, picks })); render(true); } catch (e) { apiErr(e); } },
  async gagain() { await ACT.full(); const picks = groupPicks(room.picks); if (!picks.length) { toast(L('Plus rien à proposer.', 'Nothing left to suggest.')); return; } try { await setRoom(await api({ a: 'start', code: room.code, id: S.me, picks })); render(true); } catch (e) { apiErr(e); } },
  gvote() {
    const me = room.members.find((m) => m.id === S.me) || {};
    const ms = room.members;
    startDeck(room.picks.filter((k) => BYK[k]), {}, 'group', { moods: room.tonight.moods, providers: [...new Set(ms.flatMap((m) => m.providers))] });
    deck.round = room.round; deck.votes = Object.assign({}, me.votes || {});
    while (deck.i < deck.keys.length && deck.keys[deck.i] in deck.votes) deck.i++;
    if (deck.i >= deck.keys.length) { sendVotes(true); return; }
    go('deck');
  },
  room() { go('room', null, true); },
  leave() { leaveRoom(); },
  setprov() { go('setprov'); },
  setgen() { go('setgen'); },
  setsince() { S.since = SINCE[(SINCE.indexOf(S.since) + 1) % SINCE.length]; save(); render(); },
  async setregion() { const i = REGIONS.findIndex((r) => r[0] === S.region); await ACT.region({ dataset: { id: REGIONS[(i + 1) % REGIONS.length][0] } }); if (!S.providers.length) go('setprov'); },
  setname() { go('setname'); },
  namesave() { ACT.readName(); back(); },
  ratings() { go('tlist', { kind: 'ratings' }); },
  seenlist() { go('tlist', { kind: 'seen' }); },
  async retry() { if (await loadCat(S.region)) boot2(); else render(); }
};
document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-g]');
  if (g) { if (g.dataset.lp) { delete g.dataset.lp; return; } const k = g.dataset.g; const i = S.likes.indexOf(k), j = S.never.indexOf(k); if (j >= 0) S.never.splice(j, 1); else if (i >= 0) S.likes.splice(i, 1); else S.likes.push(k); save(); render(); return; }
  const el = e.target.closest('[data-a]');
  if (el && !el.disabled && ACT[el.dataset.a]) ACT[el.dataset.a](el, e);
});
let lpT = null;
document.addEventListener('pointerdown', (e) => {
  const g = e.target.closest('[data-g]'); if (!g) return;
  clearTimeout(lpT);
  lpT = setTimeout(() => { const k = g.dataset.g; const i = S.likes.indexOf(k); if (i >= 0) S.likes.splice(i, 1); const j = S.never.indexOf(k); if (j >= 0) S.never.splice(j, 1); else S.never.push(k); save(); render(); const n = document.querySelector(`[data-g="${k}"]`); if (n) n.dataset.lp = '1'; if (navigator.vibrate) navigator.vibrate(15); }, 480);
});
['pointerup', 'pointercancel', 'pointermove'].forEach((ev) => document.addEventListener(ev, (e) => { if (ev !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6) clearTimeout(lpT); }));
document.addEventListener('input', (e) => { if (e.target.id === 'q' && ui.screen === 'search') { ui.q = e.target.value; remote(); const sr = document.getElementById('sr'); if (sr) sr.innerHTML = searchRows(); } });
document.addEventListener('change', (e) => { if (e.target.id === 'seenon' && ui.r && e.target.value) ui.r.d = e.target.value; });
document.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-g]')) e.preventDefault(); });

function boot2() {
  const m = location.hash.match(/join=([A-Za-z0-9]{4})/);
  const code = m ? m[1].toUpperCase() : '';
  if (m) history.replaceState(null, '', location.pathname);
  stack = [];
  migrateLog();
  pruneExtra();
  if (!S.onboarded) ui = { screen: 'onboard', step: 0, code };
  else if (code) { ui = { screen: 'home' }; stack = []; go('group', { code }); return; }
  else ui = { screen: 'home' };
  render(true);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (S.acct && S.acct.dirty) { clearTimeout(syncT); push(); } } else pull(); });
(async function boot() {
  save(true);
  app.innerHTML = header() + '<div class="main"></div>';
  if (!(await loadCat(S.region))) { ui = { screen: 'error' }; render(); return; }
  boot2();
  pull();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
