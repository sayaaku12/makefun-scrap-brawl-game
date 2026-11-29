// The scrapyard arena at dusk: gradient sky, a low sun, a gantry crane,
// piled scrap, a chain-link fence and a hazard-striped floor. Everything is
// drawn from code; the layout is fixed and the only randomness is drifting
// embers seeded per match.
import { VIEW_W, VIEW_H, GROUND_Y } from './config.js';

export function createArena(rng) {
  const embers = [];
  for (let i = 0; i < 26; i += 1) {
    embers.push({
      x: rng.range(0, VIEW_W), y: rng.range(60, 560),
      s: rng.range(1, 3.2), v: rng.range(6, 18), drift: rng.range(-8, 8),
    });
  }
  // Fixed scrap piles so the stage never changes between runs.
  const piles = [
    { x: 60, w: 190, h: 120 }, { x: 230, w: 150, h: 84 },
    { x: 1010, w: 170, h: 100 }, { x: 1150, w: 120, h: 70 },
  ];
  return { embers, piles };
}

export function drawArena(ctx, arena, tick) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#1b1430');
  sky.addColorStop(0.45, '#4a2547');
  sky.addColorStop(0.8, '#a34a2e');
  sky.addColorStop(1, '#d97b33');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  // Low sun + glow.
  const sunX = 640;
  const sunY = 430;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.85)');
  glow.addColorStop(1, 'rgba(255, 120, 50, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
  ctx.fill();

  // Distant skyline: silos and a gantry crane.
  ctx.fillStyle = '#241a33';
  ctx.fillRect(120, 300, 70, 300);
  ctx.fillRect(210, 340, 56, 260);
  ctx.fillRect(980, 320, 64, 280);
  ctx.fillRect(1060, 360, 50, 240);
  ctx.fillStyle = '#2e2138';
  ctx.fillRect(340, 180, 600, 16);
  ctx.fillRect(380, 180, 14, 200);
  ctx.fillRect(880, 180, 14, 200);
  ctx.beginPath();
  ctx.moveTo(380, 196);
  ctx.lineTo(640, 260);
  ctx.lineTo(880, 196);
  ctx.closePath();
  ctx.fillStyle = '#3a2a44';
  ctx.fill();
  // Hanging hook and chain.
  ctx.strokeStyle = '#17101f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(640, 260);
  ctx.lineTo(640, 330);
  ctx.stroke();
  ctx.fillStyle = '#17101f';
  ctx.fillRect(630, 330, 20, 14);

  // Chain-link fence band.
  ctx.fillStyle = '#1c1426';
  ctx.fillRect(0, 470, VIEW_W, 130);
  ctx.strokeStyle = 'rgba(200, 180, 220, 0.16)';
  ctx.lineWidth = 1;
  for (let x = -20; x < VIEW_W + 20; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.lineTo(x + 24, 600);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 24, 470);
    ctx.lineTo(x, 600);
    ctx.stroke();
  }

  // Scrap piles.
  for (const p of arena.piles) {
    ctx.fillStyle = '#33273d';
    ctx.beginPath();
    ctx.moveTo(p.x, GROUND_Y);
    ctx.lineTo(p.x + p.w * 0.25, GROUND_Y - p.h);
    ctx.lineTo(p.x + p.w * 0.6, GROUND_Y - p.h * 0.7);
    ctx.lineTo(p.x + p.w * 0.85, GROUND_Y - p.h * 0.85);
    ctx.lineTo(p.x + p.w, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a3648';
    ctx.fillRect(p.x + p.w * 0.3, GROUND_Y - p.h * 0.55, 26, 14);
    ctx.fillRect(p.x + p.w * 0.55, GROUND_Y - p.h * 0.8, 20, 10);
    ctx.fillStyle = '#6b4a3a';
    ctx.beginPath();
    ctx.arc(p.x + p.w * 0.45, GROUND_Y - p.h * 0.35, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ground: concrete slabs + hazard stripe at the arena edge.
  ctx.fillStyle = '#3d3245';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#453a4e';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 8);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x < VIEW_W; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 8);
    ctx.lineTo(x, VIEW_H);
    ctx.stroke();
  }
  for (let x = 0; x < VIEW_W; x += 44) {
    ctx.fillStyle = (x / 44) % 2 === 0 ? '#d9a13b' : '#26202e';
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, GROUND_Y + 2, 44, 10);
    ctx.clip();
    ctx.translate(x + 22, GROUND_Y + 7);
    ctx.rotate(0.5);
    ctx.fillRect(-30, -8, 60, 16);
    ctx.restore();
  }

  // Drifting embers.
  for (const e of arena.embers) {
    const y = e.y - ((tick * e.v * 0.016) % 560);
    ctx.fillStyle = 'rgba(255, 170, 60, 0.75)';
    ctx.fillRect((e.x + tick * e.drift * 0.02) % VIEW_W, y < 40 ? y + 560 : y, e.s, e.s);
  }
}
