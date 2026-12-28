// All drawing for Aurora House Curling: the northern-lights rink seen from
// above, the sheet and house, granite stones, curlers with brooms, brush
// trails, the scoreboard with end and hammer, and the title and banners.

import { HOUSE, MATCH, SHEET, STONE_RADIUS, TEAMS, VIEW, seededRandom } from './config.js';

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

export function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#071426');
  sky.addColorStop(0.45, '#0b2440');
  sky.addColorStop(1, '#123a52');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const random = seededRandom(77);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 130; i++) {
    const x = random() * VIEW.width;
    const y = random() * 150;
    ctx.globalAlpha = 0.25 + random() * 0.7;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Aurora ribbons drifting over the rink roof line.
  const ribbons = [
    ['rgba(45,212,191,0.34)', 26, 34],
    ['rgba(96,165,250,0.26)', 52, 46],
    ['rgba(192,132,252,0.18)', 82, 58],
  ];
  for (const [colour, baseY, amp] of ribbons) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 32) {
      const y = baseY + Math.sin(x / 190 + time * 0.35) * amp * 0.32 + Math.sin(x / 61) * 7;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let x = VIEW.width; x >= 0; x -= 32) {
      const y = baseY + amp + Math.sin(x / 170 + time * 0.35) * amp * 0.3;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
  }
  // Distant spruce silhouettes along the bottom edge.
  ctx.fillStyle = '#062033';
  const treeRandom = seededRandom(9);
  for (let x = -10; x < VIEW.width; x += 34) {
    const h = 34 + treeRandom() * 42;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.height);
    ctx.lineTo(x + 15, VIEW.height - h);
    ctx.lineTo(x + 30, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawSheet(ctx) {
  // Boards and the ice itself.
  ctx.fillStyle = '#7c4a21';
  roundedRect(ctx, SHEET.left - 16, SHEET.top - 16, SHEET.right - SHEET.left + 32, SHEET.bottom - SHEET.top + 32, 22);
  ctx.fill();
  ctx.fillStyle = '#a16207';
  roundedRect(ctx, SHEET.left - 10, SHEET.top - 10, SHEET.right - SHEET.left + 20, SHEET.bottom - SHEET.top + 20, 18);
  ctx.fill();
  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, '#e8f6fb');
  ice.addColorStop(0.55, '#d7eef8');
  ice.addColorStop(1, '#c4e6f5');
  ctx.fillStyle = ice;
  roundedRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.fill();
  ctx.save();
  roundedRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.clip();
  // Pebbled ice texture and skate sheen.
  const random = seededRandom(4242);
  for (let i = 0; i < 2600; i++) {
    const x = SHEET.left + random() * (SHEET.right - SHEET.left);
    const y = SHEET.top + random() * (SHEET.bottom - SHEET.top);
    ctx.fillStyle = random() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(125,184,216,0.28)';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.ellipse(620, 300, 520, 90, -0.08, 0, Math.PI * 2);
  ctx.fill();
  // Centre line, tee line, hog lines and back line.
  ctx.strokeStyle = 'rgba(37,99,235,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(SHEET.left + 8, SHEET.centreY);
  ctx.lineTo(SHEET.right - 8, SHEET.centreY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,38,38,0.75)';
  ctx.lineWidth = 7;
  for (const x of [SHEET.nearHogX, SHEET.farHogX]) {
    ctx.beginPath();
    ctx.moveTo(x, SHEET.top + 6);
    ctx.lineTo(x, SHEET.bottom - 6);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(37,99,235,0.7)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(HOUSE.x, SHEET.top + 6);
  ctx.lineTo(HOUSE.x, SHEET.bottom - 6);
  ctx.moveTo(SHEET.backLineX, SHEET.top + 6);
  ctx.lineTo(SHEET.backLineX, SHEET.bottom - 6);
  ctx.stroke();
  // The house: teal, white, amber and button rings.
  const ringColours = ['#0e7490', '#f8fafc', '#d97706', '#f8fafc'];
  HOUSE.rings.forEach((radius, index) => {
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = ringColours[index];
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,60,90,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#b91c1c';
  ctx.fill();
  // The hack where stones are delivered from.
  ctx.fillStyle = '#334155';
  roundedRect(ctx, SHEET.hackX - 30, SHEET.centreY - 26, 14, 52, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(8,80,110,0.75)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HACK', SHEET.hackX - 23, SHEET.centreY + 48);
  ctx.fillStyle = 'rgba(185,28,28,0.85)';
  ctx.fillText('HOG LINE', SHEET.farHogX, SHEET.top + 24);
  ctx.fillStyle = 'rgba(8,80,110,0.8)';
  ctx.fillText('THE HOUSE', HOUSE.x, HOUSE.y - HOUSE.rings[0] - 16);
  ctx.restore();
  // Rink boards lettering.
  ctx.fillStyle = 'rgba(255,251,235,0.92)';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NORTHLIGHT RINK', 330, SHEET.top - 24);
  ctx.fillText('PEBBLE & CO. BROOMS', 700, SHEET.top - 24);
  ctx.fillText('AURORA HOUSE CURLING CLUB', 1030, SHEET.top - 24);
}

export function drawBrushTrail(ctx, trail) {
  for (const mark of trail) {
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.rotate(mark.angle);
    ctx.globalAlpha = mark.life * 0.34;
    ctx.fillStyle = '#ffffff';
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(-13, i * 4 - 1, 26, 2);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function drawStone(ctx, stone, time) {
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.beginPath();
  ctx.ellipse(4, 7, STONE_RADIUS + 3, STONE_RADIUS - 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(8,47,73,0.28)';
  ctx.fill();
  if (stone.counting) {
    ctx.beginPath();
    ctx.arc(0, 0, STONE_RADIUS + 7 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  const granite = ctx.createRadialGradient(-5, -6, 3, 0, 0, STONE_RADIUS + 2);
  granite.addColorStop(0, '#cbd5e1');
  granite.addColorStop(0.65, '#64748b');
  granite.addColorStop(1, '#334155');
  ctx.beginPath();
  ctx.arc(0, 0, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = granite;
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.stroke();
  const random = seededRandom(100 + stone.team * 17);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 22; i++) {
    const a = random() * Math.PI * 2;
    const r = random() * (STONE_RADIUS - 3);
    ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2, 2);
  }
  // Coloured handle, rotating with the stone so its curl is visible.
  ctx.rotate(stone.angle);
  ctx.fillStyle = team.handle;
  roundedRect(ctx, -11, -5, 22, 10, 5);
  ctx.fill();
  ctx.fillStyle = team.handleDark;
  roundedRect(ctx, -4, -8, 8, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCurler(ctx, x, y, team, broomAngle, sweeping, time) {
  const colours = TEAMS[team];
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.ellipse(3, 8, 17, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(8,47,73,0.25)';
  ctx.fill();
  // Broom, scrubbing back and forth while sweeping.
  const scrub = sweeping ? Math.sin(time * 26) * 9 : 0;
  ctx.save();
  ctx.rotate(broomAngle);
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(38, scrub);
  ctx.stroke();
  ctx.fillStyle = colours.handle;
  roundedRect(ctx, 34, scrub - 7, 18, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  for (let i = 0; i < 5; i++) ctx.fillRect(49, scrub - 6 + i * 3, 7, 2);
  ctx.restore();
  // Body and head from above.
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fillStyle = colours.jacket;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c79b';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -2, 8, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#1f2937';
  ctx.fill();
  ctx.restore();
}

export function drawAimPreview(ctx, path, team) {
  ctx.save();
  path.forEach((point, index) => {
    if (index % 2 === 1) return;
    const radius = 3 + index * 0.12;
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = TEAMS[team].glow;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });
  const end = path[path.length - 1];
  if (end) {
    ctx.beginPath();
    ctx.arc(end.x, end.y, STONE_RADIUS, 0, Math.PI * 2);
    ctx.strokeStyle = TEAMS[team].handle;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export function drawScoreboard(ctx, game) {
  const x = 86;
  const y = 18;
  const width = 1108;
  const height = 104;
  ctx.save();
  ctx.fillStyle = 'rgba(4,25,43,0.88)';
  roundedRect(ctx, x, y, width, height, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125,211,252,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f0f9ff';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText('AURORA HOUSE CURLING', x + 24, y + 38);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#bae6fd';
  ctx.fillText(game.difficultyName + '  ·  ' + MATCH.ends + ' ends  ·  ' + MATCH.stonesPerEnd + ' stones each', x + 24, y + 64);
  ctx.fillStyle = '#fef9c3';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(game.message, x + 24, y + 90);
  // End, hammer and total score, always on screen.
  const panelX = x + 560;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundedRect(ctx, panelX, y + 12, 524, 80, 12);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('END', panelX + 52, y + 36);
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(game.end + ' / ' + MATCH.ends, panelX + 52, y + 76);
  TEAMS.forEach((team, index) => {
    const blockX = panelX + 112 + index * 208;
    ctx.beginPath();
    ctx.arc(blockX + 12, y + 32, 11, 0, Math.PI * 2);
    ctx.fillStyle = team.handle;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText(team.name, blockX + 30, y + 39);
    ctx.font = '900 36px system-ui, sans-serif';
    ctx.fillText(String(game.scores[index]), blockX + 2, y + 82);
    // Stones still to throw this end, beside the score.
    const left = game.stonesLeft[index];
    for (let i = 0; i < MATCH.stonesPerEnd; i++) {
      ctx.beginPath();
      ctx.arc(blockX + 44 + i * 14, y + 70, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = i < left ? team.handle : 'rgba(255,255,255,0.18)';
      ctx.fill();
    }
    if (game.hammer === index) {
      ctx.fillStyle = '#facc15';
      roundedRect(ctx, blockX + 118, y + 16, 84, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#422006';
      ctx.font = '900 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HAMMER', blockX + 160, y + 32);
    }
  });
  ctx.restore();
}

export function drawEndTable(ctx, game) {
  const x = 430;
  const y = 196;
  ctx.save();
  ctx.fillStyle = 'rgba(4,25,43,0.9)';
  roundedRect(ctx, x, y, 420, 190, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(250,204,21,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef9c3';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText(game.banner, x + 210, y + 40);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('ENDS', x + 210, y + 74);
  TEAMS.forEach((team, index) => {
    ctx.fillStyle = team.handle;
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText(team.name, x + 130 + index * 160, y + 102);
  });
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  const auroraEnds = game.endScores.map((s) => (s.team === 0 ? s.points : 0)).join(' · ');
  const emberEnds = game.endScores.map((s) => (s.team === 1 ? s.points : 0)).join(' · ');
  ctx.fillText(auroraEnds || '-', x + 130, y + 130);
  ctx.fillText(emberEnds || '-', x + 290, y + 130);
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText('TOTAL  ' + game.scores[0] + '  —  ' + game.scores[1], x + 210, y + 168);
  ctx.restore();
}

export function drawTitle(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,18,32,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText('AURORA HOUSE', VIEW.width / 2, 238);
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillStyle = '#5eead4';
  ctx.fillText('C U R L I N G', VIEW.width / 2, 296);
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('Draw, guard and take out under the northern lights.', VIEW.width / 2, 342);
  ctx.fillText('Mouse aims · hold SPACE for weight, release to deliver · hold SPACE to sweep', VIEW.width / 2, 380);
  ctx.fillText('Q / E choose the curl · 1-3 difficulty · H help · M sound', VIEW.width / 2, 414);
  ctx.fillStyle = '#facc15';
  roundedRect(ctx, VIEW.width / 2 - 150, 452, 300, 62, 16);
  ctx.fill();
  ctx.fillStyle = '#422006';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('CLICK TO PLAY', VIEW.width / 2, 492);
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = '#bae6fd';
  ctx.fillText('Difficulty: ' + game.difficultyName + '  (press 1, 2 or 3)', VIEW.width / 2, 552);
  ctx.restore();
}

export function drawHelp(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,18,32,0.82)';
  roundedRect(ctx, 300, 150, 680, 420, 20);
  ctx.fill();
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('How to curl', 340, 202);
  ctx.font = '600 19px system-ui, sans-serif';
  const lines = [
    'Aim with the mouse or A / D. The dotted line shows the curl.',
    'Q and E pick which way the stone turns as it slides.',
    'Hold SPACE (or the mouse) to build weight, release to deliver.',
    'While your stone slides, hold SPACE to sweep: sweeping makes',
    'it run farther and straighter. Watch the brush trail bend it.',
    'Closest stone to the button scores; only one team scores an end.',
    'The team that did not score takes the hammer (last stone).',
    'A stone stopping short of the hog line untouched is removed.',
    'P pauses, R restarts, M mutes, H closes this help.',
  ];
  lines.forEach((line, index) => ctx.fillText(line, 340, 248 + index * 34));
  ctx.restore();
}

export function drawWeightMeter(ctx, game) {
  const x = 340;
  const y = 640;
  const width = 600;
  ctx.save();
  ctx.fillStyle = 'rgba(4,25,43,0.88)';
  roundedRect(ctx, x - 18, y - 34, width + 36, 76, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125,211,252,0.6)';
  ctx.stroke();
  const gradient = ctx.createLinearGradient(x, y, x + width, y);
  gradient.addColorStop(0, '#38bdf8');
  gradient.addColorStop(0.45, '#2dd4bf');
  gradient.addColorStop(0.75, '#facc15');
  gradient.addColorStop(1, '#ef4444');
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundedRect(ctx, x, y, width, 22, 11);
  ctx.fill();
  ctx.fillStyle = gradient;
  roundedRect(ctx, x, y, Math.max(22, width * game.charge), 22, 11);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(game.meterLabel, x, y - 12);
  ctx.textAlign = 'right';
  ctx.fillText(game.turnLabel, x + width, y - 12);
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = '#bae6fd';
  ctx.textAlign = 'left';
  ctx.fillText('GUARD', x + 8, y + 38);
  ctx.textAlign = 'center';
  ctx.fillText('DRAW', x + width * 0.42, y + 38);
  ctx.fillText('HIT', x + width * 0.74, y + 38);
  ctx.textAlign = 'right';
  ctx.fillText('PEEL', x + width - 8, y + 38);
  ctx.restore();
}
