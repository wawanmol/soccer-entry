// Sawah Strikers — drawing players, ball, HUD, banners and screens.
// One job: everything drawn on top of the pitch, in one place.

import { BALL_R, GOAL, PITCH, PLAYER_R, STAMINA, TEAMS, VIEW } from './config.js';
import { clockText } from './match.js';
import { roundRect } from './pitch.js';

function drawPlayer(ctx, p, t) {
  const team = TEAMS[p.team];
  // Selection ring + arrow above the controlled player.
  if (p.controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2); ctx.stroke();
    const bob = Math.sin(t * 5) * 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_R - 22 + bob);
    ctx.lineTo(p.x - 7, p.y - PLAYER_R - 32 + bob);
    ctx.lineTo(p.x + 7, p.y - PLAYER_R - 32 + bob);
    ctx.closePath(); ctx.fill();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(p.x + 2, p.y + PLAYER_R - 2, PLAYER_R * 0.9, PLAYER_R * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  // Body: shirt with trim ring, darker shorts hint, number.
  ctx.fillStyle = team.shirt;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R - 1, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R - 5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(p.facing) * (PLAYER_R - 2), p.y + Math.sin(p.facing) * (PLAYER_R - 2));
  ctx.lineTo(p.x + Math.cos(p.facing) * (PLAYER_R + 5), p.y + Math.sin(p.facing) * (PLAYER_R + 5));
  ctx.stroke();
  // Sprint puff when running hard.
  if (p.sprinting) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(p.x - Math.cos(p.facing) * 16, p.y - Math.sin(p.facing) * 16, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBall(ctx, ball) {
  // Speed streak so the ball reads while moving fast.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260 && ball.trail.length > 2) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.trail[0].x, ball.trail[0].y);
    for (const pt of ball.trail) ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  }
  // Shadow shrinks and fades as the ball rises.
  const h = Math.min(ball.z, 120);
  const shScale = 1 - h / 220;
  ctx.fillStyle = `rgba(0,0,0,${0.3 * shScale})`;
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y, BALL_R * shScale + 2, (BALL_R * shScale + 2) * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  // Ball: white with black patches, lifted by z.
  const by = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ball.x, by, BALL_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(ball.x, by, BALL_R - 0.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath(); ctx.arc(ball.x, by, 2.6, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    ctx.beginPath(); ctx.arc(ball.x + Math.cos(a) * 5.4, by + Math.sin(a) * 5.4, 1.8, 0, Math.PI * 2); ctx.fill();
  }
}

function drawScoreboard(ctx, match) {
  const home = TEAMS.home, away = TEAMS.away;
  const w = 560, h = 52, x = (VIEW.w - w) / 2, y = 10;
  ctx.fillStyle = 'rgba(8,20,12,0.88)';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 21px sans-serif';
  // Home chip + name.
  ctx.fillStyle = home.shirt;
  roundRect(ctx, x + 10, y + 11, 30, 30, 6); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left';
  ctx.fillText(home.short, x + 48, y + h / 2 + 1);
  // Score.
  ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${match.scoreHome} - ${match.scoreAway}`, VIEW.w / 2, y + h / 2 + 1);
  // Away name + chip.
  ctx.font = 'bold 21px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(away.short, x + w - 48, y + h / 2 + 1);
  ctx.fillStyle = away.shirt;
  roundRect(ctx, x + w - 40, y + 11, 30, 30, 6); ctx.fill();
  // Clock pill under the board.
  const cw = 92, ch = 30, cx = (VIEW.w - cw) / 2, cy = y + h + 6;
  ctx.fillStyle = '#ffd23f';
  roundRect(ctx, cx, cy, cw, ch, 15); ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(clockText(match), VIEW.w / 2, cy + ch / 2 + 1);
}

function drawStamina(ctx, match) {
  const p = match.home.find((pl) => pl.controlled);
  if (!p || match.phase !== 'play') return;
  const w = 200, h = 14, x = 24, y = VIEW.h - 52;
  ctx.fillStyle = 'rgba(8,20,12,0.8)';
  roundRect(ctx, x - 8, y - 22, w + 16, h + 30, 8); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`STAMINA #${p.num}`, x, y - 12);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, x, y, w, h, 7); ctx.fill();
  const frac = p.stamina / STAMINA.max;
  ctx.fillStyle = frac > 0.35 ? '#37d67a' : '#ff5a3c';
  if (frac > 0) { roundRect(ctx, x, y, Math.max(10, w * frac), h, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '11px sans-serif';
  ctx.fillText('WASD gerak · Shift lari · Spasi umpan · K / klik tembak', x, y + 26);
}

function drawGoalBanner(ctx, match) {
  const team = TEAMS[match.goalScorer];
  ctx.save();
  ctx.globalAlpha = Math.min(1, match.goalTimer > 2.2 ? (2.6 - match.goalTimer) / 0.4 : 1);
  ctx.fillStyle = 'rgba(8,20,12,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.font = 'bold 92px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 10; ctx.strokeStyle = '#ffffff';
  ctx.strokeText('GOOOL!', VIEW.w / 2, 300);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('GOOOL!', VIEW.w / 2, 300);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${team.full} mencetak gol!  ${match.scoreHome} - ${match.scoreAway}`, VIEW.w / 2, 385);
  ctx.restore();
}

function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(6,26,12,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 84px sans-serif';
  ctx.lineWidth = 12; ctx.strokeStyle = '#0b7a2e';
  ctx.strokeText('SAWAH STRIKERS', VIEW.w / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SAWAH STRIKERS', VIEW.w / 2, 250);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('Hijau Sawah FC  vs  Merah Bata FC  —  5 lawan 5, 90 detik', VIEW.w / 2, 322);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#e8ffe9';
  ctx.fillText('WASD / panah: gerak   ·   Shift: lari cepat (stamina)   ·   Spasi: umpan', VIEW.w / 2, 392);
  ctx.fillText('K atau klik mouse: tembak ke gawang   ·   M: bisu', VIEW.w / 2, 424);
  const pulse = 0.65 + Math.sin(t * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Klik atau tekan Enter untuk kick-off', VIEW.w / 2, 500);
  ctx.globalAlpha = 1;
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(6,26,12,0.78)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('FULL-TIME', VIEW.w / 2, 210);
  ctx.font = 'bold 44px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`${TEAMS.home.short}  ${match.scoreHome} - ${match.scoreAway}  ${TEAMS.away.short}`, VIEW.w / 2, 300);
  ctx.font = 'bold 28px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(match.resultText, VIEW.w / 2, 360);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#cfe8d2';
  ctx.fillText('Hijau Sawah FC vs Merah Bata FC  ·  Stadion Sawah, 90 menit penuh aksi', VIEW.w / 2, 408);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Klik atau tekan Enter untuk main lagi', VIEW.w / 2, 480);
}

function drawConfetti(ctx, match) {
  for (const c of match.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
    ctx.fillStyle = c.c;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export { drawPlayer, drawBall, drawScoreboard, drawStamina, drawGoalBanner, drawTitle, drawFullTime, drawConfetti };
