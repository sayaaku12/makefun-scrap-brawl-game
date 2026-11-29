// Move data: every attack both robots can throw, with distinct reach,
// speed and recovery so the match-up is learnable. Times are in ticks
// (60 ticks = 1 second). Damage, knockback, hitstun and hitstop are tuned
// so light hits chain and heavy hits feel heavy.
export const MOVES = {
  bolt: {
    jab: {
      name: 'Rivet Jab', startup: 5, active: 3, recovery: 9,
      damage: 5, reach: 92, height: 46, yOff: 78,
      knockback: 2.5, hitstun: 13, blockstun: 8, hitstop: 3, shake: 2,
      lunge: 2.2, meter: 7, sound: 'jab',
    },
    haymaker: {
      name: 'Haymaker', startup: 17, active: 4, recovery: 22,
      damage: 14, reach: 148, height: 62, yOff: 66,
      knockback: 7, hitstun: 22, blockstun: 13, hitstop: 7, shake: 7,
      lunge: 4.5, meter: 12, sound: 'haymaker',
    },
    stomp: {
      name: 'Scrap Stomp', startup: 12, active: 4, recovery: 20,
      damage: 11, reach: 108, height: 40, yOff: 118,
      knockback: 5, hitstun: 20, blockstun: 12, hitstop: 6, shake: 6,
      lunge: 1.2, meter: 10, sound: 'stomp', armor: true, crouch: true,
    },
    magnet: {
      name: 'Magnet Pull', startup: 8, active: 22, recovery: 14,
      damage: 0, reach: 0, height: 0, yOff: 0,
      knockback: 0, hitstun: 0, blockstun: 0, hitstop: 0, shake: 0,
      lunge: 0, meter: 0, sound: 'magnet', special: 'magnet',
    },
  },
  spark: {
    jab: {
      name: 'Spark Jab', startup: 3, active: 3, recovery: 7,
      damage: 4, reach: 82, height: 42, yOff: 82,
      knockback: 2, hitstun: 11, blockstun: 7, hitstop: 2, shake: 2,
      lunge: 2.6, meter: 7, sound: 'jab',
    },
    roundhouse: {
      name: 'Arc Roundhouse', startup: 11, active: 4, recovery: 16,
      damage: 10, reach: 138, height: 56, yOff: 74,
      knockback: 5.5, hitstun: 18, blockstun: 11, hitstop: 5, shake: 5,
      lunge: 3.6, meter: 10, sound: 'kick',
    },
    arc: {
      name: 'Electric Arc', startup: 13, active: 2, recovery: 18,
      damage: 0, reach: 0, height: 0, yOff: 0,
      knockback: 0, hitstun: 0, blockstun: 0, hitstop: 0, shake: 0,
      lunge: 0, meter: 0, sound: 'zap', special: 'arc',
    },
    grapple: {
      name: 'Grapple Hook', startup: 9, active: 3, recovery: 20,
      damage: 8, reach: 0, height: 0, yOff: 0,
      knockback: 0, hitstun: 16, blockstun: 0, hitstop: 5, shake: 4,
      lunge: 0, meter: 8, sound: 'grapple', special: 'grapple',
    },
  },
};

// The projectile the Electric Arc fires: a crackling bolt that travels
// across the arena and can be blocked for chip damage.
export const ARC = {
  speed: 8.5, damage: 9, hitstun: 16, blockstun: 10, chip: 2, width: 46, height: 26,
};

export function totalFrames(move) {
  return move.startup + move.active + move.recovery;
}
