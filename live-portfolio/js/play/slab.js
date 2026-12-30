// play/slab.js — the page's own furniture, in clay.
//
// The tiles, the coil round each screen, the Play pills, the keys: all of it
// is made of the same clay as the games' sets and under the same light
// (clay.js), but none of it ever has to be drawn twice. So each is pressed
// once, as a small picture that stretches, and handed to the stylesheet
// (css/play.css, "in clay") as a custom property on the Play page:
//
//   --clay-slab-*   a tile's rim and the side under it. Its middle is left
//                   open, so what stretches is only ever an edge
//   --clay-print-*  a square of worked clay that repeats, for the middles
//   --clay-coil     a rolled coil, to go round a screen; --clay-tray, a
//                   thinner one, round the switch
//   --clay-pill, --clay-pill-lit, --clay-key   whole, for the small things
//
// The stylesheet cuts the rims in nine (border-image), corners kept and
// edges stretched, which is why a tile can grow into the stage without its
// clay smearing. Sizes here are frame pixels, the ones the stylesheet counts
// in with --u, and the two have to agree: `cut` is each picture's slice, and
// `out` how far it reaches past the thing it is on.

import { CLAY, CLAY_GLSL, clayMap, clayTexture, linear, sheet } from './clay.js';

const FRAG = `
precision highp float;
uniform vec2 uSize;       // the picture, in frame px
uniform float uScale;     // device px to one of them
uniform vec4 uBox;        // the thing's middle and half its size, y up
uniform float uRound;     // its corner
uniform float uEdge;      // how fat the edge is
uniform float uDeep;      // how thick it is
uniform float uSkew;      // how much of its side is seen
uniform float uHollow;    // 1: only the rim is wanted
uniform int uKind;        // 0 a print, 1 a slab, 2 a coil
uniform vec3 uColour;
uniform float uPeriod, uWax;
uniform sampler2D uMap;
${CLAY_GLSL}

float wob(vec2 p) { return sin(p.x * .061 + sin(p.y * .043)) * .5 + sin(p.y * .083 + 1.7 + sin(p.x * .037)) * .5; }
float flat_(vec2 p) {
  vec2 q = abs(p - uBox.xy) - uBox.zw + uRound;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uRound;
}
float shape(vec3 p) {
  float r = flat_(p.xy);
  if (uKind == 2) {
    float fat = uEdge * (1. + .10 * wob(p.xy * 1.7));
    return length(vec2(r - uEdge, p.z)) - fat;
  }
  r += .9 * wob(p.xy + p.z * 1.4);
  vec2 w = vec2(r + uEdge, abs(p.z + uDeep * .5) - uDeep * .5 + uEdge);
  return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - uEdge;
}
vec3 facing(vec3 p) {
  vec2 e = vec2(.25, 0.);
  return normalize(vec3(shape(p + e.xyy) - shape(p - e.xyy), shape(p + e.yxy) - shape(p - e.yxy), shape(p + e.yyx) - shape(p - e.yyx)));
}

void main() {
  vec2 at = gl_FragCoord.xy / uScale;
  vec3 base = toLight(uColour);
  vec3 V = normalize(vec3(0., -uSkew * .5, 1.));

  if (uKind == 0) {
    vec3 p = vec3(at / uPeriod, 0.);
    vec3 N = worked(uMap, p, vec3(0., 0., 1.), .36);
    N = worked(uMap, p * 2. + .37, N, .12);
    gl_FragColor = vec4(toScreen(clay(base, N, V, 1., 1., vec3(0.), uWax)), 1.);
    return;
  }

  // straight at it, but a little from below, so its side shows
  vec3 dir = vec3(0., uSkew, -1.);
  float up = uKind == 2 ? uEdge * 1.5 : 4.;
  float z = up, near = 1e3, nz = up;
  float reach = length(dir);
  for (int i = 0; i < 90; i++) {
    vec3 p = vec3(at.x, at.y - uSkew * z, z);
    float d = shape(p);
    if (d < near) { near = d; nz = z; }
    if (d < .01 || z < -uDeep - 8.) break;
    z -= d / reach * .9;
  }
  float cover = clamp(.5 - (near - .5 / uScale) * uScale, 0., 1.);

  // a coil lies on the tile, and its shadow with it
  float dark = 0.;
  if (uKind == 2 && cover < 1.) {
    vec3 g = vec3(at, -uEdge * .55);
    float open = 1., s = .6;
    for (int i = 0; i < 24; i++) {
      float d = shape(g + KEY * s);
      open = min(open, .5 + .5 * d / (.20 * s + .8));
      if (open < 0. || s > uEdge * 7.) break;
      s += clamp(d, .5, 4.);
    }
    open = clamp(open, 0., 1.);
    dark = (1. - open * open * (3. - 2. * open)) * .30;
    dark = max(dark, .34 * exp(-max(shape(g), 0.) / (uEdge * .35)));
  }
  vec3 under = toScreen(toLight(vec3(.29, .22, .52)) * .6);

  vec3 p = vec3(at.x, at.y - uSkew * nz, nz);
  vec3 n = facing(p);
  vec3 N = worked(uMap, p / uPeriod + .13, n, .52);
  N = worked(uMap, p / uPeriod * 2.3 + .4, N, .22);
  // down its side it sees less of the studio
  float open = 1. - .42 * smoothstep(0., uDeep, -p.z) * (1. - max(n.z, 0.));
  vec3 bounce = base * base * .30 * max(-N.y, 0.);
  vec3 col = toScreen(clay(base, N, V, 1., open, bounce, uWax));
  // the middle is let go of, for the print under it to show
  float in_ = -flat_(p.xy);
  float keep = 1. - uHollow * smoothstep(uEdge + 5., uEdge + 24., in_);
  float a = cover * keep;
  gl_FragColor = vec4(col * a + under * dark * (1. - cover), a + dark * (1. - cover));
}`;

// what is pressed, and how: `size` of the thing in the picture, `out` past
// it (top and sides, then its foot), and the rest as the shader has it
const slab = { kind: 1, size: 400, round: 32, edge: 13, deep: 30, skew: 0.5, out: [6, 24], hollow: 1, wax: 0.8 };
const pill = { kind: 1, size: 72, round: 20, high: 40, edge: 12, deep: 25, skew: 0.28, out: [4, 12], hollow: 0, wax: 1 };
const key = { kind: 1, size: 40, round: 8, high: 27, edge: 6, deep: 14, skew: 0.32, out: [3, 8], hollow: 0, wax: 1 };
export const THINGS = {
  'slab-pong': { ...slab, colour: CLAY.lavender },
  'slab-snake': { ...slab, colour: CLAY.mint },
  'slab-flappy': { ...slab, colour: CLAY.sky },
  'print-pong': { kind: 0, size: 320, colour: CLAY.lavender },
  'print-snake': { kind: 0, size: 320, colour: CLAY.mint },
  'print-flappy': { kind: 0, size: 320, colour: CLAY.sky },
  'print-tray': { kind: 0, size: 320, colour: CLAY.peach },
  coil: { kind: 2, size: 200, round: 20, edge: 6, deep: 6, skew: 0, out: [20, 20], hollow: 0, wax: 1, colour: CLAY.cream },
  pill: { ...pill, colour: CLAY.cream },
  'pill-lit': { ...pill, colour: CLAY.yolk },
  key: { ...key, colour: CLAY.yolk },
  tray: { kind: 2, size: 130, high: 56, round: 19, edge: 3.5, deep: 4, skew: 0, out: [16, 16], hollow: 0, wax: 1, colour: CLAY.cream },
};

function press(gl, s, thing, scale) {
  const { kind, size, high = size, out = [0, 0] } = thing;
  const w = size + 2 * out[0], h = high + out[0] + out[1];
  const bw = Math.round(w * scale), bh = Math.round(h * scale);
  gl.canvas.width = bw; gl.canvas.height = bh;
  gl.viewport(0, 0, bw, bh);
  s.use();
  const { at } = s;
  gl.uniform1i(at.uMap, 0);
  gl.uniform2f(at.uSize, w, h);
  gl.uniform1f(at.uScale, scale);
  gl.uniform4f(at.uBox, w / 2, out[1] + high / 2, size / 2, high / 2);
  gl.uniform1f(at.uRound, thing.round || 0);
  gl.uniform1f(at.uEdge, thing.edge || 0);
  gl.uniform1f(at.uDeep, thing.deep || 1);
  gl.uniform1f(at.uSkew, thing.skew || 0);
  gl.uniform1f(at.uHollow, thing.hollow || 0);
  gl.uniform1i(at.uKind, kind);
  gl.uniform3fv(at.uColour, linear(thing.colour).map((v) => v ** (1 / 2.2)));
  gl.uniform1f(at.uPeriod, 320);
  gl.uniform1f(at.uWax, thing.wax ?? 0.6);
  s.draw();
  // a copy, since the next one is drawn over it
  const copy = Object.assign(document.createElement('canvas'), { width: bw, height: bh });
  copy.getContext('2d').drawImage(gl.canvas, 0, 0);
  return copy;
}

let made = null;
// Press them all and lay them on `el`, once. Resolves to whether it could,
// and can be asked again if it could not.
export function dressPage(el, scale) {
  return (made ||= (async () => {
    if (!clayMap()) return false;
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true });
    const s = gl && sheet(gl, FRAG);
    if (!s) return false;
    clayTexture(gl, 0);
    const urls = [];
    for (const [name, thing] of Object.entries(THINGS)) {
      const copy = press(gl, s, thing, scale);
      urls.push(new Promise((done) => copy.toBlob((b) => done([name, URL.createObjectURL(b)]))));
      // one to a frame, so the page never waits for all of them
      await new Promise((r) => setTimeout(r));
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const all = await Promise.all(urls);
    // decoded before they are used, or the page would blink
    await Promise.all(all.map(([, url]) => Object.assign(new Image(), { src: url }).decode().catch(() => {})));
    for (const [name, url] of all) el.style.setProperty(`--clay-${name}`, `url("${url}")`);
    return true;
  })().catch(() => false).then((could) => { if (!could) made = null; return could; }));
}
