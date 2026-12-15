// painters.js — every picture in Twin Lanterns is drawn here with canvas
// shapes: layered backdrops for the twelve places, and a painter for each
// kind of prop that can hide a difference (lanterns, boats, koi, cakes...).
// Ambient motion (swaying lanterns, shimmering water, twinkling stars) is
// a pure function of time, so both panels always move identically.

import { mulberry32, TAU, clamp } from './rng.js';

export const PANEL_W = 600;
export const PANEL_H = 540;

function circ(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function ell(ctx, x, y, rx, ry, color, rot = 0) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill();
}
function rect(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
function rr(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}
function tri(ctx, x1, y1, x2, y2, x3, y3, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3);
  ctx.closePath(); ctx.fill();
}
function line(ctx, x1, y1, x2, y2, color, w = 3) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function starShape(ctx, x, y, r, color, rot = -Math.PI / 2) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.48 : r;
    const a = rot + (i / 10) * TAU;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath(); ctx.fill();
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = v => clamp(Math.round(v + amt), 0, 255);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// ---------------------------------------------------------------- props ---
// A prop: {type, x, y, s, color, alt, variant, flip}. y is its centre,
// s its rough radius. variant 0/1 is a toggleable detail (lit/unlit,
// striped/plain, open/closed...) that differences can flip.

const PROPS = {
  lantern(ctx, p, t) {
    const sway = Math.sin(t * 1.6 + p.x * 0.05) * 0.06;
    ctx.rotate(sway);
    line(ctx, 0, -p.s * 1.5, 0, -p.s * 0.95, '#3a2b20', 3);
    if (p.variant) { // lit: warm halo
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.s * 2.1);
      g.addColorStop(0, 'rgba(255,214,120,0.55)');
      g.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, p.s * 2.1, 0, TAU); ctx.fill();
    }
    ell(ctx, 0, 0, p.s * 0.82, p.s, p.variant ? '#ffd98a' : p.color);
    ctx.strokeStyle = shade(p.color, -55); ctx.lineWidth = 2.5;
    for (const k of [-0.55, -0.28, 0, 0.28, 0.55]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(2, p.s * 0.82 * Math.cos(k * 1.9)), p.s, 0, 0, TAU);
      ctx.stroke();
    }
    rr(ctx, -p.s * 0.42, -p.s * 1.12, p.s * 0.84, p.s * 0.24, 3, '#8a5a33');
    rr(ctx, -p.s * 0.42, p.s * 0.88, p.s * 0.84, p.s * 0.24, 3, '#8a5a33');
    line(ctx, 0, p.s * 1.12, 0, p.s * 1.5, p.alt, 4);
    circ(ctx, 0, p.s * 1.58, p.s * 0.14, p.alt);
  },
  tree(ctx, p, t) {
    const sway = Math.sin(t * 1.1 + p.x * 0.04) * p.s * 0.03;
    rect(ctx, -p.s * 0.11, p.s * 0.1, p.s * 0.22, p.s * 1.05, '#6b4630');
    circ(ctx, sway, -p.s * 0.55, p.s * 0.78, p.color);
    circ(ctx, -p.s * 0.55 + sway, -p.s * 0.1, p.s * 0.55, shade(p.color, 14));
    circ(ctx, p.s * 0.55 + sway, -p.s * 0.12, p.s * 0.58, shade(p.color, -12));
    circ(ctx, sway * 1.4, -p.s * 0.95, p.s * 0.5, shade(p.color, 26));
    if (p.variant) { // fruit dots
      for (const [fx, fy] of [[-0.4, -0.6], [0.3, -0.85], [0.55, -0.25], [-0.15, -0.2], [0.05, -1.15]])
        circ(ctx, fx * p.s + sway, fy * p.s, p.s * 0.13, p.alt);
    }
  },
  pine(ctx, p) {
    rect(ctx, -p.s * 0.1, p.s * 0.55, p.s * 0.2, p.s * 0.6, '#5d3f2a');
    for (let i = 0; i < 3; i++) {
      const w = p.s * (1.05 - i * 0.27), y = p.s * (0.72 - i * 0.55);
      tri(ctx, -w, y, w, y, 0, y - p.s * 0.95, shade(p.color, i * 16));
    }
    if (p.variant) { // snow / baubles on the boughs
      for (const [fx, fy] of [[-0.5, 0.35], [0.42, 0.1], [-0.28, -0.35], [0.2, -0.62], [0, -1.0]])
        circ(ctx, fx * p.s, fy * p.s, p.s * 0.12, p.alt);
    }
  },
  flower(ctx, p, t) {
    const sway = Math.sin(t * 2 + p.x * 0.09) * p.s * 0.08;
    line(ctx, 0, p.s, sway, -p.s * 0.2, '#3f7d3a', 4);
    ell(ctx, -p.s * 0.3, p.s * 0.45, p.s * 0.34, p.s * 0.15, '#4c9445', -0.6);
    ell(ctx, p.s * 0.3, p.s * 0.65, p.s * 0.34, p.s * 0.15, '#3f7d3a', 0.6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      ell(ctx, sway + Math.cos(a) * p.s * 0.42, -p.s * 0.45 + Math.sin(a) * p.s * 0.42,
        p.s * 0.34, p.s * 0.22, p.color, a);
    }
    circ(ctx, sway, -p.s * 0.45, p.s * 0.27, p.variant ? '#fff3b0' : p.alt);
  },
  mushroom(ctx, p) {
    rr(ctx, -p.s * 0.3, -p.s * 0.1, p.s * 0.6, p.s * 0.95, p.s * 0.25, '#f3e5cf');
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(0, -p.s * 0.05, p.s * 0.95, Math.PI, 0); ctx.fill();
    if (p.variant) {
      circ(ctx, -p.s * 0.45, -p.s * 0.45, p.s * 0.17, '#fff8ec');
      circ(ctx, p.s * 0.3, -p.s * 0.65, p.s * 0.14, '#fff8ec');
      circ(ctx, p.s * 0.55, -p.s * 0.3, p.s * 0.11, '#fff8ec');
    }
    circ(ctx, -p.s * 0.14, p.s * 0.35, p.s * 0.07, '#4a3525');
    circ(ctx, p.s * 0.16, p.s * 0.35, p.s * 0.07, '#4a3525');
  },
  bird(ctx, p, t) {
    const flap = Math.sin(t * 6 + p.x) * p.s * 0.35;
    ell(ctx, 0, 0, p.s * 0.85, p.s * 0.55, p.color, -0.15);
    circ(ctx, p.s * 0.72, -p.s * 0.38, p.s * 0.42, shade(p.color, 18));
    tri(ctx, p.s * 1.05, -p.s * 0.42, p.s * 1.45, -p.s * 0.28, p.s * 1.02, -p.s * 0.14, '#f4a259');
    circ(ctx, p.s * 0.82, -p.s * 0.48, p.s * 0.09, '#26221f');
    ctx.fillStyle = p.alt;
    ctx.beginPath();
    ctx.moveTo(-p.s * 0.1, -p.s * 0.15);
    ctx.quadraticCurveTo(-p.s * 0.75, -p.s * 0.9 - flap, -p.s * 1.25, -p.s * 0.35 - flap);
    ctx.quadraticCurveTo(-p.s * 0.6, p.s * 0.15, -p.s * 0.1, p.s * 0.2);
    ctx.fill();
    tri(ctx, -p.s * 0.8, 0, -p.s * 1.45, -p.s * 0.3, -p.s * 1.3, p.s * 0.35, shade(p.color, -30));
    if (p.variant) ell(ctx, p.s * 0.15, p.s * 0.22, p.s * 0.5, p.s * 0.3, '#fff8ec', -0.15);
  },
  kite(ctx, p, t) {
    const bob = Math.sin(t * 1.8 + p.x * 0.07) * p.s * 0.12;
    ctx.translate(0, bob);
    tri(ctx, 0, -p.s * 1.15, p.s * 0.8, 0, 0, 0, p.color);
    tri(ctx, 0, -p.s * 1.15, -p.s * 0.8, 0, 0, 0, p.alt);
    tri(ctx, 0, p.s * 1.25, p.s * 0.8, 0, 0, 0, p.alt);
    tri(ctx, 0, p.s * 1.25, -p.s * 0.8, 0, 0, 0, p.color);
    if (p.variant) starShape(ctx, 0, 0, p.s * 0.34, '#fff8ec');
    ctx.strokeStyle = 'rgba(60,50,80,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, p.s * 1.25);
    ctx.quadraticCurveTo(p.s * 0.7, p.s * 1.9, p.s * 0.2, p.s * 2.6);
    ctx.stroke();
    for (let i = 1; i <= 3; i++)
      tri(ctx, p.s * 0.28 * i * 0.6, p.s * (1.25 + i * 0.42), p.s * (0.28 * i * 0.6 + 0.3),
        p.s * (1.4 + i * 0.42), p.s * 0.28 * i * 0.6, p.s * (1.55 + i * 0.42), i % 2 ? p.color : p.alt);
  },
  balloon(ctx, p, t) {
    const bob = Math.sin(t * 1.4 + p.x * 0.06) * p.s * 0.1;
    ctx.translate(0, bob);
    ell(ctx, 0, -p.s * 0.35, p.s * 0.78, p.s * 0.95, p.color);
    if (p.variant) {
      ctx.save();
      ctx.beginPath(); ctx.ellipse(0, -p.s * 0.35, p.s * 0.78, p.s * 0.95, 0, 0, TAU); ctx.clip();
      rect(ctx, -p.s * 0.8, -p.s * 0.75, p.s * 1.6, p.s * 0.34, p.alt);
      rect(ctx, -p.s * 0.8, -p.s * 0.05, p.s * 1.6, p.s * 0.34, p.alt);
      ctx.restore();
    }
    ell(ctx, -p.s * 0.3, -p.s * 0.75, p.s * 0.2, p.s * 0.34, 'rgba(255,255,255,0.5)', -0.4);
    tri(ctx, -p.s * 0.14, p.s * 0.58, p.s * 0.14, p.s * 0.58, 0, p.s * 0.82, shade(p.color, -40));
    line(ctx, 0, p.s * 0.82, p.s * 0.25, p.s * 1.7, 'rgba(60,50,80,0.6)', 2);
  },
  boat(ctx, p, t) {
    const bob = Math.sin(t * 1.7 + p.x * 0.05) * p.s * 0.07;
    ctx.translate(0, bob);
    ctx.rotate(Math.sin(t * 1.7 + p.x * 0.05) * 0.03);
    line(ctx, 0, -p.s * 1.5, 0, p.s * 0.25, '#6b4630', 5);
    tri(ctx, p.s * 0.08, -p.s * 1.45, p.s * 0.08, -p.s * 0.05, p.s * 1.0, -p.s * 0.05, p.color);
    tri(ctx, -p.s * 0.08, -p.s * 1.25, -p.s * 0.08, -p.s * 0.05, -p.s * 0.78, -p.s * 0.05,
      p.variant ? p.alt : '#fff8ec');
    if (p.variant) tri(ctx, 0, -p.s * 1.5, p.s * 0.55, -p.s * 1.36, 0, -p.s * 1.2, '#e63946');
    ctx.fillStyle = shade(p.alt, -15);
    ctx.beginPath();
    ctx.moveTo(-p.s * 1.25, p.s * 0.22);
    ctx.lineTo(p.s * 1.25, p.s * 0.22);
    ctx.lineTo(p.s * 0.85, p.s * 0.85);
    ctx.lineTo(-p.s * 0.85, p.s * 0.85);
    ctx.closePath(); ctx.fill();
    rect(ctx, -p.s * 1.25, p.s * 0.1, p.s * 2.5, p.s * 0.2, shade(p.alt, -55));
    circ(ctx, -p.s * 0.45, p.s * 0.52, p.s * 0.14, '#fff3b0');
    circ(ctx, p.s * 0.45, p.s * 0.52, p.s * 0.14, '#fff3b0');
  },
  umbrella(ctx, p) {
    line(ctx, 0, -p.s * 0.2, 0, p.s * 1.15, '#5d4a36', 5);
    ctx.strokeStyle = '#5d4a36'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(p.s * 0.22, p.s * 1.15, p.s * 0.22, 0, Math.PI); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a0 = Math.PI + (i / 6) * Math.PI, a1 = Math.PI + ((i + 1) / 6) * Math.PI;
      ctx.fillStyle = i % 2 ? p.alt : p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.s * 0.25);
      ctx.arc(0, -p.s * 0.25, p.s * 1.25, a0, a1);
      ctx.closePath(); ctx.fill();
    }
    circ(ctx, 0, -p.s * 1.55, p.s * 0.13, p.alt);
    if (p.variant) starShape(ctx, 0, -p.s * 0.85, p.s * 0.3, '#fff8ec');
  },
  barrel(ctx, p) {
    rr(ctx, -p.s * 0.72, -p.s, p.s * 1.44, p.s * 2, p.s * 0.4, p.color);
    ell(ctx, 0, -p.s, p.s * 0.72, p.s * 0.24, shade(p.color, 30));
    for (const fy of [-0.55, 0.05, 0.62]) rect(ctx, -p.s * 0.74, fy * p.s, p.s * 1.48, p.s * 0.16, '#4a3525');
    if (p.variant) { circ(ctx, -p.s * 0.3, -p.s * 1.25, p.s * 0.3, p.alt); circ(ctx, p.s * 0.28, -p.s * 1.28, p.s * 0.27, shade(p.alt, 20)); }
  },
  crate(ctx, p) {
    rr(ctx, -p.s, -p.s * 0.85, p.s * 2, p.s * 1.7, 4, p.color);
    ctx.strokeStyle = shade(p.color, -60); ctx.lineWidth = 4;
    ctx.strokeRect(-p.s * 0.92, -p.s * 0.77, p.s * 1.84, p.s * 1.54);
    line(ctx, -p.s * 0.92, -p.s * 0.77, p.s * 0.92, p.s * 0.77, shade(p.color, -60), 4);
    line(ctx, p.s * 0.92, -p.s * 0.77, -p.s * 0.92, p.s * 0.77, shade(p.color, -60), 4);
    if (p.variant) {
      circ(ctx, -p.s * 0.45, -p.s * 1.05, p.s * 0.32, p.alt);
      circ(ctx, p.s * 0.05, -p.s * 1.18, p.s * 0.34, shade(p.alt, 18));
      circ(ctx, p.s * 0.55, -p.s * 1.02, p.s * 0.3, shade(p.alt, -18));
    }
  },
  sign(ctx, p) {
    rect(ctx, -p.s * 0.09, -p.s * 0.2, p.s * 0.18, p.s * 1.35, '#6b4630');
    rr(ctx, -p.s * 1.05, -p.s * 1.05, p.s * 2.1, p.s * 0.95, p.s * 0.18, p.color);
    ctx.strokeStyle = shade(p.color, -70); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-p.s * 0.92, -p.s * 0.92, p.s * 1.84, p.s * 0.69, p.s * 0.12); ctx.stroke();
    if (p.variant) starShape(ctx, 0, -p.s * 0.57, p.s * 0.3, p.alt);
    else { circ(ctx, -p.s * 0.4, -p.s * 0.57, p.s * 0.16, p.alt); circ(ctx, p.s * 0.4, -p.s * 0.57, p.s * 0.16, p.alt); }
  },
  star(ctx, p, t) {
    const tw = 0.85 + Math.sin(t * 3 + p.x * 0.3 + p.y) * 0.18;
    if (p.variant) {
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, p.s * 2);
      g.addColorStop(0, 'rgba(255,240,180,0.6)');
      g.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, p.s * 2, 0, TAU); ctx.fill();
    }
    starShape(ctx, 0, 0, p.s * tw, p.color);
    starShape(ctx, 0, 0, p.s * 0.45 * tw, '#fff8ec');
  },
  cloud(ctx, p, t) {
    const drift = Math.sin(t * 0.25 + p.x * 0.02) * p.s * 0.25;
    ctx.translate(drift, 0);
    ell(ctx, 0, 0, p.s * 1.25, p.s * 0.55, p.color);
    circ(ctx, -p.s * 0.6, -p.s * 0.3, p.s * 0.55, p.color);
    circ(ctx, p.s * 0.15, -p.s * 0.52, p.s * 0.68, shade(p.color, 10));
    circ(ctx, p.s * 0.75, -p.s * 0.25, p.s * 0.5, p.color);
    if (p.variant) { // sleepy face
      circ(ctx, -p.s * 0.25, -p.s * 0.05, p.s * 0.08, '#5a6b8a');
      circ(ctx, p.s * 0.35, -p.s * 0.05, p.s * 0.08, '#5a6b8a');
      ctx.strokeStyle = '#5a6b8a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.s * 0.05, p.s * 0.05, p.s * 0.18, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
  },
  fish(ctx, p, t) {
    const wig = Math.sin(t * 4 + p.x * 0.1) * 0.12;
    ctx.rotate(wig);
    ell(ctx, 0, 0, p.s * 1.05, p.s * 0.62, p.color);
    tri(ctx, -p.s * 0.9, 0, -p.s * 1.6, -p.s * 0.62, -p.s * 1.6, p.s * 0.62, p.alt);
    tri(ctx, -p.s * 0.1, -p.s * 0.5, p.s * 0.35, -p.s * 1.0, p.s * 0.55, -p.s * 0.42, p.alt);
    if (p.variant) {
      ctx.save();
      ctx.beginPath(); ctx.ellipse(0, 0, p.s * 1.05, p.s * 0.62, 0, 0, TAU); ctx.clip();
      rect(ctx, -p.s * 0.35, -p.s, p.s * 0.34, p.s * 2, '#fff8ec');
      rect(ctx, p.s * 0.3, -p.s, p.s * 0.3, p.s * 2, '#fff8ec');
      ctx.restore();
    }
    circ(ctx, p.s * 0.62, -p.s * 0.16, p.s * 0.15, '#ffffff');
    circ(ctx, p.s * 0.66, -p.s * 0.16, p.s * 0.08, '#26221f');
    ell(ctx, p.s * 0.05, p.s * 0.3, p.s * 0.42, p.s * 0.2, p.alt, 0.5);
  },
  coral(ctx, p, t) {
    const sway = Math.sin(t * 1.3 + p.x * 0.08) * 0.05;
    ctx.rotate(sway);
    ctx.strokeStyle = p.color; ctx.lineCap = 'round';
    const branch = (x, y, a, len, w, depth) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
      circ(ctx, x2, y2, w * 0.62, shade(p.color, 34));
      if (depth > 0) {
        branch(x2, y2, a - 0.55, len * 0.72, w * 0.72, depth - 1);
        branch(x2, y2, a + 0.5, len * 0.68, w * 0.7, depth - 1);
      }
    };
    branch(0, p.s, -Math.PI / 2, p.s * 0.95, p.s * 0.3, 2);
    if (p.variant) starShape(ctx, p.s * 0.75, p.s * 0.72, p.s * 0.34, p.alt);
  },
  shell(ctx, p) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, p.s * 0.75);
    ctx.arc(0, p.s * 0.75, p.s * 1.15, Math.PI * 1.08, Math.PI * 1.92);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(p.color, -45); ctx.lineWidth = 2.5;
    for (let i = -2; i <= 2; i++)
      line(ctx, 0, p.s * 0.75, Math.sin(i * 0.42) * p.s * 1.1, p.s * 0.75 - Math.cos(i * 0.42) * p.s * 1.1, shade(p.color, -45), 2.5);
    if (p.variant) circ(ctx, 0, p.s * 0.28, p.s * 0.3, '#fff8ec');
    else circ(ctx, 0, p.s * 0.75, p.s * 0.18, p.alt);
  },
  snowman(ctx, p) {
    circ(ctx, 0, p.s * 0.55, p.s * 0.78, '#f6fbff');
    circ(ctx, 0, -p.s * 0.42, p.s * 0.55, '#ffffff');
    line(ctx, -p.s * 0.45, -p.s * 0.1, -p.s * 1.15, -p.s * 0.55, '#6b4630', 5);
    line(ctx, p.s * 0.45, -p.s * 0.1, p.s * 1.15, -p.s * 0.75, '#6b4630', 5);
    circ(ctx, -p.s * 0.18, -p.s * 0.55, p.s * 0.07, '#26221f');
    circ(ctx, p.s * 0.18, -p.s * 0.55, p.s * 0.07, '#26221f');
    tri(ctx, 0, -p.s * 0.42, p.s * 0.62, -p.s * 0.32, 0, -p.s * 0.28, '#f4842c');
    rr(ctx, -p.s * 0.48, -p.s * 0.12, p.s * 0.96, p.s * 0.3, p.s * 0.14, p.color);
    rr(ctx, p.s * 0.18, p.s * 0.05, p.s * 0.3, p.s * 0.62, p.s * 0.12, p.color);
    circ(ctx, 0, p.s * 0.45, p.s * 0.09, '#26221f');
    circ(ctx, 0, p.s * 0.78, p.s * 0.09, '#26221f');
    if (p.variant) {
      rect(ctx, -p.s * 0.62, -p.s * 1.02, p.s * 1.24, p.s * 0.14, p.alt);
      rr(ctx, -p.s * 0.42, -p.s * 1.62, p.s * 0.84, p.s * 0.66, 3, p.alt);
    }
  },
  tent(ctx, p) {
    tri(ctx, -p.s * 1.35, p.s * 0.85, p.s * 1.35, p.s * 0.85, 0, -p.s * 1.05, p.color);
    tri(ctx, -p.s * 1.35, p.s * 0.85, 0, p.s * 0.85, 0, -p.s * 1.05, shade(p.color, -28));
    tri(ctx, -p.s * 0.48, p.s * 0.85, p.s * 0.48, p.s * 0.85, 0, -p.s * 0.3, p.variant ? '#ffd98a' : '#3a2b3f');
    line(ctx, 0, -p.s * 1.05, 0, -p.s * 1.45, '#6b4630', 4);
    tri(ctx, 0, -p.s * 1.45, p.s * 0.62, -p.s * 1.3, 0, -p.s * 1.12, p.alt);
    if (p.variant) starShape(ctx, -p.s * 0.85, p.s * 0.25, p.s * 0.2, '#fff8ec');
  },
  cactus(ctx, p) {
    rr(ctx, -p.s * 0.32, -p.s * 1.2, p.s * 0.64, p.s * 2.3, p.s * 0.32, p.color);
    rr(ctx, -p.s * 1.0, -p.s * 0.55, p.s * 0.44, p.s * 0.95, p.s * 0.22, shade(p.color, -14));
    rr(ctx, -p.s * 1.0, -p.s * 0.55, p.s * 0.75, p.s * 0.4, p.s * 0.2, shade(p.color, -14));
    rr(ctx, p.s * 0.56, -p.s * 0.95, p.s * 0.44, p.s * 1.1, p.s * 0.22, shade(p.color, 12));
    rr(ctx, p.s * 0.25, -p.s * 0.95, p.s * 0.75, p.s * 0.4, p.s * 0.2, shade(p.color, 12));
    for (const fy of [-0.8, -0.3, 0.25, 0.7]) circ(ctx, 0, fy * p.s, p.s * 0.06, '#e8f5d8');
    if (p.variant) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        circ(ctx, Math.cos(a) * p.s * 0.22, -p.s * 1.32 + Math.sin(a) * p.s * 0.22, p.s * 0.17, p.alt);
      }
      circ(ctx, 0, -p.s * 1.32, p.s * 0.14, '#ffd166');
    }
  },
  pumpkin(ctx, p) {
    ell(ctx, 0, 0, p.s * 1.05, p.s * 0.85, p.color);
    ctx.strokeStyle = shade(p.color, -45); ctx.lineWidth = 3;
    for (const k of [-0.62, -0.32, 0.32, 0.62]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.abs(k) * p.s * 1.05, p.s * 0.85, 0, 0, TAU);
      ctx.stroke();
    }
    rr(ctx, -p.s * 0.13, -p.s * 1.12, p.s * 0.26, p.s * 0.42, 4, '#4c7a3f');
    if (p.variant) {
      tri(ctx, -p.s * 0.48, -p.s * 0.28, -p.s * 0.14, -p.s * 0.28, -p.s * 0.31, p.s * 0.02, '#ffe9a8');
      tri(ctx, p.s * 0.14, -p.s * 0.28, p.s * 0.48, -p.s * 0.28, p.s * 0.31, p.s * 0.02, '#ffe9a8');
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(-p.s * 0.55, p.s * 0.3);
      ctx.quadraticCurveTo(0, p.s * 0.78, p.s * 0.55, p.s * 0.3);
      ctx.quadraticCurveTo(0, p.s * 0.52, -p.s * 0.55, p.s * 0.3);
      ctx.fill();
    }
  },
  cupcake(ctx, p) {
    ctx.fillStyle = p.alt;
    ctx.beginPath();
    ctx.moveTo(-p.s * 0.85, -p.s * 0.05);
    ctx.lineTo(p.s * 0.85, -p.s * 0.05);
    ctx.lineTo(p.s * 0.62, p.s * 1.05);
    ctx.lineTo(-p.s * 0.62, p.s * 1.05);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(p.alt, -45); ctx.lineWidth = 3;
    for (const k of [-0.5, -0.17, 0.17, 0.5])
      line(ctx, k * p.s, 0, k * p.s * 0.78, p.s * 1.02, shade(p.alt, -45), 3);
    circ(ctx, -p.s * 0.55, -p.s * 0.28, p.s * 0.45, p.color);
    circ(ctx, p.s * 0.55, -p.s * 0.28, p.s * 0.45, p.color);
    circ(ctx, 0, -p.s * 0.55, p.s * 0.58, shade(p.color, 16));
    circ(ctx, 0, -p.s * 1.08, p.s * 0.34, shade(p.color, 30));
    if (p.variant) {
      circ(ctx, 0, -p.s * 1.42, p.s * 0.24, '#d90429');
      ell(ctx, -p.s * 0.08, -p.s * 1.5, p.s * 0.09, p.s * 0.05, 'rgba(255,255,255,0.7)', -0.5);
    }
    for (const [fx, fy, c] of [[-0.4, -0.5, '#ffd166'], [0.35, -0.7, '#4cc9f0'], [0.1, -0.3, '#80ed99']])
      rr(ctx, fx * p.s, fy * p.s, p.s * 0.2, p.s * 0.07, 2, c);
  },
  jar(ctx, p) {
    rr(ctx, -p.s * 0.68, -p.s * 0.85, p.s * 1.36, p.s * 1.95, p.s * 0.28, 'rgba(210,235,245,0.55)');
    ctx.strokeStyle = 'rgba(120,160,180,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-p.s * 0.68, -p.s * 0.85, p.s * 1.36, p.s * 1.95, p.s * 0.28); ctx.stroke();
    const n = p.variant ? 7 : 4;
    const spots = [[-0.35, 0.75], [0.3, 0.8], [0, 0.4], [-0.32, 0.05], [0.34, 0.12], [-0.05, -0.35], [0.3, -0.5]];
    for (let i = 0; i < n; i++)
      circ(ctx, spots[i][0] * p.s, spots[i][1] * p.s, p.s * 0.27, i % 2 ? p.alt : p.color);
    rr(ctx, -p.s * 0.74, -p.s * 1.18, p.s * 1.48, p.s * 0.36, p.s * 0.12, shade(p.alt, -25));
  },
  lamp(ctx, p) {
    rect(ctx, -p.s * 0.09, -p.s * 0.35, p.s * 0.18, p.s * 1.5, '#3c3f58');
    ell(ctx, 0, p.s * 1.18, p.s * 0.5, p.s * 0.16, '#3c3f58');
    if (p.variant) {
      const g = ctx.createRadialGradient(0, -p.s * 0.8, 2, 0, -p.s * 0.8, p.s * 2.3);
      g.addColorStop(0, 'rgba(255,222,140,0.6)');
      g.addColorStop(1, 'rgba(255,222,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -p.s * 0.8, p.s * 2.3, 0, TAU); ctx.fill();
    }
    tri(ctx, -p.s * 0.62, -p.s * 1.28, p.s * 0.62, -p.s * 1.28, 0, -p.s * 1.72, p.color);
    rr(ctx, -p.s * 0.44, -p.s * 1.28, p.s * 0.88, p.s * 0.95, p.s * 0.16,
      p.variant ? '#ffe3a3' : '#8d99b8');
    line(ctx, 0, -p.s * 1.28, 0, -p.s * 0.33, '#3c3f58', 3);
  },
  bench(ctx, p) {
    for (const fy of [-0.62, -0.3]) rr(ctx, -p.s * 1.25, fy * p.s, p.s * 2.5, p.s * 0.24, 4, p.color);
    rr(ctx, -p.s * 1.3, p.s * 0.12, p.s * 2.6, p.s * 0.26, 4, shade(p.color, 16));
    rect(ctx, -p.s * 1.1, p.s * 0.38, p.s * 0.18, p.s * 0.72, '#3c3f58');
    rect(ctx, p.s * 0.92, p.s * 0.38, p.s * 0.18, p.s * 0.72, '#3c3f58');
    if (p.variant) { // a cat asleep on the bench
      ell(ctx, p.s * 0.45, -p.s * 0.02, p.s * 0.52, p.s * 0.26, p.alt);
      circ(ctx, p.s * 0.92, -p.s * 0.12, p.s * 0.26, p.alt);
      tri(ctx, p.s * 0.76, -p.s * 0.32, p.s * 0.84, -p.s * 0.58, p.s * 0.98, -p.s * 0.34, p.alt);
      tri(ctx, p.s * 0.98, -p.s * 0.34, p.s * 1.12, -p.s * 0.56, p.s * 1.16, -p.s * 0.28, p.alt);
    }
  },
  cat(ctx, p, t) {
    const tail = Math.sin(t * 2.6 + p.x) * 0.25;
    ctx.strokeStyle = shade(p.color, -25); ctx.lineWidth = p.s * 0.24; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-p.s * 0.7, p.s * 0.55);
    ctx.quadraticCurveTo(-p.s * 1.5, p.s * 0.3, -p.s * 1.35, -p.s * (0.55 + tail));
    ctx.stroke();
    ell(ctx, 0, p.s * 0.35, p.s * 0.85, p.s * 0.72, p.color);
    circ(ctx, p.s * 0.25, -p.s * 0.55, p.s * 0.58, p.color);
    tri(ctx, -p.s * 0.22, -p.s * 0.95, -p.s * 0.12, -p.s * 1.45, p.s * 0.18, -p.s * 1.05, p.color);
    tri(ctx, p.s * 0.42, -p.s * 1.05, p.s * 0.72, -p.s * 1.42, p.s * 0.78, -p.s * 0.88, p.color);
    circ(ctx, p.s * 0.05, -p.s * 0.6, p.s * 0.09, '#26221f');
    circ(ctx, p.s * 0.48, -p.s * 0.6, p.s * 0.09, '#26221f');
    tri(ctx, p.s * 0.2, -p.s * 0.42, p.s * 0.36, -p.s * 0.42, p.s * 0.28, -p.s * 0.3, '#ff8fab');
    if (p.variant) { // stripes
      ctx.strokeStyle = shade(p.color, -55); ctx.lineWidth = p.s * 0.13;
      for (const fx of [-0.45, -0.1, 0.28]) {
        ctx.beginPath();
        ctx.arc(fx * p.s, p.s * 0.3, p.s * 0.55, Math.PI * 1.15, Math.PI * 1.6);
        ctx.stroke();
      }
    } else ell(ctx, p.s * 0.1, p.s * 0.62, p.s * 0.5, p.s * 0.4, '#fff8ec');
  },
  duck(ctx, p, t) {
    const bob = Math.sin(t * 2.2 + p.x * 0.08) * p.s * 0.08;
    ctx.translate(0, bob);
    ell(ctx, 0, p.s * 0.25, p.s * 1.0, p.s * 0.62, p.color);
    tri(ctx, -p.s * 0.85, p.s * 0.05, -p.s * 1.4, -p.s * 0.45, -p.s * 0.55, p.s * 0.35, shade(p.color, -20));
    circ(ctx, p.s * 0.72, -p.s * 0.45, p.s * 0.48, p.color);
    ell(ctx, p.s * 1.22, -p.s * 0.35, p.s * 0.34, p.s * 0.18, '#f4842c');
    circ(ctx, p.s * 0.82, -p.s * 0.56, p.s * 0.09, '#26221f');
    ell(ctx, -p.s * 0.05, p.s * 0.22, p.s * 0.55, p.s * 0.3, p.alt, -0.25);
    if (p.variant) rr(ctx, p.s * 0.3, -p.s * 1.12, p.s * 0.85, p.s * 0.3, p.s * 0.14, '#3c3f58');
  },
  house(ctx, p) {
    rr(ctx, -p.s * 0.95, -p.s * 0.15, p.s * 1.9, p.s * 1.3, 4, p.color);
    tri(ctx, -p.s * 1.2, -p.s * 0.1, p.s * 1.2, -p.s * 0.1, 0, -p.s * 1.2, p.alt);
    rect(ctx, p.s * 0.5, -p.s * 1.15, p.s * 0.34, p.s * 0.6, '#9a6a52');
    rr(ctx, -p.s * 0.28, p.s * 0.35, p.s * 0.56, p.s * 0.8, p.s * 0.2, '#6b4630');
    circ(ctx, p.s * 0.16, p.s * 0.75, p.s * 0.07, '#ffd166');
    const win = p.variant ? '#ffe3a3' : '#7d8fb3';
    rr(ctx, -p.s * 0.78, p.s * 0.12, p.s * 0.44, p.s * 0.44, 3, win);
    rr(ctx, p.s * 0.36, p.s * 0.12, p.s * 0.44, p.s * 0.44, 3, win);
    line(ctx, -p.s * 0.56, p.s * 0.12, -p.s * 0.56, p.s * 0.56, shade(p.color, -60), 3);
    line(ctx, p.s * 0.58, p.s * 0.12, p.s * 0.58, p.s * 0.56, shade(p.color, -60), 3);
  },
  gift(ctx, p) {
    rr(ctx, -p.s * 0.9, -p.s * 0.35, p.s * 1.8, p.s * 1.4, 5, p.color);
    rr(ctx, -p.s * 1.02, -p.s * 0.72, p.s * 2.04, p.s * 0.42, 5, shade(p.color, -28));
    rect(ctx, -p.s * 0.16, -p.s * 0.72, p.s * 0.32, p.s * 1.77, p.alt);
    ell(ctx, -p.s * 0.38, -p.s * 0.95, p.s * 0.4, p.s * 0.22, p.alt, -0.6);
    ell(ctx, p.s * 0.38, -p.s * 0.95, p.s * 0.4, p.s * 0.22, p.alt, 0.6);
    if (p.variant) {
      circ(ctx, -p.s * 0.55, p.s * 0.25, p.s * 0.13, '#fff8ec');
      circ(ctx, p.s * 0.55, p.s * 0.6, p.s * 0.13, '#fff8ec');
      circ(ctx, p.s * 0.5, p.s * 0.05, p.s * 0.1, '#fff8ec');
    }
  },
  flag(ctx, p, t) {
    line(ctx, -p.s * 0.7, -p.s * 1.3, -p.s * 0.7, p.s * 1.3, '#6b4630', 5);
    const wave = Math.sin(t * 4 + p.x) * p.s * 0.14;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(-p.s * 0.7, -p.s * 1.3);
    ctx.quadraticCurveTo(p.s * 0.2, -p.s * 1.3 + wave, p.s * 1.15, -p.s * 1.05 + wave);
    ctx.quadraticCurveTo(p.s * 0.2, -p.s * 0.72 + wave, -p.s * 0.7, -p.s * 0.55);
    ctx.closePath(); ctx.fill();
    if (p.variant) starShape(ctx, p.s * 0.05, -p.s * 0.95 + wave * 0.6, p.s * 0.26, p.alt);
    else circ(ctx, p.s * 0.05, -p.s * 0.95 + wave * 0.6, p.s * 0.2, p.alt);
    circ(ctx, -p.s * 0.7, -p.s * 1.42, p.s * 0.13, '#ffd166');
  },
  anchor(ctx, p) {
    ctx.strokeStyle = p.color; ctx.lineWidth = p.s * 0.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -p.s * 0.95, p.s * 0.3, 0, TAU); ctx.stroke();
    line(ctx, 0, -p.s * 0.65, 0, p.s * 0.95, p.color, p.s * 0.2);
    line(ctx, -p.s * 0.62, -p.s * 0.35, p.s * 0.62, -p.s * 0.35, p.color, p.s * 0.18);
    ctx.beginPath(); ctx.arc(0, p.s * 0.05, p.s * 0.95, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
    tri(ctx, -p.s * 1.12, p.s * 0.32, -p.s * 0.72, p.s * 0.18, -p.s * 0.95, p.s * 0.72, p.color);
    tri(ctx, p.s * 1.12, p.s * 0.32, p.s * 0.72, p.s * 0.18, p.s * 0.95, p.s * 0.72, p.color);
    if (p.variant) line(ctx, -p.s * 0.2, -p.s * 1.15, p.s * 0.55, -p.s * 0.4, p.alt, p.s * 0.12);
  },
  buoy(ctx, p, t) {
    const bob = Math.sin(t * 2 + p.x * 0.09) * p.s * 0.1;
    ctx.translate(0, bob);
    ctx.rotate(Math.sin(t * 2 + p.x * 0.09) * 0.07);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(-p.s * 0.55, -p.s * 0.85);
    ctx.lineTo(p.s * 0.55, -p.s * 0.85);
    ctx.lineTo(p.s * 0.85, p.s * 0.8);
    ctx.lineTo(-p.s * 0.85, p.s * 0.8);
    ctx.closePath(); ctx.fill();
    rect(ctx, -p.s * 0.68, -p.s * 0.18, p.s * 1.36, p.s * 0.42, p.variant ? '#fff8ec' : p.alt);
    circ(ctx, 0, -p.s * 1.12, p.s * 0.24, p.variant ? '#ffd166' : '#8d99b8');
    rect(ctx, -p.s * 0.12, -p.s * 0.95, p.s * 0.24, p.s * 0.2, '#3c3f58');
  },
  teapot(ctx, p) {
    ell(ctx, 0, p.s * 0.25, p.s * 0.95, p.s * 0.78, p.color);
    ctx.strokeStyle = shade(p.color, -40); ctx.lineWidth = p.s * 0.17;
    ctx.beginPath(); ctx.arc(p.s * 0.95, p.s * 0.18, p.s * 0.42, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
    ctx.fillStyle = shade(p.color, -15);
    ctx.beginPath();
    ctx.moveTo(-p.s * 0.8, p.s * 0.05);
    ctx.quadraticCurveTo(-p.s * 1.55, -p.s * 0.55, -p.s * 1.35, -p.s * 0.15);
    ctx.quadraticCurveTo(-p.s * 1.05, p.s * 0.35, -p.s * 0.72, p.s * 0.5);
    ctx.closePath(); ctx.fill();
    ell(ctx, 0, -p.s * 0.52, p.s * 0.42, p.s * 0.18, shade(p.color, 22));
    circ(ctx, 0, -p.s * 0.72, p.s * 0.17, p.alt);
    if (p.variant) {
      circ(ctx, -p.s * 0.38, p.s * 0.3, p.s * 0.15, '#fff8ec');
      circ(ctx, p.s * 0.32, p.s * 0.48, p.s * 0.15, '#fff8ec');
      circ(ctx, p.s * 0.05, p.s * 0.05, p.s * 0.12, '#fff8ec');
    }
  },
  book(ctx, p) {
    rr(ctx, -p.s * 0.75, -p.s * 1.0, p.s * 1.5, p.s * 2.0, p.s * 0.14, p.color);
    rr(ctx, -p.s * 0.55, -p.s * 0.82, p.s * 1.14, p.s * 1.64, p.s * 0.1, shade(p.color, 26));
    rect(ctx, -p.s * 0.75, -p.s * 1.0, p.s * 0.24, p.s * 2.0, shade(p.color, -45));
    if (p.variant) starShape(ctx, p.s * 0.08, -p.s * 0.25, p.s * 0.36, p.alt);
    else circ(ctx, p.s * 0.08, -p.s * 0.25, p.s * 0.3, p.alt);
    for (const fy of [0.3, 0.55]) rect(ctx, -p.s * 0.3, fy * p.s, p.s * 0.75, p.s * 0.11, 'rgba(255,248,236,0.75)');
  },
  candle(ctx, p, t) {
    rr(ctx, -p.s * 0.42, -p.s * 0.35, p.s * 0.84, p.s * 1.45, p.s * 0.16, p.color);
    if (p.variant) {
      rect(ctx, -p.s * 0.42, p.s * 0.12, p.s * 0.84, p.s * 0.26, p.alt);
      rect(ctx, -p.s * 0.42, p.s * 0.62, p.s * 0.84, p.s * 0.26, p.alt);
    }
    ell(ctx, 0, p.s * 1.14, p.s * 0.72, p.s * 0.18, shade(p.alt, -30));
    const flick = Math.sin(t * 9 + p.x) * p.s * 0.07;
    const g = ctx.createRadialGradient(flick, -p.s * 0.85, 1, flick, -p.s * 0.85, p.s * 1.5);
    g.addColorStop(0, 'rgba(255,214,120,0.55)');
    g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(flick, -p.s * 0.85, p.s * 1.5, 0, TAU); ctx.fill();
    ell(ctx, flick, -p.s * 0.82, p.s * 0.2, p.s * 0.42, '#ffb703');
    ell(ctx, flick, -p.s * 0.72, p.s * 0.1, p.s * 0.24, '#fff3b0');
  },
  ornament(ctx, p, t) {
    const sway = Math.sin(t * 1.9 + p.x * 0.06) * 0.08;
    ctx.rotate(sway);
    line(ctx, 0, -p.s * 1.7, 0, -p.s * 0.95, 'rgba(90,80,110,0.7)', 2.5);
    rr(ctx, -p.s * 0.3, -p.s * 1.12, p.s * 0.6, p.s * 0.3, 3, '#c9a227');
    circ(ctx, 0, 0, p.s * 0.92, p.color);
    if (p.variant) {
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, p.s * 0.92, 0, TAU); ctx.clip();
      for (const fy of [-0.5, 0, 0.5]) rect(ctx, -p.s, fy * p.s - p.s * 0.11, p.s * 2, p.s * 0.22, p.alt);
      ctx.restore();
    } else starShape(ctx, 0, 0, p.s * 0.42, p.alt);
    ell(ctx, -p.s * 0.34, -p.s * 0.4, p.s * 0.2, p.s * 0.32, 'rgba(255,255,255,0.55)', -0.5);
  },
  snowflake(ctx, p, t) {
    ctx.rotate(t * 0.4 + p.x * 0.02);
    ctx.strokeStyle = p.color; ctx.lineWidth = p.s * 0.16; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      line(ctx, 0, 0, Math.cos(a) * p.s, Math.sin(a) * p.s, p.color, p.s * 0.16);
      const mx = Math.cos(a) * p.s * 0.62, my = Math.sin(a) * p.s * 0.62;
      line(ctx, mx, my, mx + Math.cos(a + 0.8) * p.s * 0.36, my + Math.sin(a + 0.8) * p.s * 0.36, p.color, p.s * 0.12);
      line(ctx, mx, my, mx + Math.cos(a - 0.8) * p.s * 0.36, my + Math.sin(a - 0.8) * p.s * 0.36, p.color, p.s * 0.12);
    }
    circ(ctx, 0, 0, p.s * 0.2, p.variant ? p.alt : '#ffffff');
  },
  butterfly(ctx, p, t) {
    const flap = 0.35 + Math.abs(Math.sin(t * 7 + p.x * 0.2)) * 0.65;
    const bob = Math.sin(t * 2.4 + p.x * 0.1) * p.s * 0.16;
    ctx.translate(0, bob);
    for (const side of [-1, 1]) {
      ell(ctx, side * p.s * 0.62 * flap, -p.s * 0.34, p.s * 0.62 * flap, p.s * 0.46, p.color, side * -0.5);
      ell(ctx, side * p.s * 0.5 * flap, p.s * 0.34, p.s * 0.48 * flap, p.s * 0.36, p.alt, side * 0.5);
      if (p.variant) circ(ctx, side * p.s * 0.66 * flap, -p.s * 0.38, p.s * 0.16, '#fff8ec');
    }
    ell(ctx, 0, 0, p.s * 0.17, p.s * 0.62, '#3a2b3f');
    circ(ctx, 0, -p.s * 0.68, p.s * 0.22, '#3a2b3f');
    line(ctx, 0, -p.s * 0.82, -p.s * 0.42, -p.s * 1.2, '#3a2b3f', 3);
    line(ctx, 0, -p.s * 0.82, p.s * 0.42, -p.s * 1.2, '#3a2b3f', 3);
  },
  crab(ctx, p, t) {
    const snap = Math.sin(t * 3 + p.x) * 0.15;
    ctx.strokeStyle = shade(p.color, -35); ctx.lineWidth = p.s * 0.14; ctx.lineCap = 'round';
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(side * p.s * 0.7, p.s * (0.1 + i * 0.22));
      ctx.quadraticCurveTo(side * p.s * 1.3, p.s * (0.05 + i * 0.25), side * p.s * 1.45, p.s * (0.5 + i * 0.28));
      ctx.stroke();
    }
    ell(ctx, 0, 0, p.s * 0.95, p.s * 0.66, p.color);
    for (const side of [-1, 1]) {
      circ(ctx, side * p.s * 1.12, -p.s * (0.62 + snap * side), p.s * 0.42, shade(p.color, 14));
      tri(ctx, side * p.s * 1.12, -p.s * (0.62 + snap * side), side * p.s * 1.62, -p.s * (1.0 + snap * side),
        side * p.s * 1.5, -p.s * (0.42 + snap * side), shade(p.color, 30));
      line(ctx, side * p.s * 0.28, -p.s * 0.5, side * p.s * 0.34, -p.s * 0.88, shade(p.color, -35), p.s * 0.12);
      circ(ctx, side * p.s * 0.36, -p.s * 0.95, p.s * 0.17, '#ffffff');
      circ(ctx, side * p.s * 0.36, -p.s * 0.95, p.s * 0.09, '#26221f');
    }
    if (p.variant) starShape(ctx, 0, p.s * 0.05, p.s * 0.3, p.alt);
  },
  turtle(ctx, p, t) {
    const paddle = Math.sin(t * 2.6 + p.x * 0.1) * 0.3;
    ell(ctx, -p.s * 0.75, p.s * 0.55, p.s * 0.42, p.s * 0.2, p.alt, 0.6 + paddle);
    ell(ctx, p.s * 0.72, p.s * 0.6, p.s * 0.42, p.s * 0.2, p.alt, -0.6 - paddle);
    ell(ctx, 0, 0, p.s * 1.05, p.s * 0.8, p.color);
    ell(ctx, 0, -p.s * 0.08, p.s * 0.72, p.s * 0.54, shade(p.color, 26));
    if (p.variant) {
      circ(ctx, -p.s * 0.35, -p.s * 0.25, p.s * 0.2, shade(p.color, -38));
      circ(ctx, p.s * 0.3, p.s * 0.12, p.s * 0.17, shade(p.color, -38));
      circ(ctx, p.s * 0.05, -p.s * 0.42, p.s * 0.14, shade(p.color, -38));
    }
    circ(ctx, p.s * 1.22, -p.s * 0.28, p.s * 0.36, p.alt);
    circ(ctx, p.s * 1.34, -p.s * 0.38, p.s * 0.08, '#26221f');
  },
  clock(ctx, p, t) {
    circ(ctx, 0, 0, p.s * 1.02, p.alt);
    circ(ctx, 0, 0, p.s * 0.86, '#fff8ec');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      circ(ctx, Math.cos(a) * p.s * 0.7, Math.sin(a) * p.s * 0.7, p.s * (i % 3 ? 0.05 : 0.09), '#3c3f58');
    }
    const hourA = (p.variant ? 4.6 : 10.15) / 12 * TAU - Math.PI / 2;
    const minA = (p.variant ? 0.42 : 0.08) * TAU - Math.PI / 2 + Math.sin(t * 0.5) * 0.01;
    line(ctx, 0, 0, Math.cos(hourA) * p.s * 0.45, Math.sin(hourA) * p.s * 0.45, '#3c3f58', p.s * 0.13);
    line(ctx, 0, 0, Math.cos(minA) * p.s * 0.68, Math.sin(minA) * p.s * 0.68, p.color, p.s * 0.1);
    circ(ctx, 0, 0, p.s * 0.12, p.color);
  },
  telescope(ctx, p) {
    ctx.rotate(-0.5);
    rr(ctx, -p.s * 1.15, -p.s * 0.34, p.s * 2.3, p.s * 0.68, p.s * 0.3, p.color);
    rr(ctx, p.s * 0.72, -p.s * 0.42, p.s * 0.5, p.s * 0.84, p.s * 0.2, p.alt);
    rr(ctx, -p.s * 1.35, -p.s * 0.2, p.s * 0.3, p.s * 0.4, p.s * 0.14, shade(p.color, -45));
    circ(ctx, p.s * 1.22, 0, p.s * 0.3, '#bfe8ff');
    if (p.variant) starShape(ctx, -p.s * 0.2, 0, p.s * 0.24, '#fff8ec');
    ctx.rotate(0.5);
    line(ctx, -p.s * 0.1, p.s * 0.42, -p.s * 0.85, p.s * 1.5, '#6b4630', 6);
    line(ctx, p.s * 0.28, p.s * 0.42, p.s * 0.95, p.s * 1.5, '#6b4630', 6);
    line(ctx, p.s * 0.1, p.s * 0.42, p.s * 0.08, p.s * 1.5, '#8a5a33', 5);
  },
  rocket(ctx, p, t) {
    const bob = Math.sin(t * 2 + p.x) * p.s * 0.08;
    ctx.translate(0, bob);
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.moveTo(-p.s * 0.32, p.s * 0.95);
    ctx.quadraticCurveTo(0, p.s * (1.75 + Math.sin(t * 11) * 0.16), p.s * 0.32, p.s * 0.95);
    ctx.fill();
    ell(ctx, 0, -p.s * 0.1, p.s * 0.58, p.s * 1.12, p.color);
    ctx.fillStyle = p.alt;
    ctx.beginPath(); ctx.ellipse(0, -p.s * 0.1, p.s * 0.58, p.s * 1.12, 0, Math.PI * 1.18, Math.PI * 1.82); ctx.fill();
    tri(ctx, -p.s * 0.5, p.s * 0.45, -p.s * 1.05, p.s * 1.1, -p.s * 0.42, p.s * 1.0, p.alt);
    tri(ctx, p.s * 0.5, p.s * 0.45, p.s * 1.05, p.s * 1.1, p.s * 0.42, p.s * 1.0, p.alt);
    circ(ctx, 0, -p.s * 0.42, p.s * 0.3, '#bfe8ff');
    ctx.strokeStyle = shade(p.color, -50); ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, -p.s * 0.42, p.s * 0.3, 0, TAU); ctx.stroke();
    if (p.variant) starShape(ctx, 0, p.s * 0.42, p.s * 0.26, p.alt);
  },
  camel(ctx, p) {
    ell(ctx, 0, 0, p.s * 1.15, p.s * 0.62, p.color);
    circ(ctx, -p.s * 0.35, -p.s * 0.62, p.s * 0.42, shade(p.color, 10));
    circ(ctx, p.s * 0.3, -p.s * 0.66, p.s * 0.4, shade(p.color, 10));
    rr(ctx, -p.s * 0.42, -p.s * 1.02, p.s * 0.85, p.s * 0.42, p.s * 0.14, p.alt);
    if (p.variant) starShape(ctx, 0, -p.s * 0.82, p.s * 0.18, '#fff8ec');
    ctx.strokeStyle = p.color; ctx.lineWidth = p.s * 0.34; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.s * 0.95, -p.s * 0.25);
    ctx.quadraticCurveTo(p.s * 1.45, -p.s * 0.85, p.s * 1.38, -p.s * 1.35);
    ctx.stroke();
    ell(ctx, p.s * 1.55, -p.s * 1.42, p.s * 0.42, p.s * 0.28, p.color, 0.25);
    circ(ctx, p.s * 1.48, -p.s * 1.52, p.s * 0.08, '#26221f');
    for (const fx of [-0.78, -0.45, 0.55, 0.88]) {
      line(ctx, fx * p.s, p.s * 0.45, fx * p.s, p.s * 1.35, shade(p.color, -18), p.s * 0.2);
      ell(ctx, fx * p.s + p.s * 0.1, p.s * 1.42, p.s * 0.2, p.s * 0.1, shade(p.color, -35));
    }
    line(ctx, -p.s * 1.12, -p.s * 0.2, -p.s * 1.35, p.s * 0.65, shade(p.color, -30), p.s * 0.13);
  },
  cart(ctx, p) {
    rr(ctx, -p.s * 1.2, -p.s * 0.55, p.s * 2.4, p.s * 0.85, 5, p.color);
    for (const fy of [-0.32, -0.02]) rect(ctx, -p.s * 1.2, fy * p.s, p.s * 2.4, p.s * 0.1, shade(p.color, -50));
    line(ctx, p.s * 1.2, -p.s * 0.25, p.s * 1.95, p.s * 0.25, '#6b4630', 6);
    for (const fx of [-0.78, 0.78]) {
      circ(ctx, fx * p.s, p.s * 0.62, p.s * 0.42, '#4a3525');
      circ(ctx, fx * p.s, p.s * 0.62, p.s * 0.16, '#c9a227');
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI;
        line(ctx, fx * p.s - Math.cos(a) * p.s * 0.36, p.s * 0.62 - Math.sin(a) * p.s * 0.36,
          fx * p.s + Math.cos(a) * p.s * 0.36, p.s * 0.62 + Math.sin(a) * p.s * 0.36, '#8a5a33', 3.5);
      }
    }
    if (p.variant) {
      circ(ctx, -p.s * 0.62, -p.s * 0.85, p.s * 0.4, p.alt);
      circ(ctx, p.s * 0.05, -p.s * 0.98, p.s * 0.44, shade(p.alt, 22));
      circ(ctx, p.s * 0.68, -p.s * 0.82, p.s * 0.38, shade(p.alt, -20));
    } else {
      rr(ctx, -p.s * 0.85, -p.s * 1.15, p.s * 1.7, p.s * 0.62, p.s * 0.3, p.alt);
    }
  },
};

export function paintProp(ctx, prop, t) {
  const painter = PROPS[prop.type];
  if (!painter) return;
  ctx.save();
  ctx.translate(prop.x, prop.y);
  if (prop.glow) { // V2 'glow' forgery: unmistakable warm halo
    const pulse = 1 + Math.sin(t * 4 + prop.x) * 0.08;
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, prop.s * 2.1 * pulse);
    g.addColorStop(0, 'rgba(255,225,140,0.85)');
    g.addColorStop(0.55, 'rgba(255,190,80,0.38)');
    g.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, prop.s * 2.1 * pulse, 0, TAU); ctx.fill();
  }
  if (prop.rot) ctx.rotate(prop.rot); // V2 'rotate' forgery
  if (prop.flip) ctx.scale(-1, 1);
  painter(ctx, prop, t);
  if (prop.pattern) { // V2 'pattern' forgery: stripes or polka dots
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, prop.s * 0.92, 0, TAU); ctx.clip();
    ctx.globalAlpha = 0.55;
    if (prop.pattern === 1) {
      ctx.fillStyle = prop.alt;
      for (let i = -3; i <= 3; i++)
        ctx.fillRect(-prop.s, i * prop.s * 0.42 - prop.s * 0.1, prop.s * 2, prop.s * 0.2);
    } else {
      ctx.fillStyle = '#fff8ec';
      for (let ix = -2; ix <= 2; ix++) for (let iy = -2; iy <= 2; iy++) {
        ctx.beginPath();
        ctx.arc(ix * prop.s * 0.44 + (iy % 2 ? prop.s * 0.2 : 0),
          iy * prop.s * 0.44, prop.s * 0.13, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.restore();
  if (prop.extra) { // V2 'count' forgery: a mini twin beside the prop
    ctx.save();
    ctx.translate(prop.x + prop.s * 1.15, prop.y + prop.s * 0.35);
    ctx.scale(0.58, 0.58);
    if (prop.flip) ctx.scale(-1, 1);
    painter(ctx, prop, t);
    ctx.restore();
  }
}

// Foreground dressing + drifting ambient motes, identical in both panels
// (pure function of scene + time), so they add depth but never a clue.
export function paintForeground(ctx, scene, t) {
  ctx.save();
  // corner foliage silhouettes
  ctx.fillStyle = 'rgba(18,12,36,0.20)';
  for (const [cx, cy, flip] of [[0, 0, 1], [PANEL_W, 0, -1], [0, PANEL_H, 1], [PANEL_W, PANEL_H, -1]]) {
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(flip * (0.4 + i * 0.34) + (cy ? Math.PI : 0));
      ctx.beginPath();
      ctx.ellipse(flip * 34, 0, 52 - i * 6, 13, 0.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  // drifting motes / fireflies / snow sparkle
  for (let i = 0; i < 34; i++) {
    const seed = i * 137.5;
    const x = ((seed + t * (9 + (i % 5) * 3)) % (PANEL_W + 40)) - 20;
    const y = 30 + ((seed * 1.7) % (PANEL_H - 60)) + Math.sin(t * 1.3 + i) * 12;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i * 1.7));
    ctx.globalAlpha = (scene.night ? 0.75 : 0.4) * tw;
    ctx.fillStyle = scene.night ? '#ffe9a8' : '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // soft vignette
  const v = ctx.createRadialGradient(300, 270, 240, 300, 270, 460);
  v.addColorStop(0, 'rgba(10,6,26,0)');
  v.addColorStop(1, 'rgba(10,6,26,0.30)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  ctx.restore();
}

// ------------------------------------------------------------- backdrops ---
// Each backdrop paints sky, a far silhouette layer, a mid layer and the
// ground/water the props stand on. `scene` carries the palette; `t` drives
// ambient motion identically in both panels.

function skyGradient(ctx, scene) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  g.addColorStop(0, scene.sky[0]);
  g.addColorStop(0.62, scene.sky[1]);
  g.addColorStop(1, scene.sky[2] || scene.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

function celestial(ctx, scene, t) {
  const [x, y] = scene.sun;
  if (scene.night) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 95);
    g.addColorStop(0, 'rgba(240,244,255,0.5)');
    g.addColorStop(1, 'rgba(240,244,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 95, 0, TAU); ctx.fill();
    circ(ctx, x, y, 34, '#f4f1de');
    circ(ctx, x - 12, y - 8, 7, '#ddd8c4');
    circ(ctx, x + 10, y + 12, 5, '#ddd8c4');
    circ(ctx, x + 16, y - 14, 4, '#e6e1cd');
  } else {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 120);
    g.addColorStop(0, 'rgba(255,224,150,0.75)');
    g.addColorStop(1, 'rgba(255,224,150,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 120, 0, TAU); ctx.fill();
    circ(ctx, x, y, 36, '#ffd166');
    circ(ctx, x, y, 29, '#ffe3a3');
  }
  if (scene.night || scene.dusk) {
    const rng = mulberry32(scene.seed ^ 0x5eed);
    for (let i = 0; i < 70; i++) {
      const sx = rng() * PANEL_W, sy = rng() * 300, r = 0.8 + rng() * 1.8;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.6 + i * 1.7));
      circ(ctx, sx, sy, r, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }
}

function hills(ctx, scene, baseY, amp, color, seedOff) {
  const rng = mulberry32(scene.seed ^ seedOff);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, PANEL_H);
  ctx.lineTo(0, baseY);
  let x = 0;
  while (x < PANEL_W) {
    const w = 90 + rng() * 130;
    ctx.quadraticCurveTo(x + w / 2, baseY - amp * (0.4 + rng()), x + w, baseY + (rng() - 0.5) * amp * 0.4);
    x += w;
  }
  ctx.lineTo(PANEL_W, PANEL_H);
  ctx.closePath();
  ctx.fill();
}

function buildingRow(ctx, scene, baseY, color, seedOff, litRatio, maxH = 190) {
  const rng = mulberry32(scene.seed ^ seedOff);
  let x = -10;
  while (x < PANEL_W + 10) {
    const w = 56 + rng() * 70;
    const h = maxH * (0.45 + rng() * 0.75);
    rect(ctx, x, baseY - h, w, h, color);
    if (rng() < 0.5) tri(ctx, x - 4, baseY - h, x + w + 4, baseY - h, x + w / 2, baseY - h - 26 - rng() * 22, shade(color, -18));
    const cols = Math.max(2, (w / 24) | 0), rows = Math.max(2, (h / 34) | 0);
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const lit = rng() < litRatio;
      rect(ctx, x + 8 + c * ((w - 14) / cols), baseY - h + 12 + r * ((h - 22) / rows), 10, 14,
        lit ? '#ffd98a' : 'rgba(20,24,48,0.45)');
    }
    x += w + 4 + rng() * 14;
  }
}

function water(ctx, scene, topY, color, t) {
  const g = ctx.createLinearGradient(0, topY, 0, PANEL_H);
  g.addColorStop(0, shade(color, 26));
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, topY, PANEL_W, PANEL_H - topY);
  const rng = mulberry32(scene.seed ^ 0x9a7e);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 42; i++) {
    const y = topY + 12 + rng() * (PANEL_H - topY - 24);
    const x = rng() * PANEL_W + Math.sin(t * 1.8 + i * 2.3) * 9;
    const w = 16 + rng() * 42;
    ctx.lineWidth = 2 + rng() * 2;
    ctx.globalAlpha = 0.16 + rng() * 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 4, x + w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // sun/moon glitter path
  const gx = scene.sun[0];
  for (let i = 0; i < 26; i++) {
    const y = topY + 8 + i * ((PANEL_H - topY) / 26);
    const spread = 14 + i * 3.2;
    const x = gx + Math.sin(t * 2.6 + i * 1.9) * spread * 0.5;
    ctx.globalAlpha = 0.34 - i * 0.009;
    ell(ctx, x, y, spread * (0.5 + 0.3 * Math.sin(t * 3 + i)), 2.6,
      scene.night ? '#dfe8ff' : '#ffe3a3');
  }
  ctx.globalAlpha = 1;
}

function ground(ctx, scene, topY, color, speck) {
  const g = ctx.createLinearGradient(0, topY, 0, PANEL_H);
  g.addColorStop(0, shade(color, 18));
  g.addColorStop(1, shade(color, -22));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, topY + 14);
  ctx.quadraticCurveTo(PANEL_W * 0.3, topY - 12, PANEL_W * 0.55, topY + 6);
  ctx.quadraticCurveTo(PANEL_W * 0.8, topY + 20, PANEL_W, topY + 2);
  ctx.lineTo(PANEL_W, PANEL_H);
  ctx.lineTo(0, PANEL_H);
  ctx.closePath();
  ctx.fill();
  const rng = mulberry32(scene.seed ^ 0x9a11);
  for (let i = 0; i < 90; i++) {
    const x = rng() * PANEL_W, y = topY + 16 + rng() * (PANEL_H - topY - 26);
    ctx.globalAlpha = 0.14 + rng() * 0.22;
    ell(ctx, x, y, 3 + rng() * 9, 1.6 + rng() * 2.6, speck);
  }
  ctx.globalAlpha = 1;
}

function stringLights(ctx, scene, yBase, sag, count, t, seedOff) {
  const rng = mulberry32(scene.seed ^ seedOff);
  for (let s = 0; s < count; s++) {
    const y0 = yBase + s * 44;
    ctx.strokeStyle = 'rgba(30,24,48,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, y0);
    ctx.quadraticCurveTo(PANEL_W / 2, y0 + sag * 2, PANEL_W + 8, y0 - 6);
    ctx.stroke();
    const bulbs = 13;
    for (let i = 0; i < bulbs; i++) {
      const u = (i + 0.5) / bulbs;
      const x = -8 + u * (PANEL_W + 16);
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (y0 + sag * 2) + u * u * (y0 - 6);
      const colors = ['#ffd166', '#ff8fab', '#8ecae6', '#b8f1cc', '#ffb703'];
      const c = colors[(i + s * 2) % colors.length];
      const glow = 0.75 + Math.sin(t * 2.4 + i * 1.3 + s) * 0.25;
      ctx.globalAlpha = 0.32 * glow;
      circ(ctx, x, y + 9, 13, c);
      ctx.globalAlpha = 1;
      line(ctx, x, y, x, y + 5, 'rgba(30,24,48,0.7)', 2);
      ell(ctx, x, y + 11, 5.5, 7, c);
    }
    void rng;
  }
}

function pineSilhouettes(ctx, scene, baseY, color, seedOff, scale = 1) {
  const rng = mulberry32(scene.seed ^ seedOff);
  let x = -16;
  while (x < PANEL_W + 16) {
    const h = (70 + rng() * 90) * scale;
    const w = h * 0.42;
    rect(ctx, x + w / 2 - 3, baseY - h * 0.18, 6, h * 0.2, shade(color, -16));
    for (let i = 0; i < 3; i++) {
      const ww = w * (1 - i * 0.24), yy = baseY - h * (0.12 + i * 0.3);
      tri(ctx, x + w / 2 - ww / 2, yy, x + w / 2 + ww / 2, yy, x + w / 2, yy - h * 0.42, color);
    }
    x += w * (0.55 + rng() * 0.5);
  }
}

const BACKDROPS = {
  harbor(ctx, s, t) {
    skyGradient(ctx, s); celestial(ctx, s, t);
    hills(ctx, s, 330, 90, s.far, 0x11);
    buildingRow(ctx, s, 352, s.mid, 0x22, 0.34, 120);
    water(ctx, s, 348, s.ground, t);
    // wooden pier across the lower third
    rect(ctx, 0, 452, PANEL_W, 16, '#7a5236');
    for (let x = 8; x < PANEL_W; x += 46) rect(ctx, x, 468, 10, 54, '#5d3f2a');
    for (let x = 0; x < PANEL_W; x += 34) line(ctx, x, 452, x, 468, 'rgba(60,38,22,0.55)', 2);
  },
  market(ctx, s, t) {
    skyGradient(ctx, s); celestial(ctx, s, t);
    buildingRow(ctx, s, 380, s.far, 0x33, 0.5, 230);
    // stall awnings row
    const rng = mulberry32(s.seed ^ 0x44);
    for (let i = 0; i < 4; i++) {
      const x = i * 152 + 4, cols = [s.accent, '#f4f1de'];
      for (let k = 0; k < 6; k++)
        tri(ctx, x + k * 25, 356, x + (k + 1) * 25, 356, x + k * 25 + 12, 318, cols[k % 2]);
      rect(ctx, x + 6, 356, 138, 10, shade(s.accent, -40));
      void rng;
    }
    ground(ctx, s, 428, s.ground, '#ffffff');
    stringLights(ctx, s, 66, 34, 2, t, 0x55);
  },
  shrine(ctx, s, t) {
    skyGradient(ctx, s); celestial(ctx, s, t);
    hills(ctx, s, 300, 130, s.far, 0x66);
    pineSilhouettes(ctx, s, 396, s.mid, 0x77, 1.15);
    ground(ctx, s, 398, s.ground, '#dff5d2');
    // torii gate, centre back
    const gx = 300;
    rect(ctx, gx - 118, 196, 236, 20, '#c0392b');
    rect(ctx, gx - 96, 246, 192, 14, '#c0392b');
    rect(ctx, gx - 92, 196, 18, 214, '#a93226');
    rect(ctx, gx + 74, 196, 18, 214, '#a93226');
    rect(ctx, gx - 8, 216, 16, 34, '#a93226');
    // stone path
    ctx.fillStyle = 'rgba(230,225,210,0.5)';
    ctx.beginPath();
    ctx.moveTo(268, PANEL_H); ctx.lineTo(332, PANEL_H); ctx.lineTo(314, 410); ctx.lineTo(286, 410);
    ctx.closePath(); ctx.fill();
  },
  observatory(ctx, s, t) {
    skyGradient(ctx, s); celestial(ctx, s, t);
    hills(ctx, s, 360, 80, s.far, 0x88);
    // dome on the hill
    const dx = 448;
    rect(ctx, dx - 66, 300, 132, 96, s.mid);
    ctx.fillStyle = shade(s.mid, 30);
    ctx.beginPath(); ctx.arc(dx, 302, 68, Math.PI, 0); ctx.fill();
    ctx.save();
    ctx.translate(dx, 302); ctx.rotate(-0.62);
    rr(ctx, -8, -118, 30, 92, 12, shade(s.mid, 48));
    ctx.restore();
    rr(ctx, dx - 16, 338, 32, 58, 14, '#2c2f4a');
    circ(ctx, dx - 42, 330, 10, '#ffd98a');
    circ(ctx, dx + 42, 330, 10, '#ffd98a');
    pineSilhouettes(ctx, s, 420, shade(s.mid, -14), 0x99, 0.9);
    ground(ctx, s, 404, s.ground, '#cfe8c0');
  },
  bakery(ctx, s, t) {
    skyGradient(ctx, s);
    // interior wall with shelves
    rect(ctx, 0, 0, PANEL_W, 400, s.sky[1]);
    const rng = mulberry32(s.seed ^ 0xaa);
    for (let row = 0; row < 3; row++) {
      const y = 96 + row * 104;
      rect(ctx, 26, y + 44, PANEL_W - 52, 12, '#8a5a33');
      let x = 44;
      while (x < PANEL_W - 80) {
        const w = 30 + rng() * 34;
        const cols = ['#e9c46a', '#f4a261', '#e76f51', '#f6e3c5', '#c97b4a'];
        ell(ctx, x + w / 2, y + 30, w / 2, 17 + rng() * 8, cols[(rng() * cols.length) | 0]);
        line(ctx, x + w * 0.3, y + 18, x + w * 0.45, y + 30, 'rgba(120,72,30,0.6)', 3);
        line(ctx, x + w * 0.55, y + 16, x + w * 0.7, y + 28, 'rgba(120,72,30,0.6)', 3);
        x += w + 16 + rng() * 22;
      }
    }
    // arched window with morning light
    ctx.fillStyle = '#ffe9bd';
    ctx.beginPath();
    ctx.moveTo(452, 210); ctx.lineTo(452, 96);
    ctx.arc(512, 96, 60, Math.PI, 0);
    ctx.lineTo(572, 210); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 8; ctx.stroke();
    line(ctx, 512, 40, 512, 210, '#8a5a33', 6);
    line(ctx, 452, 140, 572, 140, '#8a5a33', 6);
    circ(ctx, 540, 84, 17, '#ffd166');
    // counter
    rect(ctx, 0, 412, PANEL_W, 128, s.ground);
    rect(ctx, 0, 412, PANEL_W, 18, shade(s.ground, 34));
    for (let x = 20; x < PANEL_W; x += 74) rect(ctx, x, 446, 48, 74, shade(s.ground, -26));
    void t;
  },
  koi(ctx, s, t) {
    skyGradient(ctx, s); celestial(ctx, s, t);
    hills(ctx, s, 250, 90, s.far, 0xbb);
    pineSilhouettes(ctx, s, 300, s.mid, 0xcc, 0.95);
    water(ctx, s, 292, s.ground, t);
    // stepping stones + lily pads (static, same both panels)
    const rng = mulberry32(s.seed ^ 0xdd);
    for (let i = 0; i < 9; i++) {
      const x = 40 + rng() * 520, y = 330 + rng() * 180;
      ell(ctx, x, y, 26 + rng() * 22, 12 + rng() * 7, i % 3 ? '#7fae6d' : '#9aa5a1');
      if (i % 3 === 0) circ(ctx, x + 10, y - 6, 6, '#ff8fab');
    }
    // little red bridge
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(300, 372, 150, Math.PI * 1.14, Math.PI * 1.86); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(300, 352, 150, Math.PI * 1.16, Math.PI * 1.84); ctx.stroke();
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * (1.16 + i * 0.113);
      line(ctx, 300 + Math.cos(a) * 150, 372 + Math.sin(a) * 150,
        300 + Math.cos(a) * 150, 352 + Math.sin(a) * 150, '#a93226', 5);
    }
  },
  lighthouse(ctx, s, t) {
    skyGradient(ctx, s); celestial(ctx, s, t);
    hills(ctx, s, 340, 70, s.far, 0xee);
    water(ctx, s, 356, s.ground, t);
    // rocky point + lighthouse
    ctx.fillStyle = '#5b5f77';
    ctx.beginPath();
    ctx.moveTo(356, PANEL_H); ctx.lineTo(420, 392); ctx.lineTo(520, 372);
    ctx.lineTo(PANEL_W, 430); ctx.lineTo(PANEL_W, PANEL_H); ctx.closePath(); ctx.fill();
    const lx = 492;
    for (let i = 0; i < 5; i++) {
      const y = 372 - i * 52, w = 44 - i * 4;
      ctx.fillStyle = i % 2 ? '#e63946' : '#f6f1e7';
      ctx.beginPath();
      ctx.moveTo(lx - w, y); ctx.lineTo(lx + w, y);
      ctx.lineTo(lx + w - 4, y - 52); ctx.lineTo(lx - w + 4, y - 52);
      ctx.closePath(); ctx.fill();
    }
    rr(ctx, lx - 26, 372 - 5 * 52 - 34, 52, 36, 5, '#2c2f4a');
    circ(ctx, lx, 372 - 5 * 52 - 16, 13, '#ffe3a3');
    tri(ctx, lx - 34, 372 - 5 * 52 - 32, lx + 34, 372 - 5 * 52 - 32, lx, 372 - 5 * 52 - 66, '#2c2f4a');
    // sweeping beam (identical phase in both panels)
    const beamA = Math.sin(t * 0.55) * 0.5 + 2.75;
    const grad = ctx.createRadialGradient(lx, 96, 8, lx, 96, 430);
    grad.addColorStop(0, 'rgba(255,227,163,0.4)');
    grad.addColorStop(1, 'rgba(255,227,163,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(lx, 96);
    ctx.arc(lx, 96, 430, beamA - 0.13, beamA + 0.13);
    ctx.closePath(); ctx.fill();
  },
  festival(ctx, s, t) {
    skyGradient(ctx, s); celestial(ctx, s, t);
    buildingRow(ctx, s, 396, s.far, 0x12, 0.72, 210);
    ground(ctx, s, 404, s.ground, '#ffe9c9');
    stringLights(ctx, s, 54, 40, 3, t, 0x34);
    // ferris wheel silhouette
    const fx = 486, fy = 252, fr = 104;
    ctx.strokeStyle = 'rgba(38,34,72,0.85)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(fx, fy, fr, 0, TAU); ctx.stroke();
    line(ctx, fx, fy, fx - 62, 410, 'rgba(38,34,72,0.85)', 7);
    line(ctx, fx, fy, fx + 62, 410, 'rgba(38,34,72,0.85)', 7);
    const cabCols = ['#ff8fab', '#ffd166', '#8ecae6', '#b8f1cc'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + t * 0.12;
      const x = fx + Math.cos(a) * fr, y = fy + Math.sin(a) * fr;
      line(ctx, fx, fy, x, y, 'rgba(38,34,72,0.6)', 3.5);
      rr(ctx, x - 13, y - 2, 26, 22, 7, cabCols[i % 4]);
      circ(ctx, x, y - 6, 4, '#ffe3a3');
    }
    circ(ctx, fx, fy, 11, '#ffd166');
  },
  desert(ctx, s, t) {
    skyGradient(ctx, s); celestial(ctx, s, t);
    hills(ctx, s, 330, 60, s.far, 0x56);
    hills(ctx, s, 420, 70, s.mid, 0x78);
    ground(ctx, s, 440, s.ground, '#fff3d6');
    // oasis pool
    ell(ctx, 128, 492, 104, 26, '#3a9bc2');
    ell(ctx, 128, 488, 88, 19, '#57b8d9');
    for (let i = 0; i < 5; i++) {
      const x = 70 + i * 26 + Math.sin(t * 2 + i) * 5;
      ctx.globalAlpha = 0.5;
      ell(ctx, x, 486 + (i % 3) * 7, 14, 2.4, '#e8fbff');
    }
    ctx.globalAlpha = 1;
    // palm silhouettes
    for (const [px, ph] of [[64, 150], [212, 118]]) {
      ctx.strokeStyle = '#7a5236'; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, 500);
      ctx.quadraticCurveTo(px + 14, 500 - ph * 0.6, px + 34, 500 - ph);
      ctx.stroke();
      ctx.strokeStyle = '#3f8f4f'; ctx.lineWidth = 7;
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (0.05 + i * 0.18);
        const sway = Math.sin(t * 1.6 + i) * 4;
        ctx.beginPath();
        ctx.moveTo(px + 34, 500 - ph);
        ctx.quadraticCurveTo(px + 34 + Math.cos(a) * 52, 500 - ph - Math.sin(a) * 40 - 12,
          px + 34 + Math.cos(a) * 84, 500 - ph - Math.sin(a) * 34 + 26 + sway);
        ctx.stroke();
      }
    }
  },
  snow(ctx, s, t) {
    skyGradient(ctx, s); celestial(ctx, s, t);
    hills(ctx, s, 320, 110, s.far, 0x9a);
    pineSilhouettes(ctx, s, 408, s.mid, 0xbc, 1.05);
    ground(ctx, s, 402, s.ground, '#ffffff');
    // falling snow, identical in both panels
    const rng = mulberry32(s.seed ^ 0xde);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 80; i++) {
      const x0 = rng() * PANEL_W, y0 = rng() * PANEL_H, r = 1.4 + rng() * 2.6;
      const y = (y0 + t * (26 + r * 9)) % PANEL_H;
      const x = x0 + Math.sin(t * 1.4 + i * 2.1) * 12;
      ctx.globalAlpha = 0.5 + r * 0.14;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
  reef(ctx, s, t) {
    const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
    g.addColorStop(0, s.sky[0]); g.addColorStop(0.55, s.sky[1]); g.addColorStop(1, s.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, PANEL_W, PANEL_H);
    // god rays
    for (let i = 0; i < 5; i++) {
      const x = 60 + i * 120 + Math.sin(t * 0.5 + i * 1.8) * 18;
      ctx.fillStyle = 'rgba(210,245,255,0.13)';
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 44, 0); ctx.lineTo(x + 130, PANEL_H); ctx.lineTo(x + 30, PANEL_H);
      ctx.closePath(); ctx.fill();
    }
    hills(ctx, s, 470, 60, s.far, 0xf0);
    ground(ctx, s, 462, s.ground, '#fff6dd');
    // bubbles
    const rng = mulberry32(s.seed ^ 0x1234);
    ctx.strokeStyle = 'rgba(230,250,255,0.75)';
    for (let i = 0; i < 34; i++) {
      const x0 = rng() * PANEL_W, y0 = rng() * PANEL_H, r = 2 + rng() * 5;
      const y = PANEL_H - ((y0 + t * (18 + r * 6)) % PANEL_H);
      const x = x0 + Math.sin(t * 2 + i * 1.6) * 7;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.35 + r * 0.08;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
  clocktower(ctx, s, t) {
    skyGradient(ctx, s); celestial(ctx, s, t);
    buildingRow(ctx, s, 420, s.far, 0x2468, 0.55, 200);
    // the tower
    const tx = 300;
    rect(ctx, tx - 52, 150, 104, 272, s.mid);
    rect(ctx, tx - 62, 138, 124, 18, shade(s.mid, -26));
    tri(ctx, tx - 62, 138, tx + 62, 138, tx, 52, shade(s.mid, -44));
    line(ctx, tx, 52, tx, 26, shade(s.mid, -44), 5);
    circ(ctx, tx, 22, 7, '#ffd166');
    circ(ctx, tx, 216, 44, '#f6f1e7');
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(tx, 216, 44, 0, TAU); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      circ(ctx, tx + Math.cos(a) * 34, 216 + Math.sin(a) * 34, i % 3 ? 2.4 : 4, '#3c3f58');
    }
    line(ctx, tx, 216, tx + 20, 196, '#3c3f58', 7);
    line(ctx, tx, 216, tx - 8, 188, '#3c3f58', 5);
    circ(ctx, tx, 216, 6, '#c0392b');
    rr(ctx, tx - 20, 352, 40, 70, 18, '#2c2f4a');
    rr(ctx, tx - 34, 292, 24, 36, 10, '#ffd98a');
    rr(ctx, tx + 10, 292, 24, 36, 10, '#ffd98a');
    ground(ctx, s, 420, s.ground, '#e8ddc8');
    // plaza paving arcs
    ctx.strokeStyle = 'rgba(90,70,90,0.35)';
    for (let i = 1; i <= 4; i++) {
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(300, 560, i * 95, i * 30, 0, Math.PI, TAU); ctx.stroke();
    }
  },
};

export function paintBackdrop(ctx, scene, t) {
  (BACKDROPS[scene.kind] || BACKDROPS.harbor)(ctx, scene, t);
}

// A soft inner frame so each panel reads as a picture, not a crop.
export function paintPanelFrame(ctx, glowAmt) {
  ctx.strokeStyle = 'rgba(24,16,44,0.85)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, PANEL_W - 6, PANEL_H - 6);
  ctx.strokeStyle = glowAmt > 0
    ? `rgba(255,209,102,${0.25 + glowAmt * 0.65})`
    : 'rgba(255,248,236,0.35)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(8, 8, PANEL_W - 16, PANEL_H - 16);
}
