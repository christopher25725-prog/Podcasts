(() => {
'use strict';
/* Podcasts — Christopher's standalone podcast app (installable web app, phone + PC).
   Everything is saved in this browser (localStorage 'podcasts-v1'). */
const FKEY = 'podcasts-v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const pad = (n) => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY = 864e5;

/* ---------- icons ---------- */
const I = {
  play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.4z"/></svg>',
  bigplay: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  bigpause: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/></svg>',
  qadd: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 6.5h11M4 11.5h11M4 16.5h7M18 13.5v7M14.5 17h7"/></svg>',
  qon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5h11M4 11.5h11M4 16.5h7M14.5 17.5l2.3 2.3 4.4-4.8"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  undo: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7L4.5 11.5 9 16"/><path d="M5 11.5h9a5 5 0 010 10h-2"/></svg>',
  up: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  refresh: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4.5V11h-6.5"/></svg>',
  dl: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>',
  dlon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.3l2.4 2.4 4.6-5"/></svg>',
  plus: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
};

/* ---------- theme ---------- */
const MODES = {
  dark: { bg: '#0F1115', card: '#181B21', card2: '#1E2229', border: '#262A33', text: '#E8EAED', muted: '#9AA0AA' },
  midnight: { bg: '#0B1020', card: '#131A2E', card2: '#1A2340', border: '#26304D', text: '#E6E9F2', muted: '#9AA3BD' },
  forest: { bg: '#0E1411', card: '#16201A', card2: '#1C2920', border: '#2A3A30', text: '#E5EEE8', muted: '#9DB0A4' },
  light: { bg: '#F4F5F7', card: '#FFFFFF', card2: '#F0F1F4', border: '#E2E4E9', text: '#16181D', muted: '#5B6270' },
  paper: { bg: '#F4F1EA', card: '#FFFDF8', card2: '#F1ECE1', border: '#E0D9CA', text: '#1F2328', muted: '#5C6370' },
  oled: { bg: '#000000', card: '#0D0D0F', card2: '#17171A', border: '#232327', text: '#EDEDED', muted: '#9A9AA2' },
};
function lum(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return 0.5;
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ACCENTS = ['#5EEAD4', '#60A5FA', '#A78BFA', '#F472B6', '#F87171', '#FB923C', '#FACC15', '#4ADE80'];
const sysDark = matchMedia('(prefers-color-scheme: dark)');
/* Looks ("skins"): whole visual styles from the design canvas. 'refined' = the default look,
   which uses the colour mode + accent below; the others bring their own palette and fonts (CSS: [data-skin]). */
const SKINS = {
  refined: { name: 'Refined', desc: 'Clean and dark, your colours', font: 'Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600;700' },
  casefile: { name: 'Case File', desc: 'Paranormal archive: paper, typewriter, red stamps', font: 'Special+Elite&family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600',
    c: { bg: '#EDE6D6', card: '#F7F2E6', card2: '#E3DAC6', border: '#C9BDA6', text: '#1F1B16', muted: '#5B5246', accent: '#A21C12', 'on-accent': '#F7F2E6' } },
  bloodmoon: { name: 'Blood Moon', desc: 'Cinematic horror: black, blood red, elegant serif', font: 'Cormorant+Garamond:ital,wght@0,600;1,500;1,600&family=Inter:wght@400;500;600',
    c: { bg: '#0A0708', card: '#140D0F', card2: '#1F1416', border: '#2E1E21', text: '#F1E9E4', muted: '#A89C98', accent: '#E5383B', 'on-accent': '#14080A' } },
  nighttape: { name: 'Night Tape', desc: 'VHS & old TV: amber text, scanlines, square edges', font: 'VT323&family=Space+Mono:wght@400;700',
    c: { bg: '#0B0D0C', card: '#141715', card2: '#1B1F1C', border: '#2A2E2B', text: '#E7E3D6', muted: '#A6A193', accent: '#FFB547', 'on-accent': '#0B0D0C' } },
};
const fontsLoaded = new Set();
function loadFont(key) {
  const sk = SKINS[key]; if (!sk || fontsLoaded.has(key)) return; fontsLoaded.add(key);
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${sk.font}&display=swap`; document.head.appendChild(l);
}
function applyTheme() {
  const skin = (F && F.pc && SKINS[F.pc.skin]) ? F.pc.skin : 'refined', sk = SKINS[skin];
  document.documentElement.dataset.skin = skin; loadFont(skin);
  if (sk.c) {
    const r = document.documentElement.style;
    Object.entries(sk.c).forEach(([k, v]) => r.setProperty('--' + k, v));
    r.setProperty('--radius', skin === 'nighttape' ? '0px' : skin === 'casefile' ? '3px' : '18px');
    const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = sk.c.card;
    return;
  }
  const t = Object.assign({ mode: 'auto', accent: '#5EEAD4', radius: 16 }, (F && F.pc && F.pc.theme) || {});
  const mode = t.mode === 'auto' ? (sysDark.matches ? 'dark' : 'light') : t.mode;
  const m = MODES[mode] || MODES.dark, r = document.documentElement.style;
  const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = m.card;
  Object.entries(m).forEach(([k, v]) => r.setProperty('--' + k, v));
  r.setProperty('--accent', t.accent);
  r.setProperty('--on-accent', lum(t.accent) > 0.35 ? '#0F1115' : '#FFFFFF');
  r.setProperty('--radius', (t.radius ?? 16) + 'px');
}
/* ---------- state ---------- */
let F;
function loadF() {
  let s = null; try { s = JSON.parse(localStorage.getItem(FKEY)); } catch {}
  F = Object.assign({ pods: [], progress: {}, played: {}, speed: 1, cache: {} }, s || {});
  if (!Array.isArray(F.queue)) F.queue = [];
  F.seen = F.seen || {}; F.listened = F.listened || {}; F.dl = F.dl || {};
  F.pc = Object.assign({ libSort: 'updated', hidePlayed: false, autoNext: true, dlQueue: false, dlAutoDelete: true, vol: 1, old: {}, region: 'de', theme: { mode: 'auto', accent: '#5EEAD4' } }, F.pc || {});
}
function save() {
  try { localStorage.setItem(FKEY, JSON.stringify(F)); }
  catch { // storage full: drop the episode caches (they reload from the feeds), keep everything else
    Object.keys(F.cache).forEach((k) => { if (k.startsWith('p:')) delete F.cache[k]; });
    try { localStorage.setItem(FKEY, JSON.stringify(F)); } catch {}
  }
}
loadF();
applyTheme();
sysDark.addEventListener('change', applyTheme);
(() => { const cut = dkey(new Date(Date.now() - 400 * DAY)); Object.keys(F.listened).forEach((k) => { if (k < cut) delete F.listened[k]; }); })();

/* ---------- helpers ---------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200); }
function ago(t) {
  if (!t) return '';
  const s = (Date.now() - t) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.round(s / 86400)} d ago`;
  const d = new Date(t); return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
}
function fullDate(t) { if (!t) return ''; const d = new Date(t); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; }
function durSecs(d) { if (!d) return 0; return /:/.test(d) ? d.split(':').reduce((a, v) => a * 60 + +v, 0) : +d || 0; }
function fmtDur(d) {
  const s = typeof d === 'number' ? d : durSecs(d); if (!s) return '';
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  return h ? `${h} h ${m} min` : `${Math.max(1, m)} min`;
}
function fmtHM(s) { s = Math.round(s / 60); const h = Math.floor(s / 60), m = s % 60; return h ? `${h} h ${m} min` : `${m} min`; }
const tfmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(x); };
const strip = (html) => { const d = new DOMParser().parseFromString(html || '', 'text/html'); return (d.body.textContent || '').replace(/\s+/g, ' ').trim(); };
const isPlayed = (a) => !!F.played[a];
const pct = (a) => { const pr = F.progress[a]; return pr && pr.d ? Math.min(100, (pr.p / pr.d) * 100) : 0; };
const started = (a) => { const pr = F.progress[a]; return !!pr && pr.p > 20 && !isPlayed(a) && (!pr.d || pr.p < pr.d - 20); };
const inQueue = (a) => F.queue.includes(a);

/* ---------- feeds ---------- */
const FEEDS = {};      // feed url -> parsed feed incl. show notes (memory only)
const PREVIEW = {};    // id -> show you're looking at but haven't subscribed to
const PVC = {};        // feed url -> episode cache for previews
const inflight = {};
/* A web page may only read another site if that site allows it. Many podcast hosts (Acast for
   example) don't, so episodes come from the first of these that works:
   1. the feed itself  2. this app's own copy of the feed (refreshed every few hours by a GitHub job,
   see mirror.json)  3. Apple's podcast directory (newest 200 episodes)  4. rss2json (newest 10). */
async function tryFetch(url, ms = 15000) {
  const ctl = new AbortController(); const h = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { cache: 'no-store', signal: ctl.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); const t = await r.text(); if (!t) throw new Error('empty'); return t; }
  finally { clearTimeout(h); }
}
const getText = (url) => tryFetch(url);
const getJSON = async (url) => JSON.parse(await tryFetch(url));
let mirrorIdx = null, mirrorAt = 0;
async function mirror() {
  if (mirrorIdx && Date.now() - mirrorAt < 30 * 60000) return mirrorIdx;
  try { mirrorIdx = await getJSON('mirror/index.json?t=' + Date.now()); mirrorAt = Date.now(); } catch { mirrorIdx = mirrorIdx || {}; }
  return mirrorIdx;
}
let mirrorList = null;
async function mirrorQueued() {
  if (mirrorList) return mirrorList;
  try { mirrorList = (await tryFetch('mirror-feeds.txt?t=' + Math.floor(Date.now() / 60000))).split(/\r?\n/).map((l) => l.trim()).filter((l) => /^https?:/.test(l)); } catch { mirrorList = []; }
  return mirrorList;
}
const REPO = 'https://github.com/christopher25725-prog/Podcasts';
async function appleIdFor(p) {
  if (p.appleId) return p.appleId;
  const j = await getJSON(`https://itunes.apple.com/search?media=podcast&limit=25&term=${encodeURIComponent(p.title || '')}`);
  const r = (j.results || []).find((x) => x.feedUrl === p.feed);
  if (r) { p.appleId = r.collectionId; return p.appleId; }
  return null;
}
async function fromApple(p) {
  const id = await appleIdFor(p); if (!id) throw new Error('not in Apple Podcasts');
  const j = await getJSON(`https://itunes.apple.com/lookup?id=${id}&entity=podcastEpisode&limit=300`);
  const show = (j.results || []).find((x) => x.wrapperType === 'track' || x.kind === 'podcast') || {};
  const eps = (j.results || []).filter((x) => x.wrapperType === 'podcastEpisode' && x.episodeUrl);
  if (!eps.length) throw new Error('no episodes');
  return {
    title: show.collectionName || p.title, author: show.artistName || '', link: '', desc: '', image: show.artworkUrl600 || '',
    partial: eps.length >= 200 ? 'Apple Podcasts lists the newest 200 episodes of this show.' : '',
    items: eps.map((e) => ({ title: e.trackName || '(untitled)', audio: e.episodeUrl, type: 'audio/' + (e.episodeFileExtension || 'mpeg'), t: Date.parse(e.releaseDate) || 0,
      dur: e.trackTimeMillis ? String(Math.round(e.trackTimeMillis / 1000)) : '', img: '', html: e.description || e.shortDescription || '', link: '', num: '', season: '' })),
  };
}
async function fromRss2json(p) {
  const j = await getJSON('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(p.feed));
  if (j.status !== 'ok') throw new Error(j.message || 'rss2json failed');
  const items = (j.items || []).map((i) => ({ title: strip(i.title) || '(untitled)', audio: i.enclosure?.link || '', type: i.enclosure?.type || 'audio/mpeg',
    t: Date.parse((i.pubDate || '').replace(' ', 'T') + 'Z') || 0, dur: i.enclosure?.duration ? String(i.enclosure.duration) : '', img: '', html: i.content || i.description || '', link: i.link || '', num: '', season: '' }))
    .filter((i) => i.audio);
  if (!items.length) throw new Error('no episodes');
  return { title: j.feed.title, author: j.feed.author || '', link: j.feed.link || '', desc: strip(j.feed.description).slice(0, 900), image: j.feed.image || '', items, partial: 'Only the newest episodes could be loaded for this show.' };
}
async function loadSource(p) {
  const errs = [];
  try { return parseFeed(await tryFetch(p.feed, 12000)); } catch (e) { errs.push(e); }
  const m = await mirror();
  if (m[p.feed]) { try { return Object.assign(parseFeed(await tryFetch(m[p.feed] + '?t=' + Math.floor(Date.now() / 600000))), { mirrored: true }); } catch (e) { errs.push(e); } }
  try { return await fromApple(p); } catch (e) { errs.push(e); }
  try { return await fromRss2json(p); } catch (e) { errs.push(e); }
  throw errs[errs.length - 1] || new Error('offline');
}
const kid = (el, name) => [...el.children].find((n) => n.tagName === name);
const ktxt = (el, name) => { const n = kid(el, name); return n ? n.textContent.trim() : ''; };
function parseFeed(xml) {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  if (doc.querySelector('parsererror')) throw new Error('not a feed');
  const ch = doc.querySelector('channel'); if (!ch) throw new Error('not a podcast feed');
  const im = kid(ch, 'itunes:image');
  const info = {
    title: ktxt(ch, 'title'), author: ktxt(ch, 'itunes:author'), link: ktxt(ch, 'link'),
    desc: strip(ktxt(ch, 'itunes:summary') || ktxt(ch, 'description')).slice(0, 900),
    image: im ? im.getAttribute('href') : (ch.querySelector('image > url')?.textContent.trim() || ''),
  };
  info.items = [...ch.getElementsByTagName('item')].map((it) => {
    const enc = it.getElementsByTagName('enclosure')[0];
    const ii = kid(it, 'itunes:image');
    return {
      title: strip(ktxt(it, 'title')) || '(untitled)', audio: enc ? (enc.getAttribute('url') || '') : '', type: enc ? enc.getAttribute('type') || '' : '',
      t: Date.parse(ktxt(it, 'pubDate')) || 0, dur: ktxt(it, 'itunes:duration'), img: ii ? ii.getAttribute('href') || '' : '',
      html: ktxt(it, 'content:encoded') || ktxt(it, 'description') || ktxt(it, 'itunes:summary'),
      link: ktxt(it, 'link'), num: ktxt(it, 'itunes:episode'), season: ktxt(it, 'itunes:season'),
    };
  }).filter((i) => i.audio && /audio|mpeg|mp3|m4a|aac|ogg/i.test(i.type + i.audio));
  return info;
}
const cacheOf = (p) => (p.preview ? PVC[p.feed] : F.cache['p:' + p.feed]);
const items = (p) => cacheOf(p)?.items || [];
const newestT = (p) => items(p).reduce((m, e) => Math.max(m, e.t || 0), 0);
const allPods = () => F.pods.concat(Object.values(PREVIEW));
function fetchFeed(p) {
  if (inflight[p.feed]) return inflight[p.feed];
  const job = (async () => {
    try {
      const f = await loadSource(p);
      FEEDS[p.feed] = f;
      const c = { at: Date.now(), items: f.items.map(({ title, audio, t, dur, img }) => ({ title, audio, t, dur, ...(img && img !== f.image ? { img } : {}) })) };
      if (p.preview) PVC[p.feed] = c; else F.cache['p:' + p.feed] = c;
      if (!p.image && f.image) p.image = f.image;
      if (f.author) p.author = f.author;
      if (f.desc) p.desc = f.desc;
      if (f.link) p.site = f.link;
      p.partial = f.partial || '';
      if (!p.title && f.title) p.title = f.title;
      if (!p.preview) save();
      return f;
    } catch (e) {
      const prev = cacheOf(p);
      const c = prev?.items?.length ? prev : { at: 0, items: [], err: String(e.message || e) };
      if (p.preview) PVC[p.feed] = c; else F.cache['p:' + p.feed] = c;
      throw e;
    } finally { delete inflight[p.feed]; }
  })();
  inflight[p.feed] = job;
  return job;
}
const fresh = (p) => { const c = cacheOf(p); return c && c.at && Date.now() - c.at < (p.partial ? 10 : 60) * 60000; };
const loadPod = (p, force) => (!force && fresh(p) ? Promise.resolve() : fetchFeed(p).catch(() => {}));
let lastRefresh = 0;
async function refreshAll(force) {
  if (force) toast('Checking for new episodes…');
  await Promise.all(F.pods.map((p) => loadPod(p, force)));
  lastRefresh = Date.now(); render();
  if (force) toast('Up to date');
}

/* ---------- index ---------- */
let IDX = new Map();
function reindex() {
  IDX = new Map();
  for (const p of allPods()) {
    const its = items(p);
    if (!p.preview && its.length && F.seen[p.id] === undefined) F.seen[p.id] = newestT(p);
    for (const ep of its) if (!IDX.has(ep.audio)) IDX.set(ep.audio, { ep, p });
  }
}
const isNew = (ep, p, seen = F.seen[p.id]) => !p.preview && seen !== undefined && ep.t > seen && !isPlayed(ep.audio);

/* ---------- routing / view state ---------- */
let VS = {};
let DS = { q: '', results: null, loading: false, chart: null, chartFor: '', chartErr: '' };
function route() { const h = location.hash.replace(/^#\/?/, '') || 'new'; const [view, arg] = h.split('/'); return { view, arg: arg ? decodeURIComponent(arg) : '' }; }
function onEnter() {
  closeDrawer();
  const r = route();
  VS = { q: '', filter: 'all', show: 60, libQ: '' };
  if (r.view === 'show') {
    const p = allPods().find((x) => x.id === r.arg);
    if (p) {
      VS.seen = F.seen[p.id];
      if (!p.preview) { const n = newestT(p); if (n) { F.seen[p.id] = Math.max(F.seen[p.id] || 0, n); save(); } }
      if (!fresh(p)) loadPod(p).then(render);
      if (!mirrorList) mirrorQueued().then(render);
    }
  }
  if (r.view === 'discover' && DS.chartFor !== F.pc.region) loadChart();
}
window.addEventListener('hashchange', () => { onEnter(); render(); window.scrollTo(0, 0); });

/* ---------- rendering ---------- */
let rq = 0;
const scheduleRender = () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; render(); }); };
function render() {
  reindex();
  const r = route();
  const ae = document.activeElement, fid = ae && ae.id && $('#main').contains(ae) ? ae.id : null;
  let caret = null; try { caret = fid ? ae.selectionStart : null; } catch {}
  let html;
  switch (r.view) {
    case 'library': html = vLibrary(); break;
    case 'show': html = vShow(r.arg); break;
    case 'progress': html = vProgress(); break;
    case 'queue': html = vQueue(); break;
    case 'discover': html = vDiscover(); break;
    case 'downloads': html = vDownloads(); setTimeout(showQuota, 0); break;
    case 'settings': html = vSettings(); break;
    default: html = vNew();
  }
  $('#main').innerHTML = html;
  if (fid) { const el = document.getElementById(fid); if (el) { el.focus(); try { if (caret != null) el.setSelectionRange(caret, caret); } catch {} } }
  renderNav();
  renderDrawer(true);
}

function renderNav() {
  const v = route().view;
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === v || (v === 'show' && a.dataset.nav === 'library')));
  let nNew = 0; for (const p of F.pods) for (const ep of items(p)) if (isNew(ep, p)) nNew++;
  const setc = (id, n) => { const el = $(id); el.hidden = !n; el.textContent = n > 99 ? '99+' : n; };
  setc('#cntNew', nNew); setc('#cntQueue', F.queue.length); setc('#cntDl', Object.keys(F.dl || {}).length); setc('#cntProg', progressList().length);
  $('#cntLib').textContent = F.pods.length || '';
  // listening stats
  const days = [...Array(7)].map((_, i) => { const d = new Date(Date.now() - (6 - i) * DAY); return F.listened[dkey(d)] || 0; });
  const week = days.reduce((a, b) => a + b, 0), max = Math.max(...days, 1);
  $('#stat').innerHTML = `<div class="meta">Listened this week</div><div class="big">${week ? fmtHM(week) : '0 min'}</div>
    <div class="weekbars" title="Last 7 days">${days.map((s, i) => `<i class="${s ? '' : 'zero'}" style="height:${s ? Math.max(12, (s / max) * 100) : 10}%" title="${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(Date.now() - (6 - i) * DAY).getDay()]}: ${s ? fmtHM(s) : 'nothing'}"></i>`).join('')}</div>`;
}

function epRow(ep, p, o = {}) {
  const a = ep.audio, played = isPlayed(a), pc = pct(a), isCur = cur && cur.ep.audio === a, playing = isCur && !A.paused;
  const pr = F.progress[a];
  const left = started(a) && pr.d ? Math.max(1, Math.round((pr.d - pr.p) / 60)) : 0;
  const status = played ? ' · played' : left ? ` · <b>${left} min left</b>` : '';
  const q = inQueue(a);
  return `<div class="ep ${played ? 'played' : ''} ${isCur ? 'cur' : ''} ${isDl(a) ? 'has-dl' : ''} ${o.cls || ''}" data-a="${esc(a)}" ${o.drag ? 'draggable="true"' : ''}>
    ${o.drag ? '<span class="grip" aria-hidden="true">⋮⋮</span>' : ''}
    ${o.art ? `<img class="art" src="${esc(ep.img || p.image || '')}" alt="" loading="lazy">` : ''}
    <button class="play" data-act="play" aria-label="${playing ? 'Pause' : 'Play'} ${esc(ep.title)}">${playing ? I.pause : I.play}</button>
    <div class="epmain" data-act="info" title="Show notes">
      <div class="ft">${isNew(ep, p, o.seen ?? F.seen[p.id]) ? '<i class="nd" title="New"></i>' : ''}${esc(ep.title)}</div>
      <div class="fm">${o.showPod ? esc(p.title) + ' · ' : ''}${ago(ep.t)}${ep.dur ? ' · ' + fmtDur(ep.dur) : ''}${status}${o.extra || ''}${isDl(a) && !o.extra ? ' · <span class="dltag">downloaded</span>' : ''}</div>
      ${pc && !played ? `<div class="bar"><i style="width:${pc}%"></i></div>` : ''}
    </div>
    <div class="epacts">${o.queueCtl ? `
      <button class="icon" data-act="qup" title="Move up">${I.up}</button>
      <button class="icon" data-act="qdown" title="Move down">${I.down}</button>
      ${dlButton(a)}
      <button class="icon" data-act="queue" title="Remove from Up next">${I.x}</button>` : `
      ${dlButton(a)}
      <button class="icon ${q ? 'on' : ''}" data-act="queue" title="${q ? 'Remove from Up next' : 'Add to Up next'}">${q ? I.qon : I.qadd}</button>
      <button class="icon hide-sm" data-act="played" title="${played ? 'Mark as unplayed' : 'Mark as played'}">${played ? I.undo : I.check}</button>`}
    </div></div>`;
}

function progressList() {
  const out = [];
  for (const [a, v] of Object.entries(F.progress || {})) { if (!started(a)) continue; const hit = IDX.get(a); if (hit) out.push({ ...hit, at: v.at || 0 }); }
  return out.sort((x, y) => y.at - x.at);
}
function continueCards(max = 3) {
  const list = progressList().slice(0, max);
  if (!list.length) return '';
  return `<div class="label">Continue listening</div><div class="conts">${list.map(({ ep, p }) => {
    const pr = F.progress[ep.audio]; const left = pr.d ? Math.max(1, Math.round((pr.d - pr.p) / 60)) : null;
    return `<button class="cont" data-a="${esc(ep.audio)}" data-act="play"><img src="${esc(ep.img || p.image || '')}" alt=""><span style="min-width:0;flex:1"><span class="meta">${esc(p.title)}${left ? ` · ${left} min left` : ''}</span><span class="ct">${esc(ep.title)}</span><span class="bar" style="display:block"><i style="width:${pct(ep.audio)}%"></i></span></span></button>`;
  }).join('')}</div>`;
}

function groupLabel(t) {
  const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (t >= t0) return 'Today';
  if (t >= t0 - DAY) return 'Yesterday';
  if (t >= t0 - 6 * DAY) return 'This week';
  if (t >= t0 - 13 * DAY) return 'Last week';
  const d = new Date(t); return MONTHS[d.getMonth()] + (d.getFullYear() !== now.getFullYear() ? ' ' + d.getFullYear() : '');
}

function vNew() {
  const head = `<header class="top"><div><h1>New episodes</h1><div class="sub">Latest from your ${F.pods.length} show${F.pods.length === 1 ? '' : 's'}${lastRefresh ? ` · checked ${ago(lastRefresh)}` : ''}</div></div>
    <div class="tools"><label class="check"><input type="checkbox" id="hidePlayed" ${F.pc.hidePlayed ? 'checked' : ''}> Hide played</label><button class="ghost" data-act="refresh">${I.refresh} Refresh</button></div></header>`;
  if (!F.pods.length) return head + `<div class="status">You’re not subscribed to anything yet. <a href="#/discover">Find a podcast</a>.</div>`;
  const since = Date.now() - 60 * DAY;
  let list = [];
  for (const p of F.pods) for (const ep of items(p)) if (ep.t >= since && !(F.pc.hidePlayed && isPlayed(ep.audio))) list.push({ ep, p });
  list.sort((x, y) => y.ep.t - x.ep.t);
  const total = list.length; list = list.slice(0, VS.show);
  let body = '', last = '';
  for (const { ep, p } of list) { const g = groupLabel(ep.t); if (g !== last) { body += `${last ? '</div>' : ''}<div class="label">${g}</div><div class="eps">`; last = g; } body += epRow(ep, p, { art: true, showPod: true }); }
  if (last) body += '</div>';
  const loading = F.pods.some((p) => !cacheOf(p));
  return head + continueCards() + (body || `<div class="status">${loading ? 'Loading episodes…' : 'Nothing new in the last two months.'}</div>`) +
    (total > list.length ? `<button class="ghost more" data-act="more">Show more</button>` : '');
}

function vLibrary() {
  let pods = F.pods.slice();
  const q = VS.libQ.toLowerCase();
  if (q) pods = pods.filter((p) => (p.title + ' ' + (p.author || '')).toLowerCase().includes(q));
  if (F.pc.libSort === 'updated') pods.sort((a, b) => newestT(b) - newestT(a));
  else if (F.pc.libSort === 'az') pods.sort((a, b) => a.title.localeCompare(b.title));
  const tile = (p) => {
    const n = items(p).filter((ep) => isNew(ep, p)).length;
    const c = cacheOf(p);
    return `<a class="tile" href="#/show/${encodeURIComponent(p.id)}" title="${esc(p.title)}"><div class="cover">${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : `<div class="ph">${esc((p.title || '?')[0])}</div>`}${n ? `<span class="badge">${n} new</span>` : ''}</div>
      <div><div class="tt">${esc(p.title)}</div><div class="meta">${c?.err && !c.items.length ? 'Couldn’t load feed' : newestT(p) ? 'Updated ' + ago(newestT(p)) : 'Loading…'}</div></div></a>`;
  };
  return `<header class="top"><div><h1>Library</h1><div class="sub">${F.pods.length} show${F.pods.length === 1 ? '' : 's'}</div></div>
    <div class="tools"><input class="field" id="libQ" placeholder="Filter shows" value="${esc(VS.libQ)}" style="width:180px">
      <select class="field" id="libSort" aria-label="Sort"><option value="updated" ${F.pc.libSort === 'updated' ? 'selected' : ''}>Recently updated</option><option value="az" ${F.pc.libSort === 'az' ? 'selected' : ''}>A–Z</option><option value="custom" ${F.pc.libSort === 'custom' ? 'selected' : ''}>Order added</option></select>
      <button class="ghost" data-act="refresh">${I.refresh} Refresh</button></div></header>
    <div class="grid">${pods.map(tile).join('')}
      <a class="tile add" href="#/discover"><div class="cover">${I.plus}<span>Add a podcast</span></div></a></div>
    <div class="label" style="margin-top:40px">Move shows in or out</div>
    <div class="tools"><label class="ghost" style="cursor:pointer">Import OPML<input type="file" id="opmlIn" accept=".opml,.xml,text/xml" hidden></label><button class="ghost" data-act="opml">Export OPML</button>
    <span class="meta">OPML is the file other podcast apps use to move your subscriptions.</span></div>`;
}

function vShow(id) {
  const p = allPods().find((x) => x.id === id);
  if (!p) return `<div class="status">That show isn’t loaded any more. <a href="#/library">Back to your library</a></div>`;
  const c = cacheOf(p); const all = items(p);
  const newest = newestT(p);
  const nUnplayed = all.filter((e) => !isPlayed(e.audio)).length;
  let list = all.slice();
  const old = !!F.pc.old[p.feed];
  list.sort((a, b) => (old ? a.t - b.t : b.t - a.t));
  if (VS.filter === 'unplayed') list = list.filter((e) => !isPlayed(e.audio));
  if (VS.filter === 'started') list = list.filter((e) => started(e.audio));
  if (VS.filter === 'played') list = list.filter((e) => isPlayed(e.audio));
  const q = VS.q.toLowerCase(); if (q) list = list.filter((e) => e.title.toLowerCase().includes(q));
  const shown = list.slice(0, VS.show);
  // "Play" picks up where you are: an episode in progress, else the next unplayed in reading order
  const resume = all.filter((e) => started(e.audio)).sort((a, b) => (F.progress[b.audio].at || 0) - (F.progress[a.audio].at || 0))[0];
  const nextUp = resume || (old ? all.slice().sort((a, b) => a.t - b.t) : all.slice().sort((a, b) => b.t - a.t)).find((e) => !isPlayed(e.audio));
  const seg = (v, l) => `<button class="${VS.filter === v ? 'on' : ''}" data-act="filter" data-v="${v}">${l}</button>`;
  const desc = p.desc || '';
  return `<div class="showhead">${p.image ? `<img class="bigart" src="${esc(p.image)}" alt="">` : `<div class="bigart ph">${esc((p.title || '?')[0])}</div>`}
    <div class="info"><div class="meta">${esc(p.author || '')}</div><h1>${esc(p.title)}</h1>
      <div class="meta" style="margin-top:6px">${all.length ? `${all.length} episodes · ${nUnplayed} unplayed${newest ? ' · newest ' + ago(newest) : ''}` : ''}</div>
      ${p.partial ? `<div class="partial"><span>${esc(p.partial)}</span>${p.preview ? '<span class="meta">Subscribe first to get all episodes.</span>' : (mirrorList || []).includes(p.feed)
        ? '<span class="meta">Getting all episodes — they appear here within a few minutes.</span>'
        : `<button class="ghost" data-act="getall" data-id="${esc(p.id)}">Get all episodes</button>`}</div>` : ''}
      ${desc ? `<p class="desc ${VS.descOpen ? '' : 'clamp'}">${esc(desc)}</p>${desc.length > 240 ? `<button class="linkish" data-act="desc">${VS.descOpen ? 'Less' : 'More'}</button>` : ''}` : ''}
      <div class="tools">
        ${nextUp ? `<button class="btn" data-act="play" data-a="${esc(nextUp.audio)}">${I.play} ${resume ? 'Resume' : old ? 'Play next' : 'Play latest'}</button>` : ''}
        ${p.preview ? `<button class="btn" data-act="sub" data-id="${esc(p.id)}" style="${nextUp ? 'background:var(--card2);color:var(--text)' : ''}">${I.plus.replace(/26/g, '18')} Subscribe</button>`
      : `<button class="ghost" data-act="allplayed" data-id="${esc(p.id)}">Mark all played</button><button class="ghost" data-act="unsub" data-id="${esc(p.id)}">Unsubscribe</button>`}
        ${p.site ? `<a class="ghost" href="${esc(p.site)}" target="_blank" rel="noopener">Website ↗</a>` : ''}
        <button class="icon" data-act="refreshone" data-id="${esc(p.id)}" title="Check for new episodes">${I.refresh}</button>
      </div></div></div>
    ${all.length ? `<div class="bar-tools"><span class="seg">${seg('all', 'All')}${seg('unplayed', 'Unplayed')}${seg('started', 'Started')}${seg('played', 'Played')}</span>
      <input class="field" id="epQ" placeholder="Search ${all.length} episodes" value="${esc(VS.q)}">
      <button class="ghost" data-act="order" data-feed="${esc(p.feed)}" title="Change order">${old ? 'Oldest first' : 'Newest first'}</button></div>` : ''}
    <div class="eps">${shown.map((ep) => epRow(ep, p, { seen: VS.seen })).join('') ||
      `<div class="status">${c?.err ? `Couldn’t load this feed (${esc(c.err)}). Check your connection and try the ↻ button.` : !c ? 'Loading episodes…' : q || VS.filter !== 'all' ? 'No episodes match.' : 'No episodes.'}</div>`}</div>
    ${list.length > shown.length ? `<button class="ghost more" data-act="more">Show more (${list.length - shown.length} left)</button>` : ''}`;
}

function vProgress() {
  const list = progressList();
  const done = Object.entries(F.played).filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1]).map(([a]) => IDX.get(a)).filter(Boolean).slice(0, 25);
  return `<header class="top"><div><h1>In progress</h1><div class="sub">Episodes you’ve started, most recent first</div></div></header>
    <div class="eps">${list.map(({ ep, p }) => epRow(ep, p, { art: true, showPod: true })).join('') || '<div class="status">Nothing half-heard right now.</div>'}</div>
    ${done.length ? `<div class="label" style="margin-top:36px">Recently finished</div><div class="eps">${done.map(({ ep, p }) => epRow(ep, p, { art: true, showPod: true })).join('')}</div>` : ''}`;
}

function vQueue() {
  const q = F.queue.map((a) => IDX.get(a)).filter(Boolean);
  const total = q.reduce((s, { ep }) => { const pr = F.progress[ep.audio]; const d = durSecs(ep.dur) || pr?.d || 0; return s + Math.max(0, d - (pr?.p || 0)); }, 0);
  return `<header class="top"><div><h1>Up next</h1><div class="sub">${q.length ? `${q.length} episode${q.length === 1 ? '' : 's'}${total ? ' · about ' + fmtHM(total / (F.speed || 1)) : ''}` : 'Your queue is empty'}</div></div>
    <div class="tools"><label class="check"><input type="checkbox" id="autoNext" ${F.pc.autoNext ? 'checked' : ''}> Play the next one automatically</label>${q.length ? '<button class="ghost" data-act="qclear">Clear</button>' : ''}</div></header>
    ${cur ? `<div class="label">Now playing</div><div class="nowcard"><img src="${esc(cur.ep.img || cur.p.image || '')}" alt=""><div style="min-width:0;flex:1"><div class="meta">${esc(cur.p.title)}</div><div class="ft" style="font-size:17px;margin-top:2px">${esc(cur.ep.title)}</div></div></div>` : ''}
    <div class="label">Queue</div>
    <div class="eps" id="qlist">${q.map(({ ep, p }) => epRow(ep, p, { art: true, showPod: true, queueCtl: true, drag: true, cls: 'qrow' })).join('') ||
      '<div class="status">Use the <span style="display:inline-flex;vertical-align:middle">' + I.qadd + '</span> button on any episode to line it up here.</div>'}</div>
    <p class="meta" style="margin-top:30px">Shortcuts: <span class="kbd">Space</span> play/pause · <span class="kbd">←</span> back 15 s · <span class="kbd">→</span> forward 30 s · <span class="kbd">N</span> next · <span class="kbd">Esc</span> close notes</p>`;
}

/* Hand-picked horror & thriller shows (Apple Podcasts ids), checked December 2026 */
const PICKS = [
  ['Story horror like Magnus & Old Gods', [
    [1547222295, 'Folk horror about a world of river gods and the people who worship them — the show Magnus fans name most often.'],
    [1538248051, 'Weird horror anthology set in a haunted forest after the world ended. Still going, 200+ episodes.'],
    [1449441502, 'Midwestern gothic: a woman returns to her hometown, where the dead don’t quite leave.'],
    [1160860118, 'A ghost story told through voicemails left for a woman who never answers. Short, eerie, beautifully written.'],
    [831100527, 'An unsettlingly polite AI welcomes you to a company tower where things go very wrong.'],
  ]],
  ['Investigations & found footage, like Limetown & The White Vault', [
    [1098194172, 'An archivist digitises old tapes from a burned-down building and starts losing time. (Became a Netflix series.)'],
    [997522893, 'A journalist teams up with a sceptic to investigate unsolved paranormal cases. Same studio as TANIS and Rabbits.'],
    [1049183167, 'A hunt for a place in the Pacific Northwest that may not exist — and everyone who looks for it.'],
    [1209601557, 'A woman disappears into a secret game played across the world, and her friend follows the clues.'],
    [1444464816, 'BBC: two podcasters investigate a disappearance and stumble into Lovecraft, retold as a true-crime show.'],
    [1088978354, 'A truck driver crosses America looking for her wife — and finds something hunting along the highways.'],
    [1498806952, 'A short, gripping road trip into another reality, based on the famous creepypasta. 14 episodes.'],
    [1439247558, 'Shudder’s VHS horror: a collector finds tapes that seem to be recording him.'],
    [313300476, 'Big-cast zombie survival thriller. Long, cinematic, and very bingeable.'],
  ]],
  ['Short scary stories', [
    [444083093, 'The classic horror anthology: new stories narrated every week, from creepy to genuinely disturbing.'],
    [406250030, 'Minimal and terrifying: one voice, no music, first-person accounts of very wrong things.'],
    [1440913727, 'Original horror short stories, fully voiced, new episodes most weeks.'],
  ]],
  ['True & strange', [
    [1589938734, 'BBC: Danny Robins investigates real ghost stories with listeners who lived them — and lets you decide.'],
    [978052928, 'The dark history behind folklore, legends and real-life horrors.'],
    [1279361017, 'Real people telling true supernatural experiences, in their own words.'],
    [437299706, 'Gleefully dark deep dives into true crime, cults and the paranormal (comedy, not for the squeamish).'],
  ]],
  ['Horror at the table', [
    [1437360249, 'Horror D&D actual play from the makers of The White Vault — a cursed island, real dice, real consequences.'],
  ]],
];
let PK = null; // appleId -> { title, author, feed, image }
async function loadPicks() {
  if (PK) return;
  PK = {};
  const ids = PICKS.flatMap(([, list]) => list.map(([id]) => id));
  try {
    const j = await getJSON(`https://itunes.apple.com/lookup?entity=podcast&id=${ids.join(',')}`);
    for (const r of j.results || []) if (r.feedUrl) PK[r.collectionId] = { appleId: r.collectionId, title: r.collectionName, author: r.artistName, feed: r.feedUrl, image: r.artworkUrl600 || r.artworkUrl100, n: r.trackCount };
  } catch { PK = null; }
  if (route().view === 'discover') render();
}
function picksHtml() {
  if (!PK) { loadPicks(); return '<div class="status">Loading picks…</div>'; }
  const subs = new Set(F.pods.map((p) => p.feed));
  return PICKS.map(([label, list]) => {
    const cards = list.map(([id, why]) => { const r = PK[id]; if (!r) return '';
      return `<button class="pick" data-act="pick" data-id="${id}"><img src="${esc(r.image)}" alt="" loading="lazy"><span class="pk"><span class="ft">${esc(r.title)}</span><span class="why">${esc(why)}</span><span class="fm">${esc(r.author)}${r.n ? ` · ${r.n} episodes` : ''}${subs.has(r.feed) ? ' · <b>In library</b>' : ''}</span></span></button>`; }).join('');
    return cards ? `<div class="label">${esc(label)}</div><div class="picks">${cards}</div>` : '';
  }).join('');
}

function vDiscover() {
  const subs = new Set(F.pods.map((p) => p.feed));
  const res = DS.results;
  const regionSel = `<select class="field" id="region" aria-label="Chart country">${[['de', 'Germany'], ['us', 'United States'], ['gb', 'United Kingdom']].map(([v, l]) => `<option value="${v}" ${F.pc.region === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  return `<header class="top"><div><h1>Discover</h1><div class="sub">Search Apple’s podcast directory, or paste a feed address</div></div></header>
    <form class="searchbar" id="dsForm"><input class="field" id="dsQ" placeholder="Show name, topic, or https://…/feed" value="${esc(DS.q)}" autocomplete="off"><button class="btn">Search</button></form>
    ${DS.loading ? '<div class="status">Searching…</div>' : res ? `<div class="label" style="margin-top:22px">Results${res.length ? '' : ''}</div><div>${res.map((r, i) => `<button class="res" data-act="result" data-i="${i}"><img src="${esc(r.image)}" alt="" loading="lazy"><span style="flex:1;min-width:0"><span class="ft" style="display:block">${esc(r.title)}</span><span class="fm" style="display:block">${esc(r.author || '')}${r.genre ? ' · ' + esc(r.genre) : ''}</span></span>${subs.has(r.feed) ? '<span class="added">In library</span>' : ''}</button>`).join('') || '<div class="status">No podcasts found.</div>'}</div>` : ''}
    ${res || DS.loading ? '' : `<h2 class="sect">Picks for you <span class="meta">horror &amp; thriller</span></h2>${picksHtml()}`}
    <div class="label" style="margin-top:34px;display:flex;align-items:center;gap:12px">Top podcasts ${regionSel}</div>
    <div>${DS.chart ? DS.chart.map((r, i) => `<button class="res" data-act="chart" data-i="${i}"><span class="rank">${i + 1}</span><img src="${esc(r.image)}" alt="" loading="lazy"><span style="flex:1;min-width:0"><span class="ft" style="display:block">${esc(r.title)}</span><span class="fm" style="display:block">${esc(r.author)}</span></span></button>`).join('') : `<div class="status">${DS.chartErr ? 'Couldn’t load the chart right now.' : 'Loading chart…'}</div>`}</div>`;
}

function vSettings() {
  Object.keys(SKINS).forEach(loadFont);
  const t = F.pc.theme;
  const modes = [['auto', 'Auto'], ['dark', 'Dark'], ['light', 'Light'], ['midnight', 'Midnight'], ['forest', 'Forest'], ['paper', 'Paper'], ['oled', 'Pure black']];
  return `<header class="top"><div><h1>Settings</h1><div class="sub">Everything is saved on this device</div></div></header>
    <div class="label">Look</div>
    <div class="skins">${Object.entries(SKINS).map(([k, v]) => `<button class="skin ${(F.pc.skin || 'refined') === k ? 'on' : ''}" data-act="skin" data-v="${k}" data-prev="${k}"><span class="sw"><span class="sw-h">Aa</span><span class="sw-a"></span></span><span><span class="ft" style="display:block">${v.name}</span><span class="fm" style="display:block">${v.desc}</span></span></button>`).join('')}</div>
    ${(F.pc.skin || 'refined') === 'refined' ? '' : '<p class="meta" style="margin:10px 0 0">Colour mode and accent below apply to the Refined look.</p>'}
    <div class="label" style="margin-top:28px">Colours (Refined look)</div>
    <div class="tools" style="margin-bottom:14px"><span class="seg" style="flex-wrap:wrap">${modes.map(([v, l]) => `<button class="${t.mode === v ? 'on' : ''}" data-act="mode" data-v="${v}">${l}</button>`).join('')}</span></div>
    <div class="tools">${ACCENTS.map((c) => `<button class="swatch ${t.accent.toLowerCase() === c.toLowerCase() ? 'on' : ''}" data-act="accent" data-v="${c}" style="background:${c}" aria-label="Accent colour ${c}"></button>`).join('')}</div>

    <div class="label" style="margin-top:34px">Install on your phone</div>
    <p class="setp">${installHint()}</p>
    ${deferredInstall ? '<button class="btn" data-act="install">Install app</button>' : ''}

    <div class="label" style="margin-top:34px">Phone ↔ PC</div>
    <p class="setp">Your phone and your PC each keep their own copy. To move your shows, progress and queue from one to the other, download a backup on one and restore it on the other.</p>
    <div class="tools"><button class="ghost" data-act="backup">Download backup</button><label class="ghost" style="cursor:pointer">Restore backup<input type="file" id="backupIn" accept=".json,application/json" hidden></label></div>

    <div class="label" style="margin-top:34px">Other podcast apps</div>
    <p class="setp">OPML is the file podcast apps use to move subscriptions (shows only, no progress).</p>
    <div class="tools"><label class="ghost" style="cursor:pointer">Import OPML<input type="file" id="opmlIn" accept=".opml,.xml,text/xml" hidden></label><button class="ghost" data-act="opml">Export OPML</button></div>

    <div class="label" style="margin-top:34px">Playback</div>
    <div class="tools" style="flex-direction:column;align-items:flex-start;gap:12px">
      <label class="check"><input type="checkbox" id="autoNext" ${F.pc.autoNext ? 'checked' : ''}> Play the next episode in Up next automatically</label>
      <label class="check"><input type="checkbox" id="dlQueue" ${F.pc.dlQueue ? 'checked' : ''}> Download episodes when I add them to Up next</label>
      <label class="check"><input type="checkbox" id="dlAutoDelete" ${F.pc.dlAutoDelete ? 'checked' : ''}> Remove downloads once I’ve finished them</label>
      <label class="check"><input type="checkbox" id="hidePlayed" ${F.pc.hidePlayed ? 'checked' : ''}> Hide played episodes in New episodes</label>
    </div>
    <p class="meta" style="margin-top:40px">Some podcast hosts don’t let other websites read their feeds. For those, episodes come from the app’s own copy of the feed (updated every few hours on GitHub), from Apple Podcasts (newest 200 episodes) or from rss2json (newest 10). Audio always streams straight from the podcast.</p>`;
}
function installHint() {
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return 'It’s installed — you’re using the app version right now.';
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return 'In Safari, tap the Share button, then <b>Add to Home Screen</b>.';
  if (/android/i.test(navigator.userAgent)) return 'In Chrome, open the ⋮ menu and tap <b>Install app</b> (or <b>Add to Home screen</b>).';
  return 'On your phone, open this page and use <b>Add to Home Screen</b> (iPhone: Share button in Safari · Android: ⋮ menu in Chrome). On the PC, Chrome’s install icon in the address bar does the same.';
}
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; if (route().view === 'settings') render(); });
function backup() {
  const data = { app: 'podcasts', v: 1, at: Date.now(), pods: F.pods, progress: F.progress, played: F.played, queue: F.queue, seen: F.seen, listened: F.listened, speed: F.speed, pc: F.pc, last: F.last };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = `podcasts-backup-${dkey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function restore(file) {
  try {
    const d = JSON.parse(await file.text());
    if (!d || d.app !== 'podcasts' || !Array.isArray(d.pods)) throw 0;
    if (!confirm(`Replace what’s on this device with the backup from ${fullDate(d.at)} (${d.pods.length} shows)?`)) return;
    const cache = F.cache;
    F = Object.assign({}, d, { cache }); delete F.app; delete F.v; delete F.at;
    F.seeded = true; save(); loadF(); applyTheme();
    toast('Backup restored'); render(); refreshAll(false);
  } catch { toast('That isn’t a podcast backup file'); }
}

/* ---------- show notes drawer ---------- */
let DR = null;
const ALLOWED = new Set(['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'A', 'BLOCKQUOTE', 'HR']);
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'IMG', 'OBJECT', 'EMBED', 'VIDEO', 'AUDIO', 'SVG', 'FORM', 'INPUT', 'BUTTON', 'TEMPLATE', 'NOSCRIPT', 'LINK', 'META', 'TITLE', 'SELECT', 'TEXTAREA', 'CANVAS', 'PICTURE', 'SOURCE', 'HEAD']);
const TOKEN = /(https?:\/\/[^\s<>"')\]]+)|\b((?:\d{1,2}:)?\d{1,2}:\d{2})\b/g;
function cleanNotes(html) {
  if (!html) return '';
  const isHtml = /<\/?[a-z][^>]*>/i.test(html);
  const doc = new DOMParser().parseFromString(isHtml ? html : '<p>' + esc(html).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>') + '</p>', 'text/html');
  const walk = (node, inA) => {
    for (const ch of [...node.childNodes]) {
      if (ch.nodeType === 1) {
        const tag = ch.tagName;
        if (DROP.has(tag)) { ch.remove(); continue; }
        walk(ch, inA || tag === 'A');
        if (/^H[1-6]$/.test(tag)) { const p = doc.createElement('p'), s = doc.createElement('strong'); while (ch.firstChild) s.appendChild(ch.firstChild); p.appendChild(s); ch.replaceWith(p); continue; }
        if (tag === 'DIV' || tag === 'SECTION' || tag === 'ARTICLE') { const p = doc.createElement('p'); while (ch.firstChild) p.appendChild(ch.firstChild); ch.replaceWith(p); continue; }
        if (!ALLOWED.has(tag)) { ch.replaceWith(...ch.childNodes); continue; }
        const href = tag === 'A' ? (ch.getAttribute('href') || '').trim() : '';
        for (const at of [...ch.attributes]) ch.removeAttribute(at.name);
        if (tag === 'A') {
          if (/^(https?:|mailto:)/i.test(href)) { ch.setAttribute('href', href); ch.setAttribute('target', '_blank'); ch.setAttribute('rel', 'noopener noreferrer'); }
          else ch.replaceWith(...ch.childNodes);
        }
      } else if (ch.nodeType === 3) {
        const text = ch.textContent; TOKEN.lastIndex = 0;
        if (!TOKEN.test(text)) continue;
        TOKEN.lastIndex = 0;
        const frag = doc.createDocumentFragment(); let last = 0, m;
        while ((m = TOKEN.exec(text))) {
          frag.appendChild(doc.createTextNode(text.slice(last, m.index)));
          if (m[1] && !inA) { const a = doc.createElement('a'); a.href = m[1]; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = m[1]; frag.appendChild(a); }
          else if (m[2] && !inA) { const b = doc.createElement('button'); b.className = 'ts'; b.dataset.act = 'seek'; b.dataset.s = m[2].split(':').reduce((x, v) => x * 60 + +v, 0); b.title = 'Jump to ' + m[2]; b.textContent = m[2]; frag.appendChild(b); }
          else frag.appendChild(doc.createTextNode(m[0]));
          last = m.index + m[0].length;
        }
        frag.appendChild(doc.createTextNode(text.slice(last)));
        ch.replaceWith(frag);
      } else ch.remove();
    }
  };
  walk(doc.body, false);
  return doc.body.innerHTML;
}
function openDrawer(ep, p) {
  DR = { ep, p, notes: null };
  $('#drawer').classList.add('on'); $('#scrim').classList.add('on');
  renderDrawer();
  (async () => {
    let f = FEEDS[p.feed];
    if (!f) { try { f = await fetchFeed(p); } catch { f = null; } }
    if (!DR || DR.ep !== ep) return;
    const it = f && f.items.find((i) => i.audio === ep.audio);
    DR.notes = it ? (cleanNotes(it.html) || '<p class="meta">No show notes for this episode.</p>') : '<p class="meta">Couldn’t load the show notes.</p>';
    DR.extra = it || null;
    renderDrawer();
  })();
  setTimeout(() => $('#drawer [data-act="close-drawer"]')?.focus(), 50);
}
function closeDrawer() { DR = null; $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); }
function renderDrawer(soft) {
  if (!DR) return;
  const hit = IDX.get(DR.ep.audio); if (hit) { DR.ep = hit.ep; DR.p = hit.p; }
  const { ep, p } = DR, a = ep.audio, played = isPlayed(a), pc = pct(a), playing = cur && cur.ep.audio === a && !A.paused, q = inQueue(a);
  const keepScroll = $('#drawer').scrollTop;
  const x = DR.extra;
  $('#drawer').innerHTML = `<div data-a="${esc(a)}">
    <div style="display:flex;justify-content:flex-end"><button class="icon" data-act="close-drawer" title="Close (Esc)">${I.x}</button></div>
    <img class="dart" src="${esc(ep.img || p.image || '')}" alt="">
    <a class="meta" href="#/show/${encodeURIComponent(p.id)}" style="color:var(--accent-ink);text-decoration:none;font-weight:500">${esc(p.title)}</a>
    <h2>${esc(ep.title)}</h2>
    <div class="meta">${fullDate(ep.t)}${ep.dur ? ' · ' + fmtDur(ep.dur) : ''}${x && x.season ? ' · Season ' + esc(x.season) : ''}${x && x.num ? ' · Episode ' + esc(x.num) : ''}${played ? ' · played' : pc ? ` · ${Math.round(pc)}% heard` : ''}</div>
    ${pc && !played ? `<div class="bar" style="max-width:none"><i style="width:${pc}%"></i></div>` : ''}
    <div class="acts">
      <button class="btn" data-act="play">${playing ? I.pause + ' Pause' : I.play + (started(a) ? ' Resume' : ' Play')}</button>
      <button class="ghost" data-act="queue">${q ? I.qon + ' In Up next' : I.qadd + ' Up next'}</button>
      <button class="ghost" data-act="played">${played ? I.undo + ' Mark unplayed' : I.check + ' Mark played'}</button>
      ${dlActive && dlActive.a === a ? `<button class="ghost" data-act="dlcancel">Downloading ${dlActive.total ? Math.floor((dlActive.recv / dlActive.total) * 100) + '%' : '…'} · Cancel</button>`
        : dlQueue.includes(a) ? '<button class="ghost" data-act="dlcancel">Waiting to download · Cancel</button>'
        : isDl(a) ? `<button class="ghost" data-act="dlrm">${I.dlon} Downloaded${F.dl[a]?.size ? ' · ' + mb(F.dl[a].size) : ''} · Remove</button>`
        : `<button class="ghost" data-act="dl">${I.dl} Download</button>`}
      ${x && x.link ? `<a class="ghost" href="${esc(x.link)}" target="_blank" rel="noopener">Episode page ↗</a>` : ''}
    </div>
    <div class="notes">${DR.notes ?? '<p class="meta">Loading show notes…</p>'}</div></div>`;
  if (soft) $('#drawer').scrollTop = keepScroll;
}
$('#scrim').onclick = closeDrawer;

/* ---------- downloads (offline listening) ----------
   Audio files are saved in this browser's IndexedDB. F.dl keeps a small record per download
   ({size, at, title, show, img}); the files themselves live in the 'files' store. */
const DB_NAME = 'podcasts-files';
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => { const r = indexedDB.open(DB_NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return dbp;
}
const idb = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction('files', mode); const st = tx.objectStore('files'); const out = fn(st); tx.oncomplete = () => res(out && out.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); };
const URLS = new Map();          // audio url -> blob: URL for downloaded episodes (ready to play instantly)
let dlActive = null;             // { a, recv, total, ctl }
const dlQueue = [];
const isDl = (a) => URLS.has(a);
const dlBusy = (a) => (dlActive && dlActive.a === a) || dlQueue.includes(a);
const mb = (n) => n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n >= 1e7 ? Math.round(n / 1e6) + ' MB' : (n / 1e6).toFixed(1) + ' MB';
async function dlInit() {
  F.dl = F.dl || {};
  try {
    const keys = await idb('readonly', (st) => st.getAllKeys());
    const blobs = await idb('readonly', (st) => st.getAll());
    keys.forEach((k, i) => { if (blobs[i]) URLS.set(k, URL.createObjectURL(blobs[i])); if (!F.dl[k]) F.dl[k] = { size: blobs[i]?.size || 0, at: Date.now() }; });
    Object.keys(F.dl).forEach((k) => { if (!URLS.has(k)) delete F.dl[k]; }); // file was cleared by the browser
  } catch { /* no IndexedDB (private mode): downloads unavailable */ }
}
function dlQueueAdd(a) {
  if (isDl(a) || dlBusy(a)) return;
  dlQueue.push(a);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  runDl(); renderDlBits();
}
async function runDl() {
  if (dlActive || !dlQueue.length) return;
  const a = dlQueue.shift(), hit = IDX.get(a);
  const ctl = new AbortController();
  dlActive = { a, recv: 0, total: 0, ctl };
  renderDlBits();
  try {
    const r = await fetch(a, { signal: ctl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    dlActive.total = +r.headers.get('content-length') || 0;
    const reader = r.body.getReader(), chunks = [];
    let last = 0;
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      chunks.push(value); dlActive.recv += value.length;
      if (performance.now() - last > 400) { last = performance.now(); renderDlBits(); }
    }
    let type = (r.headers.get('content-type') || '').split(';')[0];
    if (!/^audio\//.test(type)) type = /\.m4a(\?|$)/i.test(a) ? 'audio/mp4' : 'audio/mpeg';
    const blob = new Blob(chunks, { type });
    await idb('readwrite', (st) => st.put(blob, a));
    URLS.set(a, URL.createObjectURL(blob));
    F.dl[a] = { size: blob.size, at: Date.now(), ...(hit ? { title: hit.ep.title, show: hit.p.title, img: hit.ep.img || hit.p.image || '' } : {}) };
    save();
    if (!dlQueue.length) toast(hit ? `Downloaded: ${hit.ep.title}` : 'Download finished');
  } catch (e) {
    if (e.name !== 'AbortError') toast(/quota/i.test(String(e)) ? 'Not enough space on this device for that download' : 'Download failed — check your connection');
  }
  dlActive = null; render(); runDl();
}
function dlCancel(a) {
  if (dlActive && dlActive.a === a) dlActive.ctl.abort();
  const i = dlQueue.indexOf(a); if (i >= 0) dlQueue.splice(i, 1);
  render();
}
async function dlRemove(a, quiet) {
  try { await idb('readwrite', (st) => st.delete(a)); } catch {}
  const u = URLS.get(a); URLS.delete(a); delete F.dl[a];
  if (u && !(cur && cur.ep.audio === a)) URL.revokeObjectURL(u); // keep the current one playing
  save(); if (!quiet) { toast('Download removed'); render(); }
}
function dlAfterPlayed(a) { if (F.pc.dlAutoDelete && isDl(a) && !(cur && cur.ep.audio === a)) dlRemove(a, true); }
function dlButton(a) {
  if (dlActive && dlActive.a === a) { const pc = dlActive.total ? Math.floor((dlActive.recv / dlActive.total) * 100) : 0; return `<button class="icon dlp" data-act="dlcancel" data-dl="${esc(a)}" title="Downloading — tap to cancel">${pc ? pc + '%' : '…'}</button>`; }
  if (dlQueue.includes(a)) return `<button class="icon dlp" data-act="dlcancel" data-dl="${esc(a)}" title="Waiting to download — tap to cancel">⋯</button>`;
  if (isDl(a)) return `<button class="icon on" data-act="dlrm" title="Downloaded — tap to remove">${I.dlon}</button>`;
  return `<button class="icon" data-act="dl" title="Download for offline">${I.dl}</button>`;
}
function renderDlBits() {
  // cheap in-place progress update; falls back to a full render when the row isn't showing
  if (dlActive) { const el = document.querySelector(`[data-dl="${CSS.escape(dlActive.a)}"]`); const pc = dlActive.total ? Math.floor((dlActive.recv / dlActive.total) * 100) : 0; if (el) { el.textContent = pc ? pc + '%' : '…'; const big = document.getElementById('dlNow'); if (big) big.textContent = dlActive.total ? `${mb(dlActive.recv)} of ${mb(dlActive.total)}` : mb(dlActive.recv); return; } }
  scheduleRender();
}
function vDownloads() {
  const items = Object.entries(F.dl).map(([a, m]) => ({ a, m, hit: IDX.get(a) })).sort((x, y) => y.m.at - x.m.at);
  const total = items.reduce((s, x) => s + (x.m.size || 0), 0);
  const playedN = items.filter((x) => isPlayed(x.a)).length;
  const pending = (dlActive ? [dlActive.a] : []).concat(dlQueue).map((a) => IDX.get(a)).filter(Boolean);
  const row = ({ a, m, hit }) => hit ? epRow(hit.ep, hit.p, { art: true, showPod: true, extra: ` · ${mb(m.size)}` })
    : `<div class="ep" data-a="${esc(a)}"><img class="art" src="${esc(m.img || '')}" alt=""><button class="play" data-act="play" aria-label="Play">${I.play}</button><div class="epmain"><div class="ft">${esc(m.title || 'Episode')}</div><div class="fm">${esc(m.show || '')} · ${mb(m.size)}</div></div><div class="epacts"><button class="icon on" data-act="dlrm" title="Remove download">${I.dlon}</button></div></div>`;
  return `<header class="top"><div><h1>Downloads</h1><div class="sub">${items.length ? `${items.length} episode${items.length === 1 ? '' : 's'} · ${mb(total)} on this device` : 'Saved episodes play without internet'}<span id="quota"></span></div></div>
    <div class="tools">${playedN ? `<button class="ghost" data-act="dlrmplayed">Remove ${playedN} played</button>` : ''}${items.length ? '<button class="ghost" data-act="dlrmall">Remove all</button>' : ''}</div></header>
    ${pending.length ? `<div class="label">Downloading</div><div class="eps">${pending.map(({ ep, p }) => epRow(ep, p, { art: true, showPod: true })).join('')}</div>${dlActive ? `<div class="meta" id="dlNow" style="margin:6px 0 0">${dlActive.total ? `${mb(dlActive.recv)} of ${mb(dlActive.total)}` : ''}</div>` : ''}` : ''}
    ${items.length ? `<div class="label">On this device</div><div class="eps">${items.map(row).join('')}</div>`
      : `<div class="status">Tap ${'<span style="display:inline-flex;vertical-align:middle">' + I.dl + '</span>'} on any episode to save it for train rides and flights. Tip: download a few before you leave — they’ll play with no connection at all.</div>`}`;
}
async function showQuota() {
  const el = document.getElementById('quota'); if (!el || !navigator.storage?.estimate) return;
  try { const e = await navigator.storage.estimate(); if (e.quota) el.textContent = ` · about ${mb(Math.max(0, e.quota - e.usage))} free for downloads`; } catch {}
}
window.addEventListener('online', () => { document.body.classList.remove('offline'); render(); refreshAll(false); });
window.addEventListener('offline', () => { document.body.classList.add('offline'); render(); });

/* ---------- actions ---------- */
function toggleQueue(a) {
  if (inQueue(a)) { F.queue = F.queue.filter((x) => x !== a); toast('Removed from Up next'); }
  else { F.queue.push(a); toast('Added to Up next'); if (F.pc.dlQueue) dlQueueAdd(a); }
  save(); render(); playerUI();
}
function togglePlayed(a) {
  if (isPlayed(a)) delete F.played[a];
  else { F.played[a] = Date.now(); delete F.progress[a]; F.queue = F.queue.filter((x) => x !== a); dlAfterPlayed(a); }
  save(); render();
}
function subscribe(id) {
  const pv = PREVIEW[id]; if (!pv) return;
  if (F.pods.some((p) => p.feed === pv.feed)) return;
  const p = { id: uid(), title: pv.title, feed: pv.feed, image: pv.image || '', ...(pv.appleId ? { appleId: pv.appleId } : {}), ...(pv.partial ? { partial: pv.partial } : {}), ...(pv.author ? { author: pv.author } : {}), ...(pv.desc ? { desc: pv.desc } : {}), ...(pv.site ? { site: pv.site } : {}) };
  if (PVC[pv.feed]) F.cache['p:' + pv.feed] = PVC[pv.feed];
  F.pods.push(p); F.seen[p.id] = newestT(p);
  // keep the current episode pointing at the subscribed copy
  if (cur && cur.p === pv) cur.p = p;
  delete PREVIEW[id]; delete PVC[pv.feed];
  save(); toast(`Subscribed to ${p.title}`);
  history.replaceState(null, '', '#/show/' + encodeURIComponent(p.id)); onEnter(); render();
}
function unsubscribe(id) {
  const p = F.pods.find((x) => x.id === id); if (!p) return;
  if (!confirm(`Unsubscribe from “${p.title}”?`)) return;
  const its = new Set(items(p).map((e) => e.audio));
  F.queue = F.queue.filter((a) => !its.has(a));
  F.pods = F.pods.filter((x) => x !== p);
  delete F.seen[p.id]; delete F.cache['p:' + p.feed];
  save(); toast(`Unsubscribed from ${p.title}`); location.hash = '#/library';
}
function openPreview(r) {
  const ex = F.pods.find((p) => p.feed === r.feed);
  if (ex) { location.hash = '#/show/' + encodeURIComponent(ex.id); return; }
  let pv = Object.values(PREVIEW).find((p) => p.feed === r.feed);
  if (!pv) { pv = { id: 'v' + uid(), title: r.title, author: r.author || '', image: r.image || '', feed: r.feed, preview: true, ...(r.appleId ? { appleId: r.appleId } : {}) }; PREVIEW[pv.id] = pv; }
  location.hash = '#/show/' + encodeURIComponent(pv.id);
}
async function search(q) {
  DS.q = q; if (!q) return;
  if (/^https?:\/\//i.test(q)) {
    DS.loading = true; render();
    try { const f = await loadSource({ feed: q, title: '' }).catch(() => fromRss2json({ feed: q })); DS.results = [{ title: f.title || new URL(q).hostname, author: f.author, feed: q, image: f.image }]; }
    catch { DS.results = []; toast('That address isn’t a podcast feed'); }
  } else {
    DS.loading = true; render();
    try {
      const j = JSON.parse(await getText(`https://itunes.apple.com/search?media=podcast&limit=25&term=${encodeURIComponent(q)}`));
      DS.results = (j.results || []).filter((r) => r.feedUrl).map((r) => ({ appleId: r.collectionId, title: r.collectionName, author: r.artistName, feed: r.feedUrl, image: r.artworkUrl600 || r.artworkUrl100, genre: r.primaryGenreName }));
    } catch { DS.results = []; toast('Search failed — check your connection and try again'); }
  }
  DS.loading = false; render();
}
async function loadChart() {
  const region = F.pc.region; DS.chartFor = region; DS.chart = null; DS.chartErr = '';
  try {
    let list = null;
    for (const u of [`mirror/chart-${region}.json?t=${Math.floor(Date.now() / 3600000)}`, `https://rss.applemarketingtools.com/api/v2/${region}/podcasts/top/25/podcasts.json`]) {
      try { const j = await getJSON(u); list = (j.feed?.results || []).map((r) => ({ id: r.id, title: r.name, author: r.artistName, image: (r.artworkUrl100 || '').replace(/100x100/, '300x300') })); if (list.length) break; } catch {}
    }
    if (!list || !list.length) {
      const j = await getJSON('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(`https://rss.applemarketingtools.com/api/v2/${region}/podcasts/top/25/podcasts.rss`));
      list = (j.items || []).map((i) => ({ id: ((i.link || '').match(/id(\d+)/) || [])[1], title: i.title, author: i.author || '', image: i.thumbnail || '' })).filter((x) => x.id);
    }
    if (DS.chartFor !== region) return;
    DS.chart = list;
  } catch (e) { DS.chartErr = String(e.message || e); DS.chartFor = ''; }
  if (route().view === 'discover') render();
}
async function openChart(r) {
  try {
    const j = JSON.parse(await getText(`https://itunes.apple.com/lookup?entity=podcast&id=${r.id}`));
    const x = (j.results || []).find((y) => y.feedUrl);
    if (!x) return toast('That show has no public feed');
    openPreview({ appleId: x.collectionId, title: x.collectionName, author: x.artistName, feed: x.feedUrl, image: x.artworkUrl600 || r.image });
  } catch { toast('Couldn’t open that show'); }
}
function exportOPML() {
  const x = (s) => esc(s).replace(/&#39;/g, '&apos;');
  const body = F.pods.map((p) => `    <outline type="rss" text="${x(p.title)}" title="${x(p.title)}" xmlUrl="${x(p.feed)}"/>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0">\n  <head><title>My podcasts</title><dateCreated>${new Date().toUTCString()}</dateCreated></head>\n  <body>\n${body}\n  </body>\n</opml>\n`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([xml], { type: 'text/x-opml' })); a.download = 'podcasts.opml'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function importOPML(file) {
  try {
    const doc = new DOMParser().parseFromString(await file.text(), 'text/xml');
    const outs = [...doc.querySelectorAll('outline[xmlUrl], outline[xmlurl]')];
    let n = 0; const added = [];
    for (const o of outs) {
      const feed = o.getAttribute('xmlUrl') || o.getAttribute('xmlurl');
      if (!feed || F.pods.some((p) => p.feed === feed)) continue;
      const p = { id: uid(), title: o.getAttribute('title') || o.getAttribute('text') || feed, feed, image: '' };
      F.pods.push(p); added.push(p); n++;
    }
    save(); render(); toast(n ? `Added ${n} show${n === 1 ? '' : 's'}` : 'Nothing new in that file');
    await Promise.all(added.map((p) => loadPod(p, true))); render();
  } catch { toast('Couldn’t read that file'); }
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const act = t.dataset.act;
  const holder = t.closest('[data-a]');
  const a = t.dataset.a || (holder && holder.dataset.a);
  const hit = a ? IDX.get(a) : null;
  switch (act) {
    case 'play': if (hit) load(hit.ep, hit.p); break;
    case 'info': if (hit) openDrawer(hit.ep, hit.p); break;
    case 'queue': if (a) toggleQueue(a); break;
    case 'played': if (a) togglePlayed(a); break;
    case 'dl': if (a) dlQueueAdd(a); break;
    case 'dlcancel': if (a) dlCancel(a); break;
    case 'dlrm': if (a && confirm('Remove this download from the device?')) dlRemove(a); break;
    case 'dlrmplayed': Object.keys(F.dl).filter(isPlayed).forEach((x) => dlRemove(x, true)); render(); toast('Removed played downloads'); break;
    case 'dlrmall': if (confirm('Remove all downloaded episodes from this device?')) { Object.keys(F.dl).forEach((x) => dlRemove(x, true)); render(); } break;
    case 'seek': { const s = +t.dataset.s; if (!DR) break; if (cur && cur.ep.audio === DR.ep.audio) { A.currentTime = s; A.play().catch(() => {}); } else { pendingSeek = s; load(DR.ep, DR.p); } break; }
    case 'close-drawer': closeDrawer(); break;
    case 'filter': VS.filter = t.dataset.v; VS.show = 60; render(); break;
    case 'order': F.pc.old[t.dataset.feed] = !F.pc.old[t.dataset.feed]; if (!F.pc.old[t.dataset.feed]) delete F.pc.old[t.dataset.feed]; VS.show = 60; save(); render(); break;
    case 'more': VS.show += 100; render(); break;
    case 'desc': VS.descOpen = !VS.descOpen; render(); break;
    case 'refresh': refreshAll(true); break;
    case 'refreshone': { const p = allPods().find((x) => x.id === t.dataset.id); if (p) { toast('Checking…'); fetchFeed(p).then(() => toast('Up to date'), () => toast('Couldn’t reach this feed')).finally(render); } break; }
    case 'sub': subscribe(t.dataset.id); break;
    case 'unsub': unsubscribe(t.dataset.id); break;
    case 'allplayed': {
      const p = F.pods.find((x) => x.id === t.dataset.id); if (!p) break;
      if (!confirm(`Mark all ${items(p).length} episodes of “${p.title}” as played?`)) break;
      items(p).forEach((ep) => { if (!F.played[ep.audio]) F.played[ep.audio] = 1; delete F.progress[ep.audio]; });
      const s = new Set(items(p).map((ep) => ep.audio)); F.queue = F.queue.filter((x) => !s.has(x));
      save(); render(); break;
    }
    case 'qup': case 'qdown': { const i = F.queue.indexOf(a), j = i + (act === 'qup' ? -1 : 1); if (i < 0 || j < 0 || j >= F.queue.length) break; [F.queue[i], F.queue[j]] = [F.queue[j], F.queue[i]]; save(); render(); break; }
    case 'qclear': if (confirm('Clear Up next?')) { F.queue = []; save(); render(); playerUI(); } break;
    case 'result': if (DS.results) openPreview(DS.results[+t.dataset.i]); break;
    case 'chart': if (DS.chart) openChart(DS.chart[+t.dataset.i]); break;
    case 'pick': { const r = PK && PK[t.dataset.id]; if (r) openPreview(r); break; }
    case 'opml': exportOPML(); break;
    case 'getall': {
      const p = F.pods.find((x) => x.id === t.dataset.id); if (!p) break;
      const done = () => { toast('Feed address copied — paste it as a new line at the end, then press “Commit changes”'); window.open(REPO + '/edit/main/mirror-feeds.txt', '_blank', 'noopener'); };
      if (navigator.clipboard) navigator.clipboard.writeText(p.feed).then(done, () => { prompt('Copy this feed address:', p.feed); window.open(REPO + '/edit/main/mirror-feeds.txt', '_blank', 'noopener'); });
      else { prompt('Copy this feed address:', p.feed); window.open(REPO + '/edit/main/mirror-feeds.txt', '_blank', 'noopener'); }
      break;
    }
    case 'skin': F.pc.skin = t.dataset.v; save(); applyTheme(); render(); break;
    case 'mode': F.pc.theme.mode = t.dataset.v; save(); applyTheme(); render(); break;
    case 'accent': F.pc.theme.accent = t.dataset.v; save(); applyTheme(); render(); break;
    case 'backup': backup(); break;
    case 'install': if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; } break;
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'epQ') { VS.q = e.target.value; VS.show = 60; render(); }
  if (e.target.id === 'libQ') { VS.libQ = e.target.value; render(); }
});
document.addEventListener('change', (e) => {
  const id = e.target.id;
  if (id === 'hidePlayed') { F.pc.hidePlayed = e.target.checked; save(); render(); }
  if (id === 'autoNext') { F.pc.autoNext = e.target.checked; save(); }
  if (id === 'dlQueue') { F.pc.dlQueue = e.target.checked; save(); if (F.pc.dlQueue) F.queue.forEach(dlQueueAdd); }
  if (id === 'dlAutoDelete') { F.pc.dlAutoDelete = e.target.checked; save(); }
  if (id === 'libSort') { F.pc.libSort = e.target.value; save(); render(); }
  if (id === 'region') { F.pc.region = e.target.value; save(); loadChart(); render(); }
  if (id === 'opmlIn' && e.target.files[0]) importOPML(e.target.files[0]);
  if (id === 'backupIn' && e.target.files[0]) { restore(e.target.files[0]); e.target.value = ''; }
});
document.addEventListener('submit', (e) => { if (e.target.id === 'dsForm') { e.preventDefault(); search($('#dsQ').value.trim()); } });

/* queue drag & drop */
let dragA = null;
document.addEventListener('dragstart', (e) => { const r = e.target.closest?.('.qrow'); if (!r) return; dragA = r.dataset.a; r.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; });
document.addEventListener('dragover', (e) => { const r = e.target.closest?.('.qrow'); if (!r || !dragA) return; e.preventDefault(); document.querySelectorAll('.qrow.over').forEach((x) => x.classList.remove('over')); r.classList.add('over'); });
document.addEventListener('drop', (e) => {
  const r = e.target.closest?.('.qrow'); if (!r || !dragA) return; e.preventDefault();
  const to = r.dataset.a; if (to === dragA) return;
  F.queue = F.queue.filter((x) => x !== dragA); F.queue.splice(F.queue.indexOf(to), 0, dragA); dragA = null; save(); render();
});
document.addEventListener('dragend', () => { dragA = null; render(); });

/* ---------- player ---------- */
const A = $('#audio'); let cur = null; let pendingSeek = null; let wantPlay = false;
function savePos() { if (cur && A.currentTime > 0 && !isPlayed(cur.ep.audio)) F.progress[cur.ep.audio] = { p: A.currentTime, d: A.duration || F.progress[cur.ep.audio]?.d || 0, at: Date.now() }; }
function load(ep, p, autoplay = true) {
  if (cur && cur.ep.audio === ep.audio) { if (autoplay) (A.paused ? A.play().catch(() => toast('Couldn’t play this episode')) : A.pause()); return; }
  savePos();
  cur = { ep, p };
  if (autoplay && isPlayed(ep.audio)) delete F.played[ep.audio]; // listening again
  F.last = ep.audio;
  if (autoplay) F.queue = F.queue.filter((x) => x !== ep.audio);
  A.defaultPlaybackRate = F.speed; A.src = URLS.get(ep.audio) || ep.audio; A.playbackRate = F.speed; A.volume = F.pc.vol;
  if (!URLS.has(ep.audio) && !navigator.onLine) toast('You’re offline and this episode isn’t downloaded');
  const pr = F.progress[ep.audio];
  A.onloadedmetadata = () => {
    if (pendingSeek != null) { A.currentTime = pendingSeek; pendingSeek = null; }
    else if (pr && pr.p < A.duration - 30) A.currentTime = pr.p;
    A.playbackRate = F.speed; updTime();
  };
  wantPlay = autoplay;
  if (autoplay) A.play().catch(() => toast('Couldn’t play this episode'));
  save(); playerUI(); mediaMeta(); render();
}
function next() {
  while (F.queue.length) { const hit = IDX.get(F.queue[0]); if (hit) { load(hit.ep, hit.p); return true; } F.queue.shift(); }
  save(); return false;
}
function playerUI() {
  $('#player').classList.toggle('on', !!cur); document.body.classList.toggle('playing', !!cur);
  if (!cur) return;
  $('#plImg').src = $('#plBig').src = cur.ep.img || cur.p.image || '';
  $('#plTitle').textContent = cur.ep.title; $('#plShow').textContent = cur.p.title;
  $('#plPlay').innerHTML = A.paused ? I.bigplay : I.bigpause;
  $('#plNext').disabled = !F.queue.some((a) => IDX.has(a));
  $('#plSpeed').textContent = F.speed + '×';
  $('#plVol').value = Math.round(F.pc.vol * 100);
  sleepUI(); updTime();
}
function updTime() {
  if (!cur) return;
  const d = A.duration && isFinite(A.duration) ? A.duration : (F.progress[cur.ep.audio]?.d || durSecs(cur.ep.dur));
  const t = A.currentTime || (A.src ? 0 : F.progress[cur.ep.audio]?.p || 0);
  $('#plCur').textContent = tfmt(t);
  $('#plDur').textContent = d ? '−' + tfmt((d - t) / (F.speed || 1)) : '';
  $('#plDur').title = d ? `${tfmt(d)} total · time left at ${F.speed}×` : '';
  if (d && !seeking) $('#plSeek').value = Math.round((t / d) * 1000);
}
function mediaMeta() {
  if (!('mediaSession' in navigator) || !cur) return;
  const art = cur.ep.img || cur.p.image;
  navigator.mediaSession.metadata = new MediaMetadata({ title: cur.ep.title, artist: cur.p.title, album: cur.p.title, artwork: art ? [{ src: art, sizes: '600x600' }] : [] });
}
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession, set = (k, f) => { try { ms.setActionHandler(k, f); } catch {} };
  set('play', () => A.play()); set('pause', () => A.pause());
  set('seekbackward', () => { A.currentTime = Math.max(0, A.currentTime - 15); });
  set('seekforward', () => { A.currentTime = Math.min(A.duration || 0, A.currentTime + 30); });
  set('seekto', (d) => { A.currentTime = d.seekTime; });
  set('nexttrack', () => next());
  set('previoustrack', () => { A.currentTime = 0; });
}
let lastSave = 0, lastTick = 0, seeking = false;
A.addEventListener('timeupdate', () => {
  if (!cur) return;
  updTime();
  const now = performance.now();
  if (!A.paused && lastTick) { const dt = (now - lastTick) / 1000; if (dt > 0 && dt < 3) { const k = dkey(); F.listened[k] = (F.listened[k] || 0) + dt; } }
  lastTick = A.paused ? 0 : now;
  if (Date.now() - lastSave > 5000) {
    lastSave = Date.now(); savePos(); save();
    const row = document.querySelector(`.ep[data-a="${CSS.escape(cur.ep.audio)}"] .bar i`); if (row) row.style.width = pct(cur.ep.audio) + '%';
  }
  if (sleep.until && Date.now() >= sleep.until) sleepFire();
});
A.addEventListener('play', () => { lastTick = performance.now(); playerUI(); render(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing'; });
A.addEventListener('pause', () => { lastTick = 0; savePos(); save(); playerUI(); render(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'; });
A.addEventListener('ended', () => {
  if (!cur) return;
  const fin = cur.ep.audio;
  F.played[fin] = Date.now(); delete F.progress[fin]; save();
  setTimeout(() => { if (F.pc.dlAutoDelete && isDl(fin) && !(cur && cur.ep.audio === fin && !A.paused)) dlRemove(fin, true); }, 1500);
  if (sleep.end) { setSleep(0); toast('Sleep timer: stopped at the end of the episode'); render(); return; }
  if (!(F.pc.autoNext && next())) render();
});
A.addEventListener('error', () => { if (cur && A.src && wantPlay) toast('Couldn’t load this episode’s audio'); });
$('#plPlay').onclick = () => { if (!cur) return; wantPlay = true; if (A.paused) { if (isPlayed(cur.ep.audio)) delete F.played[cur.ep.audio]; A.play().catch(() => toast('Couldn’t play this episode')); } else A.pause(); };
$('#plBack').onclick = () => { A.currentTime = Math.max(0, A.currentTime - 15); updTime(); };
$('#plFwd').onclick = () => { A.currentTime = Math.min(A.duration || 0, A.currentTime + 30); updTime(); };
$('#plNext').onclick = () => next();
$('#plSeek').addEventListener('input', (e) => { seeking = true; const d = A.duration || 0; if (d) $('#plCur').textContent = tfmt((e.target.value / 1000) * d); });
$('#plSeek').addEventListener('change', (e) => { seeking = false; if (A.duration) A.currentTime = (e.target.value / 1000) * A.duration; });
const SPEEDS = [1, 1.25, 1.5, 1.75, 2, 0.75];
$('#plSpeed').onclick = () => { F.speed = SPEEDS[(SPEEDS.indexOf(F.speed) + 1) % SPEEDS.length]; A.playbackRate = F.speed; A.defaultPlaybackRate = F.speed; save(); playerUI(); };
$('#plVol').oninput = (e) => { F.pc.vol = e.target.value / 100; A.volume = F.pc.vol; };
$('#plVol').onchange = () => save();
const small = () => matchMedia('(max-width: 760px)').matches;
function setFull(on) { $('#player').classList.toggle('full', on); document.body.classList.toggle('npfull', on); }
$('#plImg').onclick = $('#plTitle').onclick = () => { if (!cur) return; if (small()) setFull(true); else openDrawer(cur.ep, cur.p); };
$('#plNow').onclick = (e) => { if (small() && !$('#player').classList.contains('full') && !e.target.closest('button:not(#plTitle)')) setFull(true); };
$('#plDown').onclick = () => setFull(false);
$('#plNotes').onclick = () => { if (cur) { setFull(false); openDrawer(cur.ep, cur.p); } };
$('#plShow').onclick = (e) => { e.stopPropagation(); if (cur) { setFull(false); location.hash = '#/show/' + encodeURIComponent(cur.p.id); } };
$('#plClose').onclick = () => { setFull(false); savePos(); A.pause(); cur = null; F.last = null; A.removeAttribute('src'); A.load(); setSleep(0); save(); playerUI(); render(); };

/* sleep timer */
const SLEEPS = [0, 15, 30, 45, 60, 'end'];
let sleep = { i: 0, until: 0, end: false };
function setSleep(i) { sleep = { i, until: typeof SLEEPS[i] === 'number' && SLEEPS[i] ? Date.now() + SLEEPS[i] * 60000 : 0, end: SLEEPS[i] === 'end' }; A.volume = F.pc.vol; sleepUI(); }
function sleepUI() {
  const b = $('#plSleep');
  b.classList.toggle('on', !!(sleep.until || sleep.end));
  b.textContent = sleep.end ? 'Sleep: end' : sleep.until ? `Sleep: ${Math.max(1, Math.ceil((sleep.until - Date.now()) / 60000))}m` : 'Sleep';
}
function sleepFire() {
  sleep.until = 0;
  let v = A.volume; const h = setInterval(() => { v -= F.pc.vol / 20; if (v <= 0.02) { clearInterval(h); A.pause(); A.volume = F.pc.vol; setSleep(0); toast('Sleep timer: paused'); } else A.volume = Math.max(0, v); }, 150);
}
$('#plSleep').onclick = () => { setSleep((sleep.i + 1) % SLEEPS.length); if (sleep.i) toast(sleep.end ? 'Will stop at the end of this episode' : `Will pause in ${SLEEPS[sleep.i]} minutes`); };
setInterval(() => { if (sleep.until) { sleepUI(); if (Date.now() >= sleep.until && !A.paused) sleepFire(); } }, 15000);

/* keyboard */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && DR) { closeDrawer(); return; }
  if (e.key === 'Escape' && $('#player').classList.contains('full')) { setFull(false); return; }
  const tg = e.target; if (tg.closest && tg.closest('input,textarea,select,[contenteditable]')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!cur) return;
  if (e.key === ' ' || e.key === 'k') { if (tg.tagName === 'BUTTON' || tg.tagName === 'A') return; e.preventDefault(); $('#plPlay').click(); }
  else if (e.key === 'ArrowLeft' || e.key === 'j') { e.preventDefault(); $('#plBack').click(); }
  else if (e.key === 'ArrowRight' || e.key === 'l') { e.preventDefault(); $('#plFwd').click(); }
  else if (e.key === 'n' || e.key === 'N') next();
});

/* ---------- stay in sync if the app is open in two tabs ---------- */
window.addEventListener('storage', (e) => {
  if (e.key !== FKEY || !e.newValue) return;
  const live = cur && A.currentTime > 0 ? { p: A.currentTime, d: A.duration || 0, at: Date.now() } : null;
  const pc = F.pc, listened = F.listened;
  loadF();
  F.pc = pc; F.listened = Object.assign({}, F.listened, listened);
  if (live && !isPlayed(cur.ep.audio)) F.progress[cur.ep.audio] = live;
  if (cur) { const hit = (reindex(), IDX.get(cur.ep.audio)); if (hit) cur = { ep: hit.ep, p: hit.p.preview ? cur.p : hit.p }; }
  scheduleRender(); playerUI();
});
window.addEventListener('beforeunload', () => { savePos(); save(); });

/* ---------- first run: the shows Christopher already follows ---------- */
const STARTERS = [
  { title: 'The Magnus Archives', feed: 'https://feeds.acast.com/public/shows/b6085bcd-3542-4a43-b6a8-021e3fd251b8', appleId: 1095138637 },
  { apple: 1267043823, title: 'The White Vault' },
  { apple: 1024247322, title: 'Limetown' },
  { apple: 1549371727, title: 'Hi Nay' },
  { apple: 1525652021, title: 'Malevolent' },
  { apple: 1485435369, title: 'Old Gods of Appalachia' },
];
async function seed() {
  if (F.seeded) return;
  F.seeded = true;
  const todo = STARTERS.filter((s) => s.apple);
  let found = [];
  try {
    const j = JSON.parse(await getText(`https://itunes.apple.com/lookup?entity=podcast&id=${todo.map((s) => s.apple).join(',')}`));
    found = j.results || [];
  } catch { F.seeded = false; }
  for (const s of STARTERS) {
    let feed = s.feed, image = '', title = s.title;
    if (s.apple) { const r = found.find((x) => x.collectionId === s.apple && x.feedUrl); if (!r) continue; feed = r.feedUrl; image = r.artworkUrl600 || r.artworkUrl100 || ''; title = r.collectionName; }
    if (F.pods.some((p) => p.feed === feed)) continue;
    F.pods.push({ id: uid(), title, feed, image, ...(s.apple || s.appleId ? { appleId: s.apple || s.appleId } : {}) });
  }
  save(); render();
  await refreshAll(false);
}

/* ---------- start ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
onEnter(); render();
seed();
// bring back the last episode (paused) so it's one click to continue
if (!navigator.onLine) document.body.classList.add('offline');
dlInit().then(() => { render();
if (F.last) { reindex(); const hit = IDX.get(F.last); if (hit) { cur = { ep: hit.ep, p: hit.p }; A.defaultPlaybackRate = F.speed; A.src = URLS.get(hit.ep.audio) || hit.ep.audio; A.volume = F.pc.vol; const pr = F.progress[hit.ep.audio]; A.onloadedmetadata = () => { if (pr && pr.p < A.duration - 30) A.currentTime = pr.p; A.playbackRate = F.speed; updTime(); }; playerUI(); mediaMeta(); } }
});
if (navigator.onLine) refreshAll(false);
setInterval(() => refreshAll(false), 30 * 60000);
})();
