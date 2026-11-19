'use strict';
/* =====================================================================
   PLATEAU — carte du monde sans frontières, chemin du tour du monde,
   pions, épingles des pays joués, clic « Situez-le ! »
   ===================================================================== */
// Étapes du tour du monde (longitudes « déroulées » pour franchir le Pacifique)
const ROUTE = [
  [2.35, 48.85], [-3.7, 40.4], [-7.6, 33.6], [-17.4, 14.7], [-4, 5.3], [3.4, 6.5], [15.3, -4.3], [18.4, -33.9],
  [28, -26.2], [36.8, -1.3], [38.7, 9], [31.2, 30], [29, 41], [51.4, 35.7], [55.3, 25.2], [72.9, 19], [77.2, 28.6],
  [85.3, 27.7], [104, 30.6], [116.4, 39.9], [127, 37.6], [139.7, 35.7], [114.2, 22.3], [100.5, 13.8], [103.8, 1.35],
  [106.8, -6.2], [130.8, -12.5], [151.2, -33.9], [174.8, -36.8], [202.2, 21.3], [241.8, 34], [260.9, 19.4],
  [286, 4.7], [283, -12], [289.4, -33.4], [301.6, -34.6], [316.8, -22.9], [293.1, 10.5], [279.8, 25.8], [286, 40.7],
  [286.4, 45.5], [338.1, 64.1], [359.9, 51.5], [362.35, 48.85],
];
const SVGNS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};

const Board = {
  svg: null, cells: [], len: 0, gPawns: null, gPins: null, gHi: null, gLoc: null, onLocate: null, pins: [],

  init(host) {
    host.innerHTML = '';
    const svg = this.svg = el('svg', { viewBox: `0 0 ${WORLD.w} ${WORLD.h}`, class: 'board-svg', preserveAspectRatio: 'xMidYMid meet' }, host);
    el('rect', { x: 0, y: 0, width: WORLD.w, height: WORLD.h, class: 'sea' }, svg);
    const grat = el('g', { class: 'grat' }, svg);
    for (let lon = -150; lon <= 180; lon += 30) {
      const pts = []; for (let lat = -60; lat <= 84; lat += 4) pts.push(mapXY(lon === 180 ? 179.99 : lon, lat));
      el('polyline', { points: pts.map(p => p.join(',')).join(' ') }, grat);
    }
    for (let lat = -60; lat <= 80; lat += 20) {
      const pts = []; for (let lon = -180; lon <= 180; lon += 5) pts.push(mapXY(lon === 180 ? 179.99 : lon, lat));
      el('polyline', { points: pts.map(p => p.join(',')).join(' ') }, grat);
    }
    el('path', { d: WORLD.d, class: 'land' }, svg);
    this.gHi = el('g', { class: 'hi' }, svg);
    this.gRoute = el('g', { class: 'route' }, svg);
    this.gPins = el('g', { class: 'pins' }, svg);
    this.gLoc = el('g', { class: 'locs' }, svg);
    this.gPawns = el('g', { class: 'pawns' }, svg);
    svg.addEventListener('click', e => {
      if (!this.onLocate) return;
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(svg.getScreenCTM().inverse());
      const [lon, lat] = mapInv(p.x, p.y);
      if (Math.abs(lon) > 180 || Math.abs(lat) > 85 || isNaN(lon)) return;
      const cb = this.onLocate; this.onLocate = null; svg.classList.remove('locating');
      cb(lon, lat);
    });
    this.len = 0; this.pins = []; this.pawnSig = null;
  },

  // chemin découpé en `len` étapes de longueur égale
  setRoute(len) {
    if (this.len === len) return;
    this.len = len; this.gRoute.innerHTML = '';
    const dense = [];
    for (let i = 0; i < ROUTE.length - 1; i++) {
      const [a, b] = [ROUTE[i], ROUTE[i + 1]];
      for (let t = 0; t < 1; t += 0.05) dense.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    dense.push(ROUTE[ROUTE.length - 1]);
    const P = dense.map(([lon, lat]) => mapXY(lon, lat));
    const cum = [0];
    for (let i = 1; i < P.length; i++) {
      let dx = P[i][0] - P[i - 1][0]; if (Math.abs(dx) > WORLD.w / 2) dx -= Math.sign(dx) * WORLD.w;
      cum.push(cum[i - 1] + Math.hypot(dx, P[i][1] - P[i - 1][1]));
    }
    // tracé (coupé au passage du bord de la carte)
    let seg = [P[0]];
    const flush = () => { if (seg.length > 1) el('polyline', { points: seg.map(p => p.join(',')).join(' '), class: 'route-line' }, this.gRoute); };
    for (let i = 1; i < P.length; i++) {
      if (Math.abs(P[i][0] - P[i - 1][0]) > WORLD.w / 2) { flush(); seg = []; }
      seg.push(P[i]);
    }
    flush();
    const total = cum[cum.length - 1];
    this.cells = [];
    let j = 0;
    for (let k = 0; k <= len; k++) {
      const d = total * k / len;
      while (j < cum.length - 2 && cum[j + 1] < d) j++;
      const t = (d - cum[j]) / ((cum[j + 1] - cum[j]) || 1);
      const lon = dense[j][0] + (dense[j + 1][0] - dense[j][0]) * t, lat = dense[j][1] + (dense[j + 1][1] - dense[j][1]) * t;
      this.cells.push(mapXY(lon, lat));
    }
    this.cells.forEach(([x, y], k) => {
      if (k === len) return;
      const big = k % 10 === 0;
      el('circle', { cx: x, cy: y, r: big ? 4.2 : 2.6, class: k === 0 ? 'cell start' : big ? 'cell big' : 'cell' }, this.gRoute);
      if (big && k) el('text', { x, y: y - 7, class: 'cell-n' }, this.gRoute).textContent = k;
    });
    const [sx, sy] = this.cells[0];
    el('text', { x: sx + 7, y: sy + 4, class: 'start-flag' }, this.gRoute).textContent = '🏁';
  },

  // grossissement pour que pions et repères restent lisibles sur petit écran
  zoom() { const w = this.svg ? this.svg.clientWidth : 1000; return clamp(9 / (6.5 * (w || 1000) / WORLD.w), 1, 3.2); },

  pawns(players) {
    const sig = players.map(p => p.id + ':' + p.pos).join(',') + '|' + (this.svg ? this.svg.clientWidth : 0);
    if (sig === this.pawnSig) return;
    this.pawnSig = sig;
    const z = this.zoom();
    const at = {}, seen = new Set();
    for (const p of players) {
      const k = clamp(p.pos, 0, this.len), n = at[k] = (at[k] || 0) + 1;
      const [x, y] = this.cells[k] || this.cells[0];
      const ox = ((n - 1) % 3 * 8 - 8) * z, oy = (-Math.floor((n - 1) / 3) * 8 - 9) * z;
      seen.add(p.id);
      let g = this.gPawns.querySelector(`[data-id="${p.id}"]`);
      if (g) { g.style.transform = `translate(${x + ox}px,${y + oy}px) scale(${z})`; continue; }
      g = el('g', { class: 'pawn', 'data-id': p.id }, this.gPawns); g.style.transform = `translate(${x + ox}px,${y + oy}px) scale(${z})`;
      el('circle', { r: 6.5, fill: p.color }, g);
      el('text', { y: 3, class: 'pawn-t' }, g).textContent = (p.name || '?')[0].toUpperCase();
    }
    for (const g of [...this.gPawns.children]) if (!seen.has(g.dataset.id)) g.remove();
  },

  addPin(code, ok) {
    if (this.pins.includes(code)) return;
    this.pins.push(code);
    const c = BY[code], [x, y] = mapXY(c.ll[1], c.ll[0]);
    el('circle', { cx: x, cy: y, r: 2.4 * this.zoom(), class: ok ? 'pin ok' : 'pin ko' }, this.gPins);
  },

  // fait apparaître le pays à la révélation
  highlight(code) {
    this.gHi.innerHTML = '';
    if (!code) return;
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    for (const pts of countryRingsXY(code)) {
      if (pts.length >= 3) el('polygon', { points: pts.map(p => p.join(',')).join(' '), class: 'hi-shape' }, this.gHi);
      for (const [x, y] of pts) if (x >= 0 && x <= WORLD.w) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
    }
    const c = BY[code], [x, y] = mapXY(c.ll[1], c.ll[0]);
    const z = this.zoom();
    el('circle', { cx: x, cy: y, r: Math.max(10 * z, Math.min(40, (maxx - minx) / 2 + 6)), class: 'hi-ring', 'stroke-width': 2 * z }, this.gHi);
  },

  showLocs(list) {
    this.gLoc.innerHTML = '';
    for (const l of list) {
      const [x, y] = mapXY(l.lon, l.lat);
      el('circle', { cx: x, cy: y, r: 4 * this.zoom(), fill: l.color, class: 'loc-dot' + (l.ok ? ' ok' : '') }, this.gLoc);
    }
  },

  askLocate(cb) { this.onLocate = cb; this.svg.classList.add('locating'); },
  cancelLocate() { this.onLocate = null; if (this.svg) this.svg.classList.remove('locating'); },
};

// contours d'un pays projetés sur la carte ; un anneau qui franchit la ligne
// de changement de date est « déroulé » et dessiné aussi décalé de 360°
function countryRingsXY(code) {
  const out = [];
  for (const r of GEO[code] || []) {
    if (r.length < 6) { out.push([mapXY(r[0] / 10, r[1] / 10)]); continue; }
    const u = [[r[0] / 10, r[1] / 10]];
    for (let i = 2; i < r.length; i += 2) {
      let a = r[i] / 10; const pa = u[u.length - 1][0];
      while (a - pa > 180) a -= 360;
      while (a - pa < -180) a += 360;
      u.push([a, r[i + 1] / 10]);
    }
    const lons = u.map(p => p[0]), shifts = [0];
    if (Math.max(...lons) > 180) shifts.push(-360);
    if (Math.min(...lons) < -180) shifts.push(360);
    for (const s of shifts) out.push(u.map(([a, b]) => { const [x, y] = neFwd(a + s, b); return [(x + NE_X180) * WORLD.sc, (WORLD.top - y) * WORLD.sc]; }));
  }
  return out;
}

// silhouette d'un pays (SVG autonome)
function shapeSVG(code, cls = 'shape') {
  const s = SHAPES[code];
  if (!s) return `<div class="${cls} noshape">?</div>`;
  return `<svg class="${cls}" viewBox="0 0 200 200"><path d="${s.d}" fill-rule="evenodd"/></svg>`;
}
const flagIMG = (iso, cls = 'flag') => `<img class="${cls}" src="flags/${iso}.svg" alt="drapeau" draggable="false">`;
