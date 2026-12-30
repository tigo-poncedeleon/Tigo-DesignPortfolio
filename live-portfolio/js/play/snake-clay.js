// play/snake-clay.js — Snake, in clay.
//
// The game is snake.js's, untouched. Thrown into 3D, its flat board turns out
// to have been a lawn seen from straight above: it tips back, and there is a
// garden standing round it.
//
//   the lawn     squares of two mint clays, one to a cell, so a turn can be
//                judged, with a row of pebbles round it for the walls
//   the snake    one coil of green with yolk rings wrapped round it, two
//                frog's eyes and the family's blue lips. It takes its corners
//                round and winds a little as it goes, but its head is always
//                where the game says it is. What it has eaten can be seen
//                going down
//   the food     fruit, and it has seen the snake
//   the garden   two cacti who follow the game with their eyes, and are for
//                the snake; toadstools, daisies and hills
//
// Built lying on y = 0 with y up and the near side towards you, and tipped to
// the camera as a whole. The snake moves smoothly, since it is played; the
// faces, the fruit and the cacti are on twos.

import { CLAY, TWOS, linear } from './clay.js';
import { Piece, Coil, KIND, turned, ball, slab, through, together, shifted, norm } from './clay-kit.js';
import { Show, Face, Stars, Spring, lump, squashed, petals, clamp, mix, TAU } from './clay-cast.js';

const CELL = 0.28;
const TIP = 51 * Math.PI / 180;     // how far down it is looked at from
const R = 0.103;                    // the snake, half its thickness
const MEADOW = '#66c78a';
const HX = 0.166, HY = 0.122, HZ = 0.172;   // its head
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LIPS = { tomato: CLAY.tomato, cobalt: CLAY.cobalt };

// ---- the shapes, made once for every garden ----
let parts = null;
const at = (s, x, y, z) => shifted(s, [x, y, z]);
function model() {
  if (parts) return parts;
  const dome = (r, h, lip = 0.3) => {        // a cap, open underneath
    const p = [[0, 0], [r * 0.8, -h * 0.02]];
    for (let k = 0; k <= 12; k++) { const a = -0.5 + (k / 12) * (Math.PI / 2 + 0.5); p.push([r * Math.cos(a) ** 0.8 * (a < 0 ? 1 : 1), h * (a < 0 ? Math.sin(a) * lip : Math.sin(a))]); }
    p[p.length - 1][0] = 0;
    return p;
  };
  const cactus = (r, h) => {                 // from its foot up, and how fat it is at each height
    const fat = (y) => r * clamp(1 - Math.abs((y / h) * 2 - 1) ** 3.6, 0, 1) ** (1 / 2.4) * (1 - 0.10 * (y / h));
    const p = Array.from({ length: 27 }, (_, k) => { const y = h * (0.5 - 0.5 * Math.cos((k / 26) * Math.PI)); return [k % 26 ? fat(y) : 0, y]; });
    return { shape: turned(p, 72, { ribs: 10, deep: 0.055 }), fat, h };
  };
  const spots = together([[0, 1, 0], [0.62, 0.62, 0.35], [-0.5, 0.66, 0.5], [0.05, 0.55, 0.82], [-0.75, 0.42, -0.2], [0.35, 0.7, -0.5], [0.85, 0.28, 0.4], [-0.75, 0.25, 0.6]].map(([x, y, z], k) => {
    const v = norm([x, y, z]), r = 0.17 - (k % 3) * 0.035;
    return at(squashed(ball(1, 12), r, r * 0.7, r), v[0] * 0.97, v[1] * 0.93, v[2] * 0.97);
  }));
  const tall = cactus(0.21, 0.86), round = cactus(0.27, 0.50);
  const spikes = ({ fat, h }) => together(Array.from({ length: 34 }, (_, k) => {
    const y = h * (0.10 + 0.82 * ((k * 0.618) % 1)), a = (Math.floor(k * 2.7) % 10) / 10 * TAU, r = fat(y) * 1.05;
    return at(ball(0.0105, 6), Math.sin(a) * r, y, Math.cos(a) * r);
  }));
  parts = {
    ball: ball(1, 28), bush: ball(1, 60), bit: ball(1, 14),
    head: lump(HX, HY, HZ, 40),
    tall, round, tallSpikes: spikes(tall), roundSpikes: spikes(round),
    pot: turned([[0, 0], [0.15, 0], [0.165, 0.012], [0.205, 0.20], [0.20, 0.215], [0.232, 0.222], [0.240, 0.24], [0.240, 0.285], [0.228, 0.302], [0.20, 0.304], [0.19, 0.28], [0, 0.275]], 40),
    cap: turned(dome(1, 0.74), 36), spots,
    stem: turned([[0, 0], [0.9, 0], [1.05, 0.12], [0.82, 0.5], [0.72, 1], [0, 1.02]], 24),
    daisy: petals(8, 0.062, 0.042, 0.024), bloom: petals(6, 0.052, 0.044, 0.034),
    apple: turned([[0, -0.80], [0.30, -0.93], [0.62, -0.80], [0.92, -0.28], [1, 0.16], [0.90, 0.58], [0.62, 0.84], [0.32, 0.86], [0.12, 0.72], [0, 0.62]], 32),
    pear: turned([[0, -0.90], [0.42, -0.92], [0.82, -0.66], [0.94, -0.26], [0.80, 0.16], [0.52, 0.50], [0.42, 0.84], [0.26, 1.06], [0, 1.12]], 32),
    berry: turned([[0, -1.02], [0.34, -0.84], [0.70, -0.36], [0.92, 0.18], [0.84, 0.58], [0.48, 0.80], [0, 0.84]], 32),
    seeds: together(Array.from({ length: 22 }, (_, k) => {
      const y = -0.68 + 1.18 * ((k * 0.618) % 1), r = y < 0.18 ? mix(0.42, 0.92, (y + 0.78) / 0.96) : 0.92 - (y - 0.18) * 0.3, a = k * 2.4;
      return at(squashed(ball(1, 6), 0.05, 0.075, 0.05), Math.sin(a) * r, y, Math.cos(a) * r);
    })),
    leaf: squashed(ball(1, 16), 0.46, 0.09, 0.22),
    twig: new Coil(7, { around: 8 }).lay(through([[0, 0, 0], [0.02, 0.22, 0], [0.12, 0.42, 0]], 7), 0.075),
    crown: petals(6, 0.36, 0.30, 0.14),
    tuft: together([[-0.5, 0.75], [-0.2, 1], [0.12, 0.88], [0.42, 1], [0.75, 0.7]].map(([a, h], k) => new Coil(9, { around: 8 }).lay(
      through([[a * 0.05, 0, (k % 2) * 0.02], [a * 0.09, 0.09 * h, 0.01], [a * 0.20, 0.17 * h, 0.03]], 9), (t) => 0.026 * (1.05 - t * 0.72)))),
  };
  return parts;
}

export function warm() { model(); }

// ---- what there is to eat ----
// Each about a cell across, with a face that knows.
const FRUIT = [
  { shape: 'apple', colour: CLAY.tomato, leaf: true, lips: LIPS.cobalt, crumbs: [CLAY.tomato, CLAY.cream, CLAY.grass] },
  { shape: 'ball', colour: CLAY.orange, leaf: true, lips: LIPS.cobalt, crumbs: [CLAY.orange, CLAY.yolk, CLAY.grass] },
  { shape: 'berry', colour: CLAY.blush, crown: true, seeds: true, lips: LIPS.cobalt, crumbs: [CLAY.blush, CLAY.cream, CLAY.grass] },
  { shape: 'pear', colour: CLAY.yolk, leaf: true, lips: LIPS.tomato, crumbs: [CLAY.yolk, CLAY.cream, CLAY.cocoa] },
  { shape: 'ball', colour: CLAY.plum, crown: true, lips: LIPS.tomato, crumbs: [CLAY.plum, CLAY.blush] },
];
class Fruit {
  constructor(set, kind) {
    const m = model(), S = 0.128;
    this.kind = kind;
    this.body = new Piece();
    const flesh = this.body.add(new Piece(m[kind.shape], { colour: kind.colour, self: 1, lump: 0.004, wax: 1.4 }));
    flesh.size = [S, S * 0.96, S];
    const top = this.body.add(new Piece()).put(0, S * (kind.shape === 'pear' ? 1.0 : kind.shape === 'ball' ? 0.9 : 0.62), 0);
    top.size = [S, S, S];
    if (kind.leaf) {
      top.add(new Piece(m.twig, { colour: CLAY.cocoa, self: 1, lump: 0 }));
      const l = top.add(new Piece(m.leaf, { colour: CLAY.grass, self: 1, lump: 0.002 })).put(0.42, 0.30, 0.02); l.turn = [0.2, 0.1, 0.35];
    }
    if (kind.crown) top.add(new Piece(m.crown, { colour: CLAY.grass, self: 1, lump: 0.002 })).put(0, 0.16, 0);
    if (kind.seeds) { const s = this.body.add(new Piece(m.seeds, { colour: CLAY.yolk, self: 1, lump: 0 })); s.size = [S, S * 0.96, S]; }
    const low = kind.shape === 'pear' ? -0.25 : 0;
    this.face = new Face(this.body, {
      k: 0.50, self: 1, lid: kind.colour, lips: kind.lips, cheeks: null, teeth: false,
      eyes: [0.070, 0.055 + low * 0.2], eye: [0.066, 0.074, 0.055], mouth: [0.044, -0.078 + low * 0.2], pupil: 0.66,
      on: (x, y, lift) => [x, y, Math.sqrt(Math.max(0.0008, S * S * 0.92 - x * x - (y * 0.9) ** 2)) + lift],
    });
    this.body.hidden = true;
    set.lawn.add(this.body);
  }
}

// ---- who is watching ----
class Cactus {
  constructor(set, { tall, x, z, k, self, pot }) {
    const m = model(), c = tall ? m.tall : m.round, foot = 0.25;
    this.x = x; this.z = z; this.k = k; this.tall = tall;
    this.piece = set.lawn.add(new Piece());
    this.piece.add(new Piece(m.pot, { colour: pot, self, lump: 0.006 }), new Piece(m.ball, { colour: CLAY.cocoa, self, lump: 0.004 }).put(0, 0.262, 0));
    this.piece.kids[1].size = [0.19, 0.03, 0.19];
    this.body = this.piece.add(new Piece()).put(0, foot, 0);
    this.body.add(new Piece(c.shape, { colour: CLAY.cactus, self, lump: 0.006 }), new Piece(tall ? m.tallSpikes : m.roundSpikes, { colour: CLAY.cream, self, lump: 0 }));
    // its bloom, a little to one side
    const top = this.body.add(new Piece()).put(tall ? 0.03 : -0.05, c.h * 0.99, 0.02); top.turn = [0.35, 0, tall ? -0.2 : 0.25];
    top.size = tall ? [1, 1, 1] : [1.35, 1.35, 1.35];
    top.add(new Piece(m.bloom, { colour: tall ? CLAY.blush : CLAY.tomato, self, lump: 0.002 }), new Piece(m.bit, { colour: CLAY.yolk, self, lump: 0.001 }).put(0, 0.018, 0));
    top.kids[1].size = [0.030, 0.022, 0.030];
    const mid = c.h * (tall ? 0.60 : 0.50), K = tall ? 0.98 : 1.05;
    this.face = new Face(this.body, {
      k: K, self, lid: CLAY.cactus, eyes: [0.082, 0.115], cheeks: [0.148, 0.015], mouth: [0.070, -0.040],
      on: (X, Y, lift) => { const r = c.fat(mid + Y) * 1.045, a = clamp(X / r, -1.3, 1.3); return [Math.sin(a) * (r + lift), mid + Y, Math.cos(a) * (r + lift)]; },
    });
    // arms, which go up when it is pleased
    this.arms = (tall ? [[-1, 0.36], [1, 0.27]] : [[-1, 0.20], [1, 0.22]]).map(([s, y]) => {
      const coil = new Coil(16, { around: 14 });
      this.body.add(new Piece(coil, { colour: CLAY.cactus, self, lump: 0.004 }));
      return { s, y, coil };
    });
    this.hop = new Spring(15, 0.32); this.up = new Spring(12, 0.45); this.open = new Spring(16, 0.7); this.mood = new Spring(10, 0.8, 0.4);
    this.blink = 1 + Math.random() * 2;
    this.lay(0);
  }
  lay(up) {
    const r = this.tall ? 0.19 : 0.245, L = this.tall ? 1 : 0.72;
    for (const { s, y, coil } of this.arms) {
      const lift = up * 0.10 + 0.02 * s * up;
      coil.lay(through([[s * r * 0.7, y, 0.01], [s * (r + 0.09 * L), y - 0.012 + lift * 0.3, 0.03], [s * (r + 0.155 * L), y + 0.07 * L + lift, 0.04], [s * (r + (0.15 + up * 0.05) * L), y + 0.20 * L + lift * 1.6, 0.04]], 16), (t) => (this.tall ? 0.060 : 0.054) * (0.92 + 0.12 * Math.sin(t * Math.PI)));
    }
  }
}

// ---- the garden ----
export default class SnakeClay extends Show {
  constructor(field) {
    super(field);
    const m = model();
    const cols = this.cols = Math.round(this.w / CELL) - 1, rows = this.rows = Math.round(this.h / CELL) - 1;
    const W = this.W = cols * CELL, D = this.D = rows * CELL;
    const wide = this.w > 6;
    this.front = 0; this.back = -3;
    this.eye = [0, 0, 12];
    this.hush = CLAY.cobalt;
    this.soft = 0.0075; this.snug = 0.8; this.lift = 0.012;
    this.near = wide ? 0.86 : 0.80;       // how much smaller it stands than it lay
    this.low = wide ? -0.40 : -0.36;
    this.lawn = this.root.add(new Piece());
    const put = (shape, look, x, y, z, s = 1, turn = [0, 0, 0]) => {
      const p = this.lawn.add(new Piece(shape, look)).put(x, y, z);
      p.size = Array.isArray(s) ? s : [s, s, s]; p.turn = turn;
      return p;
    };

    // the meadow it is all cut into, and the lawn, laid on it
    put(slab(18, 0.4, 14, 0.12, { k: 3, flat: 30 }), { colour: MEADOW, lump: 0.018, wax: 0.4, deep: 0.9 }, 0, -0.26, -1.5);
    put(slab(W + 0.34, 0.30, D + 0.34, 0.09, { k: 5, flat: 40 }), {
      colour: '#8bdcab', second: '#b3edc6', third: '#8bdcab', kind: KIND.lawn, marks: [CELL, cols, rows, 0], lump: 0, wax: 0.5, deep: 0.55,
    }, 0, -0.15, 0);

    // pebbles all round it: the walls
    const around = [];
    const step = 0.215, gx = W / 2 + 0.115, gz = D / 2 + 0.115;
    const run = (n, f) => { for (let k = 0; k < n; k++) around.push(f(k / n)); };
    run(Math.round((2 * gx) / step), (t) => [mix(-gx, gx, t), -gz]); run(Math.round((2 * gz) / step), (t) => [gx, mix(-gz, gz, t)]);
    run(Math.round((2 * gx) / step), (t) => [mix(gx, -gx, t), gz]); run(Math.round((2 * gz) / step), (t) => [-gx, mix(gz, -gz, t)]);
    [CLAY.cream, CLAY.putty, CLAY.peach, CLAY.rose].forEach((colour, q) => {
      const mine = around.filter((_, k) => (k * 7 + (k >> 2)) % 4 === q);
      put(together(mine.map(([x, z], k) => {
        const r = 0.082 + 0.020 * Math.sin(k * 5.3 + q);
        return at(squashed(ball(1, 14), r * 1.1, r * 0.80, r), x + 0.012 * Math.sin(k * 3.1), 0.035, z + 0.012 * Math.cos(k * 2.3));
      })), { colour, lump: 0.004, wax: 0.9 }, 0, 0, 0);
    });

    // the bushes behind, one rolled ball against the next
    const back = -D / 2, far = this.w / this.near / 2 + 0.9;
    const greens = ['#52b878', '#66c78a', '#41a869', '#5abf80'];
    for (let k = 0, x = -far; x < far; k++) {
      const q = 0.5 + 0.5 * Math.sin(k * 2.4 + 0.6), r = mix(0.52, 0.86, q) * (wide ? 1 : 0.78);
      x += r * 0.62;
      put(m.bush, { colour: greens[k % 4], lump: 0.022, wax: 0.5 }, x, -0.10, back - (wide ? 1.72 : 1.42) - (k % 2) * 0.30 - q * 0.12, [r, r * 0.86, r * 0.8]);
      x += r * 0.62;
    }

    // the two who watch
    const lean = -0.40;
    this.crowd = [
      new Cactus(this, { tall: true, x: -W * (wide ? 0.30 : 0.29), z: back - 0.46, k: wide ? 1 : 0.92, self: 2, pot: CLAY.orange }),
      new Cactus(this, { tall: false, x: W * (wide ? 0.29 : 0.27), z: back - 0.46, k: wide ? 1 : 0.92, self: 3, pot: CLAY.cobalt }),
    ];
    for (const c of this.crowd) { c.piece.put(c.x, -0.06, c.z); c.piece.turn[0] = lean; }

    // toadstools and daisies, where nothing is played
    this.grown = [];
    const stool = (x, z, r, colour, tilt = 0) => {
      const g = this.lawn.add(new Piece()).put(x, -0.06, z); g.turn = [-0.22, tilt * 2, tilt];
      const stem = g.add(new Piece(m.stem, { colour: CLAY.cream, lump: 0.004 })); stem.size = [r * 0.44, r * 1.25, r * 0.44];
      const cap = g.add(new Piece(m.cap, { colour, lump: 0.006, wax: 1.3 })).put(0, r * 1.12, 0); cap.size = [r, r, r];
      const dots = g.add(new Piece(m.spots, { colour: CLAY.cream, lump: 0.001 })).put(0, r * 1.12, 0); dots.size = [r, r * 0.74, r];
      this.grown.push({ g, k: 1 });
    };
    const daisy = (x, z, k, spin) => {
      const g = this.lawn.add(new Piece()).put(x, -0.02, z); g.turn = [0.25, spin, 0]; g.size = [k, k, k];
      g.add(new Piece(m.daisy, { colour: '#fffaf0', lump: 0.002 }), new Piece(m.bit, { colour: CLAY.yolk, lump: 0.001 }).put(0, 0.012, 0)); g.kids[1].size = [0.036, 0.026, 0.036];
      this.grown.push({ g, k });
    };
    const tuft = (x, z, k) => {
      const g = this.lawn.add(new Piece(m.tuft, { colour: CLAY.grass, lump: 0.002 })).put(x, -0.07, z); g.turn = [-0.3, x * 3, 0];
      this.grown.push({ g, k });
    };
    if (wide) for (const [x, z, k] of [[-3.72, back - 0.62, 1.1], [-1.55, back - 0.66, 1], [0.62, back - 0.40, 1.15], [1.62, back - 0.66, 0.9], [3.02, back - 0.46, 1.1], [-W / 2 - 0.40, -0.80, 0.9], [W / 2 + 0.36, -1.12, 1], [-W / 2 - 0.70, -0.05, 1], [W / 2 + 0.68, 0.12, 0.9]]) tuft(x, z, k);
    else for (const [x, z, k] of [[0.52, back - 0.44, 0.9], [-W / 2 - 0.34, -0.30, 0.9], [W / 2 + 0.34, 0.0, 0.9]]) tuft(x, z, k);
    if (wide) {
      stool(-0.35, back - 0.42, 0.21, CLAY.tomato, 0.08); stool(-0.06, back - 0.30, 0.13, CLAY.tomato, -0.14); stool(0.22, back - 0.50, 0.16, CLAY.yolk, 0.05);
      stool(W * 0.455, back - 0.34, 0.17, CLAY.tomato, -0.1); stool(-W * 0.46, back - 0.32, 0.14, CLAY.yolk, 0.1);
      stool(W / 2 + 0.44, -0.18, 0.15, CLAY.tomato, -0.08); stool(-W / 2 - 0.44, 0.10, 0.13, CLAY.yolk, 0.1);
      for (const [x, z, k, s] of [[-W / 2 - 0.44, -1.1, 1.25, 0], [-W / 2 - 0.66, -0.56, 1, 1], [W / 2 + 0.50, -0.78, 1.2, 2], [W / 2 + 0.66, -1.35, 1, 0.5], [-W / 2 - 0.36, 0.72, 1.1, 0.3], [W / 2 + 0.36, 0.50, 1, 0.8],
        [-1.75, back - 0.36, 1.1, 0.2], [1.25, back - 0.36, 1.2, 0.9], [-3.1, back - 0.40, 1, 0.4]]) daisy(x, z, k, s);
    } else {
      stool(-0.02, back - 0.36, 0.17, CLAY.tomato, 0.08); stool(0.24, back - 0.30, 0.11, CLAY.yolk, -0.1);
      stool(W / 2 + 0.36, 0.55, 0.13, CLAY.tomato, -0.08);
      for (const [x, z, k, s] of [[-W / 2 - 0.32, -0.7, 1.1, 0], [W / 2 + 0.33, -0.6, 1.1, 1], [-W / 2 - 0.32, 0.8, 1.1, 0.4], [-0.36, back - 0.32, 1, 0.3]]) daisy(x, z, k, s);
    }

    // ---- the snake ----
    this.rings = wide ? 460 : 170;
    this.coil = new Coil(this.rings, { around: 16, up: [0, 1, 0] });
    this.snake = this.lawn.add(new Piece(this.coil, { colour: CLAY.grass, second: CLAY.yolk, kind: KIND.ringed, marks: [0.25, 0.036, 0, 0], lump: 0.003, wax: 1.4, deep: 0.7 }));
    this.head = this.lawn.add(new Piece());
    this.head.add(new Piece(m.head, { colour: CLAY.grass, self: 0, lump: 0.004, wax: 1.4, deep: 0.7 }));
    this.face = new Face(this.head, {
      k: 0.84, self: 0, lid: CLAY.grass, eyes: [0.092, 0.122], eye: [0.092, 0.096, 0.086], pupil: 0.66,
      cheeks: [0.160, 0.0], mouth: [0.105, -0.036],
      on: (x, y, lift) => [x, y, HZ * Math.sqrt(Math.max(0.05, 1 - (x / HX) ** 2 - (y / HY) ** 2)) + lift],
    });
    this.tongue = new Coil(12, { around: 8 });
    this.lick = this.head.add(new Piece(this.tongue, { colour: CLAY.tomato, self: 0, lump: 0, deep: 0.3 }));
    this.fork = [-1, 1].map((s) => { const c = new Coil(6, { around: 7 }); const p = this.head.add(new Piece(c, { colour: CLAY.tomato, self: 0, lump: 0, deep: 0.3 })); return { s, c, p }; });

    // what goes round it when it has hit something
    this.dizzy = new Stars(this.lawn);

    this.fruits = FRUIT.map((kind) => new Fruit(this, kind));
    this.bagOf(18);
    this.lawn.add(this.sign);

    this.standins = [
      { a: [0, 0, 0], r: 0.15, c: linear(CLAY.grass) },
      { a: [0, 0, 0], r: 0, c: linear(CLAY.tomato) },
      ...this.crowd.map(() => ({ a: [0, 0, 0], b: [0, 0, 0], r: 0.21, c: linear(CLAY.cactus) })),
    ];
    this.pop = new Spring(14, 0.5, 1);      // the snake, arriving
    this.drop = new Spring(13, 0.38, 1);    // the fruit, landing
    this.open = new Spring(26, 0.6);        // its mouth
    this.butt = new Spring(24, 0.30);       // its head, against a wall
    this.ending = new Spring(7, 0.8);
    this.grow = new Spring(10, 0.5, 1);     // the garden, coming up
    this.ex = new Spring(3, 1);
    this.pick = 0;
    this.fresh();
  }

  fresh() {
    this.was = null; this.food = undefined; this.steps = 0; this.yaw = null;
    this.gulps = []; this.shock = 0; this.clear = 0.25; this.blink = 1.5; this.flick = 1;
    this.ending?.jump(0); this.butt?.jump(0);
  }

  // where a cell is, on the lawn
  cell(x, y) { return [(x - (this.cols - 1) / 2) * CELL, (y - (this.rows - 1) / 2) * CELL]; }
  // and where a point of the lawn is, before the camera
  seen([x, y, z]) {
    const m = this.root, s = m.size[0], c = Math.cos(m.turn[0]), q = Math.sin(m.turn[0]);
    return [x * s + m.at[0], (y * c - z * q) * s + m.at[1], (y * q + z * c) * s + m.at[2]];
  }
  through(u, v) { return { x: u * this.w * 100, y: v * this.h * 100 }; }

  // The snake's middle line, from its nose to its tail, as the game has it:
  // straight from cell to cell, with how far along each corner is.
  line(g) {
    const { body } = g, on = g.state === 'playing' || g.state === 'demo' || g.state === 'paused';
    const p = on ? Math.min(1, g.acc / g.stepMs) : 1;
    const pts = [];
    const between = (a, b) => { const A = this.cell(a.x, a.y), B = this.cell(b.x, b.y); return [mix(A[0], B[0], p), mix(A[1], B[1], p)]; };
    pts.push(body.length > 1 ? between(body[1], body[0]) : this.cell(body[0].x, body[0].y));
    for (let k = 1; k < body.length; k++) pts.push(this.cell(body[k].x, body[k].y));
    if (!g.grew) pts.push(between(g.prevTail, body.at(-1)));
    const far = [0];
    for (let k = 1; k < pts.length; k++) far.push(far[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    return { pts, far, p, long: far.at(-1) };
  }

  act(g, dt) {
    const puff = this.tick(dt), { beat, pose: t, still } = this;
    this.speak(g, g.food || !g.dead ? ['GAME OVER', 0.72] : ['YOU FILLED\nTHE BOARD', 0.5]);

    // ---- the board tips back, and the garden comes up round it ----
    const tip = clamp(puff, 0, 1.15);
    this.root.turn[0] = mix(Math.PI / 2, TIP, tip);
    const s = mix(1, this.near, tip);
    this.root.size = [s, s, s];
    this.root.put(0, this.low * tip, 0);
    this.grow.to = this.puff.to;
    const up = still ? 1 : clamp(this.grow.step(dt), 0.02, 1.3);
    for (const { g: q, k } of this.grown) q.size = [k * Math.min(1, up * 1.5), k * up, k * Math.min(1, up * 1.5)];

    // ---- what just happened ----
    const over = g.state === 'ended', idle = g.state === 'idle' || g.state === 'countdown';
    const h = g.body[0];
    const hop = this.was ? Math.abs(h.x - this.was.x) + Math.abs(h.y - this.was.y) : 9;
    if (hop > 1 || (this.long && g.body.length < this.long - 1)) {   // a new snake
      this.yaw = null; this.steps = 0; this.gulps = []; this.food = undefined;
      this.ending.jump(0); this.butt.jump(0);
      if (!still) { this.pop.x = 0.2; this.pop.v = 0; }
    } else if (hop === 1) this.steps++;
    this.was = { ...h }; this.long = g.body.length;
    if (g.food !== this.food) {
      const ate = this.food && this.food.x === h.x && this.food.y === h.y;
      if (ate) {
        const [x, z] = this.cell(h.x, h.y), kind = this.fruits[this.pick].kind;
        this.crumbs([x, 0.12, z], [g.dir.x * 0.6, 1, g.dir.y * 0.6], kind.crumbs, g.isDemo ? 6 : 10);
        this.gulps.push({ s: 0.05 });
        this.open.v -= 6;
        this.crowd.forEach((c, k) => { c.hop.v += 2.6 + k * 0.5; c.up.v += 9; });
      }
      this.food = g.food;
      this.pick = (this.pick + 1 + ((Math.random() * (FRUIT.length - 1)) | 0)) % FRUIT.length;
      if (!still) { this.drop.x = ate ? -0.35 : 0; this.drop.v = 0; }
    }
    if (over && !this.shock) {
      this.shock = 1;
      this.ending.to = 1;
      if (g.food) { this.butt.v = 13; this.crowd.forEach((c) => { c.hop.v += 2.4; }); }
    }
    if (!over) { this.shock = 0; this.ending.to = 0; }
    const lost = over && !!g.food, won = over && !g.food;
    // the words stand where its head is not
    if (over || g.state === 'paused') this.clear = this.cell(h.x, h.y)[1] < 0.1 ? 0.95 : -0.60;

    // ---- the snake ----
    const { pts, far, p, long } = this.line(g);
    const way = pts.length > 1 && far[1] > 1e-4 ? [pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]] : [g.dir.x, g.dir.y];
    const aim = Math.atan2(way[0], way[1]);
    if (this.yaw == null || still) this.yaw = aim;
    let turn = ((aim - this.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
    this.yaw += turn * (1 - Math.exp(-dt * 24));
    const nose = [Math.sin(this.yaw), Math.cos(this.yaw)];
    let seg = 1;
    const on = (d) => {
      if (d <= 0) return [pts[0][0] - nose[0] * d, pts[0][1] - nose[1] * d];
      if (d >= long) return pts.at(-1);
      while (seg > 1 && far[seg - 1] > d) seg--;
      while (seg < far.length - 1 && far[seg] < d) seg++;
      const f = (d - far[seg - 1]) / Math.max(1e-6, far[seg] - far[seg - 1]);
      return [mix(pts[seg - 1][0], pts[seg][0], f), mix(pts[seg - 1][1], pts[seg][1], f)];
    };
    const round = [-0.52, -0.26, 0, 0.26, 0.52].map((v) => v * CELL), weight = [1, 2, 3, 2, 1];
    const middle = (d) => {
      let x = 0, z = 0;
      for (let k = 0; k < 5; k++) { const q = on(d + round[k]); x += q[0] * weight[k]; z += q[1] * weight[k]; }
      return [x / 9, z / 9];
    };
    // it grows out of its own nose when it is new, and winds as it goes, each
    // part of it over the ground the part before it went over
    const come = still ? 1 : clamp(this.pop.step(dt), 0, 1.2);
    this.pop.to = 1;
    const length = Math.max(0.12, long * Math.min(1, come));
    const gone = this.steps + p;
    const butt = still ? 0 : this.butt.step(dt), ending = still ? this.ending.to : this.ending.step(dt), limp = lost ? ending : 0;
    const N = this.rings, line = [];
    let last = null;
    for (let k = 0; k < N; k++) {
      const d = (k / (N - 1)) * length;
      const q = middle(d), w = middle(d + 0.02);
      let dx = w[0] - q[0], dz = w[1] - q[1];
      const l = Math.hypot(dx, dz);
      if (l > 1e-5) { dx /= l; dz /= l; last = [dx, dz]; } else [dx, dz] = last || [-nose[0], -nose[1]];
      const wind = Math.sin((gone - d / CELL) * 1.35) * 0.026 * smooth(0.16, 0.5, d) * smooth(0, 0.3, length - d) * (1 - limp * 0.4)
        + butt * 0.05 * Math.sin(d * 9) * smooth(0.05, 0.4, d);
      line.push([q[0] - dz * wind, 0, q[1] + dx * wind]);
    }
    for (const q of this.gulps) q.s += dt * 3.4;
    this.gulps = this.gulps.filter((q) => q.s < long);
    const breathe = still ? 0 : 0.03 * Math.sin(t * 2.6);
    const fat = (d) => {
      const tail = clamp((length - d) / 0.46, 0, 1);
      let r = R * (0.24 + 0.76 * tail ** 0.75) * (1 - 0.14 * Math.exp(-(((d - 0.19) / 0.09) ** 2))) * (1 + breathe * Math.sin(d * 5));
      for (const q of this.gulps) r += 0.044 * Math.exp(-(((d - q.s) / 0.10) ** 2)) * tail;
      return r;
    };
    line.forEach((q, k) => { q[1] = fat((k / (N - 1)) * length) * 0.94; });
    this.coil.lay(line, (v) => fat(v * length));
    this.snake.size = [1, 1 - 0.30 * limp, 1];

    // ---- its head ----
    const [hx, hz] = middle(0);
    const food = this.food ? this.cell(this.food.x, this.food.y) : null;
    const near = food ? Math.hypot(food[0] - hx, food[1] - hz) : 9;
    const ahead = food ? ((food[0] - hx) * nose[0] + (food[1] - hz) * nose[1]) / Math.max(near, 0.01) : 0;
    this.open.to = won ? 1 : lost ? 0.45 : near < 0.75 && ahead > 0.55 && !idle ? clamp(1.35 - near / 0.7, 0, 1) : 0.04;
    const open = still ? this.open.to : this.open.step(dt);
    const cheer = won && !still ? Math.abs(Math.sin(t * 7)) : 0;
    this.head.put(hx - nose[0] * butt * 0.05, 0.122 + cheer * 0.12 - limp * 0.02, hz - nose[1] * butt * 0.05);
    // it plays to the camera a little, as anyone on a stage does, and turns to
    // it altogether when it is over
    const cheat = mix(idle ? 0.95 : 0.42, 1.45, ending) * -Math.sin(this.yaw);
    const facing = this.yaw + cheat;
    this.head.turn = [lost ? -0.42 : -0.26 - open * 0.12, facing, still ? 0 : (lost ? 0.22 * limp : 0.07 * Math.sin(gone * 1.35))];
    const big = come > 0.4 ? 1 : come / 0.4;
    this.head.size = [big * (1 + butt * 0.22), big * (1 + butt * 0.12) * (1 - 0.10 * limp), big * (1 - butt * 0.30)];
    if (beat) {
      this.blink -= 1 / TWOS;
      if (this.blink < -0.1) this.blink = 1.6 + Math.random() * 3;
      // where the camera is, and what it looks at, turned into its own space
      const own = ([x, y, z]) => { const c = Math.cos(facing), q = Math.sin(facing); return [x * c - z * q, y, x * q + z * c]; };
      const eye = own([0, Math.sin(TIP), Math.cos(TIP)]);
      const to = own(norm(food && !idle ? [food[0] - hx, 0.1, food[1] - hz] : [nose[0], 0.2, nose[1]]));
      const look = norm([0, 1, 2].map((k) => to[k] * 0.62 + eye[k] * (idle ? 1.4 : 0.80)));
      this.face.set({ look, open: clamp(open, 0, 1), smile: lost ? -0.9 : won ? 1 : 0.75, lid: this.blink < 0 && !lost ? 1 : 0.06, out: lost });
      // a flick of the tongue, now and then, and out for good at the end
      this.flick -= 1 / TWOS;
      if (this.flick < -0.42) this.flick = 0.7 + Math.random() * 1.6;
      const out = lost ? 1 : this.flick < 0 && open < 0.3 ? 1 : 0, wave = lost ? 0 : (this.twos % 2 ? 0.03 : -0.02);
      this.lick.hidden = !out;
      for (const f of this.fork) f.p.hidden = !out;
      if (out) {
        const y = -0.040, z = 0.152, L = 0.095, end = lost ? [0.05, y - 0.055, z + 0.070] : [0, y + wave, z + L];
        this.tongue.lay(through([[0, y, z - 0.03], [end[0] * 0.3, y + 0.008, z + L * 0.4], end], 12), 0.0155);
        for (const f of this.fork) f.c.lay(through([end, [end[0] + f.s * 0.020, end[1] + wave * 0.4, end[2] + 0.022], [end[0] + f.s * 0.040, end[1] + wave, end[2] + 0.036]], 6), 0.0112);
      }
    }
    this.standins[0].a = this.seen([hx, 0.10, hz]); this.standins[0].r = 0.15 * big;
    this.dizzy.piece.put(hx, 0.34, hz - 0.06); this.dizzy.piece.turn[0] = 0.12 - TIP;
    this.dizzy.go(t, limp);

    // ---- the fruit ----
    this.drop.to = 1;
    const land = still ? 1 : this.drop.step(dt);
    this.fruits.forEach((f, k) => {
      const it = k === this.pick && !!food;
      f.body.hidden = !it || land <= 0.02;
      if (f.body.hidden) return;
      // it shakes when the snake is close, and bobs until then
      const fear = clamp(1.5 - near / 0.8, 0, 1) * (over ? 0 : 1);
      const bob = still ? 0 : Math.abs(Math.sin(t * 3.1)) * 0.035 * (1 - fear), shake = still ? 0 : fear * 0.014 * (this.twos % 2 ? 1 : -1);
      const z = clamp(land, 0.05, 1.3);
      f.body.put(food[0] + shake, 0.120 + bob + Math.max(0, 1 - land) * 0.5, food[1]);
      f.body.size = [z * (1 + (land - 1) * -0.35), z * (1 + (land - 1) * 0.5 + bob * 0.8), z];
      f.body.turn = [-0.62, 0.10 * Math.sin(t * 1.7), shake * 6 + 0.06 * Math.sin(t * 3.1)];
      if (beat) {
        const d = norm([hx - food[0], hz * -0.55 + food[1] * 0.55, 0.55 + Math.max(0, hz - food[1]) * 0.6]);
        f.face.set({ look: d, open: 0.12 + fear * 0.75, smile: fear > 0.1 ? -0.5 : over ? 0.9 : 0.1, lid: over ? 0.3 : 0 });
      }
      this.standins[1].a = this.seen([food[0], 0.10, food[1]]); this.standins[1].r = 0.11 * z; this.standins[1].c = linear(f.kind.colour);
    });
    if (!food) this.standins[1].r = 0;

    // ---- the two who watch ----
    this.crowd.forEach((c, k) => {
      c.open.to = lost ? 1 : won ? 0.9 : c.up.x > 0.5 ? 0.6 : 0.03;
      c.mood.to = lost ? -0.9 : won ? 1 : 0.55;
      c.up.to = won ? 1 : 0;
      if (still) { for (const q of [c.open, c.mood]) q.x = q.to; } else for (const q of [c.hop, c.up, c.open, c.mood]) q.step(dt);
      const jump = won && !still ? Math.abs(Math.sin(t * 6.5 + k)) * 0.5 : 0, y = Math.max(0, c.hop.x) + jump;
      const S = c.k * up;
      c.piece.put(c.x, -0.06 + y * 0.32, c.z);
      c.piece.size = [c.k * Math.min(1.1, up) * (1 - c.hop.v * 0.006), S * (1 + c.hop.v * 0.012), c.k * Math.min(1.1, up)];
      const sway = still ? 0 : 0.035 * Math.sin(t * 1.9 + k * 2);
      if (beat) {
        c.body.turn = [0, 0, sway + c.up.x * 0.05 * (k ? -1 : 1)];
        c.lay(clamp(c.up.x, -0.3, 1.4));
        c.blink -= 1 / TWOS;
        if (c.blink < -0.1) c.blink = 1.4 + Math.random() * 3.4;
        const to = idle ? [0, 0.1, 1] : [hx - c.x, -0.5, 1.1 + (hz - c.z) * 0.35];
        c.face.set({ look: norm(to), open: clamp(c.open.x, 0, 1), smile: c.mood.x, lid: c.blink < 0 ? 1 : k ? 0.30 : 0.12 });
      }
      const a = this.standins[2 + k];
      a.a = this.seen([c.x, 0.1, c.z]); a.b = this.seen([c.x, c.tall ? 0.95 : 0.6, c.z - 0.2]); a.r = 0.20 * Math.min(1, up);
    });

    this.scatter(dt, 0);
    this.sign.put(0, 0.62, g.state === 'countdown' ? -0.95 : this.clear);
    this.sign.turn[0] = -TIP + 0.16;
    this.spell(dt);

    this.ex.to = clamp(hx * 0.16, -0.7, 0.7) * (over || idle ? 0 : 1);
    this.eye[0] = still ? 0 : this.ex.step(dt) * tip;
  }
}
