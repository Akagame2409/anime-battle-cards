'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const { CARDS, BY_ID, RANK_MULT } = require('./shared/cards.js');

const PORT = process.env.PORT || 3000;
const TEAM_SIZE = 5;
const POOL_SIZE = 14;
const SPECIAL_COST = 3;
const ENERGY_CAP = 4;
const SPECIAL_MULT = 1.9;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.zip': 'application/zip',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  const isSharedPath = urlPath.startsWith('/shared/');
  const isAndroidPath = urlPath === '/android' || urlPath === '/android/'
    || urlPath.startsWith('/android/');
  const base = isSharedPath
    ? path.join(__dirname, 'shared')
    : isAndroidPath
      ? path.join(__dirname, 'android')
      : path.join(__dirname, 'public');
  const rel = isSharedPath
    ? urlPath.slice(8)
    : urlPath === '/android' || urlPath === '/android/'
      ? 'index.html'
      : isAndroidPath
        ? urlPath.slice(9)
        : urlPath;
  const file = path.normalize(path.join(base, rel));
  const relativeFile = path.relative(base, file);
  if (relativeFile === '..' || relativeFile.startsWith('..' + path.sep) || path.isAbsolute(relativeFile)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const headers = { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' };
    if (path.extname(file) === '.zip') {
      headers['Content-Disposition'] = `attachment; filename="${path.basename(file)}"`;
    }
    if (urlPath === '/android/service-worker.js') {
      headers['Service-Worker-Allowed'] = '/';
    }
    res.writeHead(200, headers);
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
const rooms = new Map();

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = Array.from(crypto.randomBytes(5), b => chars[b % chars.length]).join('');
  } while (rooms.has(code));
  return code;
}

function send(ws, msg) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
}

function broadcast(room, msg) {
  room.players.forEach(p => send(p.ws, msg));
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function newRoom(ws, name) {
  const code = makeCode();
  const room = {
    code,
    phase: 'lobby',
    players: [{ ws, name, team: [], active: null }],
    draft: null,
    turn: 0,
    mustSwitch: null,
    winner: null,
    rematch: [false, false],
    log: []
  };
  ws.roomCode = code;
  ws.playerIdx = 0;
  rooms.set(code, room);
  send(ws, { t: 'room', code, you: 0, players: [name] });
  return room;
}

function joinRoom(ws, code, name) {
  const room = rooms.get(code);
  if (!room) return send(ws, { t: 'error', msg: 'Sala não encontrada: ' + code });
  if (room.players.length >= 2) return send(ws, { t: 'error', msg: 'Sala cheia.' });
  ws.roomCode = code;
  ws.playerIdx = 1;
  room.players.push({ ws, name, team: [], active: null });
  broadcast(room, { t: 'room', code, players: room.players.map(p => p.name) });
  send(ws, { t: 'room', code, you: 1, players: room.players.map(p => p.name) });
  startDraft(room);
}

function startDraft(room) {
  room.phase = 'draft';
  room.winner = null;
  room.mustSwitch = null;
  room.log = [];
  room.rematch = [false, false];
  room.players.forEach(p => { p.team = []; p.active = null; });
  const pool = shuffle(CARDS.map(c => c.id)).slice(0, POOL_SIZE);
  const order = [0, 1, 1, 0, 0, 1, 1, 0, 0, 1];
  room.draft = { pool, order, pickIdx: 0 };
  broadcast(room, { t: 'draft', state: publicState(room) });
}

function publicState(room) {
  return {
    phase: room.phase,
    code: room.code,
    players: room.players.map(p => ({
      name: p.name,
      team: p.team.map(c => ({ id: c.id, hp: c.hp, energy: c.energy })),
      active: p.active
    })),
    draft: room.draft ? {
      pool: room.draft.pool,
      order: room.draft.order,
      pickIdx: room.draft.pickIdx
    } : null,
    turn: room.turn,
    mustSwitch: room.mustSwitch,
    winner: room.winner,
    rematch: room.rematch,
    log: room.log.slice(-30)
  };
}

function pushLog(room, text) {
  room.log.push(text);
}

function draftPick(room, idx, cardId) {
  const d = room.draft;
  if (room.phase !== 'draft') return send(room.players[idx].ws, { t: 'error', msg: 'Não estamos no draft.' });
  if (d.order[d.pickIdx] !== idx) return send(room.players[idx].ws, { t: 'error', msg: 'Não é sua vez de escolher.' });
  const poolIdx = d.pool.indexOf(cardId);
  if (poolIdx === -1) return send(room.players[idx].ws, { t: 'error', msg: 'Carta indisponível.' });
  d.pool.splice(poolIdx, 1);
  room.players[idx].team.push({ id: cardId, hp: BY_ID[cardId].hp, energy: 0 });
  d.pickIdx++;
  pushLog(room, `${room.players[idx].name} escolheu ${BY_ID[cardId].name} (${BY_ID[cardId].form}).`);
  if (d.pickIdx >= d.order.length) {
    startBattle(room);
  } else {
    broadcast(room, { t: 'state', state: publicState(room), events: [] });
  }
}

function startBattle(room) {
  room.phase = 'battle';
  room.draft = null;
  room.players.forEach(p => { p.active = 0; });
  const s0 = BY_ID[room.players[0].team[0].id].spd;
  const s1 = BY_ID[room.players[1].team[0].id].spd;
  room.turn = s0 === s1 ? crypto.randomInt(2) : (s0 > s1 ? 0 : 1);
  pushLog(room, 'A batalha começou! ' + room.players[room.turn].name + ' ataca primeiro (maior velocidade).');
  const events = room.players.map((p, i) => ({
    type: 'cinematic', player: i, cardId: p.team[0].id, reason: 'activation'
  }));
  broadcast(room, { t: 'state', state: publicState(room), events });
}

function aliveTeam(p) {
  return p.team.map((c, i) => ({ c, i })).filter(x => x.c.hp > 0);
}

function calcDamage(attCard, defCard, special, rng) {
  const a = BY_ID[attCard.id];
  const d = BY_ID[defCard.id];
  const variance = 0.85 + rng() * 0.3;
  let dmg = a.atk * RANK_MULT[a.rank] * variance * (special ? SPECIAL_MULT : 1) - d.def * 0.45;
  const critChance = Math.min(0.25, Math.max(0.05, 0.05 + (a.spd - d.spd) * 0.002));
  const crit = rng() < critChance;
  if (crit) dmg *= 1.5;
  return { dmg: Math.max(4, Math.round(dmg)), crit };
}

function battleAction(room, idx, msg) {
  if (room.phase !== 'battle') return send(room.players[idx].ws, { t: 'error', msg: 'A batalha não está ativa.' });
  const me = room.players[idx];
  const foe = room.players[1 - idx];
  const events = [];

  if (room.mustSwitch === idx) {
    if (msg.action !== 'switch') return send(me.ws, { t: 'error', msg: 'Sua carta caiu! Escolha outra para continuar.' });
    const target = me.team.findIndex(c => c.id === msg.cardId && c.hp > 0);
    if (target === -1 || target === me.active) return send(me.ws, { t: 'error', msg: 'Escolha uma carta viva da sua equipe.' });
    me.active = target;
    room.mustSwitch = null;
    const cid = me.team[target].id;
    pushLog(room, `${me.name} enviou ${BY_ID[cid].name} (${BY_ID[cid].form})!`);
    events.push({ type: 'cinematic', player: idx, cardId: cid, reason: 'activation' });
    broadcast(room, { t: 'state', state: publicState(room), events });
    return;
  }

  if (room.turn !== idx) return send(me.ws, { t: 'error', msg: 'Não é seu turno.' });
  const att = me.team[me.active];
  const def = foe.team[foe.active];

  if (msg.action === 'switch') {
    const target = me.team.findIndex(c => c.id === msg.cardId && c.hp > 0);
    if (target === -1 || target === me.active) return send(me.ws, { t: 'error', msg: 'Escolha uma carta viva diferente da ativa.' });
    me.active = target;
    const cid = me.team[target].id;
    pushLog(room, `${me.name} trocou para ${BY_ID[cid].name} (${BY_ID[cid].form}).`);
    events.push({ type: 'cinematic', player: idx, cardId: cid, reason: 'activation' });
    room.turn = 1 - idx;
    broadcast(room, { t: 'state', state: publicState(room), events });
    return;
  }

  if (msg.action !== 'attack' && msg.action !== 'special') {
    return send(me.ws, { t: 'error', msg: 'Ação inválida.' });
  }
  const special = msg.action === 'special';
  if (special && att.energy < SPECIAL_COST) {
    return send(me.ws, { t: 'error', msg: `Especial precisa de ${SPECIAL_COST} de energia.` });
  }
  if (special) att.energy -= SPECIAL_COST;
  else att.energy = Math.min(ENERGY_CAP, att.energy + 1);

  const a = BY_ID[att.id];
  const d = BY_ID[def.id];
  const { dmg, crit } = calcDamage(att, def, special, Math.random);
  def.hp = Math.max(0, def.hp - dmg);
  events.push({
    type: 'attack', player: idx, attacker: att.id, target: def.id,
    dmg, crit, special, move: a.move, targetHp: def.hp
  });
  pushLog(room, `${a.name} usou ${a.move}${special ? ' (ESPECIAL)' : ''} em ${d.name}: ${dmg} de dano${crit ? ' — CRÍTICO!' : '.'}`);
  if (special) events.push({ type: 'cinematic', player: idx, cardId: att.id, reason: 'special' });

  if (def.hp <= 0) {
    pushLog(room, `${d.name} (${d.form}) foi derrotado!`);
    events.push({ type: 'faint', player: 1 - idx, cardId: def.id });
    if (aliveTeam(foe).length === 0) {
      room.phase = 'over';
      room.winner = idx;
      pushLog(room, `🏆 ${me.name} venceu a batalha!`);
      events.push({ type: 'gameover', winner: idx });
    } else {
      room.mustSwitch = 1 - idx;
    }
  }
  room.turn = 1 - idx;
  broadcast(room, { t: 'state', state: publicState(room), events });
}

function handleRematch(room, idx) {
  if (room.phase !== 'over') return;
  room.rematch[idx] = true;
  broadcast(room, { t: 'state', state: publicState(room), events: [] });
  if (room.rematch[0] && room.rematch[1]) startDraft(room);
}

function cleanup(ws) {
  const code = ws.roomCode;
  if (!code || !rooms.has(code)) return;
  const room = rooms.get(code);
  const other = room.players.find(p => p.ws !== ws);
  if (other) send(other.ws, { t: 'opponent_left' });
  rooms.delete(code);
}

wss.on('connection', ws => {
  ws.on('message', raw => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    const name = String(msg.name || '').trim().slice(0, 20);
    try {
      if (msg.t === 'create') return newRoom(ws, name || 'Jogador 1');
      if (msg.t === 'join') return joinRoom(ws, String(msg.code || '').toUpperCase().trim(), name || 'Jogador 2');
      const room = rooms.get(ws.roomCode);
      if (!room) return send(ws, { t: 'error', msg: 'Você não está em uma sala.' });
      if (msg.t === 'pick') return draftPick(room, ws.playerIdx, msg.cardId);
      if (msg.t === 'action') return battleAction(room, ws.playerIdx, msg);
      if (msg.t === 'rematch') return handleRematch(room, ws.playerIdx);
    } catch (err) {
      console.error(err);
      send(ws, { t: 'error', msg: 'Erro interno do servidor.' });
    }
  });
  ws.on('close', () => cleanup(ws));
});

server.listen(PORT, () => {
  console.log(`⚔️  Anime Battle Cards rodando em http://localhost:${PORT}`);
});
