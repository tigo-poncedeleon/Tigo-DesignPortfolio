// play/clay-type.js — letters and numerals rolled out of clay coils.
//
// Each is a few strokes on a 4 by 6 board, y up, and each stroke is one coil
// (clay-kit.js): where strokes meet, one is simply pressed onto the other, as
// you would do it. `~` strokes run smoothly through their points; the rest
// are straight from point to point.

import { Coil, through, together } from './clay-kit.js';

const O = ['~o', [2, 6], [3.6, 5], [4, 3], [3.6, 1], [2, 0], [0.4, 1], [0, 3], [0.4, 5]];
const GLYPHS = {
  A: [['', [0, 0], [2, 6]], ['', [2, 6], [4, 0]], ['', [0.8, 2], [3.2, 2]]],
  B: [['', [0, 0], [0, 6]], ['~', [0, 6], [2.4, 5.8], [3.2, 4.6], [2.3, 3.4], [0, 3.2]], ['~', [0, 3.2], [2.8, 3], [3.8, 1.6], [2.8, 0.2], [0, 0]]],
  C: [['~', [3.8, 5], [2.4, 6], [0.7, 5.2], [0, 3], [0.7, 0.8], [2.4, 0], [3.8, 1]]],
  D: [['', [0, 0], [0, 6]], ['~', [0, 6], [2.6, 5.5], [3.9, 3], [2.6, 0.5], [0, 0]]],
  E: [['', [0, 0], [0, 6]], ['', [0, 6], [3.4, 6]], ['', [0, 3.1], [2.8, 3.1]], ['', [0, 0], [3.4, 0]]],
  F: [['', [0, 0], [0, 6]], ['', [0, 6], [3.4, 6]], ['', [0, 3.1], [2.7, 3.1]]],
  G: [['~', [3.8, 5], [2.3, 6], [0.6, 5.1], [0, 3], [0.6, 0.8], [2.2, 0], [3.7, 0.9], [3.9, 2.7]], ['', [3.9, 2.7], [2.4, 2.7]]],
  H: [['', [0, 0], [0, 6]], ['', [4, 0], [4, 6]], ['', [0, 3], [4, 3]]],
  I: [['', [0.6, 0], [0.6, 6]]],
  J: [['~', [3.2, 6], [3.2, 2], [2.4, 0.3], [1, 0.1], [0, 1.3]]],
  K: [['', [0, 0], [0, 6]], ['', [3.6, 6], [0.2, 2.6]], ['', [1.2, 3.6], [3.8, 0]]],
  L: [['', [0, 6], [0, 0]], ['', [0, 0], [3.3, 0]]],
  M: [['', [0, 0], [0.3, 6]], ['', [0.3, 6], [2.5, 1.8]], ['', [2.5, 1.8], [4.7, 6]], ['', [4.7, 6], [5, 0]]],
  N: [['', [0, 0], [0, 6]], ['', [0, 6], [4, 0]], ['', [4, 0], [4, 6]]],
  O: [O],
  P: [['', [0, 0], [0, 6]], ['~', [0, 6], [2.6, 5.9], [3.7, 4.4], [2.6, 2.9], [0, 2.7]]],
  R: [['', [0, 0], [0, 6]], ['~', [0, 6], [2.6, 5.9], [3.6, 4.5], [2.6, 3.1], [0, 2.9]], ['', [1.7, 2.9], [3.8, 0]]],
  S: [['~', [3.6, 5.1], [2.2, 6], [0.5, 5.2], [0.8, 3.7], [2.2, 3], [3.6, 2.1], [3.5, 0.7], [1.9, 0], [0.2, 0.9]]],
  T: [['', [0, 6], [4, 6]], ['', [2, 6], [2, 0]]],
  U: [['~', [0, 6], [0, 3.6], [0.2, 1.3], [2, 0], [3.8, 1.3], [4, 3.6], [4, 6]]],
  V: [['', [0, 6], [2, 0]], ['', [2, 0], [4, 6]]],
  W: [['', [0, 6], [1.3, 0]], ['', [1.3, 0], [2.8, 4.4]], ['', [2.8, 4.4], [4.3, 0]], ['', [4.3, 0], [5.6, 6]]],
  Y: [['', [0, 6], [2, 3]], ['', [4, 6], [2, 3]], ['', [2, 3], [2, 0]]],
  0: [O],
  1: [['', [0.5, 4.5], [2.2, 6]], ['', [2.2, 6], [2.2, 0]]],
  2: [['~', [0.2, 4.6], [1, 5.8], [2.4, 6], [3.7, 5], [3.4, 3.4], [1.8, 1.7], [0.2, 0]], ['', [0.2, 0], [3.9, 0]]],
  3: [['~', [0.3, 5.2], [1.7, 6], [3.4, 5.3], [3.4, 3.8], [1.7, 3.2]], ['~', [1.7, 3.2], [3.6, 2.7], [3.8, 1], [2, 0], [0.2, 0.8]]],
  4: [['', [2.9, 0], [2.9, 6]], ['', [2.9, 6], [0, 1.9]], ['', [0, 1.9], [4, 1.9]]],
  5: [['', [3.5, 6], [0.7, 6]], ['', [0.7, 6], [0.4, 3.3]], ['~', [0.4, 3.3], [2.2, 3.8], [3.8, 2.6], [3.4, 0.7], [1.8, 0], [0.1, 0.7]]],
  6: [['~', [3.3, 5.6], [1.6, 5.2], [0.3, 3.3], [0.2, 1.4], [1.7, 0], [3.5, 0.6], [3.7, 2.2], [2.2, 3.4], [0.4, 2.4]]],
  7: [['', [0.1, 6], [3.8, 6]], ['~', [3.8, 6], [2.4, 3.2], [1.5, 0]]],
  8: [['~o', [2, 6], [3.2, 5.5], [3.5, 4.6], [3.1, 3.7], [2, 3.2], [0.9, 3.7], [0.5, 4.6], [0.8, 5.5]], ['~o', [2, 3.2], [3.3, 2.7], [3.8, 1.6], [3.3, 0.5], [2, 0], [0.7, 0.5], [0.2, 1.6], [0.7, 2.7]]],
  9: [['~', [3.6, 3.7], [2, 2.6], [0.3, 3.8], [0.5, 5.4], [2.2, 6], [3.7, 4.8], [3.5, 2.4], [2, 0]]],
  ',': [['~', [0.6, 0.5], [0.6, -0.4], [0.1, -1.1]]],
};
const width = (ch) => Math.max(...GLYPHS[ch].flatMap((s) => s.slice(1).map((p) => p[0])));

// The strokes of a letter as plain lines, for drawing it flat.
export const strokes = (ch) => GLYPHS[ch].map(([how, ...pts]) => (how ? through(pts, 40, how === '~o') : pts));

// A letter as one shape, `size` tall, its middle at nought. `fat` is the
// coil, and `slim` how wide it is set against its height.
const cut = new Map();
export function letter(ch, size, fat, slim = 1) {
  const key = `${ch}/${size}/${fat}/${slim}`;
  if (cut.has(key)) return cut.get(key);
  const k = size / 6, w = width(ch) * slim;
  const shape = together(GLYPHS[ch].map(([how, ...pts], n) => {
    const at = pts.map(([x, y]) => [(x * slim - w / 2) * k, (y - 3) * k, n * fat * 0.12]);
    const count = how ? 26 : 7;
    const coil = new Coil(count, { closed: how === '~o', around: 14 });
    // straight coils belly a little in the middle, as rolled ones do
    return coil.lay(through(at, count, how === '~o'), how ? fat : (t) => fat * (0.96 + 0.07 * Math.sin(t * Math.PI)));
  }));
  const made = { shape, width: w * k + 2 * fat };
  cut.set(key, made);
  return made;
}

// Where each letter of some words stands, in one or more lines, centred.
export function words(text, size, fat, { lead = 1.55, gap = 0.5, slim = 1, space = 0.42 } = {}) {
  const lines = text.toUpperCase().split('\n');
  return lines.flatMap((line, row) => {
    const set = [...line].map((ch) => (ch === ' ' ? { space: size * space } : { ch, ...letter(ch, size, fat, slim) }));
    const total = set.reduce((n, s) => n + (s.space ?? s.width + gap * fat), 0) - gap * fat;
    let x = -total / 2;
    return set.flatMap((s) => {
      if (s.space) { x += s.space; return []; }
      const at = [x + s.width / 2, ((lines.length - 1) / 2 - row) * size * lead, 0];
      x += s.width + gap * fat;
      return [{ ...s, at }];
    });
  });
}
