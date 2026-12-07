// Sawah Strikers — match state: clock, score, kickoffs, goals, full-time.
// One job: own the match flow (title -> play -> goal -> play -> full-time).

import { MATCH_SECONDS, PITCH, TEAMS } from './config.js';
import { createBall, resetBall, updateBall } from './ball.js';
import { createTeam, placeFormation, updatePlayers } from './players.js';
import { makeRng } from './rng.js';

export function createMatch(opts = {}) {
  const duration = opts.duration || MATCH_SECONDS;
  return {
    phase: 'title', // title | play | goal | fulltime
    duration,
    clock: 0,              // seconds played
    scoreHome: 0,
    scoreAway: 0,
    goalScorer: null,      // 'home' | 'away' while the GOAL banner shows
    goalTimer: 0,
    kickoffTeam: 'home',
    excitement: 0,         // crowd energy 0..1, decays after a goal
    shake: 0,              // screen shake magnitude, decays
    confetti: [],          // {x,y,vx,vy,c,life}
    winner: null,
    home: createTeam('home'),
    away: createTeam('away'),
    ball: createBall(),
    rng: makeRng(opts.seed || 20261207),
    autoPilot: !!opts.autoPilot,
    resultText: '',
  };
}

export function startKickoff(match, kickoffTeam) {
  match.kickoffTeam = kickoffTeam;
  placeFormation([...match.home, ...match.away], kickoffTeam);
  resetBall(match.ball);
  match.ball.owner = match.home.concat(match.away).find(
    (p) => p.team === kickoffTeam && p.role === 'forward',
  );
}

export function startMatch(match) {
  match.phase = 'play';
  match.clock = 0;
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.winner = null;
  match.resultText = '';
  startKickoff(match, 'home');
}

export function clockText(match) {
  const mins = Math.min(90, Math.floor((match.clock / match.duration) * 90));
  return `${mins}'`;
}

export function scoreLine(match) {
  return `${match.scoreHome} - ${match.scoreAway}`;
}

function spawnConfetti(match) {
  const rng = match.rng;
  const colors = ['#ffd23f', '#22b14c', '#e0392c', '#7ec8ff', '#ffffff', '#ff9de2'];
  for (let i = 0; i < 160; i++) {
    match.confetti.push({
      x: PITCH.cx + (rng() - 0.5) * 500,
      y: PITCH.cy + (rng() - 0.5) * 200,
      vx: (rng() - 0.5) * 260,
      vy: -120 - rng() * 260,
      c: colors[Math.floor(rng() * colors.length)],
      life: 1.6 + rng() * 0.8,
      size: 4 + rng() * 5,
      spin: (rng() - 0.5) * 12,
      rot: rng() * Math.PI,
    });
  }
}

function onGoal(match, scoringTeam) {
  if (scoringTeam === 'home') match.scoreHome += 1;
  else match.scoreAway += 1;
  match.goalScorer = scoringTeam;
  match.phase = 'goal';
  match.goalTimer = 2.6;
  match.excitement = 1;
  match.shake = 9;
  spawnConfetti(match);
}

function endMatch(match) {
  match.phase = 'fulltime';
  if (match.scoreHome > match.scoreAway) { match.winner = 'home'; match.resultText = 'Hijau Sawah FC menang!'; }
  else if (match.scoreAway > match.scoreHome) { match.winner = 'away'; match.resultText = 'Merah Bata FC menang!'; }
  else { match.winner = 'draw'; match.resultText = 'Imbang — seri yang seru!'; }
}

export function updateMatch(match, dt, input, audio) {
  // Confetti + shake decay in every phase.
  for (const c of match.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 140 * dt; c.rot += c.spin * dt; c.life -= dt;
  }
  match.confetti = match.confetti.filter((c) => c.life > 0 && c.y < 760);
  match.excitement = Math.max(0, match.excitement - dt * 0.35);
  match.shake = Math.max(0, match.shake - dt * 22);

  if (match.phase === 'title') {
    if (input.anyKeyPressed || input.clicked) {
      audio.unlock(); audio.click();
      startMatch(match);
      input.consumeEdges();
    }
    return;
  }

  if (match.phase === 'fulltime') {
    if (input.anyKeyPressed || input.clicked) {
      audio.unlock(); audio.click();
      startMatch(match);
      input.consumeEdges();
    }
    return;
  }

  if (match.phase === 'goal') {
    match.goalTimer -= dt;
    updatePlayers(match, dt, input, audio); // players jog back, ball stays put
    input.consumeEdges();
    if (match.goalTimer <= 0) {
      // The team that conceded kicks off.
      startKickoff(match, match.goalScorer === 'home' ? 'away' : 'home');
      match.phase = 'play';
    }
    return;
  }

  // phase === 'play'
  match.clock += dt;
  if (match.clock >= match.duration) {
    match.clock = match.duration;
    endMatch(match);
    audio.whistle(true);
    return;
  }

  updatePlayers(match, dt, input, audio);
  const event = updateBall(match.ball, dt, () => audio.bounce());
  if (event === 'home-goal') { onGoal(match, 'home'); audio.cheer(); audio.whistle(); }
  else if (event === 'away-goal') { onGoal(match, 'away'); audio.cheer(); audio.whistle(); }

  input.consumeEdges();
}

export { TEAMS };
