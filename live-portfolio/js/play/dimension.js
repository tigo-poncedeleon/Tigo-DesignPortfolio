// play/dimension.js — the switch beside Play's title, from 2D to 3D.
//
// It is one object seen two ways. In 2D its knob is a flat square, "2D"
// written on it. But a square is only a cube looked at head-on, and that is
// what this one is, and the cube is a lump of clay: pressed, it tumbles
// across its tray, going from the page's pastel into plasticine colours as
// it turns, and comes to rest at an angle on its "3D" side, too big for the
// tray and casting a shadow into it. Pressed again it tumbles back, squares
// up to you, and is flat.
//
//   pointed at   the flat square tips a little and shows that it has a side;
//                standing, the cube turns to follow the pointer
//   dragged      it rolls under the hand, as far as the hand goes, and
//                falls to the side it was left nearest, or thrown towards
//   arriving     the first time Play is on screen the square tips once by
//                itself, to say there is something behind it
//
// Everything about the tumble is worked out from one number, p, 0 at 2D and
// 1 at 3D: where the cube is, how far it has turned, how high it is off the
// tray, and how much of the light is on it. A spring carries p from one end
// to the other and a drag sets it by hand, so the two can never disagree,
// and a press half-way just turns the spring round.
//
// The cube is drawn by a small shader rather than with CSS's own 3D: its
// edges are rounded like everything else here, which six flat faces cannot
// be, and it needs a real light and a real shadow. It is a rounded box
// marched a pixel at a time on a canvas a little bigger than the tray, and
// only while something about it is moving. With no WebGL the knob is a plain
// square that slides (css/play.css), and the switch still switches.

import { reduced, onReducedChange } from '../motion.js';
import { CLAY, CLAY_GLSL, clayMap, clayTexture, linear, pose } from './clay.js';

const KEY = 'draft.dimension';
const RAD = Math.PI / 180;

// ---- the pose ----
const TURN = 421 * RAD;     // once round, and on to its 3D side, 29° short of square
const PITCH = 27 * RAD;     // tipped down, so its top shows
const HOP = 30;             // how far it leaves the tray at mid-tumble (frame px)
const EYE = 230;            // how far away it is looked at from (frame px)
const PEEK = { yaw: 21 * RAD, pitch: 13 * RAD };
const LOOK = { yaw: 17 * RAD, pitch: 12 * RAD };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (v) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };

// A spring: `w` how quick it is, `z` how damped. Stepped finely, so it is the
// same spring at 60 and at 120 frames a second.
class Spring {
  constructor(w, z, v = 0) { this.w = w; this.z = z; this.x = v; this.v = 0; this.to = v; }
  step(dt) {
    for (let left = dt; left > 1e-5; left -= 1 / 240) {
      const h = Math.min(left, 1 / 240);
      this.v += (this.w * this.w * (this.to - this.x) - 2 * this.z * this.w * this.v) * h;
      this.x += this.v * h;
    }
    if (Math.abs(this.v) < 0.002 && Math.abs(this.to - this.x) < 0.0004) { this.jump(this.to); return false; }
    return true;
  }
  jump(v) { this.x = this.to = v; this.v = 0; }
}

// ---- the shader ----
const VERT = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';
const FRAG = `
precision highp float;
uniform vec2 uSize;      // the canvas, in CSS px
uniform float uDpr;
uniform vec3 uAt;        // the cube's middle: x and y from the canvas's middle, z off the tray
uniform mat3 uRot;       // the cube's own axes, in the room
uniform float uHalf, uRound, uEye, uDepth;
uniform vec3 uFace[6];   // +x -x +y -y +z -z
uniform vec3 uClay[6];   // the same sides in clay
uniform float uDyed;     // how far from the one to the other
uniform float uPose;
uniform vec4 uShadow;
uniform sampler2D uWords, uMap;
${CLAY_GLSL}

float box(vec3 p) {
  vec3 q = abs(p) - (uHalf - uRound);
  float d = length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - uRound;
  // not quite true, once it is clay
  vec3 k = p / uHalf * 2.6;
  return d + uDepth * uHalf * .015 * (sin(k.x + sin(k.y * 1.3 + 1.)) + sin(k.y * 1.1 + k.z + 2.) + sin(k.z * 1.4 - k.x * .7));
}
vec3 own(vec3 p) { return (p - uAt) * uRot; }
// the words are kept four to a picture: 2D and 3D across, the page's own type
// over the same rolled out of clay
float raised(vec2 at, float side) { return texture2D(uWords, vec2(at.x * .5 + side * .5, at.y * .5), .8).a; }

void main() {
  vec2 uv = gl_FragCoord.xy / uDpr - uSize * .5;
  // flat, it is seen from infinitely far; standing, from uEye away
  vec3 ro = vec3(uv * (1. - uDepth), uEye);
  vec3 rd = normalize(vec3(uv * uDepth, -uEye));

  // to the cube: the nearest the ray comes to it is kept, for a soft edge
  float t = uEye - uAt.z - uHalf * 2.2;
  float near = 1e3, tn = t;
  for (int i = 0; i < 60; i++) {
    float d = box(own(ro + rd * t));
    if (d < near) { near = d; tn = t; }
    if (d < .004 || t > uEye * 1.4) break;
    t += d * .94;
  }
  float cover = clamp(1. - near * uDpr, 0., 1.);

  // its shadow in the tray, soft with the distance it falls
  float shade = 0.;
  if (uDepth > .001 && cover < 1.) {
    vec3 L = normalize(vec3(-.16, .34, 1.));
    vec3 g = vec3(uv, 0.);
    float open = 1., s = 1.;
    for (int i = 0; i < 28; i++) {
      float d = box(own(g + L * s));
      open = min(open, .5 + .5 * d / (.16 * s + 1.5));
      if (open < 0. || s > uHalf * 6.) break;
      s += clamp(d, 1., 9.);
    }
    open = clamp(open, 0., 1.);
    shade = 1. - open * open * (3. - 2. * open);
  }
  // (let go of before the canvas's own edge, which would cut it)
  vec2 edge = uSize * .5 - abs(uv);
  shade *= smoothstep(0., uHalf * .5, min(edge.x, edge.y));
  vec4 under = vec4(uShadow.rgb, 1.) * (uShadow.a * shade * uDepth);
  if (cover <= 0.) { gl_FragColor = under; return; }

  vec3 p = own(ro + rd * tn);
  vec3 q = max(abs(p) - (uHalf - uRound), 0.) + 1e-5;
  vec3 n = normalize(q) * sign(p);

  // each side its own colour, running into the next round the edges
  vec3 w = pow(abs(n), vec3(mix(5., 16., uDepth)));
  w /= w.x + w.y + w.z;
  vec3 pastel = w.x * (n.x > 0. ? uFace[0] : uFace[1])
              + w.y * (n.y > 0. ? uFace[2] : uFace[3])
              + w.z * (n.z > 0. ? uFace[4] : uFace[5]);
  vec3 dyed = w.x * (n.x > 0. ? uClay[0] : uClay[1])
            + w.y * (n.y > 0. ? uClay[2] : uClay[3])
            + w.z * (n.z > 0. ? uClay[4] : uClay[5]);

  // flat, there is only the side you see, right out to its corners
  pastel = mix(uFace[4], pastel, smoothstep(0., .25, uDepth));

  // the words: 2D on the front, 3D on the side that comes round to it. Both
  // are read everywhere and one kept, so neither blurs where they meet.
  vec2 a = clamp(p.xy / uHalf * .5 + .5, 0., 1.);
  vec2 b = clamp(p.zy / uHalf * .5 + .5, 0., 1.);
  vec4 two = texture2D(uWords, vec2(a.x * .5, a.y * .5 + .5), -.7);
  vec4 three = texture2D(uWords, vec2(b.x * .5 + .5, b.y * .5 + .5), -.7);
  float rolled2 = texture2D(uWords, vec2(a.x * .5, a.y * .5), -.7).a;
  float rolled3 = texture2D(uWords, vec2(b.x * .5 + .5, b.y * .5), -.7).a;
  float onTwo = smoothstep(.7, .8, n.z), onThree = smoothstep(.7, .8, -n.x) * smoothstep(0., .4, uDepth);
  vec4 ink = two * onTwo + three * onThree;
  vec3 flatly = pastel * (1. - ink.a) + ink.rgb;
  if (uDepth <= 0.) { gl_FragColor = vec4(flatly, 1.) * cover + under * (1. - cover); return; }

  // ---- in clay (clay.js) ----
  vec3 V = -rd;
  vec3 soft = mix(toLight(pastel), dyed, uDyed);
  float open = 1., wax = 1.3, deep = .62;
  {
    // the words are letters of cream clay pressed on, so they stand proud
    float rolled = rolled2 * onTwo + rolled3 * onThree;
    vec3 inked = mix(soft, toLight(ink.rgb / max(ink.a, .001)), ink.a);
    soft = mix(inked, mix(soft, vec3(.956, .892, .738), smoothstep(.2, .8, rolled)), uDyed);
    vec2 e = vec2(.022, 0.);
    vec2 g2 = vec2(raised(a + e, 0.) - raised(a - e, 0.), raised(a + e.yx, 0.) - raised(a - e.yx, 0.)) * onTwo;
    vec2 g3 = vec2(raised(b + e, 1.) - raised(b - e, 1.), raised(b + e.yx, 1.) - raised(b - e.yx, 1.)) * onThree;
    n = normalize(n - (vec3(g2, 0.) + vec3(0., g3.y, g3.x)) * 1.15 * uDyed);
  }
  n = worked(uMap, p / uHalf * .19 + .21 + uPose * vec3(.31, .17, .23) * .02, n, deep);
  vec3 N = uRot * n;
  float low = clamp((p.y / uHalf) * .5 + .5, 0., 1.);
  vec3 lit = toScreen(clay(soft, N, V, 1., open * mix(.72, 1., low), uFace[4] * .10 * max(-N.y, 0.), wax));

  vec3 col = mix(flatly, lit, uDepth);
  gl_FragColor = vec4(min(col, 1.), 1.) * cover + under * (1. - cover);
}`;

// the sides in clay: right, 3D, top, under, 2D, back
const DYES = [CLAY.grass, CLAY.tomato, CLAY.yolk, CLAY.orange, CLAY.cobalt, CLAY.blush];

const rgb = (css) => {
  const c = rgb.ctx ||= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  c.clearRect(0, 0, 1, 1);
  c.fillStyle = css;
  c.fillRect(0, 0, 1, 1);
  return [...c.getImageData(0, 0, 1, 1).data].map((v) => v / 255);
};

function createCube(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  let at = {};
  let printed = false;

  function build() {
    const program = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return false; }
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    // one triangle, bigger than the canvas
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    at = {};
    for (const n of ['uSize', 'uDpr', 'uAt', 'uRot', 'uHalf', 'uRound', 'uEye', 'uDepth', 'uFace', 'uClay', 'uDyed', 'uPose', 'uShadow', 'uWords', 'uMap']) {
      at[n] = gl.getUniformLocation(program, n);
    }
    // the clay's prints, once clay() is told it is wanted: smooth until then
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    if (printed) clayTexture(gl, 1);
    gl.uniform1i(at.uWords, 0);
    gl.uniform1i(at.uMap, 1);
    gl.uniform3fv(at.uClay, DYES.flatMap(linear));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    return true;
  }
  if (!build()) return null;

  return {
    gl,
    build,
    clay() {
      if (printed || !clayMap()) return;
      printed = true;
      clayTexture(gl, 1);
      gl.activeTexture(gl.TEXTURE0);
    },
    // the words, the page's own type at its size on the knob
    // `rolled` gives a letter's strokes, once the clay ones are here
    words(texts, { font, size, side, ink, rolled }) {
      const S = 256;
      const c = Object.assign(document.createElement('canvas'), { width: S * texts.length, height: S * 2 }).getContext('2d');
      c.font = `${(size / side) * S}px ${font}`;
      c.fillStyle = c.strokeStyle = ink;
      c.textAlign = 'center';
      c.lineCap = c.lineJoin = 'round';
      texts.forEach((t, i) => {
        // set by its capitals' own height, so it stands in the exact middle
        const m = c.measureText(t);
        c.fillText(t, S * (i + 0.5), S / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
        if (!rolled) { c.fillText(t, S * (i + 0.5), S * 1.5 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); return; }
        // two letters side by side, on a board 4 by 6 each
        const k = S * 0.068, slim = 0.94;
        c.lineWidth = k * 1.45;
        [...t].forEach((ch, n) => {
          for (const line of rolled(ch)) {
            c.beginPath();
            for (const [x, y] of line) c.lineTo(S * (i + 0.5) + (n ? 1 : -1) * k * 2.75 + (x - 2) * k * slim, S * 1.5 - (y - 3) * k);
            c.stroke();
          }
        });
      });
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    colours({ faces, shadow }) {
      gl.uniform3fv(at.uFace, faces.flatMap((f) => rgb(f).slice(0, 3)));
      gl.uniform4fv(at.uShadow, rgb(shadow));
    },
    draw({ w, h, dpr, x, y, z, rot, half, round, eye, depth, dyed, pose }) {
      const bw = Math.round(w * dpr);
      const bh = Math.round(h * dpr);
      if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
      gl.viewport(0, 0, bw, bh);
      gl.uniform2f(at.uSize, w, h);
      gl.uniform1f(at.uDpr, dpr);
      gl.uniform3f(at.uAt, x, y, z);
      gl.uniformMatrix3fv(at.uRot, false, rot);
      gl.uniform1f(at.uHalf, half);
      gl.uniform1f(at.uRound, round);
      gl.uniform1f(at.uEye, eye);
      gl.uniform1f(at.uDepth, depth);
      gl.uniform1f(at.uDyed, dyed);
      gl.uniform1f(at.uPose, pose);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

// The cube's axes for a turn (to the right, about its upright) and then a tip
// (its top towards you), column by column, as WebGL wants them.
function axes(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy];
}

// ---- the switch ----
// `onChange('2d' | '3d')` is told as soon as it is decided, not when the cube
// lands, and `onNear()` when a hand comes to it, before anything is. What it
// says is kept for the visit, like the page's colour.
export function createDimension(button, { onChange = () => {}, onNear = () => {} } = {}) {
  const canvas = button.querySelector('.dim-cube');
  const knob = button.querySelector('.dim-knob');
  const saved = () => { try { return sessionStorage.getItem(KEY) === '3d' ? '3d' : '2d'; } catch { return '2d'; } };

  let mode = saved();
  let cube = createCube(canvas);
  const p = new Spring(10.5, 0.66, mode === '3d' ? 1 : 0);   // 2D to 3D
  const peek = new Spring(15, 0.5);                          // the flat square's tip
  const lx = new Spring(11, 0.62);                           // where the cube looks
  const ly = new Spring(11, 0.62);
  const press = new Spring(26, 0.6);
  let turnings = 0;
  let rolled = null;

  // ---- the drawing ----
  // the switch's own measurements, read off its CSS (all of them --u's)
  let m = null;
  function measure() {
    const cs = getComputedStyle(button);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const side = knob.offsetWidth;
    if (!side) { m = null; return; }
    const travel = button.clientWidth - side - 2 * knob.offsetLeft;
    m = { w, h, side, travel, round: parseFloat(getComputedStyle(knob).borderTopLeftRadius), k: side / 44, dpr: Math.min(devicePixelRatio || 1, 3) };
    if (!cube || !w) return;
    cube.words(['2D', '3D'], { font: cs.fontFamily, size: parseFloat(cs.fontSize), side, ink: cs.getPropertyValue('--pastel-ink'), rolled });
    paint();
  }
  // the colours are the page's own, and the shadow changes with its paper
  function paint() {
    if (!cube) return;
    const cs = getComputedStyle(button);
    const v = (name) => cs.getPropertyValue(name).trim();
    cube.colours({
      faces: ['--dim-right', '--dim-3d', '--dim-top', '--dim-under', '--dim-2d', '--dim-back'].map(v),
      shadow: v('--dim-shadow'),
    });
  }

  function draw() {
    if (!m) return;
    const x = (p.x - 0.5) * m.travel;
    knob.style.translate = `${p.x * m.travel}px 0`;
    if (!cube || !m.w) return;
    // Past the 2D end, as the spring lands there, it slides and stays flat.
    const turned = Math.max(0, p.x);
    const stand = smooth(turned / 0.22);                     // how much of a cube it is by now
    const tip = peek.x * (1 - stand);
    const look = smooth((p.x - 0.6) / 0.4);
    const depth = clamp(stand + (1 - stand) * Math.abs(peek.x) * 0.9, 0, 1);
    const yaw = turned * TURN + tip * PEEK.yaw + look * lx.x * LOOK.yaw;
    const pitch = smooth(turned / 0.7) * PITCH + tip * PEEK.pitch + look * ly.x * LOOK.pitch;
    const rot = axes(yaw, pitch);
    const half = (m.side / 2) * (1 - 0.07 * press.x);
    // flat, its corners are the tray's; standing, they are a little tighter
    const round = m.round * (1 - 0.16 * depth);
    // resting on the tray by its lowest corner, and off it in the tumble
    const reach = (half - round) * (Math.abs(rot[2]) + Math.abs(rot[5]) + Math.abs(rot[8])) + round;
    const hop = p.x > 0 && p.x < 1 ? 4 * p.x * (1 - p.x) * HOP * m.k : 0;
    cube.draw({ w: m.w, h: m.h, dpr: m.dpr, x, y: 0, z: reach + hop, rot, half, round, eye: EYE * m.k, depth,
      dyed: smooth(turned / 0.3), pose: turnings });
  }

  let raf = 0;
  let last = 0;
  let held = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let busy = held;
    if (!held && p.step(dt)) busy = true;
    if (busy) turnings = pose(now / 1000) % 7;
    for (const s of [peek, lx, ly, press]) if (s.step(dt)) busy = true;
    draw();
    raf = busy ? requestAnimationFrame(frame) : 0;
  }
  function wake() {
    if (reduced()) {
      for (const s of [p, press]) s.jump(s.to);
      for (const s of [peek, lx, ly]) s.jump(0);
      draw();
      return;
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  // ---- switching ----
  function show() {
    button.setAttribute('aria-checked', String(mode === '3d'));
    p.to = mode === '3d' ? 1 : 0;
    peek.to = 0;
    wake();
  }
  function set(next) {
    const changed = next !== mode;
    mode = next;
    show();
    if (!changed) return;
    try { sessionStorage.setItem(KEY, mode); } catch { /* private mode */ }
    onChange(mode);
  }

  // A press is a click, so the keyboard's Space and Enter are too. A drag is
  // told from a press by having gone somewhere, and swallows the click it
  // ends in.
  let grab = null;
  let dragged = false;
  button.addEventListener('mousedown', (e) => e.preventDefault());  // the keys stay with an open game
  button.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || !m) return;
    dragged = false;
    grab = { x: e.clientX, p: p.x, t: e.timeStamp, last: p.x, v: 0 };
    button.setPointerCapture(e.pointerId);
    press.to = 1;
    wake();
  });
  button.addEventListener('pointermove', (e) => {
    if (!grab || reduced()) return;
    const dx = e.clientX - grab.x;
    if (!dragged && Math.abs(dx) < 4) return;
    dragged = held = true;
    // past either end it gives a little, and no more
    let to = grab.p + dx / m.travel;
    if (to < 0) to = -0.12 * (1 - Math.exp(to * 3));
    if (to > 1) to = 1 + 0.12 * (1 - Math.exp((1 - to) * 3));
    const dt = Math.max(1, e.timeStamp - grab.t) / 1000;
    grab.v += ((to - grab.last) / dt - grab.v) * 0.5;
    grab.t = e.timeStamp;
    grab.last = p.x = to;
    wake();
  });
  const drop = (e) => {
    if (!grab) return;
    const { v, t } = grab;
    grab = null;
    held = false;
    press.to = 0;
    if (dragged) {
      p.v = e.timeStamp - t < 60 ? clamp(v, -9, 9) : 0;
      set(p.x + p.v * 0.14 > 0.5 ? '3d' : '2d');
    }
    wake();
  };
  button.addEventListener('pointerup', drop);
  button.addEventListener('pointercancel', drop);
  button.addEventListener('click', (e) => {
    if (dragged && e.detail > 0) { dragged = false; return; }
    dragged = false;
    set(mode === '3d' ? '2d' : '3d');
  });

  // ---- the pointer near it ----
  button.addEventListener('pointerenter', onNear);
  button.addEventListener('focus', onNear);
  button.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || mode === '3d') return;
    peek.to = 1;
    wake();
  });
  button.addEventListener('pointerleave', () => { if (peek.to) { peek.to = 0; wake(); } });
  let awake = false;
  addEventListener('pointermove', (e) => {
    if (!awake || mode !== '3d' || e.pointerType !== 'mouse' || held) return;
    const r = button.getBoundingClientRect();
    const dx = e.clientX - (r.right - r.height / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    // turned most by a pointer a few cubes away, and no more by one further
    const far = Math.hypot(dx, dy) + 3 * r.height;
    lx.to = (dx / far) * 1.1;
    ly.to = (dy / far) * 1.1;
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { lx.to = ly.to = 0; if (awake) wake(); });

  // ---- keeping up ----
  new ResizeObserver(() => { measure(); draw(); }).observe(button);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); button.removeAttribute('data-lit'); });
  canvas.addEventListener('webglcontextrestored', () => {
    if (cube?.build()) { button.setAttribute('data-lit', ''); measure(); draw(); }
  });
  onReducedChange(wake);

  button.toggleAttribute('data-lit', !!cube);
  measure();
  show();

  let hinted = false;
  return {
    get mode() { return mode; },
    // the clay is here for the rest of the page: its prints, and its letters
    clay(strokes) { rolled = strokes; cube?.clay(); measure(); draw(); },
    // Play is on screen, or has gone. The first time, the square tips once.
    enter() {
      awake = true;
      paint();
      wake();
      if (hinted || mode === '3d' || reduced()) return;
      hinted = true;
      setTimeout(() => {
        if (!awake || mode === '3d') return;
        peek.to = 1;
        wake();
        setTimeout(() => { if (!button.matches(':hover')) { peek.to = 0; wake(); } }, 420);
      }, 900);
    },
    leave() { awake = false; peek.to = lx.to = ly.to = 0; },
  };
}
