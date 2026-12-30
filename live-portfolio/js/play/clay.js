// play/clay.js — the clay everything in 3D is made of.
//
// One material and one light, written once here and used by all three things
// that draw it: the switch's cube (dimension.js), the tiles and buttons
// (slab.js) and the games' sets (clay-kit.js). Change it here and it changes
// everywhere, which is what keeps them one world.
//
// The look, in rules:
//   the material  plasticine: matte, a little waxy, worked by hand. Its
//                 surface is the clay map below, thumb dents, the ridges of a
//                 print, drag marks and pits, laid over every piece at one
//                 scale, so a big thing shows more of them and a small one
//                 fewer, as they would if the same thumb had made both.
//   the light     one large softbox, high on the left and in front, as on
//                 every flat tile of the site; a pale studio all round it.
//                 Shadows are soft and never grey: clay lets light in, so
//                 out of the light it goes to a deeper, redder self.
//   the edges     fat and soft. Nothing is sharp, nothing quite straight.
//   the colours   a set (a tile, a tray, a room) is the site's own pastel in
//                 clay; the cast on it is in full plasticine colours, never
//                 the other way round. So the pieces you play with are always
//                 the strongest thing on the page.
//   the motion    what you play with moves smoothly, or it could not be
//                 played. What is only acted, a face, a leg, the prints in
//                 the clay, moves on twos: twelve poses a second, held, the
//                 way it is shot.

export const CLAY = {
  // the cast
  tomato: '#e23a22',
  yolk: '#f7b916',
  cobalt: '#2873cf',
  grass: '#5f9a2c',
  skin: '#f3a59b',
  blush: '#ea6f73',
  cocoa: '#6e3521',
  putty: '#e6d8b4',
  cream: '#fbf3df',
  coal: '#35343a',
  liver: '#5b1516',
  phosphor: '#7fe07a',
  orange: '#ee7626',
  cactus: '#2b8a62',
  plum: '#7b4a9e',
  // the sets
  lavender: '#b7b0f3',
  mint: '#a5ecc6',
  sky: '#a4dcf4',
  butter: '#f6ee9c',
  peach: '#ffb97e',
  rose: '#f6aeb4',
};

export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const linear = (h) => hex(h).map((v) => v ** 2.2);

// ---- the material and the light, in GLSL ----
// Written to run in WebGL 1 as it is and in WebGL 2 with texture2D defined.
export const CLAY_GLSL = `
const vec3 KEY = vec3(-.421, .621, .661);   // towards the softbox

vec3 toLight(vec3 c) { return pow(c, vec3(2.2)); }
vec3 toScreen(vec3 c) {
  // the brightest parts ease off instead of clipping, in every channel alike
  vec3 k = max(c - .72, 0.);
  c = min(c, .72) + .28 * (1. - exp(-k / .28));
  return pow(c, vec3(1. / 2.2));
}

// The clay map, laid on from the three sides, bending the normal. p is where
// on the piece, in tiles of the map; the last bit of it changes with each pose.
vec3 worked(sampler2D map, vec3 p, vec3 n, float deep) {
  vec3 w = pow(abs(n), vec3(4.));
  w /= w.x + w.y + w.z;
  vec2 a = texture2D(map, p.zy).rg - .50196;
  vec2 b = texture2D(map, p.xz).rg - .50196;
  vec2 c = texture2D(map, p.xy).rg - .50196;
  vec3 g = vec3(0., a.y, a.x) * w.x + vec3(b.x, 0., b.y) * w.y + vec3(c.x, c.y, 0.) * w.z;
  g -= n * dot(g, n);
  return normalize(n - g * deep);
}

// base: the clay's colour, in light. lit: how much of the key reaches it.
// open: how much of the studio does. bounce: light off its neighbours.
vec3 clay(vec3 base, vec3 N, vec3 V, float lit, float open, vec3 bounce, float wax) {
  // light soaks in, and comes out round the edge in the clay's own colour
  vec3 soak = .10 + .34 * base;
  vec3 key = clamp((dot(N, KEY) + soak) / (1. + soak), 0., 1.);
  vec3 fall = pow(vec3(clamp(lit, 0., 1.)), 1.15 - .55 * base);
  // the studio: pale above, a warm floor below, and what cannot see it goes
  // deeper in its own hue
  vec3 a = 2.04 * base - .332, b = -4.795 * base + .642, c = 2.755 * base + .69;
  vec3 room = max(vec3(open), ((open * a + b) * open + c) * open);
  vec3 studio = mix(vec3(.50, .43, .43), vec3(.80, .83, .90), N.y * .5 + .5);
  vec3 deep = pow(base, vec3(1.32)) * 1.06;
  vec3 col = base * key * fall * vec3(1.12, 1.06, .98) + mix(deep, base, fall) * (studio * .70 * room + bounce);
  // the sheen: a broad soft one from the box, and the pale room at the rims
  vec3 R = reflect(-V, N);
  float box = smoothstep(.45, 1., dot(R, KEY));
  float rim = pow(1. - max(dot(N, V), 0.), 4.);
  col += wax * (box * box * .20 * fall + rim * .16 * open * (.4 + .6 * smoothstep(-.4, .6, N.y)));
  return col;
}`;

// ---- the clay map ----
// One square of worked plasticine that repeats, drawn once by a shader: red
// and green are its slope, blue its height. Everything on it is made with
// whole numbers of repeats, or measured the short way round, so it has no
// seam.
const MAP = `
precision highp float;
uniform vec2 uSize;
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float h1w(vec2 p, vec2 per) { return h1(mod(p, per) + .5); }
float noise(vec2 p, vec2 per) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h1w(i, per), h1w(i + vec2(1., 0.), per), f.x),
             mix(h1w(i + vec2(0., 1.), per), h1w(i + 1., per), f.x), f.y);
}
float height(vec2 p) {
  // pressed and rolled: long swells, and lumps on them
  float h = noise(p * 3., vec2(3.)) * 1.0 + noise(p * 7. + 3.7, vec2(7.)) * .42 + noise(p * 15. + 9.1, vec2(15.)) * .13;
  // thumbs
  for (int i = 0; i < 13; i++) {
    float k = float(i);
    vec2 c = vec2(h1(vec2(k, 1.7)), h1(vec2(k, 8.3)));
    float r = .055 + .06 * h1(vec2(k, 4.1));
    float a = 6.283 * h1(vec2(k, 6.6));
    vec2 d = fract(p - c + .5) - .5;
    d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d / r;
    d.x *= 1.35;
    float e = length(d);
    if (e < 1.) {
      float in_ = 1. - e * e;
      h -= in_ * in_ * (.22 + .3 * h1(vec2(k, 2.9)));
      float print = length(d - vec2(.1, -.6)) * 7.5 + .7 * noise(d * 2.5 + k, vec2(97.));
      h += sin(print * 6.283) * .013 * smoothstep(.1, .8, in_) * step(.74, h1(vec2(k, 3.3)));
    }
  }
  // drag marks, where a finger or a tool smoothed it
  float where = smoothstep(.52, .72, noise(p * 4. + 1.3, vec2(4.)));
  vec2 drag = vec2(p.x + p.y, p.y - p.x);
  drag += .03 * noise(p * 6., vec2(6.));
  h += (noise(vec2(drag.x * 4., drag.y * 44.), vec2(4., 44.)) - .5) * .045 * where;
  // pits
  vec2 g = p * 23., gi = floor(g);
  vec2 at = vec2(h1w(gi, vec2(23.)), h1w(gi + 7., vec2(23.))) * .6 + .2;
  float pit = length(fract(g) - at);
  h -= smoothstep(.13, .02, pit) * .09 * step(.86, h1w(gi + 3., vec2(23.)));
  return h;
}
void main() {
  vec2 p = gl_FragCoord.xy / uSize;
  vec2 e = vec2(1. / uSize.x, 0.);
  float h = height(p);
  vec2 slope = vec2(height(p + e.xy) - height(p - e.xy), height(p + e.yx) - height(p - e.yx)) / (2. * e.x);
  gl_FragColor = vec4(clamp(slope * .035 + .50196, 0., 1.), clamp(h * .5, 0., 1.), 1.);
}`;

const FULL = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';

export function compile(gl, vert, frag) {
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.warn('clay:', gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join('\n'));
    return null;
  }
  const at = {};
  const n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(program, i).name.replace('[0]', '');
    at[name] = gl.getUniformLocation(program, name);
  }
  return { program, at };
}

// one triangle, bigger than whatever it is drawn on, for a shader that is
// the whole picture
export function sheet(gl, frag) {
  const made = compile(gl, FULL, frag);
  if (!made) return null;
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(made.program, 'a');
  return {
    ...made,
    use() {
      gl.useProgram(made.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    },
    draw() { gl.drawArrays(gl.TRIANGLES, 0, 3); },
  };
}

let map = null;
export function clayMap() {
  if (map) return map;
  const S = 512;
  const c = Object.assign(document.createElement('canvas'), { width: S, height: S });
  const gl = c.getContext('webgl', { antialias: false, depth: false, preserveDrawingBuffer: true });
  const press = gl && sheet(gl, MAP);
  if (!press) return null;
  press.use();
  gl.uniform2f(press.at.uSize, S, S);
  gl.viewport(0, 0, S, S);
  press.draw();
  // kept as a plain picture, which any other canvas can take as a texture,
  // and the context that drew it handed back
  map = Object.assign(document.createElement('canvas'), { width: S, height: S });
  map.getContext('2d').drawImage(c, 0, 0);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return map;
}

// the map, as a texture in someone's own context
export function clayTexture(gl, unit = 0) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, clayMap());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  return t;
}

// ---- on twos ----
// Which pose of the twelve a second it is, and a clock that only ticks on
// them, for everything that is acted rather than played.
export const TWOS = 12;
export const pose = (t) => Math.floor(t * TWOS);
