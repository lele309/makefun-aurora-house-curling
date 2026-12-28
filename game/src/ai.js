// The Ember skip: reads the house, picks a plan (draw, guard, freeze or
// take-out), then searches angle, weight and turn through the same physics
// the player throws with, keeping the shot that leaves the best position.

import { HOUSE, MATCH, SHEET } from './config.js';
import { houseDistance, inHouse, scoreEnd, simulateShot } from './physics.js';

function evaluatePosition(stones, aiTeam, stonesLeftForAi, stonesLeftForPlayer) {
  const result = scoreEnd(stones.map((s) => ({ ...s })));
  let value = 0;
  if (result.team === aiTeam) value += 3 + result.points * 2.2;
  if (result.team === MATCH.playerTeam) value -= 3 + result.points * 2.2;
  for (const stone of stones) {
    if (stone.removed) continue;
    const dist = houseDistance(stone);
    if (inHouse(stone)) {
      const closeness = Math.max(0, 1 - dist / (HOUSE.rings[0] + 15));
      value += (stone.team === aiTeam ? 1 : -1) * (0.35 + closeness * 0.9);
    } else if (stone.x > SHEET.farHogX && stone.x < HOUSE.x - 60 &&
               Math.abs(stone.y - SHEET.centreY) < 70) {
      // A guard in front of the house is worth something to its owner.
      value += stone.team === aiTeam ? 0.32 : -0.32;
    }
  }
  // With the hammer and stones in hand, a blank end is not a disaster.
  if (result.team === -1 && stonesLeftForAi > stonesLeftForPlayer) value += 0.4;
  return value;
}

export function describeAiPlan(stones, aiTeam) {
  const playerBest = stones
    .filter((s) => !s.removed && s.team === MATCH.playerTeam && inHouse(s))
    .sort((a, b) => houseDistance(a) - houseDistance(b))[0];
  const aiBest = stones
    .filter((s) => !s.removed && s.team === aiTeam && inHouse(s))
    .sort((a, b) => houseDistance(a) - houseDistance(b))[0];
  if (playerBest && (!aiBest || houseDistance(playerBest) < houseDistance(aiBest))) {
    return 'Ember calls the take-out';
  }
  if (aiBest && houseDistance(aiBest) < 45) return 'Ember guards the shot stone';
  if (aiBest) return 'Ember draws in behind cover';
  return 'Ember draws to the button';
}

export function chooseAiShot(stones, aiTeam, difficulty, stonesLeftForAi, stonesLeftForPlayer, random) {
  let best = null;
  const turns = [-1, 1];
  for (const turn of turns) {
    for (let angleDeg = -7; angleDeg <= 7; angleDeg += 1) {
      const angle = (angleDeg * Math.PI) / 180;
      for (let speed = 235; speed <= 545; speed += 22) {
        const sim = simulateShot(stones, aiTeam, angle, speed, turn, true);
        if (sim.thrown.removed && speed < 400) continue;
        const value = evaluatePosition(sim.stones, aiTeam, stonesLeftForAi, stonesLeftForPlayer)
          + random() * 0.05;
        if (!best || value > best.value) best = { angle, speed, turn, value };
      }
    }
  }
  // Execution error shrinks on the higher difficulty settings.
  const angleError = (random() * 2 - 1) * difficulty.aiAngleError;
  const speedError = (random() * 2 - 1) * difficulty.aiSpeedError;
  return {
    angle: best.angle + angleError,
    speed: best.speed + speedError,
    turn: best.turn,
    plan: describeAiPlan(stones, aiTeam),
  };
}
