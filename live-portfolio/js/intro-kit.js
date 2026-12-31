// intro-kit.js — what the laptop's landing intros (js/intro.js) and the
// phone's (js/intro-phone.js) are both made with: the palette, the site's
// springs, and a few small tools.

export const C = {
  paper: '#fafafa', ink: '#444343', ink2: '#8a8989', night: '#1c1c1e',
  // the theme ring's dots: each wash taken a step deeper
  apricot: '#fca263', rose: '#f7a6c0', lilac: '#aea9f7', sky: '#8dcff2', sage: '#8fd1a6',
  // the menu's pastels
  yellow: '#fffec9', blue: '#c9f0ff', pink: '#ffc9c9', lavender: '#cdcbfd', green: '#c9fecb',
};

/* ---- the site's motion (css/tokens.css, js/motion.js), verbatim ---- */
export const SITE = {
  settle: { duration: 560, easing: 'linear(0, 0.0166, 0.0602, 0.1228, 0.1977, 0.2795, 0.3638, 0.4474, 0.5278, 0.6032, 0.6725, 0.735, 0.7905, 0.8388, 0.8802, 0.9152, 0.9442, 0.9678, 0.9866, 1.0011, 1.012, 1.0198, 1.0251, 1.0282, 1.0297, 1.0299, 1.0291, 1.0275, 1.0255, 1.0232, 1.0207, 1.0181, 1.0157, 1.0133, 1.0111, 1.0091, 1.0073, 1.0057, 1.0044, 1.0032, 1)' },
  out: { duration: 440, easing: 'linear(0, 0.033, 0.1101, 0.2077, 0.311, 0.4114, 0.504, 0.5867, 0.6586, 0.7202, 0.7721, 0.8154, 0.8512, 0.8805, 0.9044, 0.9238, 0.9394, 0.9519, 0.962, 0.97, 0.9764, 0.9814, 0.9854, 0.9886, 0.991, 0.993, 0.9945, 0.9957, 0.9967, 0.9974, 0.998, 0.9984, 1)' },
  pop: { duration: 560, easing: 'linear(0, 0.0262, 0.0951, 0.1935, 0.3095, 0.4333, 0.5569, 0.674, 0.7804, 0.8732, 0.9508, 1.013, 1.0601, 1.0933, 1.1141, 1.1244, 1.126, 1.121, 1.111, 1.0978, 1.0828, 1.0671, 1.0516, 1.0372, 1.0242, 1.013, 1.0038, 0.9965, 0.991, 0.9873, 0.9851, 0.9841, 0.9842, 0.985, 0.9864, 0.9882, 0.9901, 0.9921, 0.994, 0.9958, 1)' },
  snap: { duration: 380, easing: 'linear(0, 0.0404, 0.1363, 0.2585, 0.3873, 0.5105, 0.6211, 0.716, 0.7943, 0.8567, 0.905, 0.9411, 0.9672, 0.9854, 0.9974, 1.0049, 1.009, 1.0108, 1.0111, 1.0104, 1.0092, 1.0078, 1.0064, 1.0051, 1.0039, 1.0029, 1.0021, 1)' },
};

// a cubic-bezier as a function, for canvas work on the same curves
export function bezier(x1, y1, x2, y2) {
  const B = (t, a, b) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 22; i++) { t = (lo + hi) / 2; if (B(t, x1, x2) < x) lo = t; else hi = t; }
    return B(t, y1, y2);
  };
}
// one of the site's sampled springs, as a function of progress
export function curve({ easing }) {
  const ys = easing.slice(7, -1).split(',').map(Number);
  return (p) => {
    if (p >= 1) return 1;
    if (p <= 0) return 0;
    const f = p * (ys.length - 1), i = Math.floor(f);
    return ys[i] + (ys[i + 1] - ys[i]) * (f - i);
  };
}

export const clamp = (x) => Math.max(0, Math.min(1, x));

export function h(tag, cls, parent, css, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (css) Object.assign(e.style, css);
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}

// a small seeded random, so a human's rhythm comes out the same every time
export function seeded(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- for the two that are drawn by hand on one canvas, Chorus and Hello ---- */
export const lerp = (a, b, p) => a + (b - a) * p;
// how far along a stretch that starts at a and lasts d
export const seg = (t, a, d) => clamp((t - a) / d);
export const inOut = bezier(0.65, 0, 0.35, 1), soft = bezier(0.4, 0, 0.2, 1);
// the site's springs by the millisecond
const timed = (s) => { const f = curve(s); return (ms, d = s.duration) => f(ms / d); };
export const settle = timed(SITE.settle), popped = timed(SITE.pop);
export const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

// where a thing sits on the screen's own pixels, which is where the browser
// draws it: the page's caret takes over from one drawn here, on the spot
export function seat(el) {
  const r = el.getBoundingClientRect(), d = devicePixelRatio || 1;
  const [left, top, right, bottom] = [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v * d) / d);
  return { left, top, width: right - left, height: bottom - top };
}

export function sheet(stage) {
  const W = innerWidth, Ht = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  const cv = document.createElement('canvas');
  cv.className = 'intro-sheet';
  cv.style.width = W + 'px'; cv.style.height = Ht + 'px';
  cv.width = Math.round(W * dpr); cv.height = Math.round(Ht * dpr);
  stage.appendChild(cv);
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, W, Ht };
}
