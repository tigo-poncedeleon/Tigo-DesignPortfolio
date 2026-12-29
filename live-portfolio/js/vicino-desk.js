// vicino-desk.js — the Problem in Vicino's case study: one launch on one Mac,
// before Vicino and after (css/vicino-desk.css).
//
//   the name      Problem and Solution, with a switch between them. It is the
//                 only way from one to the other, and it turns the screen
//                 and the note stuck to it over together. Solution pressed
//                 while it is up is put together again
//   the swell     an app pointed at in the Dock grows, its window comes right
//                 up. Nothing else on the desk answers to a pointer;
//                 on the board, a card does
//
// Where things stand is written on them, in the page; this only says which
// of the two it is, and what is being pointed at.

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

  // the clip is running in Higgsfield as it is on the board
  const roll = () => {
    if (reduced()) return;
    if (seen) clip.play().catch(() => {});
    else clip.pause();
  };

  // the window in front has its lights on, and its name is in the menu bar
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
    forward(to && to !== 'slack' ? to : 'finder');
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
    if (e.pointerType === 'touch' || lying || before()) return;
    near(e.target.closest('[data-app]')?.dataset.app ?? null);
  });
  stage.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') near(null); });

  // ---- the name ----
  const go = (to) => {
    if (root.dataset.state === to) return;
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
    forward('finder');
  };
  // ---- pressed ----
  // From one to the other everything goes to its other place. After, pressed
  // while it is up, goes back to the desk and out of it again between two
  // frames, so all that is seen of it is the board being put together.
  const again = (to) => {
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
    if (!finger) return;
    if (!before()) {
      const card = e.target.closest('[data-app]')?.dataset.app ?? null;
      near(card === nearest ? null : card);
      return;
    }
    const id = e.target.closest('[data-dock]')?.dataset.dock.replace('downloads', 'finder') ?? null;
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
