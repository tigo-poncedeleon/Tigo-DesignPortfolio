// play/flappy-clay.js — Flappy Bird, in clay.
//
// The game is flappy.js's, untouched. Thrown into 3D, its sky turns out to be
// a toy theatre: clouds and a sun let down on threads, a little town that
// goes by at the back, and a striped ground that runs under it all.
//
//   the bird     round, yolk, with the family's eyes and cheeks and a beak
//                where they have lips. It leans the way it is falling, and
//                its wings beat when you say so
//   the pipes    green and fat-lipped, and only pipes. They give a little when
//                the bird gets past one, or into one
//   the sun      follows the bird about the sky, and is for it
//   the town     houses and trees, as pale as the sky, so that nothing there
//                can be taken for something in the way
//
// The bird and the pipes stand in the window itself (z = 0), at the game's own
// measure, so where they touch is where the game says they do. The bird is
// drawn a little larger than the game holds it to be, so a near thing is
// always in your favour. All that you play with moves smoothly, and the
// ground with it; the faces are on twos.

import { CLAY, TWOS, linear } from './clay.js';
import { Piece, Coil, KIND, turned, ball, slab, through, together, shifted, norm } from './clay-kit.js';
import { Show, Face, Stars, Spring, lump, squashed, petals, clamp, mix, TAU } from './clay-cast.js';
import { BIRD, PIPE, GAP, SPEED } from './flappy.js';

const TALL = 4.4;                 // a pipe, more than the court is high
const BODY = 0.182, LIP = 0.222;  // and how fat, in itself and at its lip
const MOUTH = 0.24;               // how far down the lip goes
const YAW = 1.02;                 // how far round from you the bird is turned
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const at = (s, x, y, z) => shifted(s, [x, y, z]);

const SKY = '#93d2f1';
const WALLS = ['#f7c3bd', '#fbeeb4', '#ffd3a6', '#cfc8f6', '#fdf3e2'];
const ROOFS = ['#ea7f6c', '#6f9fe0', '#f0a05a', '#9b83d6'];
const LEAVES = ['#7fd3a4', '#96dfb4', '#6cc795'];

// ---- the shapes, made once for every sky ----
let parts = null;
function model() {
  if (parts) return parts;
  const cloud = (...puffs) => together(puffs.map(([x, y, r]) => at(squashed(ball(1, 22), r, r * 0.86, r * 0.72), x, y, (x * 7.3 % 0.1) - 0.02)));
  parts = {
    ball: ball(1, 26), bit: ball(1, 14), bush: ball(1, 40),
    // a pipe stands on y = 0 with its lip at the top, and is open down to a dark
    pipe: turned([[0, -TALL], [BODY, -TALL], [BODY, -2.9], [BODY, -1.5], [BODY, -0.7], [BODY, -MOUTH - 0.02], [BODY + 0.006, -MOUTH],
      [LIP - 0.014, -MOUTH + 0.008], [LIP, -MOUTH + 0.034], [LIP + 0.006, -MOUTH / 2], [LIP, -0.040], [LIP - 0.016, -0.010], [LIP - 0.045, 0], [LIP - 0.068, -0.012], [LIP - 0.078, -0.045], [LIP - 0.080, -0.30]], 40),
    dark: turned([[0, 0], [LIP - 0.078, 0]], 28),
    // the bird, looking along z
    body: lump(0.148, 0.140, 0.168, 40),
    belly: lump(0.118, 0.096, 0.130, 28),
    wing: together([at(lump(0.082, 0.017, 0.060, 20), 0.070, 0, 0), at(lump(0.050, 0.014, 0.036, 16), 0.112, -0.003, -0.044)]),
    beak: lump(0.052, 0.022, 0.066, 20),
    tail: together([-0.5, 0, 0.5].map((a) => at(lump(0.020, 0.014, 0.058, 12), a * 0.062, 0, -0.03 + Math.abs(a) * 0.012))),
    foot: together([at(lump(0.011, 0.034, 0.011, 10), 0, -0.022, 0), at(lump(0.020, 0.010, 0.030, 12), 0, -0.052, 0.010)]),
    tuft: together([[-0.02, 0.5], [0.004, 1], [0.026, 0.6]].map(([x, h]) => new Coil(6, { around: 8 }).lay(through([[x * 0.4, 0, 0.01], [x, 0.034 * h, 0], [x * 1.5, 0.058 * h, -0.024]], 6), (t) => 0.0125 * (1 - t * 0.45)))),
    // the sun, and its rays
    sun: lump(0.40, 0.40, 0.26, 40),
    rays: together(Array.from({ length: 12 }, (_, k) => {
      const a = (k / 12) * TAU, long = k % 2 ? 0.075 : 0.105, r = 0.475 + long * 0.6, c = Math.cos(a), q = Math.sin(a);
      const s = lump(long, 0.050, 0.045, 14), p = s.p.slice(), n = s.n.slice();
      for (let j = 0; j < p.length; j += 3) { const X = p[j] + r, Y = p[j + 1]; p[j] = X * c - Y * q; p[j + 1] = X * q + Y * c; const A = n[j], B = n[j + 1]; n[j] = A * c - B * q; n[j + 1] = A * q + B * c; }
      return { p, n, i: s.i };
    })),
    thread: turned([[0, 0], [0.0075, 0], [0.0075, 1], [0, 1]], 8),
    clouds: [
      cloud([-0.42, -0.02, 0.20], [-0.16, 0.08, 0.28], [0.16, 0.05, 0.25], [0.42, -0.03, 0.18], [0.02, -0.09, 0.22]),
      cloud([-0.28, -0.02, 0.18], [0.0, 0.07, 0.25], [0.28, -0.01, 0.19]),
      cloud([-0.52, -0.03, 0.16], [-0.28, 0.04, 0.23], [0.02, 0.12, 0.30], [0.34, 0.03, 0.24], [0.58, -0.04, 0.15], [0.1, -0.08, 0.24]),
    ],
    wall: slab(1, 1, 1, 0.10, { k: 4, flat: 3 }), pane: slab(0.13, 0.16, 0.05, 0.022, { k: 3 }), door: slab(0.17, 0.27, 0.05, 0.03, { k: 3 }),
    cone: turned([[0, 0], [0.86, 0], [0.98, 0.03], [0.96, 0.10], [0.5, 0.58], [0.12, 0.95], [0.05, 1.0], [0, 1.01]], 30),
    drum: turned([[0, 0], [0.5, 0], [0.5, 0.4], [0.5, 1], [0, 1]], 30),
    trunk: turned([[0, 0], [0.05, 0], [0.036, 0.2], [0.034, 0.5], [0, 0.5]], 14),
    daisy: petals(7, 0.050, 0.036, 0.021),
    pebbles: together([[-0.09, 0, 0.055], [0.02, 0.05, 0.07], [0.11, -0.02, 0.045]].map(([x, z, r]) => at(squashed(ball(1, 12), r, r * 0.6, r * 0.9), x, 0, z))),
  };
  return parts;
}
export function warm() { model(); }

// ---- a pair of pipes ----
class Pipes {
  constructor(set, self) {
    const m = model();
    this.set = set;
    const pipe = (own) => {
      const p = set.root.add(new Piece());
      const it = p.add(new Piece());
      it.add(new Piece(m.pipe, { colour: CLAY.grass, self: own, lump: 0.007, wax: 1.35 }), new Piece(m.dark, { colour: '#22400f', self: own, lump: 0, wax: 0.2 }).put(0, -0.28, 0));
      return { p, it };
    };
    this.low = pipe(self); this.high = pipe(-1);
    this.high.it.turn[2] = Math.PI;
    this.come = new Spring(15, 0.55, 1); this.sway = new Spring(20, 0.22); this.lip = new Spring(18, 0.3);
    this.pipe = null; this.gone = 0;
  }
  take(pipe, still) {
    this.pipe = pipe; this.gone = 0; this.past = false;
    this.sway.jump(0); this.lip.jump(0);
    this.x = pipe.x; this.gap = pipe.gap;
    // one that turns up in the middle of the court comes up out of the ground
    const inside = pipe.x < this.set.w * 100;
    this.come.jump(1); if (inside && !still) { this.come.x = 0; this.come.v = 0; }
  }
}

// ---- the sky ----
export default class FlappyClay extends Show {
  constructor(field) {
    super(field);
    const m = model(), { w, h } = this, wide = w > 6;
    this.wide = wide;
    this.floor = -h / 2;
    this.front = 0; this.back = -3.4;
    this.eye = [0, 0.45, 10];
    this.hush = CLAY.tomato;
    this.soft = 0.014; this.lift = 0.02; this.snug = 2.9;
    const put = (into, shape, look, x, y, z, s = 1) => { const p = into.add(new Piece(shape, look)).put(x, y, z); p.size = Array.isArray(s) ? s : [s, s, s]; return p; };

    // the sky is one sheet. Little of a shadow shows on it, or on the town: a
    // dark bar up there would look like something to steer round
    put(this.root, slab(w * 2 + 2, h * 2.2, 0.4, 0.1, { k: 3, flat: 34 }), { colour: SKY, lump: 0.016, wax: 0.35, deep: 0.55, shows: 0.22 }, 0, 0.4, -3.6);

    // the ground, two lengths of it end to end that take turns
    this.run = wide ? 12 : 8;
    const cell = 0.5, rows = 8;
    const ground = slab(this.run + 0.08, 0.5, cell * rows, 0.02, { k: 2, flat: 22 });
    this.ground = [0, 1].map(() => put(this.root, ground, { colour: '#f5e28c', second: '#ffd19a', third: '#e8b97e', kind: KIND.lawn, marks: [cell, this.run / cell + 2, rows, 0.6], lump: 0, wax: 0.6, deep: 0.6 }, 0, this.floor - 0.25, -1.55));

    // ---- what goes by ----
    // Each kind of thing at a pace of its own, the slower the further off, and
    // each coming round again once it is well out of sight.
    this.passing = [];
    const pass = (piece, x, pace, span) => { this.passing.push({ piece, x, pace, span }); return piece; };
    const stand = (y, z) => this.root.add(new Piece()).put(0, y, z);

    // clouds, on threads
    this.clouds = [];
    const skies = wide
      ? [[-4.6, 1.42, -2.6, 0.95, 0], [-2.1, 0.62, -2.2, 0.72, 1], [0.1, 1.55, -2.7, 1.05, 2], [2.0, 0.40, -2.35, 0.66, 1], [4.4, 0.72, -2.5, 0.9, 0], [6.4, 1.50, -2.65, 0.8, 1]]
      : [[-2.6, 1.40, -2.6, 0.80, 0], [-0.6, 0.55, -2.3, 0.62, 1], [1.5, 0.30, -2.4, 0.66, 2], [3.4, 1.30, -2.6, 0.72, 1]];
    for (const [x, y, z, k, n] of skies) {
      const g = stand(y, z), c = put(g, m.clouds[n], { colour: '#fffaf0', lump: 0.014, wax: 0.7, deep: 0.8, shows: 0.4 }, 0, 0, 0, k);
      const line = put(g, m.thread, { colour: CLAY.cream, lump: 0, shadow: false }, 0.04, 0.12, -0.02, [1, 3.4, 1]);
      pass(g, x, 0.10 + (z + 2.7) * 0.16, wide ? 13.2 : 8);
      this.clouds.push({ g, c, line, y, k, fall: new Spring(6.5 + Math.abs(x % 1.3), 0.52, 1) });
    }

    // the town
    this.town = [];
    const own = (g, y) => { this.town.push({ g, y, up: new Spring(9 + (this.town.length * 1.7) % 4, 0.5, 1) }); return g; };
    const house = (x, z, W, H, n, { tower = false, tall = false } = {}) => {
      const g = own(stand(this.floor, z), this.floor), wall = { colour: WALLS[n % 5], lump: 0.007, wax: 0.6, shows: 0.4 }, roof = { colour: ROOFS[n % 4], lump: 0.007, wax: 0.8, shows: 0.4 };
      if (tower) {
        put(g, m.drum, wall, 0, 0, 0, [W, H, W]); put(g, m.cone, roof, 0, H - 0.02, 0, [W * 0.66, W * 1.05, W * 0.66]);
      } else {
        put(g, m.wall, wall, 0, H / 2, 0, [W, H, 0.55]);
        if (tall) put(g, m.wall, roof, 0, H + 0.02, 0, [W * 1.14, 0.11, 0.64]);
        else { const s = W * 0.80; const up = g.add(new Piece()).put(0, H - 0.01, 0); up.size = [1, 0.62, 1]; const t = put(up, m.wall, roof, 0, 0, 0, [s, s, 0.62]); t.turn[2] = Math.PI / 4; }
        if (!tall) put(g, m.wall, wall, W * 0.24, H + 0.24, -0.05, [0.10, 0.26, 0.10]);
      }
      const face = tower ? W / 2 - 0.02 : 0.27;
      const panes = [];
      if (tall) for (let r = 0; r < Math.floor((H - 0.35) / 0.25); r++) for (const s of [-1, 1]) panes.push(at(m.pane, s * W * 0.22, H - 0.20 - r * 0.25, 0));
      else if (tower) panes.push(at(m.pane, 0, H * 0.66, 0));
      else panes.push(at(m.pane, W * 0.24, H * 0.52, 0));
      put(g, together(panes), { colour: '#ffd84f', lump: 0, wax: 1.4 }, 0, 0, face);
      put(g, m.door, { colour: ROOFS[(n + 1) % 4], lump: 0.002 }, tall || tower ? 0 : -W * 0.20, 0.11, face, tower ? 0.8 : 1);
      return pass(g, x, 0.34, wide ? 13.6 : 9);
    };
    const tree = (x, z, k, n) => {
      const g = own(stand(this.floor, z), this.floor);
      put(g, m.trunk, { colour: '#b98a63', lump: 0.004 }, 0, 0, 0, [k * 1.2, k, k * 1.2]);
      if (n % 2) { put(g, m.cone, { colour: LEAVES[n % 3], lump: 0.012, wax: 0.6, shows: 0.4 }, 0, 0.18 * k, 0, [0.26 * k, 0.72 * k, 0.26 * k]); }
      else { const t = put(g, m.bush, { colour: LEAVES[n % 3], lump: 0.014, wax: 0.6, shows: 0.4 }, 0, 0.56 * k, 0, [0.26 * k, 0.27 * k, 0.24 * k]); t.turn[1] = n; }
      return pass(g, x, 0.34, wide ? 13.6 : 9);
    };
    if (wide) {
      house(-6.2, -2.55, 0.74, 0.62, 0); house(-5.2, -2.7, 0.52, 1.18, 3, { tall: true }); house(-4.2, -2.5, 0.80, 0.56, 1); house(-2.6, -2.6, 0.46, 0.92, 2, { tower: true });
      house(-1.7, -2.5, 0.78, 0.60, 4); house(-0.1, -2.7, 0.56, 1.34, 0, { tall: true }); house(0.8, -2.5, 0.72, 0.54, 3); house(2.4, -2.55, 0.82, 0.62, 2);
      house(3.3, -2.7, 0.44, 1.02, 1, { tower: true }); house(4.9, -2.55, 0.76, 0.58, 0); house(5.8, -2.7, 0.54, 1.24, 4, { tall: true });
      [[-6.75, 0.9, 1], [-3.4, 1.05, 0], [-3.05, 0.8, 3], [-0.9, 1, 2], [1.5, 0.95, 1], [1.85, 0.75, 4], [4.05, 1.05, 0], [6.55, 0.9, 2]].forEach(([x, k, n]) => tree(x, -2.3, k, n));
    } else {
      house(-3.9, -2.55, 0.74, 0.60, 0); house(-2.9, -2.7, 0.52, 1.16, 3, { tall: true }); house(-1.3, -2.5, 0.78, 0.56, 1); house(-0.3, -2.6, 0.46, 0.92, 2, { tower: true });
      house(1.3, -2.5, 0.76, 0.60, 4); house(2.3, -2.7, 0.54, 1.24, 0, { tall: true }); house(3.3, -2.5, 0.72, 0.56, 2);
      [[-2.15, 1, 0], [0.5, 0.95, 1], [-4.5, 0.9, 2], [4.0, 0.9, 3]].forEach(([x, k, n]) => tree(x, -2.3, k, n));
    }
    // a hedge along the foot of it
    const span = wide ? 14 : 9.6;
    for (let k = 0, n = Math.round(span / 0.62); k < n; k++) {
      const r = 0.27 + 0.09 * Math.sin(k * 2.4), g = own(stand(this.floor - 0.03, -1.98 - (k % 2) * 0.1), this.floor - 0.03);
      put(g, m.bush, { colour: LEAVES[k % 3], lump: 0.016, wax: 0.6, shows: 0.55 }, 0, 0, 0, [r * 1.35, r, r * 0.8]);
      pass(g, (k / n - 0.5) * span, 0.52, span);
    }
    // and what lies on the ground, which goes by with it
    for (let k = 0, n = wide ? 13 : 9; k < n; k++) {
      const g = stand(this.floor, -0.55 - ((k * 0.618) % 1) * 0.95), s = 0.9 + 0.3 * Math.sin(k * 3.7);
      if (k % 3) { put(g, m.daisy, { colour: '#fffaf0', lump: 0.002 }, 0, 0.02, 0); put(g, m.bit, { colour: CLAY.yolk, lump: 0.001 }, 0, 0.032, 0, [0.030, 0.022, 0.030]); g.turn = [0.5, k, 0]; }
      else put(g, m.pebbles, { colour: k % 2 ? CLAY.putty : CLAY.rose, lump: 0.003 }, 0, 0.02, 0);
      g.size = [s, s, s];
      pass(g, (k / n - 0.5) * (this.run + 0.6) + 0.2 * Math.sin(k * 5), 1, this.run + 0.6);
    }

    // ---- the sun ----
    this.sunAt = wide ? [3.55, 1.52, -2.5] : [2.02, 1.50, -2.5];
    const sun = this.sun = { piece: this.root.add(new Piece()), fall: new Spring(7, 0.45, 1), hop: new Spring(14, 0.3), open: new Spring(16, 0.7), mood: new Spring(10, 0.8, 0.6), blink: 2 };
    sun.piece.size = wide ? [1.1, 1.1, 1.1] : [0.86, 0.86, 0.86];
    sun.rays = put(sun.piece, m.rays, { colour: CLAY.orange, lump: 0.004, wax: 1.2, shows: 0.3 }, 0, 0, -0.06);
    put(sun.piece, m.sun, { colour: CLAY.yolk, self: 8, lump: 0.007, wax: 1.3, shows: 0.3 }, 0, 0, 0);
    put(sun.piece, m.thread, { colour: CLAY.cream, lump: 0, shadow: false }, 0, 0.36, -0.06, [1, 3, 1]);
    sun.face = new Face(sun.piece, {
      k: 1.42, self: 8, lid: CLAY.yolk, eyes: [0.088, 0.075], eye: [0.080, 0.086, 0.066], cheeks: [0.178, -0.030], mouth: [0.090, -0.082],
      on: (x, y, lift) => [x, y, 0.26 * Math.sqrt(Math.max(0.05, 1 - (x * x + y * y) / 0.16)) + lift],
    });

    // ---- the pipes ----
    this.pairs = Array.from({ length: 7 }, (_, k) => new Pipes(this, k));

    // ---- the bird ----
    const bird = this.bird = this.root.add(new Piece());
    const b = this.body = bird.add(new Piece()); b.turn[1] = YAW;
    const mine = { self: 7, lump: 0.003, wax: 1.4, deep: 0.7 };
    put(b, m.body, { ...mine, colour: CLAY.yolk }, 0, 0, 0);
    put(b, m.belly, { ...mine, colour: CLAY.cream }, 0, -0.052, 0.042);
    this.tuft = put(b, m.tuft, { ...mine, colour: CLAY.orange }, 0, 0.130, -0.01);
    this.tail = put(b, m.tail, { ...mine, colour: CLAY.orange }, 0, 0.030, -0.160);
    this.beak = b.add(new Piece()).put(0, -0.012, 0.150);
    this.jaws = [1, -1].map((s) => put(this.beak, m.beak, { ...mine, colour: s > 0 ? CLAY.orange : CLAY.tomato, deep: 0.4 }, 0, s * 0.010, 0.020, s > 0 ? 1 : [0.82, 0.8, 0.84]));
    this.feet = [-1, 1].map((s) => put(b, m.foot, { ...mine, colour: CLAY.orange }, s * 0.050, -0.112, -0.005, 0.78));
    this.wings = [-1, 1].map((s) => { const p = b.add(new Piece()).put(s * 0.120, 0.012, -0.012); const q = put(p, m.wing, { ...mine, colour: CLAY.cream }, 0, 0, 0); if (s < 0) q.turn[1] = Math.PI; return { s, p, q }; });
    this.face = new Face(b, {
      k: 0.86, self: 7, lid: CLAY.yolk, mouth: null, eyes: [0.080, 0.078], eye: [0.080, 0.086, 0.066], cheeks: [0.128, -0.016], pupil: 0.66,
      on: (x, y, lift) => [x, y, 0.168 * Math.sqrt(Math.max(0.06, 1 - (x / 0.148) ** 2 - (y / 0.140) ** 2)) + lift],
    });
    this.dizzy = new Stars(this.root, 4, 0.95);
    this.bagOf(26);
    this.root.add(this.sign);

    this.standins = [...this.pairs.map(() => ({ a: [0, 0, 0], b: [0, 0, 0], r: 0, c: linear(CLAY.grass) })), { a: [0, 0, 0], r: 0.14, c: linear(CLAY.yolk) }, { a: [0, 0, 0], r: 0.4, c: linear(CLAY.yolk) }];
    this.pop = new Spring(14, 0.5, 1);
    this.beat_ = new Spring(26, 0.34, 0.25);   // the wings
    this.puffed = new Spring(20, 0.36);        // stretched by a flap, squashed by a landing
    this.gape = new Spring(24, 0.6);
    this.over = new Spring(9, 0.6);            // over it goes
    this.aside = new Spring(9, 0.8);
    this.behind = new Spring(7, 1);
    this.lean = new Spring(18, 0.8);
    this.ey = new Spring(4, 1);
    this.odo = 3;
    this.fresh();
  }

  fresh() {
    this.was = null; this.shock = 0; this.landed = false; this.high = 0.25; this.blink = 1.5;
    for (const q of this.pairs || []) { q.pipe = null; q.gone = 0; }
    for (const q of [this.over, this.aside, this.behind, this.puffed, this.gape]) q?.jump(0);
    // the sky is let down, and the town comes up, each thing in its own time
    if (this.clouds && this.puff.x < 0.5) {
      for (const c of this.clouds) { c.fall.x = 0; c.fall.v = 0; }
      for (const t of this.town) { t.up.x = 0; t.up.v = 0; }
      this.sun.fall.x = 0; this.sun.fall.v = 0;
    } else if (this.clouds) for (const s of [...this.clouds.map((c) => c.fall), ...this.town.map((t) => t.up), this.sun.fall]) s.jump(1);
  }

  through(u, v) { return { x: u * this.w * 100, y: v * this.h * 100 }; }
  X(x) { return x / 100 - this.w / 2; }
  Y(y) { return this.h / 2 - y / 100; }

  act(g, dt) {
    const puff = this.tick(dt), { beat, pose: t, still, w, h } = this;
    this.speak(g, ['GAME OVER', this.wide ? 0.72 : 0.5]);
    const playing = g.state === 'playing' || g.state === 'demo', over = g.state === 'ended', idle = g.state === 'idle';
    const here = this.puff.to;
    const spring = (s, to) => { s.to = to; return still ? (s.x = to) : s.step(dt); };

    // ---- the world goes by ----
    if ((playing || idle) && !still) this.odo += (SPEED / 100) * dt;
    else if (playing) this.odo += (SPEED / 100) * dt;
    const L = this.run, m = this.odo % L;
    this.ground[0].at[0] = -m; this.ground[1].at[0] = L - m;
    for (const { piece, x, pace, span } of this.passing) {
      const X = (((x - this.odo * pace) % span) + span * 1.5) % span - span / 2;
      piece.at[0] = X;
      piece.hidden = Math.abs(X) > w / 2 * (1 - piece.at[2] / 10) + 0.95;
    }
    for (const c of this.clouds) {
      const down = spring(c.fall, here);
      c.g.at[1] = c.y + (1 - down) * 2.6 + (still ? 0 : 0.018 * Math.sin(t * 0.9 + c.y * 9));
      c.g.turn[2] = still ? 0 : 0.03 * Math.sin(t * 0.8 + c.k * 20);
    }
    for (const q of this.town) { const up = Math.max(0.02, spring(q.up, here)); q.g.size = [mix(0.6, 1, Math.min(1, up)), up, 1]; }

    // ---- what just happened ----
    const cx = this.X(g.x + BIRD / 2);
    let cy = this.Y(g.y + BIRD / 2);
    const last = this.was;
    const anew = !last || (last.state === 'ended' && !over) || (playing && Math.abs(g.y - last.y) > 45);
    if (anew) {
      this.shock = 0; this.landed = false;
      this.over.jump(0); this.aside.jump(0); this.behind.jump(0);
      if (last && !still) { this.pop.x = 0.2; this.pop.v = 0; }
    }
    const flapped = last && !over && g.vy < 0 && g.vy < last.vy - 60;
    if (flapped || (last?.state === 'idle' && playing)) {
      this.beat_.v = -34; this.puffed.v += 3.4;
      this.crumbs([cx - 0.06, cy - 0.14, -0.1], [-0.5, -0.9, -0.2], ['#fffaf0', '#e9f7ff'], g.isDemo ? 1 : 2);
    }
    this.was = { y: g.y, vy: g.vy, state: g.state };
    const nearest = (f) => this.pairs.find((q) => q.pipe && f(q));
    if (over && !this.shock) {
      this.shock = 1;
      const q = nearest((p) => g.x + BIRD > p.pipe.x - 2 && g.x < p.pipe.x + PIPE + 2);
      // where it comes down: in the mouth of the lower pipe if it is over it,
      // or else on the ground beside
      this.rest = this.floor + 0.155; this.aside.to = 0; this.inside = null; this.behind.to = -0.62;
      if (q) {
        const mid = this.X(q.pipe.x + PIPE / 2), off = cx - mid;
        q.sway.v = off < 0 ? -1.3 : 1.3; q.lip.v = 3;
        if (Math.abs(off) < 0.215) { this.rest = this.Y(q.pipe.gap + GAP / 2) + 0.045; this.aside.to = -off; this.behind.to = 0; this.inside = q; }
        else this.aside.to = Math.sign(off) * (0.40 - Math.abs(off));
      }
      this.over.to = 1;
      this.gape.v += 12; this.puffed.v -= 5;
      this.crumbs([cx + 0.1, cy, 0.1], [-0.9, 0.7, 0.6], [CLAY.yolk, CLAY.cream, CLAY.orange], 12);
      this.sun.hop.v += 2.6;
      // the words stand where the bird will not be
      this.high = this.rest > -0.75 ? (this.rest > 0 ? -0.95 : 0.85) : 0.30;
    }
    if (!over) this.over.to = 0;

    // ---- the pipes ----
    for (const q of this.pairs) if (q.pipe && !g.pipes.includes(q.pipe)) { q.gone = q.x > -PIPE && !still ? 0.3 : 0; q.pipe = null; }
    for (const p of g.pipes) {
      if (this.pairs.some((q) => q.pipe === p)) continue;
      const free = this.pairs.find((q) => !q.pipe && q.gone <= 0) || this.pairs.find((q) => !q.pipe);
      free?.take(p, still || !last);
    }
    this.pairs.forEach((q, k) => {
      const stand = this.standins[k];
      if (!q.pipe) q.gone -= dt;
      const show = q.pipe || q.gone > 0;
      q.low.p.hidden = q.high.p.hidden = !show;
      if (!show) { stand.r = 0; return; }
      if (q.pipe) { q.x = q.pipe.x; q.gap = q.pipe.gap; }
      const x = this.X(q.x + PIPE / 2), top = this.Y(q.gap - GAP / 2), low = this.Y(q.gap + GAP / 2);
      const come = spring(q.come, q.pipe ? 1 : 0), away = (1 - come) * 2.4;
      const sway = still ? 0 : q.sway.step(dt), lip = still ? 0 : q.lip.step(dt);
      if (q.pipe && !q.past && q.pipe.x + PIPE < g.x) { q.past = true; if (!still) { q.lip.v += 3.2; if (!g.isDemo) { this.sun.hop.v += 1.6; this.sun.open.v += 9; } } }
      // thin as the drawing at first, and then round
      const deep = clamp(puff, 0.06, 1.12);
      const place = (o, y, dir) => {
        o.p.put(x, dir > 0 ? this.floor : h / 2, 0);
        o.p.turn[2] = sway * 0.05 * dir;
        o.it.put(0, y - o.p.at[1] - away * dir, 0);
        o.it.size = [1 + lip * 0.06, 1, deep * (1 + lip * 0.06)];
      };
      place(q.low, low, 1); place(q.high, top, -1);
      const seen = 1 - smooth(w / 2 - 0.5, w / 2 + 0.3, Math.abs(x));
      stand.a = [x, this.floor, 0]; stand.b = [x, low - away - 0.1, 0]; stand.r = 0.2 * seen * clamp(puff, 0, 1);
    });

    // ---- the bird ----
    const tilt = idle ? (still ? 0 : 0.05 * Math.sin(t * 3)) : -clamp(g.vy / 700, -0.45, 1.1);
    const lean = this.lean; lean.to = tilt; if (still) lean.x = tilt; else lean.step(dt);
    const flip = still ? this.over.to : this.over.step(dt), aside = still ? this.aside.to : this.aside.step(dt), behind = still ? this.behind.to : this.behind.step(dt);
    if (over) {
      cy = Math.max(cy, this.rest);
      if (cy <= this.rest + 0.001 && !this.landed) {
        this.landed = true;
        if (!still) { this.puffed.v -= 13; if (this.inside) this.inside.lip.v += 5; }
        this.crumbs([cx + aside, this.rest - 0.08, 0.1 + behind], [0, 1, 0.4], this.inside ? [CLAY.grass, CLAY.yolk] : ['#f5e28c', '#ffd19a', CLAY.cream], 8);
      }
    }
    const pulled = still ? 0 : this.puffed.step(dt), come = still ? 1 : clamp(this.pop.step(dt), 0.05, 1.3);
    this.pop.to = 1;
    const wing = still ? 0.25 : this.beat_.step(dt);
    this.beat_.to = over ? (this.landed ? -0.15 : 1.0) : clamp(0.15 + g.vy / 620, -0.1, 0.85) + (idle ? 0.55 * Math.sin(this.t * 9) : 0);
    const big = 1.1 * come * mix(0.8, 1, clamp(puff, 0, 1));
    this.bird.put(cx + aside, cy, 0.02 + behind);
    this.bird.turn[2] = mix(lean.x, Math.PI * 0.94, flip) ;
    this.bird.size = [big * (1 - pulled * 0.35), big * (1 + pulled * 0.55), big * (1 - pulled * 0.2) * clamp(puff, 0.08, 1.1)];
    this.body.turn[1] = mix(YAW, 0.35, flip);
    for (const { s, p } of this.wings) p.turn[2] = s * clamp(wing, -1.25, 1.35);
    this.tail.turn[0] = 0.15 - clamp(g.vy / 900, -0.4, 0.5);
    this.feet.forEach((f, k) => { f.turn[0] = over ? (this.landed ? 0.25 * (k ? 1 : -1) + (still ? 0 : 0.18 * Math.sin(t * 5 + k * 2) * (1 - smooth(1.2, 2.4, this.sinceDown || 0))) : 0.9 * Math.sin(this.t * 22 + k * 3)) : 0.65 + clamp(-g.vy / 900, -0.4, 0.5); });
    this.sinceDown = this.landed ? (this.sinceDown || 0) + dt : 0;
    const danger = nearest((q) => !q.past && q.x - g.x < 90 && q.x - g.x > -50);
    this.gape.to = over ? 0.8 : g.vy > 330 ? 0.75 : danger ? 0.30 : g.vy < -250 ? 0.35 : 0.04;
    const gape = clamp(still ? this.gape.to : this.gape.step(dt), 0, 1.1);
    this.jaws[0].turn[0] = -0.42 * gape; this.jaws[1].turn[0] = 0.55 * gape;
    if (beat) {
      this.blink -= 1 / TWOS;
      if (this.blink < -0.1) this.blink = 1.6 + Math.random() * 3;
      const own = ([x, y, z]) => { const c = Math.cos(this.body.turn[1]), q = Math.sin(this.body.turn[1]); return [x * c - z * q, y, x * q + z * c]; };
      const next = nearest((q) => !q.past), aim = next ? [Math.max(0.5, this.X(next.x) - cx), this.Y(next.gap) - cy, 0] : [1, 0, 0];
      const to = own(norm(aim)), eye = own([0, 0, 1]);
      this.face.set({ look: norm([0, 1, 2].map((k) => to[k] * 0.62 + eye[k] * (idle ? 1.2 : 0.78))), open: 0, smile: 0, lid: this.blink < 0 && !over ? 1 : g.vy > 330 || danger ? -0.1 : 0.10, out: over });
    }
    this.standins[7].a = this.bird.at; this.standins[7].r = 0.15 * big;
    this.dizzy.piece.put(cx + aside, cy + 0.20, 0.10 + behind);
    this.dizzy.go(t, over && this.landed ? clamp((this.sinceDown || 0) * 3 + (still ? 1 : 0), 0, 1) : 0);

    // ---- the sun ----
    const sun = this.sun, down = spring(sun.fall, here), hop = still ? 0 : sun.hop.step(dt);
    const [sx, sy, sz] = this.sunAt;
    sun.piece.put(sx, sy + (1 - down) * 2.4 + hop * 0.16, sz);
    sun.piece.turn[2] = still ? 0 : 0.04 * Math.sin(t * 0.9);
    sun.open.to = over ? 0.85 : 0.04; sun.mood.to = over ? -0.9 : 0.75;
    if (still) { sun.open.x = sun.open.to; sun.mood.x = sun.mood.to; } else { sun.open.step(dt); sun.mood.step(dt); }
    if (beat) {
      sun.rays.turn[2] = still ? 0 : t * 0.22;
      sun.blink -= 1 / TWOS;
      if (sun.blink < -0.1) sun.blink = 2 + Math.random() * 3;
      sun.face.set({ look: norm([(cx - sx) * 0.55, (cy - sy) * 0.5, 2.0]), open: clamp(sun.open.x, 0, 1), smile: sun.mood.x, lid: sun.blink < 0 ? 1 : over ? 0 : 0.14 });
    }
    this.standins[8].a = sun.piece.at; this.standins[8].r = 0.40 * sun.piece.size[0];

    this.scatter(dt, this.floor);
    this.sign.put(0, g.state === 'paused' ? (cy > 0.2 ? -0.75 : 0.85) : this.high, 0.42);
    this.spell(dt);
    this.ey.to = clamp(cy * 0.07, -0.12, 0.12);
    this.eye[1] = 0.45 + (still ? 0 : this.ey.step(dt));
  }
}
