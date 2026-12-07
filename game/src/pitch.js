// Sawah Strikers — pitch rendering: grass, markings, goals, stands and crowd.
// One job: draw everything that never moves (plus the crowd's reaction).

import { GOAL, PITCH, VIEW } from './config.js';
import { makeRng, range } from './rng.js';

// Crowd dots are fixed per seed so screenshots are reproducible.
export function buildCrowd(seed, count = 260) {
  const rng = makeRng(seed);
  const dots = [];
  const cols = ['#f5f0e6', '#ffd23f', '#7ec8ff', '#ff9d9d', '#b8ff9d', '#e8b8ff', '#ffffff'];
  for (let i = 0; i < count; i++) {
    const side = Math.floor(rng() * 4); // 0 top, 1 bottom, 2 left, 3 right
    let x, y;
    if (side === 0) { x = range(rng, 30, VIEW.w - 30); y = range(rng, 14, PITCH.y - 22); }
    else if (side === 1) { x = range(rng, 30, VIEW.w - 30); y = range(rng, PITCH.bottom + 22, VIEW.h - 14); }
    else if (side === 2) { x = range(rng, 14, PITCH.x - 26); y = range(rng, 30, VIEW.h - 30); }
    else { x = range(rng, PITCH.right + 26, VIEW.w - 14); y = range(rng, 30, VIEW.h - 30); }
    dots.push({ x, y, c: cols[Math.floor(rng() * cols.length)], ph: rng() * Math.PI * 2, s: range(rng, 2.2, 3.6) });
  }
  return dots;
}

export function drawPitch(ctx, crowd, excitement, t) {
  // Surround: dark green stands.
  ctx.fillStyle = '#0d3d1a';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Running track ring around the pitch.
  ctx.fillStyle = '#b3541e';
  roundRect(ctx, PITCH.x - 18, PITCH.y - 18, PITCH.w + 36, PITCH.h + 36, 10);
  ctx.fill();

  // Grass with mowing stripes.
  const stripes = 11;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2fae4e' : '#28a047';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / stripes, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }

  // Crowd: dots that jump when excitement is high (after a goal).
  for (const d of crowd) {
    const jump = excitement > 0 ? Math.abs(Math.sin(t * 9 + d.ph)) * 7 * excitement : 0;
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y - jump, d.s, 0, Math.PI * 2);
    ctx.fill();
  }

  // White markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(PITCH.cx, PITCH.y); ctx.lineTo(PITCH.cx, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, 78, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes, six-yard boxes, penalty spots and arcs, both ends.
  for (const dir of [-1, 1]) {
    const gx = dir < 0 ? PITCH.x : PITCH.right;
    const s = (v) => gx + dir * v;
    ctx.strokeRect(Math.min(s(0), s(150)), PITCH.cy - 165, 150, 330);
    ctx.strokeRect(Math.min(s(0), s(58)), PITCH.cy - 92, 58, 184);
    ctx.beginPath(); ctx.arc(s(108), PITCH.cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s(108), PITCH.cy, 62, dir < 0 ? -0.93 : Math.PI - 0.93, dir < 0 ? 0.93 : Math.PI + 0.93); ctx.stroke();
    // Corner arcs.
    const cyTop = PITCH.y, cyBot = PITCH.bottom;
    ctx.beginPath(); ctx.arc(dir < 0 ? PITCH.x : PITCH.right, cyTop, 12, dir < 0 ? 0 : Math.PI / 2, dir < 0 ? Math.PI / 2 : Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(dir < 0 ? PITCH.x : PITCH.right, cyBot, 12, dir < 0 ? -Math.PI / 2 : Math.PI, dir < 0 ? 0 : Math.PI * 1.5); ctx.stroke();
  }

  // Goals: white posts + net, drawn outside the touchline.
  for (const dir of [-1, 1]) {
    const gx = dir < 0 ? PITCH.x : PITCH.right;
    const nx = gx + dir * GOAL.depth;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = PITCH.cy - GOAL.half + (i * GOAL.half * 2) / 4;
      ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(nx, y); ctx.stroke();
    }
    for (let i = 0; i <= 3; i++) {
      const x = gx + dir * ((i * GOAL.depth) / 3);
      ctx.beginPath(); ctx.moveTo(x, PITCH.cy - GOAL.half); ctx.lineTo(x, PITCH.cy + GOAL.half); ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, PITCH.cy - GOAL.half); ctx.lineTo(nx, PITCH.cy - GOAL.half);
    ctx.lineTo(nx, PITCH.cy + GOAL.half); ctx.lineTo(gx, PITCH.cy + GOAL.half);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(gx, PITCH.cy - GOAL.half, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gx, PITCH.cy + GOAL.half, 5, 0, Math.PI * 2); ctx.fill();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
