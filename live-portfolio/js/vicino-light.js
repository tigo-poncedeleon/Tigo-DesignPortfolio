// vicino-light.js — the light in Vicino's results: one white beam, a glass
// with three coated planes through it, the three colours it comes out as, and
// the polished card they fall across (js/vicino-results.js turns the glass;
// css/vicino-results.css is the card).
//
// The glass is a real thing that can be bought: an X-cube, the block inside
// a projector that splits white light in three. Each plane in it is coated
// to send one part of the light off to a side and let the rest go by. This
// one is six-sided, with a plane between every two opposite edges, so a beam
// that comes in square to a side leaves square to three others, and turned
// by a sixth it is the same glass again. A plane turned by an angle throws
// its beam round by twice that, so over a sixth of a turn each beam moves on
// to where the next one was.
//
// It is one fragment shader on a clear canvas, laid over the page and the
// card and under the card's words. What it draws is only the light: colour
// where a beam lands, a little shade round the glass's foot, and the glass.
// The card is told apart from the page by where it is. The page is paper and
// takes the colour; the card is polished, so it takes less of it, gives back
// the glass standing on it, and lights up along its edge where a beam goes
// over. At rest all of it is turned down, since there are words to read.

const VERTEX = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 frag;
uniform vec2 uSize;    // the scene, in its own measure
uniform float uPx;     // device pixels to one of those
uniform vec2 uAt;      // the glass's middle, on the table
uniform float uR;      // its middle to its corner
uniform float uTurn;
uniform float uTop;    // where the white beam comes in
uniform float uFall;   // its fall to the glass, 0 to 1
uniform float uOut;    // the three beams' way out, 0 to 1
uniform float uWide;   // a beam's half width
uniform vec3 uBeam[3]; // the thrown beams: where each points, its colour's place in the ramp, how strong
uniform vec2 uMid;     // the one that goes straight on: its colour's place, how strong
uniform float uWhole;  // how much of the light is let out in one spread
uniform vec2 uEnds;    // where all of it is gone: how far from the glass, and how far down
uniform vec4 uCard;    // the card: left, top, width, height
uniform float uRound;
uniform vec3 uPage;    // the page's colour, and the card's
uniform vec3 uPlate;
uniform float uDark;
uniform float uStir;   // 0 at rest, 1 in the middle of a turn: the light is kept low while it is read by

const float PI = 3.14159265;
const float LEAN = .5;     // how far the glass is seen from the front
const float INDEX = 1.47;
const float DEEP = .78;    // its height, to its middle-to-corner

float T;                   // the glass's turn, and which way up it is being looked at: the
float F = 1.;              // card shows it the other way up

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// the coating's colour by where it sends the light, in degrees round from
// straight down: teal to the left, violet down the middle, apricot right
vec3 ramp(float a) {
  const vec3 mint = vec3(.42, .93, .76), teal = vec3(.10, .80, .84), blue = vec3(.28, .58, 1.), violet = vec3(.47, .40, 1.),
             pink = vec3(1., .40, .74), apricot = vec3(1., .55, .15), gold = vec3(1., .82, .30);
  vec3 c = mix(mint, teal, smoothstep(-115., -66., a));
  c = mix(c, blue, smoothstep(-54., -26., a));
  c = mix(c, violet, smoothstep(-24., -4., a));
  c = mix(c, pink, smoothstep(5., 30., a));
  c = mix(c, apricot, smoothstep(28., 54., a));
  return mix(c, gold, smoothstep(68., 118., a));
}

// how far outside the card a place is
float off(vec2 p) {
  vec2 h = uCard.zw * .5, q = abs(p - uCard.xy - h) - h + uRound;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uRound;
}
void over(inout vec4 L, vec3 c, float a) { L = vec4(c * a, a) + L * (1. - a); }

// one coloured beam: how bright it is here, and its colour. The polished
// card blurs it a little more than the page does
void beam(vec2 q, float deg, float base, float power, float len, float card, inout vec3 sum, inout float all, inout float hot) {
  float a = radians(deg);
  vec2 v = vec2(sin(a), cos(a));
  float t = dot(q, v), s = dot(q, vec2(v.y, -v.x));
  float far = uEnds.x * 1.2;
  float reach = uOut * uEnds.x * 1.6;
  float on = smoothstep(-4., 10., t) * (1. - smoothstep(reach * .5, reach, t)) * power * exp(-t / len);
  if (on < .002) return;
  float w = uWide * (1. + t * .0026), x = abs(s) / w;
  // its edges soften as it goes, and it is made of finer ones
  float soft = .22 + min(t / (far * 1.6), .62) + card * .10;
  float body = 1. - smoothstep(1. - min(soft, .96), 1. + soft * .9, x);
  float grain = noise(vec2(s * .42 + 40., base * .31)) * .6 + noise(vec2(s * 1.3, base * .7 + 7.)) * .4;
  body *= .82 + .30 * grain;
  float skirt = exp(-x * .62) * .26 + exp(-x * .17) * .10;
  float line = exp(-x * x * 9.);
  float i = (body * .95 + skirt) * on;
  vec3 c = ramp(base + clamp(s / w, -3.4, 3.4) * 13.);
  sum += c * i; all += i;
  hot += line * on * .46 * exp(-t / (far * .5));
}

// what the light does at a place on the page or the card, as a layer to lay
// over it: colour times cover, and cover
vec4 light(vec2 p, bool under) {
  vec2 q = p - uAt;
  vec4 L = vec4(0.);
  float d = off(p), card = 1. - smoothstep(-.6, .6, d);
  float rim = exp(-pow((d + 1.1) / 1.25, 2.));
  float r = uR * .866;

  // the white beam, down to the glass. White on a white page is only seen by
  // what is round it, so it has a soft cool shade to each side
  float yFall = mix(uTop, uAt.y, uFall);
  float w = uWide * 1.05, ax = abs(q.x);
  float into = smoothstep(uTop - 1., uTop + 3., p.y) * (1. - smoothstep(yFall - 26., yFall, p.y - 2.)) * mix(mix(.3, .1, uDark), 1., uStir);
  float white = (1. - smoothstep(w * .72, w * 1.12, ax)) * into;
  over(L, mix(vec3(.30, .42, .62), vec3(.75, .86, 1.), uDark), exp(-max(ax - w * .7, 0.) / (w * 1.15)) * into * mix(.15, .10, uDark) * (1. - white));
  float fr = into * mix(.5, .7, uDark);
  over(L, vec3(1., .62, .34), fr * .34 * exp(-pow((q.x - w * 1.02) / (w * .15), 2.)));
  over(L, vec3(.30, .66, 1.), fr * .40 * exp(-pow((q.x + w * 1.02) / (w * .15), 2.)));

  // under the glass and just off its foot, less light
  vec2 n = q - vec2(0., uR * .08);
  float hex = max(max(abs(dot(n, vec2(cos(uTurn + PI / 6.), sin(uTurn + PI / 6.)))), abs(dot(n, vec2(cos(uTurn + PI / 2.), sin(uTurn + PI / 2.))))), abs(dot(n, vec2(cos(uTurn + PI * 5. / 6.), sin(uTurn + PI * 5. / 6.)))));
  float shade = 1. - smoothstep(r - uR * .20, r + uR * .46, hex);
  over(L, vec3(.05, .07, .20), (under ? .08 : .17) * shade * shade * mix(1., 1.6, uDark));

  vec3 sum = vec3(0.); float all = 0., hot = 0.;
  if (uOut > .001) {
    // (the one that points into the card goes furthest, and none goes far)
    float near = uR * 1.2;
    beam(q, 0., uMid.x, uMid.y, near, card, sum, all, hot);
    for (int i = 0; i < 3; i++) if (uBeam[i].z > .002) beam(q, uBeam[i].x, uBeam[i].y, uBeam[i].z, mix(uR * 3., near, smoothstep(-24., 56., uBeam[i].x)), card, sum, all, hot);
    // and the scatter between them, all the colours in order, in the fine
    // streaks a cut edge throws
    float phi = degrees(atan(q.x, q.y)), t = length(q);
    float left = uBeam[0].y, right = uBeam[1].y;
    float place = phi < 0. ? mix(uMid.x, left, clamp(-phi / 60., 0., 1.4)) : mix(uMid.x, right, clamp(phi / 60., 0., 1.4));
    float fan = smoothstep(84., 44., abs(phi)) * smoothstep(uR * .3, uR * 1.1, t) * smoothstep(.25, 1., uOut) * uMid.y;
    float streak = noise(vec2(phi * .55 + degrees(uTurn) * .8, 3.)) * .6 + noise(vec2(phi * 1.9 + degrees(uTurn), 9.)) * .4;
    fan *= (.45 + 1.1 * streak) * .46 * exp(-max(t - uR, 0.) / (uR * 1.05)) + uWhole * (.40 + .40 * streak) * .30 * exp(-max(t - uR, 0.) / (uR * 1.6));
    fan *= 1. - .72 * (1. - card) * smoothstep(uR * 1.3, uR * 3.4, t);   // (beside the card it would be a stripe)
    sum += ramp(place) * fan; all += fan;
  }
  if (all > 0.) {
    vec3 hue = sum / all;
    // it goes out before the canvas does
    float gone = smoothstep(0., 60., p.x) * smoothstep(0., uR * 1.5, uCard.x + uCard.z - p.x) * smoothstep(0., 84., uSize.y - p.y) * smoothstep(0., 22., p.y)
      // and before it gets to any words
      * (1. - smoothstep(uEnds.x * .42, uEnds.x, length(q))) * (1. - smoothstep(uEnds.y - uR * .8, uEnds.y, p.y));
    float k = mix(1., mix(.60, mix(.34, .46, uStir), smoothstep(uR * .9, uR * 3., length(q))), card) + rim * 1.2;
    k *= mix(.64, 1., uStir);
    float ink = (1. - exp(-all * 1.35 * k)) * gone;
    if (uDark > .5) {
      L.rgb += hue * ink * mix(.62, .50, card);
      L.rgb += vec3(1.) * clamp(hot, 0., .8) * .42 * gone;
    } else {
      over(L, min(mix(vec3(1.), hue, .80) * 1.05, 1.), ink * .93);
      over(L, vec3(1.), clamp(hot, 0., .8) * (1. - exp(-all * 2.)) * gone);
    }
  }
  over(L, vec3(1.), white * .95);
  return L;
}

// the same place as the glass sees it, with the page or the card under it
vec3 table(vec2 p, bool under) {
  float d = off(p);
  vec3 base = mix(uPage, uPlate, 1. - smoothstep(-.6, .6, d));
  base *= 1. - .10 * exp(-pow((d - .8) / 1.4, 2.));
  base *= 1. - .05 * (1. - uDark);
  vec4 L = light(p, under);
  return L.rgb + base * (1. - L.a);
}

// the room, as far as the glass can see it: a white tent, open at the front
vec3 room(vec3 d) {
  float h = d.z;
  vec3 c = mix(vec3(.62, .72, .76), vec3(.97, .99, 1.), smoothstep(-.35, .55, h));
  float a = atan(d.y, d.x);
  c += .34 * smoothstep(.72, .98, sin(a * 1. + 2.2)) * smoothstep(-.2, .3, h);
  c -= .20 * smoothstep(.80, 1., sin(a * 2. - .5)) * smoothstep(.7, .0, abs(h));
  return c * mix(1., .52, uDark);
}

// what a coat sends back, from how squarely it is met: it runs through the
// page's three colours, a third of the way on for each plane
vec3 coat(float c, float plane) {
  float a = fract(c * .85 + plane / 3. + .04) * 3.;
  vec3 teal = vec3(.10, .86, .90), violet = vec3(.50, .40, 1.), apricot = vec3(1., .58, .22);
  vec3 k = a < 1. ? mix(teal, violet, a) : a < 2. ? mix(violet, apricot, a - 1.) : mix(apricot, teal, a - 2.);
  return k * .82;
}

// a ray followed through the glass. way says which of the planes it meets
// send it off, and which let it by
vec3 follow(vec3 p, vec3 d, float H, int way) {
  vec3 got = vec3(1.);
  float r = uR * .866;
  int met = 0;
  for (int step_ = 0; step_ < 8; step_++) {
    float best = 1e5; vec3 n = vec3(0.); int kind = 0; float hue = 0.;
    for (int i = 0; i < 6; i++) {
      float a = T + PI / 6. + float(i) * PI / 3.;
      vec3 m = vec3(cos(a), sin(a), 0.);
      float dn = dot(d, m);
      if (dn > 1e-4) { float t = (r - dot(p, m)) / dn; if (t > 1e-3 && t < best) { best = t; n = m; kind = 1; } }
    }
    if (d.z < -1e-4) { float t = -p.z / d.z; if (t > 1e-3 && t < best) { best = t; n = vec3(0, 0, -1); kind = 2; } }
    if (d.z > 1e-4) { float t = (H - p.z) / d.z; if (t > 1e-3 && t < best) { best = t; n = vec3(0, 0, 1); kind = 3; } }
    for (int i = 0; i < 3; i++) {
      vec3 along = vec3(cos(T + float(i) * PI / 3.), sin(T + float(i) * PI / 3.), 0.);
      vec3 m = vec3(-along.y, along.x, 0.);
      float dn = dot(d, m);
      if (abs(dn) > 1e-4) { float t = -dot(p, m) / dn; if (t > 2e-2 && t < best) { best = t; n = m; kind = 4; hue = float(i); } }
    }
    if (best > 9e4) return got * vec3(.86, .9, .92);
    p += d * best;
    got *= exp(-best * vec3(.0018, .0007, .0004));
    if (kind == 4) {
      // met by a coat, it is followed both ways, on two of the four tries
      // each, so each try stands for twice its light
      vec3 back = coat(abs(dot(d, n)), hue);
      bool off = ((way >> met) & 1) == 1;
      if (met < 2) {
        if (off) { got *= back * 1.9; d = reflect(d, n); } else got *= mix(vec3(1.), 1.08 - back, .62) * 2.;
      }
      met++;
      continue;
    }
    if (dot(d, n) < 0.) n = -n;
    vec3 o = refract(d, -n, INDEX);
    if (kind == 2) return got * table(p.xy * vec2(1., F) + uAt, true);    // it stands on the table
    if (dot(o, o) < .01) { d = reflect(d, -n); got *= .97; continue; }
    float f = pow(1. - abs(dot(o, n)), 4.) * .8;
    vec3 sees = o.z < -.02 ? table((p + o * (p.z / -o.z)).xy * vec2(1., F) + uAt, false) : room(o);
    return got * mix(sees, room(reflect(d, -n)), f);
  }
  return got * vec3(.86, .9, .92);
}

vec3 glass(vec2 q, float out_, float H, float r) {
  vec3 look = normalize(vec3(0., -LEAN, -1.));
  vec3 from = vec3(q.x, q.y + LEAN * H, H);
  // in by the top, or by one of the sides facing the reader
  float near = 0., inTop = 1e5; vec3 n = vec3(0, 0, 1);
  vec3 edgeN = vec3(0.);
  for (int i = 0; i < 6; i++) {
    float a = T + PI / 6. + float(i) * PI / 3.;
    vec3 m = vec3(cos(a), sin(a), 0.);
    float s = r - dot(from, m), dn = dot(look, m);
    if (s < inTop) { inTop = s; edgeN = m; }
    if (s < 0. && dn < 0.) { float t = s / dn; if (t > near) { near = t; n = m; } }
  }
  vec3 at = from + look * near;
  vec3 smoothN = n;
  float bevel = uR * .055;
  float glint = 0.;
  if (near == 0.) {
    float k = smoothstep(bevel, 0., inTop);
    smoothN = normalize(mix(n, normalize(edgeN + vec3(0, 0, .75)), k));
    glint = k;
  } else {
    float k = smoothstep(bevel * 1.1, 0., H - at.z);
    smoothN = normalize(mix(n, normalize(n + vec3(0, 0, 1.1)), k));
    glint = k * .7;
    // the upright edges
    float e2 = -1e5; vec3 other = vec3(0.);
    for (int i = 0; i < 6; i++) { float a = T + PI / 6. + float(i) * PI / 3.; vec3 m = vec3(cos(a), sin(a), 0.); if (dot(m, n) < .99) { float s = dot(at, m) - r; if (s > e2) { e2 = s; other = m; } } }
    float k2 = smoothstep(-bevel * .9, 0., e2);
    smoothN = normalize(mix(smoothN, normalize(n + other), k2 * .8));
    glint = max(glint, k2 * .6);
  }
  vec3 d = refract(look, smoothN, 1. / INDEX);
  vec3 seen = vec3(0.);
  vec3 start = at - n * .05;
  for (int w = 0; w < 4; w++) seen += follow(start, d, H, w);
  seen *= .25;
  // looked down on, each sixth of it shows the coat on its far side
  if (near == 0.) {
    vec2 t = at.xy;
    float six = mod(atan(t.y, t.x) - T + 6.2832, 6.2832) / 1.0472, one = floor(six), in_ = fract(six);
    vec3 c = coat(.30 + .5 * length(t) / uR + .16 * sin(T * 2. + one * 1.3), mod(one, 3.));
    float k = .34 * smoothstep(.0, .5, min(in_, 1. - in_) + .22) * smoothstep(.02, .5, length(t) / uR);
    seen *= mix(vec3(1.05), c * 1.15 + .42, k);
  }
  float f = .035 + .75 * pow(1. - abs(dot(look, smoothN)), 4.5);
  vec3 off = reflect(look, smoothN);
  vec3 shine = room(off);
  vec3 g = mix(seen, shine, f);
  // light from the top left catches the ground edges
  float lamp = pow(max(dot(off, normalize(vec3(-.35, -.62, .72))), 0.), 18.);
  g += lamp * (.25 + glint) * .75;
  g += glint * .10;
  // where the beam goes in, the glass is full of it
  float lit = uFall * exp(-pow(q.x / (uWide * 1.6), 2.)) * smoothstep(-uR * 1.2, -uR * .3, -abs(q.y + r * .75)) ;
  g += lit * .06;
  // a hair of shade round the outside, or it has no edge on white
  g *= 1. - .22 * smoothstep(-1.6, 0., out_);
  return g;
}

// how far outside the glass's outline a place is
float outline(vec2 q, float r, float H) {
  float o = -1e5, wide = 0.;
  for (int i = 0; i < 6; i++) {
    float a = T + PI / 6. + float(i) * PI / 3.;
    vec2 n = vec2(cos(a), sin(a));
    o = max(o, dot(q, n) - r - max(0., -n.y * LEAN * H));
    wide = max(wide, abs(uR * cos(T + float(i) * PI / 3.)));
  }
  return max(o, abs(q.x) - wide);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uPx - gl_FragCoord.y) / uPx;
  vec4 col = light(p, false);

  float H = uR * DEEP, r = uR * .866;
  vec2 q = p - uAt;
  // the card's polish: the glass stands in it the other way up, clearest at
  // its foot
  float d = off(p);
  if (d < 1. && q.y > 0. && q.y < uR * 1.9 && abs(q.x) < uR * 1.2) {
    T = -uTurn; F = -1.;
    vec2 m = vec2(q.x, -q.y);
    float tall = H * 1.9;    // (a polish is never quite flat, and draws it out)
    float o = outline(m, r, tall);
    float in_ = 1. - smoothstep(-1.4, 1.4, o);
    if (in_ > 0.) {
      float foot = q.y - (r - max(0., abs(q.x) - uR * .5) * 1.732);   // how far below the glass's foot
      float deep_ = pow(1. - clamp(foot / (LEAN * tall), 0., 1.), 1.35);
      over(col, clamp(glass(m, o, tall, r), 0., 1.), in_ * deep_ * .62 * (1. - smoothstep(uR * .42, uR * .74, abs(q.x))) * (1. - smoothstep(-.6, .6, d)) * uFall);
    }
  }
  T = uTurn; F = 1.;
  if (max(abs(q.x), abs(q.y + LEAN * H * .5)) < uR * 1.1 + LEAN * H * .5) {
    float o = outline(q, r, H);
    float cover = 1. - smoothstep(-.7 / uPx, .7 / uPx, o);
    if (cover > 0.) {
      // (it is small, and all fine edges, so every pixel of it is looked at
      // four times)
      vec2 k = vec2(.125, .375) / uPx;
      vec3 g = (glass(q + k.xy, o, H, r) + glass(q - k.xy, o, H, r) + glass(q + vec2(k.y, -k.x), o, H, r) + glass(q + vec2(-k.y, k.x), o, H, r)) * .25;
      over(col, clamp(g, 0., 1.), cover);
    }
  }
  // (a grain too fine to see, or the long soft edges would come out in steps)
  col += (hash(floor(p * uPx) + .5) - .5) * .009 * smoothstep(0., .02, max(col.a, col.r));
  // (no colour is ever more than its cover: Safari carries what is over round
  // to nothing, and white came out yellow)
  col = clamp(col, 0., 1.);
  frag = vec4(col.rgb, max(col.a, max(col.r, max(col.g, col.b))));
}`;

const NAMES = ['uSize', 'uPx', 'uAt', 'uR', 'uTurn', 'uTop', 'uFall', 'uOut', 'uWide', 'uBeam', 'uMid', 'uWhole', 'uEnds', 'uCard', 'uRound', 'uPage', 'uPlate', 'uDark', 'uStir'];

// Set up on a canvas; null where the browser has no WebGL 2, and the still
// under it (css/vicino-results.css) is what is seen.
export function light(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  let at;
  const make = () => {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) { console.error(gl.getShaderInfoLog(s)); return false; }
      gl.attachShader(program, s);
    }
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    at = Object.fromEntries(NAMES.map((n) => [n, gl.getUniformLocation(program, n)]));
    return true;
  };
  if (!make()) return null;
  return {
    // s: the canvas's measures and where everything on it is, in CSS px
    draw(s) {
      if (gl.isContextLost()) return;
      const w = Math.round(s.w * s.dpr), h = Math.round(s.h * s.dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(at.uSize, s.w, s.h);
      gl.uniform1f(at.uPx, s.dpr);
      gl.uniform2f(at.uAt, s.x, s.y);
      gl.uniform1f(at.uR, s.r);
      gl.uniform1f(at.uTurn, s.turn);
      gl.uniform1f(at.uTop, s.top);
      gl.uniform1f(at.uFall, s.fall);
      gl.uniform1f(at.uOut, s.out);
      gl.uniform1f(at.uWide, s.r * 0.15);
      gl.uniform3fv(at.uBeam, s.beams.flat());
      gl.uniform2f(at.uMid, ...s.mid);
      gl.uniform1f(at.uWhole, s.whole);
      gl.uniform2f(at.uEnds, ...s.ends);
      gl.uniform4f(at.uCard, ...s.card);
      gl.uniform1f(at.uRound, s.round);
      gl.uniform3f(at.uPage, ...s.page);
      gl.uniform3f(at.uPlate, ...s.plate);
      gl.uniform1f(at.uDark, s.dark ? 1 : 0);
      gl.uniform1f(at.uStir, s.stir);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    // a context the browser took back, made again
    back(fn) {
      canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
      canvas.addEventListener('webglcontextrestored', () => { if (make()) fn(); });
    },
  };
}
