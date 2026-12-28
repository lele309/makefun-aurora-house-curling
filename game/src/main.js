// Aurora House Curling: game flow, input, sweeping, AI turns, end scoring
// and the seeded screenshot scenes. Rendering lives in render.js, stone
// motion in physics.js and the Ember skip in ai.js.

import { DIFFICULTIES, HOUSE, MATCH, PHYSICS, SHEET, TEAMS, VIEW, clamp } from './config.js';
import { anyMoving, applyHogLineRule, makeStone, releaseStone, scoreEnd, shotName, simulateShot, stepStones } from './physics.js';
import { chooseAiShot } from './ai.js';
import { SoundEngine } from './audio.js';
import {
  drawAimPreview, drawBackdrop, drawBrushTrail, drawCurler, drawEndTable,
  drawHelp, drawScoreboard, drawSheet, drawStone, drawTitle, drawWeightMeter,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const statusLine = document.getElementById('status');

class CurlingGame {
  constructor() {
    this.sound = new SoundEngine();
    this.difficultyIndex = 1;
    this.keys = new Set();
    this.mouse = { x: HOUSE.x, y: SHEET.centreY, down: false };
    this.trail = [];
    this.time = 0;
    this.shotMode = new URLSearchParams(window.location.search).get('shot');
    this.resetMatch();
    if (this.shotMode) this.setupShotScene(this.shotMode);
    this.bindInput();
    this.lastFrame = performance.now();
    requestAnimationFrame((now) => this.frame(now));
  }

  get difficultyName() {
    return DIFFICULTIES[this.difficultyIndex].name;
  }

  get meterLabel() {
    if (this.state === 'sliding' && this.currentStone && this.currentStone.team === MATCH.playerTeam) {
      return this.sweeping ? 'SWEEPING! The stone runs farther and straighter' : 'Hold SPACE to sweep';
    }
    if (this.state === 'aim' || this.state === 'charging') {
      const speed = PHYSICS.minReleaseSpeed + this.charge * (PHYSICS.maxReleaseSpeed - PHYSICS.minReleaseSpeed);
      return 'Weight: ' + shotName(speed) + ' — hold SPACE, release to deliver';
    }
    return 'Aurora (you) vs Ember (the skip)';
  }

  get turnLabel() {
    return this.turn > 0 ? 'Curl: in-turn ↷ (Q/E)' : 'Curl: out-turn ↶ (Q/E)';
  }

  resetMatch() {
    this.scores = [0, 0];
    this.endScores = [];
    this.end = 1;
    this.hammer = MATCH.playerTeam;
    this.state = 'title';
    this.message = 'Four ends under the lights. You hold the hammer first.';
    this.banner = '';
    this.startEnd();
    this.state = 'title';
  }

  startEnd() {
    this.stones = [];
    this.stonesLeft = [MATCH.stonesPerEnd, MATCH.stonesPerEnd];
    this.throwOrder = [];
    const first = 1 - this.hammer;
    for (let i = 0; i < MATCH.stonesPerEnd; i++) this.throwOrder.push(first, this.hammer);
    this.throwIndex = 0;
    this.currentStone = null;
    this.trail = [];
    this.charge = 0.42;
    this.aimAngle = 0;
    this.turn = 1;
    this.sweeping = false;
    this.aiTimer = 0;
    this.announceTurn();
  }

  currentTeam() {
    return this.throwOrder[this.throwIndex];
  }

  announceTurn() {
    if (this.throwIndex >= this.throwOrder.length) return;
    const team = this.currentTeam();
    const left = this.stonesLeft[team];
    if (team === MATCH.playerTeam) {
      this.state = 'aim';
      this.message = 'Your stone — ' + left + ' left this end' + (left === 1 && this.hammer === team ? ', hammer in hand!' : '. Aim, then hold SPACE.');
    } else {
      this.state = 'aiThink';
      this.aiTimer = 1.1;
      this.message = 'Ember skip studies the house…';
    }
    statusLine.textContent = this.message;
  }

  bindInput() {
    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
      if (event.repeat) return;
      this.keys.add(key);
      this.sound.ensureStarted();
      if (key === 'q') this.turn = -1;
      if (key === 'e') this.turn = 1;
      if (key === 'm') this.message = this.sound.toggleMute() ? 'Sound off.' : 'Sound on.';
      if (key === 'h') this.showHelp = !this.showHelp;
      if (key === 'p' && this.state !== 'title') this.paused = !this.paused;
      if (key === 'r') this.resetMatch();
      if (['1', '2', '3'].includes(key)) {
        this.difficultyIndex = Number(key) - 1;
        this.message = 'Difficulty: ' + this.difficultyName + '.';
      }
      if (key === ' ' && this.state === 'title') this.beginPlay();
      if (key === ' ' && this.state === 'aim') this.state = 'charging';
      if (key === 'enter' && (this.state === 'endScore' || this.state === 'gameOver')) this.advanceAfterEnd();
    });
    window.addEventListener('keyup', (event) => {
      const key = event.key.toLowerCase();
      this.keys.delete(key);
      if (key === ' ' && this.state === 'charging') this.deliverPlayerStone();
    });
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
      if (this.state === 'aim' || this.state === 'charging') {
        this.aimAngle = clamp(Math.atan2(this.mouse.y - SHEET.centreY, Math.max(220, this.mouse.x - SHEET.hackX)), -0.16, 0.16);
      }
    });
    canvas.addEventListener('pointerdown', () => {
      this.sound.ensureStarted();
      this.mouse.down = true;
      if (this.state === 'title') this.beginPlay();
      else if (this.state === 'aim') this.state = 'charging';
      else if (this.state === 'endScore' || this.state === 'gameOver') this.advanceAfterEnd();
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
      if (this.state === 'charging') this.deliverPlayerStone();
    });
  }

  beginPlay() {
    this.state = 'aim';
    this.message = 'End 1 — you hold the hammer. Ember throws first.';
    this.announceTurn();
  }

  deliverPlayerStone() {
    const speed = PHYSICS.minReleaseSpeed + this.charge * (PHYSICS.maxReleaseSpeed - PHYSICS.minReleaseSpeed);
    this.deliverStone(MATCH.playerTeam, this.aimAngle, speed, this.turn);
  }

  deliverStone(team, angle, speed, turn) {
    const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
    releaseStone(stone, angle, speed, turn);
    this.stones.push(stone);
    this.currentStone = stone;
    this.stonesLeft[team]--;
    this.throwIndex++;
    this.state = 'sliding';
    this.sweeping = false;
    this.message = TEAMS[team].name + ' delivers — ' + shotName(speed).toLowerCase() + '.';
    this.sound.release();
  }

  deliverAiStone() {
    const difficulty = DIFFICULTIES[this.difficultyIndex];
    const choice = chooseAiShot(
      this.stones, MATCH.aiTeam, difficulty,
      this.stonesLeft[MATCH.aiTeam], this.stonesLeft[MATCH.playerTeam], Math.random,
    );
    this.message = choice.plan + '.';
    this.deliverStone(MATCH.aiTeam, choice.angle, choice.speed, choice.turn);
  }

  finishThrow() {
    this.sound.silenceLoops();
    if (this.currentStone && applyHogLineRule(this.currentStone)) {
      this.message = 'Short of the hog line untouched — stone removed.';
    }
    this.currentStone = null;
    this.sweeping = false;
    if (this.throwIndex >= this.throwOrder.length) this.finishEnd();
    else this.announceTurn();
  }

  finishEnd() {
    const result = scoreEnd(this.stones);
    this.endScores.push(result);
    if (result.team >= 0) {
      this.scores[result.team] += result.points;
      this.banner = TEAMS[result.team].name + ' SCORES ' + result.points;
      this.hammer = 1 - result.team;
    } else {
      this.banner = 'BLANK END';
    }
    this.message = this.banner + ' — click or press Enter to continue.';
    this.state = 'endScore';
    this.sound.chime(result.team === MATCH.playerTeam);
    statusLine.textContent = this.message;
  }

  advanceAfterEnd() {
    if (this.end >= MATCH.ends) {
      const winner = this.scores[0] === this.scores[1] ? -1 : (this.scores[0] > this.scores[1] ? 0 : 1);
      this.banner = winner < 0 ? 'A TIED MATCH' : TEAMS[winner].name + ' WINS THE MATCH';
      this.message = this.banner + ' ' + this.scores[0] + '–' + this.scores[1] + '. Press R to play again.';
      this.state = 'gameOver';
      this.sound.chime(winner === MATCH.playerTeam);
      return;
    }
    this.end++;
    this.startEnd();
    this.message = 'End ' + this.end + ' — ' + TEAMS[this.hammer].name + ' holds the hammer.';
  }

  update(dt) {
    this.time += dt;
    for (const mark of this.trail) mark.life -= dt * 0.45;
    this.trail = this.trail.filter((mark) => mark.life > 0);
    if (this.paused || this.showHelp) return;
    if (this.state === 'aim') {
      if (this.keys.has('a') || this.keys.has('arrowleft')) this.aimAngle -= dt * 0.05;
      if (this.keys.has('d') || this.keys.has('arrowright')) this.aimAngle += dt * 0.05;
      this.aimAngle = clamp(this.aimAngle, -0.16, 0.16);
    }
    if (this.state === 'charging') {
      this.charge += dt * 0.55;
      if (this.charge > 1) this.charge = 1;
    }
    if (this.state === 'aiThink') {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) this.deliverAiStone();
    }
    if (this.state === 'sliding') {
      const wantSweep = this.currentStone && this.currentStone.team === MATCH.playerTeam &&
        (this.keys.has(' ') || this.mouse.down);
      const aiSweeps = this.currentStone && this.currentStone.team === MATCH.aiTeam &&
        this.currentStone.x > SHEET.farHogX - 160;
      this.sweeping = Boolean(wantSweep || aiSweeps);
      const events = [];
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        stepStones(this.stones, dt / steps, this.sweeping ? this.currentStone : null, events);
      }
      for (const event of events) if (event.type === 'hit') this.sound.click(event.power);
      if (this.currentStone && !this.currentStone.removed) {
        const speed = Math.hypot(this.currentStone.vx, this.currentStone.vy);
        this.sound.setRumble(clamp(speed / 2600, 0, 0.16));
        this.sound.setBrush(this.sweeping ? 0.05 : 0);
        if (this.sweeping) {
          this.trail.push({
            x: this.currentStone.x + 34,
            y: this.currentStone.y - 20,
            angle: Math.atan2(this.currentStone.vy, this.currentStone.vx),
            life: 1,
          });
          this.trail.push({
            x: this.currentStone.x + 34,
            y: this.currentStone.y + 22,
            angle: Math.atan2(this.currentStone.vy, this.currentStone.vx),
            life: 1,
          });
        }
      }
      if (!anyMoving(this.stones)) this.finishThrow();
    }
  }

  drawCurlers() {
    if (this.state === 'sliding' && this.currentStone && !this.currentStone.removed) {
      const stone = this.currentStone;
      const angle = Math.atan2(stone.vy, stone.vx);
      drawCurler(ctx, stone.x + 6, stone.y - 44, stone.team, angle + 0.5, this.sweeping, this.time);
      drawCurler(ctx, stone.x + 6, stone.y + 46, stone.team, angle - 0.5, this.sweeping, this.time + 0.4);
      drawCurler(ctx, SHEET.hackX - 58, SHEET.centreY + 52, stone.team, -0.4, false, this.time);
    } else if (this.state === 'aim' || this.state === 'charging') {
      drawCurler(ctx, SHEET.hackX - 54, SHEET.centreY + 40, MATCH.playerTeam, this.aimAngle, false, this.time);
      drawCurler(ctx, HOUSE.x + 150, SHEET.centreY - 90, MATCH.playerTeam, 2.6, false, this.time);
    } else if (this.state === 'aiThink') {
      drawCurler(ctx, SHEET.hackX - 54, SHEET.centreY + 40, MATCH.aiTeam, 0, false, this.time);
      drawCurler(ctx, HOUSE.x + 150, SHEET.centreY + 90, MATCH.aiTeam, -2.6, false, this.time);
    }
  }

  draw() {
    drawBackdrop(ctx, this.time);
    drawScoreboard(ctx, this);
    drawSheet(ctx);
    drawBrushTrail(ctx, this.trail);
    if (this.state === 'aim' || this.state === 'charging') {
      const speed = PHYSICS.minReleaseSpeed + this.charge * (PHYSICS.maxReleaseSpeed - PHYSICS.minReleaseSpeed);
      const preview = simulateShot(this.stones, MATCH.playerTeam, this.aimAngle, speed, this.turn, false);
      drawAimPreview(ctx, preview.path, MATCH.playerTeam);
      const waiting = makeStone(MATCH.playerTeam, SHEET.hackX, SHEET.centreY);
      drawStone(ctx, waiting, this.time);
    }
    for (const stone of this.stones) {
      if (!stone.removed) drawStone(ctx, stone, this.time);
    }
    this.drawCurlers();
    drawWeightMeter(ctx, this);
    if (this.state === 'endScore' || this.state === 'gameOver') drawEndTable(ctx, this);
    if (this.state === 'title') drawTitle(ctx, this);
    if (this.showHelp) drawHelp(ctx);
    if (this.paused) {
      ctx.fillStyle = 'rgba(3,18,32,0.6)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
    }
  }

  frame(now) {
    const dt = Math.min(0.033, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    if (!this.shotMode) this.update(dt);
    else this.time = 2.4;
    this.draw();
    requestAnimationFrame((next) => this.frame(next));
  }

  // Seeded scenes for the entry screenshots: real renders of this code with
  // a house full of both teams' stones, brush trails, end, hammer and score.
  setupShotScene(mode) {
    const place = (team, x, y, angle) => {
      const stone = makeStone(team, x, y);
      stone.delivered = true;
      stone.angle = angle || 0;
      this.stones.push(stone);
      return stone;
    };
    this.scores = [5, 3];
    this.end = 4;
    this.hammer = MATCH.playerTeam;
    this.stonesLeft = [1, 0];
    this.endScores = [
      { team: 0, points: 2 }, { team: 1, points: 1 },
      { team: 0, points: 3 }, { team: 1, points: 2 },
    ];
    place(1, HOUSE.x - 18, HOUSE.y - 30, 0.7);
    place(0, HOUSE.x + 26, HOUSE.y + 18, 2.1);
    place(0, HOUSE.x - 52, HOUSE.y + 44, 1.2);
    place(1, HOUSE.x + 64, HOUSE.y - 52, 2.8);
    place(0, HOUSE.x - 128, HOUSE.y - 66, 0.3);
    place(1, HOUSE.x - 196, HOUSE.y + 26, 1.9);
    place(0, SHEET.farHogX - 84, SHEET.centreY - 58, 0.9);
    place(1, SHEET.farHogX + 52, SHEET.centreY + 96, 2.4);
    for (let i = 0; i < 26; i++) {
      this.trail.push({ x: 560 + i * 13, y: SHEET.centreY - 58 + Math.sin(i / 3) * 8, angle: 0.08, life: 0.35 + i / 34 });
      this.trail.push({ x: 560 + i * 13, y: SHEET.centreY - 16 + Math.sin(i / 3) * 8, angle: 0.08, life: 0.35 + i / 34 });
    }
    if (mode === 'aim') {
      this.state = 'aim';
      this.end = 2;
      this.scores = [2, 2];
      this.stonesLeft = [3, 3];
      this.charge = 0.46;
      this.aimAngle = -0.035;
      this.turn = 1;
      this.message = 'Your stone — draw around the guard to the button.';
    } else if (mode === 'end') {
      this.state = 'endScore';
      scoreEnd(this.stones);
      this.banner = 'AURORA SCORES 2';
      this.message = 'End 4 complete — Aurora takes two with the hammer.';
    } else {
      this.state = 'sliding';
      this.sweeping = true;
      this.charge = 0.58;
      const sliding = place(0, mode === 'sweep' ? 928 : 842, SHEET.centreY - 38, 1.4);
      sliding.moving = true;
      sliding.vx = 150;
      sliding.vy = 12;
      this.currentStone = sliding;
      if (mode === 'sweep') {
        this.end = 3;
        this.scores = [4, 4];
        this.stonesLeft = [2, 1];
        this.message = 'Sweep! Brush the line straight to the button.';
      } else {
        this.message = 'Last stone of the match — sweep it home!';
      }
    }
  }
}

new CurlingGame();
