'use strict';
/* =====================================================================
   OUTILS — données, normalisation des réponses, chiffres, formats
   ===================================================================== */
const VERSION = 2;           // protocole réseau : à augmenter si les messages changent
// Nouveautés affichées sur l'accueil (la plus récente en premier)
const CHANGELOG = [
  { v: '1.3', date: '2 décembre 2026', items: [
    '🔥 Nouveau mode Survie (inspiré de Géo Survivor) : explorez le globe frontière par frontière avec 3 flammes, terres englouties, liaisons maritimes et Indice de Convergence.',
    '⚙️ Deux modes expliqués dès le départ : Jeu Normal (règles classiques, prêt en 1 clic) et Jeu Expert (cibles Pays/Capitales/Drapeaux/Mixte, aides par lettres ou indices Globe-Trotteur, essais, compte à rebours et filtres).',
  ] },
  { v: '1.2', date: '19 novembre 2026', items: [
    '🗺️ La carte reste visible pendant les indices : on suit le plateau et les pions tout au long de la manche.',
  ] },
  { v: '1.1', date: '19 novembre 2026', items: [
    '▶ Bouton « Indice suivant » : faites tomber l\'indice sans attendre (en ligne, quand tout le monde l\'a demandé).',
    '⏭ Bouton « Je passe » quand vous séchez. En entraînement, on passe directement à la réponse.',
    '⏩ Contre les IA : une fois que vous avez trouvé, les indices défilent en accéléré et ralentissent quand une IA trouve.',
    '🙂 Sur chaque indice, la tête de ceux qui ont trouvé à cet indice.',
    '⌨️ Raccourcis clavier : Entrée valide, → indice suivant, Échap pour passer, 1 à 4 pour les choix.',
    '📋 Récapitulatif en fin de partie et révision des pays ratés en un clic.',
    '📲 Installation facilitée sur PC et téléphone.',
  ] },
  { v: '1.0', date: '19 novembre 2026', items: ['Première version : plateau tour du monde, 8 cibles, 3 IA, jeu en ligne, entraînement et progrès.'] },
];
const APP_VERSION = CHANGELOG[0].v;
const BY = {};
for (const c of COUNTRIES) BY[c.c] = c;

// Les 8 informations d'un pays
const INFOS = {
  forme:      { label: 'Forme',            icon: '🗺️', ask: 'Quelle est sa forme ?' },
  nom:        { label: 'Nom',              icon: '🏷️', ask: 'Quel est ce pays ?' },
  capitale:   { label: 'Capitale',         icon: '🏛️', ask: 'Quelle est sa capitale ?' },
  population: { label: 'Population',       icon: '👥', ask: 'Combien d\'habitants ?' },
  drapeau:    { label: 'Drapeau',          icon: '🚩', ask: 'Quel est son drapeau ?' },
  sommet:     { label: 'Point culminant',  icon: '⛰️', ask: 'Quelle est l\'altitude de son point culminant ?' },
  superficie: { label: 'Superficie',       icon: '📐', ask: 'Quelle est sa superficie ?' },
  voisins:    { label: 'Pays frontaliers', icon: '🧭', ask: 'Citez tous ses pays frontaliers' },
};
const INFO_KEYS = Object.keys(INFOS);
const NUMERIC = { population: 'pop', superficie: 'km2', sommet: 'alt' };
const ZONES = ['Monde', 'Europe', 'Afrique', 'Asie', 'Amériques', 'Océanie'];
const LISTS = {
  classiques: { label: 'Classiques', desc: 'Environ 85 pays connus' },
  onu:        { label: 'ONU',        desc: 'Les pays membres de l\'ONU' },
  extreme:    { label: 'Extrême',    desc: 'Tous : territoires et micro-États compris' },
};
const TOL = 0.20; // fourchette des réponses chiffrées

// ---------- divers ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- sélection des pays ----------
function poolFor(cfg) {
  return COUNTRIES.filter(c => {
    if (cfg.zone && cfg.zone !== 'Monde' && c.r !== cfg.zone) return false;
    if (cfg.list === 'classiques' && c.t !== 1) return false;
    if (cfg.list === 'onu' && !c.un) return false;
    if (cfg.target === 'voisins' && !c.nb.length) return false;   // une île n'a rien à citer
    return true;
  }).map(c => c.c);
}

// ---------- normalisation du texte ----------
function norm(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .replace(/^\s*(le|la|les|l'|l’)\s*/, '')
    .replace(/\b(saint|sainte)\b/g, m => m === 'saint' ? 'st' : 'ste')
    .replace(/[^a-z0-9]/g, '');
}
function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j), cur = new Array(n + 1);
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev[j - 1]); // inversion de 2 lettres ≈ 1 faute
    }
    [prev, cur] = [cur, prev];
  }
  return prev[n];
}
const allowed = len => len <= 4 ? 0 : len <= 7 ? 1 : len <= 11 ? 2 : 3;

// Index de tous les noms (pays / capitales) pour éviter d'accepter « Niger » pour « Nigeria »
const NAME_IDX = [], CAP_IDX = [];
for (const c of COUNTRIES) {
  NAME_IDX.push({ c: c.c, k: norm(c.n), canon: c.n, main: true });
  for (const a of c.na) NAME_IDX.push({ c: c.c, k: norm(a), canon: c.n, alt: a });
  CAP_IDX.push({ c: c.c, k: norm(c.cap), canon: c.cap, main: true });
  for (const a of c.ca) CAP_IDX.push({ c: c.c, k: norm(a), canon: c.cap, alt: a });
}

/* Cherche à quoi correspond une saisie. Renvoie {ok, code, canon, typo, alt} ou {ok:false, other}
   `wanted` = liste des codes acceptés (un seul pays, ou les voisins restants) */
function matchText(input, wanted, kind) {
  const k = norm(input);
  if (!k) return { ok: false, empty: true };
  const idx = kind === 'capitale' ? CAP_IDX : NAME_IDX;
  // 1. correspondance exacte
  const exact = idx.filter(e => e.k === k);
  const hit = exact.find(e => wanted.includes(e.c));
  if (hit) return { ok: true, code: hit.c, canon: hit.canon, alt: hit.alt, typo: false, raw: input };
  if (exact.length) return { ok: false, other: exact[0].canon };
  // 2. faute de frappe : la meilleure correspondance doit être une bonne réponse, et sans ex æquo
  let best = null, bestD = 99, tie = false;
  for (const e of idx) {
    const d = lev(k, e.k);
    if (d < bestD) { best = e; bestD = d; tie = false; }
    else if (d === bestD && e.c !== best.c) tie = true;
  }
  if (best && !tie && wanted.includes(best.c) && bestD <= allowed(best.k.length))
    return { ok: true, code: best.c, canon: best.canon, alt: best.alt, typo: true, raw: input };
  return { ok: false };
}

// ---------- chiffres ----------
function parseNum(input, kind) {
  let s = String(input).toLowerCase().replace(/ | /g, ' ').trim();
  s = s.replace(/(\d)[ .'](?=\d{3}\b)/g, '$1');            // séparateurs de milliers
  s = s.replace(/(\d) (?=\d{3}\b)/g, '$1');
  s = s.replace(',', '.');
  const m = s.match(/-?\d+(\.\d+)?/);
  if (!m) return null;
  let v = parseFloat(m[0]);
  const rest = s.slice(m.index + m[0].length).trim();
  if (kind !== 'sommet') {
    if (/^km/.test(rest)) { /* unité, pas un multiplicateur */ }
    else if (/^(md|mrd|milliard|bn|b\b)/.test(rest)) v *= 1e9;
    else if (/^(m\b|m$|mio|million|mn)/.test(rest)) v *= 1e6;
    else if (/^(k|mille)/.test(rest)) v *= 1e3;
  } else if (/^(k|km)/.test(rest)) v *= 1e3;
  return v;
}
function numOk(v, truth) { return v != null && truth > 0 && Math.abs(v - truth) <= TOL * truth; }

function fmtInt(n) { return Math.round(n).toLocaleString('fr-FR'); }
function fmtPop(n) {
  if (n >= 1e9) return (n / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' milliard' + (n >= 2e9 ? 's' : '') + ' d\'habitants';
  if (n >= 1e6) return (n / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: n < 1e8 ? 1 : 0 }) + ' millions d\'habitants';
  return fmtInt(n) + ' habitants';
}
const fmtArea = n => fmtInt(n) + ' km²';
const fmtAlt = n => fmtInt(n) + ' m';
function fmtNumFor(key, c) {
  if (key === 'population') return fmtPop(c.pop);
  if (key === 'superficie') return fmtArea(c.km2);
  if (key === 'sommet') return fmtAlt(c.alt);
  return '';
}

// ---------- projection Natural Earth (même formule que build.py) ----------
const NE_X180 = 0.8707 * Math.PI;
function neFwd(lon, lat) {
  const l = lon * Math.PI / 180, p = lat * Math.PI / 180, p2 = p * p, p4 = p2 * p2;
  return [l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4))),
          p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))];
}
function mapXY(lon, lat) { lon = ((lon + 540) % 360) - 180; const [x, y] = neFwd(lon, lat); return [(x + NE_X180) * WORLD.sc, (WORLD.top - y) * WORLD.sc]; }
function mapInv(px, py) {
  const X = px / WORLD.sc - NE_X180, Y = WORLD.top - py / WORLD.sc;
  let p = Y;
  for (let i = 0; i < 25; i++) {
    const p2 = p * p, p4 = p2 * p2;
    const f = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4))) - Y;
    const df = 1.007226 + p2 * (3 * 0.015085 + p4 * (7 * -0.044475 + 9 * 0.028874 * p2 - 11 * 0.005916 * p4));
    const d = f / df; p -= d; if (Math.abs(d) < 1e-9) break;
  }
  const p2 = p * p, p4 = p2 * p2;
  const l = X / (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
  return [l * 180 / Math.PI, p * 180 / Math.PI];
}
function haversine(lon1, lat1, lon2, lat2) {
  const R = 6371, r = Math.PI / 180, dl = (lat2 - lat1) * r, dn = (lon2 - lon1) * r;
  const a = Math.sin(dl / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dn / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}
// distance (km) entre un point et un pays : 0 si dedans
function distToCountry(code, lon, lat) {
  const rings = GEO[code] || [];
  let best = Infinity;
  for (const r of rings) {
    const n = r.length / 2;
    if (n >= 3) {
      let inside = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = r[2 * i] / 10, yi = r[2 * i + 1] / 10, xj = r[2 * j] / 10, yj = r[2 * j + 1] / 10;
        if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) return 0;
    }
    for (let i = 0; i < n; i++) best = Math.min(best, haversine(lon, lat, r[2 * i] / 10, r[2 * i + 1] / 10));
  }
  if (best === Infinity) { const c = BY[code]; best = haversine(lon, lat, c.ll[1], c.ll[0]); }
  return best;
}
