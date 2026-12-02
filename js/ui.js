'use strict';
/* =====================================================================
   INTERFACE — écrans, salon, partie, fin. Tout l'affichage de la partie
   se fait à partir d'une « vue » (la même pour l'hôte et les invités).
   ===================================================================== */
const SAVE_KEY = 'globe-trotteur-v1';
function loadSave() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { }
  s.token = s.token || Math.random().toString(36).slice(2) + Date.now().toString(36);
  s.m = s.m || {}; s.rec = s.rec || {};
  s.surviveRec = s.surviveRec || {}; s.surviveCfg = s.surviveCfg || null;
  s.cfg = fixOrder(Object.assign(defaultCfg(), s.cfg || {}));
  if (s.sound == null) s.sound = true;
  return s;
}
function saveApp() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(App.save)); } catch (e) { } }

// ---------------------------------------------------------------- petits outils d'interface
function toast(msg, bad) {
  const host = $('#toasts');
  while (host.children.length >= 2) host.firstChild.remove();
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.textContent = msg;
  host.appendChild(t);
  setTimeout(() => t.classList.add('out'), 3200);
  setTimeout(() => t.remove(), 3800);
}
function modal(html, onBind) {
  $('#modal-box').innerHTML = html + '<button class="btn modal-x" id="modal-x">Fermer</button>';
  $('#modal').classList.remove('hidden');
  $('#modal-x').onclick = closeModal;
  if (onBind) onBind($('#modal-box'));
}
function closeModal() { $('#modal').classList.add('hidden'); }
let AC = null;
function sfx(kind) {
  if (!App.save.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { clue: [[660, 0.06]], good: [[523, 0.09], [784, 0.14]], bad: [[220, 0.18]], join: [[440, 0.08], [660, 0.08]], win: [[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.3]], tick: [[880, 0.03]] }[kind] || [];
    let t = AC.currentTime;
    for (const [f, d] of notes) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = kind === 'bad' ? 'sawtooth' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.9;
    }
  } catch (e) { }
}

// ---------------------------------------------------------------- réglages de partie (salon & entraînement)
function cfgHTML(cfg, edit, showLen) {
  fixOrder(cfg);
  const dis = edit ? '' : 'disabled', n = poolFor(cfg).length, N = cfg.order.length;
  return `
    <h3>1. Que faut-il trouver ?</h3>
    <div class="chips c-target">${INFO_KEYS.map(k => `<button class="chip ${k === cfg.target ? 'on' : ''}" data-v="${k}" ${dis}>${INFOS[k].icon} ${INFOS[k].label}</button>`).join('')}</div>
    ${NUMERIC[cfg.target] ? '<p class="hint">Réponse chiffrée : validée si elle est à ±20 % de la vraie valeur.</p>' : ''}
    ${cfg.target === 'forme' || cfg.target === 'drapeau' ? '<p class="hint">Réponse par choix parmi 4 propositions du même continent.</p>' : ''}
    ${cfg.target === 'voisins' ? '<p class="hint">Il faut citer tous les voisins. Les pays sans frontière terrestre sont écartés.</p>' : ''}
    <h3>2. Dans quel ordre tombent les indices ?</h3>
    <ol class="order">${cfg.order.map((k, i) => `<li><span class="pts">${N - i} pt${N - i > 1 ? 's' : ''}</span><span class="lbl">${INFOS[k].icon} ${INFOS[k].label}</span>
      ${edit ? `<button class="btn tiny" data-up="${i}" ${i ? '' : 'disabled'}>▲</button><button class="btn tiny" data-dn="${i}" ${i < N - 1 ? '' : 'disabled'}>▼</button>` : ''}</li>`).join('')}</ol>
    ${edit ? '<div class="row"><button class="btn small c-hard">Du plus dur au plus facile</button><button class="btn small c-rand">🎲 Au hasard</button></div>' : ''}
    <h3>3. Réglages</h3>
    <label class="range">Un indice toutes les <b class="c-dv">${cfg.delay}</b> secondes
      <input type="range" class="c-delay" min="5" max="15" value="${cfg.delay}" ${dis}></label>
    ${showLen ? `<div class="lbl-row">Longueur du tour du monde</div>
    <div class="chips c-len">${[40, 60, 90].map(v => `<button class="chip ${v === cfg.len ? 'on' : ''}" data-v="${v}" ${dis}>${v === 40 ? 'Court' : v === 60 ? 'Normal' : 'Long'} · ${v} cases</button>`).join('')}</div>` : ''}
    <div class="lbl-row">Zone</div>
    <div class="chips c-zone">${ZONES.map(z => `<button class="chip ${z === cfg.zone ? 'on' : ''}" data-v="${z}" ${dis}>${z}</button>`).join('')}</div>
    <div class="lbl-row">Pays</div>
    <div class="chips c-list">${Object.entries(LISTS).map(([k, v]) => `<button class="chip ${k === cfg.list ? 'on' : ''}" data-v="${k}" title="${v.desc}" ${dis}>${v.label}</button>`).join('')}</div>
    <p class="hint">${n} pays dans cette sélection. ${LISTS[cfg.list].desc}.</p>`;
}
function bindCfg(root, cfg, changed) {
  const q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)];
  qa('.c-target .chip').forEach(b => b.onclick = () => { cfg.target = b.dataset.v; fixOrder(cfg); changed(); });
  qa('.order [data-up]').forEach(b => b.onclick = () => { const i = +b.dataset.up; [cfg.order[i - 1], cfg.order[i]] = [cfg.order[i], cfg.order[i - 1]]; changed(); });
  qa('.order [data-dn]').forEach(b => b.onclick = () => { const i = +b.dataset.dn; [cfg.order[i + 1], cfg.order[i]] = [cfg.order[i], cfg.order[i + 1]]; changed(); });
  const hard = q('.c-hard'); if (hard) hard.onclick = () => { const rank = ['superficie', 'population', 'sommet', 'forme', 'voisins', 'drapeau', 'capitale', 'nom']; cfg.order.sort((a, b) => rank.indexOf(a) - rank.indexOf(b)); changed(); };
  const rd = q('.c-rand'); if (rd) rd.onclick = () => { shuffle(cfg.order); changed(); };
  const dl = q('.c-delay'); if (dl) { dl.oninput = () => { q('.c-dv').textContent = dl.value; }; dl.onchange = () => { cfg.delay = +dl.value; changed(); }; }
  qa('.c-len .chip').forEach(b => b.onclick = () => { cfg.len = +b.dataset.v; changed(); });
  qa('.c-zone .chip').forEach(b => b.onclick = () => { cfg.zone = b.dataset.v; changed(); });
  qa('.c-list .chip').forEach(b => b.onclick = () => { cfg.list = b.dataset.v; changed(); });
}

// ---------------------------------------------------------------- application
const App = {
  save: loadSave(), screen: 'home', lobby: null, G: null, V: null, vAt: 0, myId: null, loop: null,
  panelKey: '', lastShown: 0, lastRound: 0, masteredRound: 0, fbMsg: null, lastFeed: 0, pinned: {},

  go(s) {
    this.screen = s;
    document.body.dataset.screen = s;
    $$('.screen').forEach(x => x.classList.toggle('on', x.id === 's-' + s));
    if (s === 'home') this.renderHome();
    if (s === 'train') this.renderTrain();
    if (s === 'progress') renderProgress();
    if (s === 'survive-cfg') Survive.renderSetup();
    window.scrollTo(0, 0);
  },

  // ------------------------------------------------------------ accueil
  renderHome() {
    $('#h-name').value = this.save.name || '';
    $('#h-sound').textContent = this.save.sound ? '🔊 Son' : '🔇 Son coupé';
    $('#h-news').classList.toggle('unseen', this.save.seenVersion !== APP_VERSION);
    $('#h-ver').textContent = 'v' + APP_VERSION;
  },
  news() {
    modal(`<h2>🆕 Nouveautés</h2>${CHANGELOG.map(c => `<h3>Version ${c.v} <small class="muted">· ${c.date}</small></h3>
      <ul class="news">${c.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`).join('')}`);
    this.save.seenVersion = APP_VERSION; saveApp(); this.renderHome();
  },
  needName() {
    const n = $('#h-name').value.trim();
    if (!n) { toast('Entrez d\'abord votre prénom.', true); $('#h-name').focus(); return false; }
    this.save.name = n.slice(0, 16); saveApp(); return true;
  },

  // ------------------------------------------------------------ salon (hôte ou invité)
  openLobby() {
    if (!this.needName()) return;
    netClose();
    this.G = null; this.myId = 'h';
    this.lobby = { cfg: JSON.parse(JSON.stringify(this.save.cfg)), players: [{ id: 'h', name: this.save.name, kind: 'human' }], host: true };
    this.go('lobby'); this.renderLobby();
  },
  backToLobby() {   // revanche : mêmes joueurs, même config
    const keep = this.G.players.filter(p => !p.off).map(p => ({ id: p.id, name: p.name, kind: p.kind, persona: p.persona, token: p.token }));
    this.stopLoop(); this.G = null;
    this.lobby = { cfg: this.lobby.cfg, players: keep, host: true };
    this.go('lobby'); this.renderLobby(); hostBroadcast();
  },
  renderLobby() {
    const L = this.lobby, host = L.host, cfg = L.cfg;
    fixOrder(cfg);
    $('#l-title').textContent = host ? 'Nouvelle partie' : 'Salon de ' + (L.players[0] ? L.players[0].name : 'l\'hôte');
    $('#l-cfg').innerHTML = cfgHTML(cfg, host, true);
    if (host) bindCfg($('#l-cfg'), cfg, () => { this.save.cfg = JSON.parse(JSON.stringify(cfg)); saveApp(); this.renderLobby(); hostBroadcast(); });

    // joueurs
    const ais = Object.entries(PERSONAS);
    $('#l-players').innerHTML = `
      <h3>Joueurs (${L.players.length}/${MAX_PLAYERS})</h3>
      <ul class="plist">${L.players.map((p, i) => `<li><span class="dot" style="background:${COLORS[i % COLORS.length]}"></span>
        ${p.kind === 'ai' ? PERSONAS[p.persona].emoji + ' ' : p.kind === 'remote' ? '🌐 ' : '🙂 '}<b>${esc(p.name)}</b>
        ${p.id === this.myId ? '<span class="tag">vous</span>' : ''}${i === 0 ? '<span class="tag">hôte</span>' : ''}
        ${host && p.kind === 'ai' ? `<button class="btn tiny" data-rm="${p.id}">Retirer</button>` : ''}</li>`).join('')}</ul>
      ${host ? `<h3>Ajouter un adversaire</h3>
      <div class="ais">${ais.map(([k, P]) => {
        const inn = L.players.some(p => p.persona === k);
        return `<div class="ai-card ${inn ? 'in' : ''}"><div class="ai-h">${P.emoji} <b>${P.name}</b></div><p>${P.bio}</p>
          <button class="btn small ${inn ? '' : 'primary'}" data-ai="${k}" ${inn ? 'disabled' : ''}>${inn ? 'Dans la partie' : 'Inviter ' + P.name}</button></div>`;
      }).join('')}</div>
      <h3>Jouer en ligne</h3>
      ${NET.mode === 'host' && NET.code ? `<div class="code-box">Code de la partie : <b id="l-code">${NET.code}</b>
          <button class="btn small" id="l-copy">Copier</button></div>
          <p class="hint">Vos amis ouvrent Globe-Trotteur, tapent ce code et appuient sur « Rejoindre ».</p>`
        : `<button class="btn" id="l-online" ${netAvailable() ? '' : 'disabled'}>🌐 Ouvrir la partie en ligne</button>
          ${netAvailable() ? '' : '<p class="hint">Jeu en ligne indisponible (pas de connexion internet ?).</p>'}`}` : `<p class="hint">L'hôte règle la partie. Elle commencera quand il la lancera.</p>`}`;
    $$('#l-players [data-ai]').forEach(b => b.onclick = () => {
      if (L.players.length >= MAX_PLAYERS) return toast('6 joueurs maximum.', true);
      const P = PERSONAS[b.dataset.ai];
      L.players.push({ id: 'ai-' + b.dataset.ai, name: P.name, kind: 'ai', persona: b.dataset.ai });
      this.renderLobby(); hostBroadcast();
    });
    $$('#l-players [data-rm]').forEach(b => b.onclick = () => { L.players = L.players.filter(p => p.id !== b.dataset.rm); this.renderLobby(); hostBroadcast(); });
    const on = $('#l-online');
    if (on) on.onclick = () => {
      on.disabled = true; on.textContent = 'Connexion…';
      netHost(() => { this.renderLobby(); sfx('join'); }, msg => { toast(msg, true); netClose(); this.renderLobby(); });
    };
    const cp = $('#l-copy');
    if (cp) cp.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(NET.code).then(() => toast('Code copié !')); };
    $('#l-start').classList.toggle('hidden', !host);
    $('#l-status').textContent = host ? (L.players.length < 2 ? 'Ajoutez au moins un adversaire (IA ou ami en ligne).' : '') : 'En attente du lancement…';
  },
  netChanged() { if (this.G) { this.G.dirty = true; } else if (this.screen === 'lobby') { this.renderLobby(); hostBroadcast(); } },

  // ------------------------------------------------------------ côté invité
  join() {
    if (!this.needName()) return;
    const code = $('#h-code').value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) { toast('Le code fait 4 lettres.', true); return; }
    if (!netAvailable()) { toast('Jeu en ligne indisponible (pas de connexion ?).', true); return; }
    $('#h-join').disabled = true; $('#h-join').textContent = 'Connexion…';
    netJoin(code, this.save.name, msg => { toast(msg, true); $('#h-join').disabled = false; $('#h-join').textContent = '🔗 Rejoindre'; });
  },
  guestWelcome() {
    $('#h-join').disabled = false; $('#h-join').textContent = '🔗 Rejoindre';
    this.myId = NET.pid; this.G = null; sfx('join');
  },
  guestLobby(m) {
    this.stopLoop();
    this.lobby = { cfg: m.cfg, players: m.players, host: false };
    if (this.screen !== 'lobby') this.go('lobby');
    this.renderLobby();
  },
  guestView(v) {
    if (this.screen !== 'game' && v.phase !== 'end') this.enterGame(v);
    this.V = v; this.vAt = Date.now();
    if (!this.loop) this.startLoop();
    if (v.phase === 'end') this.showEnd(v);
  },
  guestLost() {
    if (this.screen === 'end') return;
    toast('Connexion avec l\'hôte perdue.', true);
    this.stopLoop(); this.go('home');
  },

  // ------------------------------------------------------------ lancement
  startFromLobby() {
    const L = this.lobby;
    if (L.players.length < 2) return toast('Ajoutez au moins un adversaire.', true);
    if (!poolFor(L.cfg).length) return toast('Aucun pays ne correspond à ces filtres.', true);
    this.startLocalGame(JSON.parse(JSON.stringify(L.cfg)), L.players, { mode: 'board' });
  },
  startLocalGame(cfg, players, opts) {
    this.myId = players[0].id;
    this.G = newGame(cfg, players, opts);
    this.enterGame(view(this.G, this.myId));
    this.startLoop();
  },
  enterGame(v) {
    this.go('game');
    const train = v.mode === 'train';
    $('#s-game').classList.toggle('train', train);
    this.pinned = {}; this.panelKey = ''; this.lastShown = 0; this.lastRound = 0; this.lastFeed = 0; this.fbMsg = null;
    $('#g-feed').innerHTML = '';
    if (!train) { Board.init($('#board')); Board.setRoute(v.cfg.len); }
  },
  startLoop() {
    this.stopLoop();
    let bc = 0;
    this.loop = setInterval(() => {
      const G = this.G;
      if (G && NET.mode !== 'guest') {
        tick(G);
        bc++;
        if (G.dirty || bc % 5 === 0) {
          this.V = view(G, this.myId); this.vAt = Date.now();
          if (NET.mode === 'host') hostBroadcast();
          G.dirty = false;
          if (G.phase === 'end') { this.render(this.V); this.showEnd(this.V); this.stopLoop(); return; }
        }
      }
      if (this.V && this.screen === 'game') this.render(this.V);
    }, 100);
  },
  stopLoop() { clearInterval(this.loop); this.loop = null; },
  quit() {
    if (!confirm('Quitter la partie ?')) return;
    this.stopLoop(); Board.cancelLocate();
    if (NET.mode !== 'off') netClose();
    this.G = null; this.V = null; this.go('home');
  },

  // ------------------------------------------------------------ envoi des actions
  act(kind, payload) {
    if (NET.mode === 'guest') {
      if (kind === 'ans') guestSend({ t: 'ans', p: payload });
      if (kind === 'loc') guestSend({ t: 'loc', lon: payload.lon, lat: payload.lat });
      if (kind === 'ready' || kind === 'pass' || kind === 'next' || kind === 'skiploc') guestSend({ t: kind });
      return;
    }
    const G = this.G; if (!G) return;
    if (kind === 'ans') this.feedback(answer(G, this.myId, payload));
    if (kind === 'loc') { const r = locate(G, this.myId, payload.lon, payload.lat); if (r) this.locFeedback(r); }
    if (kind === 'ready') setReady(G, this.myId);
    if (kind === 'pass') passTurn(G, this.myId);
    if (kind === 'next') requestNext(G, this.myId);
    if (kind === 'skiploc') skipLocate(G, this.myId);
  },
  feedback(fb) {
    if (!fb || !fb.msg) return;
    this.fbMsg = fb;
    sfx(fb.kind === 'good' ? 'good' : fb.kind === 'bad' ? 'bad' : 'tick');
    const box = $('#g-fb');
    if (box) { box.className = 'fb ' + fb.kind; box.textContent = fb.msg; }
    const inp = $('#g-in');
    if (inp && (fb.ok || fb.locked)) inp.value = '';
    if (inp && !fb.locked) inp.focus();
  },
  locFeedback(r) { toast(r.ok ? `📍 Bien vu ! À ${r.km} km : +1 case.` : `📍 Raté : à ${fmtInt(r.km)} km.`, !r.ok); sfx(r.ok ? 'good' : 'bad'); },

  // ------------------------------------------------------------ rendu de la partie
  render(v) {
    const R = v.R, me = v.players.find(p => p.id === v.me) || {};
    const train = v.mode === 'train';
    const age = Date.now() - this.vAt;
    // bandeau des joueurs
    $('#g-top').innerHTML = train ? this.trainTop(v, age) : v.players.map(p => {
      const st = p.off ? '💤' : R.phase === 'reveal' ? (p.ready || p.kind === 'ai' ? '✓' : '…') : p.found ? `✔${p.found}` : p.loc ? '📍' : p.passed ? '⏭' : p.locked ? '🔒' : p.next ? '▶' : '';
      return `<div class="pchip ${p.id === v.me ? 'me' : ''}"><span class="dot" style="background:${p.color}"></span>${esc(p.name)}<span class="pos">${Math.min(p.pos, v.cfg.len)}/${v.cfg.len}</span><span class="st">${st}</span></div>`;
    }).join('');
    // plateau
    if (!train) {
      $('#s-game').classList.toggle('clues', R.phase === 'clues');
      Board.pawns(v.players);
      if (R.phase === 'reveal' && R.code && !this.pinned[v.round]) {
        this.pinned[v.round] = true;
        const anyOk = Object.values(R.res).some(r => r.f);
        Board.addPin(R.code, anyOk); Board.highlight(R.code);
        Board.showLocs(v.players.filter(p => R.res[p.id] && R.res[p.id].l).map(p => ({ ...R.res[p.id].l, color: p.color })));
      }
      if (R.phase === 'clues' && this.lastRound !== v.round) { Board.highlight(null); Board.showLocs([]); }
      const canLoc = R.phase === 'locate' && !R.mine && !R.myLoc;
      $('#g-loctip').classList.toggle('hidden', !canLoc);
      if (canLoc) {
        $('#g-loctip').textContent = '📍 Situez-le ! Touchez la carte là où se trouve ce pays (1 case si à moins de 400 km).';
        if (!Board.onLocate) Board.askLocate((lon, lat) => this.act('loc', { lon, lat }));
      } else Board.cancelLocate();
    } else if (R.phase === 'locate' && !R.mine && !R.myLoc) {
      // en entraînement, pas de plateau : on montre une carte pour se situer
      if (!$('#t-locmap')) { $('#g-body').insertAdjacentHTML('beforeend', '<div id="t-locmap" class="t-locmap"></div>'); Board.init($('#t-locmap')); Board.len = -1; }
      if (!Board.onLocate) Board.askLocate((lon, lat) => this.act('loc', { lon, lat }));
    }
    // minuteur
    const tot = R.phase === 'clues' ? (R.fast ? SLOW_MS : v.cfg.delay * 1000) : R.phase === 'locate' ? LOCATE_MS : REVEAL_MS;
    const left = Math.max(0, (R.phase === 'clues' ? R.nextIn : R.endIn) - age);
    $('#g-timer').style.width = (R.phase === 'reveal' && train ? 0 : clamp(left / tot, 0, 1) * 100) + '%';
    $('#g-timer').className = R.phase === 'clues' && R.shown >= R.n ? 'last' : R.phase;
    // panneau : on ne le reconstruit que si quelque chose d'important change (sinon on perdrait la saisie)
    const nReq = v.players.filter(p => p.next).length;
    const key = [v.round, R.phase, R.shown, !!R.mine, me.locked, R.filled.length, R.elim.length, !!R.myLoc, me.ready, v.phase, R.passed, R.nextReq, nReq, R.fast].join('|');
    if (key !== this.panelKey) {
      if (this.lastShown !== R.shown && R.phase === 'clues' && R.shown > 1) sfx(R.fast ? 'tick' : 'clue');
      const sameRound = this.lastRound === v.round;
      if (!sameRound) this.fbMsg = null;
      this.panelKey = key; this.lastShown = R.shown; this.lastRound = v.round;
      this.renderPanel(v, me, sameRound);
    }
    this.renderHeads(v);
    const tl = $('#g-tleft'); if (tl) tl.textContent = Math.ceil(left / 1000);
    this.renderFeed(v);
    // maîtrise : on retient le résultat de chaque pays joué
    if (R.phase === 'reveal' && R.code && this.masteredRound !== v.round + '|' + R.code) {
      this.masteredRound = v.round + '|' + R.code;
      const r = R.res[v.me];
      if (r) recordResult(v.cfg.target, R.code, r.f ? r.f.pts / R.n : (r.l && r.l.ok ? 0.05 : 0));
    }
  },
  trainTop(v, age) {
    const me = v.players[0], T = v.train;
    const extra = T.kind === 'chrono' ? `⏱️ ${Math.ceil(Math.max(0, T.endIn - age) / 1000)} s` : T.rounds ? `Pays ${Math.min(v.round, T.rounds)}/${T.rounds}` : `Pays n° ${v.round}`;
    return `<div class="pchip me">${TRAIN_MODES[T.kind].icon} ${TRAIN_MODES[T.kind].label}</div><div class="pchip">${extra}</div><div class="pchip">Score : <b>${me.pts}</b></div>`;
  },
  renderFeed(v) {
    const f = v.feed.filter(x => x.n > this.lastFeed);
    if (!f.length) return;
    this.lastFeed = f[f.length - 1].n;
    const box = $('#g-feed');
    for (const x of f) {
      const p = v.players.find(q => q.id === x.pid);
      const d = document.createElement('div');
      d.className = 'fi ' + (x.kind || '');
      if (p) d.style.borderColor = p.color;
      d.textContent = x.text;
      box.prepend(d);
      setTimeout(() => d.classList.add('old'), 9000);
    }
    while (box.children.length > 6) box.lastChild.remove();
    if (f.some(x => x.kind === 'found' && x.pid !== v.me)) sfx('tick');
  },

  // petite tête de chaque joueur à côté de l'indice où il a trouvé
  renderHeads(v) {
    this.headsSeen = this.headsSeen || {};
    for (const p of v.players) {
      if (!p.found) continue;
      const row = $(`#g-body .clue[data-n="${p.found}"] .who`);
      if (!row || row.querySelector(`[data-p="${p.id}"]`)) continue;
      const k = v.round + '|' + p.id, fresh = !this.headsSeen[k];
      this.headsSeen[k] = true;
      row.insertAdjacentHTML('beforeend', `<span class="head ${fresh ? 'pop' : ''}" data-p="${p.id}" style="background:${p.color}" title="${esc(p.name)}">${esc((p.name || '?')[0].toUpperCase())}</span>`);
      if (fresh && p.id !== v.me) { const c = row.closest('.clue'); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }
    }
  },

  renderPanel(v, me, sameRound) {
    const R = v.R, tgt = v.cfg.target, I = INFOS[tgt];
    const head = $('#g-head'), body = $('#g-body');
    const old = $('#g-in'), keep = old && sameRound ? { v: old.value, f: document.activeElement === old } : null;
    Board.cancelLocate();
    if (R.phase === 'reveal') {
      head.innerHTML = ''; body.innerHTML = this.revealHTML(v); this.bindReveal(v);
      if (v.mode === 'train') {   // pas de plateau : une petite carte pour situer le pays
        $('.fiche dl').insertAdjacentHTML('afterend', '<div id="t-revmap" class="t-locmap"></div>');
        Board.init($('#t-revmap')); Board.highlight(R.code);
        const l = R.res[v.me] && R.res[v.me].l; if (l) Board.showLocs([{ ...l, color: v.players[0].color }]);
      }
      return;
    }
    head.innerHTML = `<div class="q-head"><span class="rnd">Manche ${v.round}</span><span class="q">${I.icon} ${I.ask}</span>
      <span class="clk">${R.phase === 'clues' ? `indice ${R.shown}/${R.n} · <b id="g-tleft"></b> s` : `<b id="g-tleft"></b> s`}</span></div>`;
    let h = '<div class="clues">';
    // le dernier indice tombé en haut, juste sous la zone de réponse
    R.clues.map((c, i) => this.clueHTML(c, i + 1, i === R.shown - 1 && R.phase === 'clues')).reverse().forEach(x => { h += x; });
    for (let i = R.shown; i < R.n; i++) h += `<div class="clue hidden-clue"><span class="cn">${i + 1}</span><span class="ck">${INFOS[v.cfg.order[i]].icon} ${INFOS[v.cfg.order[i]].label}</span><span class="cv">?</span></div>`;
    h += '</div>';
    let a = '';
    const waitTxt = R.fast ? '⏩ Les autres finissent en accéléré…' : 'On attend les autres…';
    if (R.phase === 'clues') {
      if (R.mine) a = `<div class="done">✔ Trouvé à l'indice ${R.mine.k} : +${R.mine.pts}${R.mine.bonus ? ' +1 (premier !)' : ''}<br><small>${waitTxt}</small></div>
        <div class="fb good" id="g-fb">${this.fbMsg && this.fbMsg.ok && this.fbMsg.msg !== 'Bravo !' ? esc(this.fbMsg.msg) : ''}</div>`;
      else if (R.passed) a = `<div class="done passed">⏭ Vous avez passé.<br><small>${waitTxt}${v.mode === 'train' ? '' : ' Le rattrapage sur la carte reste possible.'}</small></div>`;
      else a = this.answerHTML(v, me);
    } else if (R.phase === 'locate') {
      a = R.mine ? '<div class="done">✔ Vous avez trouvé. Les autres essaient de situer le pays…</div>'
        : R.myLoc ? `<div class="done">${R.myLoc.skip ? '⏭ Rattrapage passé.' : '📍 Clic enregistré.'} Réponse dans un instant…</div>`
        : `<div class="locate-ask">📍 <b>Rattrapage : situez-le !</b><br>Touchez la carte là où se trouve ce pays. À moins de 400 km : +1 case.
            <div class="act-row"><button class="btn small" id="g-skiploc">⏭ Passer <kbd>Échap</kbd></button></div></div>`;
    }
    body.innerHTML = a + h;
    this.bindAnswer(v);
    const ni = $('#g-in');
    if (keep && ni && !ni.disabled) { ni.value = keep.v; if (keep.f) ni.focus(); }
    const sk = $('#g-skiploc'); if (sk) sk.onclick = () => this.act('skiploc');
    if (v.mode === 'train' && R.phase === 'locate' && !R.mine && !R.myLoc) { body.insertAdjacentHTML('afterbegin', '<div id="t-locmap" class="t-locmap"></div>'); Board.init($('#t-locmap')); Board.askLocate((lon, lat) => this.act('loc', { lon, lat })); }
  },
  clueHTML(c, n, fresh) {
    const I = INFOS[c.key];
    let val = '';
    if (c.key === 'forme') val = shapeSVG(c.code, 'shape clue-shape');
    else if (c.key === 'drapeau') val = flagIMG(c.iso, 'flag clue-flag');
    else if (c.key === 'voisins') val = c.list.length ? `<div class="nb-list">${c.list.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : '<i>Aucun pays frontalier</i>';
    else val = esc(c.txt);
    return `<div class="clue ${fresh ? 'fresh' : ''} k-${c.key}" data-n="${n}"><span class="cn">${n}</span><span class="ck">${I.icon} ${I.label}</span><span class="cv">${val}</span><span class="who"></span></div>`;
  },
  // boutons « Indice suivant » et « Je passe »
  actHTML(v) {
    const R = v.R, last = R.shown >= R.n;
    const searching = v.players.filter(p => p.kind !== 'ai' && !p.off && !p.found && !p.passed);
    const asked = searching.filter(p => p.next).length;
    const nextLbl = last ? '▶ Dernier indice' : R.nextReq ? `⏳ Attente des autres (${asked}/${searching.length})` : '▶ Indice suivant';
    const kb = matchMedia('(pointer:fine)').matches;
    return `<div class="act-row">
      <button class="btn small" id="g-next" ${last || R.nextReq ? 'disabled' : ''}>${nextLbl}${kb && !last && !R.nextReq ? ' <kbd>→</kbd>' : ''}</button>
      <button class="btn small" id="g-pass">⏭ Je passe${kb ? ' <kbd>Échap</kbd>' : ''}</button></div>`;
  },
  answerHTML(v, me) {
    return this.answerCore(v, me) + this.actHTML(v);
  },
  answerCore(v, me) {
    const R = v.R, tgt = v.cfg.target, locked = me.locked;
    const lockMsg = locked ? `<div class="fb bad">🔒 ${R.shown < R.n ? 'Raté : prochain essai à l\'indice suivant.' : 'Plus d\'essai pour cette manche.'}</div>` : '';
    const fb = this.fbMsg && !locked ? `<div class="fb ${this.fbMsg.kind}" id="g-fb">${esc(this.fbMsg.msg)}</div>` : `<div class="fb" id="g-fb"></div>`;
    if (tgt === 'forme' || tgt === 'drapeau') {
      return `<div class="qcm ${tgt}">${R.opts.map((o, i) => `<button class="opt ${R.elim.includes(i) ? 'elim' : ''}" data-i="${i}" ${locked || R.elim.includes(i) ? 'disabled' : ''}>
        ${tgt === 'forme' ? shapeSVG(o, 'shape') : flagIMG(o)}</button>`).join('')}</div>${lockMsg}${fb}`;
    }
    const ph = { nom: 'Nom du pays', capitale: 'Nom de la capitale', population: 'ex. : 12 millions', superficie: 'ex. : 450 000 km²', sommet: 'Altitude en mètres', voisins: 'Un pays voisin, puis Entrée' }[tgt];
    let slots = '';
    if (tgt === 'voisins') {
      slots = `<div class="slots"><div class="slots-h">${R.filled.length}/${R.slots} voisins</div><div class="slots-list">${Array.from({ length: R.slots }, (_, i) =>
        `<div class="slot ${R.filled[i] ? 'ok' : ''}">${R.filled[i] ? '✔ ' + esc(R.filled[i]) : (i + 1) + '. ?'}</div>`).join('')}</div></div>`;
    }
    return `${slots}<form class="ans" id="g-form" autocomplete="off"><input id="g-in" placeholder="${ph}" ${locked ? 'disabled' : ''} ${NUMERIC[tgt] ? 'inputmode="text"' : ''} enterkeyhint="send">
      <button class="btn primary" ${locked ? 'disabled' : ''}>OK</button></form>${NUMERIC[tgt] ? '<div class="hint">Fourchette acceptée : ±20 %</div>' : ''}${lockMsg}${fb}`;
  },
  bindAnswer() {
    const f = $('#g-form');
    if (f) {
      f.onsubmit = e => { e.preventDefault(); const v = $('#g-in').value; if (v.trim()) this.act('ans', { v }); };
      const inp = $('#g-in'); if (inp && !inp.disabled && !matchMedia('(pointer:coarse)').matches) inp.focus();
    }
    $$('.qcm .opt').forEach(b => b.onclick = () => this.act('ans', { i: +b.dataset.i }));
    const nx = $('#g-next'); if (nx) nx.onclick = () => this.act('next');
    const ps = $('#g-pass'); if (ps) ps.onclick = () => this.act('pass');
  },
  revealHTML(v) {
    const R = v.R, c = BY[R.code];
    const rows = v.players.slice().sort((a, b) => (R.moves[b.id] || 0) - (R.moves[a.id] || 0)).map(p => {
      const r = R.res[p.id] || {};
      const how = r.f ? `trouvé à l'indice ${r.f.k}${r.f.bonus ? ' · premier !' : ''}` : r.l && !r.l.skip ? (r.l.ok ? `situé à ${fmtInt(r.l.km)} km` : `raté (à ${fmtInt(r.l.km)} km)`) : p.passed || (r.l && r.l.skip) ? 'a passé' : 'pas trouvé';
      return `<li><span class="dot" style="background:${p.color}"></span><b>${esc(p.name)}</b><span class="how">${how}</span><span class="mv">${R.moves[p.id] ? '+' + R.moves[p.id] : '0'}</span></li>`;
    }).join('');
    const me = v.players.find(p => p.id === v.me);
    return `<div class="fiche">
      <div class="fiche-top">${flagIMG(c.i, 'flag fiche-flag')}<div><h2>${esc(c.n)}</h2><div class="muted">${c.r}${c.t === 3 ? ' · territoire' : ''}</div></div>${shapeSVG(c.c, 'shape fiche-shape')}</div>
      <dl>
        <dt>🏛️ Capitale</dt><dd>${esc(c.cap)}</dd>
        <dt>👥 Population</dt><dd>${fmtPop(c.pop)}</dd>
        <dt>📐 Superficie</dt><dd>${fmtArea(c.km2)}</dd>
        <dt>⛰️ Point culminant</dt><dd>${c.pk ? esc(c.pk) + ' — ' : ''}${fmtAlt(c.alt)}</dd>
        <dt>🧭 Voisins</dt><dd>${c.nb.length ? c.nb.map(b => esc(BY[b].n)).sort((a, b) => a.localeCompare(b, 'fr')).join(', ') : 'aucun'}</dd>
      </dl>
      <ul class="results">${rows}</ul>
      ${me && me.kind !== 'ai' ? `<button class="btn big primary" id="g-ready" ${me.ready ? 'disabled' : ''}>${me.ready ? 'On attend les autres…' : v.mode === 'train' ? 'Suivant →' : 'Prêt pour la suite →'}</button>` : ''}
      ${v.mode !== 'train' ? '<div class="hint">Suite automatique dans <b id="g-tleft"></b> s</div>' : ''}
    </div>`;
  },
  bindReveal() { const b = $('#g-ready'); if (b) b.onclick = () => { b.disabled = true; this.act('ready'); }; },

  // ------------------------------------------------------------ fin de partie
  showEnd(v) {
    if (this.screen === 'end') return;
    Board.cancelLocate();
    const train = v.mode === 'train';
    let h;
    if (train) {
      const me = v.players[0], key = recKey(v.train.kind, v.cfg);
      const old = this.save.rec[key] || 0;
      const isRec = (v.train.kind === 'session' || v.train.kind === 'chrono') && me.pts > old;
      if (isRec) { this.save.rec[key] = me.pts; saveApp(); }
      h = `<h1>${TRAIN_MODES[v.train.kind].icon} Fin de l'entraînement</h1>
        <div class="big-score">${me.pts} pts</div>
        <p>${me.nFound !== undefined ? '' : ''}${v.round} pays joués.</p>
        ${isRec ? '<p class="rec">🏆 Nouveau record !</p>' : old ? `<p class="muted">Record : ${old} pts</p>` : ''}
        ${this.recapHTML(v)}
        <div class="row center"><button class="btn big primary" id="e-again">Recommencer</button><button class="btn big" id="e-prog">📈 Mes progrès</button><button class="btn big" id="e-home">Accueil</button></div>`;
    } else {
      const rank = v.players.slice().sort((a, b) => b.pos - a.pos || (a.id === v.winner ? -1 : b.id === v.winner ? 1 : 0));
      const w = v.players.find(p => p.id === v.winner) || rank[0];
      const P = w.kind === 'ai' ? PERSONAS[w.persona] : null;
      h = `<h1>🏁 ${esc(w.name)} a bouclé le tour du monde !</h1>
        ${P ? `<p class="quip">${P.emoji} « ${esc(pick(P.win))} »</p>` : w.id === v.me ? '<p class="quip">Bravo, globe-trotteur !</p>' : ''}
        <ol class="podium">${rank.map((p, i) => `<li><span class="medal">${['🥇', '🥈', '🥉'][i] || i + 1 + '.'}</span><span class="dot" style="background:${p.color}"></span><b>${esc(p.name)}</b><span class="mv">${Math.min(p.pos, v.cfg.len)}/${v.cfg.len}</span></li>`).join('')}</ol>
        ${this.recapHTML(v)}
        <div class="row center">${NET.mode !== 'guest' ? '<button class="btn big primary" id="e-again">Revanche</button>' : '<span class="muted">L\'hôte peut relancer une revanche.</span>'}<button class="btn big" id="e-home">Accueil</button></div>`;
    }
    $('#e-body').innerHTML = h;
    this.go('end'); sfx('win');
    $('#e-home').onclick = () => { netClose(); this.G = null; this.V = null; this.go('home'); };
    const again = $('#e-again');
    if (again && train && v.train.kind === 'rates') again.classList.add('hidden');   // « Réviser les ratés » fait office de recommencer
    if (again) again.onclick = () => train ? startTraining(v.train.kind, v.cfg) : this.backToLobby();
    const pr = $('#e-prog'); if (pr) pr.onclick = () => { App.progTarget = v.cfg.target; this.go('progress'); };
    const rv = $('#e-rev'); if (rv) rv.onclick = () => { netClose(); startTraining('rates', v.cfg, this.missed); };
  },
  // récapitulatif : tous les pays joués, et ce que j'en ai fait
  recapHTML(v) {
    const H = v.hist || [];
    if (!H.length) return '';
    this.missed = H.filter(h => !h.r[v.me]).map(h => h.code);
    return `<h3>📋 Récapitulatif</h3><ul class="recap">${H.map(h => {
      const k = h.r[v.me], c = BY[h.code];
      return `<li class="${k ? 'ok' : 'ko'}">${flagIMG(c.i, 'flag mini')}<span>${esc(c.n)}</span><b>${k ? `✔ indice ${k}` : '✘'}</b></li>`;
    }).join('')}</ul>
      ${this.missed.length ? `<button class="btn primary" id="e-rev">🔁 Réviser ${this.missed.length > 1 ? `les ${this.missed.length} pays ratés` : 'le pays raté'}</button>` : '<p class="rec">Aucun pays raté, chapeau !</p>'}`;
  },

  // ------------------------------------------------------------ entraînement
  renderTrain() {
    const cfg = this.trainCfg = this.trainCfg || JSON.parse(JSON.stringify(this.save.cfg));
    const mode = this.trainMode = this.trainMode || 'session';
    $('#t-modes').innerHTML = `<h3>Mode</h3><div class="modes">${Object.entries(TRAIN_MODES).filter(([, m]) => !m.hidden).map(([k, m]) => {
      const r = this.save.rec[recKey(k, cfg)];
      return `<button class="mode ${k === mode ? 'on' : ''}" data-m="${k}"><b>${m.icon} ${m.label}</b><span>${m.desc}</span>${r ? `<em>Record : ${r} pts</em>` : ''}</button>`;
    }).join('')}</div>
      <button class="btn big primary" id="t-go">C'est parti !</button>`;
    $('#t-cfg').innerHTML = cfgHTML(cfg, true, false);
    bindCfg($('#t-cfg'), cfg, () => this.renderTrain());
    $$('#t-modes .mode').forEach(b => b.onclick = () => { this.trainMode = b.dataset.m; this.renderTrain(); });
    $('#t-go').onclick = () => { this.needNameSoft(); this.save.cfg = JSON.parse(JSON.stringify(cfg)); saveApp(); startTraining(this.trainMode, cfg); };
  },
  needNameSoft() { if (!this.save.name) { this.save.name = 'Moi'; saveApp(); } return true; },

  rules() {
    modal(`<h2>❓ Règles</h2>
      <p><b>Le but :</b> boucler le tour du monde le premier. Chaque pays trouvé vous fait avancer.</p>
      <p><b>Avant la partie</b>, on choisit ce qu'il faut trouver (le nom, la capitale, le drapeau…) et l'ordre des 7 indices. Ensuite, rien ne change.</p>
      <p><b>Pendant une manche</b>, un indice tombe toutes les X secondes. Tout le monde répond en même temps. Plus vous trouvez tôt, plus vous avancez : 7 cases au 1er indice, 1 case au 7e, et +1 pour le premier à trouver.</p>
      <p><b>Un seul essai par indice :</b> une erreur vous bloque jusqu'à l'indice suivant.</p>
      <p><b>▶ Indice suivant :</b> l'indice tombe tout de suite (en ligne, quand tous ceux qui cherchent encore l'ont demandé). <b>⏭ Je passe :</b> vous abandonnez ce pays. Quand plus aucun humain ne cherche, les IA finissent en accéléré.</p>
      <p><b>Au clavier :</b> Entrée valide, → indice suivant, Échap pour passer, 1 à 4 pour les choix, Entrée pour continuer après la réponse.</p>
      <p><b>Chiffres</b> (population, superficie, altitude) : réponse validée à ±20 %.</p>
      <p><b>Fautes de frappe :</b> tolérées, et le jeu vous montre la bonne orthographe.</p>
      <p><b>Rattrapage :</b> si vous n'avez pas trouvé, touchez la carte là où se trouve le pays. À moins de 400 km : +1 case.</p>
      <p><b>La carte</b> n'a ni frontières ni noms : elle ne donne aucun indice, vous pouvez la regarder pendant que vous cherchez.</p>
      <hr>
      <h3>🔥 Mode Survie</h3>
      <p><b>Le principe :</b> partez d'un pays et illuminez la carte de proche en proche (frontières terrestres et liaisons maritimes).</p>
      <p><b>Normal vs Expert :</b> en <b>Normal</b>, tout est réglé comme dans Géo Survivor (3 flammes avec aide par lettres, éclaireur englouti pour 10 pays au 3<sup>e</sup> échec, Indice de Convergence tous les 5 pays). En <b>Expert</b>, vous configurez la cible (Pays, Capitales, Drapeaux ou Mixte), le style d'aide (Lettres ou Indices Globe-Trotteur), les essais, le compte à rebours, la zone et les liaisons maritimes.</p>
      <p class="hint">Sources : cartes Natural Earth (domaine public) ; pays, capitales et frontières : mledoze/countries (ODbL) ;
      drapeaux : flag-icons (MIT) ; population : Banque mondiale (CC BY 4.0) ; points culminants : Wikipédia (CC BY-SA).</p>`);
  },
};

// ---------------------------------------------------------------- démarrage
document.addEventListener('DOMContentLoaded', () => {
  $$('[data-go]').forEach(b => b.onclick = () => {
    const g = b.dataset.go;
    if (g === 'lobby') return App.openLobby();
    App.go(g);
  });
  $('#h-join').onclick = () => App.join();
  $('#h-code').addEventListener('keydown', e => { if (e.key === 'Enter') App.join(); });
  $('#h-code').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('#h-name').addEventListener('change', e => { App.save.name = e.target.value.trim().slice(0, 16); saveApp(); });
  $('#h-sound').onclick = () => { App.save.sound = !App.save.sound; saveApp(); App.renderHome(); sfx('good'); };
  $('#h-rules').onclick = () => App.rules();
  const scRules = $('#sc-rules'); if (scRules) scRules.onclick = () => App.rules();
  $('#l-back').onclick = () => { netClose(); App.go('home'); };
  $('#l-start').onclick = () => App.startFromLobby();
  $('#g-quit').onclick = () => App.quit();
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  // ---------- raccourcis clavier (PC)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('#modal').classList.contains('hidden')) { closeModal(); return; }
    if (App.screen === 'survive' && $('#modal').classList.contains('hidden') && !e.ctrlKey && !e.altKey && !e.metaKey) {
      const a = document.activeElement, inInput = a && a.id === 'sv-guess-in';
      if (e.key === 'ArrowRight' && (!inInput || !a.value)) { e.preventDefault(); Survive.selectNextFrontier(false); }
      else if (e.key === 'Enter' && !inInput) {
        const b = $('#sv-explore-nb') || $('#sv-next-fr');
        if (b) { e.preventDefault(); b.click(); }
      }
      return;
    }
    if (App.screen !== 'game' || !App.V || !$('#modal').classList.contains('hidden') || e.ctrlKey || e.altKey || e.metaKey) return;
    const R = App.V.R, a = document.activeElement, inInput = a && a.id === 'g-in';
    if (e.key === 'Escape') {
      if (R.phase === 'clues' && $('#g-pass')) { e.preventDefault(); App.act('pass'); }
      else if (R.phase === 'locate' && $('#g-skiploc')) { e.preventDefault(); App.act('skiploc'); }
    } else if (e.key === 'ArrowRight' && R.phase === 'clues' && (!inInput || !a.value)) {
      const b = $('#g-next'); if (b && !b.disabled) { e.preventDefault(); App.act('next'); }
    } else if (e.key === 'Enter' && R.phase === 'reveal') {
      const b = $('#g-ready'); if (b && !b.disabled) { e.preventDefault(); b.click(); }
    } else if (/^[1-4]$/.test(e.key) && R.phase === 'clues' && !inInput) {
      const b = $(`.qcm .opt[data-i="${+e.key - 1}"]`); if (b && !b.disabled) { e.preventDefault(); b.click(); }
    }
  });

  // ---------- nouveautés
  $('#h-news').onclick = () => App.news();

  // ---------- installation (PC et téléphone)
  let deferred = null;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone()) $('#h-install').classList.add('hidden'); else $('#h-install').classList.remove('hidden');
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', () => { deferred = null; $('#h-install').classList.add('hidden'); toast('Globe-Trotteur est installé !'); });
  $('#h-install').onclick = async () => {
    if (deferred) { deferred.prompt(); const r = await deferred.userChoice.catch(() => null); deferred = null; if (r && r.outcome === 'accepted') $('#h-install').classList.add('hidden'); return; }
    const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document);
    const android = /Android/.test(ua), firefox = /Firefox/.test(ua);
    modal(`<h2>📲 Installer Globe-Trotteur</h2>
      <p>Une fois installé, le jeu s'ouvre comme une application, en plein écran, et l'entraînement marche même sans internet.</p>
      ${ios ? '<p><b>Sur iPhone / iPad (Safari) :</b> touchez le bouton <b>Partager</b> (carré avec une flèche), puis <b>« Sur l\'écran d\'accueil »</b>.</p>'
        : android ? '<p><b>Sur Android (Chrome) :</b> touchez le menu <b>⋮</b> en haut à droite, puis <b>« Installer l\'application »</b> (ou « Ajouter à l\'écran d\'accueil »).</p>'
        : firefox ? '<p><b>Firefox</b> ne sait pas installer d\'application web sur ordinateur : ouvrez cette page dans <b>Chrome</b> ou <b>Edge</b>.</p>'
        : '<p><b>Sur ordinateur (Chrome ou Edge) :</b> cliquez sur l\'icône d\'installation à droite de la barre d\'adresse (un petit écran avec une flèche), ou menu <b>⋮</b> → <b>« Installer Globe-Trotteur »</b>.</p>'}
      <p class="hint">Si rien ne s'affiche, rechargez la page une fois puis réessayez.</p>`);
  };
  const code = new URLSearchParams(location.search).get('code');
  if (code) $('#h-code').value = code.toUpperCase().slice(0, 4);
  App.go('home');
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
});
