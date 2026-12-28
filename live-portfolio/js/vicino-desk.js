// vicino-desk.js — the Problem in Vicino's case study: one launch on one Mac,
// before Vicino and after (css/vicino-desk.css).
//
//   the tabs      before and after, on the monitor's top edge. They are the
//                 only way from one to the other, and they turn the screen
//                 and the note stuck to it over together. Pressing one plays
//                 its side from the start, the one that is on as well: before
//                 is worked through again, and after is put together again
//   the swell     an app pointed at in the Dock grows, its window comes right
//                 up. Nothing else on the desk answers to a pointer;
//                 on the board, a card does
//   the telling   seen for the first time, the job is worked through once: a
//                 hand goes from app to app with whatever it has to carry,
//                 each app opens as it is needed, and the pen names the
//                 hand-off. Pointing at the Dock puts it all out on the desk
//                 at once, and it is not told again until its tab is pressed
//
// Where things stand is written on them, in the page; this only says which
// of the two it is, and what is being pointed at.

import { reduced } from './motion.js';

const $ = (sel, on = document) => on.querySelector(sel);
const $$ = (sel, on = document) => [...on.querySelectorAll(sel)];

// ---- a pointer lying still ----
// When the page is scrolled under a pointer nobody is touching, the browser
// still reports it over whatever has slid in beneath it. That is nobody
// pointing at anything, and it would have a window up, and the telling cut
// short, for somebody who was only scrolling by. So after a scroll it counts
// for nothing until it has been moved a little from where it lay.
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
  const clip = $('[data-desk-clip]', root);
  const hand = $('[data-desk-hand]', root);
  const brief = $('[data-desk-brief]', root);
  const marks = $$('[data-pen]', root);
  const lines = $$('.vx-links [data-ends]', root);
  const apps = Object.fromEntries($$('[data-app]', root).map((a) => [a.dataset.app, a]));
  const icon = (id) => $(`[data-dock="${id}"]`, dock);
  const before = () => root.dataset.state === 'before';
  let seen = false;
  let touched = false;
  let telling = 0;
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
    if (to) mine();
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

  // ---- the tabs ----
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
  // the hour, what is left in the battery, and how many are waiting on Slack
  const hour = (at, power, unread) => {
    $('[data-desk-clock]', root).textContent = at;
    $('[data-desk-power]', root).textContent = `${power}%`;
    const cell = $('.is-battery', root);
    cell.style.setProperty('--left', power);
    cell.classList.toggle('is-fine', power > 20);
    $('[data-desk-unread]', root).textContent = unread;
  };

  // ---- the telling ----
  const pen = (id) => { for (const m of marks) if (m.dataset.pen === id) m.classList.remove('is-off'); };
  const open = (id) => {
    const a = apps[id];
    if (a.classList.contains('is-shut')) {
      a.classList.remove('is-shut');
      icon(id).classList.add('is-open');
      if (id !== 'slack') {
        $('img', icon(id)).animate({ translate: ['0 0', '0 -9px', '0 0', '0 -3px', '0 0'] }, { duration: 620, easing: 'ease-out' });
      }
    }
    if (id !== 'slack') forward(id);
  };
  const begin = () => {
    for (const [id, a] of Object.entries(apps)) {
      if (id === 'chatgpt') continue;
      a.classList.add('is-shut');
      if (id !== 'finder') icon(id).classList.remove('is-open');
    }
    for (const m of marks) m.classList.add('is-off');
    brief.classList.add('is-off');
    root.classList.add('is-telling');
    forward('chatgpt');
    hour('10:41', 34, 2);
  };
  // everything out on the desk, as it is when the telling is over
  const settle = () => {
    telling += 1;
    for (const a of Object.values(apps)) a.classList.remove('is-shut');
    for (const m of marks) m.classList.remove('is-off');
    brief.classList.remove('is-off', 'is-picked');
    for (const d of $$('[data-dock]', dock)) d.classList.add('is-open');
    root.classList.remove('is-telling');
    hand.style.opacity = '';
    hour('11:47', 11, 9);
    forward('finder');
  };
  function mine() {
    touched = true;
    if (root.classList.contains('is-telling')) settle();
  }

  // Where the hand goes is asked of the drawing itself, so the same telling
  // does for the wide desk and for the one on a phone. (from: a place in a
  // piece, as shares of its width and height)
  const place = ([sel, fx, fy]) => {
    const r = $(sel, stage).getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const k = s.width / stage.offsetWidth;
    return [(r.left - s.left + r.width * fx) / k, (r.top - s.top + r.height * fy) / k];
  };
  const tell = async () => {
    const run = ++telling;
    // It starts at a walk and ends in a hurry, as the night does (pace: the
    // share of its time a thing takes, going down a little with each app).
    let pace = 1;
    const wait = (ms) => new Promise((done, stop) => { setTimeout(() => (run === telling ? done() : stop(new Error('told no further'))), ms * pace); });
    // (told again, the hand is wherever the last one left it)
    for (const a of hand.getAnimations()) a.cancel();
    hand.classList.remove('is-full', 'has-words');
    let at = place(['.gp-code code', 0.03, 0.2]);
    hand.style.translate = `${at[0]}px ${at[1]}px`;
    hand.style.opacity = 1;
    // to a place, along a slight bow, as a wrist would; with something in it
    // or without
    const move = async (to, load, ms) => {
      const [x, y] = place(to);
      const far = Math.hypot(x - at[0], y - at[1]);
      const t = (ms ?? Math.min(500, 210 + far * 1.05)) * pace;
      const bow = Math.min(26, far * 0.12);
      const mx = (x + at[0]) / 2 + ((at[1] - y) / (far || 1)) * bow;
      const my = (y + at[1]) / 2 + ((x - at[0]) / (far || 1)) * bow;
      hand.classList.toggle('is-full', Boolean(load));
      hand.classList.toggle('has-words', Boolean(load) && load !== 'picture');
      if (load && load !== 'picture') $('em', hand).textContent = load;
      hand.animate({ translate: [`${at[0]}px ${at[1]}px`, `${mx}px ${my}px`, `${x}px ${y}px`] }, { duration: t, easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)', fill: 'forwards' });
      at = [x, y];
      await wait(t / pace);
      hand.classList.remove('is-full');
    };
    try {
      await wait(700);
      // the words, out of one and into the next
      brief.classList.remove('is-off');
      brief.classList.add('is-picked');
      await move(['.gp-code code', 0.62, 0.86], null, 420);
      await move(['.gp-code small', 0.5, 0.6], null, 260);
      open('midjourney');
      hour('10:44', 33, 2);
      pen('copy');
      await move(['.mj-ask', 0.24, 0.6], 'glass pyramid on a salt flat…');
      brief.classList.remove('is-picked');
      await wait(620);
      // the picture, down to the desk and up again, twice
      await move(['.mj-get', 0.4, 0.5]);
      pace *= 0.92;
      open('finder');
      hour('10:52', 30, 3);
      pen('download');
      await move(['.fd-list .is-on', 0.3, 0.6], 'picture');
      await wait(420);
      pace *= 0.92;
      open('photoshop');
      hour('11:08', 25, 4);
      pen('drag');
      await move(['.vx-shot.is-poster', 0.5, 0.75], 'picture');
      await wait(260);
      await move(['.fd-list .is-on', 0.8, 0.6]);
      pace *= 0.92;
      open('higgsfield');
      hour('11:24', 20, 5);
      pen('upload');
      await move(['.hf-ask img', 0.5, 0.5], 'picture');
      await wait(260);
      // the sounds, each by the same road
      pace *= 0.92;
      open('elevenlabs');
      hour('11:36', 17, 6);
      await move(['.el-foot > u', 0.5, 0.5]);
      open('finder');
      pen('voice');
      await move(['.fd-list li:nth-child(5)', 0.3, 0.6], 'ElevenLabs_2026-07-14…mp3');
      await wait(90);
      pace *= 0.92;
      open('suno');
      hour('11:42', 14, 7);
      await move(['.su-foot em', 0.5, 0.5]);
      open('finder');
      pen('song');
      await move(['.fd-list li:nth-child(6)', 0.3, 0.6], 'One Beam In (v2) (1).mp3');
      await wait(90);
      // and all of it into the last one
      pace *= 0.92;
      open('capcut');
      hour('11:46', 12, 8);
      pen('import');
      await move(['.cc-bin .is-in', 0.5, 0.4], '4 files');
      pace = 1;
      await wait(980);
      // it's done; and then somebody has one small thing
      open('slack');
      hour('11:47', 11, 9);
      await wait(1050);
      open('chatgpt');
      await move(['.gp-code u', 0.5, 0.6], null, 620);
      await wait(700);
      settle();
      // the other tab says it's there, once, and it is left to be pressed
      $('#vx-tab-after span', root).animate({ translate: ['0 0', '0 -0.34em', '0 0', '0 -0.1em', '0 0'] }, { duration: 1000, delay: 500, easing: 'ease-in-out' });
    } catch (e) { /* somebody has a hand on it: settle() has already put it right */ }
  };

  // ---- told again ----
  // Before starts over with the one app open. After goes back to the desk and
  // out of it again between two frames, so all that is seen of it is the
  // board being put together; the tabs, which have not moved, stay out of it.
  const again = (to) => {
    mine();
    if (reduced()) { go(to); return; }
    if (to === 'before') {
      root.classList.add('is-telling');
      go('before');
      peek(null);
      brief.classList.remove('is-picked');
      begin();
      tell();
      return;
    }
    if (before()) { go('after'); return; }
    near(null);
    root.classList.add('is-cut', 'is-again');
    root.dataset.state = 'before';
    root.getBoundingClientRect();
    root.classList.remove('is-cut');
    root.dataset.state = 'after';
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('is-again')));
  };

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
    mine();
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
  if (!reduced()) {
    begin();
    // the first time it is properly in view, once
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (!touched) tell();
    }, { threshold: 0.45 }).observe(screen);
  }
}
