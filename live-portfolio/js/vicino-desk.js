// vicino-desk.js — the Problem in Vicino's case study: one launch on one Mac,
// before Vicino and after (css/vicino-desk.css).
//
//   the name      Problem and Solution, with a switch between them. It is the
//                 only way from one to the other, and it turns the screen
//                 and the note stuck to it over together. Solution pressed
//                 while it is up is put together again
//   the swell     an app pointed at in the Dock grows, its window comes right
//                 up. On the board, a card does when it is pointed at
//   the hand      any window can be picked up and put somewhere else, and any
//                 card, which takes its wires along. Each side stays as it
//                 was left, until its name is pressed while it is up
//
// Where things stand is written on them, in the page; this only says which
// of the two it is, what is being pointed at, and how far a thing has been
// moved from its place.

import { reduced } from './motion.js';

const $ = (sel, on = document) => on.querySelector(sel);
const $$ = (sel, on = document) => [...on.querySelectorAll(sel)];

// ---- a pointer lying still ----
// When the page is scrolled under a pointer nobody is touching, the browser
// still reports it over whatever has slid in beneath it. That is nobody
// pointing at anything, and it would have a window up for somebody who was
// only scrolling by. So after a scroll it counts for nothing until it has
// been moved a little from where it lay.
let lying = true;
let lay = null;
addEventListener('scroll', () => { lying = true; lay = null; }, { passive: true });
for (const type of ['pointerover', 'pointermove']) {
  addEventListener(type, (e) => {
    if (!lying || e.pointerType === 'touch') return;
    lay ??= [e.clientX, e.clientY];
    lying = Math.hypot(e.clientX - lay[0], e.clientY - lay[1]) < 4;
  }, { capture: true, passive: true });
}

// ---- the swell ----
// A row of icons grows under the pointer the way the Mac's own Dock does:
// the one under it most, its neighbours less and less. Each is moved along by
// exactly what has grown between it and the pointer, so they never run into
// one another, and the one pointed at stays where it is pointed at.
//   most    how many times its own size the nearest one gets
//   reach   how far to either side it is felt, in icons
//   icons   which of the row's icons are there to be pointed at just now
//   over    told which one that is, and when it is none
function swell(row, { most, reach, icons, over, plate, tip }) {
  let rest = [];
  let wide = 0;
  let felt = 0;
  // how much of it is wanted and how much there is (0 to 1), and the same for
  // where: both are eased towards, so a pointer that jumps does not
  let aim = 0;
  let much = 0;
  let to = 0;
  let at = 0;
  let frame = 0;
  let then = 0;
  let on = null;
  // the pointer is in the row itself, and nobody else has a say in it
  let under = false;
  const grown = (d) => (Math.abs(d) < felt ? ((most - 1) * (1 + Math.cos((Math.PI * d) / felt))) / 2 : 0);
  // everything that has grown between here and there, added up
  const moved = (d) => ((most - 1) / 2) * (Math.abs(d) < felt ? d + (felt / Math.PI) * Math.sin((Math.PI * d) / felt) : Math.sign(d) * felt);
  const measure = () => {
    rest = icons().filter((el) => el.offsetWidth > 6).map((el) => ({ el, mid: el.offsetLeft + el.offsetWidth / 2, half: el.offsetWidth / 2 }));
    wide = row.offsetWidth;
    felt = reach * (rest[0]?.half ?? 1) * 2;
  };
  const point = (i) => {
    if (i?.el === on) return;
    on?.classList.remove('is-lead');
    on = i?.el ?? null;
    on?.classList.add('is-lead');
    if (tip) {
      if (on) tip.textContent = on.dataset.name;
      tip.classList.toggle('is-on', Boolean(on));
    }
  };
  const paint = () => {
    for (const { el, mid } of rest) {
      const d = mid - at;
      el.style.setProperty('--slip', (moved(d) * much).toFixed(3));
      el.style.setProperty('--grow', (grown(d) * much).toFixed(4));
      if (tip && el === on) {
        tip.style.setProperty('--tip-x', (mid + moved(d) * much).toFixed(2));
        tip.style.setProperty('--tip-y', ((grown(d) * much * el.offsetHeight)).toFixed(2));
      }
    }
    if (plate) {
      plate.style.left = `${(moved(-at) * much).toFixed(2)}px`;
      plate.style.right = `${(-moved(wide - at) * much).toFixed(2)}px`;
    }
  };
  const draw = (now) => {
    const dt = Math.min(48, now - then);
    then = now;
    much += (aim - much) * (1 - Math.exp(-dt / (aim > much ? 78 : 105)));
    at += (to - at) * (1 - Math.exp(-dt / 40));
    const there = Math.abs(aim - much) < 0.0015 && Math.abs(to - at) < 0.04;
    if (there) { much = aim; at = to; }
    paint();
    frame = there ? 0 : requestAnimationFrame(draw);
  };
  const start = () => {
    if (reduced()) { much = aim; at = to; paint(); return; }
    if (!frame) { then = performance.now(); frame = requestAnimationFrame(draw); }
  };
  const near = (x, amount) => {
    to = x;
    if (much < 0.01) at = to;
    aim = reduced() ? 0 : amount;
    start();
  };
  const leave = () => {
    aim = 0;
    point(null);
    start();
  };
  const follow = (e) => {
    if (e.pointerType === 'touch' || lying) return;
    under = true;
    if (!rest.length || aim === 0) measure();
    const r = row.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * row.offsetWidth;
    const i = rest.find(({ mid, half }) => Math.abs(mid - x) <= half);
    // (which one it is before how big, so that its name is put over it)
    point(i);
    near(x, 1);
    over(i?.el ?? null);
  };
  row.addEventListener('pointerenter', follow);
  row.addEventListener('pointermove', follow);
  row.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    under = false;
    leave();
    over(null);
  });
  return {
    // as if it were pointed at: its window is
    lean(el, amount, named = false) {
      if (under) return;
      if (!el || !el.offsetWidth) { leave(); return; }
      if (!rest.length || aim === 0) measure();
      point(named ? rest.find((i) => i.el === el) : null);
      near(el.offsetLeft + el.offsetWidth / 2, amount);
    },
    // (sure: whatever the pointer is doing, since the row is about to change)
    leave(sure = false) { if (sure || !under) leave(); },
  };
}

// ---- a wire, from a card's handle to another's ----
// On the wide board it is Canvas's own curve: half the way across before it
// turns, and a loop when it has to go back on itself.
const curve = ([x1, y1], [x2, y2]) => {
  const way = x2 - x1;
  const pull = way >= 0 ? way / 2 : 6.25 * Math.sqrt(-way);
  return `M${x1} ${y1}C${x1 + pull} ${y1}, ${x2 - pull} ${y2}, ${x2} ${y2}`;
};
// On a phone the cards are one over another, and a wire goes round them in
// the gaps between: out, along the gap, and in from the other side.
const round = (points) => {
  const n = points.length - 1;
  let d = `M${points[0].join(' ')}`;
  for (let i = 1; i < n; i++) {
    const [px, py] = points[i - 1];
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    const a = Math.min(9, Math.hypot(x - px, y - py) / 2);
    const b = Math.min(9, Math.hypot(nx - x, ny - y) / 2);
    d += `L${x + Math.sign(px - x) * a} ${y + Math.sign(py - y) * a}Q${x} ${y} ${x + Math.sign(nx - x) * b} ${y + Math.sign(ny - y) * b}`;
  }
  return `${d}L${points[n].join(' ')}`;
};
const within = (low, n, high) => Math.min(high, Math.max(low, n));
const steps = (a, b, from, to, { run, lane, off }) => {
  const out = Math.min(392, a[0] + run);
  const into = Math.max(8, b[0] - lane);
  if (into >= out) { const x = (a[0] + b[0]) / 2; return round([a, [x, a[1]], [x, b[1]], b]); }
  const top = from.y + from.h;
  const y = to.y >= top ? within(Math.min(top + 5, (top + to.y) / 2), (top + to.y) / 2 + off, Math.max(to.y - 5, (top + to.y) / 2))
    : to.y + to.h <= from.y ? (to.y + to.h + from.y) / 2
      : Math.max(top, to.y + to.h) + 12;
  return round([a, [out, a[1]], [out, y], [into, y], [into, b[1]], b]);
};

for (const root of $$('[data-desk]')) {
  const stage = $('.vx-stage', root);
  const screen = $('.vx-mac-screen', root);
  const dock = $('[data-desk-dock]', root);
  const tabs = $$('[data-desk-to]', root);
  const flip = $('[data-desk-flip]', root);
  const clip = $('[data-desk-clip]', root);
  const lines = $$('.vx-links [data-ends]', root);
  const apps = Object.fromEntries($$('[data-app]', root).map((a) => [a.dataset.app, a]));
  const icon = (id) => $(`[data-dock="${id}"]`, dock);
  const before = () => root.dataset.state === 'before';
  let seen = false;
  let turn = 0;
  // the one in front when nothing is up from the Dock
  let first = 'finder';
  let held = null;

  // the clip is running in Higgsfield as it is on the board
  const roll = () => {
    if (reduced()) return;
    if (seen) clip.play().catch(() => {});
    else clip.pause();
  };

  // the window in front throws more of a shadow, and its name is in the menu
  // bar
  const forward = (id) => {
    for (const a of Object.values(apps)) a.classList.toggle('is-front', a === apps[id]);
    $('[data-desk-front]', root).textContent = before() ? apps[id].dataset.name : 'Vicino';
  };

  // ---- an app pointed at ----
  // In the Dock, its window comes right up and the rest of the desk goes dim
  // behind it. (Which came last is on top, while the one before it is still
  // going back down.)
  let peeked = null;
  let nearest = null;
  let soon = 0;
  let wanted = null;
  const lift = (id) => apps[id].style.setProperty('--turn', (turn = (turn % 40) + 1));
  const stay = () => { clearTimeout(soon); soon = 0; };
  const peek = (id) => {
    stay();
    const to = before() && apps[id] ? id : null;
    if (to === peeked) return;
    if (peeked) apps[peeked].classList.remove('is-peeked');
    peeked = to;
    root.classList.toggle('is-peeking', Boolean(to));
    if (to) { lift(to); apps[to].classList.add('is-peeked'); }
    forward(to && to !== 'slack' ? to : first);
  };
  // It has to be meant: a pointer only crossing the Dock gets nothing up.
  // Once one is up the next is quicker, so that running along the row brings
  // them up one after another.
  const peekSoon = (id) => {
    if (soon && id === wanted) return;
    stay();
    wanted = id;
    soon = setTimeout(() => peek(id), id ? (peeked ? 40 : 110) : 120);
  };
  const shelf = swell(dock, {
    most: 1.95,
    reach: 2.6,
    icons: () => $$(':scope > [data-dock]', dock),
    plate: $('.vx-dock-plate', dock),
    tip: $('[data-desk-tip]', dock),
    over: (el) => peekSoon(el && (el.dataset.dock === 'downloads' ? 'finder' : el.dataset.dock)),
  });
  // On the board, a card comes up a little and what it is wired to stays lit
  // with it. On the desk nothing does.
  const near = (id) => {
    if (id === nearest) return;
    if (nearest) apps[nearest].classList.remove('is-near');
    nearest = id;
    if (id) { lift(id); apps[id].classList.add('is-near'); }
    root.classList.toggle('is-tracing', Boolean(id));
    for (const l of lines) l.classList.toggle('is-far', Boolean(id) && !l.dataset.ends.split(' ').includes(id));
  };
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || lying || held || before()) return;
    near(e.target.closest('[data-app]')?.dataset.app ?? null);
  });
  stage.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') near(null); });

  // ---- the name ----
  const go = (to) => {
    if (root.dataset.state === to) return;
    drop();
    peek(null);
    near(null);
    shelf.leave(true);
    root.dataset.state = to;
    for (const t of tabs) {
      const on = t.dataset.deskTo === to;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    }
    screen.setAttribute('aria-labelledby', `vx-tab-${to}`);
    for (const p of $$('[data-desk-tell]', root)) p.hidden = p.dataset.deskTell !== to;
    forward(first);
  };

  // ---- the hand ----
  // Where a thing stands is two numbers for each side and each drawing of the
  // screen: b on the desk and a on the board, with a t before it on a phone.
  const tall = () => stage.offsetWidth < 500;
  const side = () => (tall() ? 't' : '') + (before() ? 'b' : 'a');
  const moved = {};
  const far = (s, id) => moved[s + id] ?? [0, 0];
  const read = (el, name) => parseFloat(el.style.getPropertyValue(`--${name}`));
  const box = (s, id) => {
    const el = apps[id];
    const [dx, dy] = far(s, id);
    return { x: read(el, `${s}-x`) + dx, y: read(el, `${s}-y`) + dy, w: read(el, `${s}-w`), h: read(el, `${s}-h`) };
  };
  // A window stops where it meets the edge of the screen, or the menu bar:
  // none of it is ever cut off. A card stays on the board, clear of the rail
  // and the bars.
  const limits = (s, { w, h }) => ({
    b: [0, 744 - w, 17, 520 - h], tb: [0, 400 - w, 17, 800 - h],
    a: [64, 723 - w, 46, 432 - h], ta: [13, 387 - w, 46, 708 - h],
  }[s]);

  // the ends of every wire, from how it is drawn in the page, and on a phone
  // the way it takes round the cards
  const wires = lines.map((el) => {
    const n = el.getAttribute('d').match(/-?[\d.]+/g).map(Number);
    const [from, to] = el.dataset.ends.split(' ');
    const wire = { el, from, to, a: n.slice(0, 2), b: n.slice(-2), s: el.closest('.is-portrait') ? 'ta' : 'a', drawn: el.getAttribute('d') };
    if (wire.s === 'ta') {
      const f = box('ta', from);
      wire.way = { run: n[4] - n[0], lane: wire.b[0] - n[16], off: n[11] - (f.y + f.h + box('ta', to).y) / 2 };
    }
    return wire;
  });
  const rewire = (s, id) => {
    for (const { el, from, to, a, b, s: on, way } of wires) {
      if (on !== s || (from !== id && to !== id)) continue;
      const [ax, ay] = far(s, from);
      const [bx, by] = far(s, to);
      const ends = [[a[0] + ax, a[1] + ay], [b[0] + bx, b[1] + by]];
      el.setAttribute('d', way ? steps(...ends, box(s, from), box(s, to), way) : curve(...ends));
    }
  };
  const put = (s, id) => {
    const [dx, dy] = far(s, id);
    apps[id].style.setProperty(`--${s}-dx`, dx.toFixed(3));
    apps[id].style.setProperty(`--${s}-dy`, dy.toFixed(3));
  };

  // whatever was touched last is on top, on each side for itself
  const drawn = (z) => Object.keys(apps).filter((id) => id !== 'slack').sort((a, b) => read(apps[a], z) - read(apps[b], z));
  const pile = {};
  const raise = (id) => {
    if (id === 'slack') return;
    const s = side();
    const order = (pile[s] ??= s.endsWith('a') ? [] : drawn(`${s}-z`));
    if (order.at(-1) === id) return;
    if (order.includes(id)) order.splice(order.indexOf(id), 1);
    order.push(id);
    order.forEach((o, i) => apps[o].style.setProperty(before() ? '--lift' : '--a-lift', 4 + i));
  };
  // everything back where it was, on the side that is up
  const tidy = () => {
    drop();
    const s = side();
    delete pile[s];
    if (before()) { forward(first = 'finder'); light(null); }
    for (const id of Object.keys(apps)) {
      delete moved[s + id];
      put(s, id);
      apps[id].style.removeProperty(before() ? '--lift' : '--a-lift');
    }
    for (const w of wires) if (w.s === s) w.el.setAttribute('d', w.drawn);
  };
  // its three buttons are in colour from when it is pressed until another is
  const light = (id) => { for (const a of Object.values(apps)) a.classList.toggle('is-lit', a === apps[id]); };
  const front = (id) => {
    raise(id);
    if (before() && id !== 'slack') { first = id; forward(id); light(id); }
  };

  // A mouse has it as soon as it is pressed. A finger is scrolling the page
  // unless it goes sideways, or has stayed where it is for a moment.
  let after = 0;
  const pick = () => {
    const { id, el } = held;
    clearTimeout(held.wait);
    held.up = true;
    // from where it is seen to be: it may still be on its way there
    const at = getComputedStyle(el).translate;
    const [x, y = 0] = at.split(' ').map(parseFloat);
    el.style.translate = at;
    Object.assign(held, { s: side(), x, y, k: stage.getBoundingClientRect().width / stage.offsetWidth });
    try { el.setPointerCapture(held.pointer); } catch { /* it has let go already */ }
    front(id);
    if (!before()) near(id);
    el.classList.add('is-held');
    root.classList.add('is-moving');
  };
  const carry = () => {
    after = 0;
    if (!held?.up) return;
    const { id, el, s, k } = held;
    const [left, right, top, bottom] = limits(s, box(s, id));
    // (by whole pixels of the display, so that what is written on it is not
    // drawn between them)
    const dot = k * devicePixelRatio;
    const whole = (n) => Math.round((n / k) * dot) / dot;
    const x = within(left, held.x + whole(held.dx), right);
    const y = within(top, held.y + whole(held.dy), bottom);
    moved[s + id] = [x - read(el, `${s}-x`), y - read(el, `${s}-y`)];
    el.style.translate = `${x}px ${y}px`;
    if (!before()) rewire(s, id);
  };
  const drop = () => {
    if (!held) return;
    const { id, el, s, up, pointer, finger: touch } = held;
    clearTimeout(held.wait);
    if (up) {
      // (the sides can be switched from the keyboard while the hand is down)
      if (el.hasPointerCapture(pointer)) el.releasePointerCapture(pointer);
      if (after) { cancelAnimationFrame(after); carry(); }
      put(s, id);
      el.style.translate = '';
      root.classList.remove('is-moving');
      if (touch) near(null);
    }
    el.classList.remove('is-held');
    held = null;
  };
  let dragged = false;
  stage.addEventListener('pointerdown', (e) => {
    dragged = false;
    const el = e.target.closest('[data-app]');
    if (!el || held || peeked || e.button || !e.isPrimary) return;
    const touch = e.pointerType === 'touch';
    held = { id: el.dataset.app, el, pointer: e.pointerId, finger: touch, from: [e.clientX, e.clientY], dx: 0, dy: 0, up: false };
    if (touch) held.wait = setTimeout(pick, 240);
    else pick();
  });
  addEventListener('pointermove', (e) => {
    if (!held || e.pointerId !== held.pointer) return;
    held.dx = e.clientX - held.from[0];
    held.dy = e.clientY - held.from[1];
    // (a hand is never quite still when it presses)
    if (!dragged && Math.hypot(held.dx, held.dy) < (held.finger ? 7 : 3)) return;
    if (!held.up && Math.abs(held.dy) > Math.abs(held.dx)) { drop(); return; }
    if (!held.up) pick();
    dragged = true;
    after ||= requestAnimationFrame(carry);
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { if (held && e.pointerId === held.pointer) drop(); });
  // (the page would scroll under a window that is being held, a long press
  // would open a menu on it, and a picture in it would be dragged out)
  stage.addEventListener('touchmove', (e) => { if (held?.up && e.cancelable) e.preventDefault(); }, { passive: false });
  stage.addEventListener('contextmenu', (e) => { if (held?.finger) e.preventDefault(); });
  stage.addEventListener('dragstart', (e) => e.preventDefault());

  // ---- pressed ----
  // From one to the other everything goes to its other place. Pressed while
  // it is up, a side is put back as it was drawn: the windows go home, and
  // the board goes back to the desk and out of it again between two frames,
  // so all that is seen of it is the board being put together.
  const again = (to) => {
    if (root.dataset.state === to) tidy();
    if (to === 'before' || reduced()) { go(to); return; }
    if (before()) { go('after'); return; }
    near(null);
    root.classList.add('is-cut');
    root.dataset.state = 'before';
    root.getBoundingClientRect();
    root.classList.remove('is-cut');
    root.dataset.state = 'after';
  };

  flip.addEventListener('click', () => {
    flip.classList.add('is-pressed');
    again(before() ? 'after' : 'before');
  });
  flip.addEventListener('pointerleave', () => flip.classList.remove('is-pressed'));
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => again(t.dataset.deskTo));
    t.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const next = e.key === 'Home' ? tabs[0] : e.key === 'End' ? tabs.at(-1) : tabs[(i + 1) % tabs.length];
      next.focus();
      next.click();
    });
  });

  // A finger has no pointing to do it with, so there a tap in the Dock is what
  // brings an app right up, and another anywhere puts it back.
  let finger = false;
  stage.addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; });
  stage.addEventListener('click', (e) => {
    if (!finger || dragged) return;
    if (!before()) {
      const card = e.target.closest('[data-app]')?.dataset.app ?? null;
      near(card === nearest ? null : card);
      return;
    }
    const id = e.target.closest('[data-dock]')?.dataset.dock.replace('downloads', 'finder') ?? null;
    const app = e.target.closest('[data-app]')?.dataset.app;
    if (app && !peeked) front(app);
    peek(id === peeked ? null : id);
    if (peeked) shelf.lean(icon(peeked), 0.7, true);
    else shelf.leave();
  });

  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    root.classList.toggle('is-running', seen && !reduced());
    roll();
  }, { threshold: 0.2 }).observe(screen);
  // (the desk is all there from the first. It was worked through an app at a
  // time once, by a hand that carried each piece to the next, and it was
  // something to wait for before there was anything to read)
  //
  // The first time it is properly in view, the switch leans the other way,
  // once, and is left to be pressed.
  if (!reduced()) {
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (!before()) return;
      const knob = flip.firstElementChild;
      const lean = (share) => `${(knob.offsetWidth * share).toFixed(1)}px 0`;
      knob.animate({ translate: ['0 0', lean(0.34), '0 0', lean(0.1), '0 0'] }, { duration: 900, delay: 900, easing: 'ease-in-out' });
    }, { threshold: 0.45 }).observe(screen);
  }
}
