// Sawah Strikers — players: creation, movement, stamina, AI teammates,
// pressing opponents, diving keepers, passing, shooting and tackling.
// One job: decide where every player runs and what they do with the ball.

import { BALL_R, FORMATION, GOAL, PITCH, PLAYER_R, SPEEDS, STAMINA, TEAMS } from './config.js';
import { kickBall } from './ball.js';

export function createTeam(teamKey) {
  const team = TEAMS[teamKey];
  return FORMATION.map((slot, i) => ({
    team: teamKey, role: slot.role, num: i + 1,
    fx: slot.fx, fy: slot.fy,
    x: 0, y: 0, vx: 0, vy: 0,
    facing: team.attack > 0 ? 0 : Math.PI,
    stamina: STAMINA.max, sprinting: false,
    pressTimer: 0, stealCooldown: 0,
    controlled: false,
  }));
}

function teamGoalX(teamKey) {
  return TEAMS[teamKey].attack > 0 ? PITCH.right : PITCH.x;
}
function ownGoalX(teamKey) {
  return TEAMS[teamKey].attack > 0 ? PITCH.x : PITCH.right;
}

// Place a team on its formation anchors. `kickoffTeam` starts at the centre spot.
export function placeFormation(players, kickoffTeamKey) {
  for (const p of players) {
    const attack = TEAMS[p.team].attack;
    const fx = attack > 0 ? p.fx : 1 - p.fx;
    p.x = PITCH.x + fx * PITCH.w;
    p.y = PITCH.y + p.fy * PITCH.h;
    p.vx = 0; p.vy = 0;
    p.facing = attack > 0 ? 0 : Math.PI;
    p.stamina = STAMINA.max; p.pressTimer = 0; p.stealCooldown = 0;
  }
  if (kickoffTeamKey) {
    const fw = players.find((p) => p.team === kickoffTeamKey && p.role === 'forward');
    if (fw) { fw.x = PITCH.cx - TEAMS[kickoffTeamKey].attack * 26; fw.y = PITCH.cy; }
  }
}

function clampToPitch(p) {
  p.x = Math.max(PITCH.x + PLAYER_R, Math.min(PITCH.right - PLAYER_R, p.x));
  p.y = Math.max(PITCH.y + PLAYER_R, Math.min(PITCH.bottom - PLAYER_R, p.y));
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const s = Math.min(speed, d * 6);
  p.vx = (dx / d) * s; p.vy = (dy / d) * s;
  p.facing = Math.atan2(dy, dx);
  p.x += p.vx * dt; p.y += p.vy * dt;
  clampToPitch(p);
}

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function nearestTo(players, x, y) {
  let best = null, bd = Infinity;
  for (const p of players) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }
  return best;
}

// --- actions the controlled player (or AI) can take with the ball -------------

export function choosePassTarget(carrier, mates) {
  // Best mate: ahead of the carrier, well aligned with its run, and open.
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    if (m === carrier || m.role === 'keeper') continue;
    const dx = m.x - carrier.x, dy = m.y - carrier.y;
    const d = Math.hypot(dx, dy);
    if (d < 30 || d > 620) continue;
    const align = (dx * Math.cos(carrier.facing) + dy * Math.sin(carrier.facing)) / d;
    const forward = (dx * TEAMS[carrier.team].attack) / d; // progress up the pitch
    const score = align * 1.4 + forward * 1.2 - d / 900;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

export function doPass(ball, carrier, mates, audio) {
  const target = choosePassTarget(carrier, mates);
  if (!target) return false;
  // Lead the receiver slightly along its motion.
  const tx = target.x + target.vx * 0.25, ty = target.y + target.vy * 0.25;
  kickBall(ball, tx, ty, SPEEDS.pass, 0);
  if (audio) audio.pass();
  return true;
}

export function doShoot(ball, carrier, aimY, audio) {
  const gx = teamGoalX(carrier.team);
  const gy = aimY == null
    ? PITCH.cy + (carrier.y > PITCH.cy ? -26 : 26) // aim at the far corner by default
    : Math.max(PITCH.cy - GOAL.half + 12, Math.min(PITCH.cy + GOAL.half - 12, aimY));
  kickBall(ball, gx, gy, SPEEDS.shoot, 190); // lofted: the ball rises, then drops
  if (audio) audio.kick(1);
}

// --- per-tick update -----------------------------------------------------------

export function updatePlayers(state, dt, input, audio) {
  const { home, away, ball } = state;
  const all = [...home, ...away];
  const carrier = ball.owner;

  // Controlled player: the nearest home outfielder to the ball (or the carrier).
  let controlled = null;
  if (carrier && carrier.team === 'home') controlled = carrier;
  else {
    const outfield = home.filter((p) => p.role !== 'keeper');
    controlled = nearestTo(outfield, ball.x, ball.y);
  }
  for (const p of home) p.controlled = (p === controlled);

  for (const p of all) {
    if (p.stealCooldown > 0) p.stealCooldown -= dt;
    if (p === controlled && !state.autoPilot) {
      updateControlled(p, state, dt, input, audio);
    } else {
      updateAiPlayer(p, state, dt, audio);
    }
  }

  // Trapping: a loose ball slows into the feet of the nearest player.
  if (!ball.owner && ball.z < 14) {
    const near = nearestTo(all, ball.x, ball.y);
    if (near && dist(near, ball) < PLAYER_R + BALL_R + 4) {
      ball.owner = near;
      ball.vx = 0; ball.vy = 0; ball.vz = 0;
    }
  }

  // Tackling: an opponent pressing the carrier for a beat wins the ball.
  if (carrier) {
    for (const p of all) {
      if (p.team === carrier.team || p.stealCooldown > 0) continue;
      if (dist(p, carrier) < 26) {
        p.pressTimer += dt;
        if (p.pressTimer > 0.4) {
          p.pressTimer = 0; p.stealCooldown = 1.2;
          ball.owner = p; ball.vx = 0; ball.vy = 0;
          if (audio) audio.kick(0.5);
          break;
        }
      } else p.pressTimer = 0;
    }
  }
}

function updateControlled(p, state, dt, input, audio) {
  const { ball } = state;
  const isCarrier = ball.owner === p;
  const wantSprint = input.sprint && p.stamina > 1 && (input.moveX !== 0 || input.moveY !== 0);
  p.sprinting = wantSprint;
  let speed = isCarrier ? SPEEDS.carry : SPEEDS.walk;
  if (wantSprint) speed = SPEEDS.sprint;

  if (input.moveX !== 0 || input.moveY !== 0) {
    p.vx = input.moveX * speed; p.vy = input.moveY * speed;
    p.facing = Math.atan2(input.moveY, input.moveX);
    p.x += p.vx * dt; p.y += p.vy * dt;
    clampToPitch(p);
    if (wantSprint) p.stamina = Math.max(0, p.stamina - STAMINA.drain * dt);
    else p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.regenWalk * dt);
  } else {
    p.vx *= 0.85; p.vy *= 0.85;
    p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.regenIdle * dt);
  }

  if (isCarrier) {
    if (input.passPressed) {
      const mates = p.team === 'home' ? state.home : state.away;
      doPass(ball, p, mates, audio);
    } else if (input.shootPressed) {
      doShoot(ball, p, input.shootAimY, audio);
    }
  }
}

function updateAiPlayer(p, state, dt, audio) {
  const { ball, home, away } = state;
  const mates = p.team === 'home' ? home : away;
  const foes = p.team === 'home' ? away : home;
  const carrier = ball.owner;
  const attack = TEAMS[p.team].attack;

  if (p.role === 'keeper') {
    updateKeeper(p, state, dt);
    return;
  }

  const myGoalX = ownGoalX(p.team);
  const isCarrier = carrier === p;

  if (isCarrier) {
    // Dribble up the pitch, shoot when close, pass when pressed.
    const gx = teamGoalX(p.team);
    const distGoal = Math.abs(gx - p.x);
    const nearestFoe = nearestTo(foes, p.x, p.y);
    const pressed = nearestFoe && dist(nearestFoe, p) < 60;
    if (distGoal < 260 && Math.abs(p.y - PITCH.cy) < 190) {
      doShoot(ball, p, null, audio);
      return;
    }
    if (pressed && Math.random() < 0.5) { doPass(ball, p, mates, audio); return; }
    const tx = gx - attack * 60, ty = PITCH.cy + (p.fy - 0.5) * 120;
    moveToward(p, tx, ty, SPEEDS.ai, dt);
    return;
  }

  if (!carrier) {
    // Loose ball: the nearest outfielder chases it, the rest hold shape.
    const chaser = nearestTo(mates.filter((m) => m.role !== 'keeper'), ball.x, ball.y);
    if (chaser === p) { moveToward(p, ball.x, ball.y, SPEEDS.ai, dt); return; }
  } else if (carrier.team !== p.team) {
    // Defending: nearest outfielder presses the carrier, the rest fall back.
    const presser = nearestTo(mates.filter((m) => m.role !== 'keeper'), carrier.x, carrier.y);
    if (presser === p) { moveToward(p, carrier.x, carrier.y, SPEEDS.ai * 1.05, dt); return; }
  } else {
    // Attacking support: push up and spread for a pass.
    const anchorX = PITCH.cx + (p.fx - 0.5) * PITCH.w * 0.9 * attack + (ball.x - PITCH.cx) * 0.25;
    const anchorY = PITCH.y + p.fy * PITCH.h + (ball.y - PITCH.cy) * 0.2;
    moveToward(p, anchorX, anchorY, SPEEDS.ai * 0.9, dt);
    return;
  }

  // Hold formation shape, shifted a little toward the ball.
  const anchorX = PITCH.x + (attack > 0 ? p.fx : 1 - p.fx) * PITCH.w + (ball.x - PITCH.cx) * 0.28;
  const anchorY = PITCH.y + p.fy * PITCH.h + (ball.y - PITCH.cy) * 0.22;
  moveToward(p, anchorX, anchorY, SPEEDS.ai * 0.85, dt);
}

function updateKeeper(p, state, dt) {
  const { ball } = state;
  const gx = ownGoalX(p.team);
  const attack = TEAMS[p.team].attack;
  const lineX = gx + (attack > 0 ? 20 : -20); // a step off the line
  const ballComing = ball.owner == null && Math.sign(ball.vx) === -attack && Math.abs(ball.x - gx) < 420;
  let targetY = PITCH.cy + (ball.y - PITCH.cy) * 0.55;
  targetY = Math.max(PITCH.cy - GOAL.half - 30, Math.min(PITCH.cy + GOAL.half + 30, targetY));
  if (ballComing && Math.abs(ball.y - PITCH.cy) < GOAL.half + 30) {
    // Dive toward the ball's line: intercept it before the mouth.
    targetY = ball.y;
    moveToward(p, lineX + attack * 26, targetY, SPEEDS.keeper, dt);
  } else {
    moveToward(p, lineX, targetY, SPEEDS.keeper * 0.7, dt);
  }
  // A keeper smothers a slow ball at its feet.
  if (!ball.owner && ball.z < 14 && dist(p, ball) < PLAYER_R + BALL_R + 6) {
    ball.owner = p; ball.vx = 0; ball.vy = 0; ball.vz = 0;
  }
}
