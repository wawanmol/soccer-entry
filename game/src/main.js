// Sawah Strikers — entry point: canvas setup, game loop, screen shake, status line.
// One job: wire input, audio, match and drawing together and run the loop.

import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { buildCrowd, drawPitch } from './pitch.js';
import { createMatch, startMatch, updateMatch } from './match.js';
import {
  drawBall, drawConfetti, drawFullTime, drawGoalBanner,
  drawPlayer, drawScoreboard, drawStamina, drawTitle,
} from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261207);
const shot = params.get('shot');
const autoPilot = params.get('auto') === '1';
const duration = Number(params.get('duration') || 0) || undefined;

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.w * dpr;
  canvas.height = VIEW.h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const input = createInput(canvas);
const audio = createAudio();
const crowd = buildCrowd(seed);
const match = createMatch({ seed, autoPilot, duration });

if (shot) {
  applyShot(match, shot, seed);
} else if (autoPilot) {
  // Automated playtest: skip the title screen and kick off at once.
  startMatch(match);
} else {
  // Idle attract mode behind the title: teams in formation at kickoff.
  startMatch(match);
  match.phase = 'title';
  match.clock = 0;
  const fw = match.home.find((p) => p.role === 'forward');
  match.ball.owner = fw;
}

let last = performance.now();
let statusTimer = 0;

function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
  last = now;
  const t = now / 1000;

  audio.setMuted(input.muted);
  updateMatch(match, dt, input, audio);

  // Draw: pitch + crowd, players, ball, HUD, overlays.
  ctx.save();
  if (match.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawPitch(ctx, crowd, match.excitement, t);
  const all = [...match.home, ...match.away].sort((a, b) => a.y - b.y);
  for (const p of all) drawPlayer(ctx, p, t);
  drawBall(ctx, match.ball);
  drawConfetti(ctx, match);
  ctx.restore();

  drawScoreboard(ctx, match);
  drawStamina(ctx, match);
  if (match.phase === 'goal') drawGoalBanner(ctx, match);
  if (match.phase === 'title') drawTitle(ctx, t);
  if (match.phase === 'fulltime') drawFullTime(ctx, match);

  // Screen-reader status, throttled.
  statusTimer += dt;
  if (statusTimer > 1) {
    statusTimer = 0;
    statusEl.textContent =
      match.phase === 'play'
        ? `Sawah ${match.scoreHome}, Bata ${match.scoreAway}, menit ${Math.floor((match.clock / match.duration) * 90)}`
        : match.phase === 'fulltime'
          ? `Full-time: Sawah ${match.scoreHome}, Bata ${match.scoreAway}. ${match.resultText}`
          : 'Sawah Strikers. Tekan Enter untuk kick-off.';
  }

  requestAnimationFrame(frame);
}

// Expose a tiny handle for automated playtests (no network, no cheating surface).
window.__sawah = { match, input };
requestAnimationFrame(frame);
