// Simple readable AI: close the distance, pick a move by range, block
// when the opponent winds up, jump out of the corner sometimes. Every
// decision draws from the match RNG, so AI vs AI replays are deterministic.
import { MAGNET_RANGE, GRAPPLE_RANGE, ARC_COST } from './config.js';

export function createAiController(rng, skill) {
  let thinkT = 0;
  let plan = { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false };
  let held = { left: false, right: false, up: false, down: false };

  function decide(me, foe) {
    const dist = Math.abs(foe.x - me.x);
    const towardMe = foe.x > me.x;
    const next = { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false };
    // Block when the foe is mid-attack and close.
    if (foe.state === 'attack' && foe.stateT < foe.attack.startup && dist < 190 && rng.chance(0.45 * skill)) {
      next.left = !towardMe;
      next.right = towardMe;
      next.down = rng.chance(0.3);
      return next;
    }
    // Retreat and recharge when hurt and cornered.
    if (me.hp < 25 && dist < 130 && rng.chance(0.35)) {
      next.left = towardMe;
      next.right = !towardMe;
      return next;
    }
    if (dist > 200) {
      next.left = !towardMe;
      next.right = towardMe;
      if (me.def.id === 'spark' && me.meter >= ARC_COST && rng.chance(0.3 * skill)) next.special = true;
      if (me.def.id === 'bolt' && dist < MAGNET_RANGE && me.specialCooldown <= 0 && rng.chance(0.25 * skill)) next.special = true;
      if (rng.chance(0.05)) next.up = true;
    } else if (dist > 120) {
      next.left = !towardMe;
      next.right = towardMe;
      if (me.def.id === 'spark' && rng.chance(0.4 * skill)) next.kick = true;
      if (me.def.id === 'bolt' && rng.chance(0.3 * skill)) next.kick = true;
      if (me.def.id === 'spark' && dist < GRAPPLE_RANGE && me.specialCooldown <= 0 && rng.chance(0.2 * skill)) next.special = true;
    } else {
      // In range: mix jabs, heavies, stomp and the occasional jump.
      const roll = rng.next();
      if (roll < 0.42) next.jab = true;
      else if (roll < 0.68) next.kick = true;
      else if (roll < 0.78) { next.down = true; next.kick = true; }
      else if (roll < 0.86 && me.def.id === 'bolt' && me.specialCooldown <= 0) next.special = true;
      else if (roll < 0.92) next.up = true;
      else { next.left = towardMe; next.right = !towardMe; }
    }
    return next;
  }

  return {
    pad(me, foe) {
      thinkT -= 1;
      if (thinkT <= 0) {
        plan = decide(me, foe);
        held = { left: plan.left, right: plan.right, up: plan.up, down: plan.down };
        // Edge-triggered buttons fire once per plan; holds persist while planned.
        thinkT = 6 + Math.floor(rng.next() * 10);
        return plan;
      }
      return { left: held.left, right: held.right, up: held.up, down: held.down, jab: false, kick: false, special: false };
    },
  };
}
