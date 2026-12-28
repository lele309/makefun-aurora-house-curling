// Stone motion: ice friction, the curl from rotation, sweeping, collisions
// between stones, and end scoring. Pure functions over plain stone objects
// so the player preview and the AI search run the exact same simulation.

import { HOUSE, PHYSICS, SHEET, STONE_RADIUS, clamp } from './config.js';

export function makeStone(team, x, y) {
  return {
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    spin: 0,
    moving: false,
    removed: false,
    touchedStone: false,
    delivered: false,
    counting: false,
  };
}

export function releaseStone(stone, angle, speed, turn) {
  stone.x = SHEET.hackX;
  stone.y = SHEET.centreY;
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = turn;
  stone.moving = true;
  stone.delivered = true;
  stone.touchedStone = false;
}

function stepStone(stone, dt, sweeping) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed <= 0) return;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  // Curl bends the stone sideways, strongest while it still has pace and
  // fading as it dies. Sweeping warms the ice: less friction, straighter line.
  const curlScale = clamp(speed / 240, 0, 1) * (sweeping ? PHYSICS.sweptCurlScale : 1);
  const curl = PHYSICS.curlAccel * stone.spin * curlScale;
  stone.vx += -uy * curl * dt;
  stone.vy += ux * curl * dt;
  const friction = PHYSICS.friction * (sweeping ? PHYSICS.sweptFrictionScale : 1);
  const nextSpeed = Math.max(0, Math.hypot(stone.vx, stone.vy) - friction * dt);
  if (nextSpeed <= PHYSICS.stopSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    stone.moving = false;
    return;
  }
  const scale = nextSpeed / Math.hypot(stone.vx, stone.vy);
  stone.vx *= scale;
  stone.vy *= scale;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.angle += stone.spin * dt * 0.9;
}

function collide(a, b, events) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = STONE_RADIUS * 2;
  if (dist === 0 || dist >= minDist) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;
  const relative = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (relative <= 0) return;
  // Equal masses: swap the normal components, softened by restitution.
  const impulse = relative * PHYSICS.restitution;
  a.vx -= impulse * nx;
  a.vy -= impulse * ny;
  b.vx += impulse * nx;
  b.vy += impulse * ny;
  a.moving = Math.hypot(a.vx, a.vy) > PHYSICS.stopSpeed;
  b.moving = Math.hypot(b.vx, b.vy) > PHYSICS.stopSpeed;
  a.touchedStone = true;
  b.touchedStone = true;
  if (events) events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: relative });
}

export function stepStones(stones, dt, sweepingStone, events) {
  const live = stones.filter((s) => !s.removed);
  for (const stone of live) {
    if (stone.moving) stepStone(stone, dt, stone === sweepingStone);
  }
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) collide(live[i], live[j], events);
  }
  for (const stone of live) {
    if (!stone.moving && Math.hypot(stone.vx, stone.vy) <= PHYSICS.stopSpeed) {
      stone.vx = 0;
      stone.vy = 0;
      stone.moving = false;
    }
    if (stone.x < SHEET.left - 30 || stone.x - STONE_RADIUS > SHEET.backLineX ||
        stone.y < SHEET.top - 26 || stone.y > SHEET.bottom + 26) {
      stone.removed = true;
      stone.moving = false;
    }
  }
}

export function anyMoving(stones) {
  return stones.some((s) => !s.removed && s.moving);
}

// A stone that stops short of the far hog line without touching another
// stone is taken off, as in the real game.
export function applyHogLineRule(stone) {
  if (!stone.removed && stone.delivered && !stone.touchedStone &&
      stone.x + STONE_RADIUS < SHEET.farHogX) {
    stone.removed = true;
    return true;
  }
  return false;
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}

// Simulate a delivery on copies; used for the dotted aim preview (without
// collisions) and by the AI search (with collisions).
export function simulateShot(stones, team, angle, speed, turn, withCollisions) {
  const copies = cloneStones(stones.filter((s) => !s.removed));
  const thrown = makeStone(team, SHEET.hackX, SHEET.centreY);
  releaseStone(thrown, angle, speed, turn);
  copies.push(thrown);
  const path = [];
  const dt = 1 / 120;
  for (let step = 0; step < 120 * 16 && anyMoving(copies); step++) {
    if (withCollisions) {
      stepStones(copies, dt, null, null);
    } else {
      stepStone(thrown, dt, false);
    }
    if (step % 14 === 0) path.push({ x: thrown.x, y: thrown.y });
    if (thrown.x - STONE_RADIUS > SHEET.backLineX) {
      thrown.removed = true;
      break;
    }
  }
  path.push({ x: thrown.x, y: thrown.y });
  applyHogLineRule(thrown);
  return { stones: copies, thrown, path };
}

export function houseDistance(stone) {
  return Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y);
}

export function inHouse(stone) {
  return !stone.removed && houseDistance(stone) <= HOUSE.rings[0] + STONE_RADIUS;
}

// Only the team holding the closest stone scores, one point per stone that
// lies closer than the other team's best.
export function scoreEnd(stones) {
  const inPlay = stones.filter((s) => inHouse(s));
  for (const stone of stones) stone.counting = false;
  if (inPlay.length === 0) return { team: -1, points: 0 };
  const sorted = [...inPlay].sort((a, b) => houseDistance(a) - houseDistance(b));
  const winner = sorted[0].team;
  let points = 0;
  for (const stone of sorted) {
    if (stone.team !== winner) break;
    stone.counting = true;
    points++;
  }
  return { team: winner, points };
}

export function shotName(speed) {
  if (speed < 300) return 'Guard weight';
  if (speed < 375) return 'Draw weight';
  if (speed < 445) return 'Firm draw';
  if (speed < 515) return 'Hit weight';
  return 'Peel weight';
}
