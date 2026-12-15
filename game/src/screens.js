// screens.js — everything that is not the hunt itself: the campaign map
// with a live miniature of each scene, the level-complete celebration with
// its score breakdown, game over, campaign victory, pause and help.

import { game, DIFFICULTIES, MODES, BADGES, totalStars, accuracy } from './state.js';
import { SCENES, WORLDS, TOTAL_DIFFS, TOTAL_PROPS, buildProps } from './scenes.js';
import { KINDS, KIND_SHORT } from './differences.js';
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
  lanternMark(ctx, 300 + Math.sin(t * 1.6) * 4, 44, 1.0, '#e63946');
  lanternMark(ctx, 980 + Math.sin(t * 1.6 + 2) * 4, 44, 1.0, '#f4842c');
  text(ctx, 'TWIN LANTERNS', W / 2, 40, 50, '#ffd166');
  // The scale of the game, counted from the scene data — big and honest.
  text(ctx, `${SCENES.length} SCENES · ${TOTAL_DIFFS} FORGERIES · ${KINDS.length} KINDS · ${TOTAL_PROPS}+ PROPS · 4 MODES`,
    W / 2, 78, 22, '#fff8ec');
  text(ctx, KINDS.map(k => KIND_SHORT[k]).join(' · '),
    W / 2, 102, 15, 'rgba(201,184,240,0.9)', 'center', 700);

  // Mode buttons: Campaign / Daily / Endless / 90s Rush.
  MODES.forEach((m, i) => {
    const x = 32 + i * 306;
    drawButton(ctx, x, 116, 292, 44, `▶ ${m.name} — ${m.blurb}`, 'mode',
      { fill: i === 0 ? '#1d7a55' : '#54388f', size: 16.5, data: m.id });
  });

  // Difficulty selector (4 tiers) + progress summary.
  DIFFICULTIES.forEach((d, i) => {
    const x = W / 2 - 330 + i * 168;
    const active = game.difficulty === i;
    drawButton(ctx, x, 168, 156, 38, `${d.name} · ${d.tag}`,
      'difficulty', { fill: active ? '#8a5a12' : '#3d2c63', size: 16, data: i });
  });
  starIcon(ctx, 52, 187, 15, true);
  text(ctx, `${totalStars()} / ${SCENES.length * 3} stars`, 74, 188, 19, '#fff8ec', 'left');
  text(ctx, `Score ${game.totalScore}`, W - 40, 188, 19, '#fff8ec', 'right');

  // Scene cards: 6 x 4 = all 24 scenes, one row per world.
  const cardW = 198, cardH = 84, gapX = 10, gapY = 8;
  const originX = (W - (cardW * 6 + gapX * 5)) / 2;
  const originY = 216;
  void WORLDS;
  SCENES.forEach((scene, i) => {
    const col = i % 6, row = (i / 6) | 0;
    const x = originX + col * (cardW + gapX);
    const y = originY + row * (cardH + gapY);
    const locked = i >= game.unlocked;
    const stars = game.stars[i];
    roundPanel(ctx, x, y, cardW, cardH, 12,
      locked ? 'rgba(40,30,70,0.9)' : 'rgba(61,44,99,0.95)',
      stars === 3 ? '#ffd166' : 'rgba(255,248,236,0.3)');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 5, y + 5, cardW - 10, 42, 8);
    ctx.clip();
    ctx.globalAlpha = locked ? 0.3 : 1;
    ctx.drawImage(scenePreview(scene), 0, 60, PANEL_W, 420, x + 5, y + 5, cardW - 10, 42);
    ctx.restore();
    if (locked) text(ctx, '🔒 LOCKED', x + cardW / 2, y + 26, 16, '#fff8ec');
    text(ctx, `${i + 1}. ${scene.name}`, x + 9, y + 59, 14.5,
      locked ? 'rgba(255,248,236,0.55)' : '#fff8ec', 'left');
    for (let sIdx = 0; sIdx < 3; sIdx++)
      starIcon(ctx, x + 16 + sIdx * 20, y + cardH - 11, 8, sIdx < stars);
    text(ctx, `${Math.max(4, Math.min(12, scene.diffs + DIFFICULTIES[game.difficulty].diffDelta))} diffs · ${scene.world}`,
      x + cardW - 9, y + cardH - 11, 11.5, '#c9b8f0', 'right', 700);
    if (!locked) addButton(x, y, cardW, cardH, 'level', i);
  });

  // Badges + lifetime stats strip.
  const stripY = originY + 4 * (cardH + gapY) + 6;
  roundPanel(ctx, 32, stripY, W - 64, 66, 14, 'rgba(46,32,84,0.92)',
    'rgba(255,209,102,0.35)');
  text(ctx, `BADGES ${game.badges.length}/${BADGES.length}`, 52, stripY + 20, 15,
    '#ffd166', 'left', 800);
  BADGES.forEach((badge, i) => {
    const x = 196 + i * 52;
    const got = game.badges.includes(badge.id);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, stripY + 24, 20, 0, TAU);
    ctx.fillStyle = got ? '#8a5a12' : 'rgba(255,248,236,0.10)';
    ctx.fill();
    ctx.strokeStyle = got ? '#ffd166' : 'rgba(255,248,236,0.3)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.globalAlpha = got ? 1 : 0.35;
    ctx.restore();
    text(ctx, badge.icon, x, stripY + 25, 19, '#fff8ec');
  });
  const s = game.stats;
  text(ctx, `STATS · ${s.finds} found · ${accuracy()}% accuracy · best combo x${s.bestCombo} · ${s.wins} clears · kinds ${s.kindsFound.length}/${KINDS.length} · Rush best chain ${s.rushBest} · Endless best round ${s.endlessBest}`,
    W / 2, stripY + 54, 15.5, '#c9b8f0', 'center', 700);

  text(ctx, 'Click a scene or a mode · H hint · P pause · R restart · M mute · ? help · arrows + Enter also work',
    W / 2, H - 14, 15, 'rgba(201,184,240,0.85)', 'center', 700);
}

function overlay(ctx, title, titleColor) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,10,34,0.66)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  roundPanel(ctx, W / 2 - 330, 84, 660, 556, 26, 'rgba(46,32,84,0.97)', '#ffd166');
  text(ctx, title, W / 2, 140, 46, titleColor);
}

export function drawWin(ctx) {
  const b = game.winBreakdown;
  if (!b) return;
  overlay(ctx, 'Scene Cleared!', '#ffd166');
  text(ctx, `${game.scene.name} · ${DIFFICULTIES[game.difficulty].name}`,
    W / 2, 180, 21, '#c9b8f0', 'center', 700);
  // Stars pop in one by one.
  for (let i = 0; i < 3; i++) {
    const earned = i < b.stars;
    starIcon(ctx, W / 2 - 86 + i * 86, 234, i === 1 ? 46 : 38, earned);
  }
  const rows = [
    ['Differences found', b.finds],
    [`Time bonus (${b.timeLeft}s left)`, b.timeBonus],
    [`Hearts kept (${game.hearts} × 150)`, b.heartBonus],
  ];
  if (b.noHintBonus) rows.push(['No hints used', b.noHintBonus]);
  rows.forEach(([label, value], i) => {
    const y = 296 + i * 30;
    text(ctx, label, W / 2 - 240, y, 22, '#fff8ec', 'left', 700);
    text(ctx, `+${value}`, W / 2 + 240, y, 22, '#b8f1cc', 'right');
  });
  const totalY = 296 + rows.length * 30 + 4;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(W / 2 - 240, totalY - 24); ctx.lineTo(W / 2 + 240, totalY - 24); ctx.stroke();
  ctx.restore();
  text(ctx, 'TOTAL', W / 2 - 240, totalY + 6, 26, '#ffd166', 'left');
  text(ctx, `${b.total}`, W / 2 + 240, totalY + 6, 34, '#ffd166', 'right');
  text(ctx, `Best combo x${game.bestCombo} · ${game.mistakes} wrong · ${accuracy()}% lifetime accuracy · ${game.stats.finds} found all-time`,
    W / 2, totalY + 38, 17, '#c9b8f0', 'center', 700);
  // Forgery kinds caught this scene + badge shelf.
  const kinds = [...new Set(game.diffs.map(d => KIND_SHORT[d.kind]))].join(' · ');
  text(ctx, `Kinds caught: ${kinds}`, W / 2, totalY + 62, 15.5, '#ffe3a3', 'center', 700);
  BADGES.forEach((badge, i) => {
    const x = W / 2 - 286 + i * 52;
    const got = game.badges.includes(badge.id);
    const fresh = game.newBadges.some(nb => nb.id === badge.id);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, 532, fresh ? 23 : 20, 0, TAU);
    ctx.fillStyle = got ? '#8a5a12' : 'rgba(255,248,236,0.10)';
    ctx.fill();
    ctx.strokeStyle = fresh ? '#ffffff' : got ? '#ffd166' : 'rgba(255,248,236,0.3)';
    ctx.lineWidth = fresh ? 3.5 : 2; ctx.stroke();
    ctx.restore();
    text(ctx, badge.icon, x, 533, 19, '#fff8ec');
  });
  text(ctx, game.newBadges.length
    ? `NEW BADGE: ${game.newBadges.map(nb => nb.name).join(' + ')}!`
    : `Badges ${game.badges.length}/${BADGES.length} — ${BADGES.find(bd => !game.badges.includes(bd.id))?.desc || 'all earned!'}`,
    W / 2, 500, 16, '#ffd166', 'center', 800);

  if (game.level < SCENES.length - 1)
    drawButton(ctx, W / 2 - 252, 574, 240, 52, 'Next Scene ▶', 'next', { fill: '#1d7a55', size: 24 });
  else
    drawButton(ctx, W / 2 - 252, 574, 240, 52, 'Play Again ↻', 'restart', { fill: '#1d7a55', size: 24 });
  drawButton(ctx, W / 2 + 12, 574, 240, 52, 'Campaign Map', 'map', { size: 24 });
}

export function drawOver(ctx) {
  const b = game.winBreakdown || { reason: 'Out of time!', found: 0, total: 0 };
  overlay(ctx, b.reason, '#ff8fab');
  text(ctx, game.scene.name, W / 2, 196, 24, '#c9b8f0', 'center', 700);
  for (let i = 0; i < 3; i++) heart(ctx, W / 2 - 52 + i * 52, 262, 2.1, i < game.hearts);
  text(ctx, `You found ${b.found} of ${b.total} differences`, W / 2, 330, 30, '#fff8ec');
  text(ctx, 'The lanterns believe in you. One more look?', W / 2, 376, 21, '#c9b8f0', 'center', 700);
  text(ctx, `Score ${game.score} · best combo x${game.bestCombo}${b.chain ? ` · chain x${b.chain}` : ''}${game.mode==='endless' ? ` · reached round ${b.round}` : ''}`, W / 2, 420, 20, '#ffe3a3', 'center', 700);
  drawButton(ctx, W / 2 - 252, 500, 240, 58, 'Try Again ↻', 'restart', { fill: '#1d7a55', size: 24 });
  drawButton(ctx, W / 2 + 12, 500, 240, 58, 'Campaign Map', 'map', { size: 24 });
}

export function drawCampaign(ctx) {
  overlay(ctx, 'Campaign Complete!', '#ffd166');
  lanternMark(ctx, W / 2 - 190, 252, 1.5, '#e63946');
  lanternMark(ctx, W / 2 + 190, 252, 1.5, '#f4842c');
  starIcon(ctx, W / 2, 252, 52, true);
  text(ctx, `All ${SCENES.length} scenes cleared · ${totalStars()} / ${SCENES.length * 3} stars`, W / 2, 340, 30, '#fff8ec');
  text(ctx, `Total score ${game.totalScore}`, W / 2, 392, 26, '#ffe3a3');
  text(ctx, `Replay on Master for a perfect ${SCENES.length * 3} — then chase Daily, Endless and Rush badges.`, W / 2, 436, 20, '#c9b8f0', 'center', 700);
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
    '11 forgery kinds: colour, vanish, appear, size, moved,',
    'flip, detail, rotate, glow, pattern, extra one.',
    '',
    'Wrong guess: lose a heart and 5 seconds. Three hearts total.',
    'Quick finds build a combo multiplier. Beat the clock!',
    'Hint rings one unfound difference (costs 50 points).',
    'Hover to magnify. Earn 3 stars: no mistakes, no hints.',
    'Modes: Campaign 24 scenes · Daily seeded case ·',
    'Endless chains · 90s Rush (find +4s, clear +12s).',
    '12 badges + lifetime stats live on the map.',
    '',
    'Keys: arrows / WASD move the lens, Enter marks,',
    'H hint · P pause · R restart · M mute · Esc back',
  ];
  lines.forEach((line, i) => {
    if (line) text(ctx, line, W / 2, 184 + i * 27, 21, '#fff8ec', 'center', 700);
  });
  drawButton(ctx, W / 2 - 130, 556, 260, 54, 'Got It ▶', 'help', { fill: '#1d7a55', size: 23 });
}
