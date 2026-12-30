'use strict';
/* Simula 2 jogadores conectados via WebSocket e joga uma partida completa.
 * Uso: node test/simulate.js  (requer o servidor rodando em localhost:3000)
 */
const WebSocket = require('ws');
const { BY_ID } = require('../shared/cards.js');

const URL = process.env.URL || 'ws://localhost:3000';

function client(name) {
  const ws = new WebSocket(URL);
  const c = { ws, name, you: null, state: null, events: [], errors: [], presentations: 0, code: null };
  ws.on('message', raw => {
    const m = JSON.parse(raw.toString());
    if (m.t === 'room') { if (m.you !== undefined) c.you = m.you; c.code = m.code; }
    if (m.t === 'draft') c.state = m.state;
    if (m.t === 'state') {
      c.state = m.state;
      c.events.push(...m.events);
      c.presentations += m.events.filter(e => e.type === 'cinematic').length;
    }
    if (m.t === 'error') c.errors.push(m.msg);
  });
  c.send = m => ws.send(JSON.stringify(m));
  c.open = new Promise(res => ws.on('open', res));
  return c;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitUntil(fn, what, timeout = 8000) {
  const t0 = Date.now();
  while (!fn()) {
    if (Date.now() - t0 > timeout) throw new Error('Timeout esperando: ' + what);
    await sleep(20);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error('FALHOU: ' + msg);
  console.log('  ✔ ' + msg);
}

(async () => {
  console.log('1) Criando sala e entrando com segundo jogador…');
  const a = client('Ash');
  await a.open;
  a.send({ t: 'create', name: 'Ash' });
  await waitUntil(() => a.code, 'código da sala');
  assert(a.code && a.code.length === 5, 'sala criada com código ' + a.code);

  const bad = client('Fantasma');
  await bad.open;
  bad.send({ t: 'join', code: 'XXXXX', name: 'Fantasma' });
  await waitUntil(() => bad.errors.length, 'erro de sala inexistente');
  assert(bad.errors[0].includes('não encontrada'), 'sala inexistente é rejeitada');
  bad.ws.close();

  const b = client('Gary');
  await b.open;
  b.send({ t: 'join', code: a.code, name: 'Gary' });
  await waitUntil(() => a.state && a.state.phase === 'draft' && b.state, 'início do draft');
  assert(a.you === 0 && b.you === 1, 'índices dos jogadores corretos');
  assert(a.state.draft.pool.length === 14, 'pool do draft tem 14 cartas');

  console.log('2) Draft (10 escolhas em ordem serpente)…');
  const clients = [a, b];
  for (let i = 0; i < 10; i++) {
    const idx = a.state.draft.order[i];
    const picker = clients[idx];
    const other = clients[1 - idx];
    other.send({ t: 'pick', cardId: other.state.draft.pool[0] });
    await sleep(60);
    assert(other.errors.length > 0, 'escolha fora de vez é rejeitada (pick ' + (i + 1) + ')');
    const choice = picker.state.draft.pool[0];
    picker.send({ t: 'pick', cardId: choice });
    await waitUntil(() => a.state.draft === null || a.state.draft.pickIdx > i, 'pick ' + (i + 1));
  }
  await waitUntil(() => a.state.phase === 'battle', 'início da batalha');
  assert(a.state.players[0].team.length === 5 && a.state.players[1].team.length === 5, 'cada jogador tem 5 cartas');
  assert(a.presentations >= 2 && b.presentations >= 2, 'apresentações de ativação enviadas aos dois jogadores');
  console.log('  Times: Ash =', a.state.players[0].team.map(t => t.id).join(', '));
  console.log('         Gary =', a.state.players[1].team.map(t => t.id).join(', '));

  console.log('3) Batalha por turnos até o fim…');
  let turns = 0;
  let specials = 0;
  let switches = 0;
  while (a.state.phase === 'battle' && turns < 300) {
    const st = a.state;
    const idx = st.mustSwitch !== null ? st.mustSwitch : st.turn;
    const c = clients[idx];
    const p = st.players[idx];
    if (st.mustSwitch === idx) {
      const next = p.team.findIndex((t, i) => t.hp > 0 && i !== p.active);
      c.send({ t: 'action', action: 'switch', cardId: p.team[next].id });
      switches++;
    } else {
      const active = p.team[p.active];
      if (active.energy >= 3) { c.send({ t: 'action', action: 'special' }); specials++; }
      else if (turns === 4) {
        const other = p.team.findIndex((t, i) => t.hp > 0 && i !== p.active);
        if (other !== -1) { c.send({ t: 'action', action: 'switch', cardId: p.team[other].id }); switches++; }
        else c.send({ t: 'action', action: 'attack' });
      } else c.send({ t: 'action', action: 'attack' });
    }
    const before = turns;
    await waitUntil(() => a.state.phase !== 'battle' || a.state.log.length > st.log.length || a.state.turn !== st.turn || a.state.mustSwitch !== st.mustSwitch, 'ação ' + before);
    turns++;
    await sleep(5);
  }
  assert(a.state.phase === 'over', 'batalha terminou em ' + turns + ' turnos');
  assert(a.state.winner === 0 || a.state.winner === 1, 'vencedor definido: ' + a.state.players[a.state.winner].name);
  assert(specials > 0, specials + ' golpes especiais usados com apresentação visual');
  assert(switches > 0, switches + ' trocas de carta (incl. obrigatórias)');
  const loser = a.state.players[1 - a.state.winner];
  assert(loser.team.every(t => t.hp === 0), 'todas as cartas do perdedor caíram');
  assert(a.presentations === b.presentations, 'apresentações sincronizadas para os dois jogadores (' + a.presentations + ')');

  console.log('4) Revanche…');
  a.send({ t: 'rematch' });
  b.send({ t: 'rematch' });
  await waitUntil(() => a.state.phase === 'draft' && b.state.phase === 'draft', 'novo draft');
  assert(a.state.draft.pool.length === 14, 'revanche inicia novo draft');

  console.log('5) Desconexão…');
  b.ws.close();
  await sleep(200);
  a.ws.close();
  console.log('\n✅ TODOS OS TESTES PASSARAM');
  process.exit(0);
})().catch(err => {
  console.error('\n❌', err.message);
  process.exit(1);
});
