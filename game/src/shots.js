// Sawah Strikers — deterministic screenshot scenes for ?shot=.
// One job: put the match in a photogenic state so the cover shows a real game.
// ?shot=start  kickoff, clock 12', both teams in formation
// ?shot=play   mid-attack, clock 47', green forward about to shoot
// ?shot=goal   GOAL banner frozen, 1-0, confetti in the air
// ?shot=end    full-time screen, 2-1

import { GOAL, PITCH } from './config.js';
import { startKickoff } from './match.js';

export function applyShot(match, shot, seed) {
  const all = [...match.home, ...match.away];
  if (shot === 'start') {
    startKickoff(match, 'home');
    match.phase = 'play';
    match.clock = 12;
    return;
  }
  if (shot === 'play') {
    startKickoff(match, 'home');
    match.phase = 'play';
    match.clock = 47;
    match.scoreHome = 1; match.scoreAway = 0;
    // Green forward dribbles into the right penalty box, red defender closing in.
    const fw = match.home.find((p) => p.role === 'forward' && p.fy === 0.30);
    const df = match.away.find((p) => p.role === 'defender' && p.fy === 0.26);
    const gk = match.away.find((p) => p.role === 'keeper');
    fw.x = PITCH.right - 210; fw.y = PITCH.cy - 40; fw.facing = 0;
    match.ball.owner = fw;
    df.x = PITCH.right - 260; df.y = PITCH.cy + 10;
    gk.x = PITCH.right - 24; gk.y = PITCH.cy - 20;
    return;
  }
  if (shot === 'goal') {
    startKickoff(match, 'home');
    match.phase = 'goal';
    match.goalTimer = 30; // frozen celebration for the screenshot (real goals last 2.6 s)
    match.clock = 63;
    match.scoreHome = 1; match.scoreAway = 0;
    match.goalScorer = 'home';
    match.excitement = 1;
    match.shake = 0;
    match.ball.owner = null;
    match.ball.x = PITCH.right + 12; match.ball.y = PITCH.cy - 10; match.ball.z = 0;
    match.ball.vx = 0; match.ball.vy = 0;
    const rng = match.rng;
    const colors = ['#ffd23f', '#22b14c', '#e0392c', '#7ec8ff', '#ffffff', '#ff9de2'];
    for (let i = 0; i < 140; i++) {
      match.confetti.push({
        x: PITCH.cx + (rng() - 0.5) * 560, y: PITCH.cy - 200 + rng() * 300,
        vx: (rng() - 0.5) * 60, vy: -60 - rng() * 100,
        c: colors[Math.floor(rng() * colors.length)],
        life: 3.5 + rng() * 1.5, size: 4 + rng() * 5, spin: (rng() - 0.5) * 8, rot: rng() * Math.PI,
      });
    }
    return;
  }
  if (shot === 'end') {
    startKickoff(match, 'home');
    match.phase = 'fulltime';
    match.clock = match.duration;
    match.scoreHome = 2; match.scoreAway = 1;
    match.winner = 'home';
    match.resultText = 'Hijau Sawah FC menang!';
    return;
  }
  void all; void seed; void GOAL;
}
