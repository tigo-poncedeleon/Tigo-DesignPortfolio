// intro-hello.js — Hello, one of the laptop's landing intros (js/intro.js).
//
// One line. It writes hello in the middle of the page, waits for you to
// have read it, and runs on under what it wrote and down to the composer,
// where it stands as the caret. The line is in the ink of the page whenever
// it is still, and only while it moves does it have a colour.
//
// It is drawn on one canvas from the time alone.

import { C, bezier, clamp, lerp, seg, inOut, soft, popped, rgb, seat, sheet } from './intro-kit.js';

// The word, as a hand would write it: the path with the least jerk in it
// through a few points on each letter. Each row is one of them: where it
// is, how fast the pen is going, how hard it is being pulled, and how
// long until the next, in thousandths of the word. The x-height is 100.
const HELLO = [[-66, 12, 7.523, 7.494, -25.35, -8.304, 9.9], [-4, 82, 5.03, 6.664, -24.821, -8.664, 18.8], [50, 190, .946, 4.649, -17.222, -13.438, 29.3], [30, 256, -1.423, -.455, .493, -19.332, 23.8], [5, 196, -.502, -4.203, 4.724, -9.959, 20.3], [1, 100, -.074, -4.787, -.141, 4.43, 17.1], [0, 30, .008, -3.103, 1.24, 14.381, 19], [1, 0, 0, 0, -1.392, 16.19, 21.4], [3, 30, .552, 2.374, 7.489, 4.732, 15.2], [20, 68, 1.624, 2.416, 5.157, -4.069, 20], [58, 101, 1.928, .572, -2.084, -12.995, 31], [95, 62, .291, -2.542, -4.71, -2.953, 16], [97, 22, .189, -2.191, 3.57, 7.092, 28.8], [121, 0, 1.491, .823, 4.36, 9.83, 22], [164, 32, 2.343, 1.636, 1.751, -1.543, 18.4], [204, 60, 1.647, 1.497, -9.205, .799, 16.4], [217, 85, -.085, 1.459, -10.24, -2.54, 24.9], [191, 103, -1.621, -.382, -1.234, -10.934, 30.7], [153, 48, -.389, -2.64, 7.796, -.348, 38.5], [197, -1.5, 2.489, 1.216, 5.253, 16.422, 22.2], [262, 62, 3.186, 4.128, .647, 6.552, 29.4], [338, 190, 1.275, 3.936, -12.644, -6.993, 35.6], [318, 256, -1.533, -.89, .542, -17.463, 22.3], [292, 196, -.606, -4.225, 5.54, -10.402, 19.9], [288, 100, .044, -4.968, 1.274, 3.492, 16], [291, 30, .409, -3.513, 3.908, 14.193, 27.2], [320, -1, 1.778, 1.422, 5.303, 18.204, 21.1], [369, 62, 2.786, 4.108, 2.887, 6.309, 29.7], [441, 190, 1.257, 3.891, -12.203, -6.855, 35.8], [421, 256, -1.526, -.851, .593, -17.072, 22.8], [395, 196, -.568, -4.14, 5.397, -9.77, 20.5], [391, 100, -.002, -4.763, .834, 4.09, 17.1], [394, 30, .5, -3.163, 5.478, 13.776, 24.8], [423, -1, 1.669, .681, 1.855, 14.183, 41.6], [486.8, 85.7, 1.525, 1.772, 5.12, -8.685, 18.1], [521, 101, 2.14, -.134, 1.142, -10.428, 32.4], [568.5, 50, .075, -2.428, -11.384, -.198, 32.8], [521, -1, -2.315, .035, -.011, 12.236, 31.9], [473.5, 50, -.018, 2.486, 11.626, .026, 15.9], [486.8, 85.7, 1.525, 1.772, 5.12, -8.685, 18.1], [521, 101, 2.14, -.134, 1.142, -10.428, 23], [573, 88, 2.382, -.162, 1.243, 10.154, 20.6], [625, 112, 2.661, 2.625, 1.39, 14.618, 0]];
const LEAN = 0.22;
// the smoothest way from one row to the next (a fifth-power curve)
function between([x0, y0, vx0, vy0, ax0, ay0, T], [x1, y1, vx1, vy1, ax1, ay1]) {
  const way = (p, v, a, q, w, b) => {
    a /= 100; b /= 100;
    const h = q - p - v * T - a * T * T / 2, d = (w - v - a * T) * T, e = (b - a) * T * T / 2;
    const c3 = 10 * h - 4 * d + e, c4 = -15 * h + 7 * d - 2 * e, c5 = 6 * h - 3 * d + e;
    return (t) => { const s = t / T; return p + v * t + a * t * t / 2 + s * s * s * (c3 + s * (c4 + s * c5)); };
  };
  return [way(x0, vx0, ax0, x1, vx1, ax1), way(y0, vy0, ay0, y1, vy1, ay1)];
}

// Lays Hello out on the stage, to land on the page's own caret. Returns what
// draws it at a time, and when the line is home.
export function hello(stage, el) {
  const { ctx, W, Ht } = sheet(stage), caret = seat(el);
  // when the word is written, when the line sets off again, and when it is home
  const WRITE = 1080, OFF = 1460, HOME = 2120;

  // the word at its size, in the middle of the window
  const z = Math.min(W / 1440, Ht / 860), [from] = HELLO, to = HELLO[HELLO.length - 1];
  const mid = (from[0] + to[0] + LEAN * (from[1] + to[1])) / 2;
  const X = (x, y) => W / 2 + (x + LEAN * y - mid) * z, Y = (y) => Ht / 2 + (120 - y) * z;
  const N = 1100, px = [], py = [], hi = [], when = [], far = [0];
  const put = (x, y, h = 0, t = 0) => { const n = px.length; if (n) far.push(far[n - 1] + Math.hypot(x - px[n - 1], y - py[n - 1])); px.push(x); py.push(y); hi.push(h); when.push(t); };
  // the pen lands and lifts more gently than it writes
  const pace = bezier(0.22, 0.06, 0.62, 0.96);
  const at = []; for (let i = 0, j = 0; i <= N; i++) { const p = i / N; while (pace(j / 400) < p && j < 400) j++; at.push(j / 400 * WRITE); }
  let row = 0, t0 = 0, way = between(HELLO[0], HELLO[1]);
  for (let i = 0; i <= N; i++) {
    const t = i / N * 999.9; while (t > t0 + HELLO[row][6] && row < HELLO.length - 2) { t0 += HELLO[row][6]; row++; way = between(HELLO[row], HELLO[row + 1]); }
    const x = way[0](t - t0), y = way[1](t - t0); put(X(x, y), Y(y), Math.max(0, y - 104) * z, at[i]);
  }
  const word = far[N];

  // and on: round under the word, along, and down into the composer
  const wC = caret.width, cx = caret.left + wC / 2, end = { x: px[N], y: py[N] }, ang = Math.atan2(py[N] - py[N - 6], px[N] - px[N - 6]);
  const curveTo = (a, b, c, d) => { const n = Math.ceil((Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - b.x, c.y - b.y) + Math.hypot(d.x - c.x, d.y - c.y)) / (3 * z)); for (let i = 1; i <= n; i++) { const t = i / n, m = 1 - t; put(m * m * m * a.x + 3 * m * m * t * b.x + 3 * m * t * t * c.x + t * t * t * d.x, m * m * m * a.y + 3 * m * m * t * b.y + 3 * m * t * t * c.y + t * t * t * d.y); } };
  const R = 82 * z, r1 = { x: end.x + 1.45 * R, y: end.y + 0.55 * R }, f = { x: end.x - 0.2 * R, y: end.y + 2.35 * R };
  curveTo(end, { x: end.x + Math.cos(ang) * R * 0.75, y: end.y + Math.sin(ang) * R * 0.75 }, { x: r1.x, y: r1.y - R * 0.85 }, r1);
  curveTo(r1, { x: r1.x, y: r1.y + R * 1.05 }, { x: f.x + R * 0.95, y: f.y }, f);
  curveTo(f, { x: lerp(f.x, cx, 0.6), y: f.y }, { x: cx, y: lerp(f.y, caret.top, 0.04) }, { x: cx, y: caret.top });
  const foot = caret.top + caret.height; put(cx, foot); put(cx, foot + 60);
  const all = far[far.length - 2];

  // where along it a length falls
  const find = (s) => { let lo = 0, hi = far.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (far[m] <= s) lo = m; else hi = m; } return lo + clamp((s - far[lo]) / (far[lo + 1] - far[lo] || 1)); };
  const RAMP = [C.apricot, C.rose, C.lilac, C.ink].map(rgb);
  const tint = (q) => { const p = clamp(q) * 3, i = Math.min(2, Math.floor(p)), a = RAMP[i], b = RAMP[i + 1]; return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * (p - i))).join(' ')})`; };
  const away = bezier(0.5, 0, 0.22, 1), after = bezier(0.62, 0, 0.3, 1);

  const show = (t) => {
    ctx.clearRect(0, 0, W, Ht);
    if (t <= 0 || t > HOME) return;
    const g = clamp((t - OFF) / (HOME - OFF)), w = lerp(16 * z, wC, inOut(clamp((g - 0.35) / 0.6)));
    let a = 0, b;
    if (t < OFF) { let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= t) lo = m; else hi = m; } b = lo + clamp((t - at[lo]) / (at[lo + 1] - at[lo] || 1)); }
    else { b = find(lerp(word, all - wC / 2, away(g))); a = find(lerp(0, all - caret.height + wC / 2, after(g))); }
    // the two tall loops go up a little too far, and settle back
    const xy = (i) => { const j = Math.floor(i), p = i - j, h = lerp(hi[j], hi[j + 1] ?? 0, p), up = h > 0 && t < OFF + 200 ? h * 0.13 * (1 - popped(t - lerp(when[j], when[Math.min(j + 1, N)], p), 480)) : 0; return [lerp(px[j], px[j + 1] ?? px[j], p) + LEAN * up, lerp(py[j], py[j + 1] ?? py[j], p) - up]; };
    const run = (from, to) => { ctx.moveTo(...xy(from)); for (let i = Math.floor(from) + 1; i < to; i++) ctx.lineTo(...xy(i)); ctx.lineTo(...xy(to)); };
    ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = C.ink;
    ctx.beginPath(); run(a, b); ctx.stroke();
    // its ends are round until it is about to be the cursor, whose ends are square
    const sq = seg(t, HOME - 130, 110);
    if (sq > 0) {
      ctx.fillStyle = C.ink;
      for (const [i, d] of [[a, 0.01], [b, -0.01]]) {
        const [x, y] = xy(i), [x2, y2] = xy(i + d); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(y2 - y, x2 - x));
        ctx.beginPath(); ctx.roundRect(-w / 2, -w / 2, w, w, w / 2 * (1 - soft(sq))); ctx.fill(); ctx.restore();
      }
    }
    // the colour is laid over that, and only on it
    ctx.globalCompositeOperation = 'source-atop'; ctx.lineWidth = w + 3;
    const sb = lerp(far[Math.floor(b)], far[Math.floor(b) + 1] ?? far[Math.floor(b)], b % 1);
    // from the oldest of it to the newest, so where the line crosses itself the later stroke is the one on top
    for (let i = a; i < b;) {
      const j = Math.min(b, i + 2.5), m = Math.floor((i + j) / 2);
      const q = t < OFF ? (t - when[Math.min(N, m)]) / 420 : (sb - far[m]) / (W * 0.5) + 1 - Math.sin(Math.PI * Math.min(1, g * 1.02)) ** 0.6;
      if (q < 1) { ctx.strokeStyle = tint(q); ctx.beginPath(); run(i, j); ctx.stroke(); }
      i = j;
    }
    ctx.globalCompositeOperation = 'source-over';
  };
  // drawn once before it starts, so nothing has to be made ready on the way
  show(900); show(0);
  return { show, home: HOME };
}
