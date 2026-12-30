// vicino-results.js — Vicino's results: a polished card of words with four
// tabs, and the small glass in its upper right corner that lights it
// (css/vicino-results.css; the light itself is js/vicino-light.js).
//
// One number runs it: where the glass has been turned to, counted in sixths.
// At every whole number it is the same glass at rest, with its main beam
// pointing down into the card, and there is a tab for it. Between two of them
// that beam swings round and the next one comes in behind it, and the words
// change along the line it points down: what that has gone over is the next
// tab's, what it has not reached yet is still the last one's. The light is
// short and never gets as far as the words, only its line does. So the glass
// can be turned by hand, slowly, either way, and the words go with it.
//
// Each of the three products has one of the glass's three colours, and the
// main beam has the colour of the one being read. The fourth tab is all of
// them, and the light is let out in one spread.
//
// It is drawn only while something moves. At rest nothing runs.

import { reduced, onReducedChange } from './motion.js';
import { light } from './vicino-light.js';

const SIXTH = Math.PI / 3;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// where a colour is in the coating's run of them (js/vicino-light.js, ramp)
const TEAL = -60, VIOLET = 0, APRICOT = 60;
// for each tab: the main beam's colour, the one that goes straight on, the
// one off to the right, and whether it is all let out together
const LOOK = [[TEAL, VIOLET, APRICOT, 0], [VIOLET, APRICOT, TEAL, 0], [APRICOT, TEAL, VIOLET, 0], [TEAL, VIOLET, APRICOT, 1]];

// where an element is laid out on the page, whatever it has been moved by
const laid = (el) => { let x = 0, y = 0; for (let e = el; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return { x, y }; };
const rgb = (css) => (css.match(/[\d.]+/g) ?? [255, 255, 255]).slice(0, 3).map((v) => v / 255);

for (const root of document.querySelectorAll('[data-results]')) {
  const canvas = root.querySelector('.vr-light');
  const card = root.querySelector('.vr-plate');
  const spot = root.querySelector('.vr-spot');
  const glass = root.querySelector('.vr-glass');
  const list = root.querySelector('.vr-tabs');
  const tabs = [...list.querySelectorAll('[role=tab]')];
  const pages = [...root.querySelectorAll('.vr-page')];
  const many = tabs.length;
  const wrap = (n) => ((n % many) + many) % many;
  const lit = light(canvas);
  if (!lit) { canvas.hidden = true; root.classList.add('is-still'); }

  const words = document.createRange();

  let place = null;
  let at = 0, speed = 0, rest = 0;        // the glass, in sixths, and where it is going
  let fall = 1, out = 1, begun = 0;       // the light's first way in
  let chosen = -1, held = null, frame = 0, last = 0;

  // which tab each sixth is for. They follow one another as they stand, but
  // a tab asked for from further off is put next, so that the glass is only
  // ever turned by one
  let from = { at: 0, tab: 0 }, put = {};
  const tabAt = (k) => put[k] ?? wrap(from.tab + k - from.at);
  const settleOn = (k) => { from = { at: k, tab: tabAt(k) }; put = {}; };

  // ---- where everything is ----
  // The glass stands in the card's upper right corner. In a narrow lane it
  // stands over the card's top edge, and then the light is drawn from that
  // much higher up. (Measured by layout and not by where things look to be,
  // since the card rises into place.)
  const measure = () => {
    const w = card.offsetWidth, h = card.offsetHeight;
    if (!w) return false;
    const here = laid(root);
    const x = spot.offsetLeft, y = spot.offsetTop, r = spot.offsetWidth;
    const rise = Math.max(0, Math.ceil(r * 1.45 - y));
    root.style.setProperty('--rise', `${rise}px`);
    const dark = document.documentElement.dataset.theme === 'ink';
    place = {
      w, h: h + rise, dpr: Math.min(devicePixelRatio || 1, 2),
      x, y: y + rise, r, top: rise ? y + rise - r * 1.6 : 0,
      card: [0, rise, w, h], round: parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0,
      page: rgb(getComputedStyle(spot).backgroundColor),
      plate: rgb(getComputedStyle(card).backgroundColor), dark,
    };
    // The light stops short of the nearest words, on whichever tab they are;
    // and where the tabs are right under the glass, short of those.
    const eye = spot.getBoundingClientRect();
    let free = r * 4.6;
    for (const el of root.querySelectorAll('.vr-say, .vr-rows h3, .vr-rows p')) {
      words.selectNodeContents(el);
      for (const b of words.getClientRects()) free = Math.min(free, Math.hypot(Math.max(b.left - eye.left, eye.left - b.right, 0), Math.max(b.top - eye.top, eye.top - b.bottom, 0)) - r * 0.3);
    }
    const bar = list.getBoundingClientRect();
    place.ends = [Math.max(free, r * 1.5), bar.right > eye.left - free && bar.top > eye.top ? rise + laid(list).y - here.y : 1e5];
    for (const p of pages) {
      // the glass, as each page sees it
      const o = laid(p);
      p.style.setProperty('--gx', `${(x + here.x - o.x).toFixed(1)}px`);
      p.style.setProperty('--gy', `${(y + here.y - o.y).toFixed(1)}px`);
    }
    return true;
  };

  // ---- which tab it is ----
  const choose = (i) => {
    if (i === chosen) return;
    chosen = i;
    list.style.setProperty('--at', i);
    list.style.setProperty('--w', `${tabs[i].offsetWidth}px`);
    list.style.setProperty('--l', `${tabs[i].offsetLeft}px`);
    root.dataset.on = tabs[i].dataset.of;
    tabs.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    pages.forEach((p, k) => { p.inert = k !== i; });
  };

  const paint = () => {
    if (!place) return;
    const k = Math.floor(at + 1e-6), t = clamp(at - k);
    const a = tabAt(k), b = tabAt(k + 1);
    const A = LOOK[a], B = LOOK[b], go = 120 * t;
    // the beam that pointed into the card goes over to the right;
    // the right one goes on round and out; and one comes in from behind
    const strong = (deg) => smooth(158, 84, Math.abs(deg));
    const beams = [
      [-60 + go, mix(A[0], B[2], smooth(0.1, 0.9, t)), strong(-60 + go) * mix(1, 0.72, t)],
      [60 + go, A[2], strong(60 + go) * 0.72],
      [-180 + go, B[0], smooth(132, 74, Math.abs(-180 + go))],
    ];
    // (the spread's two ends are read off the first two: at rest they are
    // the left beam and the right)
    if (t > 0.5) { const [p, q, s] = beams; beams[0] = s; beams[1] = p; beams[2] = q; }
    const edge = smooth(0.29, 0.05, Math.min(t, 1 - t));
    lit?.draw({
      ...place, stir: 4 * t * (1 - t), turn: ((at % 6) + 6) % 6 * SIXTH, fall, out, beams,
      mid: [t < 0.5 ? A[1] : B[1], edge], whole: mix(A[3], B[3], smooth(0.2, 0.9, t)) * edge,
    });

    // the words: the line between one tab's and the next is the beam, but
    // for the two ends, where it starts and stops short of the card's corners
    const over = t > 0.001 && t < 0.999;
    const line = -60 + go - 46 * (1 - smooth(0, 0.36, t)) + 46 * smooth(0.64, 1, t);
    pages.forEach((p, i) => {
      const now = i === a && t < 0.999, next = i === b && t > 0.001;
      p.classList.toggle('is-on', now || next);
      p.classList.toggle('is-old', over && now);
      p.classList.toggle('is-new', over && next && !now);
      if (now || next) {
        p.style.setProperty('--cut', `${(180 - line).toFixed(2)}deg`);
      }
    });
    choose(t < 0.5 ? a : b);
  };

  // ---- moving ----
  const step = (now) => {
    frame = 0;
    const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016);
    last = now;
    let busy = false;
    if (begun) {
      const t = (now - begun) / 1000;
      fall = smooth(0.05, 0.42, t);
      out = 1 - (1 - clamp((t - 0.34) / 1.1)) ** 2.6;
      if (t > 1.5) { begun = 0; fall = 1; out = 1; }
      busy = true;
    }
    if (!held) {
      // a spring, taken in short steps so that it is the same one at any
      // screen's rate
      for (let left = dt; left > 0; left -= 1 / 240) {
        const s = Math.min(left, 1 / 240);
        speed += ((rest - at) * 62 - speed * 13.2) * s;
        at += speed * s;
      }
      if (Math.abs(rest - at) < 0.0005 && Math.abs(speed) < 0.005) {
        at = rest; speed = 0; settleOn(rest);
      } else busy = true;
    }
    paint();
    if (busy) wake(); else last = 0;
  };
  function wake() { if (!frame) frame = requestAnimationFrame(step); }

  const turnTo = (k) => {
    rest = k;
    if (reduced()) { at = k; speed = 0; settleOn(k); paint(); } else wake();
  };
  const go = (i) => {
    const here = Math.round(at);
    if (tabAt(here) === i) { turnTo(here); return; }
    settleOn(here);
    const by = i > from.tab ? 1 : -1;
    put[here + by] = i;
    turnTo(here + by);
  };

  // ---- the tabs ----
  tabs.forEach((b, i) => b.addEventListener('click', () => go(i)));
  list.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    const to = { ArrowRight: wrap(i + 1), ArrowLeft: wrap(i - 1), Home: 0, End: many - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
    tabs[to].focus();
  });

  // ---- the glass in the hand ----
  // It is too small to be taken round its middle, so it turns as a wheel
  // seen from above does: pushed to the left its front comes round to the
  // left, by one tab for about its own width (or a thumb's, if that is more). Tapped, it goes on by one, and
  // so it does for one quick swipe, however hard.
  glass.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    glass.setPointerCapture(e.pointerId);
    held = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, far: 0, t: e.timeStamp, v: 0, k: Math.round(at) };
    glass.classList.add('is-held');
    speed = 0;
  });
  glass.addEventListener('pointermove', (e) => {
    if (held?.id !== e.pointerId) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y;
    const by = -dx / Math.max(place.r * 1.9, 72);
    const dt = Math.max(1, e.timeStamp - held.t) / 1000;
    held.v += (by / dt - held.v) * Math.min(1, dt * 28);
    held.far += Math.hypot(dx, dy);
    held.x = e.clientX; held.y = e.clientY; held.t = e.timeStamp;
    at += by;
    wake();
  });
  const drop = (e) => {
    if (held?.id !== e.pointerId) return;
    const { far, at: when, v, t, k } = held;
    held = null;
    glass.classList.remove('is-held');
    if (e.type === 'pointerup' && far < 5 && e.timeStamp - when < 400) { turnTo(Math.round(rest) + 1); return; }
    speed = e.timeStamp - t > 80 ? 0 : Math.max(-9, Math.min(9, v));
    const to = Math.round(at + speed * 0.12);
    const quick = e.timeStamp - when < 450;
    turnTo(quick ? Math.max(k - 1, Math.min(k + 1, to)) : Math.abs(to - k) > 1 ? Math.round(at) : to);
  };
  glass.addEventListener('pointerup', drop);
  glass.addEventListener('pointercancel', drop);

  // ---- and it is switched on ----
  // The lamp is off until the glass is well in view, and then it is on for
  // good; with reduced motion it is on from the start. The words are there
  // all along.
  if (!reduced()) { fall = 0; out = 0; }
  const lay = () => { if (measure()) { const c = chosen; chosen = -1; paint(); if (c < 0) root.classList.add('is-set'); } };
  new ResizeObserver(lay).observe(card);
  document.fonts?.ready.then(lay);
  new MutationObserver(lay).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  onReducedChange((on) => { if (on) { begun = 0; fall = 1; out = 1; at = rest; speed = 0; settleOn(rest); paint(); } });
  lit?.back(paint);
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if (out < 1 && !begun) { begun = performance.now() + 260; wake(); }
  }, { rootMargin: '0px 0px -34% 0px' }).observe(glass);
}
