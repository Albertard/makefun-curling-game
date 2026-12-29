// Senja Sheet — a complete championship curling match against the Frost skip.
// Four ends, eight stones each, hammer advantage, sweeping and take-outs.
import { ENDS, HACK, HOUSE, PHYSICS, STONES_PER_END, TEAMS, VIEW, seededRandom } from './config.js';
import { anyMoving, isMoving, makeStone, previewPath, scoreEnd, speedOf, stepStones } from './physics.js';
import { planAiShot } from './ai.js';
import { clack, ensureAudio, scoreChime, setSlideLevel, sweepStroke, toggleMute } from './audio.js';
import { drawAim, drawBrush, drawBrushTrail, drawHelp, drawMessage, drawOverlay, drawRink, drawScoreboard, drawStone } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const rng = seededRandom(Number(params.get('seed')) || (Date.now() % 100000));

const state = {
  phase: 'aim', // aim | sliding | endDone | matchDone | paused
  end: 1,
  hammer: 0, // Ember starts with last-stone advantage
  totals: [0, 0],
  endScores: [],
  stones: [],
  stonesLeft: [STONES_PER_END, STONES_PER_END],
  turnTeam: 1,
  thrownThisEnd: 0,
  aimAngle: 0,
  aimSpeed: 322,
  spin: 0.8,
  running: null,
  sweeping: false,
  trail: [],
  message: '',
  messageUntil: 0,
  aiTimer: 0,
  fast: false,
  time: 0,
  lastEnd: null,
  muted: false,
};

function say(text, seconds = 3.2) {
  state.message = text;
  state.messageUntil = state.time + seconds;
  statusEl.textContent = text;
}

function startEnd() {
  state.stones = [];
  state.stonesLeft = [STONES_PER_END, STONES_PER_END];
  state.thrownThisEnd = 0;
  state.turnTeam = 1 - state.hammer; // hammer team throws last
  state.running = null;
  state.trail = [];
  state.phase = 'aim';
  say(`End ${state.end} — ${TEAMS[state.hammer].name} has the hammer`, 3.6);
  maybeAiTurn();
}

function startMatch() {
  state.end = 1;
  state.hammer = 0;
  state.totals = [0, 0];
  state.endScores = [];
  state.lastEnd = null;
  startEnd();
}

function deliver(team, angle, speed, spin, call) {
  const stone = makeStone(team, HACK.x, HACK.y);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.thrown = true;
  state.stones.push(stone);
  state.stonesLeft[team]--;
  state.thrownThisEnd++;
  state.running = stone;
  state.trail = [];
  state.phase = 'sliding';
  say(call ? `${TEAMS[team].name}: ${call}` : `${TEAMS[team].name} delivers`, 2.4);
}

function maybeAiTurn() {
  if (state.phase === 'aim' && state.turnTeam === 1) state.aiTimer = 1.15;
}

function finishStone() {
  state.running = null;
  state.sweeping = false;
  setSlideLevel(0);
  if (state.thrownThisEnd >= STONES_PER_END * 2) {
    finishEnd();
    return;
  }
  state.turnTeam = 1 - state.turnTeam;
  state.phase = 'aim';
  if (state.turnTeam === 0) {
    const left = state.stonesLeft[0];
    say(left === 1 ? 'Your last stone — hammer shot' : `Your stone (${left} left)`, 2.6);
  }
  maybeAiTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.lastEnd = result;
  const scores = [0, 0];
  if (result.team >= 0) {
    scores[result.team] = result.points;
    state.totals[result.team] += result.points;
    state.hammer = 1 - result.team; // scoring team gives up the hammer
  }
  state.endScores.push(scores);
  state.phase = state.end >= ENDS ? 'matchDone' : 'endDone';
  scoreChime(result.team === 0);
  say(result.team < 0 ? 'Blank end — hammer stays' : `${TEAMS[result.team].name} scores ${result.points}`, 5);
}

function nextEnd() {
  state.end++;
  startEnd();
}

function update(dt) {
  state.time += dt;
  if (state.message && state.time > state.messageUntil && state.phase !== 'endDone' && state.phase !== 'matchDone') {
    state.message = '';
  }
  if (state.phase === 'aim' && state.turnTeam === 1 && !shotMode) {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const shot = planAiShot(state.stones, 1, state.stonesLeft[1], rng);
      deliver(1, shot.angle, shot.speed, shot.spin, shot.call);
    }
  }
  if (state.phase !== 'sliding') return;
  const steps = state.fast ? 3 : 1;
  for (let s = 0; s < steps; s++) {
    const events = [];
    const running = state.running;
    if (running) running.swept = state.sweeping && isMoving(running);
    stepStones(state.stones, dt, state.sweeping, events);
    for (const stone of state.stones) {
      if (stone !== running && isMoving(stone)) stone.touched = true;
    }
    if (running && isMoving(running) && state.sweeping) {
      const speed = speedOf(running) || 1;
      state.trail.push({
        x: running.x + (running.vx / speed) * 30,
        y: running.y + (running.vy / speed) * 30,
      });
      if (state.trail.length > 90) state.trail.shift();
      if (Math.random() < dt * 7) sweepStroke();
    }
    for (const event of events) {
      if (event.type === 'clack') {
        clack(event.power);
        if (state.running) state.running.touched = true;
        say(event.power > 0.45 ? 'Big take-out contact!' : 'Stone on stone', 1.8);
      }
      if (event.type === 'retire') say(`Stone removed — ${event.reason}`, 2.2);
    }
  }
  const fastest = Math.max(0, ...state.stones.filter((s) => s.active).map(speedOf));
  setSlideLevel(fastest / 3200);
  if (!anyMoving(state.stones)) finishStone();
}

function draw() {
  ctx.setTransform(canvas.width / VIEW.w, 0, 0, canvas.height / VIEW.h, 0, 0);
  drawRink(ctx);
  drawBrushTrail(ctx, state.trail);
  const counting = new Set(scoreEnd(state.stones).counting);
  for (const stone of state.stones) {
    if (stone.active) drawStone(ctx, stone, counting.has(stone));
  }
  if (state.phase === 'aim' && state.turnTeam === 0) {
    const preview = previewPath(HACK.x, HACK.y, state.aimAngle, state.aimSpeed, state.spin);
    drawStone(ctx, { ...makeStone(0, HACK.x, HACK.y), angle: state.spin }, false);
    drawAim(ctx, state, preview);
  }
  if (state.phase === 'sliding' && state.running && isMoving(state.running)) {
    drawBrush(ctx, state.running, state.sweeping, state.time);
  }
  drawScoreboard(ctx, state);
  drawHelp(ctx, state);
  drawMessage(ctx, state);
  if (state.phase === 'endDone' && state.lastEnd) {
    const r = state.lastEnd;
    drawOverlay(ctx, `End ${state.end} complete`, [
      r.team < 0 ? 'Blank end — no score, hammer retained' : `${TEAMS[r.team].name} counts ${r.points} (gold-ringed stones)`,
      `Match: EMBER ${state.totals[0]} — ${state.totals[1]} FROST`,
      `${TEAMS[state.hammer].name} takes the hammer into end ${state.end + 1}`,
      'Press SPACE for the next end',
    ], r.team === 0 ? '#f2622e' : '#1287a8');
  }
  if (state.phase === 'matchDone') {
    const [a, b] = state.totals;
    drawOverlay(ctx, a === b ? 'Match drawn' : a > b ? 'EMBER wins the sheet!' : 'FROST wins the sheet', [
      `Final: EMBER ${a} — ${b} FROST over ${ENDS} ends`,
      a > b ? 'The hammer told in the end. Champions of the Senja Sheet.' : 'The rival skip read the ice better today.',
      'Press R or SPACE to play a new match',
    ], a >= b ? '#f2622e' : '#1287a8');
  }
  if (state.phase === 'paused') {
    drawOverlay(ctx, 'Paused', ['Press P to return to the ice'], '#9fc6da');
  }
}

// ---- Input: mouse aims, wheel sets weight, Q/E curl, click delivers/sweeps.
function toView(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
  };
}

canvas.addEventListener('pointermove', (event) => {
  if (state.phase !== 'aim' || state.turnTeam !== 0) return;
  const p = toView(event);
  state.aimAngle = Math.max(-0.22, Math.min(0.22, Math.atan2(p.y - HACK.y, Math.max(p.x - HACK.x, 60))));
});

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (state.phase !== 'aim') return;
  state.aimSpeed = clampSpeed(state.aimSpeed - Math.sign(event.deltaY) * 7);
}, { passive: false });

function clampSpeed(v) {
  return Math.max(PHYSICS.throwMin, Math.min(PHYSICS.throwMax, v));
}

canvas.addEventListener('pointerdown', () => {
  ensureAudio();
  if (shotMode) return;
  if (state.phase === 'aim' && state.turnTeam === 0) {
    deliver(0, state.aimAngle, state.aimSpeed, state.spin, null);
  } else if (state.phase === 'sliding') {
    state.sweeping = true;
  } else if (state.phase === 'endDone') nextEnd();
  else if (state.phase === 'matchDone') startMatch();
});
window.addEventListener('pointerup', () => { state.sweeping = false; });

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  ensureAudio();
  if (key === 'm') { state.muted = toggleMute(); say(state.muted ? 'Sound off' : 'Sound on', 1.6); return; }
  if (key === 'r') { startMatch(); return; }
  if (key === 'p') { state.phase = state.phase === 'paused' ? 'aim' : 'paused'; return; }
  if (key === 'f') { state.fast = !state.fast; say(state.fast ? 'Fast-forward on' : 'Fast-forward off', 1.6); return; }
  if (state.phase === 'aim' && state.turnTeam === 0) {
    if (key === 'arrowleft') state.aimAngle = Math.max(-0.22, state.aimAngle - 0.004);
    if (key === 'arrowright') state.aimAngle = Math.min(0.22, state.aimAngle + 0.004);
    if (key === 'arrowup') state.aimSpeed = clampSpeed(state.aimSpeed + 6);
    if (key === 'arrowdown') state.aimSpeed = clampSpeed(state.aimSpeed - 6);
    if (key === 'q') state.spin = Math.max(-1, state.spin - 0.2);
    if (key === 'e') state.spin = Math.min(1, state.spin + 0.2);
  }
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    if (state.phase === 'aim' && state.turnTeam === 0) deliver(0, state.aimAngle, state.aimSpeed, state.spin, null);
    else if (state.phase === 'sliding') state.sweeping = true;
    else if (state.phase === 'endDone') nextEnd();
    else if (state.phase === 'matchDone') startMatch();
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') state.sweeping = false;
});

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// ---- Staged scenes for screenshots: real game state, rendered by this code.
function place(team, x, y, angle = 0.6) {
  const stone = makeStone(team, x, y);
  stone.thrown = true;
  stone.touched = true;
  stone.angle = angle;
  state.stones.push(stone);
  return stone;
}

function brushArc(x0, y0, x1, y1, bend) {
  state.trail = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    state.trail.push({
      x: x0 + (x1 - x0) * t,
      y: y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bend,
    });
  }
}

function stageShot(name) {
  state.end = 3;
  state.totals = [4, 3];
  state.endScores = [[2, 0], [0, 3]];
  state.hammer = 0;
  if (name === 'cover') {
    // Mid-end, hammer in hand: guards up, both teams in the house, a swept draw running.
    state.stonesLeft = [2, 1];
    state.turnTeam = 0;
    place(1, HOUSE.x - 252, HOUSE.y - 46, 1.2);       // frost guard
    place(0, HOUSE.x - 218, HOUSE.y + 88, 2.4);       // ember guard
    place(1, HOUSE.x - 58, HOUSE.y - 72, 0.4);
    place(0, HOUSE.x + 34, HOUSE.y + 58, 2.9);
    place(1, HOUSE.x + 86, HOUSE.y - 20, 1.7);
    place(0, HOUSE.x - 16, HOUSE.y + 6, 0.9);         // shot stone near button
    const running = place(0, 700, 438, 2.2);
    running.vx = 215; running.vy = -38; running.spin = 0.8;
    state.running = running;
    state.sweeping = true;
    state.phase = 'sliding';
    brushArc(250, 540, 736, 428, 30);
    say('EMBER sweeping the draw — hold to bend it home', 99);
  } else if (name === 'aim') {
    state.stonesLeft = [5, 4];
    state.turnTeam = 0;
    state.phase = 'aim';
    place(1, HOUSE.x - 240, HOUSE.y + 30, 1.1);
    place(0, HOUSE.x - 70, HOUSE.y - 88, 2.2);
    place(1, HOUSE.x + 22, HOUSE.y + 34, 0.3);
    place(0, HOUSE.x + 96, HOUSE.y - 64, 2.8);
    state.aimAngle = -0.045;
    state.aimSpeed = 316;
    state.spin = 0.8;
    say('Your stone — draw around the guard to the button', 99);
  } else if (name === 'takeout') {
    state.end = 4;
    state.totals = [5, 5];
    state.endScores = [[2, 0], [0, 3], [3, 2]];
    state.hammer = 1;
    state.stonesLeft = [1, 1];
    state.turnTeam = 1;
    place(0, HOUSE.x - 190, HOUSE.y - 120, 0.8);
    place(1, HOUSE.x - 96, HOUSE.y + 96, 2.6);
    place(0, HOUSE.x - 8, HOUSE.y - 14, 1.9);         // ember shot stone
    place(1, HOUSE.x + 64, HOUSE.y + 70, 0.2);
    place(0, HOUSE.x + 118, HOUSE.y - 44, 2.1);
    const running = place(1, HOUSE.x - 118, HOUSE.y + 44, 1.4);
    running.vx = 300; running.vy = -128; running.spin = -0.4;
    state.running = running;
    state.sweeping = true;
    state.phase = 'sliding';
    brushArc(360, 560, HOUSE.x - 92, HOUSE.y + 30, -34);
    say('FROST take-out weight — coming for the shot stone', 99);
  } else if (name === 'score') {
    state.end = 3;
    state.stonesLeft = [0, 0];
    place(1, HOUSE.x - 238, HOUSE.y - 30, 1.0);
    place(0, HOUSE.x - 44, HOUSE.y + 66, 2.3);
    place(1, HOUSE.x + 78, HOUSE.y - 58, 0.5);
    place(0, HOUSE.x + 12, HOUSE.y - 10, 1.6);
    place(0, HOUSE.x - 26, HOUSE.y + 30, 2.9);
    place(1, HOUSE.x + 128, HOUSE.y + 44, 0.9);
    brushArc(420, 470, HOUSE.x - 60, HOUSE.y + 52, 20);
    state.lastEnd = scoreEnd(state.stones);
    state.endScores = [[2, 0], [0, 3], [3, 0]];
    state.totals = [7, 3];
    state.hammer = 1;
    state.phase = 'endDone';
    say('EMBER counts 3 — gold-ringed stones', 99);
  }
}

if (shotMode) stageShot(shotMode);
else startMatch();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shotMode && state.phase !== 'paused') update(dt);
  else state.time += dt;
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
