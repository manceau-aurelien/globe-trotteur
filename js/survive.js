'use strict';
/* =====================================================================
   MODE SURVIE — inspiré de Géo Survivor (Terra Umbra) + atouts Globe-Trotteur
   Jeu Normal (prêt à jouer) & Jeu Expert (tout configurable), 100 % hors-ligne.
   ===================================================================== */
const SURVIVE_RUN_KEY = 'globe-trotteur-survive-run-v1';

const MARITIME_LINKS = [
  // Europe & Atlantique Nord
  ['FRA', 'GBR'], ['BEL', 'GBR'], ['GBR', 'IRL'], ['GBR', 'ISL'],
  ['NOR', 'ISL'], ['ISL', 'GRL'], ['GRL', 'CAN'], ['NOR', 'DNK'],
  ['DNK', 'SWE'], ['SWE', 'EST'], ['FIN', 'EST'], ['ESP', 'MAR'],
  ['ITA', 'TUN'], ['ITA', 'MLT'], ['GRC', 'CYP'], ['TUR', 'CYP'],
  ['GRC', 'EGY'], ['PRT', 'CPV'],
  // Afrique, Océan Indien & Moyen-Orient
  ['MOZ', 'MDG'], ['MDG', 'COM'], ['COM', 'TZA'], ['MDG', 'MUS'],
  ['MDG', 'REU'], ['MDG', 'SYC'], ['YEM', 'DJI'], ['OMN', 'IRN'],
  ['SAU', 'EGY'], ['BHR', 'SAU'], ['BHR', 'QAT'],
  // Asie, Pacifique & Océanie
  ['RUS', 'USA'], ['RUS', 'JPN'], ['KOR', 'JPN'], ['CHN', 'TWN'],
  ['TWN', 'PHL'], ['JPN', 'PHL'], ['PHL', 'IDN'], ['MYS', 'SGP'],
  ['SGP', 'IDN'], ['MYS', 'IDN'], ['IND', 'LKA'], ['IND', 'MDV'],
  ['IDN', 'AUS'], ['PNG', 'AUS'], ['AUS', 'NZL'], ['AUS', 'NCL'],
  ['NZL', 'FJI'], ['FJI', 'WSM'],
  // Mélanésie, Polynésie, Micronésie (sans elles, Vanuatu, Salomon et les petites îles restaient inaccessibles)
  ['PNG', 'SLB'], ['SLB', 'VUT'], ['VUT', 'FJI'], ['SLB', 'NRU'], ['FJI', 'TON'],
  ['TON', 'WSM'], ['FJI', 'TUV'], ['TUV', 'KIR'], ['KIR', 'MHL'], ['MHL', 'FSM'],
  ['FSM', 'PLW'], ['PLW', 'PHL'],
  // Amériques & Caraïbes
  ['USA', 'CUB'], ['MEX', 'CUB'], ['USA', 'BHS'], ['CUB', 'BHS'],
  ['CUB', 'JAM'], ['CUB', 'HTI'], ['DOM', 'PRI'], ['VEN', 'TTO'],
  ['TTO', 'GRD'], ['HTI', 'JAM'],
  ['GRD', 'VCT'], ['VCT', 'LCA'], ['LCA', 'BRB'], ['LCA', 'DMA'], ['DMA', 'ATG'],
  ['ATG', 'KNA'], ['KNA', 'DOM'],
  // Golfe de Guinée
  ['STP', 'GAB'],
];

const NORMAL_STARTS = [
  { id: 'FRA', label: '⚜️ France', desc: 'Carrefour européen (7 voisins)' },
  { id: 'ALL', label: '🌍 Aléatoire', desc: 'Pays de départ tiré au sort' },
  { id: 'Europe', label: '🏰 Europe', desc: 'Frontières denses' },
  { id: 'Afrique', label: '🦁 Afrique', desc: 'Grandes traversées' },
  { id: 'Asie', label: '🏮 Asie', desc: 'Steppes et archipels' },
  { id: 'Amériques', label: '⛰️ Amériques', desc: 'Du Nord au Sud' },
];

const SV_TARGETS = {
  nom:      { label: 'Pays',      icon: '🏷️', desc: 'Deviner le nom du pays frontalier' },
  capitale: { label: 'Capitales', icon: '🏛️', desc: 'Deviner la capitale du pays ciblé' },
  drapeau:  { label: 'Drapeaux',  icon: '🚩', desc: 'Choisir son drapeau parmi 4 propositions' },
  mixte:    { label: 'Mixte',     icon: '🎲', desc: 'Alterne pays, capitale et drapeau à chaque frontière' },
};

const SV_HINTS = {
  lettres: { label: 'Lettres', desc: '1er échec = longueur du mot, 2e = 1re lettre (style Géo Survivor)' },
  indices: { label: 'Indices Globe-Trotteur', desc: 'Chaque échec révèle un indice : drapeau, capitale, sommet, population…' },
  aucune:  { label: 'Aucune aide', desc: 'Mode pur : aucun indice dévoilé en cas d\'erreur' },
};

const FLAME_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 23a7.5 7.5 0 01-5.138-12.963C8.204 8.774 11.5 6.5 11 1.5c6 4 9 8 3 14 1 0 2.5 0 5-2.47.27.773.5 1.604.5 2.47A7.5 7.5 0 0112 23z"/></svg>';

function defaultSurviveCfg() {
  return {
    preset: 'normal',
    target: 'nom',
    start: 'FRA',
    hintStyle: 'lettres',
    maxTries: 3,
    lockCount: 10,
    convEvery: 5,
    maritime: true,
    zone: 'Monde',
    list: 'onu',
    includeMicro: false,
    fogSilhouettes: true,
  };
}

function normalizeSurviveCfg(raw) {
  const cfg = Object.assign(defaultSurviveCfg(), raw || {});
  if (cfg.preset === 'normal') {
    cfg.target = cfg.target === 'capitale' ? 'capitale' : 'nom';
    if (!NORMAL_STARTS.some(s => s.id === cfg.start)) cfg.start = 'FRA';
    cfg.hintStyle = 'lettres';
    cfg.maxTries = 3;
    cfg.lockCount = 10;
    cfg.convEvery = 5;
    cfg.maritime = true;
    cfg.zone = 'Monde';
    cfg.list = 'onu';
    cfg.includeMicro = false;
    cfg.fogSilhouettes = true;
  } else {
    if (!SV_TARGETS[cfg.target]) cfg.target = 'nom';
    if (!SV_HINTS[cfg.hintStyle]) cfg.hintStyle = 'lettres';
    cfg.maxTries = clamp(+cfg.maxTries || 3, 1, 4);
    cfg.lockCount = [0, 5, 10, 15].includes(+cfg.lockCount) ? +cfg.lockCount : 10;
    cfg.convEvery = [0, 3, 5, 8].includes(+cfg.convEvery) ? +cfg.convEvery : 5;
    cfg.maritime = cfg.maritime !== false;
    if (!ZONES.includes(cfg.zone)) cfg.zone = 'Monde';
    if (!LISTS[cfg.list]) cfg.list = 'onu';
    cfg.includeMicro = !!cfg.includeMicro;
  }
  return cfg;
}

function surviveRecKey(cfg) {
  if (cfg.preset === 'normal') return `normal|${cfg.target}`;
  return `expert|${cfg.target}|${cfg.hintStyle}|${cfg.zone}|${cfg.list}|${cfg.maxTries}|${cfg.lockCount}|${cfg.maritime ? 1 : 0}|${cfg.includeMicro ? 1 : 0}`;
}

function surviveRecTitle(key) {
  const p = key.split('|');
  if (p[0] === 'normal') {
    const t = SV_TARGETS[p[1]] ? SV_TARGETS[p[1]].label : p[1];
    return `Normal · ${t}`;
  }
  const t = SV_TARGETS[p[1]] ? SV_TARGETS[p[1]].label : p[1];
  const h = SV_HINTS[p[2]] ? SV_HINTS[p[2]].label : p[2];
  const z = p[3] || 'Monde';
  const l = LISTS[p[4]] ? LISTS[p[4]].label : (p[4] || '');
  return `Expert · ${t} · ${h} · ${z} (${l})`;
}

const Survive = {
  cfg: null,
  run: null,
  graph: null,
  centers: {},
  boxes: {},
  view: { x: 0, y: 0, k: 1 },
  rafId: 0,
  pendingAnim: false,
  lastScaledK: 0,
  bound: false,
  pointers: new Map(),
  drag: null,
  pinch: null,
  wheeling: false,
  wheelTimer: 0,
  scaleTimer: 0,
  showLostPanel: false,
  lastCard: null,

  // ---------------------------------------------------------------- sauvegarde partie en cours
  loadSavedRun() {
    try {
      const r = JSON.parse(localStorage.getItem(SURVIVE_RUN_KEY));
      if (r && r.cfg && r.states && r.pool && r.pool.length) return r;
    } catch (e) { }
    return null;
  },
  saveRun() {
    if (!this.run || this.run.status !== 'PLAYING') return;
    try {
      this.run.updatedAt = Date.now();
      localStorage.setItem(SURVIVE_RUN_KEY, JSON.stringify(this.run));
    } catch (e) { }
  },
  clearSavedRun() {
    try { localStorage.removeItem(SURVIVE_RUN_KEY); } catch (e) { }
  },

  // ---------------------------------------------------------------- écran configuration
  getCfg() {
    if (!this.cfg) {
      this.cfg = normalizeSurviveCfg(App.save.surviveCfg);
    }
    return this.cfg;
  },
  saveCfg() {
    App.save.surviveCfg = JSON.parse(JSON.stringify(this.cfg));
    saveApp();
  },

  renderSetup() {
    const cfg = this.getCfg();
    const saved = this.loadSavedRun();
    const isExp = cfg.preset === 'expert';
    const previewGraph = this.buildGraph(cfg);
    const poolCount = previewGraph.pool.length;
    const normalCount = poolFor({ zone: 'Monde', list: 'onu', target: 'nom' }).filter(c => BY[c].km2 >= 1000).length;
    const rec = (App.save.surviveRec || {})[surviveRecKey(cfg)];

    const host = $('#sc-body');
    host.innerHTML = `
      ${saved ? this.resumeBannerHTML(saved) : ''}
      <div class="card sv-explain-card">
        <h3>Deux façons de jouer en Survie</h3>
        <div class="sv-presets">
          <button type="button" class="sv-preset ${!isExp ? 'on' : ''}" data-preset="normal">
            <div class="sv-preset-top">
              <span class="sv-preset-title">🔥 Jeu Normal</span>
              <span class="sv-badge">Recommandé</span>
            </div>
            <p>Les règles classiques de <b>Géo Survivor</b>, prêt à jouer en 1 clic : <b>3 essais</b> par frontière avec aide par lettres, pays éclaireur englouti pour <b>10 découvertes</b> au 3<sup>e</sup> échec, <b>Indice de Convergence</b> tous les 5 pays, liaisons maritimes actives sur la carte mondiale (${normalCount} pays majeurs, sans micro-États).</p>
          </button>
          <button type="button" class="sv-preset ${isExp ? 'on' : ''}" data-preset="expert">
            <div class="sv-preset-top">
              <span class="sv-preset-title">⚙️ Jeu Expert</span>
              <span class="sv-badge exp">Tout configurable</span>
            </div>
            <p>Vous réglez <b>tout</b> : cible (Pays, Capitales, Drapeaux ou Mixte), style d'aide (Lettres, <b>Indices Globe-Trotteur</b> ou Aucune), nombre d'essais, durée d'engloutissement (ou définitif), fréquence du bonus, liaisons maritimes, micro-États, continent et liste de pays.</p>
          </button>
        </div>
      </div>

      <div class="card sv-cfg-card">
        <h3>${isExp ? '⚙️ Réglages du mode Expert' : '🔥 Réglages rapides — Jeu Normal'}</h3>
        ${isExp ? this.expertCfgHTML(cfg, poolCount) : this.normalCfgHTML(cfg)}
      </div>

      <footer class="sv-setup-foot">
        <div class="sv-launch-meta">
          <b>${poolCount} pays</b>
          ${rec ? `<span class="sv-rec-pill">🏆 Record : ${rec.bestDiscovered} pays · série ${rec.bestStreak}</span>` : '<span class="sv-foot-muted">Aucun record pour cette config</span>'}
        </div>
        <button class="btn big primary sv-go-btn" id="sc-start">🔥 Lancer l'expédition</button>
      </footer>`;

    this.bindSetup(host, cfg);
  },

  resumeBannerHTML(saved) {
    const nAct = Object.values(saved.states).filter(s => s === 'ACTIVE').length;
    const total = saved.reachable ? saved.reachable.length : saved.pool.length;
    const label = saved.cfg.preset === 'expert' ? 'Expert' : 'Normal';
    const tgt = SV_TARGETS[saved.cfg.target] ? SV_TARGETS[saved.cfg.target].label : '';
    return `
      <div class="card sv-resume-card">
        <div>
          <b>⏳ Expédition en cours</b>
          <div class="muted">${label} · ${tgt} · ${nAct}/${total} pays illuminés</div>
        </div>
        <div class="row">
          <button class="btn primary" id="sc-resume">▶ Reprendre</button>
          <button class="btn small" id="sc-discard">Abandonner</button>
        </div>
      </div>`;
  },

  normalCfgHTML(cfg) {
    return `
      <div class="lbl-row">1. Que devez-vous deviner ?</div>
      <div class="chips sv-target">
        ${['nom', 'capitale'].map(k => `<button class="chip ${cfg.target === k ? 'on' : ''}" data-v="${k}">${SV_TARGETS[k].icon} ${SV_TARGETS[k].label}</button>`).join('')}
      </div>
      <p class="hint">${SV_TARGETS[cfg.target].desc}.</p>

      <div class="lbl-row">2. Point de départ</div>
      <div class="sv-starts">
        ${NORMAL_STARTS.map(s => `<button type="button" class="sv-start-btn ${cfg.start === s.id ? 'on' : ''}" data-s="${s.id}">
          <b>${s.label}</b><span>${s.desc}</span></button>`).join('')}
      </div>

      <div class="sv-summary-box">
        <b>Règles actives en Normal :</b>
        <ul>
          <li><b>3 flammes</b> par frontière : 1<sup>er</sup> échec = longueur du mot, 2<sup>e</sup> échec = 1<sup>re</sup> lettre.</li>
          <li><b>3<sup>e</sup> échec :</b> le pays éclaireur s'éteint pendant <b>10 découvertes</b> (compte à rebours).</li>
          <li><b>Indice de Convergence :</b> chargé tous les <b>5 pays</b>, révèle autant de lettres que vous avez de voisins illuminés autour de la cible.</li>
          <li><b>Liaisons maritimes :</b> actives pour traverser les détroits et rejoindre les îles.</li>
        </ul>
      </div>`;
  },

  expertCfgHTML(cfg, poolCount) {
    const hasFra = poolFor({ zone: cfg.zone, list: cfg.list, target: 'nom' }).includes('FRA');
    const startChoices = [{ id: 'AUTO', label: '🎲 Aléatoire dans la zone' }];
    if (hasFra) startChoices.unshift({ id: 'FRA', label: '⚜️ France' });
    if (cfg.zone === 'Monde') {
      for (const z of ['Europe', 'Afrique', 'Asie', 'Amériques']) startChoices.push({ id: z, label: z });
    }
    if (!startChoices.some(x => x.id === cfg.start)) cfg.start = startChoices[0].id;

    return `
      <div class="lbl-row">1. Cible à deviner</div>
      <div class="chips sv-target">
        ${Object.entries(SV_TARGETS).map(([k, v]) => `<button class="chip ${cfg.target === k ? 'on' : ''}" data-v="${k}">${v.icon} ${v.label}</button>`).join('')}
      </div>
      <p class="hint">${SV_TARGETS[cfg.target].desc}.</p>

      <div class="lbl-row">2. Aides en cas d'erreur</div>
      <div class="chips sv-hintstyle">
        ${Object.entries(SV_HINTS).map(([k, v]) => `<button class="chip ${cfg.hintStyle === k ? 'on' : ''}" data-v="${k}">${v.label}</button>`).join('')}
      </div>
      <p class="hint">${SV_HINTS[cfg.hintStyle].desc}.</p>

      <div class="sv-exp-grid">
        <div>
          <div class="lbl-row">3. Essais (flammes)</div>
          <div class="chips sv-tries">
            ${[1, 2, 3, 4].map(n => `<button class="chip ${cfg.maxTries === n ? 'on' : ''}" data-v="${n}">${n} essai${n > 1 ? 's' : ''}</button>`).join('')}
          </div>
        </div>
        <div>
          <div class="lbl-row">4. Terres englouties (compte à rebours)</div>
          <div class="chips sv-lock">
            ${[5, 10, 15, 0].map(n => `<button class="chip ${cfg.lockCount === n ? 'on' : ''}" data-v="${n}">${n === 0 ? 'Définitif' : n + ' pays'}</button>`).join('')}
          </div>
        </div>
        <div>
          <div class="lbl-row">5. Indice de Convergence</div>
          <div class="chips sv-conv">
            ${[3, 5, 8, 0].map(n => `<button class="chip ${cfg.convEvery === n ? 'on' : ''}" data-v="${n}">${n === 0 ? 'Désactivé' : 'Tous les ' + n}</button>`).join('')}
          </div>
        </div>
        <div>
          <div class="lbl-row">6. Liaisons maritimes</div>
          <div class="chips sv-maritime">
            <button class="chip ${cfg.maritime ? 'on' : ''}" data-v="1">⛵ Actives</button>
            <button class="chip ${!cfg.maritime ? 'on' : ''}" data-v="0">🚧 Terrestres seules</button>
          </div>
        </div>
      </div>

      <div class="lbl-row">7. Zone géographique</div>
      <div class="chips sv-zone">
        ${ZONES.map(z => `<button class="chip ${cfg.zone === z ? 'on' : ''}" data-v="${z}">${z}</button>`).join('')}
      </div>

      <div class="lbl-row">8. Liste de pays</div>
      <div class="chips sv-list">
        ${Object.entries(LISTS).map(([k, v]) => `<button class="chip ${cfg.list === k ? 'on' : ''}" data-v="${k}" title="${v.desc}">${v.label}</button>`).join('')}
      </div>
      <p class="hint">${poolCount} pays disponibles. ${LISTS[cfg.list].desc}.</p>

      <div class="lbl-row">9. Point de départ, Micro-États & Brouillard</div>
      <div class="chips sv-exp-start">
        ${startChoices.map(s => `<button class="chip ${cfg.start === s.id ? 'on' : ''}" data-v="${s.id}">${s.label}</button>`).join('')}
        <button class="chip ${cfg.includeMicro ? 'on' : ''}" id="sc-micro">${cfg.includeMicro ? '🔬 Micro-États inclus' : '🗺️ Sans micro-États'}</button>
        <button class="chip ${cfg.fogSilhouettes ? 'on' : ''}" id="sc-fog">${cfg.fogSilhouettes ? '👁️ Silhouettes visibles' : '🌑 Brouillard total'}</button>
      </div>`;
  },

  bindSetup(host, cfg) {
    const qa = s => [...host.querySelectorAll(s)];
    qa('[data-preset]').forEach(b => b.onclick = () => {
      cfg.preset = b.dataset.preset;
      this.cfg = normalizeSurviveCfg(cfg);
      this.saveCfg();
      this.renderSetup();
    });
    qa('.sv-target .chip').forEach(b => b.onclick = () => { cfg.target = b.dataset.v; this.saveCfg(); this.renderSetup(); });
    qa('.sv-start-btn').forEach(b => b.onclick = () => { cfg.start = b.dataset.s; this.saveCfg(); this.renderSetup(); });
    qa('.sv-hintstyle .chip').forEach(b => b.onclick = () => { cfg.hintStyle = b.dataset.v; this.saveCfg(); this.renderSetup(); });
    qa('.sv-tries .chip').forEach(b => b.onclick = () => { cfg.maxTries = +b.dataset.v; this.saveCfg(); this.renderSetup(); });
    qa('.sv-lock .chip').forEach(b => b.onclick = () => { cfg.lockCount = +b.dataset.v; this.saveCfg(); this.renderSetup(); });
    qa('.sv-conv .chip').forEach(b => b.onclick = () => { cfg.convEvery = +b.dataset.v; this.saveCfg(); this.renderSetup(); });
    qa('.sv-maritime .chip').forEach(b => b.onclick = () => { cfg.maritime = b.dataset.v === '1'; this.saveCfg(); this.renderSetup(); });
    qa('.sv-zone .chip').forEach(b => b.onclick = () => { cfg.zone = b.dataset.v; this.saveCfg(); this.renderSetup(); });
    qa('.sv-list .chip').forEach(b => b.onclick = () => { cfg.list = b.dataset.v; this.saveCfg(); this.renderSetup(); });
    qa('.sv-exp-start .chip[data-v]').forEach(b => b.onclick = () => { cfg.start = b.dataset.v; this.saveCfg(); this.renderSetup(); });
    const mic = $('#sc-micro', host);
    if (mic) mic.onclick = () => { cfg.includeMicro = !cfg.includeMicro; this.saveCfg(); this.renderSetup(); };
    const fog = $('#sc-fog', host);
    if (fog) fog.onclick = () => { cfg.fogSilhouettes = !cfg.fogSilhouettes; this.saveCfg(); this.renderSetup(); };

    const res = $('#sc-resume', host);
    if (res) res.onclick = () => this.resumeSaved();
    const dis = $('#sc-discard', host);
    if (dis) dis.onclick = () => { this.clearSavedRun(); this.renderSetup(); toast('Partie sauvegardée effacée.'); };
    const go = $('#sc-start', host);
    if (go) go.onclick = () => this.startNew(cfg);
  },

  // ---------------------------------------------------------------- graphe & liaisons maritimes
  buildGraph(cfg) {
    let pool = poolFor({ zone: cfg.zone, list: cfg.list, target: 'nom' });
    if (!cfg.includeMicro) pool = pool.filter(c => BY[c].km2 >= 1000);
    const inPool = new Set(pool);
    const neighbors = {};
    const seaEdges = [];
    for (const c of pool) neighbors[c] = new Set();

    for (const c of pool) {
      for (const b of BY[c].nb) {
        if (inPool.has(b)) {
          neighbors[c].add(b);
          neighbors[b].add(c);
        }
      }
    }
    if (cfg.maritime) {
      for (const [a, b] of MARITIME_LINKS) {
        if (inPool.has(a) && inPool.has(b)) {
          if (!neighbors[a].has(b)) seaEdges.push([a, b]);
          neighbors[a].add(b);
          neighbors[b].add(a);
        }
      }
    }
    const adj = {};
    for (const c of pool) adj[c] = [...neighbors[c]];
    return { pool, inPool, adj, seaEdges };
  },

  pickStartCountry(cfg, graph) {
    const pool = graph.pool;
    const withNb = pool.filter(c => graph.adj[c].length > 0);
    const cands = withNb.length ? withNb : pool;
    if (!cands.length) return null;

    if (cfg.start === 'FRA' && graph.inPool.has('FRA') && graph.adj['FRA'].length > 0) return 'FRA';
    if (ZONES.includes(cfg.start)) {
      const inZone = cands.filter(c => BY[c].r === cfg.start);
      const rich = inZone.filter(c => graph.adj[c].length >= 2);
      if (rich.length) return pick(rich);
      if (inZone.length) return pick(inZone);
    }
    const rich = cands.filter(c => graph.adj[c].length >= 2);
    return pick(rich.length ? rich : cands);
  },

  reachableFrom(startId, adj) {
    const seen = new Set([startId]);
    const q = [startId];
    while (q.length) {
      const cur = q.shift();
      for (const nb of adj[cur] || []) {
        if (!seen.has(nb)) { seen.add(nb); q.push(nb); }
      }
    }
    return [...seen];
  },

  // ---------------------------------------------------------------- lancement / reprise
  startNew(rawCfg) {
    App.needNameSoft();
    const cfg = normalizeSurviveCfg(rawCfg);
    const graph = this.buildGraph(cfg);
    if (!graph.pool.length) { toast('Aucun pays disponible avec ces filtres.', true); return; }
    const startId = this.pickStartCountry(cfg, graph);
    if (!startId) { toast('Impossible de trouver un pays de départ.', true); return; }
    const reachable = this.reachableFrom(startId, graph.adj);
    if (reachable.length < 2) {
      toast('Ce pays n\'a aucun voisin accessible avec ces réglages. Activez les liaisons maritimes ou changez de zone.', true);
      return;
    }

    const states = {};
    for (const c of graph.pool) states[c] = 'UNKNOWN';
    states[startId] = 'ACTIVE';

    this.run = {
      cfg,
      pool: graph.pool,
      reachable,
      startId,
      states,
      lostCountdowns: {},
      progress: {},
      targetKind: {},
      viewMode: 'DISCOVERED',
      inspectedId: startId,
      targetId: null,
      scoutId: null,
      bonusCounter: 0,
      bonusReady: false,
      discoveredCount: 1,
      lostCount: 0,
      streak: 0,
      bestStreak: 0,
      lastFailedId: null,
      status: 'PLAYING',
      startedAt: Date.now(),
    };
    this.graph = graph;
    this.showLostPanel = false;
    this.lastCard = startId;
    this.saveRun();
    this.enterScreen();
    sfx('good');
    toast(`Expédition lancée depuis : ${BY[startId].n}`);
    this.focusCountry(startId, 3.6);
  },

  resumeSaved() {
    const saved = this.loadSavedRun();
    if (!saved) { this.renderSetup(); return; }
    this.run = saved;
    this.run.cfg = normalizeSurviveCfg(this.run.cfg);
    this.graph = this.buildGraph(this.run.cfg);
    this.showLostPanel = false;
    this.lastCard = this.run.inspectedId || this.run.startId;
    this.enterScreen();
    sfx('select');
    toast('Expédition reprise !');
    if (this.run.targetId && this.run.scoutId) this.focusPair(this.run.scoutId, this.run.targetId);
    else this.focusFront();
  },

  enterScreen() {
    App.go('survive');
    this.renderMapGeometry();
    this.bindMapEvents();
    this.resetCamera(false);
    this.updateAll();
  },

  // ---------------------------------------------------------------- carte SVG & caméra
  renderMapGeometry() {
    const grat = $('#sv-grat'), seaG = $('#sv-sea-links'), cG = $('#sv-countries');
    grat.innerHTML = ''; seaG.innerHTML = ''; cG.innerHTML = '';
    this.centers = {}; this.boxes = {};

    for (let lon = -150; lon <= 180; lon += 30) {
      const pts = []; for (let lat = -60; lat <= 84; lat += 6) pts.push(mapXY(lon === 180 ? 179.99 : lon, lat));
      el('polyline', { points: pts.map(p => p.join(',')).join(' '), class: 'sv-grat-line' }, grat);
    }
    for (let lat = -60; lat <= 80; lat += 20) {
      const pts = []; for (let lon = -180; lon <= 180; lon += 6) pts.push(mapXY(lon === 180 ? 179.99 : lon, lat));
      el('polyline', { points: pts.map(p => p.join(',')).join(' '), class: 'sv-grat-line' }, grat);
    }

    const microNodes = [];
    for (const code of this.run.pool) {
      const c = BY[code];
      this.centers[code] = mapXY(c.ll[1], c.ll[0]);
      const polys = countryRingsXY(code).filter(pts => pts.length >= 3);
      if (!polys.length) {
        microNodes.push(code);
        continue;
      }
      const g = el('g', { class: 'sv-country sv-unknown', 'data-code': code }, cG);
      let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
      for (const pts of polys) {
        el('polygon', { points: pts.map(p => p.join(',')).join(' ') }, g);
        for (const [x, y] of pts) {
          if (x >= 0 && x <= WORLD.w) {
            minx = Math.min(minx, x); maxx = Math.max(maxx, x);
            miny = Math.min(miny, y); maxy = Math.max(maxy, y);
          }
        }
      }
      this.boxes[code] = { minx, miny, maxx, maxy, w: maxx - minx, h: maxy - miny };
    }
    // Micro-États sans polygone dessinés en dernier (au-dessus) avec une seule pastille fine
    for (const code of microNodes) {
      const [cx, cy] = this.centers[code];
      const g = el('g', { class: 'sv-country sv-unknown', 'data-code': code }, cG);
      el('circle', { cx, cy, r: 2.2, class: 'sv-micro-dot' }, g);
      this.boxes[code] = { minx: cx - 2, miny: cy - 2, maxx: cx + 2, maxy: cy + 2, w: 4, h: 4 };
    }

    // Liaisons maritimes
    for (const [a, b] of this.graph.seaEdges) {
      const ca = this.centers[a], cb = this.centers[b];
      if (!ca || !cb) continue;
      if (Math.abs(ca[0] - cb[0]) > WORLD.w / 2) {
        // Traversée du Pacifique (ex: Russie <-> USA)
        const [left, right] = ca[0] < cb[0] ? [ca, cb] : [cb, ca];
        const dy = right[1] - left[1];
        const totalDx = left[0] + (WORLD.w - right[0]);
        const midY = left[1] + dy * (left[0] / (totalDx || 1));
        el('line', { x1: left[0], y1: left[1], x2: 0, y2: midY, class: 'sv-sea-link', 'data-edge': `${a}|${b}` }, seaG);
        el('line', { x1: right[0], y1: right[1], x2: WORLD.w, y2: midY, class: 'sv-sea-link', 'data-edge': `${a}|${b}` }, seaG);
      } else {
        el('line', { x1: ca[0], y1: ca[1], x2: cb[0], y2: cb[1], class: 'sv-sea-link', 'data-edge': `${a}|${b}` }, seaG);
      }
    }
  },

  svgBox() {
    const svg = $('#sv-svg');
    const r = svg ? svg.getBoundingClientRect() : null;
    return { w: (r && r.width) || window.innerWidth || 1000, h: (r && r.height) || window.innerHeight || 443.6 };
  },

  baseK() {
    const box = this.svgBox();
    return Math.min(box.w / WORLD.w, box.h / WORLD.h);
  },

  clientToSvg(clientX, clientY) {
    const svg = $('#sv-svg');
    const r = svg.getBoundingClientRect();
    return [clientX - r.left, clientY - r.top];
  },

  applyView(animate = false) {
    const vp = $('#sv-viewport');
    if (!vp) return;
    const box = this.svgBox(), bk = this.baseK();
    const k = clamp(this.view.k, bk * 0.9, bk * 18);
    this.view.k = k;
    const minX = Math.min(0, box.w - WORLD.w * k) - 120;
    const maxX = Math.max(0, box.w - WORLD.w * k) + 120;
    const minY = Math.min(0, box.h - WORLD.h * k) - 120;
    const maxY = Math.max(0, box.h - WORLD.h * k) + 120;
    this.view.x = clamp(this.view.x, minX, maxX);
    this.view.y = clamp(this.view.y, minY, maxY);
    this.pendingAnim = this.pendingAnim || animate;
    if (animate) {
      if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = 0; }
      this.flushView();
    } else if (!this.rafId) {
      this.rafId = requestAnimationFrame(() => { this.rafId = 0; this.flushView(); });
    }
  },

  flushView() {
    const vp = $('#sv-viewport');
    if (!vp) return;
    const anim = this.pendingAnim;
    this.pendingAnim = false;
    vp.style.transition = anim ? 'transform .26s cubic-bezier(.22,.8,.28,1)' : 'none';
    vp.style.transform = `translate3d(${this.view.x.toFixed(1)}px, ${this.view.y.toFixed(1)}px, 0) scale(${this.view.k.toFixed(4)})`;
    if (Math.abs(this.view.k - this.lastScaledK) > 0.001) {
      // Pendant un pincement ou la molette, recalculer l'épaisseur des traits de ~2 500 polygones
      // à chaque image fait saccader les téléphones : on le fait une fois le geste fini.
      clearTimeout(this.scaleTimer);
      if (this.pinch || this.wheeling) this.scaleTimer = setTimeout(() => this.updateLabelsScale(), 140);
      else this.updateLabelsScale();
    }
  },

  zoomAround(factor, sx, sy, animate = false) {
    const bk = this.baseK(), oldK = this.view.k;
    const newK = clamp(oldK * factor, bk * 0.9, bk * 18);
    if (Math.abs(newK - oldK) < 0.001) return;
    this.view.x = sx - (sx - this.view.x) * (newK / oldK);
    this.view.y = sy - (sy - this.view.y) * (newK / oldK);
    this.view.k = newK;
    this.applyView(animate);
  },

  resetCamera(animate = true) {
    if (this.run && this.run.cfg.zone !== 'Monde') {
      this.focusCodes(this.run.reachable, animate);
      return;
    }
    const box = this.svgBox(), k = this.baseK();
    this.view = { k, x: (box.w - WORLD.w * k) / 2, y: (box.h - WORLD.h * k) / 2 };
    this.applyView(animate);
  },

  _frameRatios(box) {
    const land = box.h <= 520 && box.w >= 500;
    const kb = document.body.classList.contains('sv-kb-open');
    return {
      yRatio: land ? 0.27 : (kb ? 0.30 : 0.42),
      countryH: land ? 0.26 : (kb ? 0.26 : 0.34),
      codesH: land ? 0.30 : (kb ? 0.30 : 0.46),
    };
  },

  focusCountry(code, targetMult = 3.8) {
    const c = this.centers[code];
    if (!c) return;
    const box = this.svgBox(), bk = this.baseK(), b = this.boxes[code];
    const r = this._frameRatios(box);
    let k = bk * targetMult;
    if (b && b.w > 0 && b.h > 0) {
      k = clamp(Math.min(box.w * 0.36 / b.w, box.h * r.countryH / b.h), bk * 1.5, bk * 7.5);
    }
    this.view.k = k;
    this.view.x = box.w / 2 - c[0] * k;
    this.view.y = box.h * r.yRatio - c[1] * k;
    this.applyView(true);
  },

  focusPair(a, b) {
    const ca = this.centers[a], cb = this.centers[b];
    if (!ca || !cb) return this.focusCountry(b);
    if (Math.abs(ca[0] - cb[0]) > WORLD.w / 2) return this.focusCountry(b, 3.2);
    this.focusCodes([a, b], true);
  },

  focusCodes(codes, animate = true) {
    if (!codes || !codes.length) return;
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    for (const c of codes) {
      const p = this.centers[c];
      if (!p) continue;
      minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]);
      miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]);
    }
    if (minx === 1e9) return;
    const box = this.svgBox(), bk = this.baseK(), r = this._frameRatios(box);
    const dx = Math.max(45, maxx - minx + 40);
    const dy = Math.max(30, maxy - miny + 30);
    const k = clamp(Math.min(box.w * 0.66 / dx, box.h * r.codesH / dy), bk, bk * 6.0);
    const cx = (minx + maxx) / 2, cy = (miny + maxy) / 2;
    this.view.k = k;
    this.view.x = box.w / 2 - cx * k;
    this.view.y = box.h * r.yRatio - cy * k;
    this.applyView(animate);
  },

  focusFront() {
    if (!this.run) return;
    if (this.run.targetId) {
      if (this.run.scoutId) this.focusPair(this.run.scoutId, this.run.targetId);
      else this.focusCountry(this.run.targetId);
      return;
    }
    const act = this.run.pool.filter(c => this.run.states[c] === 'ACTIVE');
    const fr = this.getFrontiers();
    this.focusCodes(act.concat(fr), true);
  },

  bindMapEvents() {
    if (this.bound) return;
    this.bound = true;
    const svg = $('#sv-svg');

    svg.addEventListener('wheel', e => {
      if (App.screen !== 'survive') return;
      e.preventDefault();
      const [sx, sy] = this.clientToSvg(e.clientX, e.clientY);
      const factor = Math.exp(-clamp(e.deltaY, -120, 120) * 0.0022);
      this.wheeling = true;
      clearTimeout(this.wheelTimer);
      this.wheelTimer = setTimeout(() => { this.wheeling = false; }, 120);
      this.zoomAround(factor, sx, sy, false);
    }, { passive: false });

    svg.addEventListener('pointerdown', e => {
      if (App.screen !== 'survive') return;
      if (e.button && e.button !== 0) return;
      try { svg.setPointerCapture(e.pointerId); } catch (_) { }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) {
        const [sx, sy] = this.clientToSvg(e.clientX, e.clientY);
        this.drag = { startClientX: e.clientX, startClientY: e.clientY, startSvgX: sx, startSvgY: sy, origX: this.view.x, origY: this.view.y, moved: false, target: e.target };
        this.pinch = null;
      } else if (this.pointers.size === 2) {
        const pts = [...this.pointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const mid = this.clientToSvg((pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2);
        this.pinch = { dist, startK: this.view.k, startX: this.view.x, startY: this.view.y, mid };
        this.drag = null;
        svg.classList.add('sv-dragging');
      }
    });

    svg.addEventListener('pointermove', e => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2 && this.pinch) {
        const pts = [...this.pointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const curMid = this.clientToSvg((pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2);
        const bk = this.baseK();
        const newK = clamp(this.pinch.startK * (dist / (this.pinch.dist || 1)), bk * 0.9, bk * 18);
        const [mx, my] = this.pinch.mid;
        this.view.k = newK;
        this.view.x = curMid[0] - (mx - this.pinch.startX) * (newK / this.pinch.startK);
        this.view.y = curMid[1] - (my - this.pinch.startY) * (newK / this.pinch.startK);
        this.applyView(false);
        return;
      }
      if (this.drag && this.pointers.size === 1) {
        const dxC = e.clientX - this.drag.startClientX, dyC = e.clientY - this.drag.startClientY;
        const thresh = e.pointerType === 'touch' ? 10 : 6;
        if (!this.drag.moved && Math.hypot(dxC, dyC) > thresh) {
          this.drag.moved = true;
          svg.classList.add('sv-dragging');
        }
        if (this.drag.moved) {
          const [sx, sy] = this.clientToSvg(e.clientX, e.clientY);
          const dxS = sx - this.drag.startSvgX, dyS = sy - this.drag.startSvgY;
          this.view.x = this.drag.origX + dxS;
          this.view.y = this.drag.origY + dyS;
          this.applyView(false);
        }
      }
    });

    const endPtr = e => {
      if (!this.pointers.has(e.pointerId)) return;
      const wasTap = this.drag && !this.drag.moved && this.pointers.size === 1;
      const tapTarget = this.drag ? this.drag.target : null;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinch = null;
      if (this.pointers.size === 0) {
        this.drag = null;
        svg.classList.remove('sv-dragging');
      }
      if (wasTap && tapTarget) {
        const g = tapTarget.closest('.sv-country');
        if (g && g.dataset.code) this.onCountryClick(g.dataset.code);
      }
    };
    svg.addEventListener('pointerup', endPtr);
    svg.addEventListener('pointercancel', endPtr);

    $('#sv-zoom-in').onclick = () => { const b = this.svgBox(); this.zoomAround(1.45, b.w / 2, b.h / 2, true); };
    $('#sv-zoom-out').onclick = () => { const b = this.svgBox(); this.zoomAround(0.68, b.w / 2, b.h / 2, true); };
    $('#sv-cam-front').onclick = () => this.focusFront();
    $('#sv-cam-reset').onclick = () => this.resetCamera(true);
    $('#sv-cam-fog').onclick = () => {
      if (!this.run) return;
      this.run.cfg.fogSilhouettes = !this.run.cfg.fogSilhouettes;
      this.saveRun();
      this.updateMapVisuals();
      toast(this.run.cfg.fogSilhouettes ? 'Silhouettes dans le brouillard visibles' : 'Brouillard total activé');
    };

    let resTimer = 0;
    const onResize = () => {
      if (App.screen !== 'survive' || !this.run) return;
      clearTimeout(resTimer);
      resTimer = setTimeout(() => {
        if (App.screen !== 'survive' || !this.run) return;
        this.lastScaledK = 0;
        if (document.body.classList.contains('sv-kb-open') && this.run.targetId) {
          this.centerTargetAboveKeyboard(this.run.targetId);
        } else {
          this.focusFront();
        }
      }, 120);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    if (window.visualViewport) {
      const syncVv = () => {
        if (App.screen !== 'survive') {
          document.body.classList.remove('sv-kb-open');
          document.documentElement.style.setProperty('--sv-kb', '0px');
          return;
        }
        const vv = window.visualViewport;
        const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
        document.documentElement.style.setProperty('--sv-kb', kb + 'px');
        const focused = document.activeElement && document.activeElement.id === 'sv-guess-in';
        const isCoarse = matchMedia('(pointer:coarse)').matches || window.innerWidth < 768;
        const open = kb > 110 || (focused && isCoarse);
        document.body.classList.toggle('sv-kb-open', open);
        if (open && this.run && this.run.targetId) this.centerTargetAboveKeyboard(this.run.targetId);
      };
      window.visualViewport.addEventListener('resize', syncVv);
      window.visualViewport.addEventListener('scroll', syncVv);
    }
  },

  centerTargetAboveKeyboard(code) {
    const c = this.centers[code];
    if (!c) return;
    const box = this.svgBox(), k = this.view.k || this.baseK();
    this.view.x = box.w / 2 - c[0] * k;
    this.view.y = box.h * 0.28 - c[1] * k;
    this.applyView(true);
  },

  // ---------------------------------------------------------------- helpers gameplay
  activeScoutsFor(code) {
    return (this.graph.adj[code] || []).filter(nb => this.run.states[nb] === 'ACTIVE');
  },
  isGuessable(code) {
    const st = this.run.states[code];
    if (st === 'UNKNOWN') return this.activeScoutsFor(code).length > 0;
    if (st === 'LOST') {
      const cd = this.run.lostCountdowns[code];
      return cd === 0;
    }
    return false;
  },
  getFrontiers() {
    return this.run.pool.filter(c => this.isGuessable(c));
  },
  ensureProgress(code) {
    if (!this.run.progress[code]) {
      this.run.progress[code] = { failures: 0, wrong: [], bonusLetters: [], bonusClues: 0, opts: null, elim: [] };
    }
    return this.run.progress[code];
  },
  kindFor(code) {
    const t = this.run.cfg.target;
    if (t !== 'mixte') return t;
    if (!this.run.targetKind[code]) {
      this.run.targetKind[code] = pick(['nom', 'capitale', 'drapeau']);
    }
    return this.run.targetKind[code];
  },
  answerString(code, kind) {
    const c = BY[code];
    return kind === 'capitale' ? c.cap : c.n;
  },

  // ---------------------------------------------------------------- interactions carte
  onCountryClick(code) {
    if (!this.run) return;
    const st = this.run.states[code];
    if (st === 'ACTIVE') {
      this.run.targetId = null;
      this.run.inspectedId = code;
      this.run.viewMode = 'DISCOVERED';
      this.lastCard = code;
      sfx('select');
      this.updateAll();
      return;
    }
    if (st === 'LOST') {
      const cd = this.run.lostCountdowns[code];
      if (cd == null || cd > 0) {
        this.run.targetId = null;
        this.run.inspectedId = code;
        this.run.viewMode = 'LOCKED_LOST';
        sfx('bad');
        toast(cd == null ? `${BY[code].n} est englouti définitivement.` : `Encore ${cd} découverte${cd > 1 ? 's' : ''} pour retenter ce pays.`, true);
        this.updateAll();
        return;
      }
      this.selectTarget(code);
      return;
    }
    if (st === 'UNKNOWN' && this.isGuessable(code)) {
      this.selectTarget(code);
    }
  },

  selectTarget(code, preferredScout = null) {
    if (!this.isGuessable(code)) return;
    const scouts = this.activeScoutsFor(code);
    this.run.targetId = code;
    this.run.inspectedId = null;
    this.run.viewMode = 'TARGET';
    if (preferredScout && scouts.includes(preferredScout)) this.run.scoutId = preferredScout;
    else if (scouts.length && (!this.run.scoutId || !scouts.includes(this.run.scoutId))) this.run.scoutId = scouts[0];
    else if (!scouts.length) this.run.scoutId = code;

    const prog = this.ensureProgress(code);
    const k = this.kindFor(code);
    if (k === 'drapeau' && !prog.opts) prog.opts = qcmOptions(code);

    sfx('select');
    this.saveRun();
    this.updateAll();
    if (this.run.scoutId && this.run.scoutId !== code) this.focusPair(this.run.scoutId, code);
    else this.focusCountry(code);
    const inp = $('#sv-guess-in');
    if (inp && window.innerWidth >= 768) setTimeout(() => inp.focus(), 60);
  },

  selectNextFrontier(fromInspected = false) {
    if (!this.run) return;
    if (fromInspected && this.run.inspectedId && this.run.states[this.run.inspectedId] === 'ACTIVE') {
      const nbs = (this.graph.adj[this.run.inspectedId] || []).filter(n => this.isGuessable(n));
      if (nbs.length) { this.selectTarget(nbs[0], this.run.inspectedId); return; }
    }
    const frontiers = this.getFrontiers();
    if (!frontiers.length) return;
    if (!this.run.targetId || !frontiers.includes(this.run.targetId)) {
      this.selectTarget(frontiers[0]);
    } else {
      const i = frontiers.indexOf(this.run.targetId);
      this.selectTarget(frontiers[(i + 1) % frontiers.length]);
    }
  },

  // ---------------------------------------------------------------- indices & masque
  clueKeysFor(kind) {
    if (kind === 'nom') return ['drapeau', 'capitale', 'sommet', 'population', 'superficie'];
    if (kind === 'capitale') return ['drapeau', 'population', 'sommet', 'superficie', 'forme'];
    return ['nom', 'capitale', 'elim', 'sommet', 'population'];
  },

  revealedCluesList(code, kind, prog) {
    const cfg = this.run.cfg;
    let count = prog.bonusClues || 0;
    if (cfg.hintStyle === 'indices' || kind === 'drapeau') {
      count += prog.failures;
    }
    const keys = this.clueKeysFor(kind).slice(0, count);
    const c = BY[code];
    return keys.map(k => {
      if (k === 'elim') return { key: 'elim', txt: 'Un mauvais drapeau éliminé' };
      return clueData(k, c);
    });
  },

  buildLetterMask(code, kind, prog) {
    const ans = this.answerString(code, kind);
    const chars = Array.from(ans);
    const letterPos = [];
    chars.forEach((ch, i) => { if (/[a-zA-ZÀ-ÿœŒ]/.test(ch)) letterPos.push(i); });
    const useLetters = this.run.cfg.hintStyle === 'lettres' && kind !== 'drapeau';
    const hasLength = (useLetters && prog.failures >= 1) || prog.bonusLetters.length > 0;
    const hasFirst = useLetters && prog.failures >= 2;
    const hasExtra = useLetters && this.run.cfg.maxTries >= 4 && prog.failures >= 3;

    if (!hasLength) {
      return {
        masked: false,
        text: kind === 'capitale' ? `CAPITALE DE : ${BY[code].n.toUpperCase()}` : (this.run.states[code] === 'LOST' ? 'RECONQUÊTE' : 'TERRITOIRE MYSTÈRE'),
        len: letterPos.length,
      };
    }

    const firstIdx = letterPos[0];
    const thirdIdx = letterPos.length > 2 ? letterPos[Math.floor(letterPos.length / 2)] : null;
    const out = chars.map((ch, i) => {
      if (!/[a-zA-ZÀ-ÿœŒ]/.test(ch)) return ch === ' ' ? '   ' : ` ${ch} `;
      if ((hasFirst && i === firstIdx) || (hasExtra && i === thirdIdx) || prog.bonusLetters.includes(i)) {
        return ch.toUpperCase();
      }
      return '_';
    });
    return { masked: true, text: out.join(' '), len: letterPos.length };
  },

  // ---------------------------------------------------------------- soumission des réponses
  submitTextGuess(raw) {
    const R = this.run;
    if (!R || R.status !== 'PLAYING' || R.viewMode !== 'TARGET' || !R.targetId) return;
    const code = R.targetId, kind = this.kindFor(code);
    if (kind === 'drapeau') return;
    const trimmed = String(raw || '').trim();
    if (!trimmed) return;

    const m = matchText(trimmed, [code], kind);
    if (m.ok) {
      let note = '';
      if (m.typo) note = ` (on écrit « ${m.canon} »)`;
      else if (m.alt) note = ` (« ${m.canon} »)`;
      this.onGuessSuccess(code, kind, note);
    } else {
      const label = m.other && norm(m.other) !== norm(trimmed) ? `${trimmed} (c'est ${m.other})` : trimmed;
      this.onGuessFail(code, kind, label);
    }
  },

  submitFlagChoice(idx) {
    const R = this.run;
    if (!R || R.status !== 'PLAYING' || R.viewMode !== 'TARGET' || !R.targetId) return;
    const code = R.targetId, kind = this.kindFor(code);
    const prog = this.ensureProgress(code);
    if (!prog.opts || prog.elim.includes(idx)) return;
    const picked = prog.opts[idx];
    if (picked === code) {
      this.onGuessSuccess(code, kind, '');
    } else {
      prog.elim.push(idx);
      this.onGuessFail(code, kind, BY[picked] ? BY[picked].n : 'Mauvais drapeau');
    }
  },

  onGuessSuccess(code, kind, note) {
    const R = this.run;
    const prog = this.ensureProgress(code);
    const wasLost = R.states[code] === 'LOST';
    const q = Math.max(0.45, 1 - prog.failures * 0.25);
    recordResult(kind === 'drapeau' ? 'drapeau' : kind, code, q);

    R.states[code] = 'ACTIVE';
    delete R.lostCountdowns[code];
    delete R.progress[code];
    if (!wasLost) R.discoveredCount++;
    else R.lostCount = Math.max(0, R.lostCount - 1);

    // Décrémenter les comptes à rebours des terres englouties
    let unlocked = 0;
    for (const id of Object.keys(R.lostCountdowns)) {
      if (R.states[id] === 'LOST' && R.lostCountdowns[id] != null && R.lostCountdowns[id] > 0) {
        R.lostCountdowns[id] = Math.max(0, R.lostCountdowns[id] - 1);
        if (R.lostCountdowns[id] === 0) unlocked++;
      }
    }

    R.streak++;
    if (R.streak > R.bestStreak) R.bestStreak = R.streak;

    if (R.cfg.convEvery > 0 && !R.bonusReady) {
      R.bonusCounter++;
      if (R.bonusCounter >= R.cfg.convEvery) {
        R.bonusCounter = R.cfg.convEvery;
        R.bonusReady = true;
        sfx('win');
        toast('✨ Indice de Convergence prêt !');
      } else {
        sfx('good');
      }
    } else {
      sfx('good');
    }

    const c = BY[code];
    const title = kind === 'capitale' ? `${c.cap} (${c.n})` : c.n;
    toast(`✨ ${title} illuminé !${note}`);
    if (unlocked > 0) toast(`⏳ ${unlocked} territoire${unlocked > 1 ? 's' : ''} déverrouillé${unlocked > 1 ? 's' : ''} !`);

    this.lastCard = code;
    if (this.noFrontierLeft()) {
      R.targetId = null; R.scoutId = null; R.viewMode = 'IDLE';
      this.finishRun(!R.pool.some(id => R.states[id] === 'LOST'));
      return;
    }

    R.targetId = null;
    R.inspectedId = code;
    R.viewMode = 'DISCOVERED';
    this.saveRun();
    this.updateAll();
  },

  onGuessFail(code, kind, wrongLabel) {
    const R = this.run;
    const prog = this.ensureProgress(code);
    R.streak = 0;
    if (wrongLabel && !prog.wrong.includes(wrongLabel)) prog.wrong.push(wrongLabel);
    prog.failures++;

    // En mode indices / drapeau, si l'indice révélé est 'elim', éliminer un mauvais choix
    if ((R.cfg.hintStyle === 'indices' || kind === 'drapeau') && kind === 'drapeau' && prog.opts) {
      const k = this.clueKeysFor(kind)[prog.failures - 1];
      if (k === 'elim') this.eliminateOneWrongFlag(code, prog);
    }

    const panel = $('.sv-panel-card');
    if (panel) { panel.classList.remove('shake-anim'); void panel.offsetWidth; panel.classList.add('shake-anim'); }

    if (prog.failures < R.cfg.maxTries) {
      sfx('bad');
      const left = R.cfg.maxTries - prog.failures;
      toast(`Raté ! Il reste ${left} essai${left > 1 ? 's' : ''}.`, true);
      this.saveRun();
      this.updateAll();
      return;
    }

    // Dernier échec : l'éclaireur est englouti !
    sfx('bad');
    recordResult(kind === 'drapeau' ? 'drapeau' : kind, code, 0);
    const lostId = R.scoutId || code;
    const lostName = BY[lostId] ? BY[lostId].n : 'Territoire';

    R.states[lostId] = 'LOST';
    R.lostCountdowns[lostId] = R.cfg.lockCount === 0 ? null : R.cfg.lockCount;
    if (R.states[code] === 'LOST') R.lostCountdowns[code] = R.cfg.lockCount === 0 ? null : R.cfg.lockCount;

    R.lostCount = R.pool.filter(id => R.states[id] === 'LOST').length;
    R.lastFailedId = code;
    prog.failures = 0;
    prog.wrong = [];
    if (R.progress[lostId]) { R.progress[lostId].failures = 0; R.progress[lostId].wrong = []; }

    toast(R.cfg.lockCount === 0
      ? `🌑 ${lostName} est englouti définitivement !`
      : `🌑 ${lostName} s'éteint (${R.cfg.lockCount} découvertes pour le retenter).`, true);

    const activeLeft = R.pool.filter(id => R.states[id] === 'ACTIVE');
    if (!activeLeft.length || this.noFrontierLeft()) {
      R.targetId = null; R.scoutId = null; R.viewMode = 'IDLE';
      this.finishRun(false);
      return;
    }

    R.targetId = null;
    R.scoutId = null;
    R.inspectedId = lostId;
    R.viewMode = 'LOCKED_LOST';
    this.saveRun();
    this.updateAll();
  },

  // Plus aucune frontière jouable ? Les terres englouties en attente se rallument tout de suite
  // (sinon leur compte à rebours ne pourrait plus baisser et la partie resterait bloquée).
  // Renvoie true s'il n'y a vraiment plus rien à jouer : fin de l'expédition.
  noFrontierLeft() {
    const R = this.run;
    if (this.getFrontiers().length) return false;
    const waiting = R.pool.filter(id => R.states[id] === 'LOST' && R.lostCountdowns[id] > 0);
    if (!waiting.length) return true;
    for (const id of waiting) R.lostCountdowns[id] = 0;
    const n = waiting.length;
    toast(`⏳ Plus rien d'autre à explorer : ${n} territoire${n > 1 ? 's englouti' : ' englouti'}${n > 1 ? 's se rallument' : ' se rallume'}, dernière chance !`);
    return false;
  },

  eliminateOneWrongFlag(code, prog) {
    if (!prog.opts) return;
    const avail = prog.opts.map((c, i) => ({ c, i })).filter(x => x.c !== code && !prog.elim.includes(x.i));
    if (avail.length) prog.elim.push(pick(avail).i);
  },

  useConvergenceBonus() {
    const R = this.run;
    if (!R || !R.bonusReady || !R.targetId || R.status !== 'PLAYING') return;
    const code = R.targetId, kind = this.kindFor(code), prog = this.ensureProgress(code);
    const nNbs = Math.max(1, this.activeScoutsFor(code).length);

    if (R.cfg.hintStyle === 'lettres' && kind !== 'drapeau') {
      const ans = this.answerString(code, kind);
      const chars = Array.from(ans);
      const idxList = [];
      chars.forEach((ch, i) => { if (/[a-zA-ZÀ-ÿœŒ]/.test(ch)) idxList.push(i); });
      const firstIdx = idxList[0];
      const already = new Set(prog.bonusLetters);
      if (prog.failures >= 2) already.add(firstIdx);
      const nonFirst = shuffle(idxList.filter(i => i !== firstIdx && !already.has(i)));
      const firstPool = idxList.filter(i => i === firstIdx && !already.has(i));
      const chosen = [...nonFirst, ...firstPool].slice(0, nNbs);
      for (const i of chosen) if (!prog.bonusLetters.includes(i)) prog.bonusLetters.push(i);
      toast(`💡 ${chosen.length} lettre${chosen.length > 1 ? 's révélées' : ' révélée'} dans le désordre !`);
    } else {
      prog.bonusClues = (prog.bonusClues || 0) + nNbs;
      if (kind === 'drapeau') {
        const toElim = Math.min(2, nNbs);
        for (let i = 0; i < toElim; i++) this.eliminateOneWrongFlag(code, prog);
      }
      toast(`💡 Indice de Convergence : +${nNbs} indice${nNbs > 1 ? 's' : ''} révélé${nNbs > 1 ? 's' : ''} !`);
    }

    R.bonusReady = false;
    R.bonusCounter = 0;
    sfx('win');
    this.saveRun();
    this.updateAll();
  },

  finishRun(victory) {
    const R = this.run;
    R.status = victory ? 'VICTORY' : 'GAMEOVER';
    this.clearSavedRun();

    const key = surviveRecKey(R.cfg);
    const recs = App.save.surviveRec = App.save.surviveRec || {};
    const prev = recs[key] || { bestDiscovered: 0, bestStreak: 0 };
    const isNewRec = R.discoveredCount > prev.bestDiscovered;
    recs[key] = {
      bestDiscovered: Math.max(prev.bestDiscovered, R.discoveredCount),
      bestStreak: Math.max(prev.bestStreak, R.bestStreak),
    };
    saveApp();

    this.updateAll();
    if (victory) sfx('win');
    const last = R.lastFailedId ? BY[R.lastFailedId] : null;
    const lastKind = R.lastFailedId ? this.kindFor(R.lastFailedId) : 'nom';
    const stillLit = R.pool.some(id => R.states[id] === 'ACTIVE');
    const endTitle = victory ? 'Globe Illuminé !' : stillLit ? 'Expédition terminée' : 'Les Ténèbres Ont Gagné';
    const endText = victory ? 'Félicitations ! Vous avez conquis tous les territoires accessibles.'
      : stillLit ? 'Plus aucune frontière à explorer : les terres englouties pour de bon bloquent le reste du chemin.'
      : 'Votre dernier territoire éclaireur s\'est éteint.';

    modal(`
      <div class="sv-end-modal">
        <div class="sv-end-ico">${victory ? '🏆' : '🌑'}</div>
        <h2>${endTitle}</h2>
        <p>${endText}</p>
        ${isNewRec ? '<p class="rec">🏆 Nouveau record personnel !</p>' : ''}
        <div class="sv-end-stats">
          <div><b>${R.discoveredCount}</b><span>Illuminés</span></div>
          <div><b>${R.lostCount}</b><span>Engloutis</span></div>
          <div><b>${R.bestStreak}</b><span>Meilleure série</span></div>
        </div>
        ${!victory && last ? `<div class="sv-end-reveal">Le territoire ciblé était : <b>${esc(last.n)}</b>${lastKind === 'capitale' ? ` (capitale : <b>${esc(last.cap)}</b>)` : ''}</div>` : ''}
        <div class="row center">
          <button class="btn" id="sv-end-inspect">Inspecter la carte</button>
          <button class="btn primary" id="sv-end-new">Nouvelle expédition</button>
          <button class="btn" id="sv-end-home">Accueil</button>
        </div>
      </div>`, box => {
      $('#sv-end-inspect', box).onclick = () => closeModal();
      $('#sv-end-new', box).onclick = () => { closeModal(); App.go('survive-cfg'); };
      $('#sv-end-home', box).onclick = () => { closeModal(); App.go('home'); };
    });
  },

  openCodex() {
    if (!this.run) return;
    const R = this.run;
    const act = R.pool.filter(c => R.states[c] === 'ACTIVE').sort((a, b) => BY[a].n.localeCompare(BY[b].n, 'fr'));
    const renderList = q => {
      const nq = norm(q || '');
      const items = act.filter(c => !nq || norm(BY[c].n).includes(nq) || norm(BY[c].cap).includes(nq));
      return items.map(c => {
        const x = BY[c];
        return `<div class="sv-codex-item">${flagIMG(x.i, 'flag mini')}<div><b>${esc(x.n)}</b><span>${esc(x.cap)} · ${fmtPop(x.pop)}</span></div></div>`;
      }).join('') || '<p class="muted">Aucun pays trouvé.</p>';
    };
    modal(`
      <h2>📖 Codex (${act.length}/${R.reachable.length})</h2>
      <input class="sv-codex-in" id="sv-codex-q" placeholder="Filtrer par pays ou capitale…">
      <div class="sv-codex-grid" id="sv-codex-list">${renderList('')}</div>`, box => {
      $('#sv-codex-q', box).oninput = e => { $('#sv-codex-list', box).innerHTML = renderList(e.target.value); };
    });
  },

  // ---------------------------------------------------------------- rendu HUD, carte, panneau
  updateAll() {
    this.updateHUD();
    this.updateMapVisuals();
    this.updateSideCards();
    this.updateBottomPanel();
  },

  updateHUD() {
    const R = this.run, cfg = R.cfg;
    const frontiers = this.getFrontiers();
    const nAct = R.pool.filter(c => R.states[c] === 'ACTIVE').length;
    const nLost = R.pool.filter(c => R.states[c] === 'LOST').length;
    const tgtLbl = SV_TARGETS[cfg.target].label;
    const modeLbl = cfg.preset === 'expert' ? `⚙️ Expert · ${tgtLbl}` : `🔥 Normal · ${tgtLbl}`;

    let gaugeHTML = '';
    if (cfg.convEvery > 0) {
      const segs = Array.from({ length: cfg.convEvery }, (_, i) => `<i class="${i < R.bonusCounter ? 'on' : ''}"></i>`).join('');
      const canUse = R.bonusReady && R.viewMode === 'TARGET' && !!R.targetId && R.status === 'PLAYING';
      gaugeHTML = `
        <div class="sv-gauge">
          <div class="sv-gauge-lbl">Convergence <b>${R.bonusCounter}/${cfg.convEvery}</b></div>
          <div class="sv-segs">${segs}</div>
        </div>
        <button class="btn small sv-bonus-btn ${R.bonusReady ? 'ready' : ''}" id="sv-use-bonus" ${canUse ? '' : 'disabled'}>💡 Indice</button>`;
    }

    $('#sv-hud').innerHTML = `
      <div class="sv-hud-left">
        <span class="sv-mode-tag">${modeLbl}</span>
        <div class="sv-stats">
          <span class="sv-stat gold"><b>${nAct}</b><small>/${R.reachable.length} illuminés</small></span>
          <span class="sv-stat lost" id="sv-lost-toggle" title="Afficher les terres englouties"><b>${nLost}</b><small> engloutis</small></span>
          <span class="sv-stat cyan"><b>${frontiers.length}</b><small> frontières</small></span>
        </div>
      </div>
      <div class="sv-hud-right">
        ${gaugeHTML}
        <button class="btn small sv-hud-btn" id="sv-btn-codex" title="Codex">📖 <span class="sv-hide-sm">Codex (${nAct})</span></button>
        <button class="btn small sv-hud-btn" id="sv-btn-rules" title="Règles">❓</button>
        <button class="btn small sv-hud-btn" id="sv-btn-sound" title="Son">${App.save.sound ? '🔊' : '🔇'}</button>
        <button class="btn small sv-hud-btn" id="sv-btn-quit" title="Quitter">✕</button>
      </div>`;

    const ub = $('#sv-use-bonus'); if (ub) ub.onclick = () => this.useConvergenceBonus();
    $('#sv-lost-toggle').onclick = () => { this.showLostPanel = !this.showLostPanel; this.updateSideCards(); };
    $('#sv-btn-codex').onclick = () => this.openCodex();
    $('#sv-btn-rules').onclick = () => App.rules();
    $('#sv-btn-sound').onclick = () => { App.save.sound = !App.save.sound; saveApp(); this.updateHUD(); sfx('select'); };
    $('#sv-btn-quit').onclick = () => {
      document.body.classList.remove('sv-kb-open');
      document.documentElement.style.setProperty('--sv-kb', '0px');
      if (R.status === 'PLAYING') this.saveRun();
      App.go('home');
    };
  },

  updateMapVisuals() {
    const R = this.run;
    const frontiers = new Set(this.getFrontiers());
    const fogOp = R.cfg.fogSilhouettes ? '0.62' : '0.10';

    for (const g of $('#sv-countries').children) {
      const c = g.dataset.code, st = R.states[c];
      let cls = 'sv-country sv-unknown', op = fogOp;
      if (st === 'ACTIVE') {
        const isScout = (R.viewMode === 'TARGET' && c === R.scoutId) || c === R.inspectedId;
        cls = isScout ? 'sv-country sv-active sv-scout' : 'sv-country sv-active';
        op = '1';
      } else if (R.viewMode === 'TARGET' && c === R.targetId) {
        cls = 'sv-country sv-target';
        op = '1';
      } else if (st === 'LOST') {
        const cd = R.lostCountdowns[c];
        cls = cd === 0 ? 'sv-country sv-mystery' : 'sv-country sv-lost';
        op = '1';
      } else if (frontiers.has(c)) {
        cls = 'sv-country sv-mystery';
        op = '1';
      }
      if (g.getAttribute('class') !== cls) g.setAttribute('class', cls);
      if (g.style.opacity !== op) g.style.opacity = op;
    }

    // Liaisons maritimes : visibles uniquement autour des pays illuminés
    for (const line of $$('#sv-sea-links .sv-sea-link')) {
      const [a, b] = (line.dataset.edge || '').split('|');
      const near = R.states[a] === 'ACTIVE' || R.states[b] === 'ACTIVE';
      line.classList.toggle('near', near);
    }

    // Faisceau éclaireur -> cible
    const beam = $('#sv-beam');
    beam.innerHTML = '';
    if (R.viewMode === 'TARGET' && R.targetId && R.scoutId && R.targetId !== R.scoutId) {
      const a = this.centers[R.scoutId], b = this.centers[R.targetId];
      if (a && b && Math.abs(a[0] - b[0]) <= WORLD.w / 2) {
        el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'sv-beam-bg' }, beam);
        el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'sv-beam-line' }, beam);
        el('circle', { cx: b[0], cy: b[1], r: 2.5, class: 'sv-beam-dot' }, beam);
      }
    }

    // Étiquettes des pays illuminés et compteurs des terres englouties
    const labels = $('#sv-labels');
    labels.innerHTML = '';
    for (const code of R.pool) {
      const st = R.states[code], pos = this.centers[code];
      if (!pos) continue;
      if (st === 'ACTIVE') {
        const txt = R.cfg.target === 'capitale' ? BY[code].cap : BY[code].n;
        el('text', { x: pos[0], y: pos[1], class: 'sv-lbl' }, labels).textContent = txt;
      } else if (st === 'LOST') {
        const cd = R.lostCountdowns[code];
        const ready = cd === 0;
        el('circle', { cx: pos[0], cy: pos[1], r: 6, class: 'sv-cd-ring ' + (ready ? 'ready' : '') }, labels);
        el('text', { x: pos[0], y: pos[1], class: 'sv-cd-txt ' + (ready ? 'ready' : '') }, labels).textContent = cd == null ? '∞' : String(cd);
      }
    }
    this.updateLabelsScale();
  },

  updateLabelsScale() {
    const k = this.view.k || 1;
    this.lastScaledK = k;
    const effK = Math.max(0.8, k / (this.baseK() || 1));
    const fs = clamp(9.5 + Math.log2(effK) * 0.9, 8.5, 13) / k;
    const svg = $('#sv-svg');
    if (svg) {
      svg.style.setProperty('--sv-inv-k', (1 / k).toFixed(5));
      svg.style.setProperty('--sv-lbl-fs', `${fs.toFixed(3)}px`);
    }
    const r = (9.5 / k).toFixed(2);
    for (const c of $$('#sv-labels .sv-cd-ring')) c.setAttribute('r', r);
    const br = (4 / k).toFixed(2);
    for (const c of $$('#sv-beam .sv-beam-dot')) c.setAttribute('r', br);
    const mr = (4.2 / k).toFixed(2);
    for (const m of $$('#sv-countries .sv-micro-dot')) m.setAttribute('r', mr);
  },

  updateSideCards() {
    const R = this.run;
    const lostIds = R.pool.filter(c => R.states[c] === 'LOST');
    let h = '';
    if (this.showLostPanel && lostIds.length) {
      h += `<div class="sv-side-card">
        <div class="sv-side-head"><span>🌑 Terres englouties (${lostIds.length})</span><button id="sv-close-lost">×</button></div>
        <div class="sv-lost-list">${lostIds.map(id => {
          const cd = R.lostCountdowns[id];
          return `<button class="sv-lost-row" data-id="${id}"><span>${esc(BY[id].n)}</span><b>${cd == null ? '∞' : cd === 0 ? 'Prêt !' : cd}</b></button>`;
        }).join('')}</div></div>`;
    }
    if (this.lastCard && R.states[this.lastCard] === 'ACTIVE') {
      const c = BY[this.lastCard];
      h += `<div class="sv-side-card sv-flash-card">
        <div class="sv-side-head"><span>✨ Dernier pays illuminé</span><button id="sv-close-flash">×</button></div>
        <div class="sv-flash-body">${flagIMG(c.i, 'flag mini')}<div><b>${esc(c.n)}</b><small>${esc(c.cap)} · ${fmtPop(c.pop)}</small></div></div>
      </div>`;
    }
    $('#sv-side').innerHTML = h;
    const cl = $('#sv-close-lost'); if (cl) cl.onclick = () => { this.showLostPanel = false; this.updateSideCards(); };
    const cf = $('#sv-close-flash'); if (cf) cf.onclick = () => { this.lastCard = null; this.updateSideCards(); };
    $$('#sv-side .sv-lost-row').forEach(b => b.onclick = () => { this.focusCountry(b.dataset.id); this.onCountryClick(b.dataset.id); });
  },

  updateBottomPanel() {
    const R = this.run, host = $('#sv-panel');
    if (R.status !== 'PLAYING' || R.viewMode !== 'TARGET') {
      document.body.classList.remove('sv-kb-open');
    }
    if (R.status !== 'PLAYING') {
      host.innerHTML = `<div class="sv-panel-card sv-row-between">
        <div><b>${R.status === 'VICTORY' ? '🏆 Expédition victorieuse' : '🌑 Expédition terminée'}</b>
        <div class="muted">${R.discoveredCount}/${R.reachable.length} pays illuminés · meilleure série : ${R.bestStreak}</div></div>
        <div class="row"><button class="btn sv-btn-gold" id="sv-p-new">Nouvelle expédition</button><button class="btn sv-btn-dark" id="sv-p-home">Accueil</button></div>
      </div>`;
      $('#sv-p-new').onclick = () => App.go('survive-cfg');
      $('#sv-p-home').onclick = () => App.go('home');
      return;
    }

    if (R.viewMode === 'DISCOVERED' && R.inspectedId) {
      const c = BY[R.inspectedId];
      host.innerHTML = `<div class="sv-panel-card sv-row-between">
        <div class="sv-disc-info">${flagIMG(c.i, 'flag sv-panel-flag')}
          <div><div class="sv-disc-top"><b>${esc(c.n)}</b><span class="sv-pill ok">Illuminé</span></div>
          <small>🏛️ ${esc(c.cap)} · 👥 ${fmtPop(c.pop)} · ⛰️ ${fmtAlt(c.alt)}</small></div>
        </div>
        <button class="btn sv-btn-gold" id="sv-explore-nb">Explorer un voisin →</button>
      </div>`;
      $('#sv-explore-nb').onclick = () => this.selectNextFrontier(true);
      return;
    }

    if (R.viewMode === 'LOCKED_LOST' && R.inspectedId) {
      const cd = R.lostCountdowns[R.inspectedId];
      host.innerHTML = `<div class="sv-panel-card sv-row-between sv-locked">
        <div class="sv-disc-info">
          <div class="sv-cd-badge"><b>${cd == null ? '∞' : cd}</b><small>${cd == null ? 'définitif' : 'restants'}</small></div>
          <div><b>Territoire englouti</b>
          <div class="muted">${cd == null ? 'Ce territoire ne peut plus être reconquis dans cette partie.' : `Découvrez encore ${cd} pays ailleurs pour retenter cette zone.`}</div></div>
        </div>
        <button class="btn sv-btn-dark" id="sv-next-fr">Autre frontière →</button>
      </div>`;
      $('#sv-next-fr').onclick = () => this.selectNextFrontier(false);
      return;
    }

    if (R.viewMode === 'TARGET' && R.targetId) {
      const code = R.targetId, kind = this.kindFor(code), prog = this.ensureProgress(code);
      const scouts = this.activeScoutsFor(code);
      const maxT = R.cfg.maxTries, left = Math.max(1, maxT - prog.failures);
      const flames = Array.from({ length: maxT }, (_, i) => `<span class="sv-flame ${i < maxT - prog.failures ? 'on' : 'off'}">${FLAME_SVG}</span>`).join('');
      const mask = this.buildLetterMask(code, kind, prog);
      const clues = this.revealedCluesList(code, kind, prog);
      const scoutName = BY[R.scoutId] ? BY[R.scoutId].n : 'votre éclaireur';

      let subText = `Essai ${prog.failures + 1}/${maxT} — identifiez ce territoire frontalier`;
      if (kind === 'capitale') subText = `🏛️ Capitale de : ${BY[code].n}`;
      else if (kind === 'drapeau') subText = `🚩 Retrouvez le drapeau de : ${BY[code].n}`;
      else if (prog.failures === maxT - 1 && maxT > 1) subText = `⚠️ Dernier essai avant que ${scoutName} ne s'éteigne !`;
      else if (R.cfg.hintStyle === 'lettres' && prog.failures === 1) subText = `1er échec — ${mask.len} lettres révélées`;
      else if (R.cfg.hintStyle === 'lettres' && prog.failures >= 2) subText = `2e échec — première lettre révélée`;

      let inputHTML = '';
      if (kind === 'drapeau') {
        inputHTML = `<div class="sv-qcm">${(prog.opts || []).map((c, i) => `
          <button type="button" class="sv-opt ${prog.elim.includes(i) ? 'elim' : ''}" data-i="${i}" ${prog.elim.includes(i) ? 'disabled' : ''}>
            ${flagIMG(BY[c].i)}
          </button>`).join('')}</div>
          <div class="sv-qcm-foot"><button type="button" class="btn small sv-btn-dark" id="sv-skip-fr">Autre frontière ⏭</button></div>`;
      } else {
        const ph = kind === 'capitale' ? `Capitale de ${BY[code].n}…` : 'Nom du pays voisin…';
        inputHTML = `<form class="sv-form" id="sv-guess-form" autocomplete="off">
          <input id="sv-guess-in" placeholder="${esc(ph)}" enterkeyhint="go" autocapitalize="words">
          <button class="btn sv-btn-gold" type="submit">Éclairer</button>
          <button class="btn small sv-btn-dark" type="button" id="sv-skip-fr" title="Changer de frontière">⏭</button>
        </form>`;
      }

      host.innerHTML = `<div class="sv-panel-card sv-target-card">
        <div class="sv-target-head">
          <div class="sv-scout-pick">
            <span class="sv-dot-gold"></span> Éclaireur :
            ${scouts.length > 1
              ? `<select id="sv-scout-sel">${scouts.map(s => `<option value="${s}" ${s === R.scoutId ? 'selected' : ''}>${esc(BY[s].n)}</option>`).join('')}</select>`
              : `<b>${esc(scoutName)}</b>`}
            <span class="muted">· ${BY[code].r}</span>
          </div>
          <div class="sv-tries-box">
            <span class="sv-conv-pill">${scouts.length} voisin${scouts.length > 1 ? 's' : ''}</span>
            <span class="sv-flames" title="Essais restants">${flames} <small>${left}/${maxT}</small></span>
            <button type="button" class="sv-min-btn" id="sv-min-panel" title="Voir la carte">✕</button>
          </div>
        </div>
        <div class="sv-mask-box">
          <div class="sv-mask-sub">${esc(subText)}</div>
          <div class="sv-mask-title">${kind === 'drapeau' ? `DRAPEAU : ${esc(BY[code].n.toUpperCase())}` : esc(mask.text)}</div>
          ${mask.masked ? `<span class="sv-len-pill">${mask.len} lettres</span>` : ''}
          ${clues.length ? `<div class="sv-clue-pills">${clues.map(cl => {
            if (cl.key === 'drapeau') return `<span class="sv-clue-pill">${flagIMG(cl.iso, 'flag mini')} Drapeau</span>`;
            if (cl.key === 'forme') return `<span class="sv-clue-pill">🗺️ Silhouette ${shapeSVG(cl.code, 'shape sv-mini-shape')}</span>`;
            return `<span class="sv-clue-pill">${INFOS[cl.key] ? INFOS[cl.key].icon : '💡'} ${esc(cl.txt)}</span>`;
          }).join('')}</div>` : ''}
          ${prog.wrong.length ? `<div class="sv-wrong-row">Ratés : ${prog.wrong.map(w => `<span>${esc(w)}</span>`).join('')}</div>` : ''}
        </div>
        ${inputHTML}
      </div>`;

      const sel = $('#sv-scout-sel');
      if (sel) sel.onchange = e => { R.scoutId = e.target.value; this.saveRun(); this.updateMapVisuals(); };
      const mn = $('#sv-min-panel');
      if (mn) mn.onclick = () => { R.targetId = null; R.viewMode = 'IDLE'; this.saveRun(); this.updateAll(); };
      const sk = $('#sv-skip-fr'); if (sk) sk.onclick = () => this.selectNextFrontier(false);
      const fm = $('#sv-guess-form');
      if (fm) fm.onsubmit = e => { e.preventDefault(); this.submitTextGuess($('#sv-guess-in').value); };
      $$('.sv-qcm .sv-opt').forEach(b => b.onclick = () => this.submitFlagChoice(+b.dataset.i));
      const gi = $('#sv-guess-in');
      if (gi) {
        gi.addEventListener('focus', () => {
          if (matchMedia('(pointer:coarse)').matches || window.innerWidth < 768) {
            document.body.classList.add('sv-kb-open');
            this.centerTargetAboveKeyboard(code);
          }
        });
        gi.addEventListener('blur', () => {
          setTimeout(() => {
            if (!document.activeElement || document.activeElement.id !== 'sv-guess-in') {
              document.body.classList.remove('sv-kb-open');
            }
          }, 120);
        });
        if (window.innerWidth >= 768) gi.focus();
      }
      return;
    }

    host.innerHTML = `<div class="sv-panel-card sv-row-between">
      <div><b>Sélectionnez un pays voisin en pointillés</b>
      <div class="muted">Touchez une frontière bleue sur la carte pour tenter de l'illuminer.</div></div>
      <button class="btn sv-btn-gold" id="sv-next-fr">Cibler un voisin →</button>
    </div>`;
    $('#sv-next-fr').onclick = () => this.selectNextFrontier(false);
  },
};
