// intro.js — a way into Home, before the entrance. A laptop has one:
//
//   Chorus   carets peel off the composer's and open into hello in eight
//            languages, each in lettering of its own, which lock into one
//            block; then they stream back into it (js/intro-chorus.js)
//
// Four more took turns with it, one at random to a visit, until Chorus was
// chosen to stand alone. They are resting here, not gone: a visitor never
// gets one, ?intro= still does, and a name added to LIVE, further down, is
// all it takes to bring one back.
//
//   Typed    a line typed in the middle of the page, a slip on "design"
//            caught and fixed, then a pointer in from the right edge that
//            selects it all and deletes it; the caret curves down home
//   Blocks   carets peel off the same way, and open blocks of nine pastels,
//            most with a drawing instead of a word; each block folds back
//            into its caret
//   Pills    pills of every colour say hello, then draw in to the caret
//   Hello    one line writes hello, and runs on under it to be the caret
//            (js/intro-hello.js)
//
// Every one ends exactly on the page as it is, and hands over to the site's
// own entrance (js/entrance.js): the name rising a line at a time, the menu
// square popping in, the dot after the name; the caret it has brought down
// is the composer's own, blinking from lit. They were worked out in
// explorations/landing-intros.html, and the numbers here are those.
//
// A phone has three, Unfold, Autocorrect and Toss, made for its own shape
// and for thumbs, and picked at random for each visit, so coming back is not
// the same film twice. They are in js/intro-phone.js, and are chosen and
// played from here.
//
// Only where they were made for: Home, opened fresh at the top (not a
// reload's restored conversation, nor a way back from a case study), on a
// laptop or desktop with a mouse, or a phone held upright, in the paper
// theme, and not under reduced motion. Anywhere else, a tablet or a phone on
// its side, the entrance plays as it always has. A click, a tap, a key
// or a window made wider or narrower cuts an intro short, and the entrance
// plays then. Scrolling does not: the page is held still while an intro
// plays, and a wheel, a trackpad or a scrolling key does nothing until it
// is over. (On a phone a swipe is a touch, so it cuts the intro short and
// scrolls the page.) ?intro=typed (or chorus, blocks, pills, hello) asks for
// one, and ?intro=off for none; ?intro=unfold (or autocorrect, toss) asks for
// one of the phone's, in any window as narrow as a phone.

import { playEntrance } from './entrance.js';
import { reduced } from './motion.js';
import { C, SITE, bezier, curve, clamp, h, seeded, seat } from './intro-kit.js';
import { chorus } from './intro-chorus.js';
import { hello } from './intro-hello.js';
import { PHONE, lay } from './intro-phone.js';

/* ---- the intro's own clock: everything it starts is pinned to one start
   time on the document's timeline, and anything drawn by hand reads the
   same time, so the two never drift apart ---- */
let stage = null, T0 = 0, live = [], draws = [], cues = [];
function A(el, frames, o = {}) {
  const a = el.animate(frames, { fill: 'both', duration: 600, ...o });
  // kept, always: a browser otherwise drops a finished animation that a
  // later one overrides, which breaks anything built on its end state
  a.persist();
  a.startTime = T0;
  live.push(a);
  return a;
}
const showAt = (el, t) => A(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: t });
const hideAt = (el, t) => A(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: t, fill: 'forwards' });
const draw = (fn) => draws.push(fn);
const cue = (t, fn) => cues.push({ t, fn });

// the site's entrance, from t0, with the caret left to the intro
function entrance(H, t0) {
  H.entrance = playEntrance({ caret: null, section: 'home', delay: Math.max(0, t0), intro: true });
}

// the washes each theme pours over the page
const WASH = { apricot: '#fde2c8', rose: '#fbe1ea', lilac: '#e9e6fb', sky: '#dfeef8', sage: '#dcece2' };

const EASE = { exit: 'cubic-bezier(0.4, 0, 1, 1)', rise: 'cubic-bezier(0.22, 1, 0.36, 1)', draw: 'cubic-bezier(0.4, 0, 0.2, 1)' };

// One more spring from the same equation, for the long moves across the
// window the site never has to make: critically damped, so a flight
// arrives and stops, and does not bounce off its landing.
function spring(k, c, m = 1) {
  let x = 0, v = 0, t = 0;
  const dt = 1 / 1000, xs = [0];
  while (t < 4) {
    const a = (-k * (x - 1) - c * v) / m;
    v += a * dt; x += v * dt; t += dt; xs.push(x);
    if (t > 0.05 && Math.abs(x - 1) < 0.001 && Math.abs(v) < 0.01) break;
  }
  const n = 48, pts = [];
  for (let i = 0; i <= n; i++) pts.push(xs[Math.round(i / n * (xs.length - 1))].toFixed(4));
  pts[n] = '1';
  return { easing: `linear(${pts.join(', ')})`, duration: Math.round(t * 1000) };
}
const GLIDE = spring(110, 21);

const rise = bezier(0.22, 1, 0.36, 1);
const rect = (el) => el.getBoundingClientRect();
const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const u = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 1;

// the text cursor in the icons' own drawing (Lucide's), in the page's
// ink, laid over a wider stroke of the paper so it reads on the selection
const IBEAM_PATH = 'M17 22h-1a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4h1M7 22h1a4 4 0 0 0 4-4v-1M7 2h1a4 4 0 0 1 4 4v1';
const IBEAM = `<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IBEAM_PATH}" stroke="#fafafa" stroke-width="4.6"/><path d="${IBEAM_PATH}" stroke="#444343" stroke-width="1.75"/></svg>`;

// A dot carried across the window on an arc: x on the glide spring, y on
// an ease that gets there sooner, so the path bows instead of cutting
// straight. Returns the two nested pieces so an idea can dress the dot.
function carrier(x, y, z = 20) {
  const ox = h('div', '', stage, { position: 'absolute', left: x + 'px', top: y + 'px', zIndex: z, willChange: 'transform' });
  const oy = h('div', '', ox, { willChange: 'transform' });
  return { ox, oy };
}
function arc({ ox, oy }, dx, dy, t) {
  A(ox, [{ translate: '0 0' }, { translate: `${dx}px 0` }], { ...GLIDE, delay: t });
  A(oy, [{ translate: '0 0' }, { translate: `0 ${dy}px` }], { duration: GLIDE.duration * 0.62, delay: t, easing: 'cubic-bezier(.3, 0, .1, 1)' });
  // where the eye takes it to have landed, and where it truly has
  return { seen: t + GLIDE.duration * 0.55, done: t + GLIDE.duration };
}


/* ---- typing, done the way an editor does it ----
   A script of keystrokes becomes characters that appear the instant
   their key lands and go the instant they are deleted, a selection in the
   site's own blue, and a caret that jumps to the end of the text with
   every key. Everything is laid out up front, so it scrubs like the rest. */

// widths of text at a size, read off the type itself
function measurer(F) {
  const m = h('span', 'intro-field', stage, { visibility: 'hidden', fontSize: F + 'px' });
  const cache = new Map();
  const f = (s) => {
    if (!cache.has(s)) { m.textContent = s; cache.set(s, rect(m).width); }
    return cache.get(s);
  };
  f.done = () => m.remove();
  return f;
}
// Lay a script ({t, op: 'ins' | 'del' | 'sel', ch}) into a field. Returns
// the keystroke times and where the caret stands after each one. A 'sel'
// with draw: false selects without painting, for a selection drawn by hand.
function typeTrack(field, meas, events) {
  let cur = [], selected = null;
  const chars = [], sels = [], keys = [], xs = [];
  const text = () => cur.map((c) => c.ch).join('');
  for (const e of events) {
    if (e.op === 'sel') { selected = { t0: e.t, w: meas(text()), draw: e.draw !== false }; continue; }
    keys.push(e.t);
    if (selected) {
      // a key pressed over a selection replaces all of it
      selected.t1 = e.t; sels.push(selected); selected = null;
      cur.forEach((c) => (c.t1 = e.t)); cur = [];
      if (e.op === 'del') { xs.push([e.t, 0]); continue; }
    }
    if (e.op === 'ins') { const c = { ch: e.ch, t0: e.t, x: meas(text()) }; cur.push(c); chars.push(c); }
    else { const c = cur.pop(); if (c) c.t1 = e.t; }
    xs.push([e.t, meas(text())]);
  }
  sels.filter((s) => s.draw).forEach((s) => {
    const r = h('div', 'intro-sel', field, { width: s.w + 'px' });
    showAt(r, s.t0); hideAt(r, s.t1);
  });
  chars.forEach((c) => {
    if (c.ch === ' ') return;
    const s = h('span', 'intro-ch', field, { left: c.x + 'px' }); s.textContent = c.ch;
    showAt(s, c.t0);
    if (c.t1 != null) hideAt(s, c.t1);
  });
  return { keys, xs };
}
// the caret jumping to each new end of the text, as a real one does
function caretSteps(caret, xs, T) {
  const frames = [{ translate: '0px 0', offset: 0, easing: 'steps(1, end)' }];
  for (const [t, x] of xs) frames.push({ translate: `${x}px 0`, offset: Math.min(1, t / T), easing: 'steps(1, end)' });
  frames.push({ translate: `${xs.length ? xs[xs.length - 1][1] : 0}px 0`, offset: 1 });
  A(caret, frames, { duration: T, easing: 'linear' });
}
// The caret's light, worked out moment by moment and sampled every 10ms:
// held solid while keys are landing and for 530ms after the last (the
// site's own rule, js/prompt.js), then blinking from lit; hidden while
// there is a selection. With `unison`, idle carets keep one shared beat.
// A hide can be soft at its ends ({ out, in }, in ms): the caret fading
// away into it and back out of it, rather than going in a frame.
function caretLight(caret, { show, keys = [], hides = [], solid = [], unison = null, until }) {
  const smooth = (p) => p * p * (3 - 2 * p);
  const o = (t) => {
    if (t < show) return 0;
    for (const [a, b, soft] of hides) if (t >= a && t < b) {
      if (soft && t < a + soft.out) return 1 - smooth((t - a) / soft.out);
      if (soft && t >= b - soft.in) return smooth((t - (b - soft.in)) / soft.in);
      return 0;
    }
    for (const [a, b] of solid) if (t >= a && t < b) return 1;
    let lk = show - 530;
    for (const k of keys) { if (k <= t) lk = k; else break; }
    let idle = t - (lk + 530);
    if (idle < 0) return 1;
    if (unison != null) { if (t < unison) return 1; idle = t - unison; }
    const p = (idle % 1060) / 1060;
    return p < 0.47 ? 1 : p < 0.53 ? 1 - (p - 0.47) / 0.06 : p < 0.94 ? 0 : (p - 0.94) / 0.06;
  };
  const step = 10, frames = [];
  for (let t = 0; t <= until + step; t += step) frames.push({ opacity: Math.round(o(t) * 1000) / 1000 });
  A(caret, frames, { duration: (frames.length - 1) * step, easing: 'linear' });
}


/* ---- drawings for the blocks ----
   Drawn in the icons' own hand: the page's ink, round ends and joins, and
   one stroke weight on the page whatever the size. Each knows how big it wants to be in
   its block, how long it takes to arrive, and how it moves once it is
   there. They come in on the pop spring, as the menu square does. */
const popIn = (el, t0) => A(el, [{ opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1 }], { ...SITE.pop, delay: t0 });
const ART = {
  // a hand, waving: two quick waves from the wrist, a rest, again
  wave: {
    takes: 700, vb: 24,
    size: (b) => { const d = Math.min(b.w, b.h) * 0.5; return { w: d, h: d }; },
    svg: `<svg viewBox="0 0 24 24"><g class="hand" style="transform-box: view-box; transform-origin: 12px 22px">
      <path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/>
      <path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/>
      <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></g>
      <g class="air"><path d="M21.6 1.2a4.5 4.5 0 0 1 2.2 2.6"/><path d="M23.4-1.4a8 8 0 0 1 3.4 4.4"/></g></svg>`,
    play(el, t0, q) {
      popIn(el, t0);
      const wave = [0, 16, -7, 15, -3, 0, 0];
      const at = [0, 0.11, 0.24, 0.37, 0.5, 0.62, 1];
      A(q('.hand'), wave.map((r, i) => ({ rotate: r + 'deg', offset: at[i], easing: 'ease-in-out' })), { duration: 1700, iterations: Infinity, delay: t0 + 120 });
      A(q('.air'), [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.46 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }], { duration: 1700, iterations: Infinity, delay: t0 + 120, easing: 'linear' });
    },
  },
  // the globe, turning: its meridians narrowing and widening as they go
  // round
  globe: {
    takes: 700, vb: 24,
    size: (b) => { const d = Math.min(b.w * 0.64, b.h * 0.5); return { w: d, h: d }; },
    svg: `<svg viewBox="-12 -12 24 24"><g style="transform-box: view-box; transform-origin: 0 0; rotate: -16deg">
      <circle r="10"/><path d="M-10 0H10M-8.66-5H8.66M-8.66 5H8.66"/>
      <ellipse class="m0" rx="10" ry="10"/><ellipse class="m1" rx="10" ry="10"/><ellipse class="m2" rx="10" ry="10"/></g></svg>`,
    play(el, t0, q) {
      popIn(el, t0);
      const P = 5200, n = 48;
      [0, 1, 2].forEach((m) => {
        const fr = [];
        // its width, not a squeeze, so the line keeps its weight as it turns
        for (let i = 0; i <= n; i++) fr.push({ rx: `${(10 * Math.abs(Math.cos((i / n) * Math.PI + (m * Math.PI) / 3))).toFixed(3)}px` });
        // a meridian turns through half a circle in the time the globe turns once
        A(q('.m' + m), fr, { duration: P / 2, iterations: Infinity, delay: t0, easing: 'linear' });
      });
    },
  },
  // the name's apricot dot, bouncing: a squash as it lands, a stretch as
  // it leaves, and its shadow tightening under it as it comes down
  bounce: {
    takes: 700, vb: 100,
    size: (b) => { const d = Math.min(b.w, b.h) * 0.62; return { w: d, h: d }; },
    svg: `<svg viewBox="0 0 100 100"><path d="M26 84H74"/>
      <ellipse class="shade" cx="50" cy="84" rx="13" ry="2.6" fill="#1e1e1e" fill-opacity=".14" stroke="none"/>
      <g class="ball"><circle class="body" cx="50" cy="73" r="11" fill="#fca263" stroke="none"/></g></svg>`,
    play(el, t0, q) {
      popIn(el, t0);
      const up = 'cubic-bezier(.2, .7, .4, 1)', down = 'cubic-bezier(.6, 0, .8, .3)', P = 880;
      A(q('.ball'), [
        { translate: '0 0', easing: up }, { translate: '0 -48px', offset: 0.5, easing: down }, { translate: '0 0' },
      ], { duration: P, iterations: Infinity, delay: t0 + 200 });
      A(q('.body'), [
        { scale: '1.2 0.8', easing: 'ease-out' }, { scale: '0.92 1.08', offset: 0.12, easing: 'ease-out' }, { scale: '1 1', offset: 0.3 },
        { scale: '1 1', offset: 0.82, easing: 'ease-in' }, { scale: '0.94 1.06', offset: 0.97 }, { scale: '1.2 0.8' },
      ], { duration: P, iterations: Infinity, delay: t0 + 200 });
      q('.body').style.transformOrigin = '50% 100%';
      A(q('.shade'), [
        { scale: '1.1 1', opacity: 1, easing: up }, { scale: '0.5 1', opacity: 0.45, offset: 0.5, easing: down }, { scale: '1.1 1', opacity: 1 },
      ], { duration: P, iterations: Infinity, delay: t0 + 200 });
    },
  },
  // "hi", written by hand in one stroke, the i dotted, and underlined
  hand: {
    takes: 1500, vb: 80,
    size: (b) => { const hh = Math.min(b.h * 0.74, b.w * 0.46); return { w: hh * 1.25, h: hh }; },
    svg: `<svg viewBox="0 0 80 64">
      <path class="ink" pathLength="1" d="M6 46C16 40 30 22 32 12C34 4 26 2 24 12C22 22 22 40 21 52C24 40 30 31 37 31C43 31 44 38 43 46C42 52 46 53 50 49C53 46 55 40 56 33C55 41 54 47 55 50C57 54 64 50 70 44"/>
      <circle class="tittle" cx="57.6" cy="22" r="2.4" fill="currentColor" stroke="none"/>
      <path class="under" pathLength="1" d="M12 60C30 56.5 52 56.5 74 52.5"/></svg>`,
    play(el, t0, q) {
      A(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: t0 });
      A(q('.ink'), [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 1050, delay: t0, easing: 'cubic-bezier(.4, 0, .3, 1)' });
      A(q('.tittle'), [{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1 }], { ...SITE.pop, delay: t0 + 1080 });
      A(q('.under'), [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 420, delay: t0 + 1180, easing: 'cubic-bezier(.3, 0, .2, 1)' });
    },
  },
  // a paper plane, thrown: it climbs, loops the loop, and sails off,
  // leaving a dotted trail behind it, then rides the air where it ends
  plane: {
    takes: 1500, vb: 200,
    size: (b) => { const w = Math.min(b.w * 0.8, b.h * 2.1); return { w, h: w * 0.4 }; },
    svg: `<svg viewBox="0 0 200 80">
      <defs><mask id="plane-trail" maskUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="120">
        <path class="reveal" pathLength="1" d="M8 64C40 64 62 52 86 42C114 30 128 10 113 7C97 4 92 32 112 41C136 52 160 36 184 26" stroke="#fff" stroke-width="12"/></mask></defs>
      <path class="route" mask="url(#plane-trail)" d="M8 64C40 64 62 52 86 42C114 30 128 10 113 7C97 4 92 32 112 41C136 52 160 36 184 26" stroke-dasharray="0.1 7" opacity=".55"/>
      <g class="plane"><g style="transform-box: view-box; transform-origin: 0 0; rotate: 45deg"><g style="transform-box: view-box; transform-origin: 0 0; scale: 0.95; translate: -12px -12px">
        <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" fill="#fafafa"/>
        <path d="m21.854 2.147-10.94 10.939"/></g></g></g></svg>`,
    play(el, t0, q) {
      A(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: t0 });
      // its place and heading along the route, read off the route itself
      const route = q('.route'), len = route.getTotalLength(), DUR = 1500, fly = bezier(0.45, 0, 0.35, 1);
      const at = (d) => route.getPointAtLength(Math.max(0, Math.min(len, d)));
      const fr = [];
      for (let i = 0; i <= 60; i++) {
        const d = fly(i / 60) * len, a = at(d), b = at(d + 1.5), c = at(d - 1.5);
        fr.push({ translate: `${a.x.toFixed(2)}px ${a.y.toFixed(2)}px`, rotate: `${(Math.atan2(b.y - c.y, b.x - c.x) * 180 / Math.PI).toFixed(2)}deg` });
      }
      const plane = q('.plane');
      plane.style.transformBox = 'view-box'; plane.style.transformOrigin = '0 0';
      A(plane, fr, { duration: DUR, delay: t0, easing: 'linear' });
      A(q('.reveal'), [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: DUR, delay: t0, easing: 'cubic-bezier(.45, 0, .35, 1)' });
      // and then riding the air: a slow rise and fall
      A(q('.plane > g'), [{ translate: '0 0' }, { translate: '0 -3px' }], { duration: 900, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out', delay: t0 + DUR });
    },
  },
  // π, as it is: a wheel one tick wide rolls along a ruler and its rim
  // peels off onto the line as it goes, so that when it has unrolled
  // completely the line it leaves is a little over three of its widths,
  // its end marked by the point on the rim it started from; and a π is
  // drawn in above the line, in the middle of the block.
  pi: {
    takes: 1800, vb: 100,
    size: (b) => { const d = Math.min(b.w * 0.9, b.h * 1.1); return { w: d, h: d }; },
    R: 12, X0: 13, Y: 62,
    get svg() {
      const { R, X0, Y } = this, D = 2 * R, C = 2 * Math.PI * R, end = X0 + C, c = 50;
      let ticks = '';
      for (let k = 0; k <= 3; k++) ticks += `<path class="t${k}" d="M${X0 + k * D} ${Y + 4}V${Y + 8}"/>`;
      return `<svg viewBox="0 0 100 100">
        <path class="base" pathLength="1" d="M4 ${Y}H96" opacity=".28"/>${ticks}
        <path class="laid" pathLength="1" d="M${X0} ${Y}H${end.toFixed(2)}"/>
        <path class="sym" pathLength="1" d="M${c - 11} 31.5C${c - 5} 30 ${c + 5} 30 ${c + 11} 30.8M${c - 4.8} 31.2C${c - 4.8} 38.5 ${c - 6} 43.5 ${c - 8.6} 47.5M${c + 4.4} 31V44C${c + 4.4} 47 ${c + 7} 47.8 ${c + 9.6} 45.8"/>
        <g class="wheel"><g class="spin"><path class="rim" pathLength="1" d="M0 ${R}A${R} ${R} 0 1 0 0 ${-R}A${R} ${R} 0 1 0 0 ${R}"/>
          <circle class="pt" cx="0" cy="${R}" r="2.6" fill="currentColor" stroke="none"/></g></g></svg>`;
    },
    play(el, t0, q, tile) {
      const { R, X0, Y } = this, C = 2 * Math.PI * R;
      A(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, delay: t0 });
      // the drawing sits on its caret, a little right of the block's middle;
      // the π is put in the block's middle exactly
      const mid = parseFloat(el.style.left), w = parseFloat(el.style.width);
      q('.sym').style.translate = `${((tile.x + tile.w / 2 - mid) * 100 / w).toFixed(3)}px 0`;
      const draw = (c, delay, duration) => A(q(c), [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration, delay, easing: EASE.draw });
      const pop = (c, delay) => A(q(c), [{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1 }], { ...SITE.pop, delay });
      // the ruler: its line, and a tick at every width of the wheel
      draw('.base', t0, 460);
      for (let k = 0; k <= 3; k++) pop('.t' + k, t0 + 140 + k * 60);
      // the wheel, set down at the start
      const wheel = q('.wheel'), spin = q('.spin');
      [wheel, spin].forEach((g) => { g.style.transformBox = 'view-box'; g.style.transformOrigin = '0 0'; });
      A(spin, [{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1 }], { ...SITE.pop, delay: t0 + 60 });
      // and rolled: as far along as it has turned, and its rim laid down
      // behind it, the part it has rolled over gone from the wheel
      const ROLL = 1300, at = t0 + 360, ease = bezier(0.45, 0, 0.3, 1), n = 90;
      const go = [], turn = [], rim = [], laid = [];
      for (let i = 0; i <= n; i++) {
        const f = ease(i / n);
        go.push({ translate: `${(X0 + f * C).toFixed(3)}px ${Y - R}px` });
        turn.push({ rotate: `${(f * 360).toFixed(2)}deg` });
        rim.push(f < 0.998 ? { strokeDasharray: `${(1 - f).toFixed(4)} ${f.toFixed(4)}`, strokeDashoffset: (-f).toFixed(4), opacity: 1 } : { strokeDasharray: '0 1', strokeDashoffset: -1, opacity: 0 });
        laid.push({ strokeDasharray: '1 1', strokeDashoffset: (1 - f).toFixed(4) });
      }
      A(wheel, go, { duration: ROLL, delay: at, easing: 'linear' });
      A(q('.rim'), rim, { duration: ROLL, delay: at, easing: 'linear' });
      A(q('.laid'), laid, { duration: ROLL, delay: at, easing: 'linear' });
      A(spin, turn, { duration: ROLL, delay: at, easing: 'linear' });
      // and what it comes to: a little past three
      draw('.sym', at + ROLL - 60, 520);
    },
  },
  // a dot grid, as a canvas has, that smiles: the grid comes up faint from
  // the middle outwards, seven of its dots swell into a face, ripples run
  // out through the rest of the grid, and the face winks
  face: {
    takes: 1100, vb: 100,
    size: (b) => { const d = Math.min(b.w, b.h) * 0.7; return { w: d, h: d }; },
    // eyes, then the smile from left to right
    shape: [[2, 2], [4, 2], [1, 4], [2, 5], [3, 5], [4, 5], [5, 4]],
    get svg() {
      let dots = '';
      for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) dots += `<circle class="c${c}-${r}" cx="${11 + c * 13}" cy="${11 + r * 13}" r="5.4"/>`;
      return `<svg viewBox="0 0 100 100"><g fill="currentColor" stroke="none">${dots}</g></svg>`;
    },
    play(el, t0, q) {
      A(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, delay: t0 });
      const face = new Map(this.shape.map(([c, r], i) => [`${c}-${r}`, i]));
      const faint = { scale: 0.3, opacity: 0.28 }, P = 2400, ripple = t0 + 1000;
      for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
        const d = q(`.c${c}-${r}`), far = Math.hypot(c - 3, r - 3.4);
        if (face.has(`${c}-${r}`)) {
          // a dot of the face swells up out of the grid
          A(d, [{ opacity: 0, scale: 0 }, { opacity: 1, scale: 1 }], { ...SITE.pop, delay: t0 + 360 + face.get(`${c}-${r}`) * 65 });
          continue;
        }
        // the grid, from the middle out; and the ripples through it
        A(d, [{ opacity: 0, scale: 0 }, faint], { duration: 460, delay: t0 + far * 50, easing: EASE.rise });
        A(d, [{ ...faint, easing: 'ease-out' }, { scale: 0.46, opacity: 0.48, offset: 0.1, easing: 'ease-in-out' }, { ...faint, offset: 0.3 }, faint], { duration: P, iterations: Infinity, delay: ripple + far * 85, easing: 'linear', fill: 'none' });
      }
      // the wink: the right eye closes to a line and opens again
      const blink = 'cubic-bezier(.4, 0, .2, 1)';
      A(q('.c4-2'), [
        { scale: '1 1' }, { scale: '1 1', offset: 0.3, easing: blink }, { scale: '1.3 0.18', offset: 0.36 },
        { scale: '1.3 0.18', offset: 0.4, easing: blink }, { scale: '1 1', offset: 0.48 }, { scale: '1 1' },
      ], { duration: P, iterations: Infinity, delay: t0 + 1250, easing: 'linear', fill: 'none' });
    },
  },
  // the pen tool, drawing a curve: its nib runs along the path, setting
  // down an anchor where it starts and another where it ends, and then
  // the two handles pull out of the anchors, as a curve does once it is
  // drawn. The pen steps off the last anchor and rests beside it.
  pen: {
    takes: 1500, vb: 100,
    size: (b) => { const d = Math.min(b.w, b.h) * 0.66; return { w: d, h: d }; },
    svg: `<svg viewBox="0 0 100 100">
      <path class="h0" pathLength="1" d="M14 66L34 24" opacity=".5"/><path class="h1" pathLength="1" d="M86 44L62 92" opacity=".5"/>
      <circle class="k0" cx="34" cy="24" r="2.6" fill="currentColor" stroke="none"/><circle class="k1" cx="62" cy="92" r="2.6" fill="currentColor" stroke="none"/>
      <path class="curve" pathLength="1" d="M14 66C34 24 62 92 86 44"/>
      <rect class="a0" x="10" y="62" width="8" height="8" fill="#fafafa"/><rect class="a1" x="82" y="40" width="8" height="8" fill="#fafafa"/>
      <g class="pen"><g class="lift"><g style="transform-box: view-box; transform-origin: 0 0; scale: 1.15; translate: -2.6px -2.6px">
        <path d="M15.707 21.293a1 1 0 0 1-1.414 0l-1.586-1.586a1 1 0 0 1 0-1.414l5.586-5.586a1 1 0 0 1 1.414 0l1.586 1.586a1 1 0 0 1 0 1.414z" fill="#fafafa"/>
        <path d="m18 13-1.375-6.874a1 1 0 0 0-.746-.776L3.235 2.028a1 1 0 0 0-1.207 1.207L5.35 15.879a1 1 0 0 0 .776.746L13 18" fill="#fafafa"/>
        <path d="m2.3 2.3 7.286 7.286"/><circle cx="11" cy="11" r="2"/></g></g></g></svg>`,
    play(el, t0, q) {
      A(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, delay: t0 });
      // the nib's place along the curve, read off the curve itself
      const curve = q('.curve'), len = curve.getTotalLength(), DUR = 1000, draw = bezier(0.45, 0, 0.35, 1);
      const fr = [];
      for (let i = 0; i <= 60; i++) {
        const a = curve.getPointAtLength(draw(i / 60) * len);
        fr.push({ translate: `${a.x.toFixed(2)}px ${a.y.toFixed(2)}px` });
      }
      const pen = q('.pen');
      pen.style.transformBox = 'view-box'; pen.style.transformOrigin = '0 0';
      A(pen, fr, { duration: DUR, delay: t0, easing: 'linear', fill: 'both' });
      A(curve, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: DUR, delay: t0, easing: 'cubic-bezier(.45, 0, .35, 1)', fill: 'backwards' });
      // an anchor set down where it starts, and one where it ends
      A(q('.a0'), [{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1 }], { ...SITE.pop, delay: t0 + 60 });
      A(q('.a1'), [{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1 }], { ...SITE.pop, delay: t0 + DUR - 20 });
      // the handles pull out of the anchors, their knobs last
      ['0', '1'].forEach((n, i) => {
        const at = t0 + DUR + 140 + i * 90;
        A(q('.h' + n), [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 360, delay: at, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'backwards' });
        A(q('.k' + n), [{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1 }], { ...SITE.pop, delay: at + 300 });
      });
      // the pen steps off the last anchor, and rests there, bobbing a little
      const lift = q('.lift');
      lift.style.transformBox = 'view-box'; lift.style.transformOrigin = '0 0';
      A(lift, [{ translate: '0 0' }, { translate: '7px 9px' }], { duration: 420, delay: t0 + DUR + 40, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'forwards' });
      A(q('.lift > g'), [{ translate: '-2.6px -2.6px' }, { translate: '-2.6px -5.2px' }], { duration: 900, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out', delay: t0 + DUR + 460 });
    },
  },
};

/* ---- the Hello family ---- */

// Carets that peel off the composer's caret, spread over the page, type a
// line each, hold blinking as one, erase it, and stream back home.
//   erase: 'hold'   backspace held down, the key repeat taking it back
//          'select' ⌘A, a flash of the site's blue, and one delete
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function carets(H, voices, { erase = 'hold', pace = [50, 60], seed = 3, stagger = 62 } = {}) {
  const W = innerWidth, Ht = innerHeight;
  const fs = parseFloat(getComputedStyle(H.composer).fontSize);
  const target = rect(H.caret);
  const rnd = seeded(seed);
  const SPLIT = 620;
  const vs = voices.map(([text, cx, cy, m, ink, tile, art]) => {
    // in a block, the word is kept to four fifths of the block's width
    let F = fs * m;
    if (tile && text) { const m0 = measurer(fs); F = Math.min(F, fs * tile.w * 0.8 / m0(text)); m0.done(); }
    const lineH = F * 1.1944, caretTop = F * 0.2676;
    const meas = measurer(F), w = meas(text);
    const L = Math.round(cx * W - w / 2), T = Math.round(cy * Ht - lineH / 2);
    return { text, F, lineH, caretTop, meas, L, T, tile, art, ink, d: Math.hypot(L - target.left, T + caretTop - target.top) };
  });
  // they peel off nearest first, and come home nearest first
  const order = [...vs].sort((a, b) => a.d - b.d);
  order.forEach((v, j) => { v.depart = SPLIT + j * 58; v.arrive = v.depart + GLIDE.duration * 0.55; });
  vs.forEach((v) => {
    v.ev = [];
    let t = v.arrive + 40 + rnd() * 150, prev = '';
    // a drawing takes the place of a word: it has its own time to arrive
    if (v.art) { v.typed = v.arrive + v.art.takes; return; }
    for (const ch of v.text) {
      t += pace[0] + rnd() * pace[1] + (prev === ' ' ? 20 + rnd() * 35 : 0);
      v.ev.push({ t, op: 'ins', ch }); prev = ch;
    }
    v.typed = t;
  });
  const quiet = Math.max(...vs.map((v) => v.typed)) + 140;
  const hold = quiet + 1060 + 120;
  order.forEach((v, j) => {
    let t = hold + j * stagger;
    v.hides = [];
    if (v.art) {
      // the drawing is drawn back into the caret, and the caret is there
      // again. It gives way to the drawing softly as the drawing comes,
      // and comes back softly as the drawing goes into it.
      v.gone = t;
      t += 300;
      v.hides.push([v.arrive + 40, t, { out: 320, in: 180 }]);
    } else if (erase === 'select') {
      v.ev.push({ t, op: 'sel' });
      const s0 = t;
      t += 280 + rnd() * 90;
      v.ev.push({ t, op: 'del' });
      v.hides.push([s0, t]);
    } else {
      v.ev.push({ t, op: 'del' });
      t += 230;
      for (let i = 1; i < [...v.text].length; i++) { t += 34; v.ev.push({ t, op: 'del' }); }
    }
    v.cleared = t;
    // A block folds into its caret: it starts closing as the last of its
    // word or drawing goes, and the caret sets off while it is still
    // closing, so the last of the block is drawn along after it.
    v.fold = v.tile ? t - (v.art ? 220 : 90) : null;
    v.back = v.tile ? v.fold + 420 : t + 130;
    v.home = v.back + GLIDE.duration;
  });
  const first = Math.min(...vs.map((v) => v.home)), last = Math.max(...vs.map((v) => v.home));

  vs.forEach((v) => {
    const car = carrier(v.L, v.T, 15);
    const field = h('div', 'intro-field', car.oy, {
      left: 0, top: 0, height: v.lineH + 'px', fontSize: v.F + 'px', color: v.ink, transformOrigin: `0px ${v.caretTop}px`,
    });
    const caret = h('span', 'intro-caret', field);
    const dx = target.left - v.L, dy = target.top - (v.T + v.caretTop), s = target.width / (v.F * 0.25);
    const path = 'cubic-bezier(.3, 0, .1, 1)';

    // out of the composer's caret, growing and taking its colour
    A(car.ox, [{ translate: `${dx}px 0` }, { translate: '0 0' }], { ...GLIDE, delay: v.depart });
    A(car.oy, [{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: GLIDE.duration * 0.62, delay: v.depart, easing: path });
    A(field, [{ scale: s }, { scale: 1 }], { ...SITE.settle, duration: GLIDE.duration * 0.7, delay: v.depart });
    // a block's caret goes out in its block's soft colour; a block with a
    // word to type takes the word's ink as it lands, so the caret it
    // types with is the colour of what it types
    A(caret, [{ background: C.ink }, { background: v.tile ? v.tile.bg : v.ink }], { duration: 220, delay: v.depart + 20, easing: 'ease-out' });
    if (v.tile && !v.art) A(caret, [{ background: v.tile.bg }, { background: v.ink }], { duration: 280, delay: v.arrive - 60, easing: 'ease-out', fill: 'forwards' });

    // A drawing, if the voice has one: centred on the caret, which gives
    // way to it as it comes, and takes it back into itself at the end.
    if (v.art) {
      const k = u(), size = v.art.size(v.tile, k);
      const el = h('div', 'intro-art', stage, {
        left: v.L + v.F * 0.125 + 'px', top: v.T + v.caretTop + v.F * 0.3523 + 'px',
        width: size.w + 'px', height: size.h + 'px', marginLeft: -size.w / 2 + 'px', marginTop: -size.h / 2 + 'px',
      });
      el.innerHTML = v.art.svg;
      // one stroke weight on the page, whatever the drawing's own units
      el.firstChild.style.strokeWidth = 3.2 * k * v.art.vb / size.w;
      // (its block too, for a drawing that places something by the block)
      v.art.play(el, v.arrive + 40, (c) => el.querySelector(c), v.tile);
      // and as it fades, the caret draws in a little, the drawing growing
      // out of it; it is its full size again by the time it is back
      A(caret, [{ scale: 1 }, { scale: 0.45 }], { duration: 320, delay: v.arrive + 40, easing: 'cubic-bezier(.4, 0, .6, 1)', fill: 'forwards' });
      A(caret, [{ scale: 0.45 }, { scale: 1 }], { duration: 180, delay: v.gone + 120, easing: 'cubic-bezier(.2, 0, .2, 1)', fill: 'forwards' });
      A(el, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.08 }], { duration: 300, easing: 'cubic-bezier(.55, 0, .8, .3)', delay: v.gone, fill: 'forwards' });
    }

    // the line, typed; and then erased back into the caret
    const { keys, xs } = typeTrack(field, v.meas, v.ev);
    v.meas.done();
    caretSteps(caret, xs, v.back);
    caretLight(caret, { show: 160, keys, hides: v.hides, solid: [[v.depart, v.arrive + 160], [v.tile ? v.fold : v.back - 40, Infinity]], unison: quiet, until: v.home });

    // and home, along the composer's line, giving its colour back
    A(car.ox, [{ translate: '0 0' }, { translate: `${dx}px 0` }], { ...GLIDE, delay: v.back, fill: 'forwards' });
    A(car.oy, [{ translate: '0 0' }, { translate: `0 ${dy}px` }], { duration: GLIDE.duration * 0.62, delay: v.back, easing: path, fill: 'forwards' });
    A(field, [{ scale: 1 }, { scale: s }], { ...SITE.out, duration: GLIDE.duration * 0.75, delay: v.back, fill: 'forwards' });
    // A block folds into a caret of its own colour taken deep: the caret
    // takes that shade as the block starts to close on it, and the block
    // deepens to it as it gets small, so the two are one colour when they
    // become one. It keeps its colour in flight and gives it back on the
    // final approach.
    const folded = v.tile && v.ink;
    if (v.tile) A(caret, [{ background: v.ink }, { background: folded }], { duration: 200, delay: v.fold, easing: 'ease-out', fill: 'forwards' });
    A(caret, [{ background: folded || v.ink }, { background: C.ink }], { duration: GLIDE.duration * 0.3, delay: v.back + GLIDE.duration * 0.4, easing: 'ease-in-out', fill: 'forwards' });
    hideAt(car.ox, v.home);

    // Its block of colour, if it has one: poured out of the caret as it
    // lands, the way the dot pours a colour over the page. At the end it
    // folds back into the caret. Its edges draw in on the caret, its
    // corners tighten to the caret's square, and its colour deepens to
    // the caret's as it gets smaller, so the colour seems to
    // gather into the caret rather than be wiped away. The block always
    // holds its caret: each edge closes in on the caret's matching edge,
    // and the caret sets off only once the block is nearly closed, so the
    // last soft edge of colour is carried with it and closes in flight.
    // Worked out every 10ms against where the caret really is, so the
    // two meet exactly and become one.
    if (v.tile) {
      const b = v.tile, k = u();
      const el = h('div', 'intro-block', stage, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px', background: b.bg, borderRadius: 22 * k + 'px' });
      const ox = v.L - b.x + v.F * 0.125, oy = v.T + v.caretTop + v.F * 0.35 - b.y;
      const R = Math.hypot(Math.max(ox, b.w - ox), Math.max(oy, b.h - oy)) + 2;
      A(el, [{ clipPath: `circle(0px at ${ox}px ${oy}px)` }, { clipPath: `circle(${R}px at ${ox}px ${oy}px)` }], { duration: 900, easing: EASE.rise, delay: v.arrive - 90 });

      const G = GLIDE.duration, gx = curve(GLIDE), gy = bezier(0.3, 0, 0.1, 1), gs = curve(SITE.out);
      const cw = v.F * 0.25, chh = v.F * 0.7046;
      const caretAt = (t) => {
        const d = t - v.back, sc = 1 + (s - 1) * gs(d / (0.75 * G));
        return { x: v.L + dx * gx(d / G), y: v.T + v.caretTop + dy * gy(d / (0.62 * G)), w: cw * sc, h: chh * sc };
      };
      const M = 660, fold = bezier(0.45, 0, 0.15, 1), deepen = bezier(0.6, 0, 0.4, 1);
      // the block's four edges, each as a distance out from the caret's own
      const rest = caretAt(v.fold);
      const gap = { l: rest.x - b.x, t: rest.y - b.y, r: b.x + b.w - (rest.x + rest.w), b: b.y + b.h - (rest.y + rest.h) };
      const c0 = hex(b.bg), c1 = hex(folded), r0 = 22 * k;
      const frames = [];
      for (let t = 0; t <= M; t += 10) {
        // the edges close in on the caret, wherever it is, so the block
        // always holds it, and is carried with it once it sets off
        const m = fold(t / M), c = caretAt(v.fold + t), o = 1 - m;
        const x = c.x - gap.l * o, y = c.y - gap.t * o;
        const w = c.w + (gap.l + gap.r) * o, hh = c.h + (gap.t + gap.b) * o;
        // the corners keep the block's shape until it is small, then square off
        const r = Math.min(r0 * Math.sqrt(Math.min(w / b.w, hh / b.h)), w / 2, hh / 2) * (1 - m * m);
        // the colour deepens only as the block gets small: by its size,
        // not its time
        const lin = Math.sqrt((w * hh) / (b.w * b.h));
        const q = deepen(clamp((0.42 - lin) / 0.38)), col = c0.map((x, i) => Math.round(x + (c1[i] - x) * q));
        frames.push({
          left: x.toFixed(2) + 'px', top: y.toFixed(2) + 'px', width: w.toFixed(2) + 'px', height: hh.toFixed(2) + 'px',
          borderRadius: r.toFixed(2) + 'px', background: `rgb(${col.join(' ')})`, clipPath: 'inset(0px)', zIndex: 13,
        });
      }
      A(el, frames, { duration: M, delay: v.fold, easing: 'linear', fill: 'forwards' });
      hideAt(el, v.fold + M);
    }
  });

  // the one caret: there again as the first copy lands, blinking once the last is in
  H.light(first, last);
  entrance(H, last - 700);
}


const IDEAS = [
  {
    title: 'Typed',
    play(H) {
      const W = innerWidth, Ht = innerHeight, k = u();
      const fs = parseFloat(getComputedStyle(H.composer).fontSize);
      const target = seat(H.caret);
      const msg = 'Hi, I’m Tigo. I design and build for people.';
      const m0 = measurer(fs);
      const w0 = m0(msg) + fs * 0.25;
      m0.done();
      // as big as the line allows, up to a little over twice the composer
      const F = Math.min(fs * 2.2, fs * (W - target.left * 2) / w0);
      const lineH = F * 1.1944, caretTop = F * 0.2676, caretW = F * 0.25;
      const meas = measurer(F);
      const full = meas(msg);
      // The line is set where it will finish, centred as a whole, and its
      // left edge never moves: the caret starts there and the words run
      // out to the right of it, as they do in any field you type into.
      const L = Math.round((W - full - caretW) / 2), T = Math.round(Ht * 0.47 - lineH / 2);
      const car = carrier(L, T, 15);
      const field = h('div', 'intro-field', car.oy, { left: 0, top: 0, height: lineH + 'px', fontSize: F + 'px', transformOrigin: `0px ${caretTop}px` });
      const sel = h('div', 'intro-sel', field, { width: 0, opacity: 0 });
      // the line is one run of real text, set whole at every key, so the
      // letters keep the type's own spacing and kerning and never collide
      const line = h('span', 'intro-w', field);
      const caret = h('span', 'intro-caret', field);

      // The keys land as they do under two hands. How long a letter takes
      // is a matter of where the last one was: quickest from one hand to
      // the other, slower along the same hand, slowest when one finger has
      // to do both. Each letter is there whole the moment its key goes
      // down, and the caret with it. Round that, the line is thought as
      // much as typed: his own name and the small words go down in one
      // run, a sentence takes a breath, and a new word is found first.
      const FINGERS = ['qaz', 'wsx', 'edc', 'rfvtgb', '', 'yhnujm', 'ik,', 'ol.', 'p’'];
      const finger = (c) => FINGERS.findIndex((f) => f.includes(c.toLowerCase()));
      const rnd = seeded(12);
      const ev = [];
      let t = 440, text = '';
      const key = (d, next) => { t += d; text = next; ev.push([t, text]); };
      const back = (d) => key(d, text.slice(0, -1));
      // a run of letters: the first after however long it took to come to,
      // the rest at the hands' own speed, times the pace of the word
      const run = (first, s, pace = 1) => [...s].forEach((c, i) => {
        const a = finger(s[i - 1] || ' '), b = finger(c);
        const reach = c === ' ' ? 50 : a === b ? 96 : (a < 4) === (b < 4) ? 70 : 53;
        key(i ? (reach + rnd() * 14 - 5) * pace : first, text + c);
      });
      run(0, 'Hi, ');
      run(206, 'I’m ', 1.1);
      run(142, 'Tigo. ', 0.95);
      run(320, 'I ');
      run(112, 'des');
      // Here the hands trip: the g is one hand's and the i the other's,
      // and the wrong one gets there first. The n is down as well before
      // it shows. It reads, a beat passes, and three deliberate taps take
      // it back before the word goes down again, a little more carefully.
      run(66, 'g'); run(36, 'i'); run(42, 'n');
      back(390); back(156); back(128);
      run(204, 'ign ', 1.15);
      run(68, 'and ', 0.92);
      run(124, 'build ');
      run(74, 'for ', 0.92);
      run(104, 'people', 1.04);
      // and the full stop, which is meant
      run(118, '.');
      const typed = t;

      // The line stands a moment while the hand goes to the mouse, and only
      // that long. The pointer comes in from the right edge of the page,
      // already moving, and slows to the end of the line; presses, and draws back across the whole line, the
      // selection taking each letter as the pointer passes its middle. Let
      // go, one delete, and the hand flicks the mouse away: the pointer
      // goes straight off the nearest side of the page. It is one size
      // throughout, as a pointer is; only where it is changes.
      const bounds = [0];
      { let s = ''; for (const c of msg) { s += c; bounds.push(meas(s)); } }
      const n = bounds.length - 1;
      const pz = lineH * 0.8;
      // it stops clear of the caret, and not on top of it
      const ex = L + full + caretW + pz * 0.28, ey = T + lineH * 0.5, sx = L - lineH * 0.22;
      // from just past the right edge, a little below the line
      const from = { x: W + pz, y: ey + lineH * 0.7 };
      // A reach is two movements, as a hand makes it: a quick one that
      // carries a touch past the mark, and a small one that settles on it.
      const past = { x: ex + 5 * k, y: ey + 3 * k };
      // the reach takes as long as its distance asks, as the way out does
      const REACH = Math.round(300 + Math.hypot(from.x - past.x, from.y - past.y) * 0.35);
      const tShow = typed + 230, tReach = tShow + REACH, tAt = tReach + 110, tPress = tAt + 50;
      const tLet = tPress + 520, tDel = tLet + 140, tOut = tDel + 30;
      // and away: off the left edge and a little up, out of the caret's
      // way, starting from rest and leaving at speed, in a time set by how far it has to go
      const off = { x: -pz, y: ey - lineH * 0.4 };
      const OUT = Math.round(240 + Math.hypot(sx - off.x, ey - off.y) * 0.45);
      const reachX = bezier(0.15, 0.45, 0.25, 1), reachY = bezier(0.3, 0.2, 0.2, 1), settle = bezier(0.3, 0, 0.3, 1);
      const dragE = bezier(0.45, 0, 0.3, 1), outX = bezier(0.55, 0, 0.85, 0.4), outY = bezier(0.4, 0, 0.7, 0.5);
      const pos = (t) => {
        if (t < tShow) return from;
        if (t < tReach) { const p = (t - tShow) / (tReach - tShow); return { x: from.x + (past.x - from.x) * reachX(p), y: from.y + (past.y - from.y) * reachY(p) }; }
        if (t < tAt) { const p = settle((t - tReach) / (tAt - tReach)); return { x: past.x + (ex - past.x) * p, y: past.y + (ey - past.y) * p }; }
        if (t < tPress) return { x: ex, y: ey };
        // a hand never drags quite level: a pixel or two of wander
        if (t < tLet) { const p = dragE((t - tPress) / (tLet - tPress)); return { x: ex + (sx - ex) * p, y: ey + Math.sin(p * Math.PI) * 1.5 * k }; }
        if (t < tOut) return { x: sx, y: ey };
        const p = Math.min(1, (t - tOut) / OUT);
        return { x: sx + (off.x - sx) * outX(p), y: ey + (off.y - ey) * outY(p) };
      };
      const nearest = (x) => {
        let b = 0;
        for (let i = 1; i <= n; i++) if (Math.abs(bounds[i] - (x - L)) < Math.abs(bounds[b] - (x - L))) b = i;
        return b;
      };
      const edge = (t) => (t >= tPress && t < tDel ? nearest(pos(t).x) : n);
      let tSel = tPress;
      while (edge(tSel) === n && tSel < tLet) tSel += 10;

      // the pointer is the design system's own text cursor, sized to the
      // line, in the page's ink with a keyline of paper round it
      const ptr = h('div', 'intro-beam', stage, { width: pz + 'px', height: pz + 'px', marginLeft: -pz / 2 + 'px', marginTop: -pz / 2 + 'px' });
      ptr.innerHTML = IBEAM;
      hideAt(ptr, tOut + OUT);

      // what is on the line, and how far along it the caret is, are one
      // answer to one question, so the two are never a frame apart
      const keyed = ev.map(([tt, x]) => [tt, x, meas(x)]);
      const at = (t) => {
        let now = [0, '', 0];
        if (t < tDel) for (const e of keyed) { if (e[0] <= t) now = e; else break; }
        return now;
      };
      draw((t) => {
        const [, s, x] = at(t);
        if (line.textContent !== s) line.textContent = s;
        caret.style.translate = `${x}px 0`;
        const p = pos(t);
        ptr.style.transform = `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px)`;
        const b = edge(t);
        sel.style.opacity = b < n ? 1 : 0;
        sel.style.left = bounds[b] + 'px';
        sel.style.width = bounds[n] - bounds[b] + 'px';
      });

      // one key, and the line is gone at once; the caret has the empty line to
      // itself for a beat, and goes
      const fly = tDel + 210;
      const keys = [...ev.map(([tt]) => tt), tDel];
      meas.done();
      caretLight(caret, { show: 120, keys, hides: [[tSel, tDel]], solid: [[fly - 200, Infinity]], until: fly + 900 });

      // Home, as one move: a single soft curve down to the composer,
      // bowing so it drops first and then runs along the line. The caret
      // gets smaller at the rate it travels, evenly in scale, so its size
      // never runs ahead of its place: slow to lift, quick across, and a
      // long, soft landing on the composer's caret.
      const FLY = 800;
      const S = { x: L, y: T + caretTop }, E = { x: target.left, y: target.top };
      const B = { x: S.x + (E.x - S.x) * 0.12, y: S.y + (E.y - S.y) * 0.9 };
      const sEnd = target.width / caretW, go = bezier(0.5, 0, 0.1, 1);
      const moves = [], sizes = [];
      for (let tt = 0; tt <= FLY; tt += 10) {
        const p = go(tt / FLY), a = 1 - p;
        const x = a * a * S.x + 2 * a * p * B.x + p * p * E.x, y = a * a * S.y + 2 * a * p * B.y + p * p * E.y;
        moves.push({ translate: `${(x - S.x).toFixed(2)}px ${(y - S.y).toFixed(2)}px` });
        sizes.push({ scale: Math.pow(sEnd, p).toFixed(5) });
      }
      A(car.ox, moves, { duration: FLY, delay: fly, easing: 'linear', fill: 'forwards' });
      A(field, sizes, { duration: FLY, delay: fly, easing: 'linear', fill: 'forwards' });
      const landed = fly + FLY;
      hideAt(car.ox, landed);
      H.light(landed, landed);
      // and the page comes in while the caret is settling, not after
      entrance(H, landed - 400);
    },
  },

  {
    title: 'Chorus',
    play(H) {
      const { show, first, last } = chorus(stage, H.caret);
      draw(show);
      H.light(first, last);
      entrance(H, last - 640);
    },
  },

  {
    title: 'Blocks',
    play(H) {
      // The page cut into blocks, the site's tile radius, its gutters at
      // the sides and the masthead's top, and the composer's line left
      // clear at the foot. Each block has a pastel of its own: nine hues
      // spaced evenly round the wheel, all at one lightness and one
      // softness (OKLCH 0.93, 0.036), apricot kept where the theme has it,
      // and the yellow a lemon cream of the menu square's (0.97, 0.045), as
      // a yellow as dark as the rest reads as mustard.
      // Its caret goes out in the soft colour and comes home in the deep
      // one beside it, which is also the ink of a word typed in it.
      const W = innerWidth, Ht = innerHeight, k = u();
      const gap = 12 * k, x0 = 44 * k, x1 = W - 44 * k, y0 = 20 * k, y1 = Ht - 122 * k;
      const cw = (x1 - x0 - 4 * gap) / 5, rh = (y1 - y0 - 2 * gap) / 3;
      const TONE = {
        apricot: ['#f9e4cf', '#f08a45'], lemon: ['#fcf7d4', '#d9b23a'], green: ['#d9efda', '#6db573'],
        aqua: ['#cef0eb', '#1db9ad'], sky: ['#d0edfb', '#37b0da'], periwinkle: ['#dde8ff', '#7e9fed'],
        lilac: ['#eee2fc', '#b48ddd'], pink: ['#fbdfed', '#d782b1'], coral: ['#ffdfdb', '#e3827a'],
      };
      const tile = (c, r, cs, rs, tone) => ({
        x: x0 + c * (cw + gap), y: y0 + r * (rh + gap), w: cs * cw + (cs - 1) * gap, h: rs * rh + (rs - 1) * gap, bg: TONE[tone][0], ink: TONE[tone][1],
      });
      // All but one of the blocks hold a drawing instead of a word: a hand
      // waving, a paper plane looping the loop, the globe turning, the pen
      // tool drawing a curve, the name's dot bouncing, a "hi" in longhand,
      // a wheel unrolling to π, and a dot grid that smiles. Only Hello is
      // typed.
      const layout = [
        ['Hello', 2.6, tile(1, 0, 2, 2, 'apricot')],
        ['', 1.5, tile(0, 0, 1, 1, 'sky'), ART.wave],
        ['', 1.6, tile(3, 0, 2, 1, 'lilac'), ART.plane],
        ['', 1.6, tile(0, 1, 1, 2, 'green'), ART.globe],
        ['', 1.5, tile(3, 1, 1, 1, 'pink'), ART.pen],
        ['', 1.4, tile(4, 1, 1, 1, 'aqua'), ART.bounce],
        ['', 1.4, tile(1, 2, 2, 1, 'lemon'), ART.hand],
        ['', 1.5, tile(3, 2, 1, 1, 'periwinkle'), ART.pi],
        ['', 1.5, tile(4, 2, 1, 1, 'coral'), ART.face],
      ];
      carets(H, layout.map(([text, m, b, art]) => [text, (b.x + b.w / 2) / W, (b.y + b.h / 2) / Ht, m, b.ink, b, art]), { seed: 5, stagger: 90 });
    },
  },

  {
    title: 'Pills',
    play(H) {
      const W = innerWidth, Ht = innerHeight, k = u();
      const fs = parseFloat(getComputedStyle(H.composer).fontSize);
      const target = rect(H.caret), tc = centre(target);
      const rows = [
        [['Hola', C.yellow], ['Bonjour', C.lavender], ['Ciao', C.pink]],
        [['Hello', C.apricot], ['Olá', C.blue], ['こんにちは', C.green], ['Hej', '#ffd67e']],
        [['안녕하세요', C.rose], ['Hallo', '#c9ffe2'], ['你好', C.sky]],
        [['Привет', C.lilac], ['Γεια σου', WASH.apricot]],
      ];
      // the menu's pills, a little larger: 68 tall for 36 type, 24 either side
      const pf = fs * 1.15, ph = pf * 68 / 36, pad = pf * 24 / 36, gap = 12 * k * 1.15;
      const meas = measurer(pf);
      const rnd = seeded(9);
      const mid = { x: W / 2, y: Ht * 0.47 };
      const blockH = rows.length * ph + (rows.length - 1) * gap;
      const pills = [];
      rows.forEach((row, r) => {
        const ws = row.map(([w]) => meas(w) + pad * 2);
        let x = mid.x - (ws.reduce((a, b) => a + b, 0) + gap * (row.length - 1)) / 2;
        const y = mid.y - blockH / 2 + r * (ph + gap) + ph / 2;
        row.forEach(([word, bg], i) => {
          pills.push({ word, bg, w: ws[i], cx: x + ws[i] / 2, cy: y, rot: (rnd() - 0.5) * 7 });
          x += ws[i] + gap;
        });
      });
      meas.done();

      const CONV = 2350;
      const order = [...pills].sort((a, b) => Math.hypot(a.cx - tc.x, a.cy - tc.y) - Math.hypot(b.cx - tc.x, b.cy - tc.y));
      const homes = [];
      order.forEach((p, j) => {
        const car = carrier(p.cx, p.cy, 15);
        const pill = h('div', 'intro-pill', car.oy, {
          width: p.w + 'px', height: ph + 'px', borderRadius: ph / 2 + 'px', background: p.bg, fontSize: pf + 'px', rotate: p.rot + 'deg',
        });
        const word = h('span', '', pill); word.textContent = p.word;

        // open from the middle outwards
        const appear = 180 + Math.hypot(p.cx - mid.x, p.cy - mid.y) * 0.9 + rnd() * 60;
        A(pill, [{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }], { ...SITE.pop, delay: appear });

        // and breathe, each to its own slow beat, until it is called
        const go = CONV + j * 72;
        const span = go - appear - 320, n = Math.max(1, Math.round(span / 1700));
        const a = 3.5 * k * (0.7 + rnd() * 0.6), sway = { easing: 'ease-in-out' };
        A(pill, [
          { transform: 'translateY(0px)', ...sway }, { transform: `translateY(${-a}px)`, ...sway },
          { transform: 'translateY(0px)', ...sway }, { transform: `translateY(${a}px)`, ...sway },
          { transform: 'translateY(0px)' },
        ], { duration: span / n, iterations: n, delay: appear + 320, easing: 'linear', fill: 'none' });

        // let the word go, draw in to the caret's shape, and stream home
        A(word, [{ opacity: 1, scale: 1, filter: 'blur(0px)' }, { opacity: 0, scale: 0.85, filter: 'blur(4px)' }], { duration: 170, easing: EASE.exit, delay: go, fill: 'forwards' });
        A(pill, [
          { width: p.w + 'px', height: ph + 'px', borderRadius: ph / 2 + 'px', rotate: p.rot + 'deg' },
          { width: target.width + 'px', height: target.height + 'px', borderRadius: '1px', rotate: '0deg' },
        ], { duration: 560, easing: 'cubic-bezier(.5, 0, .1, 1)', delay: go + 60, fill: 'forwards' });
        const at = arc(car, tc.x - p.cx, tc.y - p.cy, go + 130);
        A(pill, [{ background: p.bg }, { background: C.ink }], { duration: GLIDE.duration * 0.3, delay: go + 130 + GLIDE.duration * 0.38, easing: 'ease-in-out', fill: 'forwards' });
        hideAt(car.ox, at.done);
        homes.push(at.done);
      });

      const first = Math.min(...homes), last = Math.max(...homes);
      H.light(first, last);
      entrance(H, last - 700);
    },
  },

  {
    title: 'Hello',
    play(H) {
      const { show, home } = hello(stage, H.caret);
      draw(show);
      H.light(home, home);
      entrance(H, home - 580);
    },
  },

];


/* ---- which, and whether ---- */
const names = (ideas) => ideas.map((idea) => idea.title.toLowerCase());
const NAMES = names(IDEAS), PHONES = names(PHONE);
// The laptop's that a visitor may get. The rest of IDEAS only play when asked
// for by name; put a name here and it takes its turn again.
const LIVE = ['chorus'];
// as narrow as a phone, which is all one asked for by name needs; and a
// phone itself, held upright, with the room for a keyboard on its glass
const NARROW = '(max-width: 600px)';
const HELD = `${NARROW} and (min-height: 480px) and (orientation: portrait) and (hover: none) and (pointer: coarse)`;

// What became of this visit's intro, kept for the tab, so that when one does
// not play, sessionStorage['intro.why'] in the console says why.
function note(why) {
  try { sessionStorage.setItem('intro.why', why); } catch { /* private mode */ }
}

function choose() {
  const no = (why) => { note(why); return null; };
  const asked = new URLSearchParams(location.search).get('intro');
  if (asked === 'off') return no('asked for none');
  if (NAMES.includes(asked) || (PHONES.includes(asked) && matchMedia(NARROW).matches)) return asked;
  if (reduced()) return no('reduced motion');
  // a phone, or a laptop or desktop with a mouse, wide enough for the
  // desktop composer
  const phone = matchMedia(HELD).matches;
  if (!phone && !matchMedia('(min-width: 761px) and (hover: hover) and (pointer: fine)').matches) {
    return no(`neither a phone held upright nor a wide window with a mouse (${innerWidth}px wide)`);
  }
  // in the paper the intros are drawn on
  const theme = document.documentElement.dataset.theme;
  if (theme && theme !== 'paper') return no(`the ${theme} theme`);
  if (scrollY > 4) return no('the page was scrolled');
  // a visit, not a way back: not the back button, nor a link home from a case study
  const nav = performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'back_forward') return no('back or forward');
  try { if (nav?.type !== 'reload' && document.referrer && new URL(document.referrer).origin === location.origin) return no('came from another page of the site'); } catch { /* no referrer */ }
  // any of them, but not the one this browser saw last time, unless it is the
  // only one there is
  let last = null;
  try { last = localStorage.getItem('intro.last'); } catch { /* private mode */ }
  const all = phone ? PHONES : LIVE;
  const pool = all.length > 1 ? all.filter((n) => n !== last) : all;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  try { localStorage.setItem('intro.last', pick); } catch { /* private mode */ }
  return pick;
}

// Plays an intro if this visit gets one, and returns a promise that settles
// once the page has fully arrived; or null, and the caller plays the entrance.
export function startIntro({ caret, field }) {
  const name = choose();
  if (!name) return null;
  note(`${name}, playing`);

  stage = document.createElement('div');
  stage.className = 'intro';
  stage.setAttribute('aria-hidden', 'true');
  document.body.appendChild(stage);
  live = []; draws = []; cues = [];
  T0 = document.timeline.currentTime;

  // A phone's plays on paper laid over the whole page, which can be in place
  // underneath from the start, and is there when the paper is taken away.
  const phone = PHONES.includes(name);
  let film = null;
  if (phone) {
    stage.classList.add('is-sheet');
    film = lay(PHONE[PHONES.indexOf(name)], stage);
    draw(film.render);
    document.documentElement.classList.add('entered');
  }

  // The page's own caret is the one every laptop intro lands on. It is hidden
  // until then, and lit, then set blinking from lit, when the intro says.
  if (!phone) caret.style.visibility = 'hidden';
  const H = {
    caret, composer: field, entrance: null,
    light(first, last) {
      // a frame early, so there is never a frame with no caret at all: the
      // intro's own is still there on top of it, in the same place
      cue(first - 20, () => { caret.style.visibility = ''; caret.style.animation = 'none'; });
      // and once every intro caret has landed, they step aside, so nothing
      // of the intro sits over the page's caret while it blinks
      cue(last, () => {
        for (const c of stage.querySelectorAll('.intro-caret')) c.style.visibility = 'hidden';
        caret.style.animation = 'none'; void caret.offsetWidth; caret.style.animation = '';
      });
    },
  };
  if (!phone) IDEAS[NAMES.indexOf(name)].play(H);
  cues.sort((a, b) => a.t - b.t);
  const last = phone ? 0 : Math.max(...live.map((a) => a.effect.getComputedTiming().endTime).filter(Number.isFinite), ...cues.map((c) => c.t)) + 60;
  // (Toss only knows when it ends once it has got to the throw)
  const end = () => (phone ? film.end : last);

  return new Promise((resolve) => {
    let over = false, held = false, raf = 0;
    // asked for by name (?intro=), it is being looked at: a resized window
    // does not cut it short, and __intro.seek(ms) holds it at a moment
    const asked = new URLSearchParams(location.search).has('intro');
    // The page does not scroll while an intro plays: it is short, and every
    // one of them lands on the page as it is at the top. The page's own
    // scrollbar is hidden (css/base.css), so holding it shifts nothing. The
    // keys that would scroll it do nothing either, rather than cut it short.
    const root = document.documentElement;
    root.style.overflow = 'hidden';
    const SCROLL_KEYS = new Set([' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);
    const keyed = (e) => {
      if (SCROLL_KEYS.has(e.key)) { e.preventDefault(); return; }
      cut(e);
    };
    // A window made narrower or wider cuts the intro short, as its layout is
    // the window's width. One that only changes height does not: a browser
    // shows and hides bars of its own at the top as a page opens (the
    // bookmarks bar that only shows on a new tab, an extension's), and the
    // intro would never be seen. The composer it lands on sits at the foot
    // of the window, so the whole intro moves with the foot instead. A
    // phone's bars come and go over the page and leave its composer where it
    // is (css/base.css), so there nothing has to move.
    const W0 = innerWidth, H0 = innerHeight;
    const resized = () => {
      if (Math.abs(innerWidth - W0) > 1 && !asked) cut({ type: 'resize' });
      else if (!over && !phone) stage.style.translate = `0 ${innerHeight - H0}px`;
    };
    const stop = () => {
      over = true;
      cancelAnimationFrame(raf);
      removeEventListener('pointerdown', cut, true);
      removeEventListener('keydown', keyed, true);
      removeEventListener('resize', resized);
      root.style.overflow = '';
      for (const a of live) a.cancel();
      live = []; draws = []; cues = [];
      stage.remove();
    };
    const finish = () => {
      if (over) return;
      for (const c of cues) c.fn();
      stop();
      note(`played ${name}`);
      Promise.resolve(H.entrance).then(resolve);
    };
    // A tap that skips a phone's intro is spent on that: the menu may well be
    // under the finger, behind the paper, and must not open for it.
    const spend = (e) => {
      e.stopImmediatePropagation();
      const click = (c) => { c.preventDefault(); c.stopImmediatePropagation(); free(); };
      const free = () => {
        removeEventListener('click', click, true);
        removeEventListener('pointerdown', free, true);
      };
      addEventListener('click', click, true);
      // and only that tap: the next one is the page's
      setTimeout(() => addEventListener('pointerdown', free, true));
    };
    // cut short: the intro goes, and the page comes in as it always does
    const cut = (e) => {
      if (over) return;
      if (phone && e?.type === 'pointerdown') spend(e);
      note(`${name}, cut short by ${e?.type || 'something'}`);
      stop();
      H.entrance?.animations?.forEach((a) => a.cancel());
      caret.style.visibility = '';
      caret.style.animation = '';
      playEntrance({ caret, section: 'home' }).then(resolve);
    };
    addEventListener('pointerdown', cut, { capture: true, passive: true });
    addEventListener('keydown', keyed, { capture: true });
    addEventListener('resize', resized);
    if (asked) {
      window.__intro = {
        name, get end() { return end(); },
        seek(t) {
          held = true;
          for (const a of [...live, ...(H.entrance?.animations || [])]) { a.pause(); a.currentTime = t; }
          draws.forEach((d) => d(t));
          while (cues.length && cues[0].t <= t) cues.shift().fn();
          return end();
        },
      };
    }
    // A phone still has the rest of the page to load while its intro plays,
    // and may miss a frame or several. Its film waits when that happens and
    // goes on from where it was, so nothing in it is ever jumped over.
    let shown = 0, was = null;
    const clock = () => {
      const now = document.timeline.currentTime;
      if (!phone) return now - T0;
      shown += was === null ? 0 : Math.min(now - was, 50);
      was = now;
      return shown;
    };
    const tick = () => {
      if (over || held) return;
      const t = clock();
      draws.forEach((d) => d(t));
      while (cues.length && cues[0].t <= t) cues.shift().fn();
      if (t >= end()) finish();
      else raf = requestAnimationFrame(tick);
    };
    tick();
  });
}
