// Staged screenshots: ?shot=play|title|special|ko with &seed=N. Each scene
// plays the real match forward from a fresh state with the AI driving both
// robots, so the frame is what a real game looks like and the same seed
// always gives the same frame. No Math.random anywhere on this path.
import { createMatch, PHASE_FIGHT, PHASE_KO, PHASE_ROUND_END } from './match.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_ROUND_END } from './render.js';

const EMPTY_PAD = { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false };

function aiPads(match) {
  return { p1: match.ai1.pad(match.f1, match.f2), p2: match.ai2.pad(match.f2, match.f1) };
}

function runTicks(match, n, padsFn) {
  for (let i = 0; i < n; i += 1) match.step(padsFn ? padsFn(match) : aiPads(match));
}

// Mid-fight: ~9 seconds of AI vs AI, frozen while a hit lands.
export function stagePlay(match) {
  runTicks(match, 60 * 9, aiPads);
  // Keep stepping until a fighter is mid-attack with an active hitbox, or give up after 4s.
  for (let i = 0; i < 240; i += 1) {
    const a1 = match.f1.state === 'attack' && match.f1.attack && match.f1.stateT >= match.f1.attack.startup;
    const a2 = match.f2.state === 'attack' && match.f2.attack && match.f2.stateT >= match.f2.attack.startup;
    if ((a1 || a2) && match.phase === PHASE_FIGHT) break;
    match.step(aiPads(match));
    if (match.phase !== PHASE_FIGHT) break;
  }
  return { screen: SCREEN_PLAY };
}

// Title screen with the two robots posing in the arena.
export function stageTitle(match) {
  match.tick = 30;
  return { screen: SCREEN_TITLE };
}

// Special mid-flight: SPARK fires the Electric Arc while BOLT closes in.
export function stageSpecial(match) {
  runTicks(match, 60 * 4, aiPads);
  // Force SPARK to throw the arc: walk her into range, spend the meter.
  match.f2.meter = 100;
  match.f2.x = 880;
  match.f2.facing = -1;
  match.f1.x = 420;
  match.f1.facing = 1;
  const arcPad = { left: false, right: false, up: false, down: false, jab: false, kick: false, special: true };
  match.step({ p1: EMPTY_PAD, p2: arcPad });
  // Wait until the bolt is actually in the air, then let it travel mid-arena.
  let waited = 0;
  while (match.projectiles.length === 0 && waited < 40 && match.phase === PHASE_FIGHT) {
    match.step({ p1: EMPTY_PAD, p2: EMPTY_PAD });
    waited += 1;
  }
  for (let i = 0; i < 8; i += 1) match.step({ p1: EMPTY_PAD, p2: EMPTY_PAD });
  // If the arc somehow missed (blocked/fizzled), re-fire once deterministically.
  if (match.projectiles.length === 0 && match.phase === PHASE_FIGHT) {
    match.f2.state = 'idle';
    match.f2.stateT = 0;
    match.f2.attack = null;
    match.f2.meter = 100;
    match.step({ p1: EMPTY_PAD, p2: arcPad });
    waited = 0;
    while (match.projectiles.length === 0 && waited < 40 && match.phase === PHASE_FIGHT) {
      match.step({ p1: EMPTY_PAD, p2: EMPTY_PAD });
      waited += 1;
    }
    for (let i = 0; i < 8; i += 1) match.step({ p1: EMPTY_PAD, p2: EMPTY_PAD });
  }
  return { screen: SCREEN_PLAY };
}

// Round ending: SPARK is one hit from KO; BOLT lands the haymaker.
export function stageKo(match) {
  runTicks(match, 60 * 3, aiPads);
  match.f2.hp = 9;
  match.f2.x = 820;
  match.f2.facing = -1;
  match.f1.x = 690;
  match.f1.facing = 1;
  match.f1.meter = 100;
  // BOLT throws the haymaker point blank.
  const kickPad = { left: false, right: false, up: false, down: false, jab: false, kick: true, special: false };
  match.step({ p1: kickPad, p2: EMPTY_PAD });
  for (let i = 0; i < 60 && match.phase === PHASE_FIGHT; i += 1) {
    match.step({ p1: EMPTY_PAD, p2: EMPTY_PAD });
  }
  // If the KO somehow did not land, force it deterministically.
  if (match.phase === PHASE_FIGHT) {
    match.f2.hp = 0;
    match.koFighter(match.f2, match.f1);
  }
  // Advance through the KO beat so the K.O. banner is on screen.
  for (let i = 0; i < 200 && match.phase !== PHASE_ROUND_END; i += 1) {
    match.step({ p1: EMPTY_PAD, p2: EMPTY_PAD });
  }
  return { screen: match.phase === PHASE_ROUND_END ? SCREEN_ROUND_END : SCREEN_PLAY };
}

export function stageShot(name, match) {
  if (name === 'play') return stagePlay(match);
  if (name === 'special') return stageSpecial(match);
  if (name === 'ko') return stageKo(match);
  return stageTitle(match);
}
