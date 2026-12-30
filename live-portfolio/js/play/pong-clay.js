// play/pong-clay.js — Pong, in clay.
//
// The game is pong.js's, untouched: the same court, the same paddles, the
// same ball, told where they are sixty times a second. This only stages it,
// so the switch can be thrown in the middle of a rally and the rally goes on.
//
//   the set      a lavender room with its corners thumbed round, open at the
//                front; the net is a row of cream pills pressed into its back
//   you          a fellow in a hat, with a jersey and a nose
//   the other    is "the computer", so it is one: a putty-coloured box with
//                its face on its screen, in pixels
//   both         are the paddles, exactly as tall as them, and get to the
//                ball by growing: they stand on the floor in big shoes, and
//                their legs are noodles as long as they need to be
//   the ball     is the only yellow thing in the room, with a coil round it
//                so you can see it spin
//
// The ball and the bodies move smoothly, since they are played. Faces, legs
// and the prints in the clay move on twos (clay.js), as animation.

import { CLAY, TWOS, linear } from './clay.js';
import { Piece, Coil, KIND, turned, ball, slab, through, bend, together, shifted, norm, theStudio } from './clay-kit.js';
import { Show, Face, Spring, lump, clamp, mix } from './clay-cast.js';

const U = 100;                 // the game's units to one of the set's
const HALF = 0.405;            // half a paddle
const BACK = -1.15;            // the back wall
const FRONT = 0.55;            // the window
// ---- the shapes the cast is modelled from, made once for every set ----
let parts = null;
function model() {
  if (parts) return parts;
  const girth = (t) => 0.2 * (1 - Math.abs(t) ** 3.4) ** (1 / 2.5) * (1 - 0.07 * t);
  const lo = -HALF, hi = 0.29;
  const bean = [];
  for (let k = 0; k <= 30; k++) {
    const t = -Math.cos((k / 30) * Math.PI);
    bean.push([k % 30 ? girth(t) : 0, mix(lo, hi, (t + 1) / 2)]);
  }
  const pad = (r, h, e, y = 0) => {   // a disc with a soft edge
    const p = [[0, y - h / 2]];
    for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + (k / 8) * Math.PI; p.push([r - e + e * Math.cos(a), y + (h / 2) * Math.sin(a)]); }
    return [...p, [0, y + h / 2]];
  };
  parts = {
    bean: turned(bean, 44),
    // how far out its skin is at a height, for sticking a face on
    out: (y) => girth(clamp(((y - lo) / (hi - lo)) * 2 - 1, -0.97, 0.97)),
    brim: turned(pad(0.25, 0.045, 0.022), 40),
    crown: turned([[0, 0], [0.158, 0], [0.160, 0.02], [0.150, 0.09], [0.146, 0.125], [0.132, 0.148], [0.09, 0.152], [0.03, 0.140], [0, 0.138]], 36),
    band: turned([[0.150, 0], [0.166, 0.006], [0.170, 0.024], [0.166, 0.044], [0.150, 0.05]], 36),
    ball: ball(1, 40),
    bit: ball(1, 14),
    disc: turned(pad(1, 1, 0.45), 28),
    case: slab(0.44, 0.755, 0.37, 0.075, { flat: 6 }),
    bezel: slab(0.375, 0.30, 0.10, 0.045, { flat: 2 }),
    glass: slab(0.285, 0.215, 0.08, 0.035, { flat: 2 }),
    pixel: slab(1, 1, 1, 0.16, { k: 3 }),
    slot: slab(0.20, 0.035, 0.03, 0.014, { k: 3 }),
    net: slab(0.085, 0.235, 0.10, 0.042, { k: 4 }),
    sole: slab(0.185, 0.055, 0.345, 0.026, { k: 4 }),
    // the upper of a shoe, a few lumps pressed together
    shoe: together([
      shifted(lump(0.082, 0.085, 0.13), [0, 0.075, 0.0]),
      shifted(lump(0.068, 0.10, 0.068), [0, 0.12, -0.075]),
    ]),
    toe: lump(0.088, 0.072, 0.085),
    lace: new Coil(9, { around: 8 }).lay(through([[-0.052, -0.006, 0], [-0.02, 0.018, 0], [0.02, 0.018, 0], [0.052, -0.006, 0]], 9), 0.0125),
  };
  return parts;
}
// ---- the legs and shoes, which both of them have ----
class Legs {
  constructor(set, side, { leg, shoe, toe, sole, lace, self }) {
    const m = model();
    this.side = side;
    this.legs = [-1, 1].map((s) => {
      const coil = new Coil(20, { around: 12 });
      const piece = new Piece(coil, { colour: leg, self, lump: 0.004, deep: 0.7 });
      const foot = new Piece();
      foot.add(
        new Piece(m.sole, { colour: sole, self: -1, lump: 0.004 }).put(0, 0.03, 0.02),
        new Piece(m.shoe, { colour: shoe, lump: 0.004 }),
        new Piece(m.toe, { colour: toe, lump: 0.004 }).put(0, 0.085, 0.105),
        ...[0, 1].map((k) => { const l = new Piece(m.lace, { colour: lace, lump: 0, deep: 0.3 }).put(0, 0.158 - k * 0.012 - (k ? 0.006 : 0), 0.0 + k * 0.045); l.turn[0] = 0.35; l.turn[2] = k ? 0.12 : -0.1; return l; }),
      );
      set.root.add(piece, foot);
      return { s, coil, foot };
    });
  }
  // from the body's foot down to the floor. sway: how far the middle of the
  // legs trails behind; kick: each foot, off the floor
  lay(x, bottom, floor, sway, lean, kick = 0) {
    for (const { s, coil, foot } of this.legs) {
      const lift = Math.max(0, kick * (s > 0 ? 1 : 0.6));
      const fx = x + s * 0.135, fy = floor + lift;
      foot.put(fx, fy, 0.10);
      foot.turn = [-lift * 0.9, -this.side * 0.42 + s * 0.24, 0];
      const hip = [x + s * 0.085 - lean * 0.2, bottom + 0.045, 0.02];
      const ankle = [fx, fy + 0.16, 0.035];
      const long = Math.max(0, hip[1] - ankle[1]);
      // folded, the knees go out to the sides and forward; stretched, the
      // legs are only as straight as noodles get
      const fold = clamp(1 - long / 1.0, 0, 1);
      // (the outer knee less, since the wall is there, and since coming
      // forward already carries it that way)
      const out = s * (0.05 + (s === this.side ? 0.07 : 0.23) * fold), fwd = 0.05 + 0.22 * fold;
      const wob = sway * clamp(long / 1.6, 0, 1);
      const pts = bend(hip,
        [hip[0] + out + wob * 0.9, hip[1] - long * 0.36, hip[2] + fwd],
        [ankle[0] + out - wob * 0.5, ankle[1] + long * 0.34, ankle[2] + fwd],
        ankle, coil.count);
      const thin = mix(0.066, 0.043, clamp(long / 3, 0, 1));
      coil.lay(pts, (t) => thin * (1 + 0.16 * Math.exp(-((t - 0.5) ** 2) / 0.012) + 0.22 * (t > 0.9 ? (t - 0.9) / 0.1 : 0)));
    }
  }
}

// ---- you ----
class Fellow {
  constructor(set, side, self) {
    const m = model();
    this.side = side;
    this.body = new Piece();
    const { skin, tomato, cobalt } = CLAY;
    this.body.add(new Piece(m.bean, { colour: skin, second: tomato, third: cobalt, kind: KIND.bands, marks: [-0.255, -0.075, 0, 0], self, lump: 0.007 }));
    const on = (u, y, lift = 0) => { const r = m.out(y), a = u / r; return [Math.sin(a) * (r + lift), y, Math.cos(a) * (r + lift)]; };
    this.on = on;
    this.features = new Face(this.body, { on, self });
    const nose = this.body.add(new Piece(m.ball, { colour: CLAY.blush, self, lump: 0.003 }));
    nose.put(...on(0, 0.075, 0.03)); nose.size = [0.043, 0.038, 0.062];
    this.hat = this.body.add(new Piece());
    this.hat.add(
      new Piece(m.brim, { colour: CLAY.cocoa, self, lump: 0.006 }),
      new Piece(m.crown, { colour: CLAY.cocoa, self, lump: 0.006 }).put(0, 0.012, 0),
      new Piece(m.band, { colour: CLAY.grass, self, lump: 0.003 }).put(0, 0.022, 0),
    );
    this.legs = new Legs(set, side, { leg: skin, shoe: CLAY.cobalt, toe: CLAY.cream, sole: CLAY.coal, lace: CLAY.orange, self });
    set.root.add(this.body);
  }
  face(how) { this.features.set(how); }
}

// ---- the computer ----
class Computer {
  constructor(set, side, self) {
    const m = model();
    this.side = side;
    this.body = new Piece();
    this.body.add(new Piece(m.case, { colour: CLAY.putty, self, lump: 0.007 }).put(0, -0.027, 0));
    const face = this.body.add(new Piece()).put(0, 0.165, 0.168);
    face.add(
      new Piece(m.bezel, { colour: CLAY.cream, self, lump: 0.004 }),
      new Piece(m.glass, { colour: '#1d2a2c', self, kind: KIND.glass, lump: 0.002, deep: 0.35, wax: 2 }).put(0, 0, 0.026),
    );
    const lit = { colour: CLAY.phosphor, self, lump: 0, deep: 0.3, wax: 0.8 };
    this.eyes = [-1, 1].map(() => face.add(new Piece(m.pixel, lit)));
    this.mouth = Array.from({ length: 5 }, () => face.add(new Piece(m.pixel, lit)));
    this.body.add(new Piece(m.slot, { colour: CLAY.coal, self, lump: 0 }).put(-0.05, -0.085, 0.183));
    const b = this.body.add(new Piece(m.ball, { colour: CLAY.tomato, self, lump: 0.002, wax: 1.6 })).put(0.13, -0.085, 0.186); b.size = [0.034, 0.034, 0.026];
    for (const k of [0, 1, 2]) {
      const v = this.body.add(new Piece(m.slot, { colour: '#b7a67c', self, lump: 0 })).put(0, -0.19 - k * 0.058, 0.180);
      v.size = [1.35, 0.62, 1];
    }
    // an aerial, bent
    this.aerial = new Coil(10, { around: 8 });
    this.bob = this.body.add(new Piece(m.ball, { colour: CLAY.tomato, self, lump: 0.002 }));
    this.bob.size = [0.042, 0.042, 0.042];
    this.body.add(new Piece(this.aerial, { colour: CLAY.coal, self, lump: 0, deep: 0.4 }));
    this.legs = new Legs(set, side, { leg: CLAY.coal, shoe: CLAY.tomato, toe: CLAY.orange, sole: CLAY.coal, lace: CLAY.cream, self });
    // plugged into the wall
    this.lead = new Coil(24, { around: 10 });
    const plug = new Piece(m.pixel, { colour: CLAY.cream, lump: 0.004 });
    plug.put(-set.w / 2 + 0.03, -set.h / 2 + 0.62, -0.62); plug.size = [0.10, 0.19, 0.16];
    this.plug = plug.at;
    set.root.add(this.body, new Piece(this.lead, { colour: CLAY.coal, lump: 0.003, deep: 0.5 }), plug);
  }
  face({ look, open, smile, lid, out }) {
    const x = clamp(look[0], -0.8, 0.8) * 0.045, y = clamp(look[1], -0.8, 0.8) * 0.03;
    this.eyes.forEach((e, k) => {
      const s = k ? 1 : -1;
      e.put(x + s * 0.062, 0.040 + y, 0.066);
      const tall = out ? 0.022 : mix(0.082, 0.016, lid);
      e.size = [out ? 0.075 : 0.036, tall + open * 0.014, 0.022];
      e.turn[2] = out ? s * 0.6 : 0;
    });
    this.mouth.forEach((q, k) => {
      const t = (k - 2) / 2;
      q.put(x * 0.8 + t * 0.054, -0.050 + y * 0.5 + smile * 0.034 * (t * t - 0.5), 0.066);
      q.size = [0.030, mix(0.018, 0.044, open * (1 - Math.abs(t))), 0.022];
    });
  }
  wires(x, y, whip) {
    const top = 0.345;
    this.aerial.lay(through([[0.10, top, -0.04], [0.105, top + 0.05, -0.04], [0.085 + whip * 0.05, top + 0.095, -0.03]], 10), 0.0125);
    this.bob.put(0.08 + whip * 0.06, top + 0.115, -0.03);
    const [px, py, pz] = this.plug, a = [x - 0.17, y - 0.25, -0.16];
    const slack = 0.5 + 0.12 * Math.abs(a[1] - py);
    const low = Math.max(-1.98, Math.min(a[1], py) - slack);
    this.lead.lay(through([a, [a[0] - 0.10, a[1] - 0.16, -0.32], [mix(a[0], px, 0.55), low, -0.62], [px + 0.13, mix(low, py, 0.6), -0.64], [px + 0.02, py, pz]], 24), 0.026);
  }
}

// Everything slow, done before it is needed: the shaders, and the shapes.
export function warm() { theStudio(); model(); }

// ---- the set ----
export default class PongClay extends Show {
  constructor(field) {
    super(field);
    const { w, h } = this;
    this.front = FRONT; this.back = BACK;
    this.floor = -h / 2;
    this.eye = [0, 0.8, 9.5];
    const m = model();

    const deep = 5;
    const room = this.root.add(new Piece(slab(w, h, deep, 0.36, { k: 7, flat: 14, inside: true }), {
      colour: CLAY.lavender, second: '#8f86e0', kind: KIND.room, lump: 0.012, wax: 0.3, deep: 0.8,
    }));
    room.put(0, 0, BACK + deep / 2);
    const pills = 9;
    for (let k = 0; k < pills; k++) {
      const p = this.root.add(new Piece(m.net, { colour: CLAY.cream, lump: 0.004 }));
      p.put(0.006 * Math.sin(k * 5.1), (k - (pills - 1) / 2) * (h - 0.5) / (pills - 1), BACK + 0.025);
      p.turn[2] = 0.07 * Math.sin(k * 7.7);
    }

    this.left = new Computer(this, -1, 1);
    this.right = new Fellow(this, 1, 2);
    this.ball = this.root.add(new Piece());
    this.spinner = this.ball.add(new Piece(m.ball, { colour: CLAY.yolk, second: CLAY.cream, kind: KIND.seamed, self: 0, lump: 0.004, wax: 1.2 }));
    this.bagOf(22);
    this.root.add(this.sign);

    this.standins = [
      { a: [0, 0, 0], r: 0, c: linear(CLAY.yolk) },
      { a: [0, 0, 0], b: [0, 0, 0], r: 0.21, c: linear(CLAY.putty) },
      { a: [0, 0, 0], b: [0, 0, 0], r: 0.2, c: linear(CLAY.tomato) },
      ...[0, 1, 2, 3].map((k) => ({ a: [0, 0, 0], r: 0.13, c: linear(k < 2 ? CLAY.tomato : CLAY.cobalt) })),
    ];

    // what is acted, on each side: how hard it was just hit, how far its legs
    // trail, how it leans, and how much it is up or down about the result
    this.cast = [this.left, this.right].map((who, k) => ({
      who, side: k ? 1 : -1, y: null, v: 0,
      squash: new Spring(26, 0.32), sway: new Spring(11, 0.28), lean: new Spring(15, 0.5),
      drop: new Spring(9, 0.55), mood: new Spring(9, 0.8), open: new Spring(22, 0.7),
      blink: 1 + k * 1.3, held: null,
    }));
    this.dent = new Spring(34, 0.35);         // the ball, squashed
    this.dentAt = 0;
    this.spin = [0, 0, 0]; this.turn = 0;
    this.show = new Spring(18, 0.5, 1);
    this.ex = new Spring(3.2, 1); this.ey = new Spring(3.2, 1, 0.8);
    this.last = { vx: 0, vy: 0, state: null };
  }

  // the game's units to the set's
  x(v) { return v / U - this.w / 2; }
  y(v) { return this.h / 2 - v / U; }

  // where in the court a point of the canvas is (0 to 1 each way), seen
  // through the window: what is pointed at is a little further in than the
  // glass
  through(u, v) {
    const [ex, ey, ez] = this.eye, k = (ez + FRONT) / ez;
    const gx = (u - 0.5) * this.w, gy = (0.5 - v) * this.h;
    return { x: (ex + (gx - ex) * k + this.w / 2) * U, y: (this.h / 2 - (ey + (gy - ey) * k)) * U };
  }

  act(game, dt) {
    const g = game, b = g.ball, still = this.still;
    this.root.size[2] = Math.max(0.02, this.tick(dt));
    const { beat, pose: t } = this;
    this.speak(g, g.result?.won ? ['YOU WON', 0.72] : ['THE COMPUTER\nWON', 0.5]);

    const over = g.state === 'ended', count = g.state === 'countdown', idle = g.state === 'idle';
    const bx = this.x(b.x + 10.5), by = this.y(b.y + 10.5);
    const speed = Math.hypot(b.vx, b.vy) / U;

    // ---- what just happened, read off the ball ----
    const L = this.last;
    if (L.state === g.state && (g.state === 'playing' || g.state === 'demo')) {
      if (L.vx * b.vx < 0) {
        const c = this.cast[b.vx > 0 ? 0 : 1];
        c.squash.v += 9; c.lean.v += -c.side * 1.6 * (by - c.at); c.sway.v += 2.2 * (Math.random() < 0.5 ? -1 : 1);
        this.dent.v += 11; this.dentAt = 0;
        this.turn = (this.turn * -0.4) + (by - c.at) * 16 * c.side;
        this.crumbs([bx + c.side * 0.1, by, 0], [-c.side, 0], c.side < 0 ? [CLAY.putty, CLAY.yolk, CLAY.cream] : [CLAY.tomato, CLAY.yolk, CLAY.skin], g.isDemo ? 4 : 7);
      } else if (L.vy * b.vy < 0 && L.vx === b.vx) {
        this.dent.v += 8; this.dentAt = Math.PI / 2;
        this.turn = -Math.sign(b.vy) * -b.vx / U / 0.12 * 0.55;
        this.crumbs([bx, by + Math.sign(b.vy) * 0.1, 0], [0, -Math.sign(b.vy)], [CLAY.lavender, CLAY.yolk], 3);
      }
    }
    if (over && L.state === 'playing') {
      const won = g.result?.won;
      this.cast[won ? 0 : 1].drop.v = 2;
    }
    this.last = { vx: b.vx, vy: b.vy, state: g.state };

    // ---- the ball ----
    const inPlay = !count && (!over || (b.x > -21 && b.x < g.f.w));
    this.show.to = inPlay ? 1 : 0;
    if (still) this.show.x = this.show.to; else this.show.step(dt);
    const s = Math.max(0, this.show.x);
    this.ball.hidden = s < 0.02 || (over && !inPlay);
    this.ball.put(bx, by + (idle && !still ? 0.05 * Math.sin(t * 3) : 0), 0);
    const dent = this.dent.step(dt), run = clamp(speed / 60, 0, 0.12);
    const along = Math.atan2(-b.vy, b.vx);
    const R = 0.122 * s;
    // squashed against what it hit, then drawn out along the way it goes
    const flat = Math.abs(dent) > 0.02;
    this.ball.turn = [0, 0, flat ? this.dentAt : along];
    this.ball.size = flat ? [R * (1 - dent), R * (1 + dent * 0.6), R * (1 + dent * 0.4)] : [R * (1 + run), R * (1 - run * 0.5), R];
    if (!still) {
      this.spin[2] += this.turn * dt; this.spin[0] += speed * 0.8 * dt; this.spin[1] += b.vx / U * 0.5 * dt;
      this.turn *= Math.exp(-dt * 0.25);
    }
    this.spinner.turn = [this.spin[0], this.spin[1], this.spin[2] - this.ball.turn[2]];
    this.standins[0].a = [bx, by, 0]; this.standins[0].r = this.ball.hidden ? 0 : 0.122 * s;

    // ---- the two of them ----
    this.cast.forEach((c, k) => {
      const p = k ? g.right : g.left, { who, side } = c;
      const cy = this.y(p.y + 40.5);
      const was = c.y ?? cy;
      const v = dt > 0 ? (cy - was) / dt : 0;
      c.v += (v - c.v) * Math.min(1, dt * 18);
      c.y = cy;
      const won = over && (side > 0) === !!g.result?.won, lost = over && !won;
      c.drop.to = lost ? 1 : 0;
      c.mood.to = over ? (won ? 1 : -1) : 0.35;
      const near = Math.abs(bx - side * (this.w / 2 - 0.5));
      const coming = Math.sign(b.vx) === side && near < 2.4 && !over && !idle && !count;
      c.open.to = over ? (won ? 1 : 0.25) : coming ? clamp(1.25 - near / 2.2, 0, 1) : 0.05;
      c.sway.to = clamp(-c.v * 0.05, -0.35, 0.35) * (Math.sin(this.t * 2.1 + k) > 0 ? 1 : -1);
      c.lean.to = clamp(c.v * 0.02, -0.12, 0.12);
      if (still) { for (const q of [c.squash, c.sway, c.lean]) { q.x = q.to = q.v = 0; } for (const q of [c.drop, c.mood, c.open]) q.x = q.to; }
      else for (const q of [c.squash, c.sway, c.lean, c.drop, c.mood, c.open]) q.step(dt);

      // a winner jumps; a loser's legs go
      const hop = won && !still ? Math.abs(Math.sin(t * 7.5)) : 0;
      const x = side * (this.w / 2 - 0.52 + 0.215) + c.squash.x * side * 0.05;
      const sat = this.floor + HALF + 0.02;
      const y = mix(cy, sat, clamp(c.drop.x, 0, 1.06)) + hop * 0.34 * clamp(1 - (cy - sat) / 4, 0.3, 1);
      const breath = still ? 0 : Math.sin(t * 2.4 + k * 2) * 0.008;
      const tall = 1 - c.squash.x * 0.13 * -1 + clamp(Math.abs(c.v) * 0.010, 0, 0.06) + breath - clamp(c.drop.x, 0, 1) * 0.10;
      who.body.put(x, y - clamp(c.drop.x, 0, 1) * 0.03, 0);
      who.body.size = [(1 - c.squash.x * 0.16) / Math.sqrt(tall), tall, (1 + c.squash.x * 0.08) / Math.sqrt(tall)];
      const yaw = -side * mix(0.42, 0.12, clamp((idle || over) ? 1 : 0, 0, 1));
      who.body.turn = [lost ? 0.10 * c.drop.x : 0, yaw, c.lean.x - side * 0.02 + (lost ? side * -0.13 * c.drop.x : 0)];
      const i = this.standins[1 + k];
      i.a = [x, y - 0.2, 0]; i.b = [x, y + 0.17, 0];
      c.at = cy;

      if (!beat) { who.legs.lay(x, y - HALF * tall, this.floor, c.heldSway ?? 0, who.body.turn[2], hop * 0.30); if (who.wires) who.wires(x, y, c.heldWhip ?? 0); }
      else {
        c.heldSway = c.sway.x + (still ? 0 : 0.02 * Math.sin(t * 3 + k));
        c.heldWhip = clamp(-c.lean.x * 6 - c.sway.x * 3, -1, 1);
        who.legs.lay(x, y - HALF * tall, this.floor, c.heldSway, who.body.turn[2], hop * 0.30);
        if (who.wires) who.wires(x, y, c.heldWhip);
        // the face
        c.blink -= 1 / TWOS;
        if (c.blink < -0.1) c.blink = 1.4 + Math.random() * 3;
        const to = idle || (count && this.t % 3 < 2) || this.ball.hidden ? [0, 0.1, 6] : [bx - x, by - y - 0.14, 0.9];
        const [dx, dy, dz] = norm(to), ca = Math.cos(-yaw), sa = Math.sin(-yaw);
        const look = norm([dx * ca + dz * sa, dy, Math.max(0.35, -dx * sa + dz * ca)]);
        const lid = c.blink < 0 && !lost ? 1 : lost ? 0.35 : won ? 0.42 : 0.12 - 0.12 * c.open.x;
        who.face({ look, open: clamp(c.open.x, 0, 1), smile: c.mood.x, lid, out: lost && side < 0 });
      }
      if (who.hat) {
        const air = clamp(-c.v * 0.012, 0, 0.05) + hop * 0.12 + Math.max(0, c.squash.x) * 0.05;
        who.hat.put(0, 0.245 + air, -0.012); who.hat.turn = [-0.16 - air, 0, 0.09 + c.lean.x * 0.8 + (lost ? 0.25 * c.drop.x : 0)];
      }
      who.legs.legs.forEach(({ foot }, n) => { const f = this.standins[3 + k * 2 + n]; f.a = [foot.at[0], foot.at[1] + 0.06, 0.12]; });
    });

    this.scatter(dt, this.floor);
    this.sign.put(0, 0.30, -0.55);
    this.spell(dt);

    // ---- the eye, drawn after the ball ----
    this.ex.to = clamp(bx * 0.22, -0.9, 0.9) * (over || idle ? 0 : 1); this.ey.to = 0.8 + clamp(by * 0.12, -0.3, 0.3);
    if (!still) { this.ex.step(dt); this.ey.step(dt); }
    this.eye[0] = this.ex.x; this.eye[1] = this.ey.x;
  }

  fresh() {
    this.last = { vx: 0, vy: 0, state: null };
    for (const c of this.cast) { c.y = null; c.v = 0; c.drop.x = c.drop.v = 0; }
  }
}
