// vicino-sheets.js — the sheet that closes a chapter, taken out of its holder
// (css/vicino-sheets.css).
//
// Pressed, the sheet is copied into a dialog where it stands, and the copy is
// what moves. It comes straight up out of the holder, and the moment its foot
// is clear of the front it goes on to the middle of the window, growing, with
// the rest of it running out below, while the page goes out of focus behind
// it. Put back (a press outside it, Escape or the close button) it goes the
// same way: over the holder, and down into it. The sheet in the page is
// hidden meanwhile, so there is only ever one. With reduced motion it fades.
//
// A dialog is over everything in the page, the front of the holder too, which
// the sheet has to be behind while any of it is still inside. So for that
// long there is a front in the dialog as well, over the sheet, exactly where
// the page's is.
//
// Nothing here is laid out or drawn again while it moves. The copy is drawn
// once, as large as it will be, and only its transform changes, so the words
// on it are one picture all the way and do not shiver. That is why it does
// not simply get taller: the lower part is slid out from behind the upper by
// one transform, and held still in the page by another, the opposite of it.

// It is not opened as a modal either, though that is what it is: a browser
// goes over the whole page to put it out of reach, and that was thirty
// milliseconds between the press and anything moving. It is shown in the same
// top layer, and the page is put out of reach once the sheet has landed.

import { reduced, animate, EASE } from './motion.js';

// what a line of words is broken into, as it stands
const lines = (el) => {
  const out = [];
  let top = null;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walk.nextNode()) {
    const text = walk.currentNode;
    for (const m of text.data.matchAll(/\S+/g)) {
      range.setStart(text, m.index);
      range.setEnd(text, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (top === null || r.top > top + r.height * 0.5) { out.push([]); top = r.top; }
      out.at(-1).push(m[0]);
    }
  }
  return out.map((words) => words.join(' '));
};
const SET = '.vs-line, .vs-points b, .vs-points li > span';

// ---- the way it goes ----
// On a spring, worked out here a step at a time and handed over whole, so the
// browser can play it without this. It is one spring from beginning to end,
// and only what it is pulled toward changes on the way: whatever speed the
// sheet comes out of the holder with is the speed it sets off to the middle
// with, and one put back half way turns round from the speed it had.
//
// x, y and s are where the sheet is and how large; r is how much of its lower
// part is still behind the upper.
const STEP = 1 / 240;
const NEAR = { x: 0.1, y: 0.1, s: 0.0002, r: 0.2 };
const still = (at) => ({ ...at, v: { x: 0, y: 0, s: 0, r: 0 } });
const play = (from, legs) => {
  const p = { ...from, v: { ...from.v } };
  const frames = [];
  const turns = [];
  const keep = () => frames.push({ ...p, v: { ...p.v } });
  keep();
  for (const { to, pull, until } of legs) {
    const there = until ?? (() => Object.keys(to).every((k) => Math.abs(to[k] - p[k]) < NEAR[k] && Math.abs(p.v[k]) < NEAR[k] * 60));
    for (let i = 1; i < 480 && !there(p); i++) {
      for (const k of Object.keys(to)) {
        p.v[k] += (pull * pull * (to[k] - p[k]) - 2 * pull * p.v[k]) * STEP;
        p[k] += p.v[k] * STEP;
      }
      if (i % 2 === 0) keep();
    }
    // (and exactly there at the end, or the words would be a little soft)
    if (!until) { Object.assign(p, still(to)); keep(); }
    turns.push(frames.length - 1);
  }
  return { frames, turns, time: (frames.length - 1) * STEP * 2000 };
};
// how hard it is pulled: out of the holder, open, shut, and down into it
const OUT = 16;
const OPEN = 18;
const SHUT = 24;
const IN = 21;

for (const place of document.querySelectorAll('[data-sheet]')) {
  const small = place.querySelector('.vs-sheet');
  const front = place.querySelector('.vs-front');
  const press = place.querySelector('.vs-open');
  let ready = null;
  let dialog = null;

  // The copy takes a moment to make, so it is made while the pointer is still
  // on its way, and the press has only to open it.
  const make = () => {
    const div = (name, ...inside) => { const el = document.createElement('div'); el.className = name; el.append(...inside); return el; };
    const el = document.createElement('dialog');
    el.className = 'cs-zoom vs-dialog';
    el.classList.add(...[...place.classList].filter((c) => /^is-(?!risen|up)/.test(c)));
    el.setAttribute('aria-label', front.querySelector('.vs-of').textContent);
    el.setAttribute('aria-modal', 'true');
    if (el.showPopover) el.popover = 'manual';
    const big = small.cloneNode(true);
    const was = small.querySelectorAll(SET);
    big.querySelectorAll(SET).forEach((words, i) => {
      words.classList.add('is-set');
      words.replaceChildren(...lines(was[i]).flatMap((l, n) => (n ? [document.createElement('br'), l] : [l])));
    });
    const more = big.querySelector('.vs-more');
    const cast = div('vs-cast');
    const under = div('vs-under', div('vs-cut', more));
    big.prepend(cast);
    big.append(under);
    const ground = div('vs-ground');
    const seat = div('vs-seat', big);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'cs-zoom-close';
    close.setAttribute('aria-label', 'Close');
    close.innerHTML = '<svg viewBox="-2 -2 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>';
    const copy = front.cloneNode(true);
    copy.inert = true;
    copy.setAttribute('aria-hidden', 'true');
    el.append(ground, seat, copy, close);
    return { el, big, more, cast, under, ground, seat, close, copy, wide: innerWidth };
  };
  const prepare = () => { if (!dialog && ready?.wide !== innerWidth) ready = make(); };
  for (const type of ['pointerenter', 'pointerdown', 'focus']) press.addEventListener(type, prepare);

  const lift = () => {
    if (dialog) return;
    prepare();
    const { el, big, more, cast, under, ground, seat, close, copy } = ready;
    ready = null;
    dialog = el;
    const from = small.getBoundingClientRect();
    const lip = front.getBoundingClientRect();
    const face = getComputedStyle(front);
    const unit = parseFloat(face.height) / parseFloat(face.getPropertyValue('--units'));
    copy.style.cssText = `--p: ${unit}px; left: ${lip.left}px; top: ${lip.top}px; width: ${lip.width}px`;
    document.body.append(dialog);
    if (dialog.showPopover) { dialog.showPopover(); close.focus({ preventScroll: true }); } else dialog.showModal();
    const kept = [];
    const keep = () => {
      if (!dialog?.popover || shutting) return;
      for (const other of document.body.children) if (other !== dialog && !other.inert) { other.inert = true; kept.push(other); }
    };

    // As large as the window will hold the whole of it, up to a size that is
    // still a page and not a poster; and never smaller than it lay, so where
    // the window is short it is read by scrolling.
    let full = 0;
    const whole = (n, of) => { const r = Math.ceil(n); return r + ((r ^ of) & 1); };
    const lay = () => {
      const narrow = innerWidth <= 1120;
      const room = innerWidth - (narrow ? 24 : 144);
      big.style.setProperty('--p', `${unit}px`);
      seat.style.width = `${from.width}px`;
      seat.style.height = '';
      const fits = (innerHeight - (narrow ? 104 : 66)) / big.offsetHeight;
      const k = Math.min(room / from.width, 1.34, Math.max(narrow ? 1.08 : 1, fits));
      big.style.setProperty('--p', `${unit * k}px`);
      // (in the middle to the pixel: between two, the words would be drawn
      // again once it stops)
      seat.style.width = `${whole(from.width * k, innerWidth)}px`;
      full = big.offsetHeight;
      seat.style.height = `${whole(full, innerHeight)}px`;
    };
    lay();
    addEventListener('resize', lay);

    // where things in the page are, said from the seat
    const home = () => {
      const b = seat.getBoundingClientRect();
      const r = small.getBoundingClientRect();
      const s = r.width / b.width;
      return { x: r.left - b.left, y: r.top - b.top, s, r: full - r.height / s };
    };
    const edge = () => front.getBoundingClientRect().top - seat.getBoundingClientRect().top;
    const foot = (p) => p.y + (full - p.r) * p.s;

    let run = null;
    let out = false;
    let shutting = false;
    // the frames, given to each thing that moves by them; in is when the front
    // of the holder is over the sheet, by frame
    const show = (film, over) => {
      const t = { duration: film.time, easing: 'linear', fill: 'both' };
      const all = [
        big.animate(film.frames.map(({ x, y, s }) => ({ transform: `translate(${x.toFixed(3)}px, ${y.toFixed(3)}px) scale(${s.toFixed(5)})` })), t),
        ...[under, cast].map((el) => el.animate(film.frames.map(({ r }) => ({ transform: `translateY(${(-r).toFixed(3)}px)` })), t)),
        more.animate(film.frames.map(({ r }) => ({ transform: `translateY(${r.toFixed(3)}px)` })), t),
        copy.animate(over(film.turns[0] / (film.frames.length - 1)), t),
      ];
      run = { film, all };
      return all[0].finished.then(() => true, () => false);
    };
    const now = () => {
      const { film, all } = run;
      const i = Math.round(((all[0].currentTime ?? film.time) / film.time) * (film.frames.length - 1));
      out = i >= film.turns[0];
      return film.frames[Math.min(i, film.frames.length - 1)];
    };
    const fade = (el, a, b, t, pseudoElement = null) => el.animate([{ opacity: a }, { opacity: b }], { easing: 'ease', fill: 'both', ...t, pseudoElement });

    place.classList.add('is-up');
    if (reduced()) {
      copy.remove();
      animate(dialog, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }).finished.then(keep, () => {});
    } else {
      const start = home();
      start.y += from.top - small.getBoundingClientRect().top;
      const top = edge();
      const inside = foot(start) - top;
      const film = play(still(start), [
        { to: { y: start.y - inside * 1.5 }, pull: OUT, until: (p) => foot(p) < top - 1 },
        { to: { x: 0, y: 0, s: 1, r: 0 }, pull: OPEN },
      ]);
      const turn = (film.turns[0] / (film.frames.length - 1)) * film.time;
      show(film, (at) => [{ opacity: 1 }, { opacity: 1, offset: at }, { opacity: 0, offset: at }, { opacity: 0 }]).then((landed) => { if (landed) keep(); });
      fade(ground, 0, 1, { duration: 260, delay: turn * 0.7 });
      // the shadow it has once it is up, and the line across it, which would
      // be seen in the dip of the front
      fade(cast, 0, 1, { duration: 260, delay: turn }, '::after');
      fade(more, 0, 1, { duration: 220, delay: turn }, '::before');
      close.animate([{ opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1 }], { duration: 220, delay: turn + 120, easing: EASE.rise, fill: 'both' });
    }

    const escape = (e) => { if (e.key === 'Escape') { e.preventDefault(); putBack(); } };
    const gone = () => {
      if (!dialog) return;
      removeEventListener('resize', lay);
      document.removeEventListener('keydown', escape);
      for (const other of kept) other.inert = false;
      place.classList.remove('is-up');
      dialog.remove();
      dialog = null;
      press.focus({ preventScroll: true });
    };
    const putBack = async () => {
      if (shutting) return;
      shutting = true;
      if (!run) {
        await animate(dialog, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished.catch(() => {});
      } else {
        // from wherever it has got to, and however far down it was read
        const at = now();
        const end = home();
        const top = edge();
        const r = front.getBoundingClientRect();
        copy.style.left = `${r.left}px`;
        copy.style.top = `${r.top}px`;
        const over = { ...end, y: end.y - (foot(end) - top) - 20 * unit };
        // over the holder first, shut to what it was, and then down into it;
        // or only down, if it was never out
        const film = play(at, out
          ? [{ to: over, pull: SHUT, until: (p) => foot(p) < top - 1 && Math.abs(p.s / end.s - 1) < 0.03 }, { to: end, pull: IN }]
          : [{ to: end, pull: IN }]);
        const seen = (el, pseudoElement) => getComputedStyle(el, pseudoElement).opacity;
        fade(ground, seen(ground), 0, { duration: 260 });
        fade(cast, seen(cast, '::after'), 0, { duration: 160 }, '::after');
        fade(close, seen(close), 0, { duration: 120 });
        fade(more, seen(more, '::before'), 0, { duration: 160 }, '::before');
        await show(film, (t) => (out ? [{ opacity: 0 }, { opacity: 0, offset: t }, { opacity: 1, offset: t }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 1 }]));
      }
      gone();
    };
    ground.addEventListener('click', putBack);
    dialog.addEventListener('click', (e) => { if (e.target === dialog) putBack(); });
    close.addEventListener('click', putBack);
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); putBack(); });
    dialog.addEventListener('close', gone);
    if (dialog.popover) document.addEventListener('keydown', escape);
  };
  press.addEventListener('click', lift);
}
