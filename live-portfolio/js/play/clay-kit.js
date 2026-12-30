// play/clay-kit.js — a small studio for the games' sets: shapes to model in,
// a way to stand them together, one camera and one light.
//
// It is only what clay needs. Every piece is one of a few soft shapes (a
// ball, a turned bean, a slab, a rolled coil), all are drawn by one shader in
// the one clay (clay.js), and the set is lit once from the softbox, whose
// shadow map is blurred until it is as soft as the box is large. Between the
// pieces, what each one hides from the studio, and the colour it throws on
// its neighbour, is worked out from a few stand-in capsules rather than
// looked for in the picture, so it is smooth and costs next to nothing.
//
// The camera looks through the court as through a window: its frame is the
// front of the set, always filling the canvas exactly, and only the eye
// behind it moves. So the court never swims, but the room behind it does.
//
// One studio is shared by every game. It draws a set on a canvas of its own
// and prints that onto the game's, which is the same canvas the flat game is
// drawn on: nothing on the page changes hands when the switch is thrown.

import { CLAY_GLSL, clayTexture, compile, sheet, linear, pose } from './clay.js';

// ---- a little algebra. Matrices are column by column, as WebGL has them. ----
const mul = (a, b, o = new Float32Array(16)) => {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
};
function compose([x, y, z], [a, b, c], [sx, sy, sz], o = new Float32Array(16)) {
  // turned about its own x, then y, then z of what holds it
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  o[0] = cb * cc * sx; o[1] = cb * sc * sx; o[2] = -sb * sx; o[3] = 0;
  o[4] = (sa * sb * cc - ca * sc) * sy; o[5] = (sa * sb * sc + ca * cc) * sy; o[6] = sa * cb * sy; o[7] = 0;
  o[8] = (ca * sb * cc + sa * sc) * sz; o[9] = (ca * sb * sc - sa * cc) * sz; o[10] = ca * cb * sz; o[11] = 0;
  o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
  return o;
}
// for normals: the inverse of the turning part, turned over
function normals(m, o = new Float32Array(9)) {
  const [a, b, c, , d, e, f, , g, h, i] = m;
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g;
  const k = 1 / (a * A + b * B + c * C || 1e-9);
  o[0] = A * k; o[1] = B * k; o[2] = C * k;
  o[3] = (c * h - b * i) * k; o[4] = (a * i - c * g) * k; o[5] = (b * g - a * h) * k;
  o[6] = (b * f - c * e) * k; o[7] = (c * d - a * f) * k; o[8] = (a * e - b * d) * k;
  return o;
}
export const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---- the shapes ----
// Each is { p, n, i }: points, normals, and triangles.
const shape = (p, n, i) => ({ p: new Float32Array(p), n: new Float32Array(n), i: new Uint16Array(i) });

// turned on a wheel: `profile` is [radius, height] pairs from foot to top
// (`ribs` flutes it, like a cactus: how many, and how deep)
export function turned(profile, seg = 40, { ribs = 0, deep = 0.1 } = {}) {
  const p = [], n = [], i = [];
  profile.forEach(([r, y], k) => {
    const [r0, y0] = profile[Math.max(0, k - 1)], [r1, y1] = profile[Math.min(profile.length - 1, k + 1)];
    let nr = y1 - y0, ny = r0 - r1;
    if (r < 1e-4) { nr = 0; ny = k === 0 ? -1 : 1; }
    const l = Math.hypot(nr, ny) || 1;
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2, sin = Math.sin(a), cos = Math.cos(a);
      const out = 1 + deep * Math.cos(a * ribs) * (ribs ? 1 : 0), lean = ribs ? (deep * ribs * Math.sin(a * ribs)) / out : 0;
      p.push(r * sin * out, y, r * cos * out);
      n.push(...(ribs ? norm([(nr / l) * (sin + lean * cos), ny / l, (nr / l) * (cos - lean * sin)]) : [(nr / l) * sin, ny / l, (nr / l) * cos]));
      if (k && s) { const q = k * (seg + 1) + s, o = q - seg - 1; i.push(o - 1, o, q, o - 1, q, q - 1); }
    }
  });
  return shape(p, n, i);
}
export const ball = (r = 1, seg = 36) => turned(
  Array.from({ length: (seg >> 1) + 1 }, (_, k) => { const a = (k / (seg >> 1)) * Math.PI; return [k % (seg >> 1) ? r * Math.sin(a) : 0, -r * Math.cos(a)]; }), seg);

// a slab with its edges thumbed round. `flat` cuts its faces finer, so a big
// one can be lumpy; `inside` turns it into the room inside itself.
export function slab(w, h, d, r, { k = 5, flat = 1, inside = false } = {}) {
  const p = [], n = [], idx = [];
  const half = [w / 2 - r, h / 2 - r, d / 2 - r];
  const line = [];
  for (let j = 0; j <= k; j++) line.push([-1, -1 + j / k]);
  for (let j = 1; j < flat; j++) line.push([-1 + (2 * j) / flat, 0]);
  for (let j = 0; j <= k; j++) line.push([1, j / k]);
  const f = inside ? -1 : 1;
  for (const [ax, ay, az, side] of [[0, 1, 2, 1], [1, 0, 2, -1], [2, 1, 0, -1], [1, 2, 0, 1], [2, 0, 1, 1], [0, 2, 1, -1]]) {
    const base = p.length / 3;
    line.forEach(([v, b], y) => line.forEach(([u, a], x) => {
      const m = [0, 0, 0], q = [0, 0, 0];
      m[ax] = Math.tan(a * Math.PI / 4); m[ay] = Math.tan(b * Math.PI / 4); m[az] = side;
      const nn = norm(m);
      q[ax] = u * half[ax]; q[ay] = v * half[ay]; q[az] = side * half[az];
      for (let c = 0; c < 3; c++) { p.push(q[c] + nn[c] * r); n.push(nn[c] * f); }
      if (x && y) {
        const L = line.length, e = base + y * L + x, g = e - L;
        // wound by which way the face looks, so only outsides are drawn
        const tri = [g - 1, g, e, g - 1, e, e - 1];
        const flip = (ax === 0 && ay === 1) || (ax === 1 && ay === 2) || (ax === 2 && ay === 0) ? side : -side;
        if (flip * f < 0) tri.reverse();
        idx.push(...tri);
      }
    }));
  }
  return shape(p, n, idx);
}

// A coil rolled between the hands, along any line of points, round at both
// ends. It keeps its own arrays, so one that moves is only laid again.
export class Coil {
  // `up`: it lies on something that way up, and is marked with how far along
  // and how far round each point of it is, for a pattern to go by
  constructor(count, { closed = false, around = 12, up = null } = {}) {
    this.count = count; this.closed = closed; this.around = around; this.up = up;
    this.caps = closed ? 0 : 4;
    const rings = count + 2 * this.caps + (closed ? 1 : 0);
    this.p = new Float32Array(rings * (around + 1) * 3);
    this.n = new Float32Array(rings * (around + 1) * 3);
    const i = [];
    for (let r = 1; r < rings; r++) for (let s = 1; s <= around; s++) {
      const q = r * (around + 1) + s, o = q - around - 1;
      i.push(o - 1, o, q, o - 1, q, q - 1);
    }
    this.i = new Uint16Array(i);
    if (up) this.t = new Float32Array(rings * (around + 1) * 2);
    this.moves = true;
    this.version = 0;
  }
  // pts: `count` points; r: how thick, or a function of how far along
  lay(pts, r) {
    const { count, closed, around, caps } = this;
    const thick = typeof r === 'function' ? r : () => r;
    const dir = (k) => {
      const a = closed ? pts[(k - 1 + count) % count] : pts[Math.max(0, k - 1)];
      const b = closed ? pts[(k + 1) % count] : pts[Math.min(count - 1, k + 1)];
      return norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    };
    let side = null, at = 0, mark = 0, along = 0, was = null;
    const ring = (c, t, rad, lean) => {
      // carried along from ring to ring, so the coil never twists
      if (this.up) {
        side = cross(this.up, t);
        if (was) along += Math.hypot(c[0] - was[0], c[1] - was[1], c[2] - was[2]);
        was = c;
      } else if (!side) side = Math.abs(t[2]) < 0.9 ? cross(t, [0, 0, 1]) : cross(t, [0, 1, 0]);
      const d = side[0] * t[0] + side[1] * t[1] + side[2] * t[2];
      side = norm([side[0] - t[0] * d, side[1] - t[1] * d, side[2] - t[2] * d]);
      const up = cross(t, side), flat = Math.sqrt(1 - lean * lean);
      for (let s = 0; s <= around; s++) {
        const a = (s / around) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        if (this.t) { this.t[mark++] = along; this.t[mark++] = s / around; }
        for (let j = 0; j < 3; j++) {
          const o = side[j] * ca + up[j] * sa;
          this.p[at] = c[j] + o * rad;
          this.n[at++] = o * flat + t[j] * lean;
        }
      }
    };
    const cap = (k, end) => {
      const t = dir(k), R = thick(k / (count - 1));
      for (let j = 0; j < caps; j++) {
        const a = ((end > 0 ? j + 1 : caps - j) / caps) * Math.PI / 2;
        ring(pts[k].map((v, q) => v + t[q] * end * Math.sin(a) * R), t, Math.cos(a) * R, end * Math.sin(a) * 0.999);
      }
    };
    if (caps) cap(0, -1);
    for (let k = 0; k < count; k++) ring(pts[k], dir(k), thick(k / Math.max(1, count - 1)), 0);
    if (closed) ring(pts[0], dir(0), thick(0), 0);
    if (caps) cap(count - 1, 1);
    this.version++;
    return this;
  }
}
// points along a smooth line through the given ones
export function through(points, count, closed = false) {
  const n = points.length, span = closed ? n : n - 1;
  const P = (k) => (closed ? points[(k + n) % n] : points[Math.max(0, Math.min(n - 1, k))]);
  return Array.from({ length: count }, (_, j) => {
    const t = (j / (closed ? count : count - 1)) * span, k = Math.min(span - 1, Math.floor(t)), f = t - k;
    const [a, b, c, d] = [P(k - 1), P(k), P(k + 1), P(k + 2)];
    return b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f ** 3));
  });
}
export const bend = (a, b, c, d, count) => Array.from({ length: count }, (_, j) => {
  const t = j / (count - 1), s = 1 - t;
  return a.map((_, q) => s * s * s * a[q] + 3 * s * s * t * b[q] + 3 * s * t * t * c[q] + t * t * t * d[q]);
});
// several shapes pressed into one
export function together(parts) {
  const p = [], n = [], i = [];
  for (const s of parts) { const base = p.length / 3; p.push(...s.p); n.push(...s.n); for (const v of s.i) i.push(v + base); }
  return shape(p, n, i);
}
export function shifted(s, [x, y, z]) {
  const p = s.p.slice();
  for (let k = 0; k < p.length; k += 3) { p[k] += x; p[k + 1] += y; p[k + 2] += z; }
  return { ...s, p };
}

// ---- a piece, and what holds it ----
export const KIND = { plain: 0, seamed: 1, eye: 2, room: 3, glass: 4, bands: 5, ringed: 6, lawn: 7, fallen: 8 };
let ids = 0;
export class Piece {
  constructor(shape = null, look = {}) {
    this.shape = shape;
    this.at = [0, 0, 0]; this.turn = [0, 0, 0]; this.size = [1, 1, 1];
    this.kids = [];
    this.hidden = false;
    this.world = new Float32Array(16);
    this.look = {
      colour: '#ffffff', second: null, third: null, kind: KIND.plain, marks: [0, 0, 0, 0], wax: 1,
      deep: 1,        // how deep the clay map goes
      lump: 0.006,    // how far from true the shape is
      self: -1,       // which stand-in is its own, and hides nothing from it
      shows: 1,       // how much of a shadow shows on it: less, far off
      shadow: true, seed: (ids++ * 0.37) % 1, ...look,
    };
    this.paint(this.look.colour, this.look.second);
    this.c3 = this.look.third ? linear(this.look.third) : this.c2;
  }
  paint(colour, second = null) { this.c1 = linear(colour); this.c2 = second ? linear(second) : this.c1; return this; }
  add(...kids) { this.kids.push(...kids); return kids.length === 1 ? kids[0] : this; }
  put(x, y, z) { this.at = [x, y, z]; return this; }
}

// ---- the shaders ----
const VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aP;
layout(location = 1) in vec3 aN;
layout(location = 2) in vec2 aT;
uniform mat4 uSee, uWorld;
uniform float uLump, uSeed;
out vec3 vO, vN, vW;
out vec2 vT;
float lumps(vec3 q) { return sin(q.x + sin(q.y * .7 + 1.1)) * .5 + sin(q.y * 1.3 + q.z * .9 + 2.) * .35 + sin(q.z * 1.7 - q.x * .8) * .3; }
void main() {
  vec3 p = aP, n = normalize(aN);
  vec3 q = (mat3(uWorld) * p) * 9. + uSeed * 40.;
  float h = lumps(q);
  vec3 g = vec3(lumps(q + vec3(.1, 0., 0.)), lumps(q + vec3(0., .1, 0.)), lumps(q + vec3(0., 0., .1))) - h;
  vec4 w = uWorld * vec4(p, 1.);
  vO = p; vN = n; vT = aT;
  vec3 wn = normalize(mat3(uWorld) * n);
  w.xyz += wn * h * uLump;
  vN = normalize(n - (g - n * dot(g, n)) * uLump * 60.);
  vW = w.xyz;
  gl_Position = uSee * w;
}`;

const STANDINS = 10;
const FRAG = `#version 300 es
#define texture2D texture
precision highp float;
precision highp sampler2D;
in vec3 vO, vN, vW;
in vec2 vT;
out vec4 outColour;
uniform mat3 uNormal;
uniform mat4 uFromBox;
uniform vec3 uEye, uC1, uC2, uC3, uScale, uGaze, uRoom;
uniform vec4 uMarks;
uniform float uWax, uDeep, uSeed, uPose, uLeast, uLift, uShows;
uniform int uKind, uSelf;
uniform sampler2D uMap, uShade;
uniform vec4 uA[${STANDINS}], uB[${STANDINS}];
uniform vec3 uC[${STANDINS}];
${CLAY_GLSL}

float fromBox(vec3 w) {
  vec3 s = (uFromBox * vec4(w, 1.)).xyz * vec3(.5, .5, 1.) + vec3(.5, .5, 0.);
  if (s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.) return 1.;
  vec2 m = texture(uShade, s.xy).rg;
  float d = s.z - m.x - .009;
  if (d <= 0.) return 1.;
  float v = max(m.y - m.x * m.x, uLeast);
  return smoothstep(.18, 1., v / (v + d * d));
}

void main() {
  vec3 n = normalize(vN);
  vec3 base = uC1;
  float wax = uWax, deep = uDeep;

  if (uKind == ${KIND.seamed}) {
    // a coil's width of the second colour, winding round the ball
    float s = n.z - .62 * (n.x * n.x - n.y * n.y) * 1.25;
    float band = smoothstep(.20, .165, abs(s));
    base = mix(uC1, uC2, band);
    vec3 g = normalize(vec3(-1.55 * n.x, 1.55 * n.y, 1.));
    n = normalize(n + g * sign(s) * smoothstep(.10, .20, abs(s)) * smoothstep(.27, .20, abs(s)) * .55);
  } else if (uKind == ${KIND.bands}) {
    // up to three colours of clay joined one on another, with a pressed seam
    float y = vO.y + .012 * sin(vO.x * 21. + uSeed * 9.) + .008 * sin(vO.z * 17.);
    base = y > uMarks.y ? uC1 : y > uMarks.x ? uC2 : uC3;
    float seam = min(abs(y - uMarks.y), abs(y - uMarks.x));
    float which = abs(y - uMarks.y) < abs(y - uMarks.x) ? sign(y - uMarks.y) : sign(y - uMarks.x);
    n = normalize(n - vec3(0., which, 0.) * smoothstep(.022, .0, seam) * .6);
  } else if (uKind == ${KIND.eye}) {
    // a white ball with a black pupil let into it, a slice cut from the pupil,
    // and a lid that comes down over both
    vec3 up = normalize(vec3(0., 1., 0.) - uGaze * uGaze.y), side = cross(up, uGaze);
    float a = acos(clamp(dot(n, uGaze), -1., 1.));
    vec2 q = vec2(dot(n, side), dot(n, up));
    float slice = step(.0, dot(normalize(q + 1e-5), normalize(vec2(-.85, .55))) - .80);
    float pupil = smoothstep(uMarks.x + .04, uMarks.x - .04, a) * (1. - slice);
    base = mix(uC1, vec3(.012, .011, .014), pupil);
    float lid = smoothstep(-.03, .03, n.y - uMarks.y + .1 * n.x * uMarks.z);
    base = mix(base, uC2, lid);
    wax = mix(wax, .9, lid);
    deep *= .25;
  } else if (uKind == ${KIND.ringed}) {
    // rings of a second clay wrapped round a coil, wider over its back, each
    // with a pressed seam either side
    float round_ = vT.y * 6.2832;
    float ring = abs(fract(vT.x / uMarks.x + uMarks.w) - .5) * 2. * uMarks.x * .5;
    float wide = uMarks.y * (.72 + .28 * sin(round_)) + .006 * sin(round_ * 3. + floor(vT.x / uMarks.x) * 2.);
    base = mix(uC1, uC2, smoothstep(wide + .006, wide - .006, ring));
    wax *= 1. + .5 * smoothstep(.02, .0, abs(ring - wide));
  } else if (uKind == ${KIND.lawn}) {
    // squares of two clays laid edge to edge, one to a cell
    vec2 g = vO.xz / uMarks.x + uMarks.yz * .5;
    g += .035 * vec2(sin(g.y * 2.3 + sin(g.x)), sin(g.x * 2.1 + 1. + sin(g.y)));
    vec2 inside = step(vec2(0.), g) * step(g, uMarks.yz);
    float top = step(.5, n.y) * inside.x * inside.y;
    // (or stripes, laid across at a slant)
    float slant = g.x + g.y * uMarks.w;
    base = mix(uC3, mix(uC1, uC2, mod(uMarks.w > 0. ? floor(slant) : floor(g.x) + floor(g.y), 2.)), top);
    vec2 e = uMarks.w > 0. ? vec2(fract(slant) - .5, 0.) : fract(g) - .5;
    vec2 seam = sign(e) * smoothstep(.41, .5, abs(e));
    n = normalize(n + vec3(seam.x, 0., seam.y) * .30 * top);
  }

  // the prints: most of them stay from pose to pose, some are new each time.
  // A second layer, larger and turned, keeps a big wall from repeating itself.
  // (on a coil that moves they go with it, along it and round it)
  vec3 on = uKind == ${KIND.ringed} ? vec3(vT.x, vO.y, cos(vT.y * 6.2832) * .1) : vO;
  vec3 at = on * uScale * .47 + uSeed;
  n = worked(uMap, at, n, deep * .62);
  n = worked(uMap, mat3(.80, .60, 0., -.60, .80, 0., 0., 0., 1.) * at * .37 + .4, n, deep * .5);
  // (nobody touches the set between two poses, so nothing on it changes)
  if (uKind != ${KIND.room} && uKind != ${KIND.lawn}) n = worked(uMap, at * 1.9 + uPose * vec3(.31, .17, .23), n, deep * .26);
  vec3 N = normalize(uNormal * n);
  vec3 V = normalize(uEye - vW);

  // what its neighbours hide, and what they throw
  float open = 1.;
  vec3 bounce = vec3(0.);
  for (int i = 0; i < ${STANDINS}; i++) {
    float r = uA[i].w;
    if (r <= 0. || i == uSelf) continue;
    vec3 a = uA[i].xyz, ba = uB[i].xyz - a;
    float h = clamp(dot(vW - a, ba) / max(dot(ba, ba), 1e-5), 0., 1.);
    vec3 d = a + ba * h - vW;
    float l = max(length(d), r * .6);
    float o = clamp(.25 + .75 * dot(N, d / l), 0., 1.) * r * r / (l * l) * (1. + uB[i].w);
    o = min(o, 1.);
    open *= 1. - .78 * o;
    bounce += uC[i] * o * .42;
  }
  // (from the shape's own surface, not the prints on it, which would speckle)
  float lit = mix(1., fromBox(vW + normalize(uNormal * normalize(vN)) * uLift), uShows);
  // only the shadow that falls on it, for laying over something else
  if (uKind == ${KIND.fallen}) { float a = (1. - lit) * uWax; outColour = vec4(toScreen(uC1) * a, a); return; }

  if (uKind == ${KIND.room}) {
    // the corners of the set, which see less of the studio
    vec3 wall = vec3(uRoom.x - abs(vW.x), uRoom.y - abs(vW.y), vW.z - uRoom.z);
    vec3 away = 1. - abs(N);
    open *= 1. - .30 * exp(-wall.x / .38) * away.x;
    open *= 1. - .34 * exp(-wall.y / .42) * away.y;
    open *= 1. - .34 * exp(-max(wall.z, 0.) / .5) * away.z;
    base = mix(base, uC2, smoothstep(.35, 1., -N.y) * .5);
    lit = mix(lit, 1., .10);
    // its own walls light each other, which keeps the dark ones lavender
    bounce += uC1 * vec3(.24, .20, .30) * max(max(-N.y, 0.), abs(N.x));
  }
  vec3 col = clay(base, N, V, lit, open, bounce, wax);
  if (uKind == ${KIND.glass}) {
    float g = smoothstep(.86, .9, dot(reflect(-V, N), normalize(vec3(-.35, .55, .75))));
    col += g * .10;
  }
  outColour = vec4(toScreen(col), 1.);
}`;

const DEPTH = `#version 300 es
precision highp float;
out vec4 o;
void main() { float d = gl_FragCoord.z * 2. - 1.; o = vec4(d, d * d, 0., 1.); }`;
const BLUR = `
precision highp float;
uniform sampler2D uFrom; uniform vec2 uStep;
void main() {
  vec2 at = gl_FragCoord.xy / 512.;
  vec4 s = vec4(0.); float w = 0.;
  for (int i = -7; i <= 7; i++) { float f = float(i), g = exp(-f * f / 22.); s += texture2D(uFrom, at + uStep * f) * g; w += g; }
  gl_FragColor = s / w;
}`;

const SHADE = 512;
const KEY = norm([-0.421, 0.621, 0.661]);

// ---- the studio ----
class Studio {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = 4;
    const gl = this.gl = this.canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no WebGL 2');
    // a browser may take the drawing away for a while (a phone that has been
    // asleep does) and give it back empty. `changed` is told both times
    this.changed = () => {};
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.changed(); });
    this.canvas.addEventListener('webglcontextrestored', () => { this.build(); this.lost = false; this.changed(); });
    this.build();
  }
  build() {
    const { gl } = this;
    this.shapes = new WeakMap();
    this.main = compile(gl, VERT, FRAG);
    this.depth = compile(gl, VERT, DEPTH);
    this.blur = sheet(gl, BLUR);
    if (!this.main || !this.depth) throw new Error('clay did not compile');
    clayTexture(gl, 0);
    // the shadows are kept as a depth and its square, and the difference of
    // the two is small: in half floats it is mostly noise, so where whole
    // ones can be drawn to and read smoothly, they are used
    const float = gl.getExtension('EXT_color_buffer_float');
    this.soft = float || gl.getExtension('EXT_color_buffer_half_float');
    this.fine = float && gl.getExtension('OES_texture_float_linear');
    this.shades = [0, 1].map((k) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, this.fine ? gl.RGBA32F : this.soft ? gl.RGBA16F : gl.RGBA8, SHADE, SHADE, 0, gl.RGBA, this.fine ? gl.FLOAT : this.soft ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (!k) {
        const d = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, d);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SHADE, SHADE);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      }
      return { t, f };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // a shape's arrays, on the card; one that moves is sent again when it has
  load(s) {
    const { gl } = this;
    let g = this.shapes.get(s);
    if (!g) {
      g = { vao: gl.createVertexArray(), p: gl.createBuffer(), n: gl.createBuffer(), version: -1, count: s.i.length };
      gl.bindVertexArray(g.vao);
      [g.p, g.n].forEach((b, k) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, k ? s.n : s.p, s.moves ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
        gl.enableVertexAttribArray(k);
        gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 0, 0);
      });
      if (s.t) {
        g.t = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, g.t);
        gl.bufferData(gl.ARRAY_BUFFER, s.t, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
      }
      const i = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.i, gl.STATIC_DRAW);
      g.version = s.version ?? 0;
      this.shapes.set(s, g);
    } else {
      gl.bindVertexArray(g.vao);
      if (s.moves && g.version !== s.version) {
        g.version = s.version;
        [[g.p, s.p], [g.n, s.n], ...(g.t ? [[g.t, s.t]] : [])].forEach(([b, d]) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); });
      }
    }
    return g;
  }

  // set: { root, eye: [x, y, z from the window], w, h, front, back, standins }
  // and, for a small one: soft, how wide its shadows blur; snug, how close the
  // softbox's own picture is cut to it; lift, how far off a surface its shadow
  // is looked for
  shoot(set, bw, bh, time) {
    const { gl, canvas } = this;
    if (this.lost) return false;
    if (canvas.width < bw || canvas.height < bh) {
      canvas.width = Math.max(canvas.width, bw);
      canvas.height = Math.max(canvas.height, bh);
    }
    // where everything stands
    const pieces = [];
    const walk = (piece, parent) => {
      if (piece.hidden) return;
      const own = compose(piece.at, piece.turn, piece.size);
      if (parent) mul(parent, own, piece.world); else piece.world.set(own);
      if (piece.shape) pieces.push(piece);
      for (const k of piece.kids) walk(k, piece.world);
    };
    walk(set.root, null);

    // ---- from the softbox ----
    const x = norm(cross([0, 1, 0], KEY)), y = cross(KEY, x);
    const { snug = 1, soft = 0.018 } = set;
    const rx = set.w / 2 + 0.9 * snug, ry = set.h / 2 + 1.1 * snug, rz = 0.421 * set.w / 2 + 0.621 * set.h / 2 + 1.6 * snug;
    const box = new Float32Array([
      x[0] / rx, y[0] / ry, -KEY[0] / rz, 0,
      x[1] / rx, y[1] / ry, -KEY[1] / rz, 0,
      x[2] / rx, y[2] / ry, -KEY[2] / rz, 0,
      0, 0, 0, 1,
    ]);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shades[0].f);
    gl.viewport(0, 0, SHADE, SHADE);
    gl.clearColor(1, 1, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.depth.program);
    gl.uniformMatrix4fv(this.depth.at.uSee, false, box);
    for (const q of pieces) {
      if (!q.look.shadow) continue;
      const g = this.load(q.shape);
      gl.uniformMatrix4fv(this.depth.at.uWorld, false, q.world);
      gl.uniform1f(this.depth.at.uLump, 0);
      gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
    this.blur.use();
    gl.uniform1i(this.blur.at.uFrom, 1);
    gl.activeTexture(gl.TEXTURE1);
    // as wide on the set both ways, whatever the set's shape
    for (const [from, to, sx, sy] of [[0, 1, soft / (2 * rx), 0], [1, 0, 0, soft / (2 * ry)]]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shades[to].f);
      gl.bindTexture(gl.TEXTURE_2D, this.shades[from].t);
      gl.uniform2f(this.blur.at.uStep, sx, sy);
      this.blur.draw();
    }

    // ---- from the eye, through the window ----
    const [ex, ey, ez] = set.eye;
    const near = ez * 0.5, far = ez + 6, k = near / ez;
    const l = (-set.w / 2 - ex) * k, r = (set.w / 2 - ex) * k, b = (-set.h / 2 - ey) * k, t = (set.h / 2 - ey) * k;
    const eyeZ = set.front + ez;
    const lens = new Float32Array([2 * near / (r - l), 0, 0, 0, 0, 2 * near / (t - b), 0, 0, (r + l) / (r - l), (t + b) / (t - b), -(far + near) / (far - near), -1, 0, 0, -2 * far * near / (far - near), 0]);
    const see = mul(lens, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -ex, -ey, -eyeZ, 1]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, canvas.height - bh, bw, bh);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, canvas.height - bh, bw, bh);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const { program, at } = this.main;
    gl.useProgram(program);
    gl.uniform1i(at.uMap, 0);
    gl.uniform1i(at.uShade, 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.shades[0].t);
    gl.uniformMatrix4fv(at.uSee, false, see);
    gl.uniformMatrix4fv(at.uFromBox, false, box);
    gl.uniform3f(at.uEye, ex, ey, eyeZ);
    gl.uniform3f(at.uRoom, set.w / 2, set.h / 2, set.back);
    gl.uniform1f(at.uLift, set.lift ?? 0.05 * Math.min(1, snug * 1.4));
    gl.uniform1f(at.uLeast, this.fine ? 0.00006 : 0.0012);
    gl.uniform1f(at.uPose, set.still ? 0 : pose(time) % 5);
    const A = new Float32Array(STANDINS * 4), B = new Float32Array(STANDINS * 4), C = new Float32Array(STANDINS * 3);
    set.standins.slice(0, STANDINS).forEach((s, i) => {
      A.set([...s.a, s.r], i * 4); B.set([...(s.b || s.a), s.b ? 0.7 : 0], i * 4); C.set(s.c, i * 3);
    });
    gl.uniform4fv(at.uA, A); gl.uniform4fv(at.uB, B); gl.uniform3fv(at.uC, C);
    const nm = new Float32Array(9);
    for (const q of pieces) {
      const g = this.load(q.shape), { look } = q, w = q.world;
      gl.uniformMatrix4fv(at.uWorld, false, w);
      gl.uniformMatrix3fv(at.uNormal, false, normals(w, nm));
      gl.uniform3fv(at.uC1, q.c1); gl.uniform3fv(at.uC2, q.c2); gl.uniform3fv(at.uC3, q.c3);
      gl.uniform3f(at.uScale, Math.hypot(w[0], w[1], w[2]), Math.hypot(w[4], w[5], w[6]), Math.hypot(w[8], w[9], w[10]));
      gl.uniform4fv(at.uMarks, look.marks);
      gl.uniform3fv(at.uGaze, look.gaze || [0, 0, 1]);
      gl.uniform1i(at.uKind, look.kind); gl.uniform1i(at.uSelf, look.self);
      gl.uniform1f(at.uWax, look.wax); gl.uniform1f(at.uDeep, look.deep); gl.uniform1f(at.uShows, look.shows);
      gl.uniform1f(at.uLump, look.lump); gl.uniform1f(at.uSeed, look.seed);
      gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.bindVertexArray(null);
    return true;
  }
}

let studio = null;
export const theStudio = () => (studio ||= new Studio());
