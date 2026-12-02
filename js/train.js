'use strict';
/* =====================================================================
   ENTRAÎNEMENT & MAÎTRISE — répétition espacée par pays × information
   ===================================================================== */
const DAY = 86400000;
const TRAIN_MODES = {
  session: { label: 'Séance de 10 pays', icon: '🎯', desc: '10 pays, score sur 80. Battez votre record.' },
  chrono:  { label: 'Contre-la-montre',  icon: '⏱️', desc: '3 minutes pour marquer un maximum de points.' },
  revision:{ label: 'Révision intelligente', icon: '🧠', desc: 'Les pays que vous maîtrisez le moins, et ceux à revoir, reviennent plus souvent. Sans fin.' },
  noires:  { label: 'Mes bêtes noires',  icon: '🐈‍⬛', desc: 'Uniquement les pays que vous ratez le plus.' },
  rates:   { label: 'Révision des ratés', icon: '🔁', desc: 'Les pays ratés à la dernière partie.', hidden: true },
};

function mastery(target) { const m = App.save.m; return m[target] = m[target] || {}; }
function recordResult(target, code, q) {
  const M = mastery(target), now = Date.now();
  const s = M[code] = M[code] || { m: 0, n: 0, iv: 0, due: 0 };
  s.m = s.n ? 0.6 * s.m + 0.4 * q : q;
  s.n++; s.last = now;
  s.iv = q >= 0.55 ? Math.max(1, (s.iv || 0.5) * 2.2) : 0;
  s.due = now + s.iv * DAY;
  saveApp();
}
function weakList(target, pool) {
  const M = mastery(target);
  return (pool || COUNTRIES.map(c => c.c)).filter(c => M[c] && M[c].m < 0.5).sort((a, b) => M[a].m - M[b].m);
}
// choix du prochain pays en révision : peu maîtrisé, à revoir, ou nouveau
function srsPicker(target, pool) {
  const recent = [];
  return () => {
    const M = mastery(target), now = Date.now();
    let cands = pool.filter(c => !recent.includes(c));
    if (!cands.length) cands = pool.slice();
    const w = cands.map(c => { const s = M[c]; return !s ? 0.8 : (1 - s.m) * 2 + (now >= s.due ? 1 : 0.05); });
    let t = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < w.length - 1 && (t -= w[i]) > 0) i++;
    recent.push(cands[i]); if (recent.length > Math.min(8, pool.length - 1)) recent.shift();
    return cands[i];
  };
}

function startTraining(kind, cfg, codes) {
  cfg = fixOrder(JSON.parse(JSON.stringify(cfg)));
  let pool = codes && codes.length ? codes.slice() : poolFor(cfg);
  if (kind === 'noires') {
    pool = weakList(cfg.target, pool).slice(0, 25);
    if (!pool.length) { toast('Pas encore de bêtes noires pour cette information : jouez d\'abord quelques parties !'); return; }
  }
  if (!pool.length) { toast('Aucun pays ne correspond à ces filtres.', true); return; }
  const train = { kind };
  if (kind === 'session') train.rounds = 10;
  if (kind === 'rates') train.rounds = pool.length;
  if (kind === 'chrono') train.endAt = Date.now() + 180000;
  if (kind === 'revision' || kind === 'noires') { const p = srsPicker(cfg.target, pool); train.pick = () => p(); }
  App.startLocalGame(cfg, [{ id: 'me', name: App.save.name || 'Moi', kind: 'human' }], { mode: 'train', train, deck: pool });
}
const recKey = (kind, cfg) => `${kind}|${cfg.target}|${cfg.zone}|${cfg.list}`;

// ---------------------------------------------------------------- écran Progrès
function renderProgress(target) {
  target = target || App.progTarget || 'nom';
  App.progTarget = target;
  const M = mastery(target);
  const seen = Object.keys(M).filter(c => BY[c]);
  const good = seen.filter(c => M[c].m >= 0.75).length, weak = seen.filter(c => M[c].m < 0.5).length;
  const weakL = weakList(target).slice(0, 15);
  const recs = Object.entries(App.save.rec || {}).filter(([k]) => k.split('|')[1] === target);
  const svRecs = Object.entries(App.save.surviveRec || {});
  const body = $('#p-body');
  body.innerHTML = `
    <div class="card">
      <div class="chips" id="p-tg">${INFO_KEYS.map(k => `<button class="chip ${k === target ? 'on' : ''}" data-k="${k}">${INFOS[k].icon} ${INFOS[k].label}</button>`).join('')}</div>
      <div class="stats">
        <div><b>${seen.length}</b><span>pays rencontrés</span></div>
        <div><b>${good}</b><span>maîtrisés</span></div>
        <div><b>${weak}</b><span>à retravailler</span></div>
        <div><b>${COUNTRIES.length - seen.length}</b><span>jamais vus</span></div>
      </div>
      <div class="mastery-map" id="p-map"></div>
      <div class="legend"><span class="lg l0"></span>jamais vu <span class="lg l1"></span>raté <span class="lg l2"></span>fragile <span class="lg l3"></span>maîtrisé</div>
    </div>
    <div class="card">
      <h3>🐈‍⬛ Bêtes noires — ${INFOS[target].label.toLowerCase()}</h3>
      ${weakL.length ? `<ol class="weak">${weakL.map(c => `<li><span>${esc(BY[c].n)}</span><span class="bar-m"><i style="width:${Math.round(M[c].m * 100)}%"></i></span></li>`).join('')}</ol>
        <button class="btn primary" id="p-rev">Réviser mes bêtes noires</button>` : '<p class="muted">Rien à signaler pour l\'instant. Jouez, et les pays ratés apparaîtront ici.</p>'}
      <h3>🏆 Records</h3>
      ${recs.length ? `<ul class="recs">${recs.map(([k, v]) => { const [kind, , zone, list] = k.split('|'); return `<li>${TRAIN_MODES[kind] ? TRAIN_MODES[kind].icon + ' ' + TRAIN_MODES[kind].label : kind} · ${zone} · ${LISTS[list] ? LISTS[list].label : list} : <b>${v} pts</b></li>`; }).join('')}</ul>` : '<p class="muted">Aucun record pour l\'instant.</p>'}
      <h3>🔥 Records Mode Survie</h3>
      ${svRecs.length ? `<ul class="recs">${svRecs.map(([k, r]) => `<li>${esc(surviveRecTitle(k))} : <b>${r.bestDiscovered} pays</b> (série ${r.bestStreak})</li>`).join('')}</ul>` : '<p class="muted">Aucune expédition terminée pour l\'instant.</p>'}
    </div>`;
  $$('#p-tg .chip').forEach(b => b.onclick = () => renderProgress(b.dataset.k));
  const rev = $('#p-rev');
  if (rev) rev.onclick = () => { const cfg = fixOrder({ ...App.save.cfg, target, zone: 'Monde', list: 'extreme' }); startTraining('noires', cfg); };
  drawMasteryMap($('#p-map'), M);
}
function drawMasteryMap(host, M) {
  const svg = el('svg', { viewBox: `0 0 ${WORLD.w} ${WORLD.h}`, class: 'board-svg' }, host);
  el('rect', { x: 0, y: 0, width: WORLD.w, height: WORLD.h, class: 'sea' }, svg);
  el('path', { d: WORLD.d, class: 'land dim' }, svg);
  for (const c of COUNTRIES) {
    const s = M[c.c], cls = !s ? 'm0' : s.m < 0.35 ? 'm1' : s.m < 0.75 ? 'm2' : 'm3';
    const g = el('g', { class: 'mc ' + cls }, svg);
    const t = el('title', {}, g); t.textContent = c.n + (s ? ` — ${Math.round(s.m * 100)} %` : ' — jamais vu');
    for (const pts of countryRingsXY(c.c)) {
      if (pts.length >= 3) el('polygon', { points: pts.map(p => p.join(',')).join(' ') }, g);
      else el('circle', { cx: pts[0][0], cy: pts[0][1], r: 1.6 }, g);
    }
  }
}
