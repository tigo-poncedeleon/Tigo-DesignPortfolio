// play/clay-cast.js — what everyone in the games' sets has in common: a face.
//
// Two white eyes with a black pupil that has a slice out of it, lips that are
// one blue coil, a dark mouth behind them with two teeth, and pink cheeks. It
// is stuck onto whatever `on` says the skin is, a bean, a cactus, the front of
// a snake, so the same few pieces make every one of them a relative.
//
// And what every set has in common: how it comes and goes when the switch is
// thrown, the clock its acting is held to, the crumbs that fly, and the coil
// letters that say what the game has to say (Show, at the foot).

import { CLAY, TWOS } from './clay.js';
import { Piece, Coil, KIND, ball, slab, together, norm, theStudio } from './clay-kit.js';
import { words } from './clay-type.js';

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

export class Spring {
  constructor(w, z, v = 0) { this.w = w; this.z = z; this.x = this.to = v; this.v = 0; }
  step(dt) {
    for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 1 / 240) {
      const h = Math.min(left, 1 / 240);
      this.v += (this.w * this.w * (this.to - this.x) - 2 * this.z * this.w * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  jump(v) { this.x = this.to = v; this.v = 0; return this; }
}

// A ball pulled to a size of its own, with normals to match.
export function lump(x, y, z, seg = 26) {
  const b = ball(1, seg), p = b.p.slice(), n = b.n.slice();
  for (let k = 0; k < p.length; k += 3) {
    p[k] *= x; p[k + 1] *= y; p[k + 2] *= z;
    const m = norm([n[k] / x, n[k + 1] / y, n[k + 2] / z]);
    n[k] = m[0]; n[k + 1] = m[1]; n[k + 2] = m[2];
  }
  return { p, n, i: b.i };
}

// Any shape pulled the same way.
export function squashed(s, x, y, z) {
  const p = s.p.slice(), n = s.n.slice();
  for (let k = 0; k < p.length; k += 3) {
    p[k] *= x; p[k + 1] *= y; p[k + 2] *= z;
    const m = norm([n[k] / x, n[k + 1] / y, n[k + 2] / z]);
    n[k] = m[0]; n[k + 1] = m[1]; n[k + 2] = m[2];
  }
  return { p, n, i: s.i };
}
// So many of them round a middle, lying flat: a daisy, a bloom, a star.
export const petals = (n, r, x, z) => together(Array.from({ length: n }, (_, k) => {
  const a = (k / n) * TAU, s = squashed(ball(1, 12), x, 0.020, z), c = Math.cos(a), q = Math.sin(a);
  const p = s.p.slice(), m = s.n.slice();
  for (let j = 0; j < p.length; j += 3) {
    const X = p[j] + r, Z = p[j + 2]; p[j] = X * c - Z * q; p[j + 2] = X * q + Z * c;
    const A = m[j], B = m[j + 2]; m[j] = A * c - B * q; m[j + 2] = A * q + B * c;
  }
  return { p, n: m, i: s.i };
}));

// A flat piece filling a mouth, cut to its lips each time they move.
export class Fill {
  constructor(count) {
    this.p = new Float32Array((count + 1) * 3);
    this.n = new Float32Array((count + 1) * 3);
    this.i = new Uint16Array(Array.from({ length: count }, (_, k) => [0, k + 1, ((k + 1) % count) + 1]).flat());
    this.moves = true; this.version = 0;
  }
  lay(pts, back) {
    const c = [0, 1, 2].map((q) => pts.reduce((n, p) => n + p[q], 0) / pts.length);
    [[c[0], c[1], c[2] + back * 0.6], ...pts.map((p) => [p[0], p[1], p[2] + back])].forEach((p, k) => {
      this.p.set(p, k * 3); this.n.set([0, 0, 1], k * 3);
    });
    this.version++;
  }
}

let parts = null;
const model = () => (parts ||= { eye: ball(1, 32), ball: ball(1, 24), tooth: slab(0.05, 0.045, 0.03, 0.012, { k: 3 }) });

// `on(x, y, lift)`: the point of the skin that far across and up, and how far
// off it to stand. `k` sizes the whole face. The rest say where things go,
// at k = 1, and what colour the lids are, which is the skin's.
export class Face {
  constructor(body, {
    on, k = 1, self = -1, lid = CLAY.skin, lips = CLAY.cobalt, blush = CLAY.blush,
    eyes = [0.083, 0.145], eye = [0.076, 0.082, 0.07], pupil = 0.62,
    cheeks = [0.150, 0.045], mouth = [0.076, -0.012], teeth = true,
  }) {
    const m = model();
    Object.assign(this, { on, k, pupil, mouth });
    this.eyes = [-1, 1].map((s) => {
      const e = new Piece(m.eye, { colour: '#fffdf6', second: lid, kind: KIND.eye, marks: [pupil, 2, 0, 0], wax: 2.2, self, lump: 0, gaze: [0, 0, 1] });
      e.put(...on(s * eyes[0] * k, eyes[1] * k, -0.006 * k));
      e.size = eye.map((v) => v * k);
      return body.add(e);
    });
    if (cheeks) for (const s of [-1, 1]) {
      const c = body.add(new Piece(m.ball, { colour: blush, self, lump: 0, wax: 0.6 }));
      c.put(...on(s * cheeks[0] * k, cheeks[1] * k, -0.012 * k));
      c.size = [0.036 * k, 0.034 * k, 0.03 * k];
    }
    if (!mouth) return;
    this.lips = new Coil(22, { closed: true, around: 10 });
    this.dark = new Fill(22);
    body.add(new Piece(this.lips, { colour: lips, self, lump: 0, deep: 0.5, wax: 1.4 }), new Piece(this.dark, { colour: CLAY.liver, self, lump: 0, deep: 0.3, shadow: false }));
    this.teeth = teeth ? [-1, 1].map((s) => { const t = body.add(new Piece(m.tooth, { colour: '#fffbef', self, lump: 0, deep: 0.2, wax: 1.6 })); t.size = [k, k, k]; t.side = s; return t; }) : [];
    this.set({ look: [0, 0, 1], open: 0, smile: 0.4, lid: 0 });
  }
  // look: where, in its own space. open and smile: the mouth. lid: 0 wide, 1
  // shut. out: it has been knocked silly, and its eyes have come apart.
  set({ look, open, smile, lid, out = false, tilt = 0 }) {
    const { k, on, mouth } = this;
    this.eyes.forEach((e, n) => {
      e.look.gaze = out ? norm([n ? 0.5 : -0.5, 0.45, 1]) : look;
      e.look.marks = [out ? this.pupil * 0.68 : this.pupil, mix(1.25, -1.2, lid), (n ? -1 : 1) * (1 + tilt), 0];
    });
    if (!mouth) return;
    const w = mix(mouth[0], mouth[0] * 0.66, open) + 0.012 * Math.max(0, smile), h = mix(0.012, 0.062, open), at = mouth[1] - open * 0.018;
    const pts = Array.from({ length: 22 }, (_, n) => {
      const a = (n / 22) * TAU, x = Math.cos(a) * w;
      const y = at + Math.sin(a) * h * (Math.sin(a) > 0 ? 1 - 0.25 * Math.exp(-((x / w) ** 2) / 0.06) : 1) + smile * 0.05 * ((x / w) ** 2 - 0.45);
      return on(x * k, y * k, 0.012 * k);
    });
    this.lips.lay(pts, 0.0175 * k);
    this.dark.lay(pts, 0.002 * k);
    for (const t of this.teeth) {
      t.hidden = open < 0.22;
      t.put(...on(t.side * 0.024 * k, (at - h * 0.62 - smile * 0.018) * k, 0.008 * k));
      t.turn[1] = t.side * 0.12;
    }
  }
}

// What goes round a head that has hit something.
let star = null;
export class Stars {
  constructor(into, count = 4, size = 1) {
    this.piece = into.add(new Piece());
    this.size = size;
    this.all = Array.from({ length: count }, () => this.piece.add(new Piece(star ||= petals(5, 0.030, 0.036, 0.019), { colour: CLAY.yolk, lump: 0.001, wax: 1.6 })));
    this.go(0, 0);
  }
  // t: the time; how: from 0, not there, to 1
  go(t, how) {
    this.piece.hidden = how < 0.15;
    this.all.forEach((q, k) => {
      const a = t * 4.2 + (k / this.all.length) * TAU, s = this.size, z = 1.35 * s * clamp((how - 0.15) * 2, 0, 1);
      q.put(Math.cos(a) * 0.23 * s, 0.05 + Math.sin(a) * 0.085 * s, -Math.sin(a) * 0.14 * s); q.turn = [Math.PI / 2, 0, a * 0.6]; q.size = [z, z, z];
    });
  }
}

// ---- a set, and a game on it ----
// The game is one of the flat ones, untouched, told of sixty times a second.
// A set only stages it: act() reads what the game is up to and moves the
// pieces, and draw() has them shot and printed on the game's own canvas.
//
//   arrive   for a new game: a set is used again rather than built twice.
//            `now`, it is simply there; otherwise it comes up out of the
//            flat drawing, which is still under it until it covers it
//   rise     and sink: the switch, thrown one way and the other
//   puff     how far from flat to round it is, on a spring, for the set to
//            use as it likes
export class Show {
  constructor(field) {
    this.studio = theStudio();
    this.w = field.w / 100; this.h = field.h / 100;
    this.root = new Piece();
    this.puff = new Spring(13, 0.52, 0.03);
    this.puff.to = 1;
    this.fade = 0;
    this.t = Math.random() * 10;
    this.twos = -1;
    this.sign = new Piece();
    this.signed = '';
    this.crumb = ball(1, 14);
    this.bits = [];
  }
  arrive({ now = false, still = false } = {}) {
    this.still = still;
    for (const b of this.bits) b.life = 0;
    this.signed = ''; this.sign.kids = [];
    this.puff.x = now ? 1 : 0.03; this.puff.v = 0;
    this.fade = now ? 1 : 0;
    this.fresh();
    this.rise();
    return this;
  }
  fresh() {}
  // pressed flat again, and then no longer there (draw() says so)
  sink() { this.puff.w = 20; this.puff.z = 0.9; this.puff.to = 0; }
  rise() { this.puff.w = 13; this.puff.z = 0.52; this.puff.to = 1; }
  get covers() { return this.fade >= 1; }

  // The clock. What is acted is held for a twelfth of a second at a time:
  // `beat` is whether this frame starts a new pose, `pose` the time it holds.
  tick(dt) {
    this.t += dt;
    const twos = Math.floor(this.t * TWOS);
    this.beat = twos !== this.twos || this.still;
    this.twos = twos;
    if (this.beat || this.pose == null) this.pose = this.t;
    const puff = this.still ? 1 : this.puff.step(dt), out = this.puff.to === 0;
    this.fade = clamp(this.fade + (out ? -(puff < 0.35 ? dt : 0) : dt) / 0.16, 0, 1);
    if (this.still) this.fade = out ? 0 : 1;
    return puff;
  }

  // ---- crumbs ----
  bagOf(count) {
    this.bits = Array.from({ length: count }, () => {
      const p = this.root.add(new Piece(this.crumb, { lump: 0.004 }));
      p.hidden = true;
      return { p, life: 0, v: [0, 0, 0] };
    });
  }
  crumbs(at, dir, colours, count) {
    for (const b of this.bits) {
      if (!count) return;
      if (b.life > 0) continue;
      count--;
      b.life = 0.5 + Math.random() * 0.35;
      b.size = 0.018 + Math.random() * 0.026;
      b.p.paint(colours[(Math.random() * colours.length) | 0]);
      b.p.at = [at[0], at[1], at[2] + 0.05];
      b.v = [dir[0] * (0.6 + Math.random() * 2) + (Math.random() - 0.5) * 1.6, dir[1] * (0.6 + Math.random() * 1.6) + (Math.random() - 0.2) * 2.4, (dir[2] || 0) * (0.6 + Math.random() * 2) + (Math.random() - 0.3) * 1.8];
      b.p.hidden = false;
    }
  }
  scatter(dt, floor) {
    for (const q of this.bits) {
      if (q.life <= 0) { q.p.hidden = true; continue; }
      q.life -= dt;
      q.v[1] -= 9 * dt;
      q.p.at = q.p.at.map((v, j) => v + q.v[j] * dt);
      if (q.p.at[1] < floor + q.size) { q.p.at[1] = floor + q.size; q.v = [q.v[0] * 0.5, -q.v[1] * 0.3, q.v[2] * 0.5]; }
      const z = q.size * clamp(q.life / 0.18, 0, 1);
      q.p.size = [z, z * 0.85, z];
    }
  }

  // ---- the words ----
  // The count and a pause are said the same in every game; how it ended is
  // the game's own, as [text, size]. `hush` is the colour a pause is said in,
  // where cream would be lost.
  speak(g, ended) {
    const { tomato, yolk, cobalt, cream } = CLAY;
    if (g.state === 'countdown') this.say(String(g.count), [[cobalt, yolk, tomato][g.count - 1]], 1.15);
    else if (g.state === 'paused') this.say('PAUSED', [this.hush || cream], 0.6);
    else if (g.state === 'ended') this.say(ended[0], [tomato, yolk, cobalt], ended[1]);
    else this.say('');
  }
  // Coil letters standing in the middle of the court, dropped in one by one,
  // and squashed flat when they are done with.
  say(text, colours, size) {
    if (text === this.signed) return;
    this.signed = text;
    if (!text) { for (const l of this.sign.kids) { l.rest.gone = true; l.rest.s.to = 0; } return; }
    this.sign.kids = words(text, size, size * 0.125).map((l, k) => {
      const p = new Piece(l.shape, { colour: colours[k % colours.length], lump: 0.004, wax: 1.2 });
      p.at = l.at;
      p.rest = { tilt: 0.09 * Math.sin(k * 4.3 + 1), s: new Spring(15, 0.42), wait: k * 0.035 };
      p.size = [0.001, 0.001, 0.001];
      return p;
    });
  }
  spell(dt) {
    for (const l of this.sign.kids) {
      const r = l.rest;
      r.wait -= dt;
      if (this.still) r.s.x = r.gone ? 0 : 1;
      else if (r.gone) r.s.x = Math.max(0, r.s.x - dt / 0.12);
      else if (r.wait <= 0) { r.s.to = 1; r.s.step(dt); }
      const z = Math.max(0.001, r.s.x), wide = 1 + (1 - Math.min(1, z)) * 0.6;
      l.size = [z * wide, z, z];
      l.hidden = z < 0.01;
      l.turn = [0, 0, r.tilt + (this.still ? 0 : 0.025 * Math.sin(this.pose * 2.2 + l.at[0] * 3))];
    }
  }

  draw(game, surface, dt) {
    this.act(game, dt);
    if (this.puff.to === 0 && this.fade <= 0) return false;
    const { canvas, ctx } = surface, w = canvas.width, h = canvas.height;
    if (!this.studio.shoot(this, w, h, this.t)) return false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = this.fade;
    ctx.drawImage(this.studio.canvas, 0, 0, w, h, 0, 0, w, h);
    ctx.globalAlpha = 1;
    return true;
  }
}
