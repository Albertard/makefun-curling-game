// Drawing the Senja Sheet: dusk rink, pebbled ice, house rings, granite
// stones with coloured handles, brush trails and the championship scoreboard.
import { BACK_X, HACK, HOG_X, HOUSE, SHEET, STONE_R, TEAMS, VIEW, seededRandom, weightName } from './config.js';

const pebbles = (() => {
  const rng = seededRandom(20261229);
  return Array.from({ length: 900 }, () => ({
    x: SHEET.x + rng() * SHEET.w,
    y: SHEET.y + rng() * SHEET.h,
    r: 0.6 + rng() * 1.5,
    a: 0.05 + rng() * 0.13,
  }));
})();

const crowd = (() => {
  const rng = seededRandom(777);
  return Array.from({ length: 260 }, (_, i) => ({
    x: 30 + rng() * (VIEW.w - 60),
    y: i % 2 ? 8 + rng() * 30 : VIEW.h - 38 + rng() * 30,
    hue: [18, 200, 42, 340, 150][Math.floor(rng() * 5)],
    r: 2.4 + rng() * 2.2,
  }));
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawRink(ctx) {
  const hall = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  hall.addColorStop(0, '#1b2440');
  hall.addColorStop(0.5, '#141c30');
  hall.addColorStop(1, '#0e1424');
  ctx.fillStyle = hall;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  for (const fan of crowd) {
    ctx.fillStyle = `hsla(${fan.hue}, 55%, 62%, 0.5)`;
    ctx.beginPath(); ctx.arc(fan.x, fan.y, fan.r, 0, 6.29); ctx.fill();
  }
  // Warm boards around the ice, lit like a hall at dusk.
  ctx.fillStyle = '#5a3d24';
  roundRect(ctx, SHEET.x - 18, SHEET.y - 18, SHEET.w + 36, SHEET.h + 36, 26); ctx.fill();
  ctx.fillStyle = '#7a5533';
  roundRect(ctx, SHEET.x - 12, SHEET.y - 12, SHEET.w + 24, SHEET.h + 24, 20); ctx.fill();
  const ice = ctx.createLinearGradient(SHEET.x, 0, SHEET.x + SHEET.w, 0);
  ice.addColorStop(0, '#dceef5');
  ice.addColorStop(0.55, '#eef7fa');
  ice.addColorStop(1, '#d7e9f2');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 14); ctx.fill();
  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 14); ctx.clip();
  for (const p of pebbles) {
    ctx.fillStyle = `rgba(90, 140, 170, ${p.a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  // Faint skate arcs frozen into the surface.
  ctx.strokeStyle = 'rgba(120, 165, 190, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(300 + i * 130, 180 + (i % 3) * 170, 90 + i * 14, 0.4, 2.4);
    ctx.stroke();
  }
  drawLines(ctx);
  drawHouse(ctx);
  ctx.restore();
  drawHack(ctx);
}

function drawLines(ctx) {
  ctx.lineWidth = 3;
  // Centre line and tee line.
  ctx.strokeStyle = 'rgba(70, 110, 150, 0.55)';
  ctx.beginPath(); ctx.moveTo(SHEET.x + 8, HOUSE.y); ctx.lineTo(SHEET.x + SHEET.w - 8, HOUSE.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(HOUSE.x, SHEET.y + 8); ctx.lineTo(HOUSE.x, SHEET.y + SHEET.h - 8); ctx.stroke();
  // Hog line: a stone must fully cross it to stay in play.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(HOG_X, SHEET.y + 6); ctx.lineTo(HOG_X, SHEET.y + SHEET.h - 6); ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', HOG_X, SHEET.y + 28);
  // Back line behind the house.
  ctx.strokeStyle = 'rgba(70, 110, 150, 0.8)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(BACK_X, SHEET.y + 6); ctx.lineTo(BACK_X, SHEET.y + SHEET.h - 6); ctx.stroke();
  ctx.fillStyle = 'rgba(50, 85, 120, 0.9)';
  ctx.fillText('BACK', BACK_X - 4, SHEET.y + 28);
  // Free-guard zone tint between hog line and house.
  ctx.fillStyle = 'rgba(242, 98, 46, 0.05)';
  ctx.fillRect(HOG_X, HOUSE.y - HOUSE.rings[0], HOUSE.x - HOUSE.rings[0] - HOG_X, HOUSE.rings[0] * 2);
}

function drawHouse(ctx) {
  const fills = ['#14608a', '#f4fafc', '#d84a35', '#f4fafc'];
  HOUSE.rings.forEach((r, i) => {
    ctx.fillStyle = fills[i];
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(30, 60, 90, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  ctx.fillStyle = '#d84a35';
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 5, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(20, 70, 105, 0.85)';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE HOUSE', HOUSE.x, HOUSE.y - HOUSE.rings[0] - 12);
}

function drawHack(ctx) {
  ctx.fillStyle = '#33414f';
  roundRect(ctx, HACK.x - 34, HACK.y - 26, 22, 52, 6); ctx.fill();
  ctx.fillStyle = '#f2b04a';
  ctx.fillRect(HACK.x - 30, HACK.y - 20, 5, 40);
  ctx.fillStyle = 'rgba(50, 85, 120, 0.9)';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HACK', HACK.x - 23, HACK.y - 40);
}

// The polished path a brush leaves: wide, pale and fading behind the stone.
export function drawBrushTrail(ctx, trail) {
  if (trail.length < 2) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 1; i < trail.length; i++) {
    const age = i / trail.length;
    ctx.strokeStyle = `rgba(120, 185, 225, ${0.18 + age * 0.55})`;
    ctx.lineWidth = 12 + age * 26;
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(trail[i].x, trail[i].y);
    ctx.stroke();
  }
  // Brush-head streaks across the trail.
  ctx.strokeStyle = 'rgba(140, 190, 220, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 2; i < trail.length; i += 2) {
    const p = trail[i];
    ctx.beginPath();
    ctx.moveTo(p.x - 13, p.y - 7);
    ctx.lineTo(p.x + 13, p.y + 7);
    ctx.stroke();
  }
}

export function drawStone(ctx, stone, counting) {
  const team = TEAMS[stone.team];
  ctx.fillStyle = 'rgba(25, 50, 75, 0.28)';
  ctx.beginPath(); ctx.ellipse(stone.x + 3, stone.y + 5, STONE_R, STONE_R * 0.82, 0, 0, 6.29); ctx.fill();
  const granite = ctx.createRadialGradient(stone.x - 5, stone.y - 6, 3, stone.x, stone.y, STONE_R);
  granite.addColorStop(0, '#9aa7b1');
  granite.addColorStop(0.65, '#626e78');
  granite.addColorStop(1, '#3d464f');
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R, 0, 6.29); ctx.fill();
  ctx.strokeStyle = counting ? '#ffd34d' : 'rgba(20, 30, 40, 0.55)';
  ctx.lineWidth = counting ? 3.5 : 1.6;
  ctx.stroke();
  // Coloured top and handle, turning with the stone's rotation.
  ctx.fillStyle = team.color;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R * 0.62, 0, 6.29); ctx.fill();
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.angle);
  ctx.fillStyle = team.dark;
  roundRect(ctx, -9, -3.4, 18, 6.8, 3.4); ctx.fill();
  ctx.fillStyle = team.light;
  ctx.beginPath(); ctx.arc(9, 0, 2.6, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.arc(stone.x - 6, stone.y - 7, 3.2, 0, 6.29); ctx.fill();
}

export function drawBrush(ctx, stone, sweeping, time) {
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const wag = Math.sin(time * (sweeping ? 26 : 7)) * (sweeping ? 15 : 5);
  const bx = stone.x + ux * (STONE_R + 20) - uy * wag;
  const by = stone.y + uy * (STONE_R + 20) + ux * wag;
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - uy * 46, by + ux * 46 - 34);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(Math.atan2(uy, ux));
  ctx.fillStyle = sweeping ? '#f2b04a' : '#c98d3d';
  roundRect(ctx, -8, -17, 16, 34, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(90, 55, 15, 0.7)';
  ctx.lineWidth = 1.6;
  for (let i = -14; i <= 14; i += 5) {
    ctx.beginPath(); ctx.moveTo(-8, i); ctx.lineTo(8, i); ctx.stroke();
  }
  ctx.restore();
  if (sweeping) {
    ctx.fillStyle = '#0a5468';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SWEEP!', bx, by - 34);
  }
}

export function drawAim(ctx, state, preview) {
  const { aimAngle, aimSpeed, spin } = state;
  ctx.strokeStyle = 'rgba(242, 98, 46, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 8]);
  ctx.beginPath();
  ctx.moveTo(HACK.x, HACK.y);
  ctx.lineTo(HACK.x + Math.cos(aimAngle) * 150, HACK.y + Math.sin(aimAngle) * 150);
  ctx.stroke();
  ctx.setLineDash([]);
  // Predicted curl path and resting spot.
  preview.points.forEach((p, i) => {
    ctx.fillStyle = `rgba(242, 98, 46, ${0.25 + (i / Math.max(preview.points.length, 1)) * 0.6})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, 6.29); ctx.fill();
  });
  ctx.strokeStyle = '#f2622e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(preview.rest.x, preview.rest.y, STONE_R, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#a83a12';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('rest', preview.rest.x, preview.rest.y - STONE_R - 8);
  // Weight and curl read-out beside the hack.
  const label = `${weightName(aimSpeed)}  ·  curl ${spin < -0.1 ? '◀ in-turn' : spin > 0.1 ? 'out-turn ▶' : 'straight'}`;
  ctx.font = '800 19px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 30;
  ctx.fillStyle = 'rgba(16, 24, 39, 0.88)';
  roundRect(ctx, HACK.x - 40, HACK.y + 92, w, 38, 10); ctx.fill();
  ctx.fillStyle = '#ffd9c4';
  ctx.textAlign = 'left';
  ctx.fillText(label, HACK.x - 25, HACK.y + 117);
  // Power bar.
  const frac = (aimSpeed - 205) / 250;
  ctx.fillStyle = 'rgba(16, 24, 39, 0.88)';
  roundRect(ctx, HACK.x - 40, HACK.y + 140, 300, 22, 9); ctx.fill();
  const grad = ctx.createLinearGradient(HACK.x - 40, 0, HACK.x + 260, 0);
  grad.addColorStop(0, '#2e9e6b'); grad.addColorStop(0.6, '#f2b04a'); grad.addColorStop(1, '#d84a35');
  ctx.fillStyle = grad;
  roundRect(ctx, HACK.x - 36, HACK.y + 144, 292 * Math.max(0.03, Math.min(1, frac)), 14, 7); ctx.fill();
}

function stonePips(ctx, x, y, left, team) {
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i < left ? TEAMS[team].color : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(x + i * 19, y, 7, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

// Top scoreboard: end, hammer, totals, stones left and the per-end table.
export function drawScoreboard(ctx, state) {
  ctx.fillStyle = 'rgba(13, 20, 35, 0.94)';
  roundRect(ctx, 54, 34, VIEW.w - 108, 60, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(242, 176, 74, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd34d';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText('SENJA SHEET', 76, 66);
  ctx.fillStyle = '#cfe3ef';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('Championship Curling', 76, 86);
  // End and hammer, centre stage.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText(`END ${Math.min(state.end, 4)} / 4`, 520, 66);
  const hammerTeam = TEAMS[state.hammer];
  ctx.fillStyle = hammerTeam.light;
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(`HAMMER (last stone): ${hammerTeam.name}`, 520, 87);
  // Team totals with stones remaining.
  [0, 1].forEach((team) => {
    const x = team === 0 ? 640 : 950;
    ctx.textAlign = 'left';
    ctx.fillStyle = TEAMS[team].color;
    ctx.beginPath(); ctx.arc(x + 10, 56, 10, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(`${TEAMS[team].name}  ${state.totals[team]}`, x + 28, 65);
    stonePips(ctx, x + 34, 83, state.stonesLeft[team], team);
  });
  drawEndTable(ctx, state);
}

function drawEndTable(ctx, state) {
  const x = 54;
  const y = VIEW.h - 92;
  ctx.fillStyle = 'rgba(13, 20, 35, 0.92)';
  roundRect(ctx, x, y, 430, 78, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(160, 200, 225, 0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fc6da';
  ctx.fillText('END', x + 16, y + 24);
  for (let e = 0; e < 4; e++) {
    ctx.textAlign = 'center';
    ctx.fillStyle = e + 1 === state.end ? '#ffd34d' : '#9fc6da';
    ctx.fillText(String(e + 1), x + 130 + e * 52, y + 24);
  }
  ctx.fillStyle = '#9fc6da';
  ctx.fillText('TOTAL', x + 372, y + 24);
  [0, 1].forEach((team) => {
    const rowY = y + 47 + team * 24;
    ctx.textAlign = 'left';
    ctx.fillStyle = TEAMS[team].color;
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillText(TEAMS[team].name, x + 16, rowY);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    for (let e = 0; e < 4; e++) {
      const v = state.endScores[e] ? state.endScores[e][team] : '–';
      ctx.fillText(String(v), x + 130 + e * 52, rowY);
    }
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText(String(state.totals[team]), x + 372, rowY);
  });
}

export function drawMessage(ctx, state) {
  if (!state.message) return;
  ctx.font = '800 21px system-ui, sans-serif';
  const w = ctx.measureText(state.message).width + 44;
  const x = (VIEW.w - w) / 2;
  ctx.fillStyle = 'rgba(13, 20, 35, 0.9)';
  roundRect(ctx, x, VIEW.h - 148, w, 44, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(242, 176, 74, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe9c9';
  ctx.textAlign = 'center';
  ctx.fillText(state.message, VIEW.w / 2, VIEW.h - 119);
}

export function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(13, 20, 35, 0.88)';
  roundRect(ctx, 500, VIEW.h - 92, VIEW.w - 500 - 54, 78, 12); ctx.fill();
  ctx.fillStyle = '#cfe3ef';
  ctx.font = '600 15.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = state.phase === 'aim'
    ? ['Mouse aims · wheel / ↑↓ sets weight · Q/E curl · click or SPACE delivers',
       'Then hold mouse or SPACE to sweep: farther and straighter. H help · M sound']
    : state.phase === 'sliding'
      ? ['Hold mouse or SPACE to sweep the running stone — it bends less and runs long.',
         'F fast-forward · P pause · R new match · M sound']
      : ['SPACE continues · R new match · H help · M sound',
         'Closest stone counts; every stone nearer than the rival best scores.'];
  lines.forEach((line, i) => ctx.fillText(line, 522, VIEW.h - 58 + i * 26));
}

export function drawOverlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(10, 16, 28, 0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 620;
  const h = 120 + lines.length * 38;
  const x = (VIEW.w - w) / 2;
  const y = (VIEW.h - h) / 2;
  ctx.fillStyle = '#16213a';
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = accent || '#f2b04a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(title, VIEW.w / 2, y + 62);
  ctx.fillStyle = '#e8f2f8';
  ctx.font = '600 22px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, y + 112 + i * 38));
}
