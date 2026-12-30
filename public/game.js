'use strict';
/* global ABC */
const $ = id => document.getElementById(id);
const { BY_ID, RANK_COLOR } = ABC;

if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('/android/service-worker.js', { scope: '/' })
    .catch(error => console.error('Não foi possível registrar o app web do Anime Clash.', error));
}

let ws = null;
let you = 0;
let state = null;
let presentationQueue = [];
let presentationOpen = false;
let cinematicTimer = null;
let overShown = false;
let audioCtx = null;

/* ── WebSocket ── */
function connect(onOpen) {
  const proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
  ws = new WebSocket(proto + location.host);
  ws.onopen = onOpen;
  ws.onmessage = e => handle(JSON.parse(e.data));
  ws.onclose = () => {
    if (state || $('lobby-wait').classList.contains('hidden') === false) {
      toast('Conexão perdida. Recarregue a página para jogar de novo.');
    }
  };
}

function sendMsg(msg) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
}

function handle(msg) {
  switch (msg.t) {
    case 'room':
      if (msg.you !== undefined) you = msg.you;
      $('lobby-wait').classList.remove('hidden');
      $('room-code').textContent = msg.code;
      $('btn-create').disabled = true;
      $('btn-join').disabled = true;
      break;
    case 'draft':
      state = msg.state;
      overShown = false;
      $('over-modal').classList.add('hidden');
      showScreen('draft');
      renderDraft();
      break;
    case 'state':
      state = msg.state;
      if (state.phase === 'draft') { showScreen('draft'); renderDraft(); }
      else { showScreen('battle'); renderBattle(); }
      playEvents(msg.events || []);
      break;
    case 'error':
      toast(msg.msg);
      break;
    case 'opponent_left':
      toast('Seu rival saiu da sala. Você voltou ao lobby.');
      resetToLobby();
      break;
  }
}

function resetToLobby() {
  state = null;
  presentationQueue = [];
  closePresentation();
  $('over-modal').classList.add('hidden');
  $('lobby-wait').classList.add('hidden');
  $('btn-create').disabled = false;
  $('btn-join').disabled = false;
  showScreen('lobby');
  if (ws) { ws.onclose = null; ws.close(); }
  ws = null;
}

function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $('screen-' + name).classList.add('active');
}

/* ── Lobby ── */
$('btn-create').onclick = () => {
  const name = $('inp-name').value.trim() || 'Jogador 1';
  connect(() => sendMsg({ t: 'create', name }));
};
$('btn-join').onclick = () => {
  const code = $('inp-code').value.trim().toUpperCase();
  if (code.length < 4) return toast('Digite o código da sala.');
  const name = $('inp-name').value.trim() || 'Jogador 2';
  connect(() => sendMsg({ t: 'join', code, name }));
};
$('inp-code').addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-join').click(); });

/* ── Renderização de cartas ── */
function portraitForCard(card) {
  if (card.spd >= card.atk + 18) return 'runner';
  if (card.def >= card.atk - 3) return 'guardian';
  if (card.rank === 'SSS' || card.atk >= 100) return 'channeler';
  if (card.spd >= 80) return 'duelist';
  return 'striker';
}

function cardEl(id, opts = {}) {
  const c = BY_ID[id];
  const dyn = opts.dyn || null;
  const el = document.createElement('div');
  el.className = 'card' + (opts.big ? ' big' : '') + (opts.mini ? ' mini' : '') + ' rank-' + c.rank;
  el.style.setProperty('--rank', RANK_COLOR[c.rank]);
  el.dataset.cardId = id;
  if (dyn && dyn.hp <= 0) el.classList.add('dead');
  if (opts.glow) el.classList.add('active-glow');
  if (opts.pickable) el.classList.add('pickable');
  const hp = dyn ? dyn.hp : c.hp;
  const hpPct = Math.max(0, Math.round(hp / c.hp * 100));
  const energy = dyn ? dyn.energy : 0;
  el.innerHTML = `
    <span class="rank">${c.rank}</span>
    <div class="art" style="background:linear-gradient(135deg,${c.colors[0]},${c.colors[1]})">
      <span class="fighter-silhouette" aria-hidden="true"></span>
      <span class="fighter-sigil" aria-hidden="true">✦</span>
    </div>
    <div class="cname">${c.name}</div>
    <div class="cform">${c.form}</div>
    <div class="canime">${c.anime}</div>
    <div class="stats">
      <span>❤️ HP <b>${c.hp}</b></span><span>⚔️ ATK <b>${c.atk}</b></span>
      <span>🛡️ DEF <b>${c.def}</b></span><span>💨 SPD <b>${c.spd}</b></span>
    </div>
    <div class="move">🌟 ${c.move}</div>
    ${dyn ? `<div class="hpbar"><i class="${hpPct <= 30 ? 'low' : ''}" style="width:${hpPct}%"></i></div>
    <div class="hptext">${hp}/${c.hp}</div>
    <div class="energy">${[0, 1, 2, 3].map(i => `<i class="${i < energy ? 'on' : ''}"></i>`).join('')}</div>` : ''}
  `;
  el.querySelector('.fighter-silhouette').style.setProperty('--fighter-image', `url("/fighters/${portraitForCard(c)}.svg")`);
  if (opts.onclick) el.addEventListener('click', opts.onclick);
  return el;
}

/* ── Draft ── */
function renderDraft() {
  const d = state.draft;
  const myTurn = d.order[d.pickIdx] === you;
  $('draft-code').textContent = state.code;
  $('draft-status').innerHTML = myTurn
    ? '<span class="you-turn">SUA VEZ — escolha uma carta! (' + (d.pickIdx + 1) + '/10)</span>'
    : '<span class="foe-turn">Rival escolhendo… (' + (d.pickIdx + 1) + '/10)</span>';
  const pool = $('draft-pool');
  pool.innerHTML = '';
  d.pool.forEach(id => {
    pool.appendChild(cardEl(id, {
      pickable: myTurn,
      onclick: myTurn ? () => sendMsg({ t: 'pick', cardId: id }) : null
    }));
  });
  renderDraftTeam($('draft-my-team'), state.players[you]);
  renderDraftTeam($('draft-foe-team'), state.players[1 - you]);
  $('draft-me-title').textContent = 'Sua equipe (' + state.players[you].team.length + '/5)';
  $('draft-foe-title').textContent = state.players[1 - you].name + ' (' + state.players[1 - you].team.length + '/5)';
}

function renderDraftTeam(container, player) {
  container.innerHTML = '';
  player.team.forEach(tc => container.appendChild(cardEl(tc.id, { mini: true })));
}

/* ── Batalha ── */
function renderBattle() {
  const me = state.players[you];
  const foe = state.players[1 - you];
  $('battle-code').textContent = state.code;
  $('me-name').textContent = '🔵 ' + me.name + ' (você)';
  $('foe-name').textContent = '🔴 ' + foe.name;

  const myTurn = state.phase === 'battle' && state.turn === you && state.mustSwitch !== you;
  const forced = state.mustSwitch === you;

  let statusHtml;
  if (state.phase === 'over') {
    statusHtml = state.winner === you ? '🏆 Você venceu!' : '💀 Você perdeu…';
  } else if (forced) {
    statusHtml = '<span class="you-turn">Sua carta caiu! Clique numa carta viva da equipe para continuar.</span>';
  } else if (state.mustSwitch === 1 - you) {
    statusHtml = '<span class="foe-turn">Rival escolhendo a próxima carta…</span>';
  } else {
    statusHtml = myTurn ? '<span class="you-turn">⚡ SEU TURNO — ataque, especial ou troca!</span>'
      : '<span class="foe-turn">Turno do rival…</span>';
  }
  $('battle-status').innerHTML = statusHtml;
  $('battle-action-label').textContent = state.phase === 'over' ? 'PARTIDA ENCERRADA'
    : forced ? 'ESCOLHA UM ALIADO'
    : myTurn ? 'SUA VEZ DE AGIR'
    : state.mustSwitch === 1 - you ? 'RIVAL ESCOLHENDO'
    : 'TURNO DO RIVAL';
  $('switch-hint').textContent = forced ? 'Sua carta caiu: escolha uma carta viva.'
    : myTurn ? 'Trocar de carta consome sua ação.'
    : 'Aguarde seu turno para trocar de carta.';

  const myActive = $('my-active');
  const foeActive = $('foe-active');
  myActive.innerHTML = '';
  foeActive.innerHTML = '';
  if (me.active !== null && me.team[me.active]) {
    myActive.appendChild(cardEl(me.team[me.active].id, { big: true, dyn: me.team[me.active], glow: true }));
  }
  if (foe.active !== null && foe.team[foe.active]) {
    foeActive.appendChild(cardEl(foe.team[foe.active].id, { big: true, dyn: foe.team[foe.active], glow: true }));
  }

  renderBattleTeam($('my-team'), me, (myTurn || forced) && !presentationOpen && !presentationQueue.length);
  renderBattleTeam($('foe-team'), foe, false);

  const activeDyn = me.active !== null ? me.team[me.active] : null;
  const canAct = myTurn && !presentationOpen && !presentationQueue.length && state.phase === 'battle';
  $('btn-attack').disabled = !canAct;
  $('btn-special').disabled = !canAct || !activeDyn || activeDyn.energy < 3;
}

function renderBattleTeam(container, player, canSwitch) {
  container.innerHTML = '';
  player.team.forEach((tc, i) => {
    const pickable = canSwitch && tc.hp > 0 && i !== player.active && state.phase === 'battle';
    container.appendChild(cardEl(tc.id, {
      mini: true, dyn: tc, pickable,
      onclick: pickable ? () => sendMsg({ t: 'action', action: 'switch', cardId: tc.id }) : null
    }));
  });
}

$('btn-attack').onclick = () => sendMsg({ t: 'action', action: 'attack' });
$('btn-special').onclick = () => sendMsg({ t: 'action', action: 'special' });

/* ── Eventos / efeitos ── */
function playEvents(events) {
  let delay = 0;
  for (const ev of events) {
    if (ev.type === 'attack') {
      setTimeout(() => attackFx(ev), delay);
      delay += 250;
    } else if (ev.type === 'cinematic') {
      presentationQueue.push(ev);
    } else if (ev.type === 'gameover') {
      setTimeout(() => showOver(ev.winner), delay + 600);
    }
  }
  if (presentationQueue.length && !presentationOpen) setTimeout(openNextPresentation, delay + 500);
  renderLog();
  if (presentationQueue.length && state && state.phase === 'battle') renderBattle();
}

function attackFx(ev) {
  const targetSide = ev.player === you ? 'foe-active' : 'my-active';
  const attackerSide = ev.player === you ? 'my-active' : 'foe-active';
  const targetEl = $(targetSide).querySelector('.card');
  const attackerEl = $(attackerSide).querySelector('.card');
  const fx = $('fx-layer');
  const arena = $('arena');
  if (attackerEl) {
    const attackClass = ev.special ? 'special-lunge' : 'attack-lunge';
    const directionClass = ev.player === you ? 'attack-from-right' : 'attack-from-left';
    attackerEl.classList.remove('attack-lunge', 'special-lunge', 'attack-from-right', 'attack-from-left');
    void attackerEl.offsetWidth;
    attackerEl.classList.add(attackClass, directionClass);
    setTimeout(() => attackerEl.classList.remove(attackClass, directionClass), ev.special ? 680 : 420);
  }
  if (ev.special || ev.crit) {
    arena.classList.remove('impact');
    void arena.offsetWidth;
    arena.classList.add('impact');
    setTimeout(() => arena.classList.remove('impact'), 420);
  }
  if (targetEl) {
    targetEl.classList.remove('shake');
    void targetEl.offsetWidth;
    targetEl.classList.add('shake');
    const r = targetEl.getBoundingClientRect();
    const fr = fx.getBoundingClientRect();
    const float = document.createElement('div');
    float.className = 'dmg-float' + (ev.crit ? ' crit' : '');
    float.textContent = (ev.crit ? '💥 ' : '-') + ev.dmg;
    float.style.left = (r.left - fr.left + r.width / 2 - 30) + 'px';
    float.style.top = (r.top - fr.top + 20) + 'px';
    fx.appendChild(float);
    setTimeout(() => float.remove(), 1200);
  }
  const beam = document.createElement('div');
  beam.className = 'beam';
  const c = BY_ID[ev.attacker];
  beam.style.setProperty('--beamc', c.colors[0]);
  beam.style.top = ev.player === you ? '45%' : '5%';
  beam.style.height = '50%';
  fx.appendChild(beam);
  setTimeout(() => beam.remove(), 600);
  if (ev.special || ev.crit) {
    const flash = document.createElement('div');
    flash.className = 'flash go';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 600);
  }
  hitSound(ev.crit || ev.special);
}

function renderLog() {
  if (!state) return;
  const log = $('battle-log');
  log.innerHTML = state.log.map(l => '<div>' + escapeHtml(l) + '</div>').join('');
  log.scrollTop = log.scrollHeight;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

/* ── Apresentação original do golpe, integrada à arena ── */
function openNextPresentation() {
  if (presentationOpen || !presentationQueue.length) return;
  const ev = presentationQueue.shift();
  const c = BY_ID[ev.cardId];
  const overlay = $('move-cinematic');
  overlay.classList.remove('hidden', 'is-special', 'is-activation');
  void overlay.offsetWidth;
  overlay.classList.add(ev.reason === 'special' ? 'is-special' : 'is-activation');
  presentationOpen = true;
  $('move-kicker').textContent = ev.reason === 'special' ? 'GOLPE ESPECIAL' : 'ENTRADA NA ARENA';
  $('move-title').textContent = ev.reason === 'special' ? c.move : c.form;
  $('move-sub').textContent = c.name + ' · ' + c.anime;
  if (state && state.phase === 'battle') renderBattle();
  cinematicTimer = setTimeout(() => {
    overlay.classList.add('hidden');
    presentationOpen = false;
    if (presentationQueue.length) setTimeout(openNextPresentation, 180);
    else if (state && state.phase === 'battle') renderBattle();
  }, ev.reason === 'special' ? 1750 : 1000);
}

function closePresentation() {
  clearTimeout(cinematicTimer);
  presentationOpen = false;
  $('move-cinematic').classList.add('hidden');
  if (presentationQueue.length) setTimeout(openNextPresentation, 300);
  else if (state && state.phase === 'battle') renderBattle();
}

/* ── Fim de jogo ── */
function showOver(winner) {
  if (overShown) return;
  overShown = true;
  const won = winner === you;
  $('over-emoji').textContent = won ? '🏆' : '💀';
  $('over-title').textContent = won ? 'VITÓRIA!' : 'DERROTA…';
  $('over-sub').textContent = won
    ? 'Suas cartas lendárias dominaram a arena.'
    : 'Treine com outras transformações e tente de novo!';
  $('btn-rematch').disabled = false;
  $('btn-rematch').textContent = '🔁 Revanche';
  $('over-modal').classList.remove('hidden');
}

$('btn-rematch').onclick = () => {
  sendMsg({ t: 'rematch' });
  $('btn-rematch').disabled = true;
  $('btn-rematch').textContent = 'Aguardando rival… (1/2)';
};

/* ── Utilitários ── */
let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 4000);
}

function hitSound(big) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = big ? 'sawtooth' : 'square';
    o.frequency.setValueAtTime(big ? 160 : 220, audioCtx.currentTime);
    o.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.25);
    g.gain.setValueAtTime(0.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
    o.connect(g).connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + 0.32);
  } catch (_) { /* áudio opcional */ }
}
