// The Frost skip: reads the house, then calls a draw, a guard or a take-out.
import { HACK, HOUSE, PHYSICS, STONE_R } from './config.js';
import { distanceToButton, inHouse } from './physics.js';

function speedToReach(distance, extra = 0) {
  // Invert the friction model: v^2 = 2 * drag * distance.
  return Math.sqrt(2 * PHYSICS.friction * Math.max(distance, 1)) + extra;
}

// Choose a shot for `team`. Returns angle, speed, spin and the call, in the
// same terms the player's own delivery uses, with human-sized errors mixed in.
export function planAiShot(stones, team, stonesLeft, rng) {
  const live = stones.filter((s) => s.active);
  const mine = live.filter((s) => s.team === team && inHouse(s));
  const theirs = live.filter((s) => s.team !== team && inHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const guards = live.filter((s) => s.team !== team && !inHouse(s) && s.x > HOUSE.x - 330 && s.x < HOUSE.x - 120);
  const err = () => (rng() + rng() - 1); // centred, roughly bell-shaped
  let call;
  let target;
  let speed;
  let spin = rng() < 0.5 ? -0.8 : 0.8;

  if (theirs.length && (!mine.length || distanceToButton(theirs[0]) < distanceToButton(mine[0]))) {
    // Opponent counts: hit their best stone, unless it hides behind a guard.
    const victim = theirs[0];
    const hidden = guards.some((g) => Math.abs(g.y - victim.y) < STONE_R * 2.4);
    if (hidden && stonesLeft > 1) {
      call = 'Draw around the guard';
      target = { x: HOUSE.x - 30, y: HOUSE.y + (victim.y < HOUSE.y ? 74 : -74) };
      speed = speedToReach(Math.hypot(target.x - HACK.x, target.y - HACK.y));
      spin = victim.y < HOUSE.y ? 0.9 : -0.9;
    } else {
      call = stonesLeft === 1 ? 'Take-out for the end' : 'Take-out';
      target = { x: victim.x, y: victim.y };
      speed = speedToReach(Math.hypot(victim.x - HACK.x, victim.y - HACK.y), 62 + rng() * 26);
      spin *= 0.45;
    }
  } else if (mine.length && stonesLeft > 2) {
    call = 'Guard the count';
    target = { x: HOUSE.x - 235, y: HOUSE.y + err() * 60 };
    speed = speedToReach(Math.hypot(target.x - HACK.x, target.y - HACK.y));
  } else if (mine.length) {
    call = 'Draw for another';
    target = { x: HOUSE.x + err() * 55, y: HOUSE.y + err() * 85 };
    speed = speedToReach(Math.hypot(target.x - HACK.x, target.y - HACK.y));
  } else {
    call = stonesLeft === 1 ? 'Draw to the button' : 'Draw to the house';
    target = { x: HOUSE.x + err() * 30, y: HOUSE.y + err() * 55 };
    speed = speedToReach(Math.hypot(target.x - HACK.x, target.y - HACK.y));
  }

  // Aim off for the curl so the stone bends back onto the called line.
  const travel = Math.hypot(target.x - HACK.x, target.y - HACK.y);
  const curlDrift = spin * 46 * (travel / 900);
  const aimY = target.y - curlDrift;
  const angle = Math.atan2(aimY - HACK.y, target.x - HACK.x) + err() * 0.0062;
  const thrownSpeed = Math.max(PHYSICS.throwMin, Math.min(PHYSICS.throwMax, speed + err() * 11));
  return { call, angle, speed: thrownSpeed, spin, target };
}
