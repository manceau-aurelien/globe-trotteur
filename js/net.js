'use strict';
/* =====================================================================
   EN LIGNE (PeerJS) — l'hôte fait tourner la partie, jusqu'à 6 joueurs.
   Les invités envoient leurs réponses et reçoivent une vue de la partie.
   ===================================================================== */
const PEER_PREFIX = 'globe-trotteur-v1-';
const MAX_PLAYERS = 6;
const NET = { mode: 'off', peer: null, code: '', conns: {}, host: null, pid: null, joinTimer: null };

const netAvailable = () => typeof Peer !== 'undefined';
function genCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
function netErr(e) {
  const t = e && e.type;
  if (t === 'peer-unavailable') return 'Aucune partie trouvée avec ce code.';
  if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(t)) return 'Impossible de joindre le service de mise en relation. Vérifiez votre connexion.';
  if (t === 'browser-incompatible') return 'Ce navigateur ne permet pas le jeu en ligne.';
  return 'Erreur de connexion (' + (t || 'inconnue') + ').';
}
function netClose() {
  clearTimeout(NET.joinTimer);
  for (const id in NET.conns) try { NET.conns[id].close(); } catch (e) { }
  try { NET.host && NET.host.close(); } catch (e) { }
  try { NET.peer && NET.peer.destroy(); } catch (e) { }
  Object.assign(NET, { mode: 'off', peer: null, code: '', conns: {}, host: null, pid: null });
}
const send = (c, m) => { try { c && c.open && c.send(m); } catch (e) { } };

// ---------------------------------------------------------------- hôte
function netHost(onReady, onErr) {
  netClose();
  NET.mode = 'host';
  let tries = 0;
  const attempt = () => {
    NET.code = genCode();
    const peer = NET.peer = new Peer(PEER_PREFIX + NET.code, { debug: 1 });
    peer.on('open', () => onReady(NET.code));
    peer.on('connection', c => {
      c.on('data', m => { try { hostData(c, m); } catch (e) { console.error(e); } });
      c.on('close', () => hostLost(c));
      c.on('error', () => { });
    });
    peer.on('error', e => {
      if (e.type === 'unavailable-id' && tries++ < 4) { try { peer.destroy(); } catch (x) { } attempt(); return; }
      if (NET.peer === peer) onErr(netErr(e));
    });
    peer.on('disconnected', () => { if (NET.peer === peer && !peer.destroyed) try { peer.reconnect(); } catch (x) { } });
  };
  attempt();
}
function hostData(c, m) {
  if (!m || !m.t) return;
  if (m.t === 'hello') {
    const L = App.lobby;
    // retour d'un joueur déconnecté (même jeton)
    const back = (App.G ? App.G.players : L.players).find(p => p.token && p.token === m.token);
    if (back) {
      NET.conns[back.id] = c; c.pid = back.id; back.off = false; back.name = m.name || back.name;
      send(c, { t: 'welcome', pid: back.id, code: NET.code });
      App.netChanged(); return;
    }
    if (App.G && App.G.phase !== 'end') { send(c, { t: 'refuse', msg: 'La partie a déjà commencé.' }); setTimeout(() => c.close(), 300); return; }
    if (L.players.length >= MAX_PLAYERS) { send(c, { t: 'refuse', msg: 'La partie est complète (6 joueurs).' }); setTimeout(() => c.close(), 300); return; }
    const id = 'p' + Math.random().toString(36).slice(2, 8);
    L.players.push({ id, name: String(m.name || 'Invité').slice(0, 16), kind: 'remote', token: m.token });
    NET.conns[id] = c; c.pid = id;
    if (m.v !== VERSION) toast('Un joueur n\'a pas la même version du jeu : il doit recharger la page.');
    send(c, { t: 'welcome', pid: id, code: NET.code });
    App.netChanged();
    sfx('join');
    return;
  }
  const pid = c.pid, G = App.G;
  if (!pid || !G) return;
  if (m.t === 'ans') { const fb = answer(G, pid, m.p || {}); send(c, { t: 'fb', fb }); }
  else if (m.t === 'loc') { const r = locate(G, pid, +m.lon, +m.lat); if (r) send(c, { t: 'locfb', r }); }
  else if (m.t === 'ready') setReady(G, pid);
  else if (m.t === 'pass') passTurn(G, pid);
  else if (m.t === 'next') requestNext(G, pid);
  else if (m.t === 'skiploc') skipLocate(G, pid);
}
function hostLost(c) {
  if (!c.pid) return;
  delete NET.conns[c.pid];
  const G = App.G;
  if (G && G.phase !== 'end') {
    const p = G.players.find(x => x.id === c.pid);
    if (p) { p.off = true; G.dirty = true; toast(`${p.name} s'est déconnecté·e.`); }
  } else {
    App.lobby.players = App.lobby.players.filter(p => p.id !== c.pid);
  }
  App.netChanged();
}
function hostBroadcast() {
  for (const id in NET.conns) {
    const c = NET.conns[id];
    if (App.G) send(c, { t: 'view', v: view(App.G, id) });
    else send(c, { t: 'lobby', cfg: App.lobby.cfg, players: App.lobby.players.map(lobbyPub), code: NET.code });
  }
}
const lobbyPub = p => ({ id: p.id, name: p.name, kind: p.kind, persona: p.persona });

// ---------------------------------------------------------------- invité
function netJoin(code, name, onErr) {
  netClose();
  NET.mode = 'guest'; NET.code = code;
  const peer = NET.peer = new Peer({ debug: 1 });
  peer.on('open', () => {
    const c = NET.host = peer.connect(PEER_PREFIX + code, { reliable: true, serialization: 'json' });
    c.on('open', () => { clearTimeout(NET.joinTimer); send(c, { t: 'hello', name, token: App.save.token, v: VERSION }); });
    c.on('data', m => { try { guestData(m); } catch (e) { console.error(e); } });
    c.on('close', () => { if (NET.host === c) { netClose(); App.guestLost(); } });
    c.on('error', () => { });
    NET.joinTimer = setTimeout(() => { if (NET.peer === peer && !NET.pid) { onErr('Aucune réponse de cette partie. Vérifiez le code.'); netClose(); } }, 12000);
  });
  peer.on('error', e => { if (NET.peer === peer) { onErr(netErr(e)); netClose(); } });
}
function guestData(m) {
  switch (m.t) {
    case 'welcome': NET.pid = m.pid; App.guestWelcome(); break;
    case 'refuse': toast(m.msg, true); netClose(); App.go('home'); break;
    case 'lobby': App.guestLobby(m); break;
    case 'view': App.guestView(m.v); break;
    case 'fb': App.feedback(m.fb); break;
    case 'locfb': App.locFeedback(m.r); break;
  }
}
const guestSend = m => send(NET.host, m);
