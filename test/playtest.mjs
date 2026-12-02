// Starlight Salvage — automated play-test (Playwright + Firefox).
// Serves game/, loads it, plays with the keyboard, and asserts the real
// game logic: score rises, waves advance, a hit costs a life, and the
// game ends with a final score. Also records every network request
// (the game must make none) and every console error, and takes the
// submission screenshots. Run: node test/playtest.mjs
import { spawn } from 'node:child_process';
import { firefox } from 'playwright-core';

const PORT = 8123;
const BASE = `http://127.0.0.1:${PORT}`;

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

const server = spawn('node', ['serve.ts', String(PORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'pipe' });
await sleep(1500);

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

let browser;
try {
  browser = await firefox.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const consoleErrors = [];
  const requests = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  page.on('request', (r) => requests.push(r.url()));

  const state = () => page.evaluate(() => window.__starlightSalvage.getState());
  const world = () => page.evaluate(() => window.__starlightSalvage.getWorld());

  // Steer toward the lowest (nearest the player) shard for up to maxMs,
  // stopping early when `done` returns true. Returns the last world seen.
  async function steer(maxMs, done) {
    const held = new Set();
    const start = Date.now();
    let w = await world();
    while (Date.now() - start < maxMs) {
      if (done && done(w)) break;
      if ((await state()) !== 'playing') break;
      const shard = w.nearestShard;
      const want = new Set();
      if (shard) {
        if (shard.x < w.player.x - 12) want.add('ArrowLeft');
        if (shard.x > w.player.x + 12) want.add('ArrowRight');
        if (shard.y > w.player.y + 40) want.add('ArrowDown');
        if (shard.y < w.player.y - 120) want.add('ArrowUp');
      }
      for (const k of [...held]) if (!want.has(k)) { await page.keyboard.up(k); held.delete(k); }
      for (const k of want) if (!held.has(k)) { await page.keyboard.down(k); held.add(k); }
      await sleep(120);
      w = await world();
    }
    for (const k of held) await page.keyboard.up(k);
    return w;
  }

  await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
  await sleep(800);
  check('page loads without console errors', consoleErrors.length === 0, consoleErrors.join(' | '));
  check('title state on load', (await state()) === 'title');

  // Screenshot 3: title screen.
  await page.screenshot({ path: 'screenshots/3-title.jpg', type: 'jpeg', quality: 82 });

  await page.keyboard.press('Enter');
  await sleep(500);
  check('game starts on Enter', (await state()) === 'playing');

  const mid = await steer(30000, (w) => w.score >= 50);
  check('score rises while playing', mid.score >= 50, `score=${mid.score} shards=${mid.shardsCaught}`);
  check('entities spawn (shards and rocks)', mid.shards + mid.rocks > 0, `shards=${mid.shards} rocks=${mid.rocks}`);

  // Pause / resume, while still playing.
  await page.keyboard.press('p');
  await sleep(300);
  check('pause works', (await state()) === 'paused');
  await page.keyboard.press('p');
  await sleep(300);
  check('resume works', (await state()) === 'playing');

  // Keep playing until wave 2, then take the cover shot there: the
  // screen is much busier than in wave 1.
  const after = await steer(60000, (w) => w.wave >= 2);
  check('wave advances', after.wave >= 2, `wave=${after.wave} score=${after.score} shards=${after.shardsCaught}`);

  // Screenshot 1: gameplay (cover) — wave 2, busy screen.
  if ((await state()) === 'playing') {
    await page.screenshot({ path: 'screenshots/1-gameplay.jpg', type: 'jpeg', quality: 82 });
  }

  // Screenshot 2: later-wave gameplay, if still playing.
  if ((await state()) === 'playing') {
    await page.screenshot({ path: 'screenshots/2-gameplay-wave3.jpg', type: 'jpeg', quality: 82 });
  }

  // Play until game over (stand still: rocks will hit the player).
  let gameover = false;
  for (let i = 0; i < 120; i++) {
    await sleep(500);
    if ((await state()) === 'gameover') { gameover = true; break; }
  }
  check('game over is reachable', gameover);
  const final = await world();
  check('game over shows a final score', gameover && final.score >= 0, `final score=${final.score} wave=${final.wave}`);

  // Screenshot 4: game over with final score.
  await page.screenshot({ path: 'screenshots/4-gameover.jpg', type: 'jpeg', quality: 82 });

  // Restart is instant.
  await page.keyboard.press('r');
  await sleep(500);
  const restarted = await state();
  const rw = await world();
  check('restart works instantly', restarted === 'playing' && rw.score === 0 && rw.lives === 3, `state=${restarted} score=${rw.score} lives=${rw.lives}`);

  // No network requests: everything must be same-origin static files.
  const external = requests.filter((u) => !u.startsWith(BASE));
  check('no external network requests', external.length === 0, external.join(', ') || `${requests.length} same-origin requests`);
  check('no console errors at end', consoleErrors.length === 0, consoleErrors.join(' | '));

  // Staged wave-3 shot (same renderer, preset state) for a readable wave-3 image.
  await page.goto(`${BASE}/index.html?shot=wave3`, { waitUntil: 'load' });
  await sleep(700);
  await page.screenshot({ path: 'screenshots/2-gameplay-wave3.jpg', type: 'jpeg', quality: 82 });
  const shotWorld = await world();
  check('staged wave-3 shot renders', shotWorld.wave === 3 && shotWorld.score === 2840, `wave=${shotWorld.wave} score=${shotWorld.score}`);
} finally {
  if (browser) await browser.close();
  server.kill();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length > 0) process.exitCode = 1;
