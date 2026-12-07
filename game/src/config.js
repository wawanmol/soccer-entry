// Sawah Strikers — shared constants: pitch geometry, teams, match rules.
// One job: every number the rest of the game agrees on lives here.

export const VIEW = { w: 1280, h: 720 };

export const PITCH = {
  x: 96, y: 92, w: 1088, h: 536, // playable rectangle inside the stands
  get cx() { return this.x + this.w / 2; },
  get cy() { return this.y + this.h / 2; },
  get right() { return this.x + this.w; },
  get bottom() { return this.y + this.h; },
};

export const GOAL = { half: 72, depth: 30 }; // goal mouth half-height, net depth

export const MATCH_SECONDS = 90; // a full match lasts 90 real seconds; the clock shows 1' per second

export const TEAMS = {
  home: {
    key: 'home', name: 'Hijau Sawah', short: 'SAWAH', full: 'Hijau Sawah FC',
    shirt: '#22b14c', dark: '#0b7a2e', trim: '#ffffff', attack: +1, // attacks the right goal
  },
  away: {
    key: 'away', name: 'Merah Bata', short: 'BATA', full: 'Merah Bata FC',
    shirt: '#e0392c', dark: '#8f1d13', trim: '#ffd23f', attack: -1, // attacks the left goal
  },
};

// Formation anchors as fractions across the pitch (0 = own goal line, 1 = enemy goal line)
// and down it (0 = top touchline, 1 = bottom). 5-a-side: keeper + 2 defenders + 2 forwards.
export const FORMATION = [
  { role: 'keeper', fx: 0.035, fy: 0.50 },
  { role: 'defender', fx: 0.24, fy: 0.26 },
  { role: 'defender', fx: 0.24, fy: 0.74 },
  { role: 'forward', fx: 0.56, fy: 0.30 },
  { role: 'forward', fx: 0.56, fy: 0.70 },
];

export const PLAYER_R = 13;
export const BALL_R = 8;

export const SPEEDS = {
  walk: 215,      // px/s, normal run
  sprint: 315,    // px/s while holding Shift with stamina left
  carry: 195,     // px/s while dribbling the ball
  ai: 205,        // px/s for AI players
  keeper: 260,
  pass: 560,      // px/s initial pass speed
  shoot: 680,     // px/s initial shot speed
};

export const STAMINA = { max: 100, drain: 32, regenWalk: 14, regenIdle: 26 };
