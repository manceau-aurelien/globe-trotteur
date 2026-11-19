'use strict';
/* =====================================================================
   MOTEUR — tourne chez l'hôte (ou en solo). Les autres reçoivent une « vue ».
   ===================================================================== */
const COLORS = ['#e4572e', '#2a9d8f', '#e9c46a', '#8338ec', '#ff6fb5', '#3a86ff'];
const LOCATE_KM = 400, LOCATE_MS = 12000, REVEAL_MS = 30000;
// quand plus aucun humain ne cherche, les indices défilent vite… sauf quand une IA trouve
const FAST_MS = 900, SLOW_MS = 2000;

const PERSONAS = {
  gerard: {
    name: 'Gérard', emoji: '🧳', skill: 0.55, tierPow: 1, know: { 1: 0.8, 2: 0.35, 3: 0.1 },
    bio: 'Retraité, il a fait le tour du monde en croisière et se souvient surtout des buffets. Il confond encore la Slovénie et la Slovaquie, et il assume.',
    win: ['Ah ! Celui-là, je l\'ai vu depuis le pont du bateau.', 'Coup de chance ? Non. Coup de génie.', 'Je le savais : c\'était l\'escale avec le buffet de crevettes.', 'Ma femme va être fière de moi.'],
    wrong: ['Ah non, ça, c\'était l\'escale d\'après.', 'Zut, j\'ai confondu avec l\'autre, là.', 'C\'est la faute du mal de mer.'],
    lost: ['On ne m\'a jamais servi ça en croisière.', 'Bon, je retourne au buffet.'],
  },
  nadia: {
    name: 'Nadia', emoji: '✈️', fem: true, skill: 0.85, tierPow: 0.85, know: { 1: 0.95, 2: 0.65, 3: 0.3 },
    bio: 'Hôtesse de l\'air chez une compagnie low-cost. Imbattable sur tout ce qui a un aéroport à moins de 3 h de Beauvais. Au-delà, c\'est flou.',
    win: ['Vol direct, 2 h 40, bagage cabine uniquement.', 'Je l\'ai vu sur le panneau des départs.', 'Facile, j\'ai dormi dans son aéroport.', 'Mesdames et messieurs, nous amorçons notre victoire.'],
    wrong: ['Mince, j\'ai confondu avec la porte B12.', 'Correspondance ratée.', 'Turbulences, veuillez regagner vos sièges.'],
    lost: ['Pas de low-cost là-bas, désolée.', 'Ce pays n\'est pas desservi.'],
  },
  colette: {
    name: 'Colette', emoji: '🌍', fem: true, skill: 1.15, tierPow: 0.45, know: { 1: 1, 2: 0.93, 3: 0.75 },
    bio: 'Passionnée de géographie. Elle range ses épices par ordre de superficie et donne les capitales au Trivial Pursuit avant la fin de la question. Ne la laissez pas choisir le restaurant.',
    win: ['Évidemment.', 'Trop facile. Suivant.', 'Je l\'avais avant l\'indice, j\'ai attendu par politesse.', 'C\'est écrit sur mon pot de cumin.'],
    wrong: ['… Personne n\'a rien vu.', 'Une erreur ? Moi ? Vos données sont fausses.', 'Je testais vos réflexes.'],
    lost: ['Ils ont dû changer de frontières sans me prévenir.', 'Je boycotte ce pays.'],
  },
};
// poids de chaque indice pour l'IA, et difficulté de chaque cible
const AI_W = { nom: 1, capitale: 0.75, drapeau: 0.7, forme: 0.55, voisins: 0.55, sommet: 0.2, population: 0.2, superficie: 0.2 };
const AI_T = { nom: 1, capitale: 0.8, drapeau: 0.85, forme: 0.85, voisins: 0.6, population: 0.7, superficie: 0.65, sommet: 0.6 };
const AI_TIER = { 1: 1.2, 2: 0.7, 3: 0.4 };

function defaultCfg() {
  return { target: 'nom', order: ['forme', 'voisins', 'sommet', 'superficie', 'population', 'drapeau', 'capitale'], delay: 10, len: 60, zone: 'Monde', list: 'onu' };
}
function fixOrder(cfg) {
  const rest = INFO_KEYS.filter(k => k !== cfg.target);
  cfg.order = cfg.order.filter(k => rest.includes(k));
  for (const k of rest) if (!cfg.order.includes(k)) cfg.order.push(k);
  return cfg;
}

function newGame(cfg, players, opts = {}) {
  fixOrder(cfg);
  const pool = opts.deck || poolFor(cfg);
  const G = {
    cfg, mode: opts.mode || 'board', train: opts.train || null,
    players: players.map((p, i) => ({ ...p, color: p.color || COLORS[i % COLORS.length], pos: 0, pts: 0, nFound: 0 })),
    pool, deck: shuffle(pool.slice()), round: 0, phase: 'round', R: null, feed: [], winner: null, seq: 0, startAt: Date.now(), hist: [],
  };
  startRound(G);
  return G;
}
const pl = (G, id) => G.players.find(p => p.id === id);
const active = (G, p) => !p.off;
function feed(G, text, pid, kind) { G.feed.push({ text, pid, kind, n: ++G.seq }); if (G.feed.length > 30) G.feed.shift(); }

function nextCode(G) {
  if (G.train && G.train.pick) return G.train.pick(G);
  if (!G.deck.length) G.deck = shuffle(G.pool.slice());
  return G.deck.pop();
}
function qcmOptions(code) {
  const c = BY[code];
  let same = COUNTRIES.filter(x => x.c !== code && x.r === c.r && SHAPES[x.c]);
  if (c.t === 1) same = same.filter(x => x.t <= 2);
  const opts = shuffle(same).slice(0, 3).map(x => x.c);
  while (opts.length < 3) { const x = pick(COUNTRIES).c; if (x !== code && !opts.includes(x)) opts.push(x); }
  return shuffle([code, ...opts]);
}

function startRound(G) {
  const now = Date.now();
  G.round++;
  const code = nextCode(G);
  G.R = {
    code, n: G.cfg.order.length, shown: 1, phase: 'clues', nextAt: now + G.cfg.delay * 1000, endAt: 0, started: now,
    opts: (G.cfg.target === 'forme' || G.cfg.target === 'drapeau') ? qcmOptions(code) : null,
    found: {}, lock: {}, filled: {}, elim: {}, loc: {}, ready: {}, ai: {}, first: null, moves: null, know: {},
    pass: {}, nextReq: {}, fast: false, locFast: false,
  };
  for (const p of G.players) if (p.kind === 'ai') G.R.know[p.id] = aiKnows(p, code);
  aiOnClue(G);
  G.dirty = true;
}

// ---------------------------------------------------------------- IA
/* Chance qu'une IA reconnaisse le pays grâce à l'indice qui vient de tomber.
   Chaque personnage « connaît » ou non le pays (tiré au début de la manche) :
   s'il ne le connaît pas, il ne trouve que par chance. */
function aiHazard(G, p) {
  const P = PERSONAS[p.persona], R = G.R;
  const known = R.know ? R.know[p.id] : true;
  const k = G.cfg.order[R.shown - 1];
  return clamp(P.skill * AI_W[k] * AI_T[G.cfg.target] * (known ? 1 : 0.08), 0.005, 0.92);
}
function aiKnows(p, code) { const P = PERSONAS[p.persona]; return Math.random() < P.know[BY[code].t]; }
function aiOnClue(G) {
  const R = G.R, now = Date.now(), win = R.fast ? FAST_MS : G.cfg.delay * 1000;
  for (const p of G.players) {
    if (p.kind !== 'ai' || R.found[p.id]) continue;
    const h = aiHazard(G, p);
    if (Math.random() < h) R.ai[p.id] = { at: now + rnd(0.15, 0.8) * win, ok: true };
    else if (Math.random() < (R.fast ? 0.1 : 0.3)) R.ai[p.id] = { at: now + rnd(0.2, 0.8) * win, ok: false };
    else delete R.ai[p.id];
  }
}
function aiRun(G, now) {
  const R = G.R;
  for (const id in R.ai) {
    const a = R.ai[id];
    if (now < a.at) continue;
    delete R.ai[id];
    const p = pl(G, id);
    if (!p || R.found[id]) continue;
    if (a.ok) markFound(G, p);
    else { R.lock[id] = R.shown; feed(G, `${p.name} s'est trompé${PERSONAS[p.persona].fem ? 'e' : ''}.`, id, 'wrong'); if (Math.random() < 0.5) quip(G, p, 'wrong'); }
  }
}
function quip(G, p, kind) { const P = PERSONAS[p.persona]; if (P) feed(G, `${P.emoji} ${p.name} : « ${pick(P[kind])} »`, p.id, 'quip'); }

// ---------------------------------------------------------------- réponses
function markFound(G, p) {
  const R = G.R;
  const pts = R.n + 1 - R.shown;
  const bonus = R.first ? 0 : 1;
  if (!R.first) R.first = p.id;
  R.found[p.id] = { k: R.shown, pts, bonus, t: Date.now() - R.started };
  feed(G, `${p.name} a trouvé à l'indice ${R.shown} : +${pts}${bonus ? ' (+1 premier !)' : ''}`, p.id, 'found');
  if (p.kind === 'ai' && Math.random() < 0.45) quip(G, p, 'win');
  if (R.fast && p.kind === 'ai') R.nextAt = Math.max(R.nextAt, Date.now() + SLOW_MS);   // on ralentit pour voir qui a trouvé
  G.dirty = true;
}
const isDone = (R, p) => !!(R.found[p.id] || R.pass[p.id]);

// « Je passe » : le joueur abandonne ce pays (il garde le rattrapage, sauf en entraînement)
function passTurn(G, pid) {
  const R = G.R, p = pl(G, pid);
  if (!p || G.phase !== 'round' || R.phase !== 'clues' || isDone(R, p)) return;
  R.pass[pid] = true;
  if (G.mode !== 'train') feed(G, `${p.name} passe.`, pid, 'wrong');
  G.dirty = true;
}
// « Indice suivant » : l'indice tombe dès que tous les humains encore en course l'ont demandé
function requestNext(G, pid) {
  const R = G.R, p = pl(G, pid);
  if (!p || G.phase !== 'round' || R.phase !== 'clues' || isDone(R, p) || R.shown >= R.n) return;
  R.nextReq[pid] = true; G.dirty = true;
}
function skipLocate(G, pid) {
  const R = G.R;
  if (R.phase !== 'locate' || R.found[pid] || R.loc[pid]) return;
  R.loc[pid] = { skip: true, ok: false }; G.dirty = true;
}
function nextClue(G, now) {
  const R = G.R;
  R.shown++; R.nextAt = now + (R.fast ? FAST_MS : G.cfg.delay * 1000); R.nextReq = {};
  aiOnClue(G); G.dirty = true;
}

/* Une tentative de réponse. payload = {v: texte} | {i: index QCM}
   Renvoie un retour à afficher au joueur : {ok, msg, kind} */
function answer(G, pid, payload) {
  const R = G.R, p = pl(G, pid), c = BY[R.code], tgt = G.cfg.target;
  if (!p || G.phase !== 'round' || R.phase !== 'clues') return { msg: 'Trop tard pour cette manche.', kind: 'info' };
  if (R.found[pid]) return { msg: 'Vous avez déjà trouvé !', kind: 'info' };
  if (R.pass[pid]) return { msg: 'Vous avez passé ce pays.', kind: 'info' };
  if (R.lock[pid] === R.shown) return { msg: R.shown < R.n ? 'Un essai par indice : attendez le suivant.' : 'Plus d\'essai pour cette manche.', kind: 'info' };
  const lock = msg => { R.lock[pid] = R.shown; G.dirty = true; feed(G, `${p.name} s'est trompé·e.`, pid, 'wrong'); return { ok: false, msg, kind: 'bad', locked: true }; };
  const win = (msg, extra) => { markFound(G, p); return { ok: true, msg, kind: 'good', ...extra }; };

  if (tgt === 'nom' || tgt === 'capitale') {
    const m = matchText(payload.v || '', [c.c], tgt);
    if (m.empty) return { msg: '', kind: 'info' };
    if (m.ok) {
      let msg = 'Bravo !';
      if (m.typo) msg = `Accepté — on écrit « ${m.canon} » (vous avez tapé « ${m.raw.trim()} »).`;
      else if (m.alt) msg = `Accepté — nom courant : « ${m.canon} ».`;
      return win(msg);
    }
    return lock(m.other ? `Non, ce n'est pas ${tgt === 'nom' ? 'le pays' : 'la capitale'} « ${m.other} ».` : 'Raté !');
  }
  if (NUMERIC[tgt]) {
    const v = parseNum(payload.v || '', tgt);
    if (v == null) return { msg: 'Je n\'ai pas compris ce nombre (ex. : 68 millions, 550 000, 4 800).', kind: 'info' };
    const truth = c[NUMERIC[tgt]];
    if (numOk(v, truth)) return win(`Dans la fourchette ! Valeur exacte : ${fmtNumFor(tgt, c)}.`);
    return lock(v > truth ? 'Trop haut !' : 'Trop bas !');
  }
  if (tgt === 'forme' || tgt === 'drapeau') {
    const i = payload.i | 0;
    if (!R.opts || i < 0 || i >= R.opts.length) return { msg: '', kind: 'info' };
    if ((R.elim[pid] || []).includes(i)) return { msg: 'Déjà éliminé.', kind: 'info' };
    if (R.opts[i] === c.c) return win('Bravo !');
    (R.elim[pid] = R.elim[pid] || []).push(i);
    return lock('Raté !');
  }
  if (tgt === 'voisins') {
    const done = R.filled[pid] = R.filled[pid] || [];
    const left = c.nb.filter(b => !done.includes(b));
    const m = matchText(payload.v || '', left, 'nom');
    if (m.empty) return { msg: '', kind: 'info' };
    if (m.ok) {
      done.push(m.code); G.dirty = true;
      const note = m.typo ? ` (on écrit « ${m.canon} »)` : '';
      if (done.length >= c.nb.length) return win(`Tous trouvés !${note}`);
      return { ok: true, partial: true, msg: `✔ ${m.canon}${note} — encore ${c.nb.length - done.length}.`, kind: 'good' };
    }
    const again = matchText(payload.v || '', done, 'nom');
    if (again.ok) return { msg: `« ${again.canon} » est déjà dans la liste.`, kind: 'info' };
    const any = matchText(payload.v || '', COUNTRIES.map(x => x.c), 'nom');
    if (!any.ok && !m.other) return { msg: 'Je ne connais pas ce pays : vérifiez l\'orthographe.', kind: 'info' };
    return lock(`« ${any.canon || m.other} » n'est pas un voisin.`);
  }
  return { msg: '', kind: 'info' };
}

function locate(G, pid, lon, lat) {
  const R = G.R;
  if (R.phase !== 'locate' || R.found[pid] || R.loc[pid]) return null;
  const km = Math.round(distToCountry(R.code, lon, lat));
  R.loc[pid] = { lon, lat, km, ok: km <= LOCATE_KM };
  G.dirty = true;
  return R.loc[pid];
}
function setReady(G, pid) { if (G.R.phase === 'reveal') { G.R.ready[pid] = true; G.dirty = true; } }

// ---------------------------------------------------------------- horloge
function tick(G) {
  if (G.phase !== 'round') return;
  const R = G.R, now = Date.now();
  const players = G.players.filter(p => active(G, p));
  if (G.train && G.train.endAt && now >= G.train.endAt && R.phase !== 'reveal') { endTraining(G); return; }
  if (R.phase === 'clues') {
    aiRun(G, now);
    if (players.every(p => isDone(R, p))) return endClues(G);
    const searching = players.filter(p => p.kind !== 'ai' && !isDone(R, p));
    if (!searching.length && !R.fast) {
      // plus aucun humain ne cherche : accéléré
      R.fast = true; R.nextAt = Math.min(R.nextAt, now + FAST_MS);
      for (const id in R.ai) R.ai[id].at = Math.min(R.ai[id].at, now + rnd(200, 700));
      G.dirty = true;
    } else if (searching.length && R.shown < R.n && searching.every(p => R.nextReq[p.id])) return nextClue(G, now);
    if (now >= R.nextAt) {
      if (R.shown < R.n) nextClue(G, now);
      else endClues(G);
    }
  } else if (R.phase === 'locate') {
    const losers = players.filter(p => !R.found[p.id]);
    if (!R.locFast && losers.every(p => p.kind === 'ai' || R.loc[p.id])) {
      R.locFast = true;
      for (const id in R.ai) R.ai[id].at = Math.min(R.ai[id].at, now + rnd(300, 1000));
    }
    for (const p of losers) if (p.kind === 'ai' && !R.loc[p.id] && R.ai[p.id] && now >= R.ai[p.id].at) {
      const ok = R.ai[p.id].ok, c = BY[R.code];
      const km = ok ? rnd(0, 300) : rnd(500, 3000), ang = rnd(0, 6.28);
      R.loc[p.id] = { lon: c.ll[1] + Math.cos(ang) * km / 111 / Math.max(0.2, Math.cos(c.ll[0] * Math.PI / 180)), lat: clamp(c.ll[0] + Math.sin(ang) * km / 111, -58, 82), km: Math.round(km), ok };
      G.dirty = true;
    }
    if (losers.every(p => R.loc[p.id]) || now >= R.endAt) reveal(G);
  } else if (R.phase === 'reveal') {
    const humans = players.filter(p => p.kind !== 'ai');
    if ((humans.length && humans.every(p => R.ready[p.id])) || now >= R.endAt) nextRound(G);
  }
}
function endClues(G) {
  const R = G.R, now = Date.now();
  const losers = G.players.filter(p => active(G, p) && !R.found[p.id]);
  R.ai = {};
  if (!losers.length) return reveal(G);
  // en entraînement, passer mène directement à la réponse
  if (G.mode === 'train') for (const p of losers) if (R.pass[p.id]) R.loc[p.id] = { skip: true, ok: false };
  if (losers.every(p => R.loc[p.id])) return reveal(G);
  R.phase = 'locate'; R.endAt = now + LOCATE_MS;
  const c = BY[R.code];
  for (const p of losers) if (p.kind === 'ai') {
    const P = PERSONAS[p.persona];
    R.ai[p.id] = { at: now + rnd(2500, 8000), ok: Math.random() < clamp(P.skill * Math.pow(AI_TIER[c.t], P.tierPow) * 0.9, 0.05, 0.9) };
  }
  G.dirty = true;
}
function reveal(G) {
  const R = G.R;
  R.phase = 'reveal'; R.endAt = Date.now() + (G.mode === 'train' ? 600000 : REVEAL_MS); R.ai = {};
  R.moves = {};
  for (const p of G.players) {
    const f = R.found[p.id], l = R.loc[p.id];
    const mv = f ? f.pts + f.bonus : (l && l.ok ? 1 : 0);
    R.moves[p.id] = mv; p.pts += mv; if (f) p.nFound++;
    if (G.mode === 'board') p.pos += mv;
    if (p.kind === 'ai' && !f && !(l && l.ok) && Math.random() < 0.35) quip(G, p, 'lost');
  }
  G.hist.push({ code: R.code, r: Object.fromEntries(G.players.map(p => [p.id, R.found[p.id] ? R.found[p.id].k : 0])) });
  if (G.mode === 'board') {
    const done = G.players.filter(p => p.pos >= G.cfg.len);
    if (done.length) {
      done.sort((a, b) => (b.pos - a.pos) || ((R.found[a.id] ? R.found[a.id].t : 1e9) - (R.found[b.id] ? R.found[b.id].t : 1e9)));
      G.winner = done[0].id;
    }
  }
  G.dirty = true;
}
function nextRound(G) {
  if (G.winner) { G.phase = 'end'; G.dirty = true; return; }
  if (G.train && G.train.rounds && G.round >= G.train.rounds) { endTraining(G); return; }
  startRound(G);
}
function endTraining(G) { G.phase = 'end'; G.dirty = true; }

// ---------------------------------------------------------------- vue publique
function clueData(key, c) {
  switch (key) {
    case 'forme': return { key, code: c.c };
    case 'nom': return { key, txt: c.n };
    case 'capitale': return { key, txt: c.cap };
    case 'population': return { key, txt: fmtPop(c.pop) };
    case 'superficie': return { key, txt: fmtArea(c.km2) };
    case 'sommet': return { key, txt: c.pk ? `${c.pk} — ${fmtAlt(c.alt)}` : fmtAlt(c.alt) };
    case 'drapeau': return { key, iso: c.i };
    case 'voisins': return { key, list: c.nb.map(b => BY[b].n).sort((a, b) => a.localeCompare(b, 'fr')) };
  }
}
function view(G, pid) {
  const R = G.R, c = BY[R.code], now = Date.now();
  const v = {
    v: VERSION, me: pid, phase: G.phase, round: G.round, mode: G.mode, winner: G.winner,
    cfg: G.cfg, train: G.train ? { kind: G.train.kind, rounds: G.train.rounds, endIn: G.train.endAt ? Math.max(0, G.train.endAt - now) : 0 } : null,
    players: G.players.map(p => ({ id: p.id, name: p.name, kind: p.kind, persona: p.persona, color: p.color, pos: p.pos, pts: p.pts, off: !!p.off,
      found: R.found[p.id] ? R.found[p.id].k : 0, locked: R.lock[p.id] === R.shown, loc: !!R.loc[p.id], ready: !!R.ready[p.id],
      nFilled: (R.filled[p.id] || []).length, passed: !!R.pass[p.id], next: !!R.nextReq[p.id] })),
    feed: G.feed.slice(-8),
    R: {
      round: G.round, phase: R.phase, shown: R.shown, n: R.n,
      nextIn: R.phase === 'clues' ? Math.max(0, R.nextAt - now) : 0, endIn: R.endAt ? Math.max(0, R.endAt - now) : 0,
      clues: G.cfg.order.slice(0, R.shown).map(k => clueData(k, c)),
      opts: R.opts ? R.opts.map(x => G.cfg.target === 'drapeau' ? BY[x].i : x) : null,
      slots: G.cfg.target === 'voisins' ? c.nb.length : 0,
      filled: (R.filled[pid] || []).map(b => BY[b].n),
      elim: R.elim[pid] || [],
      mine: R.found[pid] || null, myLoc: R.loc[pid] || null,
      fast: R.fast, passed: !!R.pass[pid], nextReq: !!R.nextReq[pid],
    },
  };
  if (G.phase === 'end') v.hist = G.hist;
  if (R.phase === 'reveal' || G.phase === 'end') {
    v.R.code = R.code;
    v.R.moves = R.moves;
    v.R.res = Object.fromEntries(G.players.map(p => [p.id, { f: R.found[p.id] || null, l: R.loc[p.id] || null }]));
  }
  return v;
}
