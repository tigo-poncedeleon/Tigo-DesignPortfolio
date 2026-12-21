// thinking.js — what the answer's bubble holds while the answer is on its
// way: no word, a little drawing that moves, in the hand of the intro's
// blocks (archive/landing-intros/js/intro.js): the page's ink, round ends
// and joins, one stroke weight, and colour taken from the theme ring's dots
// and the name's
// apricot. There are two, and the answers take them in turn, so a long
// conversation is not the same film over and over.
//
//   dots     connecting the dots: a line steps through a canvas's dot grid
//            in a figure of eight, three dots at a time, each dot swelling
//            as the line reaches it and letting go as it leaves
//   blocks   a sliding puzzle of nine: an ink tile held in the middle and
//            a colour wheel round it, its tiles sliding one at a time into
//            the gap, so the wheel turns a tile at a time
//
// (A lightbulb lighting and three balls juggled were drawn beside them;
// Tigo kept these two.)
//
// thinker(kind) makes one, already moving, and stop() ends it. Under
// reduced motion each holds one still frame that says the same thing.
// The drawing is one line tall (css/home.css), and everything is drawn on a
// grid 24 units high, so a stroke of 1.6 is the icons' own weight beside
// the bubble's type.

const NS = 'http://www.w3.org/2000/svg';
const C = {
  apricot: '#fca263', rose: '#f7a6c0', lilac: '#aea9f7', sky: '#8dcff2',
  sage: '#8fd1a6', butter: '#ffd864', teal: '#86d4d0',
};

export const THINKERS = ['dots', 'blocks'];

// a value eased between two keyframes: the step a hand takes, quick away and
// soft to land
const STEP = 'cubic-bezier(0.55, 0, 0.25, 1)';
const smooth = (f) => f * f * (3 - 2 * f);
const clamp = (f) => Math.max(0, Math.min(1, f));

const KINDS = {
  dots: {
    vb: '0 0 40 24',
    S: 250, HOLD: 70, // one step, dot to dot, and the rest on a dot in it
    // the route, a figure of eight through the grid, each leg one unit long
    route: [[0, 1], [1, 0], [2, 1], [3, 0], [4, 1], [3, 2], [2, 1], [1, 2]],
    svg() {
      let g = '';
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
        g += `<circle class="d${c}-${r}" cx="${4 + 8 * c}" cy="${4 + 8 * r}" r="1.35"/>`;
      }
      const d = this.route.map(([c, r], i) => `${i ? 'L' : 'M'}${4 + 8 * c} ${4 + 8 * r}`).join('') + 'Z';
      return `<path class="route" d="${d}" pathLength="8" stroke-dasharray="2 6"/>
        <g fill="currentColor" stroke="none">${g}</g>`;
    },
    play(q, A) {
      const { S, HOLD, route } = this, P = 8 * S;
      // the line, two legs long, stepping one leg at a time, with a beat on
      // each dot: its head is on the k-th dot of the route after the k-th
      // step
      const fr = [];
      for (let k = 0; k < 8; k++) {
        fr.push({ strokeDashoffset: 2 - k, offset: k / 8 });
        fr.push({ strokeDashoffset: 2 - k, offset: (k * S + HOLD) / P, easing: STEP });
      }
      fr.push({ strokeDashoffset: -6, offset: 1 });
      A(q('.route'), fr, { duration: P });
      // every dot of the grid faint; a dot of the route swells as the head
      // reaches it, a little past its size and back, holds while the line
      // runs through it, and lets go as the tail leaves
      const visits = new Map();
      route.forEach(([c, r], k) => visits.set(`${c}-${r}`, [...(visits.get(`${c}-${r}`) || []), k]));
      const N = 96;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
        const dot = q(`.d${c}-${r}`);
        dot.style.transformBox = 'fill-box';
        dot.style.transformOrigin = 'center';
        const ks = visits.get(`${c}-${r}`);
        if (!ks) { dot.style.opacity = 0.26; continue; }
        const lit = [];
        for (let i = 0; i <= N; i++) {
          let L = 0, bump = 0;
          for (const k of ks) {
            const x = (((i / N) * 8 - k) % 8 + 8) % 8; // steps since the head reached it
            const y = x > 7.6 ? x - 8 : x;
            L = Math.max(L, y < 0 ? smooth(clamp((y + 0.4) / 0.4)) : y < 2 ? 1 : 1 - smooth(clamp((y - 2) / 0.55)));
            bump = Math.max(bump, Math.sin(Math.PI * clamp((y + 0.15) / 0.7)));
          }
          lit.push({ opacity: (0.26 + 0.74 * L).toFixed(3), scale: (1 + 0.62 * L + 0.32 * bump * L).toFixed(3) });
        }
        A(dot, lit, { duration: P, easing: 'linear' });
      }
    },
    still() { return 4 * this.S + 20; },
  },

  blocks: {
    vb: '0 0 24 24',
    M: 200, SLIDE: 150,
    ring: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]],
    // round the wheel from the gap: apricot, butter, sage, teal, sky,
    // lilac, rose
    colours: [C.apricot, C.butter, C.sage, C.teal, C.sky, C.lilac, C.rose],
    svg() {
      const at = (n) => 1 + 7.8 * n;
      const tiles = this.colours.map((f, i) => `<rect class="t${i}" width="6.4" height="6.4" rx="1.7" fill="${f}"/>`).join('');
      return `<g stroke="none"><rect x="${at(1)}" y="${at(1)}" width="6.4" height="6.4" rx="1.7" fill="currentColor"/>${tiles}</g>`;
    },
    play(q, A) {
      const { M, SLIDE, ring } = this, at = (n) => 1 + 7.8 * n;
      const xy = (cell) => `${at(ring[cell][0])}px ${at(ring[cell][1])}px`;
      // the gap starts at the top left; each move, the tile after it slides
      // back into it. Seven times round, every tile is home again.
      const cells = [-1, 0, 1, 2, 3, 4, 5, 6];
      const frames = this.colours.map((_, i) => [{ translate: xy(i + 1), offset: 0 }]);
      const MOVES = 56, P = MOVES * M;
      let gap = 0;
      for (let m = 0; m < MOVES; m++) {
        const from = (gap + 1) % 8, tile = cells[from];
        frames[tile].push({ translate: xy(from), offset: (m * M) / P, easing: STEP });
        frames[tile].push({ translate: xy(gap), offset: (m * M + SLIDE) / P });
        cells[gap] = tile; cells[from] = -1; gap = from;
      }
      frames.forEach((f, i) => {
        f.push({ translate: xy(i + 1), offset: 1 });
        const t = q('.t' + i);
        t.style.transformBox = 'view-box';
        t.style.translate = xy(i + 1);
        A(t, f, { duration: P });
      });
    },
    still() { return 0; },
  },

};

export function thinker(kind, { still = false } = {}) {
  const k = KINDS[kind] || KINDS.dots;
  const el = document.createElementNS(NS, 'svg');
  el.setAttribute('class', `thinker thinker-${kind}`);
  el.setAttribute('viewBox', k.vb);
  el.setAttribute('fill', 'none');
  el.setAttribute('stroke', 'currentColor');
  el.setAttribute('stroke-width', '1.6');
  el.setAttribute('stroke-linecap', 'round');
  el.setAttribute('stroke-linejoin', 'round');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = k.svg();
  const anims = [];
  const A = (target, frames, o) => {
    const a = target.animate(frames, { iterations: Infinity, fill: 'both', ...o });
    anims.push(a);
    return a;
  };
  k.play((s) => el.querySelector(s), A);
  if (still) for (const a of anims) { a.pause(); a.currentTime = k.still(); }
  return { el, stop: () => anims.forEach((a) => a.cancel()) };
}
