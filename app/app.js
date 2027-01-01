'use strict';
const VERSION = '1.1.0';
const LS = 'ticket_v1';
const API = '/api/room';
const IMG = 'https://image.tmdb.org/t/p/';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

const DEF = { v: 1, lang: (navigator.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en', region: 'NZ', providers: [], likes: [], never: [], since: 0, name: '', ratings: {}, seen: {}, favs: [], no: {}, pending: null, onboarded: false, me: rid(), room: null, tonight: null };
let S = Object.assign({}, DEF);
try { Object.assign(S, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} };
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
const kernel = (on) => { const f = on ? '#FFCB3D' : '#EADFC6', h = on ? '#FFF1C2' : '#F3EBD8', u = on ? '#B8742A' : '#D9CBA8'; return `<svg aria-hidden="true" width="56" height="56" viewBox="0 0 48 48"><path d="M20 36 q4 8 11 3 q-5 -1 -6 -6z" fill="${u}"></path><circle cx="15" cy="22" r="9" fill="${f}"></circle><circle cx="32" cy="20" r="10" fill="${f}"></circle><circle cx="23" cy="13" r="9" fill="${f}"></circle><circle cx="21" cy="30" r="9" fill="${f}"></circle><circle cx="32" cy="31" r="8" fill="${f}"></circle><circle cx="20" cy="12" r="3.5" fill="${h}"></circle><circle cx="33" cy="17" r="4" fill="${h}"></circle><circle cx="14" cy="23" r="3" fill="${h}"></circle></svg>`; };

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
    catErr = false; return true;
  } catch (e) { catErr = true; return false; }
}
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
    if (favs.has(k)) s += 1.5;
    s += Math.random() * 1.5;
    list.push([k, s, t.g[0]]);
  }
  list.sort((a, b) => b[1] - a[1]);
  const out = [], cnt = {}, rest = [];
  for (const it of list) { if (out.length >= n) break; if ((cnt[it[2]] || 0) >= Math.ceil(n * 0.3)) { rest.push(it); continue; } cnt[it[2]] = (cnt[it[2]] || 0) + 1; out.push(it); }
  for (const it of rest) { if (out.length >= n) break; out.push(it); }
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
    if (i === 0) return stepTop(0, 3, L('Tu regardes où ?', 'Where do you watch?'), false) + `<div class="opts">${REGIONS.map((r) => `<button class="opt ${S.region === r[0] ? 'on' : ''}" data-a="region" data-id="${r[0]}">${L(r[1], r[2])}${S.region === r[0] ? CHECK() : ''}</button>`).join('')}</div><div class="push">${cta(L('Suivant', 'Next'), 'obnext')}</div>`;
    if (i === 1) return stepTop(1, 3, L('Tes plateformes', 'Your services'), true) + provGrid() + `<div class="push">${cta(L('Suivant', 'Next'), 'obnext', S.providers.length ? '' : 'disabled')}</div>`;
    return stepTop(2, 3, L('Tes genres', 'Your genres'), true) + genreGrid(ui.all) + `<div class="push">${cta(L('Terminer', 'Done'), 'obdone')}</div>`;
  },
  home() {
    const p = S.pending && S.pending.k;
    return `<h1 class="h1 big" style="margin-top:20px">${L('On regarde quoi ce soir ?', 'What are we watching tonight?')}</h1><div class="tk hero"><div class="pic">${bucket(160)}</div><div class="perf"></div><div style="padding:16px">${cta(L('C’est parti', 'Let’s go'), 'start').replace('class="cta"', 'class="cta onw"')}</div></div><div class="tiles"><button class="tk tile" data-a="group"><b>${L('À plusieurs', 'Group night')}</b><span>${S.room ? L('Soirée ', 'Room ') + esc(S.room) : L('Créer ou rejoindre', 'Create or join')}</span></button><button class="tk tile" data-a="favs"><b>${L('Mes favoris', 'Saved')}</b><span>${nt(S.favs.length)}</span></button></div><button class="tk tile wide" data-a="lists"><b>${L('Les listes', 'Lists')}</b><span>${L('100 meilleurs films, séries, animation, Noël', 'Top 100 films, series, animation, Christmas')}</span></button>${p ? `<div class="push"><button class="rowl" data-a="rate" data-k="${p}" style="border-top:1px solid #E5D9BD"><span>${esc(S.pending.ti)}</span><span class="v" style="font-weight:700;color:#CF2F23">${L('Noter', 'Rate')}${CHEV}</span></button></div>` : ''}`;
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
    const acts = from === 'deck' ? `<div class="two">${favBtn}${cta(L('Oui', 'Yes'), 'ficheyes')}</div>` : from === 'list' ? `<div class="two">${favBtn}${cta(L('Noter', 'Rate'), 'rate', `data-k="${k}"`)}</div>` : `<div class="two">${favBtn}${cta(L('On regarde ça', 'Watch this'), 'watch', `data-k="${k}"`)}</div>`;
    return backBtn() + `<div class="fhead"><div class="po">${img(t, 'w342')}</div><div class="x"><h1 class="h1" style="margin:0;font-size:38px">${esc(title(t))}</h1><div class="meta">${esc(meta(t))}</div><div class="mut">${esc(genres(t))}</div>${t.d ? `<div class="mut">${L('De', 'By')} ${esc(t.d)}</div>` : ''}<div class="mut">${L('Note du public', 'Audience score')} ${String(t.v).replace('.', L(',', '.'))} / 10</div></div></div>
<div class="lab">${L('L’histoire', 'The story')}</div><div class="body">${esc(syn(t))}</div>
${t.c.length ? `<div class="lab">${L('Avec', 'Cast')}</div><div class="rows">${t.c.map((c) => `<div class="cast"><b>${esc(c[0])}</b><span>${esc(c[1])}</span></div>`).join('')}</div>` : ''}
<div class="lab">${L('Où le voir', 'Where to watch')}</div><div class="rows">${t.a.map((p) => `<div class="cast"><b>${esc(pname(p))}</b><span>${S.providers.includes(p) ? L('dans mes plateformes', 'in my services') : ''}</span></div>`).join('')}</div>${why}<div class="push">${acts}</div>`;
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
    const ti = t ? title(t) : (S.pending && S.pending.k === k ? S.pending.ti : (S.ratings[k] || {}).ti || '');
    return backBtn() + `<div class="fhead">${t ? `<div class="po" style="width:110px;height:165px">${img(t, 'w342')}</div>` : ''}<div class="x"><h1 class="h1" style="margin:0;font-size:38px">${esc(ti)}</h1></div></div>
<div class="lab">${L('Ma note', 'My rating')}</div><div class="kern">${[1, 2, 3, 4, 5].map((n) => `<button data-a="rn" data-v="${n}" aria-label="${n} / 5">${kernel(n <= r.n)}</button>`).join('')}</div>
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
    return backBtn() + `<h1 class="h1" style="margin-top:0">${L('Les listes', 'Lists')}</h1><div class="rows" style="margin-top:14px">${LISTS.map((l) => row(l[0], L(l[1], l[2]))).join('')}</div><div class="lab">${L('Les 100 meilleurs par genre', 'Top 100 by genre')}</div><div class="rows">${GEN.filter((g) => !S.never.includes(g[0])).map((g) => row('g:' + g[0], L(g[1], g[2]))).join('')}</div>`;
  },
  toplist() {
    const f = ui.f, keys = listKeys(ui.id, f), mixed = listMixed(ui.id), films = mixed ? f.ty !== 's' : ui.id !== 'series';
    const grp = (name, list, cur) => `<div class="chips fl">${list.map((c) => `<button class="chip sm ${cur === c[0] ? 'on' : ''}" data-a="lf" data-n="${name}" data-v="${c[0]}">${L(c[1], c[2])}</button>`).join('')}</div>`;
    const nf = (f.era !== 'any') + (f.len !== 'any') + (f.ty !== 'all') + (f.mine ? 0 : 1);
    const filt = ui.open ? (mixed ? grp('ty', [['all', 'Films et séries', 'Films and series'], ['m', 'Films', 'Films'], ['s', 'Séries', 'Series']], f.ty) : '') + grp('era', ERAS, f.era) + (films ? grp('len', LENS, f.len) : '') + grp('mine', [['1', 'Mes plateformes', 'My services'], ['0', 'Toutes les plateformes', 'All services']], f.mine ? '1' : '0') : '';
    const rows = keys.map((k, j) => { const t = BYK[k]; return `<button class="rline t" data-a="fiche" data-k="${k}" data-from="top"><span class="n">${j + 1}</span><span class="th2">${img(t, 'w92')}</span><span class="x"><b>${esc(title(t))}</b><span>${esc(meta(t))}</span><span>${esc(where(t, S.providers))}</span></span>${S.seen[k] ? CHECK(18, '#1F7A3A') : ''}</button>`; }).join('');
    return backBtn() + `<h1 class="h1" style="margin-top:0">${esc(listName(ui.id))}</h1><div class="two" style="margin-top:14px"><button class="btn2 ${nf ? 'y' : ''}" data-a="lfopen">${L('Filtrer', 'Filter')}${nf ? ' (' + nf + ')' : ''}</button><button class="btn2" data-a="topdeck" ${keys.length ? '' : 'disabled'}>${L('Piocher 20 titres', 'Draw 20 titles')}</button></div>${filt}${rows ? `<div class="rows" style="margin-top:14px">${rows}</div>` : `<div class="empty">${L('Rien avec ces filtres.', 'Nothing with these filters.')}</div>`}`;
  },
  settings() {
    const reg = REGIONS.find((r) => r[0] === S.region);
    const row = (a, fr, en, v) => `<button class="rowl" data-a="${a}"><span>${L(fr, en)}</span><span class="v">${esc(v)}${CHEV}</span></button>`;
    return backBtn() + `<h1 class="h1" style="margin-top:0">${L('Réglages', 'Settings')}</h1><div class="rows" style="margin-top:14px">${row('setprov', 'Mes plateformes', 'My services', S.providers.map(pname).filter(Boolean).join(', '))}${row('setgen', 'Mes genres', 'My genres', S.likes.length + L(' aimés, ', ' liked, ') + S.never.length + L(' jamais', ' never'))}${row('setsince', 'Époque', 'Era', S.since ? L('Depuis ', 'Since ') + S.since : L('Toutes', 'Any'))}${row('setregion', 'Pays', 'Country', L(reg[1], reg[2]))}${row('lang', 'Langue de l’app', 'App language', L('Français', 'English'))}${row('setname', 'Mon prénom', 'My name', S.name)}${row('ratings', 'Mes notes', 'My ratings', nt(Object.keys(S.ratings).length))}${row('seenlist', 'Déjà vus', 'Seen', nt(Object.keys(S.seen).length))}</div>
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
  ficheyes() { back(); vote('yes'); },
  fav(el) { const k = el.dataset.k, i = S.favs.indexOf(k); if (i >= 0) S.favs.splice(i, 1); else S.favs.unshift(k); save(); render(); },
  favs() { go('favs'); },
  lists() { go('lists'); },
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
  watch(el) { const k = el.dataset.k, t = BYK[k]; S.pending = { k, ti: title(t), d: Date.now() }; S.seen[k] = 1; const i = S.favs.indexOf(k); if (i >= 0) S.favs.splice(i, 1); save(); home(); toast(L('Bonne séance ! Sur ', 'Enjoy! On ') + where(t, S.providers)); },
  rate(el) { const k = el.dataset.k, r = S.ratings[k] || {}; go('rate', { k, r: { n: r.n || 0, m: r.m || 'same', st: r.st || '' } }); },
  rn(el) { ui.r.n = +el.dataset.v; if (ui.r.st === 'nowatch') ui.r.st = ''; render(); },
  rm(el) { ui.r.m = el.dataset.v; render(); },
  rst(el) { ui.r.st = ui.r.st === el.dataset.v ? '' : el.dataset.v; render(); },
  ratesave() {
    const k = ui.k, t = BYK[k], r = ui.r;
    if (r.st === 'nowatch') { delete S.seen[k]; delete S.ratings[k]; }
    else { const old = S.ratings[k] || {}; S.ratings[k] = { n: r.n, m: r.m, st: r.st, g: t ? t.g : old.g || [], ti: t ? t.en : old.ti || '', d: Date.now() }; S.seen[k] = 1; }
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
document.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-g]')) e.preventDefault(); });

function boot2() {
  const m = location.hash.match(/join=([A-Za-z0-9]{4})/);
  const code = m ? m[1].toUpperCase() : '';
  if (m) history.replaceState(null, '', location.pathname);
  stack = [];
  if (!S.onboarded) ui = { screen: 'onboard', step: 0, code };
  else if (code) { ui = { screen: 'home' }; stack = []; go('group', { code }); return; }
  else ui = { screen: 'home' };
  render(true);
}
(async function boot() {
  save();
  app.innerHTML = header() + '<div class="main"></div>';
  if (!(await loadCat(S.region))) { ui = { screen: 'error' }; render(); return; }
  boot2();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
