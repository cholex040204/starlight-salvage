// Starlight Salvage — game loop and state machine: title, playing,
// paused, game over. Restart is instant; death always names its cause.
import { CONFIG } from './config.js';
import { createSoundBank } from './audio.js';
import { createInput } from './input.js';
import { createWorld } from './world.js';
import { drawGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const sound = createSoundBank();
const input = createInput(canvas);
const { world, reset, update } = createWorld();

let state = 'title';
let lastTime = performance.now();
let time = 0;

function loadBest() {
  try {
    const saved = Number(window.localStorage.getItem('starlight-salvage-best'));
    return Number.isFinite(saved) ? saved : 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try { window.localStorage.setItem('starlight-salvage-best', String(value)); } catch { /* offline play still works */ }
}

world.best = loadBest();

function announce(text) {
  if (status) status.textContent = text;
}

function startGame() {
  reset();
  world.best = loadBest();
  state = 'playing';
  sound.unlock();
  announce('Game started. Catch shards, dodge rocks.');
}

function endGame() {
  state = 'gameover';
  if (world.score > world.best) {
    world.best = world.score;
    saveBest(world.best);
  }
  sound.playGameOver();
  announce(`Game over. Final score ${world.score}. ${world.lastCause}`);
}

// Screenshot mode (?shot=play|gameover|title): stages a real render of
// the game's own code so screenshots show gameplay, waves and game over.
// Normal play (no query) is untouched.
function applyShotMode() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;
  reset();
  if (shot === 'play') {
    state = 'playing';
    world.score = 1250;
    world.wave = 2;
    world.combo = 3;
    world.lives = 3;
    world.shardsCaught = 24;
    world.waveProgress = 4;
    world.shards = [
      { kind: 'shard', x: 220, y: 180, vx: 0, vy: 90, radius: 10, spin: 1, angle: 0.4 },
      { kind: 'shard', x: 480, y: 120, vx: 0, vy: 95, radius: 10, spin: -1, angle: 1.2 },
      { kind: 'golden', x: 700, y: 200, vx: 0, vy: 85, radius: 13, spin: 1, angle: 0.8 },
      { kind: 'shard', x: 820, y: 320, vx: 0, vy: 100, radius: 10, spin: 1, angle: 2.0 },
    ];
    world.rocks = [
      { kind: 'rock', x: 320, y: 240, vx: 20, vy: 130, radius: 20, spin: 1, angle: 0.5, points: 5 },
      { kind: 'rock', x: 620, y: 300, vx: -15, vy: 150, radius: 24, spin: -1, angle: 1.4, points: 5 },
      { kind: 'rock', x: 120, y: 380, vx: 10, vy: 120, radius: 16, spin: 2, angle: 2.2, points: 5 },
    ];
    world.player.x = 480;
    world.player.y = 440;
  } else if (shot === 'wave3') {
    state = 'playing';
    world.score = 2840;
    world.wave = 3;
    world.combo = 5;
    world.lives = 2;
    world.shardsCaught = 47;
    world.waveProgress = 7;
    world.shards = [
      { kind: 'shard', x: 180, y: 150, vx: 0, vy: 110, radius: 10, spin: 1, angle: 0.3 },
      { kind: 'shard', x: 420, y: 210, vx: 0, vy: 105, radius: 10, spin: -1, angle: 1.0 },
      { kind: 'golden', x: 760, y: 160, vx: 0, vy: 95, radius: 13, spin: 1, angle: 0.6 },
      { kind: 'shard', x: 560, y: 300, vx: 0, vy: 115, radius: 10, spin: 1, angle: 1.8 },
    ];
    world.rocks = [
      { kind: 'rock', x: 260, y: 220, vx: 25, vy: 170, radius: 22, spin: 1, angle: 0.7, points: 5 },
      { kind: 'rock', x: 500, y: 340, vx: -20, vy: 180, radius: 25, spin: -1, angle: 1.6, points: 5 },
      { kind: 'rock', x: 700, y: 260, vx: 15, vy: 160, radius: 18, spin: 2, angle: 2.4, points: 5 },
      { kind: 'rock', x: 90, y: 300, vx: 10, vy: 150, radius: 15, spin: -2, angle: 0.9, points: 5 },
    ];
    world.player.x = 430;
    world.player.y = 460;
    world.floaters = [{ x: 420, y: 190, text: '+50', colour: '#ff9df5', life: 1.0 }];
  } else if (shot === 'gameover') {
    state = 'gameover';
    world.score = 1840;
    world.best = 1840;
    world.wave = 4;
    world.lives = 0;
    world.shardsCaught = 63;
    world.lastCause = 'Hit a void rock!';
  }
}

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / CONFIG.width, window.innerHeight / CONFIG.height);
  canvas.width = CONFIG.width;
  canvas.height = CONFIG.height;
  canvas.style.width = `${Math.floor(CONFIG.width * scale)}px`;
  canvas.style.height = `${Math.floor(CONFIG.height * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - CONFIG.width * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - CONFIG.height * scale) / 2)}px`;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
applyShotMode();

// Read-only handle for automated play-testing (score, lives, wave, state).
window.__starlightSalvage = {
  getState: () => state,
  getWorld: () => ({
    score: world.score,
    lives: world.lives,
    wave: world.wave,
    combo: world.combo,
    shardsCaught: world.shardsCaught,
    shards: world.shards.length,
    rocks: world.rocks.length,
    player: { x: world.player.x, y: world.player.y },
    nearestShard: world.shards.length
      ? world.shards.reduce((a, b) => (b.y > a.y ? b : a))
      : null,
  }),
};

function handleEvent(event) {
  if (event === 'collect') sound.playCollect(world.combo);
  else if (event === 'golden') sound.playGolden();
  else if (event === 'hit') sound.playHit();
  else if (event === 'wave') { sound.playWave(); announce(`Wave ${world.wave}!`); }
  else if (event === 'life') sound.playLife();
  else if (event === 'gameover') endGame();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  time += dt;

  if (input.wasPressed('m')) {
    const muted = sound.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  }

  if (state === 'title') {
    if (input.wasPressed('enter') || input.wasPressed('click') || input.wasPressed(' ')) startGame();
  } else if (state === 'playing') {
    if (input.wasPressed('p') || input.wasPressed('escape')) {
      state = 'paused';
      announce('Paused.');
    } else {
      let move = input.moveVector();
      const target = input.mouseTarget();
      if (move.x === 0 && move.y === 0 && target && input.mouseSteering()) {
        const dx = target.x - world.player.x;
        const dy = target.y - world.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 8) { move = { x: dx / dist, y: dy / dist }; }
      }
      const wasDashing = world.player.dashTime > 0;
      const event = update(dt, move, input.dashPressed());
      if (input.dashPressed() && world.player.dashTime > 0 && !wasDashing) sound.playDash();
      if (event) handleEvent(event);
    }
  } else if (state === 'paused') {
    if (input.wasPressed('p') || input.wasPressed('escape') || input.wasPressed('enter')) {
      state = 'playing';
      announce('Resumed.');
    }
  } else if (state === 'gameover') {
    if (input.wasPressed('r') || input.wasPressed('enter') || input.wasPressed(' ')) startGame();
  }
  if (input.wasPressed('r') && state === 'playing') startGame();

  input.consumePresses();
  drawGame(ctx, world, state, time);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
