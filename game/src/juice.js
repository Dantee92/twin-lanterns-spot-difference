// juice.js — the feel layer: particle bursts on a find, floating score
// text, wrong-guess ripples, screen shake and the soft glow that washes
// over both panels when a difference is spotted.

import { TAU } from './rng.js';

export const juice = {
  particles: [],
  floaters: [],
  ripples: [],
  shake: 0,
  glow: 0,
  flash: null, // {x, y, panel, t} expanding ring on the latest find
};

const SPARK_COLORS = ['#ffd166', '#ff8fab', '#8ecae6', '#b8f1cc', '#ffffff'];

export function burst(x, y, count = 26, power = 1) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + Math.random() * 0.5;
    const sp = (60 + Math.random() * 190) * power;
    juice.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 70,
      life: 0.9 + Math.random() * 0.5,
      age: 0,
      size: 2.5 + Math.random() * 4,
      color: SPARK_COLORS[i % SPARK_COLORS.length],
      star: i % 4 === 0,
    });
  }
}

export function floater(x, y, text, color = '#ffd166', size = 30) {
  juice.floaters.push({ x, y, text, color, size, age: 0, life: 1.25 });
}

export function wrongRipple(x, y) {
  juice.ripples.push({ x, y, age: 0, life: 0.55 });
  juice.shake = Math.max(juice.shake, 7);
}

export function findFlash(x, y) {
  juice.flash = { x, y, age: 0, life: 0.7 };
  juice.glow = 1;
}

export function updateJuice(dt) {
  for (const p of juice.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 340 * dt;
    p.vx *= 0.985;
  }
  juice.particles = juice.particles.filter(p => p.age < p.life);
  for (const f of juice.floaters) { f.age += dt; f.y -= 46 * dt; }
  juice.floaters = juice.floaters.filter(f => f.age < f.life);
  for (const r of juice.ripples) r.age += dt;
  juice.ripples = juice.ripples.filter(r => r.age < r.life);
  if (juice.flash) {
    juice.flash.age += dt;
    if (juice.flash.age > juice.flash.life) juice.flash = null;
  }
  juice.shake = Math.max(0, juice.shake - dt * 26);
  juice.glow = Math.max(0, juice.glow - dt * 2.2);
}

function drawStar(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = rot + (i / 10) * TAU;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawJuice(ctx) {
  for (const r of juice.ripples) {
    const t = r.age / r.life;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = '#ff5d5d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 10 + t * 44, 0, TAU);
    ctx.stroke();
    const s = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r.x - s, r.y - s); ctx.lineTo(r.x + s, r.y + s);
    ctx.moveTo(r.x + s, r.y - s); ctx.lineTo(r.x - s, r.y + s);
    ctx.stroke();
    ctx.restore();
  }
  if (juice.flash) {
    const t = juice.flash.age / juice.flash.life;
    ctx.save();
    ctx.globalAlpha = (1 - t) * 0.9;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 6 - t * 3;
    ctx.beginPath();
    ctx.arc(juice.flash.x, juice.flash.y, 18 + t * 74, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  for (const p of juice.particles) {
    ctx.save();
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    if (p.star) drawStar(ctx, p.x, p.y, p.size * 1.7, p.age * 5);
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of juice.floaters) {
    const t = f.age / f.life;
    const pop = t < 0.18 ? 0.6 + (t / 0.18) * 0.55 : 1.15 - (t - 0.18) * 0.18;
    ctx.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
    ctx.font = `900 ${Math.round(f.size * pop)}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(30,16,48,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}
