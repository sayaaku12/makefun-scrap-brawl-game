// Canvas renderer: vector-drawn robots, HUD (health, timer, pips, meter),
// particles, projectiles, and every screen (title, intro, KO, winner,
// pause, controls overlay). All drawing is code — no images.
import { VIEW_W, VIEW_H, GROUND_Y, MAX_HP, MAX_METER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_INTRO = 'intro';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'roundend';
export const SCREEN_WINNER = 'winner';
export const SCREEN_PAUSED = 'paused';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawRobot(ctx, f, tick) {
  const def = f.def;
  const ground = GROUND_Y - f.y;
  const cx = f.x;
  const dir = f.facing;
  const flash = f.flashT > 0;
  const crouchH = f.crouch ? 0.72 : 1;
  const h = def.height * crouchH;
  const w = def.width;
  const bob = f.state === 'idle' ? Math.sin(tick * 0.08 + f.x) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(tick * 0.35) * 8 : 0;
  const koFall = f.ko ? Math.min(1, f.stateT / 18) : 0;

  ctx.save();
  ctx.translate(cx, ground);
  if (koFall > 0) {
    ctx.rotate(dir * koFall * 1.35);
    ctx.translate(0, -koFall * 10);
  }
  ctx.scale(dir, 1);

  const body = flash ? '#ffffff' : def.color;
  const dark = flash ? '#dddddd' : def.dark;
  const accent = def.accent;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, w * 0.62, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const legSwing = walkSwing;
  const airTuck = !f.onGround ? 14 : 0;

  if (def.id === 'bolt') {
    // BOLT: bulky riveted brawler. Wide torso, stubby legs, big fists.
    ctx.fillStyle = dark;
    rr(ctx, -34, -58 - airTuck, 20, 58 - airTuck, 6); ctx.fill();
    rr(ctx, 14, -58 + legSwing * 0.4 - airTuck, 20, 58 - airTuck, 6); ctx.fill();
    ctx.fillStyle = '#5a5f66';
    rr(ctx, -38, -14, 28, 14, 4); ctx.fill();
    rr(ctx, 10, -14, 28, 14, 4); ctx.fill();
    // Torso: riveted boiler chest.
    ctx.fillStyle = body;
    rr(ctx, -46, -132 + bob, 92, 82, 14); ctx.fill();
    ctx.fillStyle = dark;
    rr(ctx, -46, -132 + bob, 92, 16, 10); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(0, -96 + bob, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a2f33';
    ctx.beginPath(); ctx.arc(0, -96 + bob, 7, 0, Math.PI * 2); ctx.fill();
    // Rivets.
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (const [rx, ry] of [[-38, -118], [38, -118], [-38, -62], [38, -62]]) {
      ctx.beginPath(); ctx.arc(rx, ry + bob, 3, 0, Math.PI * 2); ctx.fill();
    }
    // Head: square visor helm.
    ctx.fillStyle = dark;
    rr(ctx, -26, -172 + bob, 52, 44, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    rr(ctx, -18, -160 + bob, 36, 10, 4); ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(20, -176 + bob, 6, 12);
    // Arms + fists; poses by state.
    drawBoltArm(ctx, f, body, dark, bob);
    // Antenna with warning light.
    ctx.strokeStyle = dark;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -172 + bob); ctx.lineTo(0, -190 + bob); ctx.stroke();
    ctx.fillStyle = tick % 40 < 20 ? '#ff4444' : '#881111';
    ctx.beginPath(); ctx.arc(0, -193 + bob, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    // SPARK: lanky sparker-bot. Thin limbs, long legs, antenna sparking.
    ctx.strokeStyle = dark;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8, -78 - airTuck); ctx.lineTo(-14 + legSwing, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -78 - airTuck); ctx.lineTo(16 - legSwing, -6); ctx.stroke();
    ctx.fillStyle = '#3a3f45';
    rr(ctx, -20 + legSwing, -10, 14, 10, 3); ctx.fill();
    rr(ctx, 8 - legSwing, -10, 14, 10, 3); ctx.fill();
    // Slim torso with glowing core.
    ctx.fillStyle = body;
    rr(ctx, -24, -138 + bob, 48, 64, 12); ctx.fill();
    ctx.fillStyle = dark;
    rr(ctx, -24, -138 + bob, 48, 12, 8); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(0, -106 + bob, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eaffea';
    ctx.beginPath(); ctx.arc(0, -106 + bob, 4, 0, Math.PI * 2); ctx.fill();
    // Head: narrow with single eye slit.
    ctx.fillStyle = dark;
    rr(ctx, -17, -172 + bob, 34, 38, 10); ctx.fill();
    ctx.fillStyle = accent;
    rr(ctx, -11, -160 + bob, 22, 7, 3); ctx.fill();
    // Antenna with electric spark.
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -172 + bob); ctx.lineTo(6, -196 + bob); ctx.stroke();
    const sp = tick % 12 < 6;
    ctx.strokeStyle = sp ? '#b8ff4d' : '#7df9ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, -196 + bob);
    ctx.lineTo(12, -204 + bob); ctx.lineTo(4, -210 + bob); ctx.lineTo(12, -218 + bob);
    ctx.stroke();
    drawSparkArm(ctx, f, body, dark, bob);
  }
  ctx.restore();
}

function drawBoltArm(ctx, f, body, dark, bob) {
  const mv = f.attack;
  const t = f.stateT;
  const ext = f.state === 'attack' && mv && t >= mv.startup && t < mv.startup + mv.active
    ? 1 : f.state === 'attack' && mv ? 0.55 : 0;
  const reach = mv ? mv.reach : 0;
  const armLen = 34 + ext * reach * 0.55;
  const armY = f.attackKey === 'stomp' ? -30 : -104 + bob;
  // Rear arm.
  ctx.fillStyle = dark;
  rr(ctx, -52, -118 + bob, 18, 46, 8); ctx.fill();
  // Front arm.
  ctx.fillStyle = body;
  rr(ctx, 28, armY - 9, armLen, 18, 9); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(28 + armLen, armY, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a8f96';
  ctx.beginPath(); ctx.arc(28 + armLen, armY, 8, 0, Math.PI * 2); ctx.fill();
  if (f.state === 'attack' && mv && mv.special === 'magnet' && t >= mv.startup) {
    ctx.strokeStyle = '#f0a13c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(28 + armLen, armY, 26 + Math.sin(t * 0.7) * 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (f.blocking) {
    ctx.fillStyle = 'rgba(143, 216, 255, 0.5)';
    rr(ctx, 30, -140 + bob, 12, 90, 6); ctx.fill();
  }
}

function drawSparkArm(ctx, f, body, dark, bob) {
  const mv = f.attack;
  const t = f.stateT;
  const ext = f.state === 'attack' && mv && t >= mv.startup && t < mv.startup + mv.active
    ? 1 : f.state === 'attack' && mv ? 0.5 : 0;
  const reach = mv ? mv.reach : 0;
  const armLen = 26 + ext * reach * 0.55;
  const isKick = f.attackKey === 'roundhouse';
  // Rear arm.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, -128 + bob); ctx.lineTo(-34, -96 + bob); ctx.stroke();
  // Front arm / leg.
  if (isKick) {
    ctx.strokeStyle = body;
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(10, -80); ctx.lineTo(20 + reach * 0.6, -84 - ext * 30); ctx.stroke();
    ctx.fillStyle = '#3a3f45';
    rr(ctx, 14 + reach * 0.6, -100 - ext * 30, 22, 12, 4); ctx.fill();
  } else {
    ctx.strokeStyle = body;
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(14, -128 + bob); ctx.lineTo(14 + armLen, -118 + bob); ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(14 + armLen, -118 + bob, 7, 0, Math.PI * 2); ctx.fill();
  }
  if (f.state === 'attack' && mv && (mv.special === 'arc' || mv.special === 'grapple') && t >= mv.startup) {
    ctx.strokeStyle = mv.special === 'arc' ? '#7df9ff' : '#b8ff4d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14 + armLen, -118 + bob);
    ctx.lineTo(14 + armLen + 40, -118 + bob + Math.sin(t * 1.2) * 8);
    ctx.stroke();
  }
  if (f.blocking) {
    ctx.fillStyle = 'rgba(143, 216, 255, 0.5)';
    ctx.fillRect(22, -140 + bob, 10, 90);
  }
}

function drawProjectile(ctx, p, tick) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = '#7df9ff';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(p.dir * 6, 0, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8ff4d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-14, -8 + Math.sin(tick * 1.5) * 4);
  ctx.lineTo(-4, 6);
  ctx.lineTo(6, -6);
  ctx.lineTo(18, 2);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4);
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = 'rgba(180,160,140,0.5)';
      ctx.globalAlpha = Math.max(0, p.life / p.max) * 0.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'text') {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.font = 'bold 26px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, match) {
  const { f1, f2 } = match;
  const barW = 480;
  const barH = 26;
  const y = 26;
  // P1 bar (left, drains right-to-left).
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, 36, y - 6, barW + 8, barH + 12, 8); ctx.fill();
  ctx.fillStyle = '#3a0d08';
  ctx.fillRect(40, y, barW, barH);
  const hp1 = Math.max(0, f1.hp) / MAX_HP;
  ctx.fillStyle = hp1 > 0.3 ? '#ffb13c' : '#ff4433';
  ctx.fillRect(40 + barW * (1 - hp1), y, barW * hp1, barH);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('BOLT', 40, y - 12);
  ctx.font = '13px monospace';
  ctx.fillStyle = '#f0a13c';
  ctx.fillText('RUST-RED BRAWLER', 120, y - 12);
  // P2 bar (right).
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, VIEW_W - 44 - barW, y - 6, barW + 8, barH + 12, 8); ctx.fill();
  ctx.fillStyle = '#062a26';
  ctx.fillRect(VIEW_W - 40 - barW, y, barW, barH);
  const hp2 = Math.max(0, f2.hp) / MAX_HP;
  ctx.fillStyle = hp2 > 0.3 ? '#39d6c0' : '#ff4433';
  ctx.fillRect(VIEW_W - 40 - barW, y, barW * hp2, barH);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('SPARK', VIEW_W - 40, y - 12);
  ctx.font = '13px monospace';
  ctx.fillStyle = '#39d6c0';
  ctx.fillText('TEAL SPARKER-BOT', VIEW_W - 130, y - 12);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < f1.roundsWon ? '#ffb13c' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(56 + i * 26, y + barH + 22, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < f2.roundsWon ? '#39d6c0' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(VIEW_W - 56 - i * 26, y + barH + 22, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  const secs = Math.max(0, Math.ceil(match.timerTicks / 60));
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath(); ctx.arc(VIEW_W / 2, 52, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = secs <= 10 ? '#ff4433' : '#ffd23c';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(VIEW_W / 2, 52, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(secs), VIEW_W / 2, 62);
  ctx.font = '11px monospace';
  ctx.fillStyle = '#cccccc';
  ctx.fillText(`ROUND ${match.round}`, VIEW_W / 2, 100);
  // Meter bars.
  drawMeter(ctx, 40, VIEW_H - 34, f1.meter, '#f0a13c', 'left');
  drawMeter(ctx, VIEW_W - 40 - 260, VIEW_H - 34, f2.meter, '#39d6c0', 'right');
  ctx.font = '12px monospace';
  ctx.fillStyle = '#dddddd';
  ctx.textAlign = 'left';
  ctx.fillText('METER — H: MAGNET', 40, VIEW_H - 40);
  ctx.textAlign = 'right';
  ctx.fillText('METER — /: ARC / GRAPPLE', VIEW_W - 40, VIEW_H - 40);
}

function drawMeter(ctx, x, y, val, color, side) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 4, y - 4, 268, 16);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, 260, 8);
  ctx.fillStyle = color;
  const w = 260 * Math.max(0, val) / MAX_METER;
  if (side === 'left') ctx.fillRect(x, y, w, 8);
  else ctx.fillRect(x + 260 - w, y, w, 8);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = VIEW_W * dpr;
    canvas.height = VIEW_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  scale();
  window.addEventListener('resize', scale);

  function drawWorld(match, screen, tick) {
    ctx.save();
    if (match.shake > 0) {
      ctx.translate((match.rng.next() - 0.5) * match.shake * 2, (match.rng.next() - 0.5) * match.shake * 2);
    }
    match.arenaDraw(ctx, tick);
    for (const p of match.projectiles) drawProjectile(ctx, p, tick);
    drawRobot(ctx, match.f2, tick);
    drawRobot(ctx, match.f1, tick);
    drawParticles(ctx, match.particles);
    ctx.restore();
  }

  function banner(text, sub, color) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 250, VIEW_W, 150);
    ctx.fillStyle = color;
    ctx.font = 'bold 84px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, VIEW_W / 2, 330);
    if (sub) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(sub, VIEW_W / 2, 372);
    }
  }

  function drawTitle(match, mode, tick, showControls) {
    match.arenaDraw(ctx, tick);
    // Posing fighters.
    const ghost1 = { ...match.f1, state: 'idle', stateT: tick, x: 380, facing: 1, y: 0, flashT: 0, crouch: false, blocking: false, ko: false, onGround: true };
    const ghost2 = { ...match.f2, state: 'idle', stateT: tick, x: 900, facing: -1, y: 0, flashT: 0, crouch: false, blocking: false, ko: false, onGround: true };
    drawRobot(ctx, ghost2, tick);
    drawRobot(ctx, ghost1, tick);
    ctx.fillStyle = 'rgba(10,6,20,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffb13c';
    ctx.font = 'bold 96px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SCRAP BRAWL', VIEW_W / 2, 150);
    ctx.fillStyle = '#39d6c0';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('TWO JUNKYARD ROBOTS. ONE SCRAPYARD. NO MERCY.', VIEW_W / 2, 196);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px monospace';
    ctx.fillText('BOLT  vs  SPARK', VIEW_W / 2, 240);
    // Menu buttons.
    const buttons = [
      { label: '1 — 1P vs CPU', y: 330 },
      { label: '2 — 2P VERSUS (same keyboard)', y: 390 },
      { label: '3 — CPU DEMO (AI vs AI)', y: 450 },
    ];
    for (const b of buttons) {
      const active = mode === b.y;
      ctx.fillStyle = active ? '#ffb13c' : 'rgba(255,255,255,0.12)';
      rr(ctx, VIEW_W / 2 - 240, b.y - 26, 480, 44, 10); ctx.fill();
      ctx.fillStyle = active ? '#1b1430' : '#ffffff';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(b.label, VIEW_W / 2, b.y + 4);
    }
    ctx.fillStyle = '#cccccc';
    ctx.font = '16px monospace';
    ctx.fillText('Click a mode or press 1 / 2 / 3 — Enter starts 1P vs CPU', VIEW_W / 2, 510);
    ctx.fillText('M mute  •  Esc pause  •  C toggles controls', VIEW_W / 2, 536);
    if (showControls) drawControls(ctx);
  }

  function drawControls(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    rr(ctx, 190, 560, 900, 140, 12); ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CONTROLS', VIEW_W / 2, 588);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px monospace';
    ctx.fillText('P1 BOLT — A/D move · W jump · S block/crouch · F jab · G haymaker · S+G stomp · H magnet pull', VIEW_W / 2, 616);
    ctx.fillText('P2 SPARK — ←/→ move · ↑ jump · ↓ block · , jab · . roundhouse · / arc (far) / grapple (close)', VIEW_W / 2, 640);
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText('Block = hold AWAY from your foe · Double-tap toward = dash · Arc costs 25 meter', VIEW_W / 2, 668);
  }

  function drawWinner(match) {
    const winner = match.f1.roundsWon >= 2 ? match.f1 : match.f2;
    ctx.fillStyle = 'rgba(10,6,20,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = winner.def.color === '#c8442c' ? '#ffb13c' : '#39d6c0';
    ctx.font = 'bold 88px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${winner.def.name} WINS!`, VIEW_W / 2, 300);
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px monospace';
    ctx.fillText(`${winner.def.name} takes the scrapyard ${match.f1.roundsWon}–${match.f2.roundsWon}`, VIEW_W / 2, 350);
    ctx.font = '18px monospace';
    ctx.fillStyle = '#cccccc';
    ctx.fillText(`Hits landed: ${match.stats.hits}  •  Total damage: ${match.stats.damage}`, VIEW_W / 2, 392);
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('Press Enter or click for REMATCH — Esc for title', VIEW_W / 2, 460);
  }

  return {
    draw(match, screen, opts) {
      const tick = match.tick;
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      if (screen === SCREEN_TITLE) {
        drawTitle(match, opts.modeY || 0, tick, opts.showControls !== false);
        return;
      }
      drawWorld(match, screen, tick);
      drawHud(ctx, match);
      if (screen === SCREEN_INTRO) {
        const msg = match.introT < 60 ? `ROUND ${match.round}` : 'FIGHT!';
        banner(msg, match.introT < 60 ? `${match.f1.def.name} vs ${match.f2.def.name}` : '', '#ffd23c');
      }
      if (screen === SCREEN_ROUND_END && match.roundEndKind === 'ko') {
        banner('K.O.!', `${match.roundWinnerName} takes round ${match.round}`, '#ff4433');
      }
      if (screen === SCREEN_ROUND_END && match.roundEndKind === 'time') {
        banner('TIME!', `${match.roundWinnerName} takes round ${match.round} on health`, '#ffd23c');
      }
      if (screen === SCREEN_WINNER) drawWinner(match);
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        banner('PAUSED', 'Esc / Enter to resume', '#ffffff');
      }
      if (opts.showControls && screen !== SCREEN_TITLE) drawControls(ctx);
    },
  };
}
