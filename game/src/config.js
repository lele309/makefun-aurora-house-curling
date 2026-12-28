// Aurora House Curling: shared rink geometry, teams and tuning constants.
// The sheet is drawn from above, hack on the left, house on the right.

export const VIEW = { width: 1280, height: 720 };

export const SHEET = {
  left: 86,
  right: 1194,
  top: 168,
  bottom: 612,
  centreY: 390,
  hackX: 178,
  nearHogX: 338,
  farHogX: 724,
  teeX: 1012,
  backLineX: 1148,
};

export const HOUSE = {
  x: SHEET.teeX,
  y: SHEET.centreY,
  rings: [112, 76, 40, 15],
};

export const STONE_RADIUS = 15;

export const TEAMS = [
  {
    id: 'aurora',
    name: 'AURORA',
    short: 'AUR',
    handle: '#14b8a6',
    handleDark: '#0f766e',
    glow: 'rgba(45, 212, 191, 0.55)',
    jacket: '#0d9488',
  },
  {
    id: 'ember',
    name: 'EMBER',
    short: 'EMB',
    handle: '#f97316',
    handleDark: '#c2410c',
    glow: 'rgba(251, 146, 60, 0.55)',
    jacket: '#ea580c',
  },
];

export const MATCH = {
  ends: 4,
  stonesPerEnd: 6,
  playerTeam: 0,
  aiTeam: 1,
};

// Physics tuning in canvas pixels and seconds. A draw to the tee needs a
// release speed near 340 px/s; a firm take-out is up around 510 px/s.
export const PHYSICS = {
  friction: 68,
  sweptFrictionScale: 0.52,
  curlAccel: 5.6,
  sweptCurlScale: 0.42,
  restitution: 0.94,
  stopSpeed: 4,
  minReleaseSpeed: 175,
  maxReleaseSpeed: 565,
};

export const DIFFICULTIES = [
  { name: 'Club Night', aiAngleError: 0.012, aiSpeedError: 14 },
  { name: 'Bonspiel', aiAngleError: 0.007, aiSpeedError: 9 },
  { name: 'Skip Master', aiAngleError: 0.0035, aiSpeedError: 5 },
];

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Small deterministic generator so ice pebble and sparkle look the same on
// every load and in every screenshot.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
