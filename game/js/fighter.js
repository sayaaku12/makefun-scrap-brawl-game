// Fighter state machine: physics, blocking, attacks, hit reactions and
// specials. One fighter object per robot; the match owns both and resolves
// hits between them. All numbers come from config.js and moves.js.
import {
  ARENA_LEFT, ARENA_RIGHT, GRAVITY, JUMP_VY, WALK, DASH_SPEED, DASH_TICKS,
  MAX_HP, MAX_METER, MAGNET_RANGE, GRAPPLE_RANGE, MAGNET_COOLDOWN,
  GRAPPLE_COOLDOWN, CHIP_RATE, METER_ON_HIT, METER_ON_BLOCK, ARC_COST,
  STOMP_ARMOR_TICKS,
} from './config.js';
import { MOVES, ARC, totalFrames } from './moves.js';

export const FIGHTER_DEFS = {
  bolt: {
    id: 'bolt', name: 'BOLT', color: '#c8442c', dark: '#7e2413', accent: '#f0a13c',
    width: 96, height: 172, walk: WALK.bolt, weight: 1.25,
    tag: 'RUST-RED BRAWLER',
  },
  spark: {
    id: 'spark', name: 'SPARK', color: '#2fb8a6', dark: '#0f6b60', accent: '#b8ff4d',
    width: 72, height: 192, walk: WALK.spark, weight: 1.0,
    tag: 'TEAL SPARKER-BOT',
  },
};

export function createFighter(defId, x, facing) {
  const def = FIGHTER_DEFS[defId];
  return {
    def, x, y: 0, vx: 0, vy: 0, facing,
    hp: MAX_HP, meter: 35, roundsWon: 0,
    state: 'idle', stateT: 0, attack: null, attackKey: null, attackHit: false,
    onGround: true, crouch: false, blocking: false, ko: false,
    dashT: 0, dashDir: 0, specialCooldown: 0, magnetT: 0, grappleT: 0,
    armorT: 0, flashT: 0, pullVx: 0, hitBy: null,
    hitstun: 0, blockstun: 0, lastTowardDir: 0, lastTowardTick: -999,
    prevTowardDir: 0, prevTowardHeld: false,
  };
}

export function fighterHurtbox(f) {
  const w = f.def.width;
  const h = f.crouch ? f.def.height * 0.72 : f.def.height;
  return { x: f.x - w / 2, y: 600 - h, w, h };
}

// Attack hitbox in world space, only while the move is in its active window.
export function fighterHitbox(f) {
  if (!f.attack || f.state !== 'attack') return null;
  const t = f.stateT;
  if (t < f.attack.startup || t >= f.attack.startup + f.attack.active) return null;
  const reach = f.attack.reach;
  const x = f.facing > 0 ? f.x + f.def.width / 2 - 6 : f.x - f.def.width / 2 + 6 - reach;
  return { x, y: 600 - f.attack.yOff - f.attack.height / 2, w: reach, h: f.attack.height };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function startAttack(f, key) {
  const move = MOVES[f.def.id][key];
  if (!move) return false;
  f.attack = move;
  f.attackKey = key;
  f.attackHit = false;
  f.state = 'attack';
  f.stateT = 0;
  f.vx = 0;
  return true;
}

// One fixed tick of fighter logic. `pad` is the controller input for this
// fighter, `foe` the other fighter, `match` the shared match state (projectiles,
// particles, hitstop, shake, sounds, stats).
export function stepFighter(f, foe, pad, match, groundY) {
  if (f.ko) {
    f.stateT += 1;
    return;
  }
  if (f.flashT > 0) f.flashT -= 1;
  if (f.specialCooldown > 0) f.specialCooldown -= 1;
  if (f.armorT > 0) f.armorT -= 1;
  if (f.magnetT > 0) {
    f.magnetT -= 1;
    f.x += f.pullVx;
  }
  if (f.grappleT > 0) {
    f.grappleT -= 1;
    f.x += f.pullVx;
  }
  f.facing = foe.x >= f.x ? 1 : -1;

  // --- locked states: attack, hitstun, blockstun, dash ---
  if (f.state === 'attack') {
    const mv = f.attack;
    f.stateT += 1;
    if (f.stateT <= mv.startup) f.x += f.facing * mv.lunge * 0.35;
    else if (f.stateT <= mv.startup + mv.active) f.x += f.facing * mv.lunge * 0.55;
    if (mv.armor && f.stateT <= STOMP_ARMOR_TICKS) f.armorT = Math.max(f.armorT, 2);
    if (mv.special === 'magnet' && f.stateT === mv.startup) {
      match.audio.magnet();
      const d = Math.abs(foe.x - f.x);
      if (d < MAGNET_RANGE && !foe.ko) {
        foe.magnetT = 22;
        foe.pullVx = (f.x - foe.x) / 22;
        match.spawnSparks(foe.x, 600 - 120, 10, '#f0a13c');
      }
    }
    if (mv.special === 'arc' && f.stateT === mv.startup) {
      match.audio.zap();
      f.meter = Math.max(0, f.meter - ARC_COST);
      match.spawnProjectile(f);
    }
    if (mv.special === 'grapple' && f.stateT === mv.startup) {
      match.audio.grapple();
      const d = Math.abs(foe.x - f.x);
      if (d < GRAPPLE_RANGE && !foe.ko) {
        foe.grappleT = 16;
        foe.pullVx = (f.x - foe.x) / 16;
        foe.hp = Math.max(0, foe.hp - mv.damage);
        foe.flashT = 6;
        foe.state = 'hitstun';
        foe.stateT = 0;
        foe.hitstun = mv.hitstun;
        match.hitstop = Math.max(match.hitstop, mv.hitstop);
        match.shake = Math.max(match.shake, mv.shake);
        match.spawnSparks(foe.x, 600 - 110, 12, '#b8ff4d');
        match.spawnDamageNumber(foe.x, 600 - 170, mv.damage, '#b8ff4d');
        match.stats.hits += 1;
        if (foe.hp <= 0) match.koFighter(foe, f);
      }
    }
    if (f.stateT >= totalFrames(mv)) {
      f.state = 'idle';
      f.stateT = 0;
      f.attack = null;
      f.attackKey = null;
    }
    clampToArena(f);
    return;
  }
  if (f.state === 'hitstun' || f.state === 'blockstun') {
    f.stateT += 1;
    f.x += f.vx;
    f.vx *= 0.86;
    const limit = f.state === 'hitstun' ? f.hitstun : f.blockstun;
    if (f.stateT >= limit) { f.state = 'idle'; f.stateT = 0; f.vx = 0; }
    clampToArena(f);
    return;
  }
  if (f.state === 'dash') {
    f.stateT += 1;
    f.x += f.dashDir * DASH_SPEED;
    if (f.stateT >= DASH_TICKS) { f.state = 'idle'; f.stateT = 0; }
    clampToArena(f);
    return;
  }

  // --- free state: walk, jump, crouch, block, start attacks ---
  const away = f.facing > 0 ? pad.left : pad.right;
  const toward = f.facing > 0 ? pad.right : pad.left;
  f.blocking = f.onGround && (away || pad.down);
  f.crouch = f.onGround && pad.down && !away;
  f.state = f.crouch ? 'crouch' : 'idle';

  if (pad.up && f.onGround) {
    f.vy = JUMP_VY;
    f.onGround = false;
    f.state = 'jump';
    match.audio.jump();
  }
  if (!f.onGround) {
    f.vy += GRAVITY;
    f.y += f.vy;
    f.x += (toward ? 1 : 0) * f.def.walk * 0.7 - (away ? 1 : 0) * f.def.walk * 0.7;
    if (f.y >= 0) { f.y = 0; f.vy = 0; f.onGround = true; f.state = 'idle'; }
    clampToArena(f);
    return;
  }
  if (f.blocking) { f.vx = 0; clampToArena(f); return; }

  if (pad.left || pad.right) {
    const dir = pad.left ? -1 : 1;
    f.x += dir * f.def.walk;
    f.state = 'walk';
    f.stateT += 1;
    if (match.rng.chance(0.06)) match.spawnDust(f.x, groundY);
  } else {
    f.stateT += 1;
  }

  // Dash: a fresh press of toward within 14 ticks of the previous press.
  if (pad.left || pad.right) {
    const dir = pad.left ? -1 : 1;
    const prevToward = f.prevTowardDir === dir && f.prevTowardHeld;
    if (!prevToward) {
      if (f.lastTowardDir === dir && match.tick - f.lastTowardTick <= 14) {
        f.state = 'dash';
        f.stateT = 0;
        f.dashDir = dir;
        f.lastTowardTick = -999;
        f.prevTowardDir = dir;
        f.prevTowardHeld = true;
        clampToArena(f);
        return;
      }
      f.lastTowardDir = dir;
      f.lastTowardTick = match.tick;
    }
    f.prevTowardDir = dir;
    f.prevTowardHeld = true;
  } else {
    f.prevTowardHeld = false;
  }

  if (pad.jab) { startAttack(f, 'jab'); match.audio.whiff(); return; }
  if (pad.kick) {
    if (f.def.id === 'bolt') {
      if (pad.down || Math.abs(foe.x - f.x) < 120) {
        startAttack(f, 'stomp');
        match.audio.whiff();
      } else {
        startAttack(f, 'haymaker');
        match.audio.whiff();
      }
    } else {
      startAttack(f, 'roundhouse');
      match.audio.whiff();
    }
    return;
  }
  if (pad.special) {
    if (f.def.id === 'bolt') {
      if (f.specialCooldown <= 0) {
        f.specialCooldown = MAGNET_COOLDOWN;
        startAttack(f, 'magnet');
      }
    } else if (Math.abs(foe.x - f.x) < GRAPPLE_RANGE && f.specialCooldown <= 0) {
      f.specialCooldown = GRAPPLE_COOLDOWN;
      startAttack(f, 'grapple');
    } else if (f.meter >= ARC_COST) {
      startAttack(f, 'arc');
    } else {
      match.audio.click();
    }
  }
  clampToArena(f);
}

function clampToArena(f) {
  const half = f.def.width / 2;
  f.x = Math.max(ARENA_LEFT + half, Math.min(ARENA_RIGHT - half, f.x));
}

// Resolve one attack hitbox against the opponent. Called by the match
// after both fighters stepped, once per tick.
export function resolveHit(att, def, match) {
  const box = fighterHitbox(att);
  if (!box || att.attackHit) return;
  const hurt = fighterHurtbox(def);
  if (!rectsOverlap(box, hurt)) return;
  att.attackHit = true;
  const mv = att.attack;
  const blocked = def.blocking && def.onGround && !def.ko;
  match.stats.hits += 1;
  if (blocked) {
    const chip = Math.max(1, Math.round(mv.damage * CHIP_RATE));
    def.hp = Math.max(0, def.hp - chip);
    def.state = 'blockstun';
    def.stateT = 0;
    def.blockstun = mv.blockstun;
    def.vx = att.facing * mv.knockback * 0.5;
    def.flashT = 3;
    def.meter = Math.min(MAX_METER, def.meter + METER_ON_BLOCK);
    att.meter = Math.min(MAX_METER, att.meter + METER_ON_HIT);
    match.audio.block();
    match.spawnSparks((box.x + box.w / 2 + def.x) / 2, 600 - 110, 6, '#8fd8ff');
    match.spawnDamageNumber(def.x, 600 - 180, chip, '#8fd8ff');
    match.hitstop = Math.max(match.hitstop, 2);
    if (def.hp <= 0) match.koFighter(def, att);
    return;
  }
  // Armored stomp eats one hit while its armor window is up.
  if (def.armorT > 0 && def.state === 'attack') {
    def.armorT = 0;
    match.spawnSparks(def.x, 600 - 120, 8, '#ffffff');
    match.audio.block();
    return;
  }
  def.hp = Math.max(0, def.hp - mv.damage);
  def.state = 'hitstun';
  def.stateT = 0;
  def.hitstun = mv.hitstun;
  def.vx = att.facing * mv.knockback;
  def.flashT = 7;
  def.meter = Math.min(MAX_METER, def.meter + METER_ON_BLOCK);
  att.meter = Math.min(MAX_METER, att.meter + mv.meter);
  match.audio[mv.sound]();
  match.spawnSparks(def.x + att.facing * -20, 600 - 110, mv.damage >= 10 ? 16 : 9, mv.damage >= 10 ? '#ffd23c' : '#ffffff');
  match.spawnDamageNumber(def.x, 600 - 180, mv.damage, '#ffd23c');
  match.hitstop = Math.max(match.hitstop, mv.hitstop);
  match.shake = Math.max(match.shake, mv.shake);
  if (def.hp <= 0) match.koFighter(def, att);
}

// Resolve projectiles against the opponent.
export function resolveProjectile(p, def, match) {
  const hurt = fighterHurtbox(def);
  const box = { x: p.x - ARC.width / 2, y: p.y - ARC.height / 2, w: ARC.width, h: ARC.height };
  if (!rectsOverlap(box, hurt) || def.ko) return false;
  if (def.blocking && def.onGround) {
    def.hp = Math.max(0, def.hp - ARC.chip);
    def.state = 'blockstun';
    def.stateT = 0;
    def.blockstun = ARC.blockstun;
    match.audio.block();
    match.spawnSparks(def.x, p.y, 6, '#8fd8ff');
  } else {
    def.hp = Math.max(0, def.hp - ARC.damage);
    def.state = 'hitstun';
    def.stateT = 0;
    def.hitstun = ARC.hitstun;
    def.vx = p.dir * 4;
    def.flashT = 7;
    match.audio.zap();
    match.spawnSparks(def.x, p.y, 14, '#7df9ff');
    match.spawnDamageNumber(def.x, 600 - 180, ARC.damage, '#7df9ff');
    match.hitstop = Math.max(match.hitstop, 5);
    match.shake = Math.max(match.shake, 5);
  }
  if (def.hp <= 0) match.koFighter(def, match.fighterById(p.owner));
  return true;
}
