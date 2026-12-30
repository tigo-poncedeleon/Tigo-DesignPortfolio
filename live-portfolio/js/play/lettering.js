// play/lettering.js — the words on Play's cards, in clay.
//
// The same rolled letters the games speak in (clay-type.js), shot once in the
// studio with nothing behind them but the shadow they throw, and laid on the
// tiles by the stylesheet over the words themselves, which stay where they
// are, unseen, for whoever is being read to.
//
//   the names    fat coils in one colour, set by hand, a little uneven; and
//                in each one letter is the game: Pong's O is its ball,
//                Snake's S is the snake, and the dot of Bird's i is the bird
//   whose it was a thin coil, in the tile's own clay gone deep
//   Play         small dark letters after a red clay arrow
//   the figures  for the score, fat like the names
//   2D           for the switch's tray
//
// The names come as eight poses, a twelfth of a second each, one under the
// other: pointed at, the letters of a name hop up one after another
// (css/play.css, clay-hop).
//
// Sizes are in the set's units, a hundred frame pixels each, as everywhere.

import { CLAY, TWOS } from './clay.js';
import { Piece, Coil, KIND, ball, slab, through, norm, theStudio } from './clay-kit.js';
import { words } from './clay-type.js';
import { lump } from './clay-cast.js';

export const POSES = 8;
const INKS = {
  pong: { name: CLAY.tomato, meta: '#5d52c4', shade: '#4a3f9e' },
  snake: { name: CLAY.cobalt, meta: '#23885c', shade: '#1b6b48' },
  flappy: { name: CLAY.tomato, meta: '#21779f', shade: '#1c6284' },
};
const NAMES = { pong: 'PONG', snake: 'SNAKE', flappy: 'FLAPPY BIRD' };
const METAS = { pong: 'ATARI, 1972', snake: 'NOKIA, 1997', flappy: 'DOTGEARS, 2013' };
const FACE = { size: 0.32, fat: 0.056, slim: 0.68 };

// A sheet to stand letters on, seen square and from far off.
class Sheet {
  constructor(w, h, shade, dark = 0.52) {
    this.w = w; this.h = h;
    this.eye = [0, 0, 40]; this.front = 0; this.back = -1;
    this.snug = 0.22; this.soft = 0.0052;
    this.standins = []; this.still = false;
    this.root = new Piece();
    this.root.add(new Piece(slab(w * 1.2, h * 1.4, 0.02, 0.005, { k: 1 }), { kind: KIND.fallen, colour: shade, wax: dark, lump: 0 })).put(0, 0, -0.045);
  }
}

// Letters from the left edge, each with somewhere to stand and a way of its own.
function set(sheet, text, colour, { size, fat, slim, gap = -0.05, space = 0.30, left = 0.09, wax = 1.25, rough = 1 }) {
  const all = words(text, size, fat, { gap, slim, space });
  const from = Math.min(...all.map((l) => l.at[0] - l.width / 2));
  return all.map((l, k) => {
    const p = new Piece(l.shape, { colour, lump: 0.003, wax, deep: 0.75 });
    const lean = Math.sin(k * 4.7 + text.length) * 0.07 * rough, up = Math.sin(k * 2.9 + 1) * 0.014 * rough;
    p.home = [l.at[0] - from - sheet.w / 2 + left, up, k % 2 ? 0.012 : 0];
    p.lean = lean; p.ch = l.ch; p.wide = l.width;
    p.at = [...p.home]; p.turn[2] = lean;
    sheet.root.add(p);
    return p;
  });
}

const eyes = (into, r, spread, at, lid) => [-1, 1].map((s) => {
  const e = into.add(new Piece(ball(1, 20), { colour: '#fffdf6', second: lid, kind: KIND.eye, marks: [0.72, 1.4, 0, 0], wax: 2.2, lump: 0, gaze: [0.25, 0.1, 1] }));
  e.put(at[0] + s * spread, at[1], at[2]); e.size = [r, r, r];
  return e;
});

// ---- the letter that is the game ----
// Each takes the piece it stands in for, and gives back how it acts, by pose.
const STARS = {
  pong(sheet, letters) {
    const o = letters[1], r = 0.158;
    o.shape = null;
    const it = o.add(new Piece(ball(1, 40), { colour: CLAY.yolk, second: CLAY.cream, kind: KIND.seamed, lump: 0.003, wax: 1.3 }));
    it.size = [r, r, r]; it.turn = [0.5, -0.5, 0.4]; it.at = [0, -0.012, 0.03];
    return (k) => { it.turn = [0.5 + k * 0.7, -0.5, 0.4]; };
  },
  snake(sheet, letters) {
    const s = letters[0], w = 0.115, h = 0.165;
    s.shape = null;
    const line = through([[0.92, 0.62], [0.1, 1.02], [-0.92, 0.66], [-0.6, 0.12], [0.55, -0.12], [0.86, -0.66], [-0.1, -1.02], [-1.15, -0.62]].map(([x, y]) => [x * w, y * h, 0]), 44);
    const coil = new Coil(44, { around: 14, up: [0, 0, 1] });
    coil.lay(line, (t) => 0.056 * (t < 0.72 ? 1 : 1 - 0.72 * ((t - 0.72) / 0.28)) * (0.94 + 0.06 * Math.cos(t * 9)));
    s.add(new Piece(coil, { colour: CLAY.grass, second: CLAY.yolk, kind: KIND.ringed, marks: [0.105, 0.019, 0, 0.3], lump: 0.002, wax: 1.3, deep: 0.6 }));
    const head = s.add(new Piece()).put(w * 0.74, h * 0.56, 0.035);
    head.add(new Piece(lump(0.082, 0.068, 0.066), { colour: CLAY.grass, lump: 0.003, wax: 1.3, deep: 0.6 }));
    const look = eyes(head, 0.034, 0.034, [0.008, 0.050, 0.044], CLAY.grass);
    const tongue = new Coil(8, { around: 8 }).lay(through([[0.06, -0.018, 0.03], [0.105, -0.026, 0.035], [0.135, -0.012, 0.035]], 8), 0.0095);
    const t = head.add(new Piece(tongue, { colour: CLAY.tomato, lump: 0, deep: 0.3 }));
    return (k) => {
      t.hidden = !(k % 4 < 2);
      head.turn[2] = 0.10 * Math.sin(k * 1.57);
      for (const e of look) e.look.marks = [0.72, k === 5 ? -1.2 : 1.3, 0, 0];
    };
  },
  flappy(sheet, letters) {
    // the i, short, with a bird over it
    const i = letters.find((l) => l.ch === 'I');
    i.size[1] = 0.60; i.home[1] -= 0.072;
    const bird = sheet.root.add(new Piece());
    const home = [i.home[0], 0.128, 0.03];
    bird.add(new Piece(lump(0.074, 0.062, 0.058), { colour: CLAY.yolk, lump: 0.003, wax: 1.3, deep: 0.6 }));
    const beak = bird.add(new Piece(lump(0.036, 0.018, 0.026), { colour: CLAY.orange, lump: 0.001 })); beak.put(0.074, -0.010, 0.016);
    const eye = bird.add(new Piece(ball(1, 20), { colour: '#fffdf6', kind: KIND.eye, marks: [0.75, 2, 0, 0], gaze: [0.45, 0, 1], wax: 2.2, lump: 0 })); eye.put(0.032, 0.022, 0.042); eye.size = [0.029, 0.029, 0.026];
    const wing = bird.add(new Piece(lump(0.040, 0.024, 0.016), { colour: CLAY.cream, lump: 0.002 })); wing.put(-0.034, -0.004, 0.056);
    return (k, hop) => {
      const flap = [0.35, -0.5, 0.35, -0.5, 0.35, -0.5, 0.35, 0][k];
      wing.turn[2] = -0.25 + flap; wing.at[1] = -0.004 - flap * 0.02;
      bird.at = [home[0], home[1] + hop * 0.6 + 0.012 * Math.sin(k * 1.57), home[2]];
      bird.turn[2] = 0.06 + hop * 0.8;
    };
  },
};

// how high a letter is off the tile in a pose, one after the other
const hop = (k, n, count) => { const t = (k - 0.4 - (n / count) * 3.6) / 3; return t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0; };

function name(id) {
  const sheet = new Sheet(id === 'flappy' ? 2.5 : 1.5, 0.62, INKS[id].shade);
  // the long one is set closer, to end where the Play pill begins
  const letters = set(sheet, NAMES[id], INKS[id].name, id === 'flappy' ? { ...FACE, slim: 0.60, gap: -0.16, space: 0.2 } : FACE);
  if (id === 'snake') letters.forEach((l, n) => { if (n) l.home[0] += 0.035; });
  const star = STARS[id](sheet, letters);
  const act = (k) => {
    letters.forEach((l, n) => {
      const up = hop(k, n, letters.length), land = hop(k - 2.6, n, letters.length) * 0.5;
      l.at = [l.home[0], l.home[1] + up * 0.075, l.home[2] + up * 0.05];
      l.turn[2] = l.lean * (1 - up * 2.2);
      l.size[0] = 1 - up * 0.05 + land * 0.10;
      if (l.ch !== 'I' || id !== 'flappy') l.size[1] = 1 + up * 0.07 - land * 0.12;
    });
    const n = letters.findIndex((l) => l.ch === 'I');
    star(k, id === 'flappy' ? hop(k, n, letters.length) * 0.075 : 0);
  };
  return { sheet, frames: POSES, act };
}

function meta(id) {
  const sheet = new Sheet(1.9, 0.30, INKS[id].shade, 0.34);
  set(sheet, METAS[id], INKS[id].meta, { size: 0.128, fat: 0.0158, slim: 0.80, gap: 0.75, space: 0.42, left: 0.05, rough: 0.5, wax: 0.9 });
  return { sheet, frames: 1 };
}

// A pat of clay with three round corners, pointing right.
function pointer(r, h) {
  const at = (u, v) => {
    const a = u * Math.PI * 2, t = v * Math.PI;
    const k = r * [60, 180, 300].reduce((sum, d) => sum + Math.max(0, Math.cos(a - (d * Math.PI) / 180)) ** 6, 0) ** (-1 / 6) * Math.max(0, Math.sin(t)) ** 0.7;
    return [k * Math.cos(a), k * Math.sin(a), -h * Math.cos(t)];
  };
  const U = 40, V = 18, p = [], n = [], i = [];
  for (let v = 0; v <= V; v++) for (let u = 0; u <= U; u++) {
    const e = 1e-3, V0 = Math.min(1 - 2 * e, Math.max(2 * e, v / V)), A = at(u / U - e, V0), B = at(u / U + e, V0), C = at(u / U, V0 - e), D = at(u / U, V0 + e);
    const x = B.map((q, k) => q - A[k]), y = D.map((q, k) => q - C[k]);
    p.push(...at(u / U, v / V));
    n.push(...(v % V ? norm([x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]) : [0, 0, v ? 1 : -1]));
    if (v < V && u < U) { const q = v * (U + 1) + u; i.push(q, q + 1, q + U + 1, q + 1, q + U + 2, q + U + 1); }
  }
  return { p: new Float32Array(p), n: new Float32Array(n), i: new Uint16Array(i) };
}

function play() {
  const sheet = new Sheet(0.86, 0.36, '#8a6a45', 0.36);
  sheet.root.add(new Piece(pointer(0.044, 0.040), { colour: CLAY.tomato, lump: 0.002, wax: 1.2 })).put(-0.330, 0, 0.004);
  set(sheet, 'PLAY', '#4b4046', { size: 0.142, fat: 0.0225, slim: 0.86, gap: 0.42, left: 0.21, rough: 0.7 });
  return { sheet, frames: 1 };
}

const CELL = 0.32;
function figures(id) {
  const sheet = new Sheet(CELL * 10, 0.5, INKS[id].shade);
  for (let n = 0; n < 10; n++) {
    const [l] = words(String(n), 0.29, 0.050, { slim: 0.74 });
    const p = sheet.root.add(new Piece(l.shape, { colour: INKS[id].name, lump: 0.003, wax: 1.25, deep: 0.75 }));
    p.put((n - 4.5) * CELL, 0, 0); p.turn[2] = Math.sin(n * 3.1) * 0.05;
  }
  return { sheet, frames: 1 };
}

function two() {
  const sheet = new Sheet(0.60, 0.44, '#8f4a16', 0.42);
  set(sheet, '2D', CLAY.cobalt, { size: 0.185, fat: 0.034, slim: 0.86, gap: 0.12, left: 0.125 });
  return { sheet, frames: 1 };
}

export const SIGNS = {
  'word-pong': () => name('pong'), 'word-snake': () => name('snake'), 'word-flappy': () => name('flappy'),
  'meta-pong': () => meta('pong'), 'meta-snake': () => meta('snake'), 'meta-flappy': () => meta('flappy'),
  'figures-pong': () => figures('pong'), 'figures-snake': () => figures('snake'), 'figures-flappy': () => figures('flappy'),
  'word-play': play, 'word-2d': two,
};

let made = null;
// Shoot them all, and hand them to the stylesheet as custom properties on
// `el`, the way slab.js does. It too can be asked again if it could not.
export function dressWords(el, scale) {
  return (made ||= (async () => {
    const studio = theStudio(), shots = [];
    for (const [key, make] of Object.entries(SIGNS)) {
      const { sheet, frames, act } = make();
      const bw = Math.round(sheet.w * 100 * scale), bh = Math.round(sheet.h * 100 * scale);
      const c = Object.assign(document.createElement('canvas'), { width: bw, height: bh * frames });
      const ctx = c.getContext('2d');
      for (let k = 0; k < frames; k++) {
        act?.(k);
        if (!studio.shoot(sheet, bw, bh, k / TWOS)) return false;
        ctx.drawImage(studio.canvas, 0, 0, bw, bh, 0, k * bh, bw, bh);
      }
      shots.push(new Promise((done) => c.toBlob((b) => done([key, URL.createObjectURL(b)]))));
      await new Promise((r) => setTimeout(r));
    }
    const all = await Promise.all(shots);
    await Promise.all(all.map(([, url]) => Object.assign(new Image(), { src: url }).decode().catch(() => {})));
    for (const [key, url] of all) el.style.setProperty(`--clay-${key}`, `url("${url}")`);
    return true;
  })().catch((e) => { console.warn(e); return false; }).then((could) => { if (!could) made = null; return could; }));
}
