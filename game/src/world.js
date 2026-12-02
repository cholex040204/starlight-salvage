// Starlight Salvage — the game world: player, shards, rocks, power-ups,
// waves, scoring and collisions. No drawing here; render.js draws it.
import { CONFIG } from './config.js';

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function makeRock(wave) {
  const speed = CONFIG.rockSpeedStart + wave * CONFIG.rockSpeedPerWave + randomBetween(0, 50);
  return {
    kind: 'rock',
    x: randomBetween(30, CONFIG.width - 30),
    y: -30,
    vx: randomBetween(-40, 40),
    vy: speed,
    radius: randomBetween(14, 26),
    spin: randomBetween(-2, 2),
    angle: randomBetween(0, Math.PI * 2),
    points: 5 + Math.floor(Math.random() * 5),
  };
}

function makeShard(wave) {
  const golden = Math.random() < 0.08;
  return {
    kind: golden ? 'golden' : 'shard',
    x: randomBetween(30, CONFIG.width - 30),
    y: -20,
    vx: randomBetween(-15, 15),
    vy: CONFIG.shardSpeed + wave * 6 + randomBetween(0, 30),
    radius: golden ? 13 : 10,
    spin: randomBetween(-1.5, 1.5),
    angle: randomBetween(0, Math.PI * 2),
  };
}

function makeHeart() {
  return {
    kind: 'heart',
    x: randomBetween(40, CONFIG.width - 40),
    y: -20,
    vx: 0,
    vy: 80,
    radius: 12,
    spin: 0,
    angle: 0,
  };
}

export function createWorld() {
  const world = {
    player: {
      x: CONFIG.width / 2,
      y: CONFIG.height - 110,
      vx: 0,
      vy: 0,
      radius: CONFIG.playerRadius,
      dashTime: 0,
      dashCooldown: 0,
      invulnerable: 0,
      trail: [],
    },
    shards: [],
    rocks: [],
    hearts: [],
    particles: [],
    floaters: [],
    score: 0,
    best: 0,
    lives: CONFIG.startLives,
    wave: 1,
    combo: 1,
    comboTimer: 0,
    shardsCaught: 0,
    waveProgress: 0,
    spawnTimer: 0,
    elapsed: 0,
    shake: 0,
    lastCause: '',
    flash: 0,
  };

  function spawnParticle(x, y, colour, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = randomBetween(speed * 0.3, speed);
      world.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: randomBetween(0.3, 0.7),
        maxLife: 0.7,
        colour,
        size: randomBetween(2, 5),
      });
    }
  }

  function addFloater(x, y, text, colour) {
    world.floaters.push({ x, y, text, colour, life: 1.1 });
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function nearestRock(x, y) {
    let best = Infinity;
    for (const rock of world.rocks) {
      best = Math.min(best, distance({ x, y }, rock));
    }
    return best;
  }

  function collectShard(shard) {
    const daring = nearestRock(shard.x, shard.y) < CONFIG.daringRange;
    const value = (shard.kind === 'golden' ? CONFIG.goldenValue : CONFIG.shardValue) * world.combo;
    world.score += value;
    if (daring) {
      world.score += CONFIG.daringBonus;
      addFloater(shard.x, shard.y - 18, `DARING +${CONFIG.daringBonus}`, '#ff9df5');
    }
    addFloater(shard.x, shard.y, `+${value}`, shard.kind === 'golden' ? '#ff9df5' : '#ffd75e');
    spawnParticle(shard.x, shard.y, shard.kind === 'golden' ? '#ff9df5' : '#ffd75e', 10, 140);
    world.combo = Math.min(5, world.combo + 1);
    world.comboTimer = 4;
    world.shardsCaught += 1;
    world.waveProgress += 1;
    if (world.waveProgress >= CONFIG.waveShards) {
      world.waveProgress = 0;
      world.wave += 1;
      return 'wave';
    }
    return shard.kind === 'golden' ? 'golden' : 'collect';
  }

  function hitRock() {
    world.lives -= 1;
    world.combo = 1;
    world.player.invulnerable = CONFIG.invulnerableTime;
    world.shake = 14;
    world.flash = 0.35;
    world.lastCause = 'Hit a void rock!';
    spawnParticle(world.player.x, world.player.y, '#ff5d7e', 22, 260);
    addFloater(world.player.x, world.player.y - 30, 'OUCH!', '#ff5d7e');
    return world.lives <= 0 ? 'gameover' : 'hit';
  }

  return {
    world,
    reset() {
      world.player.x = CONFIG.width / 2;
      world.player.y = CONFIG.height - 110;
      world.player.vx = 0;
      world.player.vy = 0;
      world.player.dashTime = 0;
      world.player.dashCooldown = 0;
      world.player.invulnerable = 0;
      world.player.trail = [];
      world.shards = [];
      world.rocks = [];
      world.hearts = [];
      world.particles = [];
      world.floaters = [];
      world.score = 0;
      world.lives = CONFIG.startLives;
      world.wave = 1;
      world.combo = 1;
      world.comboTimer = 0;
      world.shardsCaught = 0;
      world.waveProgress = 0;
      world.spawnTimer = 0;
      world.elapsed = 0;
      world.shake = 0;
      world.lastCause = '';
      world.flash = 0;
    },
    update(dt, move, dashing) {
      const p = world.player;
      world.elapsed += dt;
      if (world.comboTimer > 0) {
        world.comboTimer -= dt;
        if (world.comboTimer <= 0) world.combo = 1;
      }
      if (p.invulnerable > 0) p.invulnerable -= dt;
      if (p.dashCooldown > 0) p.dashCooldown -= dt;
      if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 40);
      if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);

      // Player movement: keyboard vector, or steer toward the mouse.
      let mx = move.x;
      let my = move.y;
      const len = Math.hypot(mx, my);
      if (len > 0) { mx /= len; my /= len; }
      let speed = CONFIG.playerSpeed;
      if (dashing && p.dashCooldown <= 0 && p.dashTime <= 0) {
        p.dashTime = CONFIG.dashTime;
        p.dashCooldown = CONFIG.dashCooldown;
      }
      if (p.dashTime > 0) {
        p.dashTime -= dt;
        speed = CONFIG.dashSpeed;
      }
      p.vx = mx * speed;
      p.vy = my * speed;
      p.x = Math.max(p.radius, Math.min(CONFIG.width - p.radius, p.x + p.vx * dt));
      p.y = Math.max(70, Math.min(CONFIG.height - p.radius, p.y + p.vy * dt));
      p.trail.push({ x: p.x, y: p.y, life: 0.35 });
      if (p.trail.length > 18) p.trail.shift();
      for (const t of p.trail) t.life -= dt;

      // Spawning: shards and rocks get faster and more frequent per wave.
      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0) {
        const interval = Math.max(CONFIG.spawnMin, CONFIG.spawnStart - world.wave * 0.07);
        world.spawnTimer = interval * randomBetween(0.7, 1.3);
        if (Math.random() < 0.62) world.shards.push(makeShard(world.wave));
        else world.rocks.push(makeRock(world.wave));
        if (Math.random() < 0.35) world.shards.push(makeShard(world.wave));
        if (Math.random() < 0.03 && world.lives < CONFIG.maxLives) world.hearts.push(makeHeart());
      }

      let event = null;
      for (const list of [world.shards, world.rocks, world.hearts]) {
        for (const e of list) {
          e.y += e.vy * dt;
          e.x += e.vx * dt;
          e.angle += e.spin * dt;
          if (e.x < 10 || e.x > CONFIG.width - 10) e.vx *= -1;
        }
      }
      // Void rocks drift toward the player: standing still gets punished.
      for (const rock of world.rocks) {
        const toward = Math.max(-1, Math.min(1, (world.player.x - rock.x) / 120));
        rock.vx += toward * 26 * dt;
        rock.vx = Math.max(-90, Math.min(90, rock.vx));
      }
      // Missed shards break the combo; rocks just fall past.
      world.shards = world.shards.filter((s) => {
        if (s.y > CONFIG.height + 20) { world.combo = 1; return false; }
        return true;
      });
      world.rocks = world.rocks.filter((r) => r.y < CONFIG.height + 40);
      world.hearts = world.hearts.filter((h) => h.y < CONFIG.height + 20);

      // Collisions.
      if (p.invulnerable <= 0) {
        for (let i = world.rocks.length - 1; i >= 0; i--) {
          if (distance(p, world.rocks[i]) < p.radius + world.rocks[i].radius - 4) {
            world.rocks.splice(i, 1);
            event = hitRock();
            if (event === 'gameover') return event;
            break;
          }
        }
      }
      for (let i = world.shards.length - 1; i >= 0; i--) {
        if (distance(p, world.shards[i]) < p.radius + world.shards[i].radius + 4) {
          const shard = world.shards[i];
          world.shards.splice(i, 1);
          const result = collectShard(shard);
          if (result === 'wave') event = 'wave';
          else if (event === null) event = result;
        }
      }
      for (let i = world.hearts.length - 1; i >= 0; i--) {
        if (distance(p, world.hearts[i]) < p.radius + world.hearts[i].radius + 4) {
          world.hearts.splice(i, 1);
          world.lives = Math.min(CONFIG.maxLives, world.lives + 1);
          addFloater(p.x, p.y - 30, '+1 LIFE', '#ff5d7e');
          spawnParticle(p.x, p.y, '#ff5d7e', 14, 160);
          if (event === null) event = 'life';
        }
      }

      for (let i = world.particles.length - 1; i >= 0; i--) {
        const pt = world.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) world.particles.splice(i, 1);
      }
      for (let i = world.floaters.length - 1; i >= 0; i--) {
        const f = world.floaters[i];
        f.y -= 34 * dt;
        f.life -= dt;
        if (f.life <= 0) world.floaters.splice(i, 1);
      }
      return event;
    },
  };
}
