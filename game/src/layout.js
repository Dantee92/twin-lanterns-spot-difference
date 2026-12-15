// layout.js — the 1280x720 stage: a bold HUD band on top, the twin
// pictures side by side, and a control strip underneath. Everything is
// sized to stay readable when the whole frame shrinks to a thumbnail.

export const W = 1280;
export const H = 720;
export const HUD_H = 96;
export const PANEL_Y = 108;
export const PANEL_X = [24, 656];
export const BOTTOM_Y = 656;

// Clickable regions, rebuilt every frame by the renderers.
export const buttons = [];
export function addButton(x, y, w, h, action, data = null) {
  buttons.push({ x, y, w, h, action, data });
}
export function clearButtons() { buttons.length = 0; }
export function buttonAt(x, y) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

// Which panel (0 left, 1 right) contains a stage point, and where inside it.
export function panelPoint(x, y) {
  for (let i = 0; i < 2; i++) {
    const px = x - PANEL_X[i];
    const py = y - PANEL_Y;
    if (px >= 0 && px < 600 && py >= 0 && py < 540) return { panel: i, x: px, y: py };
  }
  return null;
}
