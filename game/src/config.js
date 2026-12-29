// Senja Sheet — rink geometry, teams and tuning for a dusk-lit championship sheet.
export const VIEW = { w: 1280, h: 720 };
export const SHEET = { x: 64, y: 104, w: 1152, h: 500 };
export const HOUSE = { x: 1018, y: 354, rings: [148, 98, 54, 17] };
export const HACK = { x: 178, y: 354 };
export const HOG_X = 812;
export const BACK_X = 1178;
export const STONE_R = 16;
export const ENDS = 4;
export const STONES_PER_END = 8;

export const TEAMS = [
  { id: 'ember', name: 'EMBER', skip: 'You', color: '#f2622e', dark: '#a83a12', light: '#ffb08a' },
  { id: 'frost', name: 'FROST', skip: 'Rival skip', color: '#1287a8', dark: '#0a5468', light: '#8fd8ec' },
];

export const PHYSICS = {
  friction: 60,          // px/s^2 of ice drag on a resting line
  sweptFriction: 36,     // sweeping warms the pebble: the stone runs farther
  curlAccel: 17,         // sideways pull from rotation, strongest as the stone slows
  sweptCurl: 0.35,       // sweeping also holds the stone straighter
  restitution: 0.93,     // granite on granite keeps most of its energy
  minSpeed: 7,           // below this a stone is at rest
  throwMin: 205,
  throwMax: 455,
};

// Weight names curlers actually call, mapped from release speed.
export function weightName(speed) {
  if (speed < 255) return 'Guard weight';
  if (speed < 315) return 'Draw weight';
  if (speed < 360) return 'Hack weight';
  if (speed < 410) return 'Take-out weight';
  return 'Peel weight';
}

export function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
