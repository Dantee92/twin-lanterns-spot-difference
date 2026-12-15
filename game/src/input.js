// input.js — mouse, touch and keyboard. Pointer guesses work on either
// picture; hovering raises the magnifier; arrow keys drive a lens cursor
// for keyboard-only hunting. Buttons are hit-tested before pictures.

import { game } from './state.js';
import { W, H, PANEL_X, PANEL_Y, buttonAt, panelPoint } from './layout.js';
import { clamp } from './rng.js';

export function stagePoint(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) / rect.width * W,
    y: (clientY - rect.top) / rect.height * H,
  };
}

export function attachInput(canvas, dispatch, onGuess) {
  canvas.addEventListener('pointermove', (event) => {
    const p = stagePoint(canvas, event.clientX, event.clientY);
    const hit = panelPoint(p.x, p.y);
    game.hover = hit && game.screen === 'play'
      ? { panel: hit.panel, x: hit.x, y: hit.y, stageX: p.x, stageY: p.y }
      : null;
    if (hit) game.cursor.active = false;
  });

  canvas.addEventListener('pointerleave', () => { game.hover = null; });

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const p = stagePoint(canvas, event.clientX, event.clientY);
    const button = buttonAt(p.x, p.y);
    if (button) { dispatch(button.action, button.data); return; }
    if (game.screen !== 'play' || game.paused || game.help) return;
    const hit = panelPoint(p.x, p.y);
    if (hit) onGuess(hit.panel, hit.x, hit.y);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const move = (dx, dy) => {
      if (game.screen !== 'play') return;
      game.cursor.active = true;
      game.hover = null;
      game.cursor.x = clamp(game.cursor.x + dx, 16, 584);
      game.cursor.y = clamp(game.cursor.y + dy, 16, 524);
      event.preventDefault();
    };
    if (key === 'arrowleft' || key === 'a') move(-26, 0);
    else if (key === 'arrowright' || key === 'd') move(26, 0);
    else if (key === 'arrowup' || key === 'w') move(0, -26);
    else if (key === 'arrowdown' || key === 's') move(0, 26);
    else if (key === 'tab') {
      game.cursor.panel = game.cursor.panel ? 0 : 1;
      game.cursor.active = true;
      event.preventDefault();
    } else if (key === 'enter' || key === ' ') {
      if (game.screen === 'play' && game.cursor.active && !game.paused && !game.help) {
        onGuess(game.cursor.panel, game.cursor.x, game.cursor.y);
        event.preventDefault();
      }
    }
    else if (key === 'h') dispatch('hint');
    else if (key === 'p') dispatch('pause');
    else if (key === 'r') dispatch('restart');
    else if (key === 'm') dispatch('mute');
    else if (key === 'g') dispatch('ledger');
    else if (key === 'y') dispatch('almanac');
    else if (key === 't') dispatch('tutorial');
    else if (key === 'c') dispatch('seasons');
    else if (key === '?') dispatch('help');
    else if (key === 'escape') dispatch('back');
    void PANEL_X; void PANEL_Y;
  });
}
