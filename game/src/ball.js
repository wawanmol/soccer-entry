// Sawah Strikers — ball physics: rolling, bouncing, lofted shots, goals.
// One job: move the ball, keep it inside the pitch, and report line events.

import { BALL_R, GOAL, PITCH } from './config.js';

export function createBall() {
  return {
    x: PITCH.cx, y: PITCH.cy, z: 0,      // z = height above the grass (px)
    vx: 0, vy: 0, vz: 0,
    owner: null,                          // player object dribbling it, or null when loose
    trail: [],                            // recent positions, for the speed streak
    looseTimer: 0,
  };
}

export function resetBall(ball, x = PITCH.cx, y = PITCH.cy) {
  ball.x = x; ball.y = y; ball.z = 0;
  ball.vx = 0; ball.vy = 0; ball.vz = 0;
  ball.owner = null; ball.trail.length = 0; ball.looseTimer = 0;
}

export function kickBall(ball, tx, ty, speed, lift = 0) {
  const dx = tx - ball.x, dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift;
  ball.owner = null;
  ball.looseTimer = 0;
}

export function ballSpeed(ball) { return Math.hypot(ball.vx, ball.vy); }

// Advance the ball one tick. Returns 'home-goal' | 'away-goal' | 'bounce' | null.
// A goal counts when the ball crosses a goal line inside the mouth; outside the
// mouth the line is a wall, and the top/bottom touchlines always bounce.
export function updateBall(ball, dt, onBounce) {
  if (ball.owner) {
    // Dribbling: the ball rides a step ahead of its carrier.
    const o = ball.owner;
    ball.x = o.x + Math.cos(o.facing) * 16;
    ball.y = o.y + Math.sin(o.facing) * 16;
    ball.z = 0; ball.vx = 0; ball.vy = 0; ball.vz = 0;
    ball.trail.length = 0;
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 900 * dt; // gravity on a lofted ball
    if (ball.z <= 0) {
      ball.z = 0;
      if (Math.abs(ball.vz) > 120) { ball.vz = -ball.vz * 0.35; if (onBounce) onBounce(); }
      else ball.vz = 0;
    }
  }

  // Rolling friction, per second of flight: a lofted ball barely slows, a rolling one does.
  const friction = ball.z > 2 ? 0.985 : 0.55;
  const f = Math.pow(friction, dt);
  ball.vx *= f; ball.vy *= f;
  if (ballSpeed(ball) < 6) { ball.vx = 0; ball.vy = 0; }

  ball.looseTimer += dt;
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();

  // Goal mouths first: crossing the line inside the mouth is a goal.
  if (ball.x < PITCH.x - BALL_R) {
    if (Math.abs(ball.y - PITCH.cy) < GOAL.half && ball.z < 46) return 'away-goal';
    ball.x = PITCH.x - BALL_R; ball.vx = Math.abs(ball.vx) * 0.7;
  }
  if (ball.x > PITCH.right + BALL_R) {
    if (Math.abs(ball.y - PITCH.cy) < GOAL.half && ball.z < 46) return 'home-goal';
    ball.x = PITCH.right + BALL_R; ball.vx = -Math.abs(ball.vx) * 0.7;
  }
  if (ball.y < PITCH.y + BALL_R) { ball.y = PITCH.y + BALL_R; ball.vy = Math.abs(ball.vy) * 0.7; }
  if (ball.y > PITCH.bottom - BALL_R) { ball.y = PITCH.bottom - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.7; }
  return null;
}
