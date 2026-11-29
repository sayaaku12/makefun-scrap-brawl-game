// The match: rounds, timer, hitstop, slow-mo, projectiles, particles and
// KO flow. Owns both fighters and advances them one fixed tick at a time.
// Rendering and input live elsewhere; this file only knows the rules.
import {
  GROUND_Y, ROUND_SECONDS, MAX_HP, ROUNDS_TO_WIN, INTRO_TICKS, KO_TICKS,
  ROUND_END_TICKS,
} from './config.js';
import { ARC } from './moves.js';
import { createFighter, stepFighter, resolveHit, resolveProjectile } from './fighter.js';
import { createAiController } from './ai.js';
import { createArena, drawArena } from './arena.js';
import { createRng } from './rng.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_KO = 'ko';
export const PHASE_ROUND_END = 'roundend';
export const PHASE_MATCH_END = 'matchend';

export function createMatch(seed, audio) {
  const rng = createRng(seed);
  const arena = createArena(rng);
  const match = {
    rng, audio, tick: 0, round: 1, phase: PHASE_INTRO, introT: 0,
    timerTicks: ROUND_SECONDS * 60, hitstop: 0, shake: 0, slowmo: 0,
    koT: 0, roundEndT: 0, roundEndKind: null, roundWinnerName: '',
    f1: createFighter('bolt', 430, 1),
    f2: createFighter('spark', 850, -1),
    projectiles: [], particles: [],
    ai1: createAiController(rng, 0.85),
    ai2: createAiController(rng, 0.8),
    stats: { hits: 0, damage: 0, kos: 0 },
    koDone: false,
  };

  match.arenaDraw = (ctx, t) => drawArena(ctx, arena, t);

  match.spawnSparks = (x, y, n, color) => {
    for (let i = 0; i < n; i += 1) {
      const a = rng.range(0, Math.PI * 2);
      const sp = rng.range(2, 7);
      match.particles.push({
        kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 14, max: 14, color,
      });
    }
  };
  match.spawnDust = (x, y) => {
    match.particles.push({
      kind: 'dust', x: x + rng.range(-14, 14), y: y - 4,
      vx: rng.range(-0.5, 0.5), vy: rng.range(-1.2, -0.3),
      life: 22, max: 22, size: rng.range(2, 5),
    });
  };
  match.spawnDamageNumber = (x, y, dmg, color) => {
    match.stats.damage += dmg;
    match.particles.push({
      kind: 'text', x: x + rng.range(-8, 8), y, vx: 0, vy: -1.4,
      life: 34, max: 34, text: String(dmg), color,
    });
  };
  match.spawnProjectile = (f) => {
    match.projectiles.push({
      x: f.x + f.facing * (f.def.width / 2 + 20), y: GROUND_Y - 120,
      dir: f.facing, owner: f.def.id,
    });
  };
  match.fighterById = (id) => (id === 'bolt' ? match.f1 : match.f2);

  match.koFighter = (loser, winner) => {
    if (match.phase !== PHASE_FIGHT) return;
    loser.ko = true;
    loser.state = 'ko';
    loser.stateT = 0;
    match.phase = PHASE_KO;
    match.koT = 0;
    match.slowmo = 70;
    match.roundEndKind = 'ko';
    match.roundWinnerName = winner.def.name;
    match.stats.kos += 1;
    match.audio.ko();
    match.spawnSparks(loser.x, GROUND_Y - 110, 26, '#ffd23c');
  };

  function endRoundByTime() {
    match.phase = PHASE_ROUND_END;
    match.roundEndT = 0;
    match.roundEndKind = 'time';
    match.slowmo = 50;
    if (match.f1.hp === match.f2.hp) {
      match.roundWinnerName = 'DRAW — no pip';
    } else if (match.f1.hp > match.f2.hp) {
      match.f1.roundsWon += 1;
      match.roundWinnerName = match.f1.def.name;
    } else {
      match.f2.roundsWon += 1;
      match.roundWinnerName = match.f2.def.name;
    }
  }

  function awardRound(winner) {
    winner.roundsWon += 1;
    match.phase = PHASE_ROUND_END;
    match.roundEndT = 0;
  }

  match.resetRound = () => {
    match.f1 = createFighter('bolt', 430, 1);
    match.f2 = createFighter('spark', 850, -1);
    match.f1.roundsWon = match._w1;
    match.f2.roundsWon = match._w2;
    match.projectiles = [];
    match.particles = [];
    match.timerTicks = ROUND_SECONDS * 60;
    match.hitstop = 0;
    match.shake = 0;
    match.slowmo = 0;
    match.phase = PHASE_INTRO;
    match.introT = 0;
    match.koDone = false;
  };

  match.resetMatch = () => {
    match._w1 = 0;
    match._w2 = 0;
    match.round = 1;
    match.stats = { hits: 0, damage: 0, kos: 0 };
    match.resetRound();
  };

  // Advance one fixed tick. `pads` = { p1, p2 } controller snapshots.
  // Returns an event string ('round' | 'match' | null) when a phase ends.
  match.step = (pads) => {
    match.tick += 1;
    // Particles always animate.
    for (const p of match.particles) {
      p.x += p.vx || 0;
      p.y += p.vy || 0;
      p.vy = (p.vy || 0) + 0.08;
      p.life -= 1;
    }
    match.particles = match.particles.filter((p) => p.life > 0);
    if (match.shake > 0) match.shake = Math.max(0, match.shake - 0.9);

    if (match.phase === PHASE_INTRO) {
      match.introT += 1;
      if (match.introT === 60) match.audio.round();
      if (match.introT >= INTRO_TICKS) { match.phase = PHASE_FIGHT; }
      return null;
    }
    if (match.phase === PHASE_KO) {
      match.koT += 1;
      if (match.slowmo > 0) match.slowmo -= 1;
      // The loser keeps falling and the winner idles through the KO beat.
      const empty = { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false };
      stepFighter(match.f1, match.f2, empty, match, GROUND_Y);
      stepFighter(match.f2, match.f1, empty, match, GROUND_Y);
      if (match.koT >= KO_TICKS) {
        const winner = match.f1.ko ? match.f2 : match.f1;
        match._w1 = match.f1.roundsWon;
        match._w2 = match.f2.roundsWon;
        awardRound(winner);
      }
      return null;
    }
    if (match.phase === PHASE_ROUND_END) {
      match.roundEndT += 1;
      if (match.slowmo > 0) match.slowmo -= 1;
      if (match.roundEndT >= ROUND_END_TICKS) {
        if (match.f1.roundsWon >= ROUNDS_TO_WIN || match.f2.roundsWon >= ROUNDS_TO_WIN) {
          match.phase = PHASE_MATCH_END;
          match.audio.win();
          return 'match';
        }
        match.round += 1;
        match._w1 = match.f1.roundsWon;
        match._w2 = match.f2.roundsWon;
        match.resetRound();
        return 'round';
      }
      return null;
    }
    if (match.phase !== PHASE_FIGHT) return null;

    // Hitstop freezes the fighters (but not particles) for a few ticks.
    if (match.hitstop > 0) {
      match.hitstop -= 1;
      return null;
    }
    // Slow-mo after a KO is handled in PHASE_KO; during fight, ticks run full speed.

    match.timerTicks -= 1;
    if (match.timerTicks <= 0) {
      endRoundByTime();
      return null;
    }

    stepFighter(match.f1, match.f2, pads.p1, match, GROUND_Y);
    stepFighter(match.f2, match.f1, pads.p2, match, GROUND_Y);
    // Body push: fighters cannot pass through each other.
    const minGap = (match.f1.def.width + match.f2.def.width) / 2 - 14;
    const gap = match.f2.x - match.f1.x;
    if (Math.abs(gap) < minGap && match.f1.onGround && match.f2.onGround) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      match.f1.x -= dir * push;
      match.f2.x += dir * push;
    }
    resolveHit(match.f1, match.f2, match);
    resolveHit(match.f2, match.f1, match);

    for (const p of match.projectiles) {
      p.x += p.dir * ARC.speed;
      if (match.rng.chance(0.5)) {
        match.particles.push({
          kind: 'spark', x: p.x, y: p.y + match.rng.range(-8, 8),
          vx: -p.dir * 1.5, vy: match.rng.range(-1, 1), life: 8, max: 8, color: '#7df9ff',
        });
      }
    }
    match.projectiles = match.projectiles.filter((p) => {
      if (p.x < 20 || p.x > 1260) return false;
      const foe = p.owner === 'bolt' ? match.f2 : match.f1;
      return !resolveProjectile(p, foe, match);
    });
    // Clamp HP display safety.
    match.f1.hp = Math.max(0, Math.min(MAX_HP, match.f1.hp));
    match.f2.hp = Math.max(0, Math.min(MAX_HP, match.f2.hp));
    return null;
  };

  match._w1 = 0;
  match._w2 = 0;
  return match;
}
