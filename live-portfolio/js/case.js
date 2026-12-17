// case.js — a case study page: the menu, the entrance, the rail that
// follows the story, and the few things on the page that can be chosen.
//
//   the menu      the index's own (js/nav.js), its pages pointing back into
//                 index.html, with Work marked as the one you are in
//   the entrance  every piece marked data-rise rises into place the first
//                 time it comes into view, on the page's one entrance
//                 (js/motion.js rise), a beat apart, as on the index
//   steppers      [data-stepper]: a row of chips (or notes) and a stage;
//                 choosing one shows its panel, with the arrow keys walking
//                 the row. data-auto on a stepper walks it on its own every
//                 few seconds while it is in view, until a hand takes over;
//                 panels that hold a slot (data-slot) are a fan, the chosen
//                 one in front and the others either side behind it
//   live boards   .cs-live: a board that runs (canvas.html?parked), drawn at
//                 its own size in a frame and scaled down to its window; one
//                 that only names its board (data-live-board) is its still
//                 until the run wakes it
//   reading       the back button's ring fills as the page is read (--read)
//   the rail      every chapter, listed in the lane's left margin in its
//                 case's own dress, built from the chapters' own openers:
//                 the one being read marked, the ones before it done, and a
//                 runner (a hat, a spark, a drone) travelling to it
//   counting      a number marked data-odo rolls up to itself as an
//                 odometer does, once, the first time its piece rises into
//                 view
//   zoom          a picture marked data-zoom opens out to the window, the
//                 picture itself growing into it where the browser can
//   the theater   [data-theater]: a small film loops silent while in view;
//                 pressed, it opens out as a picture does, the whole film
//                 with its sound and controls, from where the loop had got
//   the light     a lit tile is lit again from wherever the pointer is
//   live docs     [data-live]: a window that is the real page, laid over its
//                 still once it is near and scaled down whole; a long one
//                 reads itself (data-live-scroll), one to use takes the
//                 pointer (data-live-use)
//   the run       [data-run]: wakes the hero's board and presses its Run
//   the way in    .cs-hero-go: the hero's work is a link to it, and a chip
//                 trails the pointer over it saying where it goes
//   the fan       [data-fan]: PantryPal's phones; one at the back, pressed,
//                 comes to the front
//   playback      [data-play]: plays its piece out once it is in view, and
//                 again from its replay button; a clip in it (video[data-clip])
//                 rolls once its card has filled, its scrubber on its clock
//   scale         [data-scale]: one slider shrinks the pictures in it together
//   try it        [data-try]: a window onto the working board, running as a
//                 picture, the whole of it a link to the board's own tab,
//                 its glass lit where the pointer is
//   the node map  [data-nodemap]: nodes wired by what they carry, a run
//                 travelling the wires while it is in view, and a node
//                 pointed at showing what feeds it and what it feeds
//   the orbit     [data-orbit]: Canvas's head, four models beside its name,
//                 each wired into the name's port for what it carries
//   what shipped  [data-shipped]: Vicino's results, its three chapters as nodes,
//                 each wired into the next as Canvas wires them
//   the colour    the one chosen on Home (js/theme.js), worn here too
//   the way back  to Home: a step back where Home is behind you, as you left
//                 it, and otherwise a link that opens it on the screen
//   the pantry    [data-foods]: PantryPal's question among the app's own food
//                 drawings, set out wherever one fits round it
//
// Nothing here moves the page: it scrolls the browser's own way.

import { initNav } from './nav.js';
import { rise, reduced, arrive, SPRING, u } from './motion.js';
import { followSaved } from './theme.js';

const root = document.documentElement;

// ---- the colour ----
// the one poured over the site from the dot beside the name on Home, worn
// here too (put on before the first paint by the head's script; this keeps
// the page up with it, and the browser's chrome)
followSaved();

// ---- the menu ----
// its row of pages opens beside the square if it clears the back button,
// the one thing on the masthead's left now
const nav = initNav(document.querySelector('.menu'), { clearOf: document.querySelector('.cs-back') });
nav.setCurrent('work');

// ---- the way back ----
// Every way out to Home (the back button, the menu's four pages, "all work"
// at the foot) is a link into one of Home's screens, and followed, it opens
// Home afresh on that screen (js/main.js). But a visitor who came here from
// Home has Home still behind them, as they left it: the screen they were on,
// scrolled where it was. Back to that screen, then, is a step back, as the
// browser's own Back is, and it comes at once, the tile this case grew out
// of shrinking home into its place. The back button always takes that step,
// and says where to (Home notes the screen it was left on, js/main.js); a
// link to the screen they came from takes it too; a link to any other
// screen is followed.
//
// The step back is counted: the rail's and the story map's links to the
// chapters each add a step to the browser's history on this page, so each
// step is marked with how far it stands from the one this page was entered
// by (history.state), and the way back goes that far, and one more.
const SCREENS = { home: 'Home', work: 'Work', play: 'Play', about: 'About' };
const homeScreen = (href) => {
  const to = new URL(href, location.href);
  if (to.origin !== location.origin || !/^\/(index\.html)?$/.test(to.pathname)) return null;
  return to.hash.slice(1) || 'home';
};
// The screen of Home this page was entered from, if Home is the step before
// it: where the browser can say what that step was (the Navigation API), it
// says; elsewhere, the page that linked here is Home, there is a step to go
// back to, and Home noted the screen it was left on.
function cameFrom() {
  if (window.navigation?.currentEntry) {
    const before = navigation.entries()[navigation.currentEntry.index - 1];
    return before ? homeScreen(before.url) : null;
  }
  try {
    if (history.length > 1 && document.referrer && homeScreen(document.referrer)) return sessionStorage.getItem('home.left') || 'work';
  } catch { /* blocked storage: follow the links */ }
  return null;
}
let entry = null;
function markStep() {
  if (!Number.isInteger(history.state?.csStep)) {
    const step = entry ? { csStep: entry.csStep + 1, csFrom: entry.csFrom } : { csStep: 0, csFrom: cameFrom() };
    history.replaceState({ ...history.state, ...step }, '');
  }
  entry = history.state;
}
markStep();
addEventListener('hashchange', markStep);
addEventListener('popstate', markStep);
const backButton = document.querySelector('.cs-back');
if (backButton && SCREENS[entry.csFrom]) backButton.setAttribute('aria-label', `Back to ${SCREENS[entry.csFrom]}`);
document.addEventListener('click', (e) => {
  const link = e.target.closest?.('a[href]');
  if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const from = history.state?.csFrom;
  if (!from || !(link === backButton || homeScreen(link.href) === from)) return;
  e.preventDefault();
  nav.close();
  history.go(-(history.state.csStep + 1));
});

// and from here on, the page's jumps (the rail's, the story map's) are eased
arrive();

// ---- the entrance ----
root.classList.add('rises');
let booting = true;
const riser = new IntersectionObserver((entries) => {
  const now = entries.filter((e) => e.isIntersecting).map((e) => e.target);
  if (!now.length) return;
  for (const el of now) {
    riser.unobserve(el);
    el.classList.add('is-risen');
    el.querySelectorAll('.cs-odo').forEach((o) => o.classList.add('is-rolled'));
  }
  rise(now, { delay: booting ? 120 : 30, stagger: 60 });
}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
for (const el of document.querySelectorAll('[data-rise]')) riser.observe(el);
requestAnimationFrame(() => setTimeout(() => { booting = false; }, 400));

// An odometer: every digit of the number becomes a column of the ten digits,
// twice over, that rolls once round and stops on its own when the piece
// rises (css/case.css .cs-odo). What it says stays in the page as text for a
// reader; the columns are only a picture of it. Built before anything is in
// view, so a number never changes width as it rolls. Under reduced motion it
// is simply the number. (The numbers used to count up as text, a frame at a
// time, which a reader heard as a run of numbers and the eye saw jitter.)
function odometer(el) {
  const text = el.textContent.trim();
  el.textContent = '';
  const said = document.createElement('span');
  said.className = 'sr-only';
  said.textContent = text;
  const shown = document.createElement('span');
  shown.className = 'cs-odo';
  shown.setAttribute('aria-hidden', 'true');
  let k = 0;
  for (const ch of text) {
    if (!/\d/.test(ch)) {
      shown.append(document.createTextNode(ch));
      continue;
    }
    const d = document.createElement('span');
    d.className = 'cs-odo-d';
    const strip = document.createElement('span');
    for (let n = 0; n < 20; n++) {
      const g = document.createElement('span');
      g.textContent = String(n % 10);
      strip.append(g);
    }
    d.style.setProperty('--to', String(10 + Number(ch)));
    d.style.setProperty('--k', String(k++));
    d.append(strip);
    shown.append(d);
  }
  el.append(said, shown);
}
if (!reduced()) document.querySelectorAll('[data-odo]').forEach(odometer);

// ---- reading ----
// How much of the story is behind you, as a ring round the back button
// (css/case.css .cs-back::before), painted once a frame at most.
if (backButton) {
  let frame = 0;
  const paintRead = () => {
    frame = 0;
    const max = root.scrollHeight - innerHeight;
    const read = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    backButton.style.setProperty('--read', read.toFixed(4));
  };
  addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(paintRead); }, { passive: true });
  addEventListener('resize', paintRead);
  paintRead();
}

// ---- the rail ----
// Every chapter, read off the chapters' own openers (a section whose id its
// parts name in data-chapter), so the list is never written twice; a part of
// a chapter marks its chapter. It is the one thing on the page that says
// where you are (the masthead carries no title: there was a pill beside the
// back button that named the part being read, until Tigo wanted its room
// back), and it stands in the lane's left margin under the back button. It
// is put in the page right after the opening tile, so it comes up from under
// the tile's foot as the tile scrolls away, and then holds its place
// (css/case.css "the rail", position: sticky).
//
// Each case dresses it in its own product (css/case.css): PantryPal's is the
// app's recipe, its steps ticked off and the chef's hat on the one being
// read; Vicino's is a run down a pipeline of nodes, a spark on the wire;
// Next Level's is a flight plan, the drone flying it. Here the rail only says
// which chapter is being read (aria-current), which went before it
// (is-done), where the runner is to stand (--y, down the list), which way it
// is going there (data-heading), and how far through the story you are (the
// count in its head). Before the first chapter (the opening tile, the
// overview) nothing is current; past the last (the foot) everything is done.
const frameEl = document.querySelector('.frame.cs');
const rail = document.createElement('nav');
rail.className = 'cs-rail';
rail.setAttribute('aria-label', 'Chapters');
rail.innerHTML = '<div class="cs-rail-in">'
  + '<p class="cs-rail-head" aria-hidden="true"><span class="cs-rail-title"></span><span class="cs-rail-count"><b>0</b>/<span></span></span></p>'
  + '<ol class="cs-rail-list" role="list"></ol>'
  + '<span class="cs-rail-runner" aria-hidden="true"><i></i></span>'
  + '</div>';
const railIn = rail.firstElementChild;
const railList = rail.querySelector('.cs-rail-list');
const railCount = rail.querySelector('.cs-rail-count b');
rail.querySelector('.cs-rail-title').textContent = frameEl?.dataset.rail || 'Chapters';
const railLinks = [];
for (const sec of document.querySelectorAll('.cs-sec[id]:not(.is-part)')) {
  if (!sec.querySelector('.cs-chapter')) continue;
  const num = sec.querySelector('.cs-chapter-num');
  // a chapter whose badge in the body carries no number (Vicino's, or
  // PantryPal's, which carries a food sticker) gives the rail its number in
  // data-n; a word with no data-n is a section outside the story, unnumbered
  const n = num ? (num.dataset.n || (num.classList.contains('is-word') ? '' : num.textContent.trim())) : '';
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = `#${sec.id}`;
  a.dataset.chapter = sec.id;
  // the number is drawn in its own cell; a reader hears it with the name
  a.innerHTML = `<span class="cs-rail-num" aria-hidden="true">${n}</span>`
    + `<span class="cs-rail-name">${n ? `<span class="sr-only">${n} </span>` : ''}${sec.dataset.title}</span>`
    + '<i class="cs-rail-tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5.5 12.5 4 4 9-9" /></svg></i>';
  li.append(a);
  railList.append(li);
  railLinks.push(a);
}
rail.querySelector('.cs-rail-count > span').textContent = String(railLinks.length);

let at = -1;
let moving = 0;
// Where the runner stands (--y): the middle of the chapter being read, or of
// the last once the story is over. The first chapter's middle and the last's
// (--y0, --y1) are where a case's wire or flight path begins and ends.
function placeRunner() {
  if (!railLinks.length) return;
  const top = railIn.getBoundingClientRect().top;
  const mid = (a) => `${(a.getBoundingClientRect().top - top + a.offsetHeight / 2).toFixed(1)}px`;
  railIn.style.setProperty('--y0', mid(railLinks[0]));
  railIn.style.setProperty('--y1', mid(railLinks[railLinks.length - 1]));
  railIn.style.setProperty('--y', mid(railLinks[Math.min(Math.max(at, 0), railLinks.length - 1)]));
}
function setChapter(i) {
  if (i === at) return;
  const from = at;
  at = i;
  railLinks.forEach((a, k) => {
    if (k === i) a.setAttribute('aria-current', 'step');
    else a.removeAttribute('aria-current');
    a.classList.toggle('is-done', k < i);
  });
  railCount.textContent = String(Math.max(0, Math.min(i + 1, railLinks.length)));
  rail.classList.toggle('is-started', i >= 0);
  rail.classList.toggle('is-finished', i >= railLinks.length);
  if (i < 0) return;
  placeRunner();
  // a runner that was already out travels, and leans or hops as it goes
  if (from >= 0 && !reduced()) {
    rail.dataset.heading = i > from ? 'down' : 'up';
    rail.classList.remove('is-moving');
    void rail.offsetWidth;
    rail.classList.add('is-moving');
    clearTimeout(moving);
    moving = setTimeout(() => rail.classList.remove('is-moving'), 900);
  }
}
const chapterOf = (el) => {
  if (el.dataset.chapter) return railLinks.findIndex((a) => a.dataset.chapter === el.dataset.chapter);
  return el.matches('.cs-end') ? railLinks.length : -1;
};
const spy = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) setChapter(chapterOf(e.target));
}, { rootMargin: '-45% 0px -50% 0px' });
if (railLinks.length) {
  document.querySelector('.cs-hero')?.after(rail);
  placeRunner();
  new ResizeObserver(placeRunner).observe(railIn);
  document.fonts?.ready.then(placeRunner);
  for (const s of document.querySelectorAll('[data-title]')) spy.observe(s);
}

// ---- steppers ----
for (const stepper of document.querySelectorAll('[data-stepper]')) {
  const tabs = [...stepper.querySelectorAll('[data-step]')];
  const panels = [...stepper.querySelectorAll('[data-panel]')];
  const marks = [...stepper.querySelectorAll('[data-mark]')];
  const fanned = panels.filter((p) => p.hasAttribute('data-slot'));
  const keys = tabs.map((t) => t.dataset.step);
  let index = Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'));
  let timer = 0;
  let handled = false;
  let turns = [];
  let turned = 0;

  // A turn of the fan is played as paper is shuffled on a desk: the sheet
  // in front is slid back to its side as the one coming forward is drawn
  // out the other way, and only once the two have all but cleared each
  // other is the new one laid on top and settled in front; the third goes
  // round behind them both. (It was one transition of the three, with the
  // layers swapped half way through it, so the sheet coming forward passed
  // under the front one, out of sight, and then jumped over it.) Each turn
  // starts from wherever the sheets are on screen, so a second press in
  // the middle of one carries on from there rather than jumping.
  const TURN = 900;
  const PART = 0.38;
  function turn(place) {
    const was = new Map(fanned.map((p) => [p, p.dataset.slot]));
    if (!fanned.length || reduced() || !turned++) { place(); return; }
    const pose = (p) => {
      const cs = getComputedStyle(p);
      return { translate: cs.translate, rotate: cs.rotate, scale: cs.scale };
    };
    const from = new Map(fanned.map((p) => [p, pose(p)]));
    // the sheets' own transitions are held off while the turn runs, so
    // their slots can be read as the places the turn ends in
    stepper.classList.add('is-turning');
    place();
    // the sheet already in front, chosen again: whatever is moving goes on
    if (fanned.every((p) => p.dataset.slot === was.get(p))) {
      if (!turns.length) stepper.classList.remove('is-turning');
      return;
    }
    for (const a of turns) a.cancel();
    // how far a sheet can be drawn out before the tile's edge cuts it
    const room = stepper.clientWidth / 2 - 6;
    const ends = [];
    turns = fanned.flatMap((p) => {
      const f = from.get(p);
      const t = pose(p);
      const now = p.dataset.slot;
      const then = was.get(p);
      if (now === then) return [];
      const w = p.offsetWidth;
      const lean = (p.offsetHeight / 2) * Math.sin((4 * Math.PI) / 180);
      const z = (k) => [{ zIndex: k }, { zIndex: k }];
      let moves;
      if (now === 'front') {
        // drawn out to its own side, as far as the tile allows, then laid on top
        const side = then === 'left' ? -1 : 1;
        const out = Math.min(0.39 * w, room - 0.37 * w - lean);
        moves = [
          p.animate([
            { ...f, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
            { translate: `${side * out}px 0px`, rotate: `${side * 5}deg`, scale: '0.74', offset: PART, easing: SPRING.settle.easing },
            t,
          ], { duration: TURN }),
          p.animate([{ zIndex: 1 }, { zIndex: 1, offset: PART }, { zIndex: 3, offset: PART }, { zIndex: 3 }], { duration: TURN }),
        ];
      } else if (then === 'front') {
        // slid back to the side it is going to, a little smaller on the
        // way, and kept above the third sheet until it is there
        const side = now === 'left' ? -1 : 1;
        moves = [
          p.animate([
            { ...f, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
            { translate: `${side * 0.33 * w}px 0px`, rotate: `${side * 3.5}deg`, scale: '0.74', offset: PART, easing: 'cubic-bezier(0.4, 0, 0.3, 1)' },
            t,
          ], { duration: TURN }),
          p.animate(z(2), { duration: TURN }),
        ];
      } else {
        // the third, round behind the other two
        moves = [
          p.animate([f, t], { duration: TURN, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' }),
          p.animate(z(0), { duration: TURN }),
        ];
      }
      ends.push(moves[0].finished);
      return moves;
    });
    const these = turns;
    Promise.allSettled(ends).then(() => {
      if (turns !== these) return;
      turns = [];
      stepper.classList.remove('is-turning');
    });
  }

  function choose(i, { focus = false } = {}) {
    index = (i + tabs.length) % tabs.length;
    tabs.forEach((t, n) => {
      t.setAttribute('aria-selected', String(n === index));
      t.tabIndex = n === index ? 0 : -1;
    });
    const key = tabs[index].dataset.step;
    panels.forEach((p) => p.toggleAttribute('data-on', p.dataset.panel === key));
    // a fan of three: the chosen in front, the next behind it on the
    // right and the one before on the left, so a walk brings the right
    // one forward and sends the front one back to the left
    turn(() => fanned.forEach((p) => {
      const n = keys.indexOf(p.dataset.panel);
      p.dataset.slot = ['front', 'right', 'left'][(n - index + 3) % 3];
    }));
    marks.forEach((m) => m.toggleAttribute('data-on', m.dataset.mark === key));
    if (focus) tabs[index].focus({ preventScroll: true });
  }
  // .is-walking says the walk is on, so a piece can show the wait (the
  // anatomy's row of steps fills for as long as the walk stays on a step);
  // .is-live, once the walk has started in view or a hand has taken over,
  // says someone is there to see the part shown at work (so the first
  // part's does not play out at the page's load, unseen)
  // A stepper that is built (data-build, the anatomy's node) starts with
  // none of its parts on: the card is an outline, each part a dashed place
  // on it, and in its empty well the one thing to do, a button to have the
  // agent build it. Pressed, the agent builds it at one even pace: each
  // part in turn is named in the margin, its leader draws out to its place,
  // and as the line arrives the part lands there whole, its dashed place
  // giving way, a little light pooling on the card round it and sweeping
  // across it, a ripple of its colour spreading off it, and its card in
  // the tray under the board fills in and stays, so the six are read out
  // one by one and kept. With the parts on, the agent presses the run,
  // the well fills, and the output hands the picture down its wire to the
  // next card; then the node is lit once round, and a sweep of light runs
  // over the tray. Whole, a card in the tray (or a name in the margin, or
  // the part itself), pressed, puts its part in the light on the node
  // (pressed again, or anything else pressed, and the light goes), and
  // Replay takes the node apart and builds it again. (A reader once put the parts on by hand; the build is the
  // agent's now, and watched.)
  if (stepper.hasAttribute('data-build')) {
    const node = stepper.querySelector('.cs-spec-node');
    const board = stepper.querySelector('.cs-spec-board');
    const go = stepper.querySelector('[data-build-auto]');
    const again = stepper.querySelector('[data-build-again]');
    const runner = stepper.querySelector('[data-node-run]');
    // the beat: a part every STEP, landing LAND after it is named (as its
    // leader reaches it); the run's own length, as css paints it; and the
    // hand-off and the last lap of light
    const STEP = 1500;
    const LAND = 600;
    const RUN = 2400;
    const HAND = 3000;
    const built = new Set();
    const landed = new Set();
    const all = [...marks, ...tabs, ...panels];
    const keyOf = (el) => el.dataset.mark ?? el.dataset.step ?? el.dataset.panel;
    const wait = (ms) => new Promise((r) => { setTimeout(r, reduced() ? Math.min(ms, 120) : ms); });
    let ran = false;
    let running = 0;
    let busy = false;
    let round = 0;
    const whole = () => built.size === keys.length && ran;
    runner.tabIndex = -1;
    runner.setAttribute('aria-hidden', 'true');
    function paint() {
      for (const el of all) {
        el.toggleAttribute('data-built', built.has(keyOf(el)));
        el.toggleAttribute('data-landed', landed.has(keyOf(el)));
      }
      for (const t of tabs) t.setAttribute('aria-disabled', String(!landed.has(t.dataset.step)));
      for (const p of panels) {
        const card = p.querySelector('.cs-spec-card');
        if (card) card.disabled = busy || !landed.has(p.dataset.panel);
      }
      stepper.classList.toggle('has-any', built.size > 0);
      stepper.classList.toggle('is-ran', ran);
      stepper.classList.toggle('is-running', running > 0);
      stepper.classList.toggle('is-whole', whole());
      stepper.classList.toggle('is-building', busy);
      go.disabled = busy || built.size > 0;
      again.disabled = busy || !whole();
    }
    // the part being read: its name in the margin and the part itself,
    // doing what it does; and its line in the list, which (in the build)
    // is marked only once it is there, as its part lands
    function show(key) {
      for (const t of tabs) {
        if (t.dataset.step === key) t.setAttribute('aria-current', 'true');
        else t.removeAttribute('aria-current');
      }
      marks.forEach((m) => m.toggleAttribute('data-on', m.dataset.mark === key));
    }
    const line = (key) => panels.forEach((p) => p.toggleAttribute('data-on', p.dataset.panel === key));
    const LEFT = new Set(['head', 'ports', 'well']);
    const nuOf = () => parseFloat(getComputedStyle(board).getPropertyValue('--nu')) || 1;
    const partsOf = (key) => [...node.querySelectorAll(`[data-mark="${key}"]:not(.cs-spec-bar, .cs-spec-next)`)];
    const within = (el, box) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height };
    };
    // an overlay laid on the board over a part, for the light the part is
    // given (its dashed place going, the sheen across it)
    function overlay(cls, at, radius) {
      const el = document.createElement('i');
      el.className = cls;
      el.setAttribute('aria-hidden', 'true');
      Object.assign(el.style, { left: `${at.x}px`, top: `${at.y}px`, width: `${at.w}px`, height: `${at.h}px`, borderRadius: radius });
      board.append(el);
      return el;
    }
    // the part's dashed place, taken as it was just before it lands, so it
    // can give way softly (opening out a little as it fades) rather than go
    // in a frame
    function places(key) {
      const box = board.getBoundingClientRect();
      return partsOf(key).map((el) => ({ at: within(el, box), radius: getComputedStyle(el).borderRadius, color: getComputedStyle(el).outlineColor }));
    }
    function giveWay(was) {
      for (const { at, radius, color } of was) {
        if (!at.w) continue;
        const g = overlay('cs-spec-ghost', at, radius);
        g.style.color = color;
        g.animate([
          { opacity: 1, scale: '1 1' },
          { opacity: 0, scale: `${1 + 10 / at.w} ${1 + 10 / at.h}` },
        ], { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).finished.then(() => g.remove());
      }
    }
    // a sweep of light across the part, from the side its name is on, the
    // way its leader came in (a band moved across by transform alone, in an
    // overlay that clips it to the part's shape, so it runs on the
    // compositor and never repaints)
    function sheen(key, delay = 0) {
      const box = board.getBoundingClientRect();
      const way = LEFT.has(key) ? ['-100%', '100%'] : ['100%', '-100%'];
      for (const el of partsOf(key)) {
        const at = within(el, box);
        if (!at.w) continue;
        const sh = overlay('cs-spec-sheen', at, getComputedStyle(el).borderRadius);
        const band = document.createElement('i');
        sh.append(band);
        band.animate([{ translate: `${way[0]} 0` }, { translate: `${way[1]} 0` }], { duration: 950, delay, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', fill: 'backwards' }).finished.then(() => sh.remove());
      }
    }
    // the light pools on the card round the part as it lands, and drains
    function pool(key) {
      const box = node.getBoundingClientRect();
      const [first] = partsOf(key);
      if (!first) return;
      const at = within(first, box);
      const pl = document.createElement('i');
      pl.className = 'cs-spec-pool';
      pl.setAttribute('aria-hidden', 'true');
      pl.style.setProperty('--x', `${at.x + at.w / 2}px`);
      pl.style.setProperty('--y', `${at.y + at.h / 2}px`);
      pl.style.setProperty('--r', `${Math.max(90, Math.min(at.w, at.h) * 1.1 + 70)}px`);
      node.prepend(pl);
      pl.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], { duration: 1500, easing: 'ease-out' }).finished.then(() => pl.remove());
    }
    // the part lands whole: up from a size of its own (--land, in css) and
    // out of a soft focus, easing past its size a hair and back, on one
    // smooth curve
    function pop(key) {
      const nu = nuOf();
      for (const el of partsOf(key)) {
        const from = parseFloat(getComputedStyle(el).getPropertyValue('--land')) || 0.9;
        el.animate([
          { opacity: 0, scale: `${from}`, filter: `blur(${3.5 * nu}px)` },
          { opacity: 1, scale: `${1 + (1 - from) * 0.07}`, filter: 'blur(0px)', offset: 0.5 },
          { opacity: 1, scale: '1', filter: 'blur(0px)' },
        ], { duration: 820, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' });
      }
    }
    // a ripple of the part's own colour spreads off it as it lands,
    // slowly, and is gone
    function ripple(key) {
      const box = board.getBoundingClientRect();
      for (const el of node.querySelectorAll(`[data-mark="${key}"]:not(.cs-spec-bar, .cs-spec-next)`)) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const ring = document.createElement('i');
        ring.className = 'cs-spec-ripple';
        ring.setAttribute('aria-hidden', 'true');
        Object.assign(ring.style, {
          left: `${r.left - box.left}px`, top: `${r.top - box.top}px`, width: `${r.width}px`, height: `${r.height}px`,
          borderRadius: getComputedStyle(el).borderRadius,
          color: getComputedStyle(el).getPropertyValue('--p').trim() || '#49e0f5',
        });
        board.append(ring);
        ring.animate([
          { opacity: 0, scale: '1 1' },
          { opacity: 0.7, scale: `${1 + 4 / r.width} ${1 + 4 / r.height}`, offset: 0.18 },
          { opacity: 0, scale: `${1 + 28 / r.width} ${1 + 28 / r.height}` },
        ], { duration: 1400, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).finished.then(() => ring.remove());
      }
    }
    // named and sent at once; landed (the part, its ripple, its card) as
    // its leader gets there, unless the build was taken apart meanwhile
    function put(key) {
      const was = round;
      built.add(key);
      show(key);
      paint();
      setTimeout(() => {
        if (round !== was || !built.has(key)) return;
        const had = reduced() ? [] : places(key);
        landed.add(key);
        line(key);
        paint();
        if (reduced()) return;
        giveWay(had);
        ripple(key);
        pool(key);
        sheen(key, 140);
        pop(key);
      }, reduced() ? 0 : LAND);
    }
    function run() {
      clearTimeout(running);
      ran = false;
      stepper.classList.remove('is-running');
      void stepper.offsetWidth;
      running = setTimeout(() => { running = 0; ran = true; paint(); }, reduced() ? 0 : RUN);
      paint();
    }
    async function build() {
      busy = true;
      paint();
      // a breath, as the button goes and the card firms up
      await wait(450);
      for (const k of keys) {
        put(k);
        await wait(k === 'out' ? HAND : STEP);
        if (k === 'run') { run(); await wait(RUN + 800); }
      }
      busy = false;
      paint();
    }
    // taken apart for a replay: everything on the card, the picture and
    // the list under it with it, fades off together, and only then is it
    // put back to an outline, which fades in under it
    async function apart() {
      unspot();
      busy = true;
      paint();
      await wait(150);
      stepper.classList.add('is-clearing');
      await wait(560);
      round++;
      ran = false;
      built.clear();
      landed.clear();
      show(null);
      line(null);
      paint();
      stepper.classList.add('is-reset');
      void stepper.offsetWidth;
      stepper.classList.remove('is-clearing');
      await wait(700);
      stepper.classList.remove('is-reset');
    }
    // Once the node is whole, a card in the tray (or a name in the margin,
    // or the part itself), pressed, puts its part in a light of its own: a
    // veil comes over the rest of the card with an opening round the part,
    // ringed in the image's teal, which glides from part to part as others
    // are chosen, and the part gives a small lift as the ring comes to it.
    // Pressed again, or Escape, or anything else on the page pressed, and
    // the light goes.
    const spot = document.createElement('i');
    spot.className = 'cs-spec-spot';
    spot.setAttribute('aria-hidden', 'true');
    const hole = document.createElement('i');
    spot.append(hole);
    // (the ring is a layer of its own, over the veil and not cut by the
    // card's edge, so a port half off the card is ringed whole)
    const halo = document.createElement('i');
    halo.className = 'cs-spec-halo';
    halo.setAttribute('aria-hidden', 'true');
    node.append(spot, halo);
    let spotted = null;
    let spotting = 0;
    // Where the opening goes: round the part, with what it shows as it is
    // read (the model's menu, the ports' names), taken where each will
    // come to rest. Those are still on their way in as the part is chosen
    // (the menu opening, a name sliding out), so each animation on them,
    // and on what holds them, is set to its end for the measure and put
    // back before anything is drawn: the opening goes straight to where
    // the part will be, rather than to where it is and on again.
    function settled(els) {
      const held = new Set();
      for (let el of els) {
        for (; el && el !== node; el = el.parentElement) el.getAnimations().forEach((a) => held.add(a));
      }
      const back = [];
      for (const a of held) {
        const end = a.effect?.getComputedTiming().endTime;
        if (!Number.isFinite(end)) continue;
        back.push([a, a.currentTime]);
        a.currentTime = end;
      }
      const rs = els.map((el) => el.getBoundingClientRect()).filter((r) => r.width);
      for (const [a, t] of back) a.currentTime = t;
      return rs;
    }
    function frame(key, snap) {
      const box = node.getBoundingClientRect();
      const els = partsOf(key);
      if (key === 'model') els.push(...node.querySelectorAll('.cs-spec-menu'));
      if (key === 'ports') els.push(...node.querySelectorAll('.cs-spec-port.is-in > span'));
      const rs = settled(els);
      if (!rs.length) return;
      const pad = 5 * nuOf();
      const l = Math.min(...rs.map((r) => r.left)) - box.left - pad;
      const t = Math.min(...rs.map((r) => r.top)) - box.top - pad;
      const w = Math.max(...rs.map((r) => r.right)) - box.left + pad - l;
      const h = Math.max(...rs.map((r) => r.bottom)) - box.top + pad - t;
      const radius = (parseFloat(getComputedStyle(els[0]).borderTopLeftRadius) || 0) + pad;
      for (const el of [hole, halo]) {
        el.classList.toggle('is-snap', snap);
        Object.assign(el.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px`, borderRadius: `${Math.min(radius, h / 2, w / 2)}px` });
      }
      if (snap) { void hole.offsetWidth; hole.classList.remove('is-snap'); halo.classList.remove('is-snap'); }
    }
    // the part's lift as the ring comes to it, a breath of its size and back
    function pulse(key) {
      for (const el of partsOf(key)) {
        if (el.classList.contains('cs-spec-port')) continue;
        const s = el.classList.contains('cs-spec-well') ? 1.01 : 1.05;
        el.animate([{ scale: '1' }, { scale: `${s}`, offset: 0.4 }, { scale: '1' }], { duration: 700, easing: 'cubic-bezier(0.37, 0, 0.2, 1)', composite: 'add' });
      }
    }
    function unspot() {
      spotted = null;
      clearTimeout(spotting);
      stepper.classList.remove('is-spot');
      delete stepper.dataset.spot;
      spot.classList.remove('is-on');
      halo.classList.remove('is-on');
      for (const p of panels) p.querySelector('.cs-spec-card')?.setAttribute('aria-pressed', 'false');
    }
    function spotlight(key) {
      if (busy || !whole() || !landed.has(key)) return;
      if (spotted === key) { clear(); return; }
      const first = !spotted;
      spotted = key;
      stepper.classList.add('is-spot');
      stepper.dataset.spot = key;
      show(key);
      line(key);
      for (const p of panels) p.querySelector('.cs-spec-card')?.setAttribute('aria-pressed', String(p.dataset.panel === key));
      frame(key, first);
      spot.classList.add('is-on');
      halo.classList.add('is-on');
      if (reduced()) return;
      // the first time, the ring closes in on the part from a little out
      // as the veil comes up; after, it glides (css)
      if (first) halo.animate([{ opacity: 0, scale: '1.08' }, { opacity: 1, scale: '1' }], { duration: 650, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
      clearTimeout(spotting);
      spotting = setTimeout(() => { if (spotted === key) pulse(key); }, first ? 120 : 200);
    }
    function clear() { if (spotted) { unspot(); show(null); line(null); } }
    tabs.forEach((t, n) => t.addEventListener('click', () => spotlight(keys[n])));
    node.addEventListener('click', (e) => {
      const part = e.target.closest('[data-mark]');
      if (part) spotlight(part.dataset.mark);
    });
    for (const p of panels) p.querySelector('.cs-spec-card')?.addEventListener('click', () => spotlight(p.dataset.panel));
    stepper.addEventListener('keydown', (e) => { if (e.key === 'Escape') clear(); });
    // a press anywhere else (off the cards, the names and the parts) lets
    // the light go
    document.addEventListener('click', (e) => {
      if (!spotted || !(e.target instanceof Element)) return;
      if (e.target.closest('.cs-spec-card, .cs-spec-tabs button')) return;
      if (node.contains(e.target) && e.target.closest('[data-mark]')) return;
      clear();
    });
    addEventListener('resize', () => { if (spotted) frame(spotted, true); });
    go.addEventListener('click', () => { if (!busy && !built.size) build(); });
    again.addEventListener('click', async () => {
      if (busy || !whole()) return;
      await apart();
      await build();
    });
    stepper.classList.add('is-build', 'is-live');
    show(null);
    paint();
    continue;
  }

  function stop() { clearInterval(timer); stepper.classList.remove('is-walking'); }
  function takeOver() { handled = true; stop(); stepper.classList.add('is-live'); }
  tabs.forEach((t, n) => {
    t.addEventListener('click', () => { takeOver(); choose(n); });
    t.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      takeOver();
      choose(index + step, { focus: true });
    });
  });
  // a sheet at the back of a fan, pressed, comes to the front, and only the
  // one in front opens to the window (caught on the way down, before the
  // picture's own zoom hears it)
  for (const p of fanned) {
    p.addEventListener('click', (e) => {
      if (p.dataset.slot === 'front') return;
      e.stopPropagation();
      e.preventDefault();
      takeOver();
      choose(keys.indexOf(p.dataset.panel));
    }, true);
  }
  // a pointer on the stage stops the walk too: someone is looking
  stepper.addEventListener('pointerenter', () => { if (stepper.hasAttribute('data-auto')) stop(); });
  stepper.addEventListener('pointerleave', () => { if (!handled) walk(); });
  function walk() {
    stop();
    if (handled || reduced() || !stepper.hasAttribute('data-auto')) return;
    // the class comes off and on again across a style pass, so a wait
    // drawn from it starts over with the walk
    void stepper.offsetWidth;
    stepper.classList.add('is-walking', 'is-live');
    timer = setInterval(() => choose(index + 1), Number(stepper.dataset.auto) || 3600);
  }
  if (stepper.hasAttribute('data-auto')) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) walk();
      else stop();
    }, { threshold: 0.35 }).observe(stepper);
  }

  choose(index);
}

// ---- live boards ----
// Drawn at the board's own width and scaled to the window, and as tall as
// the window is at that scale: the hero's window is taller than the
// board's own shape wherever the window is, and the board frames itself
// in whatever it is given.
// A window that names its board (data-live-board) shows only its still
// until the board is asked for, by the run: wakeBoard puts the board in
// then, and answers with its frame once the board is showing.
const boards = new Map();
const liveBoard = (box, frame) => {
  const w = parseFloat(getComputedStyle(box).getPropertyValue('--live-w')) || 1100;
  const fit = () => {
    const k = box.clientWidth / w;
    frame.style.scale = String(k);
    frame.style.height = `${box.clientHeight / k}px`;
  };
  new ResizeObserver(fit).observe(box);
  fit();
  // the board frames itself a beat after it loads; it is shown once it has
  const shown = new Promise((done) => {
    frame.addEventListener('load', () => setTimeout(() => { frame.classList.add('is-ready'); done(frame); }, 500), { once: true });
  });
  boards.set(box, shown);
  return shown;
};
const wakeBoard = (box) => {
  if (boards.has(box)) return boards.get(box);
  const frame = document.createElement('iframe');
  frame.src = box.dataset.liveBoard;
  frame.tabIndex = -1;
  frame.title = 'Canvas';
  const shown = liveBoard(box, frame);
  box.append(frame);
  return shown;
};
for (const box of document.querySelectorAll('.cs-live')) {
  const frame = box.querySelector('iframe');
  if (frame) liveBoard(box, frame);
}

// ---- live documents ----
// The page is drawn at its own width (data-live-w) and scaled to its window,
// so it lays itself out exactly as it does in a tab, and the still under it
// holds the window's shape until the page has painted.
for (const box of document.querySelectorAll('[data-live]')) {
  const w = Number(box.dataset.liveW) || 1280;
  let frame = null;
  const fit = () => {
    if (!frame) return;
    const k = box.clientWidth / w;
    frame.style.scale = String(k);
    frame.style.height = `${box.clientHeight / k}px`;
  };
  const load = () => {
    frame = document.createElement('iframe');
    frame.src = box.dataset.live;
    frame.title = box.dataset.liveTitle || '';
    frame.style.width = `${w}px`;
    if (!box.hasAttribute('data-live-use')) {
      // a picture that runs: not a stop for the keyboard, nor for a reader
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden', 'true');
    }
    box.append(frame);
    fit();
    frame.addEventListener('load', () => {
      setTimeout(() => {
        frame.classList.add('is-ready');
        box.classList.add('is-live');
        if (box.hasAttribute('data-live-scroll')) drift(box, frame);
      }, 250);
    }, { once: true });
  };
  new ResizeObserver(fit).observe(box);
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    load();
  }, { rootMargin: '700px 0px' }).observe(box);
}

// A long page reads itself: down at an easy reading pace while it is in
// view, a breath at the foot, back up to the top, and on again. A pointer on
// it, or focus in it, holds it where it is; so does reduced motion, where it
// is simply the top of the page.
function drift(box, frame) {
  const doc = frame.contentDocument?.scrollingElement;
  if (!doc || reduced()) return;
  const SPEED = 0.045;   // page pixels a millisecond
  let y = 0;
  let wait = 1400;       // a beat on the top before it starts
  let held = false;
  let seen = false;
  let raf = 0;
  let last = 0;
  const hold = (on) => { held = on; };
  box.addEventListener('pointerenter', () => hold(true));
  box.addEventListener('pointerleave', () => hold(false));
  box.addEventListener('focusin', () => hold(true));
  box.addEventListener('focusout', () => hold(false));
  const tick = (t) => {
    raf = 0;
    const dt = last ? Math.min(64, t - last) : 16;
    last = t;
    if (!held) {
      const max = doc.scrollHeight - doc.clientHeight;
      if (wait > 0) wait -= dt;
      else if (y >= max) {
        doc.scrollTo({ top: 0, behavior: 'smooth' });
        y = 0;
        wait = 2600;
      } else {
        y = Math.min(max, y + dt * SPEED);
        doc.scrollTo({ top: y, behavior: 'instant' });
        if (y >= max) wait = 2200;
      }
    } else {
      y = doc.scrollTop;
    }
    if (seen) raf = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    last = 0;
    if (seen && !raf) raf = requestAnimationFrame(tick);
  }, { threshold: 0.2 }).observe(box);
}

// ---- the run ----
// The hero's board is the replica (canvas.html?parked), same-origin, so the
// pill can press its own Run: every node goes back to queued and the ladder
// walks the graph, stage by stage, until the frames, the clip and the mesh
// land again. The pill says what the board is doing while it does it.
// A board still asleep in its window is woken first, the pill busy while
// it comes up.
for (const pill of document.querySelectorAll('[data-run]')) {
  const box = document.querySelector(pill.dataset.run);
  const word = pill.querySelector('span');
  if (!box) continue;
  pill.addEventListener('click', async () => {
    if (pill.classList.contains('is-running')) return;
    const said = word.textContent;
    pill.classList.add('is-running');
    word.textContent = 'Running';
    const frame = await wakeBoard(box);
    const board = frame.contentWindow?.VicinoCanvas;
    if (!board) {
      pill.classList.remove('is-running');
      word.textContent = said;
      return;
    }
    board.run();
    // the board has no event for done; the board itself wears is-running
    // for exactly as long as a run lasts
    const started = performance.now();
    const check = () => {
      const busy = frame.contentDocument.getElementById('vc')?.classList.contains('is-running');
      if (busy || performance.now() - started < 400) return setTimeout(check, 150);
      pill.classList.remove('is-running');
      word.textContent = 'Run it again';
    };
    setTimeout(check, 150);
  });
}

// ---- the way in ----
// The hero's work is a link to the work itself (.cs-hero-go), and so is
// the Try it window (.cs-try). Pointed at,
// a chip saying where it goes trails the pointer across it, a little
// behind, as the light does, and swings to the pointer's other side
// rather than run off the tile; under reduced motion it keeps up exactly.
// A phone cannot point, and has no chip (css/case.css).
if (matchMedia('(hover: hover)').matches) {
  for (const art of document.querySelectorAll('.cs-hero-go, .cs-try')) {
    const cue = art.querySelector('.cs-hero-cue');
    if (!cue) continue;
    // (the Try it window is its own room; the hero's work keeps to its tile)
    const tile = art.closest('.cs-hero-tile') || art;
    // The pointer is only noted as it moves; where the chip should be is
    // worked out once a frame, at the frame's start, every measurement read
    // before the one write. (Reading the chip's size and the tile's edges in
    // the event itself, just after the last frame's write, made the browser
    // lay the page out again on every move.) The chip's own size is read
    // once, as it comes up: it does not change while it follows.
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    let cx = 0, cy = 0, jump = false, cw = 0, ch = 0;
    const step = () => {
      const r = art.getBoundingClientRect();
      const room = tile.getBoundingClientRect();
      const px = cx - r.left;
      const py = cy - r.top;
      // below and to the right of the arrow, clear of it, unless that runs
      // past the tile's edge or its foot
      tx = cx + 16 + cw > room.right - 12 ? px - 12 - cw : px + 16;
      ty = cy + 22 + ch > room.bottom - 12 ? py - 14 - ch : py + 22;
      if (jump) { x = tx; y = ty; jump = false; }
      const k = reduced() ? 1 : 0.2;
      x += (tx - x) * k;
      y += (ty - y) * k;
      if (Math.abs(tx - x) + Math.abs(ty - y) < 0.4) { x = tx; y = ty; }
      cue.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      raf = x === tx && y === ty ? 0 : requestAnimationFrame(step);
    };
    const follow = (e, first) => {
      cx = e.clientX;
      cy = e.clientY;
      if (first) { jump = true; cw = cue.offsetWidth; ch = cue.offsetHeight; }
      if (!raf) raf = requestAnimationFrame(step);
    };
    art.addEventListener('pointerenter', (e) => { follow(e, true); art.classList.add('is-pointed'); });
    art.addEventListener('pointermove', (e) => follow(e, false));
    art.addEventListener('pointerleave', () => art.classList.remove('is-pointed'));
  }
}

// ---- the fan ----
// PantryPal's three phones, in three slots: one in front and one either
// side behind. Pressing one at the back turns the three round, keeping
// their order, so it comes to the front, the one that was in front steps
// back to the side it is going to, and the third goes round behind them
// both (css/case.css places each by its slot, so a turn is one
// transition).
const SLOTS = ['left', 'front', 'right'];
for (const fan of document.querySelectorAll('[data-fan]')) {
  const phones = [...fan.querySelectorAll('[data-slot]')];
  let settle = 0;
  fan.addEventListener('click', (e) => {
    const picked = e.target.closest('[data-slot]');
    if (!picked || picked.dataset.slot === 'front') return;
    // the one on the left comes forward by everyone moving one to the right
    const step = picked.dataset.slot === 'left' ? 1 : -1;
    clearTimeout(settle);
    for (const phone of phones) {
      const was = phone.dataset.slot;
      const now = SLOTS[(SLOTS.indexOf(was) + step + SLOTS.length) % SLOTS.length];
      phone.classList.toggle('was-front', was === 'front');
      phone.dataset.slot = now;
      phone.setAttribute('aria-pressed', String(now === 'front'));
    }
    settle = setTimeout(() => phones.forEach((p) => p.classList.remove('was-front')), 700);
  });
}

// ---- playback ----
// A clip in a played piece (video[data-clip], the board's Video card in
// Vicino's two ways) waits on its first frame until its card has filled,
// as a video node's result arrives, and then rolls, its player's scrubber
// (--played on its well) and time kept by the clip's own clock. It rests
// while it is out of view. Without motion the piece never plays, and the
// clip stands on its poster.
function clipOf(video) {
  const well = video.parentElement;
  const time = well.querySelector('.cs-clip-time');
  let frame = 0;
  let wanted = false;
  let seen = false;
  const paint = () => {
    const d = video.duration || 0;
    const t = video.currentTime;
    well.style.setProperty('--played', d ? String(t / d) : '0');
    if (time) time.textContent = `0:${String(Math.floor(t)).padStart(2, '0')}`;
  };
  const tick = () => { paint(); frame = video.paused ? 0 : requestAnimationFrame(tick); };
  video.addEventListener('playing', () => { well.classList.add('is-rolling'); cancelAnimationFrame(frame); tick(); });
  video.addEventListener('pause', () => { well.classList.remove('is-rolling'); paint(); });
  // the card's fill is the last thing it does before it is a result
  video.addEventListener('animationend', (e) => {
    if (e.animationName !== 'cs-fill') return;
    wanted = true;
    if (seen) video.play().catch(() => {});
  });
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (!seen) video.pause();
    else if (wanted) video.play().catch(() => {});
  }).observe(well);
  return {
    // back to its first frame, loaded now if it was not, to wait for its fill
    reset() {
      wanted = false;
      video.pause();
      if (video.preload !== 'auto') { video.preload = 'auto'; video.load(); }
      else video.currentTime = 0;
      paint();
    },
  };
}

for (const piece of document.querySelectorAll('[data-play]')) {
  const clips = [...piece.querySelectorAll('video[data-clip]')].map(clipOf);
  const play = () => {
    clips.forEach((c) => c.reset());
    piece.classList.remove('is-playing');
    void piece.offsetWidth;
    piece.classList.add('is-playing');
  };
  if (reduced()) continue;
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    play();
  }, { threshold: 0.45 }).observe(piece);
  piece.querySelector('[data-replay]')?.addEventListener('click', play);
}

// ---- scale ----
// One slider sets every picture's size at once (--s, in frame pixels), and
// on its first sight sweeps down to a favicon and back, once, so the point
// is made before anyone touches it.
for (const piece of document.querySelectorAll('[data-scale]')) {
  const input = piece.querySelector('input[type="range"]');
  const out = piece.querySelector('output');
  const set = (v) => {
    piece.style.setProperty('--s', String(v));
    const p = (v - input.min) / (input.max - input.min);
    input.style.setProperty('--p', `${(p * 100).toFixed(1)}%`);
    out.textContent = `${Math.round(v)} px`;
  };
  // a hand on the slider ends the sweep, for good
  let swept = false;
  input.addEventListener('input', () => { swept = true; set(Number(input.value)); });
  set(Number(input.value));
  if (reduced()) continue;
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting || swept) return;
    io.disconnect();
    const from = Number(input.value);
    const low = Number(piece.dataset.scaleLow || input.min);
    const t0 = performance.now();
    const dur = 3200;
    const tick = (t) => {
      if (swept) return;
      const k = Math.min(1, (t - t0) / dur);
      // down to the favicon over the first half, a rest, and back up
      const phase = k < 0.45 ? k / 0.45 : k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      const ease = phase < 0.5 ? 2 * phase * phase : 1 - (-2 * phase + 2) ** 2 / 2;
      const v = from + (low - from) * ease;
      input.value = String(v);
      set(v);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { threshold: 0.6 }).observe(piece);
}

// ---- try it ----
// The window is a link to the board's own tab, where it is driven; here the
// replica (canvas.html?embed) runs in it as a picture, put in once the
// window is near, drawn at 1180 wide and scaled to the window, as tall as
// the window is at that scale, and shown over its still once it has
// painted. A phone, or a hand with no fine pointer, keeps the still, and
// the data a running board costs.
for (const piece of document.querySelectorAll('[data-try]')) {
  const box = piece.querySelector('.cs-try-frame');
  // the light on the glass: a highlight round the bezel where the pointer
  // is (--gx, --gy; css/case.css draws it on the rim's ring only)
  piece.addEventListener('pointermove', (e) => {
    const r = piece.getBoundingClientRect();
    piece.style.setProperty('--gx', `${(e.clientX - r.left).toFixed(0)}px`);
    piece.style.setProperty('--gy', `${(e.clientY - r.top).toFixed(0)}px`);
  });
  if (!matchMedia('(pointer: fine) and (min-width: 700px)').matches) continue;
  const W = 1180;
  let frame = null;
  const fit = () => {
    if (!frame) return;
    const k = box.clientWidth / W;
    frame.style.scale = String(k);
    frame.style.height = `${box.clientHeight / k}px`;
  };
  new ResizeObserver(fit).observe(box);
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    frame = document.createElement('iframe');
    frame.src = 'canvas.html?embed';
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    // The board is shown over its still only once it is whole: every
    // picture on it loaded and every clip holding a frame, then a beat for
    // them to paint and the board to fit itself. (Shown 450ms after it
    // loaded, as it was, the clips and some pictures were not in yet, so
    // for a moment a finished still gave way to a board of empty cards.)
    // It waits five seconds at most; a board slower than that is shown as
    // it stands.
    const whole = (doc) => [...doc.querySelectorAll('.vc-node img')].every((i) => i.complete && i.naturalWidth > 0) &&
      [...doc.querySelectorAll('.vc-node video')].every((v) => v.readyState >= 2);
    frame.addEventListener('load', () => {
      const since = performance.now();
      const wait = () => {
        let doc = null;
        try { doc = frame.contentDocument; } catch { /* not this origin: show it as it stands */ }
        if (doc && !whole(doc) && performance.now() - since < 5000) return setTimeout(wait, 120);
        requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => frame.classList.add('is-ready'), 300)));
      };
      wait();
    }, { once: true });
    box.append(frame);
    fit();
  }, { rootMargin: '600px 0px' }).observe(piece);
}

// ---- the node map ----
// Each node names what it hands on (data-out) and where (data-to); the
// wires are drawn here between the cards' ports, one port on a card's left
// for each kind of thing that comes into it and one on its right for what
// leaves, every one the board's own colour for its cargo (audio, which the
// key leaves out, a quiet grey). The places are read with offsets, which
// leave out the cards' rise and their glow, so a wire is drawn to where its
// port rests, not to where it is passing.
const CARGO = { text: '#9b9cf1', image: '#8bd6d9', video: '#ffb366', model3d: '#7cc0e8', audio: '#bcc6cc' };
const SVG_NS = 'http://www.w3.org/2000/svg';
for (const map of document.querySelectorAll('[data-nodemap]')) {
  const board = map.querySelector('.cs-nodemap-board');
  const svg = map.querySelector('.cs-nodemap-wires');
  const nodes = [...map.querySelectorAll('[data-node]')];
  const byId = new Map(nodes.map((li) => [li.dataset.node, li]));
  const edges = [];
  for (const from of nodes) {
    for (const id of (from.dataset.to || '').split(/\s+/).filter(Boolean)) {
      const to = byId.get(id);
      if (to) edges.push({ from, to, cargo: from.dataset.out });
    }
  }
  const port = (li, side, cargo) => {
    const p = document.createElement('i');
    p.className = `cs-nodemap-port is-${side}`;
    p.style.setProperty('--p', CARGO[cargo]);
    li.querySelector('.cs-palette-ico').append(p);
    return p;
  };
  const outs = new Map();
  const ins = new Map();
  for (const li of nodes) {
    if (li.dataset.to) outs.set(li, port(li, 'out', li.dataset.out));
    const kinds = [...new Set(edges.filter((e) => e.to === li).map((e) => e.cargo))];
    kinds.forEach((k, i) => {
      const p = port(li, 'in', k);
      p.style.setProperty('--dy', String((i - (kinds.length - 1) / 2) * 16));
      ins.set(`${li.dataset.node}:${k}`, p);
    });
  }
  for (const e of edges) {
    const k = getComputedStyle(e.from).getPropertyValue('--c').trim() || '0';
    for (const cls of ['cs-nodemap-wire', 'cs-nodemap-spark']) {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('class', cls);
      path.setAttribute('pathLength', '1');
      path.style.setProperty('--p', CARGO[e.cargo]);
      path.style.setProperty('--k', k);
      svg.append(path);
      (e.paths ||= []).push(path);
    }
  }
  const centre = (p) => {
    const card = p.offsetParent;
    const li = card.offsetParent;
    return [li.offsetLeft + card.offsetLeft + p.offsetLeft + p.offsetWidth / 2, li.offsetTop + card.offsetTop + p.offsetTop];
  };
  const draw = () => {
    if (!outs.size || !board.offsetWidth || getComputedStyle(svg).display === 'none') return;
    svg.setAttribute('viewBox', `0 0 ${board.offsetWidth} ${board.offsetHeight}`);
    for (const e of edges) {
      const [x1, y1] = centre(outs.get(e.from));
      const [x2, y2] = centre(ins.get(`${e.to.dataset.node}:${e.cargo}`));
      const dx = Math.max(28, (x2 - x1) * 0.45);
      const d = `M${x1.toFixed(1)} ${y1.toFixed(1)}C${(x1 + dx).toFixed(1)} ${y1.toFixed(1)} ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      e.paths.forEach((p) => p.setAttribute('d', d));
    }
  };
  new ResizeObserver(draw).observe(board);
  document.fonts?.ready.then(draw);
  draw();

  // a node pointed at: its whole chain, up the wires and down them
  const walk = (li, dir, seen) => {
    for (const e of edges) {
      const next = dir === 'up' ? (e.to === li ? e.from : null) : (e.from === li ? e.to : null);
      if (!next) continue;
      e.paths.forEach((p) => p.classList.add('is-chain'));
      if (!seen.has(next)) { seen.add(next); walk(next, dir, seen); }
    }
    return seen;
  };
  for (const li of nodes) {
    li.addEventListener('pointerenter', () => {
      const chain = new Set([li, ...walk(li, 'up', new Set()), ...walk(li, 'down', new Set())]);
      chain.forEach((n) => n.classList.add('is-chain'));
      li.classList.add('is-traced');
      map.classList.add('is-tracing');
    });
    li.addEventListener('pointerleave', () => {
      map.classList.remove('is-tracing');
      map.querySelectorAll('.is-chain, .is-traced').forEach((n) => n.classList.remove('is-chain', 'is-traced'));
    });
  }

  if (reduced()) continue;
  new IntersectionObserver(([e]) => map.classList.toggle('is-running', e.isIntersecting), { threshold: 0.3 }).observe(map);
}

// ---- what shipped ----
// Vicino's results: the three chapters as three nodes, each wired from its
// output handle into the next one's input. Side by side the wire is the
// board's own curve; stacked, on a phone or a narrow window, it leaves the
// right edge, runs down the margin, crosses the gap and comes into the
// next node from its left, as the wire in Canvas's manual build does
// (a curve between the two handles would have cut across both cards).
// Places are read with offsets, which leave out the rise. The run along
// it is the stylesheet's (css/case.css, what shipped); here, only whether
// the board is in view, for the spark that runs the wires after.
for (const ship of document.querySelectorAll('[data-shipped]')) {
  const svg = ship.querySelector('.cs-shipped-wires');
  const nodes = [...ship.querySelectorAll('.cs-shipped-node')];
  const links = nodes.slice(1).map((to, i) => {
    const from = nodes[i];
    const paths = ['cs-shipped-wire', 'cs-shipped-spark'].map((cls) => {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('class', cls);
      path.setAttribute('pathLength', '1');
      path.style.setProperty('--p', from.style.getPropertyValue('--p'));
      path.style.setProperty('--i', String(i));
      svg.append(path);
      return path;
    });
    return { out: from.querySelector('.cs-shipped-port.is-out:not(.is-free)'), in: to.querySelector('.cs-shipped-port.is-in'), paths };
  });
  const at = (p) => [p.offsetParent.offsetLeft + p.offsetLeft + p.offsetWidth / 2, p.offsetParent.offsetTop + p.offsetTop + p.offsetHeight / 2];
  const n = (v) => v.toFixed(1);
  const draw = () => {
    if (!ship.offsetWidth) return;
    svg.setAttribute('viewBox', `0 0 ${ship.offsetWidth} ${ship.offsetHeight}`);
    const k = u();
    for (const link of links) {
      const [x1, y1] = at(link.out);
      const [x2, y2] = at(link.in);
      let d;
      if (x2 > x1 + 8) {
        const dx = Math.max(12, (x2 - x1) * 0.5);
        d = `M${n(x1)} ${n(y1)}C${n(x1 + dx)} ${n(y1)} ${n(x2 - dx)} ${n(y2)} ${n(x2)} ${n(y2)}`;
      } else {
        const from = link.out.offsetParent;
        const gap = (from.offsetTop + from.offsetHeight + link.in.offsetParent.offsetTop) / 2;
        const m = 15 * k;
        const r = Math.min(10 * k, m - 2);
        const xr = x1 + m;
        const xl = x2 - m;
        d = `M${n(x1)} ${n(y1)}H${n(xr - r)}Q${n(xr)} ${n(y1)} ${n(xr)} ${n(y1 + r)}V${n(gap - r)}Q${n(xr)} ${n(gap)} ${n(xr - r)} ${n(gap)}`
          + `H${n(xl + r)}Q${n(xl)} ${n(gap)} ${n(xl)} ${n(gap + r)}V${n(y2 - r)}Q${n(xl)} ${n(y2)} ${n(xl + r)} ${n(y2)}H${n(x2)}`;
      }
      link.paths.forEach((p) => p.setAttribute('d', d));
    }
  };
  new ResizeObserver(draw).observe(ship);
  document.fonts?.ready.then(draw);
  draw();
  if (reduced()) continue;
  new IntersectionObserver(([e]) => ship.classList.toggle('is-running', e.isIntersecting), { threshold: 0.3 }).observe(ship);
  // the run done, the numbers' turns are over (a number rolls again when
  // the window's width changes its size, and should not wait its turn)
  const done = () => {
    if (!ship.classList.contains('is-risen')) return;
    ran.disconnect();
    setTimeout(() => ship.classList.add('is-ran'), 4600);
  };
  const ran = new MutationObserver(done);
  ran.observe(ship, { attributes: true, attributeFilter: ['class'] });
  done();
}

// ---- the orbit ----
// Canvas's head: each model's card wired into the name's port for what it
// carries, from the port on the card's left edge, drawn wherever the two
// rest. The name's ports stand on its card and the models in the ring laid
// beside it, so each place is read into the ring's frame. Places are read
// with offsets, which leave out the cards' rise.
for (const orbit of document.querySelectorAll('[data-orbit]')) {
  const ring = orbit.querySelector('.cs-orbit-ring');
  const pill = orbit.querySelector('.cs-orbit-pill');
  const svg = ring.querySelector('.cs-orbit-wires');
  const mid = (p) => [p.offsetLeft + p.offsetWidth / 2, p.offsetTop + p.offsetHeight / 2];
  const wires = [...ring.querySelectorAll('.cs-tool')].map((tool) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('pathLength', '1');
    path.style.setProperty('--p', tool.style.getPropertyValue('--p'));
    path.style.setProperty('--k', tool.style.getPropertyValue('--k'));
    svg.append(path);
    // a card can ask for its wire to pass under a card before it: the wire
    // comes down to a low point (--dip, in the card's heights below the
    // card's own line; at --turn, the share of the way out) and curves back
    // up into the card from there
    const dip = parseFloat(tool.style.getPropertyValue('--dip')) || 0;
    const turn = parseFloat(tool.style.getPropertyValue('--turn')) || 0.45;
    return { tool, port: pill.querySelector(`.cs-orbit-port[data-port="${tool.dataset.port}"]`), path, dip, turn };
  });
  const draw = () => {
    if (!ring.offsetWidth || getComputedStyle(svg).display === 'none') return;
    svg.setAttribute('viewBox', `0 0 ${ring.offsetWidth} ${ring.offsetHeight}`);
    for (const w of wires) {
      const [px, py] = mid(w.port);
      const x1 = pill.offsetLeft + px - ring.offsetLeft;
      const y1 = pill.offsetTop + py - ring.offsetTop;
      const [cx, cy] = mid(w.tool.querySelector('i'));
      const x2 = w.tool.offsetLeft + cx;
      const y2 = w.tool.offsetTop + cy;
      const f = (n) => n.toFixed(1);
      // one level run from a to b, leaving and arriving flat
      const run = (xa, ya, xb, yb) => {
        const dx = Math.max(16, (xb - xa) * 0.5);
        return `C${f(xa + dx)} ${f(ya)} ${f(xb - dx)} ${f(yb)} ${f(xb)} ${f(yb)}`;
      };
      let d = `M${f(x1)} ${f(y1)}`;
      if (w.dip) {
        const xl = x1 + (x2 - x1) * w.turn;
        const yl = y2 + w.dip * w.tool.offsetHeight;
        d += run(x1, y1, xl, yl) + run(xl, yl, x2, y2);
      } else d += run(x1, y1, x2, y2);
      w.path.setAttribute('d', d);
    }
  };
  new ResizeObserver(draw).observe(orbit);
  new ResizeObserver(draw).observe(ring);
  document.fonts?.ready.then(draw);
  draw();
}

// ---- zoom ----
// One dialog for the page. A press on a picture marked data-zoom opens it at
// the size of the window over a frosted page; where the browser can carry a
// view, the picture itself grows out of its place into the dialog and shrinks
// back into it on the way out. Its words (its alt, or data-zoom-cap) stand
// under it, small. A press anywhere, Escape, or the close button puts it back.
const zoomables = [...document.querySelectorAll('[data-zoom]')];
if (zoomables.length) {
  const dialog = document.createElement('dialog');
  dialog.className = 'cs-zoom';
  dialog.setAttribute('aria-label', 'Picture, opened out');
  dialog.innerHTML = '<img alt="" /><p class="cs-zoom-cap"></p>'
    + '<button type="button" class="cs-zoom-close" aria-label="Close"><svg viewBox="-2 -2 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg></button>';
  document.body.append(dialog);
  const big = dialog.querySelector('img');
  const cap = dialog.querySelector('.cs-zoom-cap');
  let from = null;
  const carry = () => document.startViewTransition && !reduced();
  const name = (el, on) => { el.style.viewTransitionName = on ? 'cs-zoom' : ''; };

  async function open(img) {
    from = img;
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    big.classList.toggle('is-phone', img.classList.contains('cs-phone') || img.hasAttribute('data-zoom-phone'));
    cap.textContent = img.dataset.zoomCap || img.alt || '';
    if (!carry()) { dialog.showModal(); return; }
    // the same file as the one pressed, so it is cached; decoded first, or
    // the carried view would grow out of an empty frame
    await big.decode().catch(() => {});
    name(img, true);
    const t = document.startViewTransition(() => {
      name(img, false);
      name(big, true);
      dialog.showModal();
    });
    t.finished.finally(() => name(big, false));
  }
  function shut() {
    if (!dialog.open) return;
    if (!carry() || !from?.isConnected) { dialog.close(); return; }
    name(big, true);
    const back = from;
    const t = document.startViewTransition(() => {
      name(big, false);
      name(back, true);
      dialog.close();
    });
    t.finished.finally(() => name(back, false));
  }
  for (const img of zoomables) {
    // a picture to open is a control: say so, and let a keyboard open it
    if (!img.closest('a, button')) {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', `Open the picture: ${img.alt || 'enlarge'}`);
    }
    img.addEventListener('click', (e) => { e.preventDefault(); open(img); });
    img.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img); }
    });
  }
  dialog.addEventListener('click', shut);
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
  dialog.addEventListener('close', () => from?.focus({ preventScroll: true }));
}

// ---- the theater ----
// A film marked data-theater (PantryPal's, beside its question) loops small
// and silent while it is in view, and stands still on its poster under
// reduced motion. Pressed, it opens to the window over the frosted page in
// a dialog of its own, dressed as zoom's (above): the whole film this time
// (the file data-theater names), with its sound and its controls, from
// where the loop had got to, so a reader can carry on or scrub back. A
// press outside it, Escape, or the close button puts it back, and the loop
// runs on. A film marked data-still as well (Vicino's) does not loop: it
// stands on its poster until it is pressed, and opens from the top. (It
// grew out of its place as a picture does, a carried view; a
// playing video does not carry, and the little loop was left standing over
// the big one.)
for (const film of document.querySelectorAll('[data-theater]')) {
  const loop = film.querySelector('video');
  const run = () => { loop.preload = 'auto'; loop.play().catch(() => {}); };
  const onScreen = () => {
    const r = film.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;
  };
  const dialog = document.createElement('dialog');
  dialog.className = 'cs-zoom cs-theater';
  // a film wider than it is tall is held by its width (css/case.css)
  if (loop.width > loop.height) dialog.classList.add('is-wide');
  dialog.setAttribute('aria-label', 'The film, with sound');
  dialog.innerHTML = '<video controls playsinline preload="none"></video>'
    + '<button type="button" class="cs-zoom-close" aria-label="Close"><svg viewBox="-2 -2 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg></button>';
  document.body.append(dialog);
  const big = dialog.querySelector('video');
  big.poster = loop.poster;
  big.src = film.dataset.theater;

  const still = 'still' in film.dataset;
  if (!reduced() && !still) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !dialog.open) run(); else loop.pause();
    }).observe(film);
  }

  film.addEventListener('click', () => {
    const at = loop.currentTime;
    loop.pause();
    dialog.showModal();
    // played inside the press, so the browser lets it play with its sound;
    // it is sent to the loop's moment once it knows its own length (a time
    // set before then is dropped), and from the top if that is past its end
    big.muted = false;
    const seek = () => { big.currentTime = at < big.duration - 1 ? at : 0; };
    if (big.readyState >= HTMLMediaElement.HAVE_METADATA) seek();
    else big.addEventListener('loadedmetadata', seek, { once: true });
    big.play().catch(() => {});
  });
  const shut = () => { if (dialog.open) dialog.close(); };
  dialog.querySelector('.cs-zoom-close').addEventListener('click', shut);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) shut(); });
  dialog.addEventListener('close', () => {
    big.pause();
    film.focus({ preventScroll: true });
    if (!reduced() && !still && onScreen()) run();
  });
}

// ---- the wired sentence ----
// Vicino's opening sentence ends on a node, set as one (css/case.css, the
// sentence as a small workflow), and that node is wired into the film's
// Video node beside it: a wire drawn here, from the node's output port to
// an input port added to the Video node's left edge, laid out again as the
// lane changes size and while the film lifts under a pointer. Only where
// the two stand side by side is it drawn (.is-beside). The first time the
// sentence is in view the wire draws itself across (.is-joined), and the
// board runs once (.is-flowing), as css/case.css sets out; pointed at, the
// sentence or the film runs it again. Under reduced motion the wire is
// simply there, and nothing runs.
const wired = document.querySelector('.cs-intro-lede:has(.cs-intro-lead.is-wired)');
if (wired) {
  const sentence = wired.querySelector('.cs-intro-lead');
  const node = wired.querySelector('.cs-lead-node');
  const card = wired.querySelector('.cs-intro-film.is-drop');
  if (node && card) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'cs-lede-wire');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<defs><linearGradient id="cs-lede-ink"><stop offset="0" stop-color="#5cc3c8" /><stop offset="1" stop-color="#ffb366" /></linearGradient></defs>'
      + '<path class="is-line" pathLength="1" /><path class="is-pulse" pathLength="1" />';
    wired.prepend(svg);
    wired.classList.add('has-wire');
    const port = document.createElement('span');
    port.className = 'cs-drop-port';
    port.setAttribute('aria-hidden', 'true');
    card.append(port);
    const paths = svg.querySelectorAll('path');
    const lay = () => {
      const o = wired.getBoundingClientRect();
      const a = node.getBoundingClientRect();
      const beside = card.getBoundingClientRect().left > a.right + 24;
      wired.classList.toggle('is-beside', beside);
      if (!beside) return;
      const b = port.getBoundingClientRect();
      const x1 = a.right - o.left;
      const y1 = a.top + a.height / 2 - o.top;
      const x2 = b.left + b.width / 2 - o.left;
      const y2 = b.top + b.height / 2 - o.top;
      // it turns in the clear, past the end of the sentence's longest line,
      // so it never crosses a word on its way up to the film
      const words = document.createRange();
      words.selectNodeContents(sentence);
      let right = a.right;
      for (const r of words.getClientRects()) right = Math.max(right, r.right);
      const xm = Math.min(x2 - 12, right - o.left + (b.left - right) * 0.62);
      // never quite level, so the gradient, which is laid across the wire's
      // own box, always has a box to lie across
      const f = (n) => n.toFixed(1);
      const d = `M${f(x1)} ${f(y1)} C${f(xm)} ${f(y1)} ${f(xm)} ${f(y2 + 0.5)} ${f(x2)} ${f(y2 + 0.5)}`;
      paths.forEach((p) => p.setAttribute('d', d));
    };
    // while the film lifts or settles under a pointer, the wire follows it
    let following = 0;
    const follow = () => {
      const until = performance.now() + 900;
      cancelAnimationFrame(following);
      const step = () => { lay(); if (performance.now() < until) following = requestAnimationFrame(step); };
      step();
    };
    const run = () => {
      if (reduced() || !wired.classList.contains('is-joined')) return;
      wired.classList.remove('is-flowing');
      void wired.offsetWidth;
      wired.classList.add('is-flowing');
    };
    wired.addEventListener('animationend', (e) => {
      if (e.animationName === 'cs-glint-pass') wired.classList.remove('is-flowing');
    });
    new ResizeObserver(lay).observe(wired);
    document.fonts?.ready.then(lay);
    card.addEventListener('pointerenter', follow);
    card.addEventListener('pointerleave', follow);
    if (matchMedia('(hover: hover)').matches) {
      wired.addEventListener('pointerenter', () => { if (!wired.classList.contains('is-flowing')) run(); });
    }
    const join = () => { lay(); wired.classList.add('is-joined'); setTimeout(run, 900); };
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (reduced()) { lay(); wired.classList.add('is-joined'); return; }
      // after the sentence's own marks are in (css/case.css), and the
      // film has risen into its place
      setTimeout(() => { follow(); join(); }, 1750);
    }, { threshold: 0.35 }).observe(wired);
  }
}

// ---- the light ----
// Which lit tile the pointer is over, and where on it, written once a frame
// as --mx and --my (css/case.css .cs-lit::before). Only a pointer that hovers
// lights anything: a finger lifts off the glass.
// Where the browser can animate a pseudo-element, the bloom is a disc that
// is moved, not a gradient that is painted again (css/case.css,
// html.lit-glides): each tile's ::before holds one animation of a single
// keyframe, and a move only swaps that keyframe. That reaches the bloom
// alone. Writing --mx and --my on the tile, as before, restyled everything
// in the tile (custom properties are inherited) and painted the whole tile
// again, every frame the pointer moved; a stat still does, as its bloom is
// still painted (it does not clip its corners, so a disc would show past
// them).
if (matchMedia('(hover: hover)').matches) {
  const glides = typeof KeyframeEffect === 'function' && 'pseudoElement' in KeyframeEffect.prototype;
  if (glides) document.documentElement.classList.add('lit-glides');
  const blooms = new WeakMap();
  let lit = null;
  let px = 0;
  let py = 0;
  let queued = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    lit = e.target.closest?.('.cs-lit') || null;
    if (!lit) return;
    px = e.clientX;
    py = e.clientY;
    if (queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      if (!lit) return;
      const r = lit.getBoundingClientRect();
      const x = (px - r.left).toFixed(1);
      const y = (py - r.top).toFixed(1);
      if (glides && !lit.classList.contains('cs-stat')) {
        const at = [{ translate: `${x}px ${y}px` }];
        const bloom = blooms.get(lit);
        if (bloom) bloom.effect.setKeyframes(at);
        else blooms.set(lit, lit.animate(at, { pseudoElement: '::before', duration: 0, fill: 'forwards' }));
      } else {
        lit.style.setProperty('--mx', `${x}px`);
        lit.style.setProperty('--my', `${y}px`);
      }
    });
  }, { passive: true });
}

// ---- belts ----
// [data-belts] deals the pictures in the list beside it (.cs-belt-src, which
// stays for a reader) onto three belts that run against each other. Each row
// is doubled, so a run of one copy's width comes back to where it began and
// the belt never shows a seam. The copies are only pictures.
for (const belts of document.querySelectorAll('[data-belts]')) {
  const src = belts.parentElement.querySelector('.cs-belt-src');
  if (!src) continue;
  const pics = [...src.querySelectorAll('img')];
  const rows = 3;
  for (let r = 0; r < rows; r++) {
    const belt = document.createElement('div');
    belt.className = 'cs-belt';
    const row = document.createElement('div');
    row.className = `cs-belt-row${r % 2 ? ' is-back' : ''}`;
    row.style.setProperty('--dur', `${64 + r * 14}s`);
    const mine = pics.filter((_, i) => i % rows === r);
    for (const pass of [0, 1]) {
      for (const p of mine) {
        const img = p.cloneNode();
        img.alt = '';
        img.loading = pass ? 'lazy' : p.loading;
        row.append(img);
      }
    }
    belt.append(row);
    belts.append(belt);
  }
}

// ---- the reel ----
// [data-reel]: on a wide window the reel's view stands still in the window
// (css position: sticky) for as long as it takes to pan the whole row across
// it, and the row's offset is read straight off how far the page has been
// scrolled through that stretch: down moves it left, up moves it back. The
// stretch is as long as the pan, so a screen crosses the window at the speed
// the page scrolls, or shorter by the reel's data-speed, for a long row
// (the Ship chapter's thirteen screens run 1.6 times the page's pace).
// Narrower, or under reduced motion, the row scrolls sideways under a
// finger and the bar follows that instead.
//   A reel's row can change under it (the Ship chapter's switch turns it to
// the prototype's six), so the row is measured again whenever its own size
// changes; while the reel is marked data-hold the stretch keeps the length
// it had, and the shorter row pans across the same stretch, so the page
// under the reader never jumps.
//   Arrows in it ([data-reel-step], -1 and 1) move it a screen at a time, or
// glide it while held: pinned, by scrolling the page to where the row
// would be, so the arrows and the page's own scroll stay one motion;
// otherwise by scrolling the row itself.
for (const reel of document.querySelectorAll('[data-reel]')) {
  const view = reel.querySelector('.cs-reel-view');
  const scroller = reel.querySelector('.cs-reel-scroll');
  const track = reel.querySelector('.cs-reel-track');
  const bar = reel.querySelector('.cs-reel-bar b');
  const steps = [...reel.querySelectorAll('[data-reel-step]')];
  const wide = matchMedia('(min-width: 881px)');
  const speed = Math.max(1, parseFloat(reel.dataset.speed) || 1);
  let pan = 0;
  let run = 0;
  let queued = 0;
  const pinned = () => wide.matches && !reduced();
  const stickAt = () => parseFloat(getComputedStyle(view).top) || 0;
  // how far the row has moved, and how far it can
  const max = () => (reel.classList.contains('is-pinned') ? pan : scroller.scrollWidth - scroller.clientWidth);
  const at = () => {
    if (!reel.classList.contains('is-pinned')) return scroller.scrollLeft;
    const r = reel.getBoundingClientRect();
    return run > 0 ? Math.min(1, Math.max(0, (stickAt() - r.top) / run)) * pan : 0;
  };
  function paint() {
    queued = 0;
    const m = max();
    const x = at();
    if (reel.classList.contains('is-pinned')) track.style.translate = `${(-x).toFixed(1)}px 0`;
    bar?.style.setProperty('--p', m > 0 ? (x / m).toFixed(4) : '0');
    for (const b of steps) b.disabled = Number(b.dataset.reelStep) < 0 ? x <= 1 : x >= m - 1;
  }
  function measure() {
    const on = pinned();
    reel.classList.toggle('is-pinned', on);
    if (on) scroller.scrollLeft = 0;
    track.style.translate = '';
    pan = on ? Math.max(0, track.scrollWidth - scroller.clientWidth) : 0;
    if (!run || !reel.hasAttribute('data-hold')) run = pan / speed;
    reel.style.setProperty('--pan', `${(on ? run : 0).toFixed(1)}px`);
    paint();
  }
  const ask = () => { if (!queued) queued = requestAnimationFrame(paint); };
  addEventListener('scroll', ask, { passive: true });
  scroller.addEventListener('scroll', ask, { passive: true });
  new ResizeObserver(measure).observe(scroller);
  new ResizeObserver(measure).observe(track);
  wide.addEventListener('change', measure);
  measure();

  // ---- its arrows ----
  // where each screen stands, as an offset of the row: the left edge of
  // every one on show, the last no further than the row can go
  const stops = () => {
    const items = [...track.children].filter((li) => li.offsetParent !== null);
    if (!items.length) return [0];
    const first = Math.min(...items.map((li) => li.offsetLeft));
    return [...new Set(items.map((li) => Math.min(li.offsetLeft - first, max())))].sort((a, b) => a - b);
  };
  const behavior = () => (reduced() ? 'auto' : 'smooth');
  function goTo(x) {
    const to = Math.min(Math.max(0, x), max());
    if (reel.classList.contains('is-pinned')) {
      const top = scrollY + reel.getBoundingClientRect().top - stickAt() + (pan > 0 ? (to / pan) * run : 0);
      scrollTo({ top, behavior: behavior() });
    } else {
      scroller.scrollTo({ left: to, behavior: behavior() });
    }
  }
  function step(dir) {
    const x = at();
    const s = stops();
    goTo(dir > 0 ? (s.find((v) => v > x + 4) ?? max()) : ([...s].reverse().find((v) => v < x - 4) ?? 0));
  }
  // held: after a beat the row glides, 900 of its pixels a second, until let go
  let hold = 0;
  let glide = 0;
  let glided = false;
  function stopHold() {
    clearTimeout(hold);
    cancelAnimationFrame(glide);
    hold = glide = 0;
    scroller.style.scrollSnapType = '';
  }
  for (const b of steps) {
    const dir = Number(b.dataset.reelStep);
    b.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      glided = false;
      try { b.setPointerCapture(e.pointerId); } catch {}
      hold = setTimeout(() => {
        glided = true;
        scroller.style.scrollSnapType = 'none';
        let last = performance.now();
        const frame = (now) => {
          // (the glide stops at the row's end, or a held arrow would scroll
          // the page on past the reel)
          if (dir > 0 ? at() >= max() - 1 : at() <= 1) { stopHold(); return; }
          const dx = dir * 900 * Math.min(0.05, (now - last) / 1000);
          last = now;
          if (reel.classList.contains('is-pinned')) {
            if (pan > 0) scrollTo({ top: scrollY + (dx / pan) * run, behavior: 'instant' });
          } else {
            scroller.scrollLeft += dx;
          }
          glide = requestAnimationFrame(frame);
        };
        glide = requestAnimationFrame(frame);
      }, 320);
    });
    const end = () => {
      if (!hold && !glide) return;
      const wasGlide = glided;
      stopHold();
      if (!wasGlide) step(dir);
    };
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', stopHold);
    b.addEventListener('lostpointercapture', stopHold);
    // a press from the keyboard arrives as a click with no pointer behind it
    b.addEventListener('click', (e) => { if (e.detail === 0) step(dir); });
  }
}

// ---- the construction ----
// [data-construct] takes a plate's guides away and puts them back.
for (const sw of document.querySelectorAll('[data-construct]')) {
  const plate = sw.closest('.cs-construct');
  sw.addEventListener('click', () => {
    const on = sw.getAttribute('aria-pressed') !== 'true';
    sw.setAttribute('aria-pressed', String(on));
    plate?.classList.toggle('is-bare', !on);
  });
}

// ---- the pantry ----
// PantryPal's question, among the things it is asked of: the app's own food
// drawings, named on the sentence's row (data-foods), set out round it on
// loose rows, as on the app's own sheet of them. Every place in a staggered
// grid that spans the window takes a drawing if one fits there clear of the
// sentence's words, the film, the chapter's opener above, the facts below
// and the rail, each with a little air round it; the rest stay empty, so the
// drawings fill whatever room the page has, at any width, and none stands
// behind a word. Each is nudged off its place, turned and sized a little by
// a fixed roll of the dice, so the shelf looks set by hand and is set the
// same way every time. It is laid out again whenever the page changes width.
// The first time it is in view the drawings come in, the nearest the
// sentence first; and a pointer moving among them makes the nearest lean
// out of its way. Under reduced motion they are simply there.
const pantry = document.querySelector('[data-foods]');
if (pantry) {
  const names = pantry.dataset.foods.trim().split(/\s+/);
  const field = document.createElement('div');
  field.className = 'cs-foods';
  field.setAttribute('aria-hidden', 'true');
  pantry.prepend(field);
  // a fixed roll of the dice: the same numbers, in the same order, each time
  const dice = (n) => {
    const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  // the names dealt once, shuffled by the same dice, so no two neighbours
  // are the same kind of thing as the list happens to run
  const deck = names.map((n, i) => [dice(i + 3), n]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const section = pantry.closest('.cs-intro');
  const rail = document.querySelector('.cs-rail-in');
  let foods = [];
  let width = 0;
  const lay = () => {
    const o = pantry.getBoundingClientRect();
    if (Math.abs(o.width - width) < 1 && foods.length) return;
    width = o.width;
    const k = u();
    const air = 14 * k;
    // the rectangles a drawing may not touch, from the lede's own corner
    const box = (el, pad = air) => {
      const r = el.getBoundingClientRect();
      return r.width ? { l: r.left - o.left - pad, t: r.top - o.top - pad, r: r.right - o.left + pad, b: r.bottom - o.top + pad } : null;
    };
    const keep = [];
    const lead = pantry.querySelector('.cs-intro-lead');
    for (const el of pantry.children) if (el !== field && el !== lead) keep.push(box(el, 10 * k));
    // the sentence by its lines, so its short last line leaves room beside it
    if (lead) {
      const range = document.createRange();
      range.selectNodeContents(lead);
      for (const line of range.getClientRects()) keep.push({ l: line.left - o.left - 12 * k, t: line.top - o.top - 2 * k, r: line.right - o.left + 12 * k, b: line.bottom - o.top + 2 * k });
    }
    const head = section?.querySelector('.cs-chapter');
    const facts = pantry.nextElementSibling;
    if (rail && rail.getBoundingClientRect().width) keep.push(box(rail, 28 * k));
    const keepClear = keep.filter(Boolean);
    const top = head ? box(head, 0).b + 10 * k : 0;
    const bottom = facts ? box(facts, 0).t - 10 * k : o.height;
    // the shelf: places on rows a drawing and a little apart, every other
    // row stepped half a place along, centred on the lede; on a phone a
    // little smaller, so a row holds seven or so
    const page = document.documentElement.clientWidth;
    const size = Math.min(Math.max(40, 52 * k), page / 8);
    const step = size * 1.14;
    // the window's edges may cut a drawing at the side, as the sheet's
    // edge does, but never by more than a third of it
    const left = -o.left - size * 0.3;
    const right = page - o.left + size * 0.3;
    const mid = o.width / 2;
    const cols = Math.ceil((right - left) / step / 2) + 1;
    const placed = [];
    const centre = { x: mid, y: o.height / 2 };
    let n = 0;
    // the things the drawings are gathered round: the sentence's lines and
    // the film. A place further than a few places from all of them stays
    // empty, so the shelf has an edge of its own on a very wide window
    // rather than running on to the window's
    const held = [...(lead ? [...(() => { const r = document.createRange(); r.selectNodeContents(lead); return r.getClientRects(); })()] : []),
      ...[...pantry.children].filter((el) => el !== field && el !== lead).map((el) => el.getBoundingClientRect())]
      .map((r) => ({ l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top }));
    const near = (cx, cy) => held.some((b) => Math.hypot(Math.max(b.l - cx, 0, cx - b.r), Math.max(b.t - cy, 0, cy - b.b)) < step * 3.4);
    const clear = (x, y, s) => x >= left && x + s <= right && y >= top && y + s <= bottom
      && !keepClear.some((b) => x < b.r && x + s > b.l && y < b.b && y + s > b.t);
    // the rows are measured off what they stand round, not off the band:
    // one row runs just over the top of the sentence and film together and
    // one just under their foot, and the rows between are spaced evenly to
    // fit, so the film, the tallest thing in the row, is framed by a full
    // row over it and under it at every width. (Spaced evenly down the
    // whole band, a row could fall half over the film's top and be cut
    // away, and the film stood in a white gap of its own.)
    const cT = Math.min(...held.map((h) => h.t));
    const cB = Math.max(...held.map((h) => h.b));
    const gapY = 12 * k + size * 0.5;
    const span = cB - cT + 2 * gapY;
    const stepY = span / Math.max(1, Math.round(span / step));
    const rowTop = cT - gapY;
    const lo = Math.ceil((top + size * 0.33 - rowTop) / stepY);
    const hi = Math.floor((bottom - size * 0.33 - rowTop) / stepY);
    for (let row = lo; row <= hi; row++) {
      for (let c = -cols; c <= cols; c++) {
        const seed = (row + 20) * 97 + c * 13 + 400;
        const jx = (dice(seed + 1) - 0.5) * step * 0.14;
        const jy = (dice(seed + 2) - 0.5) * stepY * 0.1;
        const cx = mid + (c + (((row % 2) + 2) % 2) * 0.5) * step + jx;
        const cy = rowTop + row * stepY + jy;
        if (!near(cx, cy)) continue;
        // a place that is tight takes a smaller drawing before it goes empty
        let s = size * (0.86 + dice(seed) * 0.24);
        // and never so close to the drawing beside it that the two touch:
        // the wide ones (a bunch of beans, a head of cauliflower) fill their
        // boxes to the edge, and nudged toward each other they ran together
        const apart = (x, y, s) => placed.every((q) => Math.hypot(x + s / 2 - (q.x + q.s / 2), y + s / 2 - (q.y + q.s / 2)) >= (s + q.s) * 0.5 + 7 * k);
        while (s >= size * 0.66 && !(clear(cx - s / 2, cy - s / 2, s) && apart(cx - s / 2, cy - s / 2, s))) s *= 0.9;
        if (s < size * 0.66) continue;
        const x = cx - s / 2;
        const y = cy - s / 2;
        placed.push({ x, y, s, r: (dice(seed + 3) - 0.5) * 22, w: (dice(seed + 4) > 0.5 ? 1 : -1) * (6 + dice(seed + 5) * 6), d: Math.hypot(cx - centre.x, (cy - centre.y) * 1.6) });
      }
    }
    // dealt in reading order, so the same place always holds the same thing
    // at a given width; on a window wide enough to hold more places than
    // there are drawings, the deck goes round again, its repeats a few rows
    // and most of a window apart
    const far = Math.max(1, ...placed.map((p) => p.d));
    field.replaceChildren(...placed.map((p, i) => {
      const food = document.createElement('span');
      food.className = 'cs-food';
      food.style.cssText = `--x:${p.x.toFixed(1)}px;--y:${p.y.toFixed(1)}px;--s:${p.s.toFixed(1)}px;--r:${p.r.toFixed(1)}deg;--w:${p.w.toFixed(1)}deg;--d:${Math.round(120 + (p.d / far) * 520)}ms`;
      const img = document.createElement('img');
      // a name is a drawing in app/art/, or, given with its folder, in
      // another of the app's (the radish, from app/drawn/)
      const name = deck[(n++) % deck.length];
      img.src = `assets/case/pantrypal/app/${name.includes('/') ? name : `art/${name}`}.webp`;
      img.alt = '';
      img.decoding = 'async';
      img.loading = 'lazy';
      img.draggable = false;
      food.append(img);
      return food;
    }));
    foods = [...field.children].map((el, i) => ({ el, img: el.firstChild, cx: placed[i].x + placed[i].s / 2, cy: placed[i].y + placed[i].s / 2 }));
  };
  lay();
  new ResizeObserver(() => lay()).observe(pantry);
  addEventListener('resize', () => { width = 0; lay(); });
  document.fonts?.ready.then(() => { width = 0; lay(); });
  // in, the first time the shelf is in view
  new IntersectionObserver((entries, io) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    field.classList.add('is-out');
  }, { threshold: 0.25 }).observe(pantry);
  // a pointer among them: the nearest lean away from it, more the nearer
  let frame = 0;
  let at = null;
  const lean = () => {
    frame = 0;
    const o = pantry.getBoundingClientRect();
    const reach = 150 * u();
    for (const f of foods) {
      let nx = 0;
      let ny = 0;
      if (at) {
        const dx = f.cx - (at.x - o.left);
        const dy = f.cy - (at.y - o.top);
        const dist = Math.hypot(dx, dy);
        if (dist < reach && dist > 0) {
          const push = (1 - dist / reach) ** 2 * 18 * u();
          nx = (dx / dist) * push;
          ny = (dy / dist) * push;
        }
      }
      f.img.style.setProperty('--nx', `${nx.toFixed(1)}px`);
      f.img.style.setProperty('--ny', `${ny.toFixed(1)}px`);
    }
  };
  const follow = (e) => {
    if (reduced() || e.pointerType === 'touch') return;
    at = e.type === 'pointerleave' ? null : { x: e.clientX, y: e.clientY };
    if (!frame) frame = requestAnimationFrame(lean);
  };
  section?.addEventListener('pointermove', follow);
  section?.addEventListener('pointerleave', follow);
}
