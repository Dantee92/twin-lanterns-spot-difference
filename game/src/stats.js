// stats.js — the Hunter's Almanac: deep statistics with hand-drawn canvas
// charts. Where the map strip shows four lifetime numbers, the Almanac
// (key Y, or the Almanac button on the map) answers the questions a keen
// hunter actually asks:
//
//   * Which forgery kinds do I spot fastest, and which slip past me?
//   * How long does a scene take me on each difficulty?
//   * Is my accuracy trending up over the last twenty scenes?
//   * What does my combo history look like as a skyline?
//
// Recording is deliberately cheap: every find/miss/clear appends a small
// record to a capped history (last 120 scenes), and the charts aggregate
// on open. Nothing is computed per frame except the drawing itself.

import { game, DIFFICULTIES } from './state.js';
import { KINDS, KIND_SHORT } from './differences.js';
import { W, H, BOTTOM_Y } from './layout.js';
import { text, roundPanel, drawButton } from './hud.js';
import { TAU, clamp } from './rng.js';
import { ledgerKindCounts } from './achievements.js';

const STORE_KEY = 'twin-lanterns-almanac-v1';
const MAX_HISTORY = 120;   // scenes kept for trend charts
const MAX_STREAK_LOG = 60; // combo peaks kept for the skyline

function freshAlmanac() {
  return {
    // kind -> { finds, seconds } : seconds is the summed time from scene
    // start to each find of that kind, so the average is seconds/finds.
    kinds: {},
    // difficulty index -> { clears, fails, seconds, finds, wrongs }
    difficulties: {},
    // one record per finished scene, oldest first:
    // { won, seconds, finds, wrongs, hints, bestCombo, accuracy, mode, difficulty }
    history: [],
    // peak combo of each finished scene, oldest first
    comboPeaks: [],
    // scratch for the scene in progress
    sceneStartedAt: 0,
    sceneFindTimes: [], // seconds from scene start to each find
  };
}

let almanac = freshAlmanac();
let loaded = false;

export function loadAlmanac() {
  if (loaded) return almanac;
  loaded = true;
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && typeof data === 'object')
        almanac = { ...freshAlmanac(), ...data, sceneStartedAt: 0, sceneFindTimes: [] };
    }
  } catch { /* private mode: in-memory almanac */ }
  return almanac;
}

function saveAlmanac() {
  try {
    const { sceneStartedAt, sceneFindTimes, ...persist } = almanac;
    void sceneStartedAt; void sceneFindTimes;
    localStorage.setItem(STORE_KEY, JSON.stringify(persist));
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Recording hooks, called from main.js beside the ledger hooks.
// ---------------------------------------------------------------------------
export function almanacSceneStarted() {
  const a = loadAlmanac();
  a.sceneStartedAt = game.now;
  a.sceneFindTimes = [];
}

export function almanacFind(diff) {
  const a = loadAlmanac();
  if (!diff || !diff.kind) return;
  const entry = a.kinds[diff.kind] || { finds: 0, seconds: 0 };
  entry.finds += 1;
  // Time from scene start to this find; finds late in a scene naturally
  // carry larger numbers, which is exactly the "hard to spot" signal.
  entry.seconds += Math.max(0, game.now - a.sceneStartedAt);
  a.kinds[diff.kind] = entry;
  a.sceneFindTimes.push(game.now - a.sceneStartedAt);
  saveAlmanac();
}

export function almanacSceneEnded(won, seconds) {
  const a = loadAlmanac();
  const finds = game.diffs.filter(d => d.found).length;
  const wrongs = game.mistakes;
  const guesses = finds + wrongs;

  const diffEntry = a.difficulties[game.difficulty]
    || { clears: 0, fails: 0, seconds: 0, finds: 0, wrongs: 0 };
  if (won) diffEntry.clears += 1; else diffEntry.fails += 1;
  diffEntry.seconds += seconds || 0;
  diffEntry.finds += finds;
  diffEntry.wrongs += wrongs;
  a.difficulties[game.difficulty] = diffEntry;

  a.history.push({
    won: Boolean(won),
    seconds: Math.round((seconds || 0) * 10) / 10,
    finds,
    wrongs,
    hints: game.hintsUsed,
    bestCombo: game.bestCombo,
    accuracy: guesses ? Math.round(100 * finds / guesses) : 100,
    mode: game.mode,
    difficulty: game.difficulty,
  });
  if (a.history.length > MAX_HISTORY)
    a.history.splice(0, a.history.length - MAX_HISTORY);

  a.comboPeaks.push(game.bestCombo);
  if (a.comboPeaks.length > MAX_STREAK_LOG)
    a.comboPeaks.splice(0, a.comboPeaks.length - MAX_STREAK_LOG);

  saveAlmanac();
}

// ---------------------------------------------------------------------------
// Aggregates the panel reads. Each is a pure function of the stored data
// so the numbers can be sanity-checked without a canvas.
// ---------------------------------------------------------------------------
export function kindTable() {
  const a = loadAlmanac();
  const ledgerCounts = Object.fromEntries(
    ledgerKindCounts().map(row => [row.kind, row.finds]));
  return KINDS.map(kind => {
    const entry = a.kinds[kind] || { finds: 0, seconds: 0 };
    const finds = Math.max(entry.finds, ledgerCounts[kind] || 0);
    return {
      kind,
      label: KIND_SHORT[kind],
      finds,
      avgSeconds: entry.finds ? entry.seconds / entry.finds : 0,
    };
  }).sort((x, y) => y.finds - x.finds);
}

export function difficultyTable() {
  const a = loadAlmanac();
  return DIFFICULTIES.map((d, i) => {
    const entry = a.difficulties[i]
      || { clears: 0, fails: 0, seconds: 0, finds: 0, wrongs: 0 };
    const scenes = entry.clears + entry.fails;
    const guesses = entry.finds + entry.wrongs;
    return {
      name: d.name,
      scenes,
      clears: entry.clears,
      winRate: scenes ? Math.round(100 * entry.clears / scenes) : 0,
      avgSeconds: scenes ? entry.seconds / scenes : 0,
      accuracy: guesses ? Math.round(100 * entry.finds / guesses) : 0,
    };
  });
}

export function recentAccuracy(limit = 20) {
  const a = loadAlmanac();
  return a.history.slice(-limit).map(h => h.accuracy);
}

export function summaryNumbers() {
  const a = loadAlmanac();
  const scenes = a.history.length;
  const wins = a.history.filter(h => h.won).length;
  const totalFinds = a.history.reduce((sum, h) => sum + h.finds, 0);
  const totalWrongs = a.history.reduce((sum, h) => sum + h.wrongs, 0);
  const totalSeconds = a.history.reduce((sum, h) => sum + h.seconds, 0);
  const winSeconds = a.history.filter(h => h.won)
    .reduce((sum, h) => sum + h.seconds, 0);
  return {
    scenes,
    wins,
    winRate: scenes ? Math.round(100 * wins / scenes) : 0,
    accuracy: totalFinds + totalWrongs
      ? Math.round(100 * totalFinds / (totalFinds + totalWrongs)) : 100,
    avgSceneSeconds: scenes ? totalSeconds / scenes : 0,
    avgWinSeconds: wins ? winSeconds / wins : 0,
    avgFindsPerScene: scenes ? totalFinds / scenes : 0,
    hintsPerScene: scenes
      ? a.history.reduce((sum, h) => sum + h.hints, 0) / scenes : 0,
  };
}

export function formatSeconds(seconds) {
  if (!seconds) return '—';
  if (seconds < 60) return `${seconds.toFixed(0)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

// ---------------------------------------------------------------------------
// Chart primitives. All charts share the same visual language: a soft
// panel, a gold title, hairline gridlines and cream labels, so the
// Almanac reads as one page rather than four widgets.
// ---------------------------------------------------------------------------
const CHART_COLORS = ['#ffd166', '#06d6a0', '#ff8fab', '#4cc9f0', '#f4842c',
  '#b8f1cc', '#e63946', '#9b5de5', '#f6f1e7', '#ffb703', '#4361ee'];

function chartPanel(ctx, x, y, w, h, title) {
  roundPanel(ctx, x, y, w, h, 16, 'rgba(40,30,70,0.92)',
    'rgba(255,209,102,0.3)');
  text(ctx, title, x + 18, y + 26, 17, '#ffd166', 'left', 900);
}

function emptyNote(ctx, x, y, w, h, message) {
  text(ctx, message, x + w / 2, y + h / 2 + 14, 16,
    'rgba(201,184,240,0.8)', 'center', 700);
}

// Horizontal bars: one row per forgery kind, length = finds, with the
// average seconds-to-spot printed at the end of each bar.
function drawKindChart(ctx, x, y, w, h) {
  chartPanel(ctx, x, y, w, h, 'FORGERIES FOUND BY KIND');
  const rows = kindTable();
  const maxFinds = Math.max(1, ...rows.map(r => r.finds));
  if (rows.every(r => r.finds === 0)) {
    emptyNote(ctx, x, y, w, h, 'Find a few forgeries and this chart lights up.');
    return;
  }
  const labelW = 92, valueW = 118;
  const barX = x + labelW, barW = w - labelW - valueW - 18;
  const rowH = (h - 52) / rows.length;
  rows.forEach((row, i) => {
    const cy = y + 44 + rowH * (i + 0.5);
    text(ctx, row.label, x + labelW - 10, cy, 14.5, '#fff8ec', 'right', 800);
    roundPanel(ctx, barX, cy - 8, barW, 16, 8, 'rgba(255,248,236,0.10)');
    if (row.finds > 0) {
      const frac = row.finds / maxFinds;
      roundPanel(ctx, barX, cy - 8, Math.max(16, barW * frac), 16, 8,
        CHART_COLORS[i % CHART_COLORS.length]);
    }
    const detail = row.finds
      ? `${row.finds} · avg ${formatSeconds(row.avgSeconds)}`
      : '0';
    text(ctx, detail, barX + barW + 10, cy, 13.5, '#c9b8f0', 'left', 700);
  });
}

// Accuracy trend: a line over the last twenty finished scenes with a
// soft area fill and dots on each scene. 100% at the top, 0% at base.
function drawAccuracyChart(ctx, x, y, w, h) {
  chartPanel(ctx, x, y, w, h, 'ACCURACY — LAST 20 SCENES');
  const points = recentAccuracy(20);
  if (points.length < 2) {
    emptyNote(ctx, x, y, w, h, 'Finish two scenes to draw the trend line.');
    return;
  }
  const plotX = x + 44, plotY = y + 46;
  const plotW = w - 68, plotH = h - 84;
  // gridlines at 0 / 50 / 100 percent
  for (const pct of [0, 50, 100]) {
    const gy = plotY + plotH * (1 - pct / 100);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,248,236,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(plotX, gy); ctx.lineTo(plotX + plotW, gy); ctx.stroke();
    ctx.restore();
    text(ctx, `${pct}%`, plotX - 8, gy, 12, '#c9b8f0', 'right', 700);
  }
  const px = i => plotX + plotW * (points.length === 1 ? 0.5 : i / (points.length - 1));
  const py = v => plotY + plotH * (1 - clamp(v, 0, 100) / 100);

  // area fill under the line
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(px(0), py(points[0]));
  points.forEach((v, i) => ctx.lineTo(px(i), py(v)));
  ctx.lineTo(px(points.length - 1), plotY + plotH);
  ctx.lineTo(px(0), plotY + plotH);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
  grad.addColorStop(0, 'rgba(6,214,160,0.45)');
  grad.addColorStop(1, 'rgba(6,214,160,0.03)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  points.forEach((v, i) => i === 0
    ? ctx.moveTo(px(i), py(v)) : ctx.lineTo(px(i), py(v)));
  ctx.strokeStyle = '#06d6a0';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  points.forEach((v, i) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(px(i), py(v), 4.5, 0, TAU);
    ctx.fillStyle = v >= 90 ? '#ffd166' : '#fff8ec';
    ctx.fill();
    ctx.strokeStyle = '#1d7a55';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  });
  const avg = Math.round(points.reduce((s, v) => s + v, 0) / points.length);
  text(ctx, `average ${avg}% over ${points.length} scenes`,
    x + w / 2, y + h - 14, 14, '#b8f1cc', 'center', 800);
}

// Combo skyline: vertical bars of each scene's peak combo, gold when the
// peak reached the Inferno threshold of x8.
function drawComboChart(ctx, x, y, w, h) {
  chartPanel(ctx, x, y, w, h, 'COMBO PEAK PER SCENE');
  const peaks = loadAlmanac().comboPeaks.slice(-30);
  if (!peaks.length) {
    emptyNote(ctx, x, y, w, h, 'Chain finds quickly to raise the skyline.');
    return;
  }
  const plotX = x + 24, plotY = y + 44;
  const plotW = w - 48, plotH = h - 82;
  const maxPeak = Math.max(8, ...peaks);
  const slot = plotW / peaks.length;
  const barW = Math.max(6, slot * 0.62);
  // Inferno line at x8
  const infernoY = plotY + plotH * (1 - 8 / maxPeak);
  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = 'rgba(255,143,171,0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(plotX, infernoY); ctx.lineTo(plotX + plotW, infernoY); ctx.stroke();
  ctx.restore();
  text(ctx, 'Inferno x8', plotX + plotW, infernoY - 10, 12, '#ff8fab', 'right', 800);

  peaks.forEach((peak, i) => {
    const bh = Math.max(3, plotH * peak / maxPeak);
    const bx = plotX + slot * i + (slot - barW) / 2;
    const by = plotY + plotH - bh;
    roundPanel(ctx, bx, by, barW, bh, 4, peak >= 8 ? '#ffd166' : '#54388f');
    if (peak >= 5)
      text(ctx, `${peak}`, bx + barW / 2, by - 10, 12, '#fff8ec', 'center', 800);
  });
  const best = Math.max(...peaks);
  text(ctx, `best peak x${best} · last ${peaks.length} scenes`,
    x + w / 2, y + h - 14, 14, '#c9b8f0', 'center', 800);
}

// Difficulty table as four mini rows with win-rate bars.
function drawDifficultyChart(ctx, x, y, w, h) {
  chartPanel(ctx, x, y, w, h, 'BY DIFFICULTY');
  const rows = difficultyTable();
  if (rows.every(r => r.scenes === 0)) {
    emptyNote(ctx, x, y, w, h, 'No finished scenes yet — the table awaits.');
    return;
  }
  const rowH = (h - 52) / rows.length;
  rows.forEach((row, i) => {
    const cy = y + 44 + rowH * (i + 0.5);
    text(ctx, row.name, x + 18, cy - 8, 16, '#fff8ec', 'left', 900);
    const detail = row.scenes
      ? `${row.clears}/${row.scenes} cleared · avg ${formatSeconds(row.avgSeconds)} · ${row.accuracy}% acc`
      : 'not tried yet';
    text(ctx, detail, x + 18, cy + 14, 13, '#c9b8f0', 'left', 700);
    const barX = x + w - 196, barW = 128;
    roundPanel(ctx, barX, cy - 9, barW, 18, 9, 'rgba(255,248,236,0.10)');
    if (row.scenes)
      roundPanel(ctx, barX, cy - 9, Math.max(18, barW * row.winRate / 100),
        18, 9, CHART_COLORS[i % CHART_COLORS.length]);
    text(ctx, row.scenes ? `${row.winRate}%` : '—',
      x + w - 18, cy, 16, '#ffd166', 'right', 900);
  });
}

// ---------------------------------------------------------------------------
// The Almanac panel: summary strip on top, kind chart left, accuracy and
// combo charts right, difficulty table along the bottom.
// ---------------------------------------------------------------------------
let panelOpen = false;
export const almanacPanelOpen = () => panelOpen;
export function toggleAlmanacPanel(force) {
  panelOpen = typeof force === 'boolean' ? force : !panelOpen;
  return panelOpen;
}

export function drawAlmanacPanel(ctx) {
  if (!panelOpen) return;
  const s = summaryNumbers();

  ctx.save();
  ctx.fillStyle = 'rgba(16,10,32,0.88)';
  ctx.fillRect(0, 0, W, H);
  roundPanel(ctx, 36, 28, W - 72, H - 56, 22, 'rgba(46,32,84,0.97)',
    'rgba(255,209,102,0.5)');

  text(ctx, '📖 HUNTER’S ALMANAC', W / 2, 64, 34, '#ffd166');
  const strip = s.scenes
    ? `${s.scenes} scenes · ${s.winRate}% win rate · ${s.accuracy}% accuracy · avg scene ${formatSeconds(s.avgSceneSeconds)} · avg clear ${formatSeconds(s.avgWinSeconds)} · ${s.hintsPerScene.toFixed(1)} hints/scene`
    : 'Finish a scene and the Almanac starts writing itself.';
  text(ctx, strip, W / 2, 94, 16.5, '#c9b8f0', 'center', 700);

  drawKindChart(ctx, 56, 112, 560, 330);
  drawAccuracyChart(ctx, 632, 112, 592, 196);
  drawComboChart(ctx, 632, 322, 592, 120);
  drawDifficultyChart(ctx, 56, 456, 1168, 152);

  drawButton(ctx, W / 2 - 110, H - 62, 220, 40, 'Close Almanac (Y)', 'almanac',
    { fill: '#1d7a55', size: 18 });
  ctx.restore();
}

export function drawAlmanacMapButton(ctx) {
  if (game.screen !== 'map' || panelOpen) return;
  drawButton(ctx, 1100, BOTTOM_Y + 11, 152, 38, '📖 Almanac', 'almanac',
    { fill: '#54388f', size: 17 });
}
