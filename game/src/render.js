// Starlight Salvage — all drawing. Canvas 2D, neon-on-dark, high contrast:
// the nearest threat is always the brightest thing on screen.
import { CONFIG, COLOURS } from './config.js';

const stars = [];
for (let i = 0; i < 110; i++) {
  stars.push({
    x: Math.random() * CONFIG.width,
    y: Math.random() * CONFIG.height,
    size: Math.random() * 1.8 + 0.4,
    twinkle: Math.random() * Math.PI * 2,
  });
}

// Soft nebula clouds, fixed at load so the sky stays stable between frames.
const nebulae = [
  { x: 170, y: 150, radius: 220, colour: 'rgba(90, 60, 180, 0.20)' },
  { x: 780, y: 110, radius: 190, colour: 'rgba(40, 120, 180, 0.16)' },
  { x: 520, y: 470, radius: 240, colour: 'rgba(180, 60, 140, 0.12)' },
  { x: 880, y: 480, radius: 170, colour: 'rgba(50, 160, 140, 0.12)' },
];

function drawDiamond(ctx, x, y, radius, colour, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.shadowColor = colour;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(radius * 0.7, 0);
  ctx.lineTo(0, radius);
  ctx.lineTo(-radius * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  ctx.fillStyle = '#3a4066';
  ctx.strokeStyle = COLOURS.rock;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = '#ff5d7e';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  const points = 7;
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const r = rock.radius * (0.75 + ((i * 37) % 10) / 28);
    if (i === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff5d7e';
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx, x, y, radius, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = colour;
  ctx.shadowColor = colour;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, radius * 0.7);
  ctx.bezierCurveTo(-radius * 1.2, -radius * 0.2, -radius * 0.6, -radius, 0, -radius * 0.35);
  ctx.bezierCurveTo(radius * 0.6, -radius, radius * 1.2, -radius * 0.2, 0, radius * 0.7);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 8, 24, 0.72)';
  ctx.fillRect(0, 0, CONFIG.width, 56);
  ctx.fillStyle = COLOURS.text;
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`SCORE ${world.score}`, CONFIG.width / 2, 36);
  ctx.textAlign = 'left';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('LIVES', 16, 24);
  for (let i = 0; i < world.lives; i++) {
    drawHeart(ctx, 88 + i * 26, 18, 9, COLOURS.heart);
  }
  ctx.textAlign = 'right';
  ctx.fillText(`WAVE ${world.wave}`, CONFIG.width - 16, 24);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.muted;
  ctx.fillText(`COMBO x${world.combo}`, CONFIG.width - 16, 46);
  ctx.textAlign = 'left';
  ctx.fillStyle = world.player.dashCooldown > 0 ? '#555f8a' : COLOURS.player;
  ctx.fillText('DASH [SPACE]', 16, 46);
  ctx.restore();
  if (state === 'playing' && world.combo >= 3) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd75e';
    ctx.fillText(`COMBO x${world.combo} — catch shards fast to keep it!`, CONFIG.width / 2, 82);
    ctx.restore();
  }
}

function drawPlayer(ctx, player, time) {
  ctx.save();
  for (const t of player.trail) {
    if (t.life <= 0) continue;
    ctx.globalAlpha = Math.max(0, t.life / 0.35) * 0.45;
    ctx.fillStyle = COLOURS.playerTrail;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const blink = player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  if (!blink) {
    ctx.translate(player.x, player.y);
    ctx.fillStyle = COLOURS.player;
    ctx.shadowColor = COLOURS.player;
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(13, 12);
    ctx.lineTo(0, 6);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -4, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function centreText(ctx, text, y, font, colour) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.fillText(text, CONFIG.width / 2, y);
  ctx.restore();
}

export function drawGame(ctx, world, state, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
  gradient.addColorStop(0, COLOURS.backgroundTop);
  gradient.addColorStop(1, COLOURS.backgroundBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  for (const nebula of nebulae) {
    const glow = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
    glow.addColorStop(0, nebula.colour);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
  }

  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  for (const star of stars) {
    const alpha = 0.35 + 0.35 * Math.sin(time * 1.5 + star.twinkle);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cdd6ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  for (const heart of world.hearts) drawHeart(ctx, heart.x, heart.y, heart.radius, COLOURS.heart);
  for (const shard of world.shards) {
    drawDiamond(ctx, shard.x, shard.y, shard.radius, shard.kind === 'golden' ? COLOURS.golden : COLOURS.shard, shard.angle);
  }
  for (const rock of world.rocks) drawRock(ctx, rock);
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.colour;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawPlayer(ctx, world.player, time);
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 93, 126, ${world.flash * 0.5})`;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  }

  drawHud(ctx, world, state);

  if (state === 'title') {
    ctx.fillStyle = 'rgba(7, 8, 24, 0.66)';
    ctx.fillRect(0, 56, CONFIG.width, CONFIG.height - 56);
    centreText(ctx, 'STARLIGHT SALVAGE', 190, 'bold 52px system-ui, sans-serif', '#7ef3ff');
    centreText(ctx, 'Catch the falling star shards. Dodge the void rocks.', 235, '20px system-ui, sans-serif', COLOURS.text);
    centreText(ctx, 'Catch a shard right next to a rock for a DARING bonus.', 268, '18px system-ui, sans-serif', '#ff9df5');
    centreText(ctx, 'Move: WASD / Arrow keys / Mouse    Dash: SPACE or Click', 330, '19px system-ui, sans-serif', COLOURS.text);
    centreText(ctx, 'P: Pause    R: Restart    M: Mute', 362, '19px system-ui, sans-serif', COLOURS.muted);
    centreText(ctx, 'Press ENTER or CLICK to start', 440, 'bold 24px system-ui, sans-serif', '#ffd75e');
    centreText(ctx, '3 lives. Every 20 shards, the next wave gets faster.', 485, '17px system-ui, sans-serif', COLOURS.muted);
  } else if (state === 'paused') {
    ctx.fillStyle = 'rgba(7, 8, 24, 0.7)';
    ctx.fillRect(0, 56, CONFIG.width, CONFIG.height - 56);
    centreText(ctx, 'PAUSED', 280, 'bold 48px system-ui, sans-serif', COLOURS.text);
    centreText(ctx, 'Press P to keep playing', 330, '20px system-ui, sans-serif', COLOURS.muted);
  } else if (state === 'gameover') {
    ctx.fillStyle = 'rgba(7, 8, 24, 0.78)';
    ctx.fillRect(0, 56, CONFIG.width, CONFIG.height - 56);
    centreText(ctx, 'GAME OVER', 200, 'bold 54px system-ui, sans-serif', '#ff5d7e');
    centreText(ctx, world.lastCause || 'The void caught you.', 250, '20px system-ui, sans-serif', COLOURS.text);
    centreText(ctx, `FINAL SCORE  ${world.score}`, 320, 'bold 36px system-ui, sans-serif', '#ffd75e');
    centreText(ctx, `Wave reached: ${world.wave}    Shards caught: ${world.shardsCaught}`, 368, '20px system-ui, sans-serif', COLOURS.text);
    if (world.score >= world.best && world.score > 0) {
      centreText(ctx, 'NEW BEST!', 410, 'bold 22px system-ui, sans-serif', '#ff9df5');
    } else {
      centreText(ctx, `Best: ${world.best}`, 410, '20px system-ui, sans-serif', COLOURS.muted);
    }
    centreText(ctx, 'Press R or ENTER to play again', 480, 'bold 22px system-ui, sans-serif', COLOURS.text);
  }
}
