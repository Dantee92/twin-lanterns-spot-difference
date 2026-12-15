// render.js — draws the twin pictures and everything on them: found
// markers ringed on BOTH panels, the hint pulse, the magnifier lens, and
// the keyboard cursor. Each panel is painted to its own offscreen canvas
// first so the lens can zoom a true crop of the picture.

import { game } from './state.js';
import { PANEL_X, PANEL_Y, clearButtons } from './layout.js';
import { paintBackdrop, paintProp, paintForeground, paintPanelFrame, PANEL_W, PANEL_H } from './painters.js';
import { drawBackdrop, drawHud, drawBottomBar, text } from './hud.js';
import { drawMap, drawWin, drawOver, drawCampaign, drawPause, drawHelp } from './screens.js';
import { drawJuice, juice } from './juice.js';
import { drawLedgerPanel, drawLedgerToasts, drawLedgerMapButton } from './achievements.js';
import { drawAlmanacPanel, drawAlmanacMapButton } from './stats.js';
import { drawTutorial, drawTutorialMapButton } from './tutorial.js';
import { drawSeasonsPanel, drawSeasonToasts, drawSeasonsMapButton } from './seasons.js';
import { TAU, clamp } from './rng.js';

const panelCanvas = [document.createElement('canvas'), document.createElement('canvas')];
for (const c of panelCanvas) { c.width = PANEL_W; c.height = PANEL_H; }

function paintPanel(index, t) {
  const ctx = panelCanvas[index].getContext('2d');
  const props = index === 0 ? game.leftProps : game.rightProps;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PANEL_W, PANEL_H);
  ctx.clip();
  paintBackdrop(ctx, game.scene, t);
  for (const prop of props) {
    if (prop.vanished) continue;
    paintProp(ctx, prop, t);
  }
  paintForeground(ctx, game.scene, t);
  paintPanelFrame(ctx, juice.glow);
  ctx.restore();
  return panelCanvas[index];
}

function drawMarker(ctx, x, y, diff, t) {
  const age = t - diff.foundAt;
  const pop = age < 0.35 ? 0.5 + (age / 0.35) * 0.62 : 1.12 - Math.min(0.12, (age - 0.35) * 0.2);
  const r = 34 * pop;
  ctx.save();
  ctx.translate(x, y);
  // white halo, green ring, check badge — readable at thumbnail size
  ctx.beginPath(); ctx.arc(0, 0, r + 5, 0, TAU);
  ctx.strokeStyle = 'rgba(255,248,236,0.95)'; ctx.lineWidth = 9; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
  ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.arc(r * 0.72, -r * 0.72, 15, 0, TAU);
  ctx.fillStyle = '#06d6a0'; ctx.fill();
  ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = 3.5; ctx.stroke();
  text(ctx, '✓', r * 0.72, -r * 0.72 + 1, 20, '#ffffff');
  ctx.restore();
}

function drawHintRing(ctx, x, y, t) {
  const pulse = 0.5 + Math.sin(t * 9) * 0.5;
  ctx.save();
  for (const [r, a] of [[52 + pulse * 14, 0.95], [70 + pulse * 22, 0.45]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    ctx.strokeStyle = `rgba(255,209,102,${a})`;
    ctx.lineWidth = 6;
    ctx.setLineDash([16, 11]);
    ctx.lineDashOffset = -t * 60;
    ctx.stroke();
  }
  ctx.setLineDash([]);
  text(ctx, '?', x, y - 66 - pulse * 8, 34, '#ffd166');
  ctx.restore();
}

function drawMagnifier(ctx, stageX, stageY, panelIndex) {
  const src = panelCanvas[panelIndex];
  const px = stageX - PANEL_X[panelIndex];
  const py = stageY - PANEL_Y;
  const R = 72, zoom = 1.85;
  const srcR = R / zoom;
  ctx.save();
  ctx.beginPath(); ctx.arc(stageX, stageY, R, 0, TAU); ctx.clip();
  ctx.drawImage(src, px - srcR, py - srcR, srcR * 2, srcR * 2,
    stageX - R, stageY - R, R * 2, R * 2);
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.arc(stageX, stageY, R, 0, TAU);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(stageX, stageY, R + 4, 0, TAU);
  ctx.strokeStyle = 'rgba(24,16,44,0.8)'; ctx.lineWidth = 3; ctx.stroke();
  // handle
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(stageX + R * 0.68, stageY + R * 0.68);
  ctx.lineTo(stageX + R * 1.12, stageY + R * 1.12);
  ctx.stroke();
  // centre dot
  ctx.beginPath(); ctx.arc(stageX, stageY, 4, 0, TAU);
  ctx.fillStyle = '#e63946'; ctx.fill();
  ctx.restore();
}

function drawKeyboardCursor(ctx, t) {
  const { x, y, panel } = game.cursor;
  const sx = PANEL_X[panel] + x;
  const sy = PANEL_Y + y;
  drawMagnifier(ctx, sx, sy, panel);
  ctx.save();
  ctx.strokeStyle = `rgba(255,93,122,${0.65 + Math.sin(t * 6) * 0.3})`;
  ctx.lineWidth = 3.5;
  ctx.setLineDash([8, 7]);
  ctx.beginPath(); ctx.arc(sx, sy, 88, 0, TAU); ctx.stroke();
  ctx.restore();
}

export function render(ctx) {
  clearButtons();
  const t = game.now;
  drawBackdrop(ctx);

  if (game.screen === 'map') {
    drawMap(ctx);
    drawJuice(ctx);
    return;
  }

  ctx.save();
  if (juice.shake > 0) {
    ctx.translate((Math.random() - 0.5) * juice.shake, (Math.random() - 0.5) * juice.shake);
  }

  const panels = [paintPanel(0, t), paintPanel(1, t)];
  // Scene transition: panels rise + fade in over the first half second.
  const transAge = t - game.transitionAt;
  const trans = transAge >= 0 && transAge < 0.5 ? transAge / 0.5 : 1;
  for (let i = 0; i < 2; i++) {
    // drop shadow, then the picture
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.globalAlpha = 0.25 + 0.75 * trans;
    ctx.drawImage(panels[i], PANEL_X[i], PANEL_Y + (1 - trans) * 26);
    ctx.globalAlpha = 1;
    ctx.restore();
    text(ctx, i === 0 ? 'ORIGINAL' : 'TWIN', PANEL_X[i] + 62, PANEL_Y + 24, 17,
      'rgba(255,248,236,0.92)', 'center', 900);
  }
  // "vs" badge between panels
  ctx.save();
  ctx.beginPath(); ctx.arc(640, PANEL_Y + 270, 21, 0, TAU);
  ctx.fillStyle = '#54388f'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'vs', 640, PANEL_Y + 271, 19, '#ffd166');
  ctx.restore();

  // Found markers on both panels.
  for (const diff of game.diffs) {
    if (!diff.found) continue;
    for (let i = 0; i < 2; i++)
      drawMarker(ctx, PANEL_X[i] + diff.x, PANEL_Y + diff.y, diff, t);
  }

  // Hint ring on both panels.
  if (game.hintDiff && game.screen === 'play') {
    for (let i = 0; i < 2; i++)
      drawHintRing(ctx, PANEL_X[i] + game.hintDiff.x, PANEL_Y + game.hintDiff.y, t);
  }

  drawJuice(ctx);

  // Magnifier: keyboard cursor wins, else mouse hover.
  if (game.screen === 'play' && !game.paused && !game.help) {
    if (game.cursor.active) drawKeyboardCursor(ctx, t);
    else if (game.hover) drawMagnifier(ctx, game.hover.stageX, game.hover.stageY, game.hover.panel);
  }

  ctx.restore();

  drawHud(ctx);
  drawBottomBar(ctx);

  if (game.screen === 'win') drawWin(ctx);
  else if (game.screen === 'over') drawOver(ctx);
  else if (game.screen === 'campaign') drawCampaign(ctx);
  else if (game.paused) drawPause(ctx);
  if (game.help) drawHelp(ctx);

  // Lantern Ledger / Hunter's Almanac / Guide: map entry buttons, unlock
  // toasts, then the overlays themselves (tutorial last, on top).
  drawSeasonsMapButton(ctx);
  drawTutorialMapButton(ctx);
  drawLedgerMapButton(ctx);
  drawAlmanacMapButton(ctx);
  drawLedgerToasts(ctx);
  drawSeasonToasts(ctx);
  drawLedgerPanel(ctx);
  drawAlmanacPanel(ctx);
  drawSeasonsPanel(ctx);
  drawTutorial(ctx);

  // keep clamp import used if tree-shaken linters complain (no-op)
  void clamp;
}
