// screens.js — everything that is not the hunt itself: the campaign map
// with a live miniature of each scene, the level-complete celebration with
// its score breakdown, game over, campaign victory, pause and help.

import { game, DIFFICULTIES, totalStars } from './state.js';
import { SCENES, buildProps } from './scenes.js';
import { W, H, addButton } from './layout.js';
import { text, roundPanel, drawButton, starIcon, heart } from './hud.js';
import { paintBackdrop, paintProp, PANEL_W, PANEL_H } from './painters.js';
import { TAU } from './rng.js';

const previewCache = new Map();
function scenePreview(scene) {
  if (!previewCache.has(scene.index)) {
    const c = document.createElement('canvas');
    c.width = PANEL_W; c.height = PANEL_H;
    const ctx = c.getContext('2d');
    paintBackdrop(ctx, scene, 2.4);
    for (const prop of buildProps(scene, scene.seed)) paintProp(ctx, prop, 2.4);
    previewCache.set(scene.index, c);
  }
  return previewCache.get(scene.index);
}

function lanternMark(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 46 * s);
  g.addColorStop(0, 'rgba(255,214,120,0.55)');
  g.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 46 * s, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, 17 * s, 22 * s, 0, 0, TAU);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,20,0.55)'; ctx.lineWidth = 2;
  for (const k of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(2, 17 * s * Math.cos(k * 1.9)), 22 * s, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(-9 * s, -27 * s, 18 * s, 6 * s);
  ctx.fillRect(-9 * s, 21 * s, 18 * s, 6 * s);
  ctx.restore();
}

export function drawMap(ctx) {
  const t = game.now;
  lanternMark(ctx, 330 + Math.sin(t * 1.6) * 4, 58, 1.15, '#e63946');
  lanternMark(ctx, 950 + Math.sin(t * 1.6 + 2) * 4, 58, 1.15, '#f4842c');
  text(ctx, 'TWIN LANTERNS', W / 2, 52, 56, '#ffd166');
  text(ctx, 'Spot the difference · 12 scenes · two pictures, one liar',
    W / 2, 94, 21, '#c9b8f0', 'center', 700);

  // Difficulty selector + progress summary.
  DIFFICULTIES.forEach((d, i) => {
    const x = W / 2 - 330 + i * 224;
    const active = game.difficulty === i;
    drawButton(ctx, x, 116, 208, 46,
      `${d.name}${i === 0 ? ' · relaxed' : i === 1 ? ' · classic' : ' · brutal'}`,
      'difficulty', { fill: active ? '#8a5a12' : '#3d2c63', size: 19, data: i });
  });
  starIcon(ctx, 96, 139, 17, true);
  text(ctx, `${totalStars()} / 36 stars`, 122, 140, 21, '#fff8ec', 'left');
  text(ctx, `Total score ${game.totalScore}`, W - 96, 140, 21, '#fff8ec', 'right');

  // Scene cards, 4 x 3.
  const cardW = 292, cardH = 158, gapX = 16, gapY = 14;
  const originX = (W - (cardW * 4 + gapX * 3)) / 2;
  const originY = 178;
  SCENES.forEach((scene, i) => {
    const col = i % 4, row = (i / 4) | 0;
    const x = originX + col * (cardW + gapX);
    const y = originY + row * (cardH + gapY);
    const locked = i >= game.unlocked;
    const stars = game.stars[i];
    roundPanel(ctx, x, y, cardW, cardH, 16,
      locked ? 'rgba(40,30,70,0.9)' : 'rgba(61,44,99,0.95)',
      stars === 3 ? '#ffd166' : 'rgba(255,248,236,0.3)');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 8, y + 8, cardW - 16, 96, 10);
    ctx.clip();
    ctx.globalAlpha = locked ? 0.32 : 1;
    ctx.drawImage(scenePreview(scene), 0, 60, PANEL_W, 420, x + 8, y + 8, cardW - 16, 96);
    ctx.restore();
    if (locked) {
      text(ctx, 'LOCKED', x + cardW / 2, y + 56, 24, '#fff8ec');
      text(ctx, `clear level ${i} to open`, x + cardW / 2, y + 82, 16, '#c9b8f0', 'center', 700);
    }
    text(ctx, `${i + 1}. ${scene.name}`, x + 14, y + 122, 18.5,
      locked ? 'rgba(255,248,236,0.55)' : '#fff8ec', 'left');
    text(ctx, `${scene.diffs + DIFFICULTIES[game.difficulty].diffDelta} diffs`,
      x + cardW - 14, y + 122, 16, '#c9b8f0', 'right', 700);
    for (let sIdx = 0; sIdx < 3; sIdx++)
      starIcon(ctx, x + 28 + sIdx * 30, y + cardH - 18, 12, sIdx < stars);
    text(ctx, scene.sub, x + cardW - 14, y + cardH - 18, 13.5,
      'rgba(201,184,240,0.85)', 'right', 600);
    if (!locked) addButton(x, y, cardW, cardH, 'level', i);
  });

  text(ctx, 'Click a scene to play · H hint · P pause · R restart · M mute · ? help · arrows + Enter also work',
    W / 2, H - 22, 17, 'rgba(201,184,240,0.85)', 'center', 700);
}

function overlay(ctx, title, titleColor) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,10,34,0.66)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  roundPanel(ctx, W / 2 - 330, 96, 660, 528, 26, 'rgba(46,32,84,0.97)', '#ffd166');
  text(ctx, title, W / 2, 152, 46, titleColor);
}

export function drawWin(ctx) {
  const b = game.winBreakdown;
  if (!b) return;
  overlay(ctx, 'Scene Cleared!', '#ffd166');
  text(ctx, `${game.scene.name} · ${DIFFICULTIES[game.difficulty].name}`,
    W / 2, 192, 21, '#c9b8f0', 'center', 700);
  // Stars pop in one by one.
  for (let i = 0; i < 3; i++) {
    const earned = i < b.stars;
    starIcon(ctx, W / 2 - 86 + i * 86, 252, i === 1 ? 46 : 38, earned);
  }
  const rows = [
    ['Differences found', b.finds],
    [`Time bonus (${b.timeLeft}s left)`, b.timeBonus],
    [`Hearts kept (${game.hearts} × 150)`, b.heartBonus],
  ];
  if (b.noHintBonus) rows.push(['No hints used', b.noHintBonus]);
  rows.forEach(([label, value], i) => {
    const y = 322 + i * 38;
    text(ctx, label, W / 2 - 240, y, 22, '#fff8ec', 'left', 700);
    text(ctx, `+${value}`, W / 2 + 240, y, 22, '#b8f1cc', 'right');
  });
  const totalY = 322 + rows.length * 38 + 8;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(W / 2 - 240, totalY - 24); ctx.lineTo(W / 2 + 240, totalY - 24); ctx.stroke();
  ctx.restore();
  text(ctx, 'TOTAL', W / 2 - 240, totalY + 6, 26, '#ffd166', 'left');
  text(ctx, `${b.total}`, W / 2 + 240, totalY + 6, 34, '#ffd166', 'right');
  text(ctx, `Best combo x${game.bestCombo} · ${game.mistakes} wrong guess${game.mistakes === 1 ? '' : 'es'}`,
    W / 2, totalY + 44, 18, '#c9b8f0', 'center', 700);

  if (game.level < 11)
    drawButton(ctx, W / 2 - 252, 540, 240, 58, 'Next Scene ▶', 'next', { fill: '#1d7a55', size: 24 });
  else
    drawButton(ctx, W / 2 - 252, 540, 240, 58, 'Play Again ↻', 'restart', { fill: '#1d7a55', size: 24 });
  drawButton(ctx, W / 2 + 12, 540, 240, 58, 'Campaign Map', 'map', { size: 24 });
}

export function drawOver(ctx) {
  const b = game.winBreakdown || { reason: 'Out of time!', found: 0, total: 0 };
  overlay(ctx, b.reason, '#ff8fab');
  text(ctx, game.scene.name, W / 2, 196, 24, '#c9b8f0', 'center', 700);
  for (let i = 0; i < 3; i++) heart(ctx, W / 2 - 52 + i * 52, 262, 2.1, i < game.hearts);
  text(ctx, `You found ${b.found} of ${b.total} differences`, W / 2, 330, 30, '#fff8ec');
  text(ctx, 'The lanterns believe in you. One more look?', W / 2, 376, 21, '#c9b8f0', 'center', 700);
  text(ctx, `Score ${game.score} · best combo x${game.bestCombo}`, W / 2, 420, 20, '#ffe3a3', 'center', 700);
  drawButton(ctx, W / 2 - 252, 500, 240, 58, 'Try Again ↻', 'restart', { fill: '#1d7a55', size: 24 });
  drawButton(ctx, W / 2 + 12, 500, 240, 58, 'Campaign Map', 'map', { size: 24 });
}

export function drawCampaign(ctx) {
  overlay(ctx, 'Campaign Complete!', '#ffd166');
  lanternMark(ctx, W / 2 - 190, 252, 1.5, '#e63946');
  lanternMark(ctx, W / 2 + 190, 252, 1.5, '#f4842c');
  starIcon(ctx, W / 2, 252, 52, true);
  text(ctx, `All 12 scenes cleared · ${totalStars()} / 36 stars`, W / 2, 340, 30, '#fff8ec');
  text(ctx, `Total score ${game.totalScore}`, W / 2, 392, 26, '#ffe3a3');
  text(ctx, 'Replay any scene on Eagle Eye for a perfect 36.', W / 2, 436, 20, '#c9b8f0', 'center', 700);
  drawButton(ctx, W / 2 - 130, 500, 260, 58, 'Campaign Map', 'map', { fill: '#1d7a55', size: 24 });
}

export function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,10,34,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  roundPanel(ctx, W / 2 - 240, 210, 480, 300, 24, 'rgba(46,32,84,0.97)', '#ffd166');
  text(ctx, 'Paused', W / 2, 268, 42, '#ffd166');
  text(ctx, 'The pictures are holding still for you.', W / 2, 312, 19, '#c9b8f0', 'center', 700);
  drawButton(ctx, W / 2 - 170, 344, 340, 54, 'Keep Hunting ▶', 'pause', { fill: '#1d7a55', size: 23 });
  drawButton(ctx, W / 2 - 170, 410, 164, 50, 'Restart ↻', 'restart', { size: 21 });
  drawButton(ctx, W / 2 + 6, 410, 164, 50, 'Map ☰', 'map', { size: 21 });
}

export function drawHelp(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,10,34,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  roundPanel(ctx, W / 2 - 380, 84, 760, 552, 26, 'rgba(46,32,84,0.98)', '#ffd166');
  text(ctx, 'How to Play', W / 2, 134, 42, '#ffd166');
  const lines = [
    'Two pictures, nearly identical. One of them is lying.',
    'Click or tap a difference on EITHER picture to mark it.',
    'Differences can change colour, vanish, appear, grow,',
    'move, flip, or lose a detail — fair, never tiny.',
    '',
    'Wrong guess: lose a heart and 5 seconds. Three hearts total.',
    'Quick finds build a combo multiplier. Beat the clock!',
    'Hint rings one unfound difference (costs 50 points).',
    'Hover to magnify. Earn 3 stars: no mistakes, no hints.',
    '',
    'Keys: arrows / WASD move the lens, Enter marks,',
    'H hint · P pause · R restart · M mute · Esc back',
  ];
  lines.forEach((line, i) => {
    if (line) text(ctx, line, W / 2, 190 + i * 34, 22, '#fff8ec', 'center', 700);
  });
  drawButton(ctx, W / 2 - 130, 556, 260, 54, 'Got It ▶', 'help', { fill: '#1d7a55', size: 23 });
}
