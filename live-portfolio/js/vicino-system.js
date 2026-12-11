// vicino-system.js — Vicino's System chapter: Canvas, read for the rules it
// had already made, the rules set out beside a camera on the board, and the
// rules wired into the three files Pulse's design system is
// (css/vicino-system.css).
//
//   the reading   the first time the board comes into view a cursor reads
//                 it, going to each choice in turn and selecting it, every
//                 other part the rule names outlined, the rest of the board
//                 falling back, and a label naming the token it became
//   the camera    beside the nine in 2.1, the board again, flown to each
//                 rule's part as the rule comes to the middle of the window
//                 (or is pointed at), the part selected and labelled, and a
//                 wire run from it out of the camera into the rule
//   the wiring    the first time the files come into view, a wire is drawn
//                 from each of the nine into every file it became part of,
//                 each from a handle of its own into a handle of its own, as
//                 Canvas wires, and each file's lines print in as they land
//   following     a rule pointed at, focused or chosen lights everywhere at
//                 once: its row, its part on the board, its wires and the
//                 very lines it became; a file pointed at lights every rule
//                 that feeds it; a line pointed at lights the rule it holds
//
// Nothing is numbered: a rule is pointed at where it stands, and named. The
// reading is watched, not driven: the pointer passing over the board while
// it plays does nothing; a press skips to its end. Without the script the
// rules and the files stand whole; without motion, everything simply is.

import { reduced } from './motion.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const W = 864; // the board's own width and height, in its own units
const H = 470;
const GLIDE = 540; // the cursor's move from one part to the next
const HOLD = 700; // and how long it stays on one
const FLY = 1150; // the camera's flight, as css/vicino-system.css has it
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const num = (n) => String(Math.round(n * 1000) / 1000);
const place = (el, vars) => { for (const [k, v] of Object.entries(vars)) el.style.setProperty(`--${k}`, num(v)); };

const stage = document.querySelector('[data-sys-board]');
const ledger = document.querySelector('[data-sys-table]');
const bench = document.querySelector('[data-sys-files]');
if (stage && ledger && bench) system();

function system() {
  const tiles = [stage, ledger, bench];
  const still = reduced();
  let pinned = null; // the rule chosen in 2.1, lit until chosen again

  // ---- the rules, as 2.1 has them, and the row after them that says
  // there are more ----
  const steps = [...ledger.querySelectorAll('.cs-sys-steps > li[data-rule]')];
  const more = ledger.querySelector('.cs-sys-steps > li[data-more]');
  const rows = more ? [...steps, more] : steps;
  const keys = steps.map((li) => li.dataset.rule);
  const stepOf = new Map(steps.map((li) => [li.dataset.rule, li]));
  const specOf = (key) => stepOf.get(key).querySelector('.cs-sys-spec');
  more?.querySelectorAll('.cs-sys-spec > i').forEach((t, i) => t.style.setProperty('--k', String(i)));

  // ---- the board, and where on it each rule was taken from ----
  const board = stage.querySelector('.cs-sys-board');
  const marks = board.querySelector('.cs-sys-marks');
  const veil = marks.querySelector('.cs-sys-veil');
  const holes = veil.querySelector('mask g');
  const cursor = marks.querySelector('.cs-sys-cursor');
  veil.setAttribute('viewBox', `0 0 ${W} ${H}`);
  veil.setAttribute('preserveAspectRatio', 'none');
  const bu = () => board.clientWidth / W || 1;
  const target = (key) => board.querySelector(`[data-lens="${key}"]`) ?? board.querySelector(`[data-mark~="${key}"]`);
  // a part's box in the board's own units, a little clear of its corners
  const boxOf = (el, pad = 0) => {
    const u = bu();
    const b = board.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const corner = (parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0) / u;
    const box = { x: (r.left - b.left) / u - pad, y: (r.top - b.top) / u - pad, w: r.width / u + pad * 2, h: r.height / u + pad * 2 };
    box.r = Math.min(corner + pad, box.h / 2);
    return box;
  };

  // a selection, as a design tool draws one: a box, its four corners, and a
  // label under its foot with the token (a swatch before it, for a colour)
  const selection = () => {
    const sel = document.createElement('span');
    sel.className = 'cs-sys-sel';
    sel.innerHTML = '<i></i><i></i><i></i><i></i><span class="cs-sys-tag"></span>';
    return sel;
  };
  const label = (sel, key) => {
    const tag = sel.querySelector('.cs-sys-tag');
    const text = stepOf.get(key).dataset.tag;
    const hex = text.match(/#[0-9a-f]{6}/i);
    tag.replaceChildren();
    if (hex) {
      const sw = document.createElement('i');
      sw.style.setProperty('--c', hex[0]);
      tag.append(sw);
    }
    tag.append(text);
    return tag;
  };
  // the label goes over its selection where there is room inside the
  // frame, under it where there is not, and is kept from the frame's sides.
  // It is placed from where the selection will stand, in the frame's
  // pixels, and never measured off the page: a camera that has just landed
  // can still be drawing a frame of its flight.
  const settle = (tag, x, y, fw) => {
    const w = tag.offsetWidth;
    const h = tag.offsetHeight;
    tag.classList.toggle('is-down', y - 7 - h < 6);
    const left = x - 1;
    tag.style.marginLeft = `${Math.round(Math.max(0, 6 - left) - Math.max(0, left + w - (fw - 6)))}px`;
  };

  // ---- showing a rule on the board ----
  let shown = null;
  const show = (key) => {
    shown = key;
    marks.querySelectorAll('.cs-sys-out, .cs-sys-sel').forEach((n) => n.remove());
    holes.replaceChildren();
    marks.classList.toggle('is-on', !!key);
    if (!key) return;
    const main = target(key);
    const hole = (box) => {
      const rect = document.createElementNS(SVG_NS, 'rect');
      for (const [k, v] of Object.entries({ x: box.x, y: box.y, width: box.w, height: box.h, rx: box.r })) rect.setAttribute(k, num(v));
      holes.append(rect);
    };
    for (const el of board.querySelectorAll(`[data-mark~="${key}"]`)) {
      if (el === main) continue;
      const box = boxOf(el, 3);
      hole(box);
      const out = document.createElement('span');
      out.className = 'cs-sys-out';
      place(out, box);
      marks.insertBefore(out, cursor);
    }
    const m = boxOf(main, 5);
    hole(m);
    const sel = selection();
    place(sel, m);
    marks.insertBefore(sel, cursor);
    const k = board.clientWidth / W;
    settle(label(sel, key), m.x * k, m.y * k, board.clientWidth);
  };

  // ---- the reading ----
  let state = 'fresh';
  let run = 0;
  const aimCursor = (key) => {
    const m = boxOf(target(key));
    place(cursor, { cx: m.x + m.w * 0.66, cy: m.y + m.h * 0.58 });
  };
  const finish = () => {
    state = 'read';
    cursor.classList.remove('is-on', 'is-press');
    stage.classList.add('is-done');
    show(pinned);
  };
  const read = async () => {
    const me = ++run;
    state = 'reading';
    stage.classList.remove('is-done');
    place(cursor, { cx: W - 60, cy: H - 40 });
    cursor.classList.add('is-on');
    await wait(260);
    for (const key of keys) {
      if (me !== run) return;
      aimCursor(key);
      await wait(GLIDE);
      if (me !== run) return;
      cursor.classList.add('is-press');
      await wait(130);
      cursor.classList.remove('is-press');
      show(key);
      await wait(HOLD);
    }
    if (me !== run) return;
    show(null);
    place(cursor, { cx: W - 60, cy: H - 40 });
    await wait(GLIDE);
    if (me !== run) return;
    finish();
  };
  // a press during the reading: to its end, at once
  const skip = () => {
    if (state !== 'reading') return;
    run++;
    finish();
  };

  // ---- the camera ----
  // The board again, without its marks, holding a selection of its own. It
  // is never scaled up: it zooms by its unit, so it draws sharp at every
  // size; it always covers the camera, and comes as close to a part as lets
  // the part fill a little over half of it.
  const cam = ledger.querySelector('.cs-sys-cam');
  const lens = cam.querySelector('.cs-sys-lens');
  const copy = board.cloneNode(true);
  copy.removeAttribute('role');
  copy.removeAttribute('aria-label');
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  copy.querySelector('.cs-sys-marks')?.remove();
  copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  const csel = selection();
  copy.append(csel);
  lens.append(copy);
  const boxes = new Map();
  const boxFor = (key) => {
    if (!boxes.has(key)) boxes.set(key, boxOf(target(key), 5));
    return boxes.get(key);
  };
  // every part of the board, marked in the camera when it pulls back for
  // the rest: measured once, in the board's own units, and lit in a sweep
  // from its top left
  const PARTS = '.cs-sys-brand, .cs-sys-pills > span, .cs-sys-rail > :is(i, b), .cs-sys-node, .cs-sys-head > :is(i, b, em), .cs-sys-well, .cs-sys-gen, .cs-sys-bar, .cs-sys-port, .cs-sys-tools > :is(i, b)';
  const many = document.createElement('span');
  many.className = 'cs-sys-many';
  copy.append(many);
  const markAll = () => {
    const found = [...board.querySelectorAll(PARTS)].map((el) => boxOf(el, 1.5)).filter((b) => b.w > 0 && b.h > 0);
    found.sort((a, b) => a.x + a.y * 0.6 - (b.x + b.y * 0.6));
    many.replaceChildren(...found.map((b, k) => {
      const m = document.createElement('span');
      place(m, { ...b, k });
      return m;
    }));
  };
  let now = null;
  let landed = 0;
  const frame = (key) => {
    const cw = cam.clientWidth;
    const ch = cam.clientHeight;
    const cover = Math.max(cw / W, ch / H);
    if (!key) return { z: cover, tx: (cw - W * cover) / 2, ty: (ch - H * cover) / 2 };
    if (key === 'more') {
      const z = Math.min(cw / W, ch / H) * 0.94;
      return { z, tx: (cw - W * z) / 2, ty: (ch - H * z) / 2 };
    }
    const m = boxFor(key);
    const z = clamp(Math.min((0.46 * cw) / m.w, (0.4 * ch) / m.h), cover, 2.6);
    return {
      z,
      tx: clamp(cw / 2 - (m.x + m.w / 2) * z, cw - W * z, 0),
      ty: clamp(ch / 2 - (m.y + m.h / 2) * z, ch - H * z, 0),
    };
  };
  const aim = (key, fly = true) => {
    if (key === now && fly) return;
    now = key;
    ledger.classList.toggle('is-flying', fly && !still);
    const f = frame(key);
    copy.style.setProperty('--cz', `${num(f.z)}px`);
    copy.style.setProperty('--tx', `${Math.round(f.tx)}px`);
    copy.style.setProperty('--ty', `${Math.round(f.ty)}px`);
    const rule = key && key !== 'more' ? key : null;
    for (const li of rows) li.classList.toggle('is-now', (li.dataset.rule ?? 'more') === key);
    if (key === 'more' && !many.childElementCount) markAll();
    ledger.classList.toggle('is-many', key === 'more');
    csel.classList.toggle('is-on', !!rule);
    if (rule) {
      const m = boxFor(rule);
      place(csel, { sx: m.x, sy: m.y, sw: m.w, sh: m.h });
      label(csel, rule);
    }
    clearTimeout(landed);
    const land = () => {
      ledger.classList.remove('is-flying');
      if (rule) {
        const m = boxFor(rule);
        settle(csel.querySelector('.cs-sys-tag'), m.x * f.z + Math.round(f.tx), m.y * f.z + Math.round(f.ty), cam.clientWidth);
      }
      thread();
    };
    if (fly && !still) landed = setTimeout(land, FLY + 40);
    else land();
    follow(fly && !still ? FLY + 120 : 0);
  };

  // the wire from the camera's selection to the rule it is reading: drawn
  // again every frame of a flight, and as the page scrolls
  const strand = ledger.querySelector('.cs-sys-thread');
  const line = strand.querySelector('path');
  const dot = strand.querySelector('circle');
  const thread = () => {
    const on = !!now && now !== 'more' && getComputedStyle(ledger).display === 'grid';
    ledger.classList.toggle('is-threaded', on);
    if (!on) return;
    const t = ledger.getBoundingClientRect();
    const c = cam.getBoundingClientRect();
    const s = csel.getBoundingClientRect();
    const spec = specOf(now).getBoundingClientRect();
    const x1 = clamp(s.right, c.left + 8, c.right - 8) - t.left;
    const y1 = clamp(s.top + s.height / 2, c.top + 8, c.bottom - 8) - t.top;
    const x2 = spec.left - t.left;
    const y2 = spec.top + spec.height / 2 - t.top;
    const dx = Math.max(40, (x2 - x1) * 0.5);
    const f = (n) => n.toFixed(1);
    const d = `M${f(x1)} ${f(y1)}C${f(x1 + dx)} ${f(y1)} ${f(x2 - dx)} ${f(y2)} ${f(x2)} ${f(y2)}`;
    line.setAttribute('d', d);
    dot.setAttribute('cx', f(x1));
    dot.setAttribute('cy', f(y1));
  };
  let until = 0;
  let ticking = false;
  const follow = (ms) => {
    until = Math.max(until, performance.now() + ms);
    if (ticking) return;
    ticking = true;
    const tick = () => {
      thread();
      if (performance.now() < until) requestAnimationFrame(tick);
      else ticking = false;
    };
    requestAnimationFrame(tick);
  };

  // ---- the bench: the rules as nodes, and their wires into the files ----
  const flow = bench.querySelector('.cs-sys-flow');
  const svg = bench.querySelector('.cs-sys-wires');
  const nodes = [...bench.querySelectorAll('.cs-sys-manifold li[data-rule]')];
  const nodeOf = new Map(nodes.map((li) => [li.dataset.rule, li]));
  for (const li of nodes) li.prepend(specOf(li.dataset.rule).cloneNode(true));
  const files = [...bench.querySelectorAll('[data-file]')];
  // every line in a file, the rules it came from, and the first of those
  // rules' place in the nine, which is when the line prints in
  const lines = [...bench.querySelectorAll('.cs-sys-fwell [data-from]')].map((el) => {
    const from = el.dataset.from.split(/\s+/).filter((k) => stepOf.has(k));
    el.style.setProperty('--k', String(Math.min(...from.map((k) => keys.indexOf(k)))));
    return { el, from, file: files.find((f) => f.contains(el)) };
  });
  const feeds = new Map(files.map((f) => [f, keys.filter((k) => lines.some((l) => l.file === f && l.from.includes(k)))]));
  const handle = (host, side, top, free = false) => {
    const h = document.createElement('i');
    h.className = `cs-sys-hand is-${side}${free ? ' is-free' : ''}`;
    h.style.top = top;
    host.append(h);
    return h;
  };
  // a handle for every wire, on both ends: a rule's down its right edge in
  // the files' order, with a free one under the last; a file's down its
  // left edge in the rules' order, from its head down
  const wires = [];
  keys.forEach((key, k) => {
    const li = nodeOf.get(key);
    if (!li) return;
    const to = files.filter((f) => feeds.get(f).includes(key));
    const count = to.length + 1;
    const slot = (i) => `calc(50% + ${num((i - (count - 1) / 2) * 14)} * var(--u))`;
    to.forEach((file, i) => {
      const fi = files.indexOf(file);
      const paths = ['cs-sys-wire', 'cs-sys-spark'].map((cls) => {
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('class', cls);
        p.setAttribute('pathLength', '1');
        p.style.setProperty('--d', `${k * 120 + fi * 60}ms`);
        svg.append(p);
        return p;
      });
      const out = handle(li, 'out', slot(i));
      const inn = handle(file, 'in', `calc(${24 + feeds.get(file).indexOf(key) * 22} * var(--u))`);
      wires.push({ key, li, file, paths, ends: [out, inn] });
    });
    handle(li, 'out', slot(to.length), true);
  });
  // where a handle's middle is, from the flow: offsets, which leave out a
  // node or a file nudged by the pointer, so a wire meets where it rests
  const at = (el) => {
    let x = 0;
    let y = 0;
    for (let n = el; n && n !== flow; n = n.offsetParent) {
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    return { x, y };
  };
  const drawWires = () => {
    if (!flow.offsetWidth || getComputedStyle(svg).display === 'none') return;
    svg.setAttribute('viewBox', `0 0 ${flow.offsetWidth} ${flow.offsetHeight}`);
    for (const w of wires) {
      const [a, b] = w.ends.map(at);
      const x1 = a.x + w.ends[0].offsetWidth / 2;
      const x2 = b.x + w.ends[1].offsetWidth / 2;
      const dx = (x2 - x1) * 0.55;
      const f = (n) => n.toFixed(1);
      const d = `M${f(x1)} ${f(a.y)}C${f(x1 + dx)} ${f(a.y)} ${f(x2 - dx)} ${f(b.y)} ${f(x2)} ${f(b.y)}`;
      w.paths.forEach((p) => p.setAttribute('d', d));
    }
  };
  let wired = false;
  const wire = () => {
    if (wired) return;
    wired = true;
    drawWires();
    bench.classList.add('is-flowing');
    requestAnimationFrame(() => requestAnimationFrame(() => bench.classList.add('is-wired')));
    setTimeout(() => bench.classList.remove('is-flowing'), 3200);
  };

  // ---- following ----
  const lightWires = (test) => {
    for (const w of wires) {
      const on = test(w);
      w.paths.forEach((p) => p.classList.toggle('is-on', on));
      w.ends.forEach((h) => h.classList.toggle('is-on', on));
    }
  };
  const lightRule = (key) => {
    for (const t of tiles) t.classList.toggle('is-lit', !!key);
    for (const li of steps) li.classList.toggle('is-on', li.dataset.rule === key);
    for (const li of nodes) li.classList.toggle('is-on', li.dataset.rule === key);
    lightWires((w) => w.key === key);
    for (const l of lines) l.el.classList.toggle('is-on', !!key && l.from.includes(key));
    for (const f of files) f.classList.toggle('is-fed', !!key && feeds.get(f).includes(key));
    if (state === 'read' && key !== shown) show(key);
  };
  const lightFile = (file) => {
    for (const t of tiles) t.classList.add('is-lit');
    for (const li of steps) li.classList.remove('is-on');
    for (const li of nodes) li.classList.toggle('is-on', feeds.get(file).includes(li.dataset.rule));
    lightWires((w) => w.file === file);
    for (const l of lines) l.el.classList.toggle('is-on', l.file === file);
    for (const f of files) f.classList.toggle('is-fed', f === file);
    if (state === 'read') show(null);
  };
  const rest = () => lightRule(pinned);
  const mouse = (e) => e.pointerType === 'mouse';

  // ---- hands ----
  for (const li of steps) {
    const key = li.dataset.rule;
    const button = li.querySelector('button');
    li.addEventListener('pointerenter', (e) => { if (mouse(e)) { aim(key); lightRule(key); } });
    li.addEventListener('pointerleave', (e) => { if (mouse(e)) rest(); });
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) { aim(key); lightRule(key); } });
    button.addEventListener('blur', rest);
    button.addEventListener('click', () => {
      pinned = pinned === key ? null : key;
      for (const x of steps) x.querySelector('button').setAttribute('aria-pressed', String(x.dataset.rule === pinned));
      aim(key);
      lightRule(pinned ?? (li.matches(':hover') ? key : null));
    });
  }
  more?.addEventListener('pointerenter', (e) => { if (mouse(e)) aim('more'); });
  // a part of the board pointed at, or touched, lights its rule
  const partKey = (e) => {
    const part = e.target.closest?.('[data-mark]');
    return part && board.contains(part) ? part.dataset.mark.split(/\s+/)[0] : null;
  };
  let overBoard = null;
  board.addEventListener('pointermove', (e) => {
    if (!mouse(e) || state !== 'read') return;
    const key = partKey(e);
    if (key === overBoard) return;
    overBoard = key;
    if (key) lightRule(key);
    else rest();
  });
  board.addEventListener('pointerleave', () => {
    if (overBoard === null) return;
    overBoard = null;
    if (state === 'read') rest();
  });
  board.addEventListener('pointerup', (e) => {
    if (mouse(e) || state !== 'read') return;
    lightRule(partKey(e) ?? pinned);
  });
  stage.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-sys-replay]')) skip(); });
  for (const li of nodes) {
    li.addEventListener('pointerenter', (e) => { if (mouse(e)) lightRule(li.dataset.rule); });
    li.addEventListener('pointerleave', (e) => { if (mouse(e)) rest(); });
  }
  for (const file of files) {
    let over;
    file.addEventListener('pointermove', (e) => {
      if (!mouse(e)) return;
      const ln = e.target.closest('[data-from]');
      const key = ln ? ln.dataset.from.split(/\s+/)[0] : null;
      if (key === over) return;
      over = key;
      if (key) lightRule(key);
      else lightFile(file);
    });
    file.addEventListener('pointerleave', (e) => { if (mouse(e)) { over = undefined; rest(); } });
    file.addEventListener('focus', () => { if (file.matches(':focus-visible')) lightFile(file); });
    file.addEventListener('blur', rest);
  }

  stage.querySelector('[data-sys-replay]')?.addEventListener('click', () => {
    run++;
    pinned = null;
    for (const x of steps) x.querySelector('button').setAttribute('aria-pressed', 'false');
    state = 'fresh';
    lightRule(null);
    show(null);
    stage.classList.add('is-instant');
    cursor.classList.remove('is-on');
    void stage.offsetWidth;
    stage.classList.remove('is-instant');
    read();
  });

  // ---- keeping up ----
  new ResizeObserver(drawWires).observe(flow);
  new ResizeObserver(() => { if (shown) show(shown); }).observe(board);
  new ResizeObserver(() => { boxes.clear(); aim(now, false); }).observe(cam);
  // which rule is being read: the one on the reading line, the middle of
  // the window beside the camera, or a little under the camera where it
  // rides above the rules
  const pick = () => {
    const c = cam.getBoundingClientRect();
    const y = getComputedStyle(ledger).display === 'grid' ? innerHeight / 2 : c.bottom + (innerHeight - c.bottom) * 0.3;
    let best = null;
    let gap = Infinity;
    for (const li of rows) {
      const r = li.getBoundingClientRect();
      const d = r.top > y ? r.top - y : r.bottom < y ? y - r.bottom : 0;
      if (d < gap) { gap = d; best = li; }
    }
    if (best) aim(best.dataset.rule ?? 'more');
  };
  let near = false;
  let queued = false;
  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near && !still) pick();
  }, { threshold: 0.15 }).observe(ledger);
  addEventListener('scroll', () => {
    if (!near || queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!still) pick();
      follow(0);
    });
  }, { passive: true });
  document.fonts?.ready.then(() => {
    boxes.clear();
    if (many.childElementCount) markAll();
    drawWires();
    aim(now, false);
  });

  if (still) {
    finish();
    aim(keys[0], false);
    wire();
    return;
  }
  aim(null, false);
  ledger.classList.add('is-primed');
  bench.classList.add('is-primed');
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if (state === 'fresh') read();
  }, { threshold: 0.55 }).observe(stage);
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    wire();
  }, { threshold: 0.3 }).observe(flow);
}
