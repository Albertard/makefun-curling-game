// Stone physics: ice friction, rotational curl, sweeping and granite collisions.
import { BACK_X, HOG_X, HOUSE, PHYSICS, SHEET, STONE_R } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: Math.random() * 6.28, active: true, thrown: false, swept: false };
}

export function speedOf(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function isMoving(stone) {
  return stone.active && speedOf(stone) > PHYSICS.minSpeed;
}

export function anyMoving(stones) {
  return stones.some(isMoving);
}

// One physics step. `sweeping` is true while a brush works ahead of the running stone.
export function stepStones(stones, dt, sweeping, events) {
  for (const stone of stones) {
    if (!stone.active) continue;
    const speed = speedOf(stone);
    if (speed <= PHYSICS.minSpeed) { stone.vx = 0; stone.vy = 0; continue; }
    const ux = stone.vx / speed;
    const uy = stone.vy / speed;
    // Curl: rotation bites harder as the stone slows, so the bend comes late.
    const curlScale = Math.min(1.6, 190 / Math.max(speed, 60));
    const curl = stone.spin * PHYSICS.curlAccel * curlScale * (sweeping && stone.swept ? PHYSICS.sweptCurl : 1);
    stone.vx += -uy * curl * dt;
    stone.vy += ux * curl * dt;
    // Friction always opposes travel; a swept stone keeps its speed longer.
    const drag = sweeping && stone.swept ? PHYSICS.sweptFriction : PHYSICS.friction;
    const next = Math.max(0, speed - drag * dt);
    const now = speedOf(stone) || 1;
    stone.vx = (stone.vx / now) * next;
    stone.vy = (stone.vy / now) * next;
    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    stone.angle += stone.spin * dt * 1.7;
    if (next <= PHYSICS.minSpeed) { stone.vx = 0; stone.vy = 0; }
  }
  collideStones(stones, events);
  retireOutStones(stones, events);
}

// Equal-mass elastic collisions: exchange the velocity along the line of centres.
function collideStones(stones, events) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i];
      const b = stones[j];
      if (!a.active || !b.active) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = STONE_R * 2;
      if (dist === 0 || dist >= min) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (min - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel >= 0) continue;
      const impulse = (-(1 + PHYSICS.restitution) * rel) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      // A struck stone picks up a whisper of the thrower's rotation.
      b.spin += a.spin * 0.25;
      a.spin *= 0.55;
      events.push({ type: 'clack', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: Math.min(1, Math.abs(rel) / 260) });
    }
  }
}

// Stones that leave the sheet, cross the back line, or stop short of the hog line
// without touching another stone are removed from play.
function retireOutStones(stones, events) {
  for (const stone of stones) {
    if (!stone.active || !stone.thrown) continue;
    const outSide = stone.y < SHEET.y + STONE_R * 0.4 || stone.y > SHEET.y + SHEET.h - STONE_R * 0.4;
    const outBack = stone.x - STONE_R > BACK_X;
    const shortOfHog = !isMoving(stone) && stone.x + STONE_R < HOG_X && !stone.touched;
    if (outSide || outBack || shortOfHog) {
      stone.active = false;
      stone.vx = 0; stone.vy = 0;
      events.push({ type: 'retire', x: stone.x, y: stone.y, reason: outBack ? 'through the house' : shortOfHog ? 'short of the hog line' : 'out the side' });
    }
  }
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y);
}

export function inHouse(stone) {
  return stone.active && distanceToButton(stone) <= HOUSE.rings[0] + STONE_R;
}

// End scoring: the team with the closest stone counts every stone nearer than
// the opponent's best. A blank end scores nothing and keeps the hammer.
export function scoreEnd(stones) {
  const live = stones.filter(inHouse).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (!live.length) return { team: -1, points: 0, counting: [] };
  const winner = live[0].team;
  const counting = [];
  for (const stone of live) {
    if (stone.team !== winner) break;
    counting.push(stone);
  }
  return { team: winner, points: counting.length, counting };
}

// Simulate a delivery without touching the real stones, for the aim preview.
export function previewPath(x, y, angle, speed, spin) {
  const ghost = [makeStone(0, x, y)];
  ghost[0].vx = Math.cos(angle) * speed;
  ghost[0].vy = Math.sin(angle) * speed;
  ghost[0].spin = spin;
  ghost[0].thrown = true;
  ghost[0].touched = true;
  const points = [];
  const events = [];
  for (let t = 0; t < 7 && isMoving(ghost[0]); t += 1 / 60) {
    stepStones(ghost, 1 / 60, false, events);
    if (points.length === 0 || Math.hypot(ghost[0].x - points[points.length - 1].x, ghost[0].y - points[points.length - 1].y) > 34) {
      points.push({ x: ghost[0].x, y: ghost[0].y });
    }
  }
  return { points, rest: { x: ghost[0].x, y: ghost[0].y } };
}
