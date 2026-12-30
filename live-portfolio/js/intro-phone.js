// intro-phone.js — the landing intros on a phone: one of three, picked at
// random for each visit (js/intro.js does the picking and the playing). The
// laptop's are a wide page with a mouse on it. These are made of what a
// phone has instead: a tall sheet that opens a fold at a time, a keyboard
// under two thumbs, and a glass with a floor that things can pile up on.
//
//   Unfold        a yellow square opens, fold by fold, into a sheet of
//                 pastels the size of the screen, and folds itself away
//                 into the menu square
//   Autocorrect   the keyboard types the name, corrects it to Tiger, and
//                 is put right; its space bar widens into the prompt
//   Toss          hellos pour in and pile up on the prompt, which throws
//                 them out of the top; the menu bounces back to its corner
//
// Each plays on a sheet of paper laid over the whole page, which is already
// there underneath, and brings in a likeness of the name, the menu and the
// prompt, read off the real ones. So the last frame is the page, and when
// the sheet is taken away nothing moves. Every picture is worked out from
// the time alone. They were made in explorations/mobile-intros.html.

import { C, SITE, bezier, curve, seeded, h } from './intro-kit.js';

// the site's springs, by the millisecond
const by = (spring) => { const f = curve(spring); return (ms) => f(ms / spring.duration); };
const settle = by(SITE.settle), pop = by(SITE.pop), snap = by(SITE.snap);
const rise = bezier(0.22, 1, 0.36, 1), drawn = bezier(0.4, 0, 0.2, 1), exit = bezier(0.4, 0, 1, 1), go = bezier(0.5, 0, 0.1, 1);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, p) => a + (b - a) * p;
// how far along a stretch that starts at a and lasts d
const seg = (t, a, d) => clamp((t - a) / d);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, p) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * p)).join(' ')})`; };
const px = (n) => n.toFixed(2) + 'px';
// A thing that has faded out is taken off the glass as well. Safari on a
// phone doesn't always clear away what reaches nothing by its opacity alone,
// and leaves the last faint picture of it standing.
const fade = (el, o) => { el.style.opacity = o; el.style.visibility = o > 0 ? '' : 'hidden'; };
// Blurred, it is on a sheet of its own for as long as that lasts, as the
// blur's edge is another thing Safari leaves behind.
const blur = (el, r) => { el.style.filter = r > 0 ? `blur(${r.toFixed(2)}px)` : ''; el.style.willChange = r > 0 ? 'filter, opacity' : ''; };
const box = (el, x, y, w, hh) => Object.assign(el.style, { left: px(x), top: px(y), width: px(w), height: px(hh) });
const icon = (d, w = 2, vb = '0 0 24 24') => `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ARROW = '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>';
const LINES = '<line pathLength="1" x1="1.5" x2="22.5" y1="4.5" y2="4.5"/><line pathLength="1" x1="1.5" x2="22.5" y1="12" y2="12"/><line pathLength="1" x1="1.5" x2="22.5" y1="19.5" y2="19.5"/>';
// the edges of the page's glass (--glass-rim, css/glass.css), and how much of
// them there is: for a key that comes out of the glass as it fills with ink
const rim = (o) => {
  const c = (v) => `color-mix(in srgb, var(${v}) ${(o * 100).toFixed(0)}%, transparent)`;
  return `inset 0.67px 0 0.2px ${c('--glass-end')}, inset -0.67px 0 0.2px ${c('--glass-end')}, inset 0 1px 0.4px ${c('--glass-lip')}, inset 0 -1px 0.4px ${c('--glass-lip')}, 0 0 0 0.67px ${c('--glass-edge')}`;
};

// the keyboard's greys, warm like the paper: a letter, a key that does
// something, and either one under a thumb; and the ink Send wears once
// there is something to send, as the page's own button does
const KEY = { letter: '#efeeec', tool: '#e2e1de', down: '#c9c7c3', send: '#1e1e1e' };
// the menu's four pages, in its own icons
const PAGE = {
  home: 'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  work: 'M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z',
  play: 'M6 11h4M8 9v4M15 12h.01M18 10h.01M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z',
  about: 'M17 8a5 5 0 1 1-10 0a5 5 0 0 1 10 0zM20 21a8 8 0 0 0-16 0',
};

/* ======================================================================
   The likeness: the page's own pieces, where they stand and as they are,
   for an intro to bring in. An intro says when each one arrives, and it
   comes in as the site's entrance would bring it (js/entrance.js).
   ====================================================================== */
function page(stage) {
  const $ = (s) => document.querySelector(s), at = (el) => el.getBoundingClientRect();
  const lines = document.querySelectorAll('.name-line'), button = $('.menu-button'), composer = $('.composer');
  const field = $('.prompt-input'), mood = $('.composer-chip'), disc = $('.composer-send');
  const l1 = at(lines[0]), l2 = at(lines[1]), mb = at(button), pr = at(composer);
  // the glass, down to the prompt's own distance from its foot
  const W = innerWidth, H = pr.top + 74;
  const fs = parseFloat(getComputedStyle(lines[0]).fontSize), lh = l1.height;
  const screen = h('div', 'intro-screen', stage, { width: px(W), height: px(H) });
  const home = h('div', 'intro-home', screen, { letterSpacing: getComputedStyle(lines[0]).letterSpacing });
  const name = h('div', 'intro-line', home, { left: px(l1.left), top: px(l1.top), fontSize: px(fs) });
  const sub = h('div', 'intro-line intro-sub', home, { left: px(l2.left), top: px(l2.top), fontSize: px(fs) });
  name.textContent = lines[0].textContent; sub.textContent = lines[1].textContent;
  const measure = (text, size) => {
    const m = h('span', 'intro-line', home, { visibility: 'hidden', left: 0, fontSize: px(size), letterSpacing: 'var(--track)' });
    m.textContent = text;
    const w = at(m).width;
    m.remove();
    // to a quarter of a pixel, so a pile falls the same way every time
    return Math.round(w * 4) / 4;
  };
  // how far down its line the letters stand, at a size
  const baseline = (size) => {
    const m = h('div', 'intro-line', home, { visibility: 'hidden', top: 0, fontSize: px(size) }, 'T<span style="display:inline-block"></span>');
    const y = at(m.lastChild).bottom - at(m).top;
    m.remove();
    return y;
  };
  // the dot after the name, by its own rule (css/theme.css): the page has
  // yet to set it in its place when an intro starts
  const d = Math.max(0.6 * fs, 13);
  const R = {
    name: { x: l1.left, y: l1.top },
    menu: { x: mb.left, y: mb.top, w: mb.width, h: mb.height, r: parseFloat(getComputedStyle(button).borderTopLeftRadius) },
    prompt: { x: pr.left, y: pr.top, w: pr.width, h: pr.height, r: pr.height / 2 },
    dot: { x: l1.left + at(name).width + 0.26 * fs + d / 2, y: l1.top + 0.64 * fs, d },
  };
  const dot = h('div', 'intro-dot', home, { left: px(R.dot.x - d / 2), top: px(R.dot.y - d / 2), width: px(d), height: px(d) });
  const menu = h('div', 'intro-menu', home, null, icon(LINES, 2, '-2 -2 28 28'));
  const glyph = at(button.querySelector('svg')).width;
  Object.assign(menu.firstChild.style, { width: px(glyph), height: px(glyph) });
  const prompt = h('div', 'intro-prompt', home);
  const wash = h('div', 'intro-wash', prompt, { opacity: 0 });
  const hint = h('div', 'intro-hint', prompt, { left: px(at(field).left - pr.left) });
  hint.textContent = field.dataset.hint;
  // the prompt's two tools slide in as the page opens (css/home.css), and may
  // be on their way when an intro starts: they are put where they will stop
  const inset = (el, tool) => px(pr.right - at(el).right + (parseFloat(getComputedStyle(tool).translate) || 0));
  const chip = h('div', 'intro-chip', prompt, { right: inset(mood.querySelector('svg'), mood.closest('.composer-mood')) }, mood.innerHTML);
  const send = h('div', 'intro-send', prompt, { right: inset(disc, disc) }, disc.innerHTML);
  const strokes = [...menu.querySelectorAll('line')];
  const P = {
    W, H, fs, lh, screen, home, name, sub, dot, menu, prompt, wash, hint, chip, send, R, measure, baseline,
    setMenu(r) { box(menu, r.x, r.y, r.w, r.h); menu.style.borderRadius = px(r.r); },
    setPrompt(r) { box(prompt, r.x, r.y, r.w, r.h); prompt.style.borderRadius = px(r.r); },
    // text: rising a little, sharpening as it comes
    rise(el, t, t0, far = 14) {
      const e = rise(seg(t, t0, 760));
      fade(el, e);
      el.style.transform = `translateY(${px(far * (1 - e))})`;
      blur(el, e > 0 && e < 0.995 ? 6 * (1 - e) : 0);
    },
    // small solid things: the pop spring
    pop(el, t, t0, from = 0.6) {
      const v = pop(t - t0);
      fade(el, clamp(v * 1.4));
      el.style.transform = `scale(${lerp(from, 1, v).toFixed(4)})`;
    },
    lines(t, t0) { const o = 1 - drawn(seg(t, t0, 520)); for (const l of strokes) { l.style.strokeDashoffset = o; l.style.opacity = o > 0.995 ? 0 : 1; } },
    masthead(t, t0) { P.rise(name, t, t0); P.rise(sub, t, t0 + 70); P.pop(dot, t, t0 + 320, 0.4); },
  };
  P.setMenu(R.menu); P.setPrompt(R.prompt);
  return P;
}

/* ======================================================================
   Unfold. A sheet of paper four squares across and eight down, folded in
   half five times until it is one yellow square. It opens to the right,
   up, left, up and down, doubling every time, and each half that comes
   over carries colours nobody has seen yet. Every four squares share one
   figure, so a figure is only ever whole once its fold has opened. The
   sun in the middle says hello; then the sheet folds up from the bottom,
   leaving the page behind it, and its last square is the menu.
   Drawn by hand on a canvas, in perspective: real hinges, not flips.
   ====================================================================== */
function unfold(P) {
  const { W, H, R, screen } = P;
  const cv = h('canvas', '', screen), g = cv.getContext('2d');
  const dpr = Math.min(3, Math.max(2, devicePixelRatio || 1));
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const s = Math.max(W / 4, H / 8), CAM = 1300;

  /* ---- the figures. Each is drawn in one quarter, measured out from the
     middle of its four squares, and mirrored into the other three. ---- */
  const Q = Math.PI / 2;
  const arc = (r, a0 = 0, a1 = Q, cx = 0, cy = 0, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const wedge = (r) => [[0, 0], ...arc(r)];
  const band = (r0, r1) => [...arc(r1), ...arc(r0).reverse()];
  const disc = (x, y, r) => arc(r, 0, Math.PI * 2, x, y, 22);
  const bar = (a, r0, r1, w) => {
    const c = Math.cos(a), n = Math.sin(a), put = ([x, y]) => [x * c - y * n, x * n + y * c];
    return [...arc(w, -Q, Q, r1, 0, 6), ...arc(w, Q, 3 * Q, r0, 0, 6)].map(put);
  };
  const curve3 = (p, a, b, q, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = 1 - t; return [0, 1].map((k) => m ** 3 * p[k] + 3 * m * m * t * a[k] + 3 * m * t * t * b[k] + t ** 3 * q[k]); });
  const petal = [...curve3([0, 0], [0.06, 0.62], [0.36, 0.92], [0.86, 0.86]), ...curve3([0.86, 0.86], [0.92, 0.36], [0.62, 0.06], [0, 0])];
  const star = [[0, 0], ...curve3([0.92, 0], [0.24, 0.06], [0.06, 0.24], [0, 0.92])];
  const FIG = {
    sun: () => [[C.apricot, wedge(0.56)], ...[1, 3, 5].map((k) => [C.apricot, bar((k * Q) / 6, 0.72, 0.86, 0.045)])],
    star: () => [['#fffec9', star]],
    rings: () => [[C.rose, band(0.68, 0.9)], [C.apricot, band(0.42, 0.64)], ['#ffd67e', wedge(0.38)]],
    flower: () => [[C.rose, petal], ['#fffec9', wedge(0.24)]],
    wheel: (q) => [[C.sky, q === 0 || q === 3 ? [[0, 0], [0.9, 0], [0.9, 0.9]] : [[0, 0], [0, 0.9], [0.9, 0.9]]]],
    gem: () => [[C.lilac, [[0, 0], [0.92, 0], [0, 0.92]]], ['#fffec9', [[0, 0], [0.44, 0], [0, 0.44]]]],
    dots: () => [0.25, 0.75].flatMap((y) => [0.25, 0.75].map((x) => [C.sage, disc(x, y, 0.13)])),
    tides: () => [[C.lilac, [[1, 1], ...arc(0.86, Math.PI, Math.PI + Q, 1, 1)]], [C.rose, [[1, 1], ...arc(0.44, Math.PI, Math.PI + Q, 1, 1)]]],
  };
  // two figures across, four down, each on a pair of pastels
  const PLAN = [
    ['star', '#cdcbfd', '#dedcfe'], ['rings', '#ffe9e6', '#fffec9'],
    ['flower', '#c9fecb', '#defbdf'], ['sun', '#c9f0ff', '#fffec9'],
    ['wheel', '#fffec9', '#fdf3b8'], ['tides', '#fbdfed', '#fdeaf3'],
    ['gem', '#ffc9c9', '#ffdad8'], ['dots', '#c9ffe2', '#ddfbec'],
  ];
  const cells = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {
    const [fig, a, b] = PLAN[(r >> 1) * 2 + (c >> 1)], q = (r & 1) * 2 + (c & 1);
    cells.push({ c, r, fig, bg: q === 0 || q === 3 ? a : b, shapes: FIG[fig](q), bx: (c | 1), by: (r | 1), sx: c & 1 ? 1 : -1, sy: r & 1 ? 1 : -1, far: Math.hypot(c + 0.5 - 3, r + 0.5 - 3) });
  }
  const at = (c, r) => cells[r * 4 + c];

  /* ---- the folds. Each has its hinge, the side its flap is on, and the
     squares there are before it opens. The sheet opens from the square at
     (2, 3) and closes onto the one at (3, 0): both are the yellow. ---- */
  const plan = (c, r, dirs) => {
    let x0 = c, x1 = c + 1, y0 = r, y1 = r + 1;
    return dirs.map((d) => {
      const f = { d, vert: d === 'l' || d === 'r', side: d === 'r' || d === 'd' ? 1 : -1, from: [x0, y0, x1, y1] };
      const w = x1 - x0, hh = y1 - y0;
      if (d === 'r') { f.at = x1; x1 += w; } else if (d === 'l') { f.at = x0; x0 -= w; } else if (d === 'd') { f.at = y1; y1 += hh; } else { f.at = y0; y0 -= hh; }
      f.to = [x0, y0, x1, y1];
      return f;
    });
  };
  const OPEN = plan(2, 3, ['r', 'u', 'l', 'u', 'd']);
  const SHUT = plan(3, 0, ['l', 'd', 'l', 'd', 'd']);
  // when each one goes, and for how long: the next is off the table just
  // before the last has landed, so the sheet never stops to think
  [[430, 350], [680, 350], [930, 350], [1180, 380], [1450, 500]].forEach(([a, d], i) => Object.assign(OPEN[i], { a, d }));
  const FOLD = 3180;
  [[1010, 330], [790, 330], [540, 350], [270, 380], [0, 420]].forEach(([a, d], i) => Object.assign(SHUT[i], { a: FOLD + a, d }));
  const DONE = SHUT[0].a + SHUT[0].d;
  const swing = bezier(0.42, 0, 0.3, 1), over = bezier(0.5, 0, 0.45, 1);

  let folds = OPEN, mid = [2.5, 3.5], persp = [W / 2, H / 2];
  // a point on the sheet, taken through the folds its square is in
  const put = (x, y, chain) => {
    let z = 0;
    for (const f of chain) {
      const cs = f.cos, sn = f.sin;
      if (f.vert) { const d = f.side * (x - f.at * s); x = f.at * s + f.side * (d * cs - z * sn); z = d * sn + z * cs; }
      else { const d = f.side * (y - f.at * s); y = f.at * s + f.side * (d * cs - z * sn); z = d * sn + z * cs; }
    }
    return [x, y, z];
  };
  const see = ([x, y, z]) => {
    const k = CAM / (CAM - z), X = x - mid[0] * s, Y = y - mid[1] * s;
    return [persp[0] + X * k, persp[1] + Y * k];
  };
  const path = (pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
  const LIGHT = [-0.32, -0.5, 0.8].map((v, _, a) => v / Math.hypot(...a));

  // one square of the sheet: what is on it, seen through its folds
  function cell(me, chain, state) {
    const X = me.c * s, Y = me.r * s;
    const q3 = [[X, Y], [X + s, Y], [X + s, Y + s], [X, Y + s]].map(([x, y]) => put(x, y, chain));
    const q2 = q3.map(see);
    const area = (q2[1][0] - q2[0][0]) * (q2[3][1] - q2[0][1]) - (q2[1][1] - q2[0][1]) * (q2[3][0] - q2[0][0]);
    const front = area > 0;
    // Seen from behind, a flap shows what it lies on, as if the colour
    // had come through the paper; so when it lifts nothing jumps, and
    // what it brings over is new.
    let look = me, flip = null;
    if (!front) {
      flip = chain.find((f) => f.cos < 0) || chain[0];
      look = flip.vert ? at(2 * flip.at - 1 - me.c, me.r) : at(me.c, 2 * flip.at - 1 - me.r);
    }
    const e1 = q3[1].map((v, i) => v - q3[0][i]), e2 = q3[3].map((v, i) => v - q3[0][i]);
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const len = Math.hypot(...n) * (front ? 1 : -1);
    const lit = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / len / LIGHT[2];
    return { z: (q3[0][2] + q3[2][2]) / 2, draw() {
      path(q2);
      g.fillStyle = look.bg; g.strokeStyle = look.bg; g.lineWidth = 0.8; g.lineJoin = 'round';
      g.fill(); g.stroke();
      const turn = state.turn(look), grow = state.grow(look);
      const spot = ([u, v]) => {
        let x = (look.bx + look.sx * u * grow) * s, y = (look.by + look.sy * v * grow) * s;
        if (turn) {
          const cx = (look.c + 0.5) * s, cy = (look.r + 0.5) * s, c = Math.cos(turn), n = Math.sin(turn), dx = x - cx, dy = y - cy;
          x = cx + dx * c - dy * n; y = cy + dx * n + dy * c;
        }
        if (flip) { if (flip.vert) x = 2 * flip.at * s - x; else y = 2 * flip.at * s - y; }
        return see(put(x, y, chain));
      };
      if (grow > 0.01) {
        const clip = turn && Math.abs(turn % Q) > 0.001;
        if (clip) { g.save(); path(q2); g.clip(); }
        for (const [col, pts] of look.shapes) { path(pts.map(spot)); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 0.5; g.fill(); g.stroke(); }
        if (clip) g.restore();
        if (look.fig === 'sun') face(look, spot, state);
      }
      // the crease, and the light on the paper as it turns
      path(q2); g.strokeStyle = 'rgb(68 67 67 / 0.055)'; g.lineWidth = 0.8; g.stroke();
      if (lit < 0.995) { path(q2); g.fillStyle = `rgb(92 74 128 / ${(clamp(1 - lit) * 0.095).toFixed(3)})`; g.fill(); }
      else if (lit > 1.005) { path(q2); g.fillStyle = `rgb(255 255 255 / ${(clamp(lit - 1) * 0.9).toFixed(3)})`; g.fill(); }
    } };
  }
  // the sun's face, on the same squares as the sun: an eye in each of the
  // upper two, half the smile in each of the lower
  function face(look, spot, { smile, blink }) {
    if (smile <= 0.01) return;
    g.fillStyle = C.ink;
    if (look.sy < 0) { path(disc(0, 0, 1).map(([x, y]) => spot([0.2 + x * 0.056 * smile, 0.12 + y * 0.075 * smile * blink]))); g.fill(); }
    else {
      const a1 = lerp(Q, 0.42, smile), up = arc(0.3, Q, a1, 0, 0.0, 12), w = 0.032;
      const o = up.map(([x, y]) => [x * (1 + w / 0.3), y * (1 + w / 0.3)]), i = up.map(([x, y]) => [x * (1 - w / 0.3), y * (1 - w / 0.3)]).reverse();
      path([...o, ...arc(w, a1, a1 - Math.PI, up[12][0], up[12][1], 6), ...i].map(spot)); g.fill();
    }
  }

  const wave = 2360;
  return {
    end: DONE + 1050,
    render(t) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const shut = t >= FOLD;
      folds = shut ? SHUT : OPEN;
      for (const f of folds) {
        const p = (shut ? over : swing)(seg(t, f.a, f.d));
        f.th = Math.PI * (shut ? p : 1 - p);
        f.cos = Math.cos(f.th); f.sin = Math.sin(f.th);
      }
      // as it opens, the sheet keeps its middle in the middle of the glass
      const c0 = [2.5, 3.5];
      if (!shut) for (const f of OPEN) {
        const p = swing(seg(t, f.a, f.d)), b = f.to, a = f.from;
        c0[0] += ((b[0] + b[2]) / 2 - (a[0] + a[2]) / 2) * p; c0[1] += ((b[1] + b[3]) / 2 - (a[1] + a[3]) / 2) * p;
      } else { c0[0] = 2; c0[1] = 4; }
      mid = c0; persp = [W / 2, H / 2];

      const state = {
        // a turn that runs out from the sun: every square goes half way
        // round, and the figures come apart and find new halves
        turn: (k) => { const far = Math.hypot(k.bx - 3, k.by - 3) / 2; return k.fig === 'sun' ? 0 : Math.PI * settle((t - wave - far * 84 - k.far * 18) * 0.8); },
        grow: (k) => (k.fig === 'sun' ? pop(t - 420) : 1) * (shut && k.c === 3 && k.r === 0 ? 1 - drawn(seg(t, SHUT[0].a - 60, 300)) : 1),
        smile: rise(seg(t, 1820, 460)), blink: 1 - 0.9 * Math.sin(Math.PI * seg(t, 2700, 190)),
      };

      if (t < OPEN[0].a) {
        // the square on its own: it comes in as the menu square does, and
        // squares off its corners to be paper
        const v = pop(t - 40), k = lerp(0.35, 1, v) * s, r = lerp((R.menu.r / R.menu.w) * s, 0, drawn(seg(t, 270, 160)));
        g.globalAlpha = clamp(v * 1.6);
        g.beginPath(); g.roundRect(W / 2 - k / 2, H / 2 - k / 2, k, k, r * (k / s)); g.fillStyle = C.yellow; g.fill();
        g.globalAlpha = 1;
        if (grown(t)) { const me = at(2, 3); cellAlone(me, k, state.grow(me)); }
      } else if (t < DONE) {
        const draws = [];
        for (const me of cells) {
          // which folds this square is in, from the last to the first,
          // following it over as each one folds it back
          let c = me.c, r = me.r, hidden = false;
          const chain = [];
          for (let i = folds.length - 1; i >= 0; i--) {
            const f = folds[i], [x0, y0, x1, y1] = f.from;
            if (c >= x0 && c < x1 && r >= y0 && r < y1) continue;
            if (f.th > Math.PI - 0.0005) { hidden = true; break; }
            if (f.th > 0.0005) chain.push(f);
            else continue;
            if (f.vert) c = 2 * f.at - 1 - c; else r = 2 * f.at - 1 - r;
          }
          if (!hidden) draws.push(cell(me, chain, state));
        }
        draws.sort((a, b) => a.z - b.z);
        const flat = draws.filter((d) => d.z < 0.01), up = draws.filter((d) => d.z >= 0.01);
        flat.forEach((d) => d.draw());
        // the shade a lifted flap leaves in the crease it lifts from
        for (const f of folds) if (f.th > 0.02 && f.th < Math.PI - 0.02) {
          const [x0, y0, x1, y1] = f.from, w = f.vert ? x1 - x0 : y1 - y0;
          const O = see([(f.vert ? f.at : x0) * s, (f.vert ? y0 : f.at) * s, 0]), far = -f.side * w * s;
          const a = 0.15 * Math.pow(Math.sin(f.th / 2), 1.6);
          const gr = f.vert ? g.createLinearGradient(O[0], 0, O[0] + far, 0) : g.createLinearGradient(0, O[1], 0, O[1] + far);
          gr.addColorStop(0, `rgb(92 74 128 / ${a.toFixed(3)})`); gr.addColorStop(0.45, `rgb(92 74 128 / ${(a * 0.35).toFixed(3)})`); gr.addColorStop(1, 'rgb(92 74 128 / 0)');
          const A = see([x0 * s, y0 * s, 0]), B = see([x1 * s, y1 * s, 0]);
          g.fillStyle = gr; g.fillRect(A[0], A[1], B[0] - A[0], B[1] - A[1]);
        }
        up.forEach((d) => d.draw());
      }

      // the last square is the menu: it draws in to its place and rounds
      // its corners, and the three lines are drawn on it
      const m = settle((t - DONE) * 0.85), M = R.menu, sx = W / 2 + s, sy = H / 2 - 4 * s;
      P.menu.style.opacity = t >= DONE ? 1 : 0;
      P.menu.style.transform = '';
      P.setMenu({ x: lerp(sx, M.x, m), y: lerp(sy, M.y, m), w: lerp(s, M.w, m), h: lerp(s, M.h, m), r: M.r * clamp(m) });
      P.lines(t, DONE + 160);
      P.masthead(t, SHUT[2].a + 170);
      P.prompt.style.opacity = t > 1900 ? 1 : 0;
    },
  };
  function grown(t) { return t > 420; }
  function cellAlone(me, k, grow) {
    const x = W / 2 + k / 2, y = H / 2 - k / 2;
    for (const [col, pts] of me.shapes) { path(pts.map(([u, v]) => [x + me.sx * u * grow * k, y + me.sy * v * grow * k])); g.fillStyle = col; g.fill(); }
  }
}

/* ======================================================================
   Autocorrect. The laptop types with a caret and fixes its slip with a
   mouse; a phone does it with two thumbs and a keyboard that thinks it
   knows better. It mends "Im", which is kind of it, and then turns Tigo
   into Tiger. A finger puts it back. Send, and the keys drop into the
   space bar, which was the prompt all along, and the name being typed
   goes up to be the name on the page.
   ====================================================================== */
function autocorrect(P) {
  const { W, H, R, fs, screen } = P;
  const kb = h('div', 'intro-layer', screen, { zIndex: 5 }), top = h('div', 'intro-layer', screen, { zIndex: 25 });
  const gap = 6, side = 6, kw = (W - side * 2 - gap * 9) / 10, kh = clamp(H * 0.062, 42, 50), vg = 9;
  const pr = R.prompt, rowY = (i) => pr.y - vg * 1.4 - (3 - i) * kh - (2 - i) * vg;

  /* ---- the keys ---- */
  const keys = [], byName = {};
  const add = (id, label, x, y, w, hh, r, cls = '') => {
    const soft = /^[a-z,]$/.test(id) ? KEY.letter : KEY.tool, deep = KEY.down;
    const el = h('div', 'intro-key ' + cls, kb, { width: px(w), height: px(hh), backgroundColor: soft }, label);
    const k = { id, el, x, y, w, h: hh, r, cx: x + w / 2, cy: y + hh / 2, soft, deep };
    keys.push(k); byName[id] = k;
    return k;
  };
  ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].forEach((row, r) => {
    const n = row.length, x0 = (W - n * kw - (n - 1) * gap) / 2;
    [...row].forEach((ch, i) => add(ch, ch, x0 + i * (kw + gap), rowY(r), kw, kh, r));
  });
  const bigW = (W - 7 * kw - 6 * gap) / 2 - side - gap * 2;
  add('shift', icon('<path d="M12 4 4 12.5h4V19h8v-6.500h4z"/>', 1.9), side, rowY(2), bigW, kh, 2);
  add('delete', icon('<path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7z"/><path d="m12 9.500 5 5M17 9.500l-5 5"/>', 1.9), W - side - bigW, rowY(2), bigW, kh, 2);
  add('123', '123', side, pr.y, bigW + 4, pr.h, 3, 'is-small');
  add(',', ',', side + bigW + 4 + gap, pr.y, kw, pr.h, 3);
  const ret = add('return', icon(ARROW, 2.2), W - side - (bigW + kw), pr.y, bigW + kw, pr.h, 3);
  ret.el.style.zIndex = 40; ret.el.style.overflow = 'hidden'; screen.appendChild(ret.el);
  const arrow = ret.el.firstChild;
  const sp = { x: side + bigW + 4 + gap * 2 + kw, y: pr.y, h: pr.h, r: 14 };
  sp.w = ret.x - gap - sp.x;

  /* ---- the words over the keys ---- */
  const sugY = rowY(0) - 48, sugW = (W - side * 2) / 3;
  const sugs = [0, 1, 2].map((i) => h('div', 'intro-guess', kb, { left: px(side + i * sugW + 4), top: px(sugY), width: px(sugW - 8), height: '38px' }));
  const rules = [1, 2].map((i) => h('div', 'intro-rule', kb, { left: px(side + i * sugW), top: px(sugY + 9), height: '20px' }));

  /* ---- the script: what is pressed, and when ---- */
  const beat = [['h', 0], ['i', 104], [',', 150], [' ', 92], ['i', 170], ['m', 96], [' ', 104], ['t', 210], ['i', 104], ['g', 98], ['o', 112], [' ', 190]];
  const presses = [];
  let clock = 580, said = '';
  // There is a guess for what comes after every word as well, as on a phone:
  // left empty between them, the bar blinks on and off with every space.
  const states = [[0, '']], words = [[0, null]];
  const NEXT = { 'Hi, ': ['I', 'I’m', 'how'], 'Hi, I’m ': ['not', 'just', 'so'], 'Hi, I’m Tigo ': ['and', 'from', 'at'] };
  const SUG = {
    H: ['“H”', 'Hey', 'He'], Hi: ['“Hi”', 'His', 'Him'], I: ['“I”', 'I’m', 'I’ll'], Im: ['“Im”', '*I’m', 'In'],
    T: ['“T”', 'The', 'To'], Ti: ['“Ti”', 'Time', 'Tim'], Tig: ['“Tig”', 'Tiger', 'Tight'], Tigo: ['“Tigo”', '*Tiger', 'Tig'],
  };
  for (const [ch, wait] of beat) {
    clock += wait;
    presses.push({ t: clock, id: ch, up: 78 });
    const cap = !said || /[\s]$/.test(said);
    said += cap ? ch.toUpperCase() : ch;
    if (said.endsWith('Im ')) said = 'Hi, I’m ';
    states.push([clock, said]);
    const guess = SUG[said.split(/[ ,]+/).pop()] || NEXT[said.trimEnd() + ' '];
    if (guess) words.push([clock, guess]);
  }
  const WRONG = clock, TAP = WRONG + 830, FIX = TAP + 520, SEND = FIX + 500;
  presses.push({ t: SEND, id: 'return', up: 130 });
  const before = 'Hi, I’m ';

  /* ---- the line, set where it will finish, so its left edge never moves ---- */
  // as big as the line allows with the longer word in it, the space after
  // it and the caret after that
  const probe = P.measure('Hi, I’m Tiger', 100) / 100;
  const F = Math.min(74, (W - 40) / (probe + 0.55));
  const wide = (x) => P.measure(x, F);
  const lineH = F * 1.1944, L = Math.min((W - wide('Hi, I’m Tigo') - F * 0.3) / 2, W - 20 - F * (probe + 0.55)), T = sugY * 0.44 - lineH / 2;
  const lead = h('div', 'intro-typed', top, { fontSize: px(F) }), word = h('div', 'intro-typed', top, { fontSize: px(F) }), wrong = h('div', 'intro-typed', top, { fontSize: px(F) });
  const caret = h('div', 'intro-cursor', top, { width: px(F * 0.25), height: px(F * 0.7046) });
  const cache = new Map(), width = (x) => { if (!cache.has(x)) cache.set(x, wide(x + '|') - wide('|')); return cache.get(x); };
  const wx = L + width(before), wrongW = width('Tiger'), rightW = width('Tigo');
  const under = h('div', 'intro-under', top, { left: px(wx), top: px(T + F * 1.06), height: px(Math.max(4, F * 0.075)) });
  wrong.textContent = 'Tiger';
  const revert = h('div', 'intro-revert', top, null, icon('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.500a5.500 5.500 0 0 1 0 11H11"/>', 2.1) + '<span>Tigo</span>');
  const rw = P.measure('Tigo', 21) + 56, rx = clamp(wx + wrongW / 2 - rw / 2, 12, W - rw - 12), ry = T + lineH + F * 0.14;
  Object.assign(revert.style, { left: px(rx), top: px(ry), width: px(rw) });
  const finger = h('div', 'intro-finger', top);
  const pool = presses.filter((p) => /^[a-z,]$/.test(p.id)).map((p) => {
    const k = byName[p.id], up = states.find(([t]) => t === p.t)[1].slice(-1), big = kh * 1.22;
    const el = h('div', 'intro-callout', top, { left: px(clamp(k.cx - kw * 0.75, 4, W - 4 - kw * 1.5)), top: px(k.y - big - 5), width: px(kw * 1.5), height: px(big) }, up);
    return { ...p, el };
  });
  P.wash.style.background = KEY.tool;
  // The system's font is drawn wider the smaller it is set, and sits on a
  // rounded baseline. So the name, on its way down to the page's size, is
  // let out until it is exactly as wide as the page's own, and lands on
  // the same line: when one is swapped for the other, nothing moves.
  const k1 = fs / F, small = P.measure('Tigo', fs), whole = P.measure(P.name.textContent, fs);
  const loose = (small / k1 - P.measure('Tigo', F)) / 4, sink = P.baseline(fs) - P.baseline(F) * k1 - 0.15;
  const slide = bezier(0.35, 0, 0.15, 1);

  const last = (list, t) => { let v = list[0][1]; for (const [a, x] of list) { if (a <= t) v = x; else break; } return v; };
  const FLY = 700;
  return {
    end: SEND + 1720,
    render(t) {
      const out = t - SEND - 90;

      /* the keys: up from under the glass, pressed, and dropped into the bar */
      for (const k of keys) {
        const inn = settle((t - 40 - k.r * 34 - Math.abs(k.cx - W / 2) * 0.32) * 0.9);
        let y = (1 - inn) * (H - k.y + 40), x = 0, sc = 1, o = 1, hit = 0;
        for (const p of presses) if (p.id === k.id && t >= p.t - 30 && t < p.t + p.up + 160) hit = Math.max(hit, t < p.t ? seg(t, p.t - 30, 30) : 1 - rise(seg(t, p.t + p.up, 160)));
        const el = k.el;
        if (k === ret) {
          // the send key is the send button, once it is the size of one
          const m = settle(out * 0.9), q = { x: W - 48, y: pr.y + 10, w: 32, h: 32 };
          box(el, 0, 0, lerp(k.w, q.w, m), lerp(k.h, q.h, m));
          el.style.borderRadius = px(lerp(11, 16, clamp(m)));
          el.style.transform = `translate(${px(lerp(k.x, q.x, m))}, ${px(lerp(k.y, q.y, m) + y)}) scale(${(1 - 0.07 * hit).toFixed(3)})`;
          // grey until there is something to send, ink while there is,
          // and grey again once it has gone. Its arrow goes with what it
          // sends, out of the top, and the next one comes up from below:
          // were white simply turned to grey, it would pass through the
          // button's own grey on the way and be gone
          const full = drawn(seg(t, presses[0].t, 220)), sent = drawn(seg(out, 60, 360));
          const left = exit(seg(out, 0, 190)), next = rise(seg(out, 205, 420)), away = lerp(k.h, q.h, m) / 2 + 13;
          el.style.backgroundColor = sent > 0 ? mix(KEY.send, '#f1f1f1', sent) : mix(KEY.tool, KEY.send, full);
          // glass like the rest while it is only a key; the ink is solid, as
          // the page's own button is, so it goes as that comes
          el.style.boxShadow = full < 1 ? rim((1 - full) * 0.7) : 'none';
          el.style.backgroundImage = full > 0 ? 'none' : '';
          el.style.color = left >= 1 ? '#b6b5b5' : mix(C.ink, '#ffffff', full);
          arrow.style.transform = `translateY(${px(left >= 1 ? away * (1 - next) : -away * left)})`;
          arrow.style.width = arrow.style.height = px(lerp(21, 32 * 0.58, clamp(m)));
          fade(el, out > 1300 ? 0 : 1);
          continue;
        }
        if (out > 0) {
          // the row nearest the bar goes first, and the rest come down
          // after it, each a little later the further it is from Send
          const wait = k.r === 3 ? 0 : (2 - k.r) * 74 + (W - k.cx) * 0.34;
          const p = bezier(0.5, -0.12, 0.7, 1)(seg(out, wait, 330));
          y = p * (pr.y + pr.h / 2 - k.cy);
          x = p * (clamp(k.cx, 40, W - 40) - k.cx);
          sc = lerp(1, k.r === 3 ? 0.7 : 0.46, clamp(p));
          // the bar is glass, and a key is seen going into it: it thins away
          // in there, out of focus, rather than stopping
          o = 1 - drawn(seg(out, wait + 235, 170));
        }
        el.style.transform = `translate(${px(k.x + x)}, ${px(k.y + y)}) scale(${(sc * (1 - 0.06 * hit)).toFixed(3)})`;
        fade(el, o);
        el.style.backgroundColor = hit > 0 ? `color-mix(in oklab, ${k.soft}, ${k.deep} ${(hit * 80).toFixed(0)}%)` : k.soft;
      }
      for (const c of pool) {
        const v = snap((t - c.t + 24) * 1.9), gone = seg(t, c.t + c.up, 90);
        fade(c.el, t < c.t - 24 ? 0 : 1 - gone);
        c.el.style.transform = `scale(${lerp(0.62, 1, v).toFixed(3)}) translateY(${px(6 * gone)})`;
      }

      /* the space bar, and the prompt it turns into */
      const inn = settle((t - 142) * 0.9), m = settle(out * 0.86);
      let hit = 0;
      for (const p of presses) if (p.id === ' ') hit = Math.max(hit, t < p.t ? seg(t, p.t - 30, 30) : 1 - rise(seg(t, p.t + p.up, 160)));
      const gulp = Math.sin(Math.PI * seg(out, 210, 420)) * 3;
      P.setPrompt({ x: lerp(sp.x, pr.x, m) + hit * 2, y: pr.y - gulp / 2 + hit, w: lerp(sp.w, pr.w, m) - hit * 4, h: pr.h + gulp - hit * 2, r: lerp(sp.r, 26 + gulp / 2, clamp(m)) });
      P.prompt.style.transform = `translateY(${px((1 - inn) * 120)})`;
      P.prompt.style.zIndex = 6;
      P.wash.style.opacity = hit * 0.9 + 0.3 * drawn(seg(out, 60, 240)) * (1 - drawn(seg(out, 520, 620)));
      P.rise(P.hint, t, SEND + 640, 8); P.rise(P.chip, t, SEND + 700, 8);
      fade(P.send, out > 1300 ? 1 : 0);

      /* what the keyboard thinks he means */
      const guess = last(words, t), bar = 1 - seg(t, SEND, 140);
      sugs.forEach((el, i) => {
        const x = guess ? guess[i] : '', hot = x[0] === '*';
        if (el.textContent !== x.replace('*', '')) el.textContent = x.replace('*', '');
        el.style.background = hot ? 'rgb(30 30 30 / 0.06)' : '';
        el.style.color = hot ? C.ink : '';
        fade(el, bar);
      });
      rules.forEach((el) => fade(el, guess && !guess.some((x) => x[0] === '*') ? bar : 0));

      /* the line */
      const text = last(states, t), cut = text.startsWith(before) ? before.length : text.length;
      lead.textContent = text.slice(0, cut);
      const name = t >= WRONG ? 'Tigo' : text.slice(cut).trimEnd();
      if (word.textContent !== name) word.textContent = name;
      const fly = go(seg(t, SEND + 60, FLY * 0.97)), flyY = bezier(0.4, 0, 0.1, 1)(seg(t, SEND + 60, FLY * 0.9));
      lead.style.transform = `translate(${px(L)}, ${px(T)})`;
      fade(lead, 1 - exit(seg(t, SEND, 200))); blur(lead, t < SEND + 200 ? 5 * seg(t, SEND, 200) : 0);
      // Tigo is swapped for Tiger, and swapped back
      const bad = t < FIX ? snap(t - WRONG) : 1 - snap(t - FIX), showing = clamp(bad);
      const shake = Math.sin(seg(t, TAP - 20, 260) * Math.PI * 3) * (1 - seg(t, TAP - 20, 260)) * 3;
      wrong.style.transform = `translate(${px(wx + shake)}, ${px(T + (1 - bad) * F * 0.34)})`;
      fade(wrong, showing); blur(wrong, showing > 0 && showing < 0.98 ? 4 * (1 - showing) : 0);
      const k = lerp(1, k1, fly);
      word.style.letterSpacing = px(-0.012 * F + loose * fly);
      word.style.transform = `translate(${px(lerp(wx, R.name.x, fly))}, ${px(lerp(T, R.name.y + sink, flyY) - bad * F * 0.34)}) scale(${k.toFixed(5)})`;
      fade(word, t >= SEND + 60 + FLY ? 0 : t < WRONG ? 1 : 1 - showing);
      blur(word, showing > 0.02 && showing < 1 ? 4 * showing : 0);
      const line = rise(seg(t, WRONG + 60, 260)) * (1 - seg(t, FIX, 120));
      under.style.width = px(wrongW * line); fade(under, line > 0.01 ? 1 : 0);
      // the caret: solid while keys land and while the word is changed
      // under it, and gone with the line
      const tail = t < WRONG ? width(text) : lerp(width(before) + rightW, width(before) + wrongW, clamp(bad)) + F * 0.24;
      caret.style.transform = `translate(${px(L + tail + F * 0.05)}, ${px(T + F * 0.2676)})`;
      const idle = t < 580 ? t - 200 : t < WRONG ? 0 : t - (t < FIX ? WRONG : FIX) - 530;
      fade(caret, t < 200 || t > SEND || (idle > 0 && idle % 1060 > 530) ? 0 : 1);

      /* the finger, and the way back it is offered */
      const come = rise(seg(t, TAP - 330, 320)), over = go(seg(t, TAP + 170, 270)), press = (a) => Math.sin(Math.PI * seg(t, a - 80, 190));
      const fx = lerp(wx + wrongW * 0.62, rx + rw * 0.56, over) + (1 - come) * 46, fy = lerp(T + lineH * 0.56, ry + 24, over) + (1 - come) * 90;
      const p = Math.max(press(TAP), press(FIX));
      finger.style.transform = `translate(${px(fx)}, ${px(fy)}) scale(${(1 - 0.24 * p).toFixed(3)})`;
      fade(finger, come * (1 - seg(t, FIX + 110, 160)));
      const b = pop((t - TAP - 20) * 1.2), off = seg(t, FIX + 20, 170);
      fade(revert, t < TAP + 20 ? 0 : 1 - off);
      revert.style.transform = `scale(${(lerp(0.5, 1, b) * (1 - 0.05 * press(FIX)) - off * 0.12).toFixed(3)})`;
      revert.style.backgroundColor = mix('#fafafa', '#c4ddfd', press(FIX));

      /* and the page: the rest of the name comes out from behind the
         first, its edge soft, so no letter is ever cut in two */
      const land = SEND + 60 + FLY, show = slide(seg(t, land, 620));
      fade(P.name, t >= land ? 1 : 0);
      const edge = lerp(small, whole, show), soft = 34 * clamp(show * 25) * clamp((1 - show) * 8);
      P.name.style.webkitMaskImage = P.name.style.maskImage = show >= 1 ? '' : `linear-gradient(90deg, #000 ${px(edge)}, transparent ${px(edge + soft)})`;
      P.rise(P.sub, t, land + 10); P.pop(P.dot, t, land + 330, 0.4);
      P.pop(P.menu, t, land - 80); P.lines(t, land + 20);
    },
  };
}

/* ======================================================================
   Toss. A phone is a glass, tall and narrow, and it has a floor: the
   prompt. Hellos from all over pour in at the top with the menu's four
   pages and a few faces, and pile up on it, and it bends under them.
   Then it dips and throws the lot out of the top. Two things stay: the
   apricot dot, which goes after the name, and the yellow square, which is
   the menu. The square doesn't clear the top: it drops back on its own,
   bounces once off the prompt and comes to rest in its corner. The falling
   is worked out, not drawn: a small solver that runs a few frames ahead of
   the picture, so a phone still loading the page is never asked for all of
   it at once, and it plays the same every time.
   ====================================================================== */
function toss(P) {
  const { W, H, R, screen } = P;
  const rnd = seeded(21), k = clamp(W / 393, 0.82, 1.15), F = 27 * k, tall = 54 * k;
  const bodies = [];
  const make = (w, hh, r, circles, extra) => {
    const m = w * hh / 1000;
    const b = { w, h: hh, r, m, im: 1 / m, iI: 12 / (m * (w * w + hh * hh)), circles, reach: Math.max(...circles.map((c) => Math.hypot(c[0], c[1]) + c[2])), x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, ...extra };
    bodies.push(b);
    return b;
  };
  const pill = (word, bg) => {
    const w = P.measure(word, F) + 46 * k, r = tall / 2, half = w / 2 - r, n = Math.max(1, Math.ceil((half * 2) / (r * 0.5)));
    return make(w, tall, r, Array.from({ length: n + 1 }, (_, i) => [lerp(-half, half, i / n), 0, r]), { bg, word });
  };
  const square = (d, r, bg, icon, extra) => {
    const e = d / 2 - r, cs = [[0, 0, d / 2]];
    for (const x of [-e, -e / 3, e / 3, e]) for (const y of [-e, -e / 3, e / 3, e]) if (Math.abs(x) === e || Math.abs(y) === e) cs.push([x, y, r]);
    return make(d, d, r, cs, { bg, icon: new Path2D(icon), pen: 1.75, size: 34 * k, ...extra });
  };
  const ball = (d, bg, face, extra) => make(d, d, d / 2, [[0, 0, d / 2]], { bg, face, ...extra });

  // in the order they come in: the big ones first, for a floor to stand
  // on, and the two that stay near the top of the pile
  pill('Hello', '#ffd9b8'); ball(62 * k, C.sky, true); pill('Bonjour', C.lavender); square(66 * k, 18 * k, C.pink, PAGE.work);
  pill('Hola', '#ffe9a8'); pill('안녕하세요', '#fbdfed'); ball(48 * k, C.rose); pill('Ciao', C.pink);
  square(66 * k, 18 * k, C.blue, PAGE.home); pill('Привет', '#d9d6fd'); pill('Olá', C.blue); ball(70 * k, C.sage, true);
  pill('こんにちは', C.green); square(66 * k, 18 * k, C.lavender, PAGE.play); pill('Hallo', '#c9ffe2'); ball(44 * k, C.lilac);
  pill('你好', '#d0edfb'); pill('Γεια σου', '#f9e4cf'); square(66 * k, 18 * k, C.green, PAGE.about); ball(56 * k, C.rose, true);
  const dot = ball(50 * k, C.apricot, false, { stays: 'dot' });
  pill('Hej', '#ffe9a8'); pill('नमस्ते', '#fbdfed'); ball(42 * k, C.sky);
  const menu = square(R.menu.w, R.menu.r, C.yellow, 'M1.5 4.5h21M1.5 12h21M1.5 19.5h21', { stays: 'menu', pen: 2, size: 34 });
  pill('Merhaba', '#ffd1e0'); ball(52 * k, C.sage); pill('สวัสดี', C.blue); pill('Salut', '#d9d6fd');

  /* ---- the solver: positions first, in small steps, with friction at
     every touch (after Müller et al., rigid bodies by position) ---- */
  const GAP = 46, FIRST = 260, IN = FIRST + bodies.length * GAP, THROW = IN + 1060, SUB = 10, DT = 1 / 60 / SUB, G = 2700;
  const slots = [0.3, 0.72, 0.5, 0.2, 0.8, 0.42, 0.64];
  bodies.forEach((b, i) => {
    b.t0 = FIRST + i * GAP;
    b.x = clamp(slots[i % slots.length] * W + (rnd() - 0.5) * 50, b.w / 2 + 6, W - b.w / 2 - 6);
    b.y = -b.reach - 20; b.a = (rnd() - 0.5) * 1.5; b.vx = (rnd() - 0.5) * 240; b.vy = 780; b.va = (rnd() - 0.5) * 7;
    b.track = [];
  });
  const floor = { x0: R.prompt.x + 26, x1: W - R.prompt.x - 26, r: 26, rest: H - 48, y: H - 48, v: 0, im: 1 / 60, track: [] };
  // how much of the floor's give there is at x: all of it in the middle,
  // a third at the ends, so it bows like a plank held at both
  const bow = (x) => 0.34 + 0.66 * (1 - clamp((x - W / 2) / (W / 2 - 32), -1, 1) ** 2);
  const cross = (ax, ay, bx, by) => ax * by - ay * bx;
  const moved = (b, rx, ry) => { const d = b.a - b.pa, c = Math.cos(d), s = Math.sin(d); return [b.x + rx - (b.px + rx * c + ry * s), b.y + ry - (b.py + ry * c - rx * s)]; };
  let touches = [];
  // push two bodies apart along n by d, and hold them where they rub; B
  // may be a wall (nothing to move) or the floor (which only sinks)
  function part(A, B, nx, ny, d, cx, cy, mu, sink) {
    // never more than a little at a time, so nothing is ever shot out
    d = Math.min(d, 0.8);
    const ax = cx - A.x, ay = cy - A.y, wa = A.im + cross(ax, ay, nx, ny) ** 2 * A.iI;
    let bx = 0, by = 0, wb = 0;
    if (B) { bx = cx - B.x; by = cy - B.y; wb = B.im + cross(bx, by, nx, ny) ** 2 * B.iI; } else if (sink) wb = floor.im * ny * ny;
    const l = d / (wa + wb);
    A.x += nx * l * A.im; A.y += ny * l * A.im; A.a += cross(ax, ay, nx, ny) * l * A.iI;
    if (B) { B.x -= nx * l * B.im; B.y -= ny * l * B.im; B.a -= cross(bx, by, nx, ny) * l * B.iI; } else if (sink) floor.y -= ny * l * floor.im;
    const ma = moved(A, ax, ay), mb = B ? moved(B, bx, by) : [0, 0], tx = -ny, ty = nx;
    const slip = (ma[0] - mb[0]) * tx + (ma[1] - mb[1]) * ty;
    const ta = A.im + cross(ax, ay, tx, ty) ** 2 * A.iI, tb = B ? B.im + cross(bx, by, tx, ty) ** 2 * B.iI : 0;
    const f = clamp(-slip / (ta + tb), -mu * l, mu * l);
    A.x += tx * f * A.im; A.y += ty * f * A.im; A.a += cross(ax, ay, tx, ty) * f * A.iI;
    if (B) { B.x -= tx * f * B.im; B.y -= ty * f * B.im; B.a -= cross(bx, by, tx, ty) * f * B.iI; }
    touches.push([A, B, nx, ny, ax, ay, bx, by]);
  }
  const world = (b) => { const c = Math.cos(b.a), s = Math.sin(b.a); return b.circles.map(([x, y, r]) => [b.x + x * c - y * s, b.y + x * s + y * c, r]); };
  function step(t) {
    // each waits at the top for a clear way in
    for (const b of bodies) if (!b.in && t >= b.t0 && !bodies.some((o) => o.in && Math.hypot(o.x - b.x, o.y - b.y) < (o.reach + b.reach) * 0.94)) b.in = true;
    const live = bodies.filter((b) => b.in && !b.gone), thrown = t >= THROW;
    for (const b of live) { b.px = b.x; b.py = b.y; b.pa = b.a; b.ovx = b.vx; b.ovy = b.vy; b.ova = b.va; b.vy += G * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.va * DT; }
    // the floor is on a spring: it gives under the pile, and dips a
    // little further of its own accord just before the throw
    const dip = 20 * drawn(seg(t, THROW - 210, 190)) * (thrown ? 0 : 1);
    const fy = floor.y;
    floor.v += (-(floor.y - floor.rest - dip) * (thrown ? 620 : 500) - floor.v * (thrown ? 17 : 30)) * DT;
    floor.y += floor.v * DT;
    touches = [];
    if (!thrown) {
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
        const A = live[i], B = live[j];
        if (Math.abs(A.x - B.x) > A.reach + B.reach || Math.hypot(A.x - B.x, A.y - B.y) > A.reach + B.reach) continue;
        // the two deepest touches, which is all a pair of round things has
        const ca = world(A), cb = world(B); let one = null, two = null;
        for (const p of ca) for (const q of cb) {
          const dx = p[0] - q[0], dy = p[1] - q[1], d = Math.hypot(dx, dy), o = p[2] + q[2] - d;
          if (o <= 0 || !d) continue;
          const c = [dx / d, dy / d, o, q[0] + (dx / d) * (q[2] - o / 2), q[1] + (dy / d) * (q[2] - o / 2)];
          if (!one || o > one[2]) { if (one && Math.hypot(one[3] - c[3], one[4] - c[4]) > 9) two = one; one = c; }
          else if ((!two || o > two[2]) && Math.hypot(one[3] - c[3], one[4] - c[4]) > 9) two = c;
        }
        for (const c of [one, two]) if (c) part(A, B, c[0], c[1], c[2] * (two ? 0.6 : 1), c[3], c[4], 0.32);
      }
    }
    for (const b of live) {
      for (const [i] of b.circles.entries()) {
        const c = Math.cos(b.a), s = Math.sin(b.a), [lx, ly, r] = b.circles[i], x = b.x + lx * c - ly * s, y = b.y + lx * s + ly * c;
        if (x - r < 0) part(b, null, 1, 0, r - x, 0, y, 0.12);
        else if (x + r > W) part(b, null, -1, 0, x + r - W, W, y, 0.12);
        if (thrown) continue;
        const qx = clamp(x, floor.x0, floor.x1), dx = x - qx, dy = y - floor.rest - (floor.y - floor.rest) * bow(qx), d = Math.hypot(dx, dy) || 1, o = r + floor.r - d;
        if (o > 0) part(b, null, dx / d, dy / d, o, x - (dx / d) * r, y - (dy / d) * r, 0.4, true);
      }
    }
    for (const b of live) {
      b.vx = (b.x - b.px) / DT; b.vy = (b.y - b.py) / DT; b.va = (b.a - b.pa) / DT;
    }
    floor.v = (floor.y - fy) / DT;
    // a hard landing gives a little back
    for (const [A, B, nx, ny, ax, ay, bx, by] of touches) {
      const was = (A.ovx - A.ova * ay) * nx + (A.ovy + A.ova * ax) * ny - (B ? (B.ovx - B.ova * by) * nx + (B.ovy + B.ova * bx) * ny : 0);
      if (was > -260) continue;
      const now = (A.vx - A.va * ay) * nx + (A.vy + A.va * ax) * ny - (B ? (B.vx - B.va * by) * nx + (B.vy + B.va * bx) * ny : 0);
      const wa = A.im + cross(ax, ay, nx, ny) ** 2 * A.iI, wb = B ? B.im + cross(bx, by, nx, ny) ** 2 * B.iI : 0;
      const j = Math.max(0, -now - 0.3 * was) / (wa + wb) * 0.6;
      A.vx += nx * j * A.im; A.vy += ny * j * A.im; A.va += cross(ax, ay, nx, ny) * j * A.iI;
      if (B) { B.vx -= nx * j * B.im; B.vy -= ny * j * B.im; B.va -= cross(bx, by, nx, ny) * j * B.iI; }
    }
    for (const b of live) if (!thrown) {
      const slow = Math.hypot(b.vx, b.vy) < 46 && Math.abs(b.va) < 1.2 ? 0.955 : 0.9994;
      b.vx *= slow; b.vy *= slow; b.va *= slow * 0.9985;
    }
  }
  const FRAME = 1000 / 60, frames = Math.ceil((THROW + 1500) / FRAME);
  let flung = false, f = 0;
  const ahead = (until) => {
    for (; f <= frames && f * FRAME < until + 60; f++) {
      for (let i = 0; i < SUB; i++) {
        const t = (f + i / SUB) * FRAME;
        if (t >= THROW && !flung) {
          flung = true; floor.v = -1150;
          for (const b of bodies) {
            // enough to clear the top from where it lies, and some over;
            // the ones on top go first, being nothing's burden
            const need = Math.sqrt(2 * G * (b.y + b.reach + 60));
            b.vy = -need * (1.06 + rnd() * 0.16); b.vx = (b.x - W / 2) * 0.9 + (rnd() - 0.5) * 260; b.va = (rnd() - 0.5) * 13;
          }
        }
        step(t);
      }
      for (const b of bodies) {
        b.track.push(b.x, b.y, b.a);
        if (flung && b.y < -b.reach - 6 && !b.stays) b.gone = true;
      }
      floor.track.push(floor.y - floor.rest);
    }
  };
  const sample = (tr, n, t) => {
    const f = clamp(t / FRAME, 0, tr.length / n - 1.001), i = Math.floor(f), p = f - i;
    return Array.from({ length: n }, (_, j) => lerp(tr[i * n + j], tr[(i + 1) * n + j], p));
  };

  // the prompt, drawn as one thick line so that it can bend; the words
  // and the send button ride on it. It is the page's glass in three strokes,
  // one inside another: the hairline, darker at the two ends; the white lip;
  // and the glass, brighter toward its foot
  const stop = (at, color) => `<stop offset="${at.toFixed(4)}" stop-color="${color}"/>`, end = 26 / (W - 12);
  const plank = h('div', '', screen, { position: 'absolute', inset: 0, zIndex: 9 }, `<svg width="${W}" height="${H}" fill="none" stroke-linecap="round"><defs>
    <linearGradient id="plank-edge" gradientUnits="userSpaceOnUse" x1="6" x2="${W - 6}" y1="0" y2="0">${stop(0, '#a4a4a4')}${stop(end * 0.4, '#cfcfcf')}${stop(end, '#e4e4e4')}${stop(1 - end, '#e4e4e4')}${stop(1 - end * 0.4, '#cfcfcf')}${stop(1, '#a4a4a4')}</linearGradient>
    <linearGradient id="plank-fill" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${H - 74}" y2="${H - 22}">${stop(0, '#fafafa')}${stop(0.32, '#fafafa')}${stop(0.82, '#fdfdfd')}</linearGradient></defs>
    <path stroke="url(#plank-edge)" stroke-width="53.4"/><path stroke="#fff" stroke-width="52"/><path stroke="url(#plank-fill)" stroke-width="50"/></svg>`).firstChild;
  const strokes = plank.querySelectorAll('path');
  // the prompt's own glass (css/intro.css) stays off while the line stands in
  // for it, and comes on once the line is flat again, for the page to take over
  const glass = (on) => P.prompt.classList.toggle('is-bare', !on);
  P.prompt.style.overflow = 'visible';
  /* ---- the glass they are made of ----
     Everything that falls is the page's glass (css/glass.css), each piece in
     its own colour, and the light on it comes from above whichever way up it
     is: the shine, the white lip along its top and its foot, and the dark at
     its two ends are set by the way it is lying, so a piece turns and its
     light does not. The whole pour is drawn on one canvas, a piece at a time
     with its word or its picture on it. (Each was an element first, with the
     light as its shadows, painted again as it turned, and Safari dropped a
     fifth of the frames over it.) */
  const cv = h('canvas', '', screen, { zIndex: 14 }), g = cv.getContext('2d'), dpr = Math.min(3, Math.max(2, devicePixelRatio || 1));
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const type = getComputedStyle(P.hint);
  g.font = `400 ${F}px ${type.fontFamily}`; g.textAlign = 'center'; g.lineCap = g.lineJoin = 'round';
  if ('letterSpacing' in g) g.letterSpacing = px(parseFloat(type.letterSpacing) / parseFloat(type.fontSize) * F || 0);
  const m = g.measureText('x'), base = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
  const eyes = new Path2D(), smile = new Path2D('M-19 13Q0 32 19 13');
  for (const x of [-17, 17]) { eyes.moveTo(x + 5, -9); eyes.ellipse(x, -9, 5, 7, 0, 0, Math.PI * 2); }
  const write = (b) => {
    g.fillStyle = g.strokeStyle = C.ink;
    if (b.word) g.fillText(b.word, 0, base);
    else if (b.icon) { g.scale(b.size / 28, b.size / 28); g.translate(-12, -12); g.lineWidth = b.pen; g.stroke(b.icon); }
    else if (b.face) { g.scale(b.w / 100, b.w / 100); g.fill(eyes); g.lineWidth = 5.5; g.stroke(smile); }
  };
  const pane = (w, hh, r) => {
    const p = new Path2D(), x = w / 2, y = hh / 2;
    p.moveTo(-x + r, -y); p.arcTo(x, -y, x, y, r); p.arcTo(x, y, -x, y, r); p.arcTo(-x, y, -x, -y, r); p.arcTo(-x, -y, x, -y, r); p.closePath();
    return p;
  };
  // the two that stay are drawn over the rest, as they pass them
  const order = [...bodies].sort((a, b) => !!a.stays - !!b.stays);
  for (const b of bodies) { b.shape = pane(b.w, b.h, b.r); b.lip = pane(b.w - 2, b.h - 2, b.r - 1); }
  const white = (o) => `rgb(255 255 255 / ${o.toFixed(3)})`, shade = (o) => `rgb(30 30 30 / ${o.toFixed(3)})`;
  const draw = (b, x, y, a, sx, sy, o) => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.translate(x, y); g.rotate(a); g.scale(sx, sy);
    // down, and across, as they lie from where the piece is; how far it
    // reaches each way; and a ramp from one side of it to the other
    const dn = [Math.sin(a), Math.cos(a)], ac = [Math.cos(a), -Math.sin(a)];
    const far = ([u, v]) => Math.abs(u) * (b.w / 2 - b.r) + Math.abs(v) * (b.h / 2 - b.r) + b.r;
    const ramp = ([u, v], n, stops) => { const gr = g.createLinearGradient(-u * n, -v * n, u * n, v * n); for (const [at, c] of stops) gr.addColorStop(at, c); return gr; };
    const nd = far(dn), na = far(ac), cd = Math.min(0.49, b.r / nd / 2), ca = Math.min(0.49, b.r / na / 2);
    // the little shade under it
    g.translate(dn[0] * 2.5, dn[1] * 2.5); g.fillStyle = shade(0.022 * o); g.fill(b.shape); g.translate(-dn[0] * 2.5, -dn[1] * 2.5);
    g.fillStyle = mix('#fafafa', b.bg, lerp(1, 0.84, o)); g.fill(b.shape);
    if (o > 0.01) {
      g.fillStyle = ramp(dn, nd, [[0, white(0.3 * o)], [0.6, white(0)]]); g.fill(b.shape);
      // round a corner, the lip thins as the edge turns from the light, and the
      // hairline darkens as it turns to the side
      g.lineWidth = 1.2; g.strokeStyle = ramp(dn, nd, [[0, white(o)], [cd, white(0)], [1 - cd, white(0)], [1, white(o)]]); g.stroke(b.lip);
      g.lineWidth = 0.8; g.strokeStyle = ramp(ac, na, [[0, shade(0.38 * o)], [ca, shade(0.1 * o)], [1 - ca, shade(0.1 * o)], [1, shade(0.38 * o)]]); g.stroke(b.shape);
    }
    write(b);
  };
  const riders = [[P.hint, 80], [P.chip, W - 95], [P.send, W - 32]];

  const HOME = THROW + 90, homeX = bezier(0.35, 0, 0.15, 1);

  /* ---- the menu's way home, under the same gravity as everything else:
     up a little with the throw while the rest go past it, down onto the
     prompt, up in one long arc to its corner, over the mark by a touch,
     and down onto it with two small hops. Every time here comes out of
     the heights, so it is a fall and never a glide. ---- */
  const plot = () => {
    const g = G / 1e6, half = R.menu.w / 2, end = { x: R.menu.x + half, y: R.menu.y + half }, fall = (d) => Math.sqrt((2 * Math.max(0, d)) / g);
    const [mx, my, ma] = sample(menu.track, 3, THROW - 17);
    const top1 = Math.max(70, my - 130), low = H - 74 - half, top2 = end.y - 24, HOPS = [9, 3], TOUCH = 130, DIP = 24;
    const A0 = THROW, A1 = A0 + fall(my - top1), A2 = A1 + fall(low - top1), B0 = A2 + TOUCH, B1 = B0 + fall(low - top2), B2 = B1 + fall(end.y - top2);
    const REST = HOPS.reduce((t, d) => t + 2 * fall(d), B2);
    const midX = clamp(lerp(mx, end.x, 0.52), 70, W - 70), way = midX >= mx ? 1 : -1;
    // it turns as it flies, and is flat each time it lands
    const flat = way * Math.ceil((way * ma + Math.PI * 0.55) / Math.PI) * Math.PI;
    const dent = (t) => (t < A2 ? 0 : DIP * Math.sin((Math.PI * (t - A2)) / TOUCH) * Math.exp(-(t - A2) / 210));
    const press = (t, from, d, by) => (t < from || t > from + d ? 0 : by * Math.sin((Math.PI * (t - from)) / d));
    function burger(t) {
      let x = end.x, y = end.y, a = 0, give = 0;
      if (t < A2) {
        const p = seg(t, A0, A2 - A0);
        x = lerp(mx, midX, p); a = lerp(ma, flat, p); y = top1 + (g * (t - A1) ** 2) / 2;
      } else if (t < B0) { x = midX; y = low + dent(t) * bow(midX); give = press(t, A2, TOUCH, 0.26); }
      else if (t < B2) {
        const p = seg(t, B0, B2 - B0);
        x = lerp(midX, end.x, 1 - (1 - p) ** 1.9); a = way * Math.PI * (1 - (1 - p) ** 1.2); y = top2 + (g * (t - B1) ** 2) / 2;
      } else {
        let from = B2;
        for (const d of HOPS) { const w = 2 * fall(d); if (t < from + w) { const k = (t - from) / w; y = end.y - 4 * d * k * (1 - k); break; } from += w; }
        a = 0.075 * way * Math.sin((t - B2) / 42) * Math.exp(-(t - B2) / 120);
        give = press(t, B2, 90, 0.1) + press(t, B2 + 2 * fall(HOPS[0]), 80, 0.05);
      }
      return { x, y: y + half * give, a, sx: 1 + give * 0.55, sy: 1 - give };
    }
    return { burger, dent, REST };
  };
  let home = null;
  return {
    // not known until the throw, which is where the way home starts from
    get end() { return home ? home.REST + 650 : Infinity; },
    render(t) {
      ahead(t);
      if (!home && t >= THROW) home = plot();
      const REST = home ? home.REST : Infinity;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      for (const b of order) {
        let [x, y, a] = sample(b.track, 3, t), sx = 1, sy = 1, o = t >= b.t0 ? 1 : 0, clear = 1;
        if (b === menu && t >= THROW) {
          const m = home.burger(t);
          x = m.x; y = m.y; a = m.a; sx = m.sx; sy = m.sy;
          if (t > REST + 300) o = 0;
        } else if (b === dot && t > HOME) {
          // caught on the way past: carried by the throw, and drawn in
          const p = homeX(seg(t, HOME, 520)), q = settle(t - HOME - 40);
          x = lerp(x, R.dot.x, p); y = lerp(Math.max(y, -40), R.dot.y, q); sx = sy = lerp(1, R.dot.d / b.w, p);
          // the dot beside the name is a flat one: it leaves the glass behind
          clear = 1 - p;
          if (t > HOME + 900) o = 0;
        } else if (y < -b.reach - 4 && t > THROW) o = 0;
        if (o) draw(b, x, y, a, sx, sy, clear);
      }
      // the prompt: up from below, and then it moves with what is on it
      const up = settle((t - 30) * 0.95), dy = sample(floor.track, 1, t)[0] + (home ? home.dent(t) : 0);
      P.prompt.style.transform = `translateY(${px((1 - up) * 130)})`;
      plank.style.transform = P.prompt.style.transform;
      const flat = t > REST + 300;
      glass(flat);
      plank.style.opacity = flat ? 0 : 1;
      const bent = `M32 ${H - 48 + dy * bow(32)}Q${W / 2} ${H - 48 + dy * (2 - bow(32))} ${W - 32} ${H - 48 + dy * bow(W - 32)}`;
      for (const l of strokes) l.setAttribute('d', bent);
      for (const [el, x] of riders) el.style.transform = `translateY(${px(dy * bow(x))})`;
      P.menu.style.opacity = t > REST + 300 ? 1 : 0; P.dot.style.opacity = t > HOME + 900 ? 1 : 0;
      P.rise(P.name, t, THROW + 330); P.rise(P.sub, t, THROW + 400);
    },
  };
}

export const PHONE = [
  { title: 'Unfold', build: unfold },
  { title: 'Autocorrect', build: autocorrect },
  { title: 'Toss', build: toss },
];
// Lays one out on the stage, and gives back what draws it at a moment
// (render) and when it is over (end).
export const lay = (idea, stage) => idea.build(page(stage));
