// vicino-system.js — Vicino's Design System chapter, in four plates
// (css/vicino-system.css).
//
//   by hand       the real Canvas board, open in Figma, as a file that works:
//                 its pages, its layers and its inspector, tools to draw and
//                 comment with, undo, dev mode and present. Nothing in it
//                 moves until it is moved
//   in parts      everything the file came to: the values, the pieces made
//                 from them and the rules, each in a tile. A value is
//                 changed there, a piece works, a rule can be broken, and
//                 each opens the file it became
//   in code       the design system in an editor set out as VS Code is, in
//                 three folders: the components, the tokens and the guide
//                 for AI agents. Files open in tabs,
//                 a search goes through all of them, source control lists
//                 what has been changed, and a value changes everything
//                 made from it. What the files make is a preview, shut
//                 until it is asked for
//   with agents   three agents build Pulse from those folders. Without them
//                 it is what an agent makes on its own, which is the look
//                 people call AI slop; the folders can be taken away one at
//                 a time or all at once
//
// Figma and the editor both go full screen, from the green light or the
// button at their right (theater, below).
//
// One set of choices dresses all four, so a change in any is a change in
// the rest. Without the script the chapter stands finished; with reduced
// motion it is finished too, and still works.

import { reduced } from './motion.js';

const SVG = 'http://www.w3.org/2000/svg';
const KEYS = ['wash', 'ink', 'cyan', 'radius', 'depth', 'face']; // in the order they were decided, which is the order they stand in the file
const FILES = ['guide', 'components', 'tokens'];
// what each can be, the shipped one first
const CHOICES = {
  wash: { name: 'Background', all: [['#eef3f3', 'Pale teal', '#f4f7f7'], ['#f5ecdc', 'Sand', '#faf5ea'], ['#e9e8fb', 'Lilac', '#f3f2fd']] },
  face: { name: 'Typeface', all: [["'Manrope'", 'Manrope'], ["'Newsreader'", 'Newsreader'], ['ui-monospace, Menlo', 'Mono']] },
  radius: { name: 'Corners', ends: [0, 28, 1], at: 16, says: (n) => `${Math.round(n)}px` },
  depth: { name: 'Shadow', ends: [0, 3, 0.05], at: 1, says: (n) => (n < 0.05 ? 'none' : `${+n.toFixed(2)}×`) },
  cyan: { name: 'Accent', all: [['#49e0f5', 'Cyan'], ['#ffb03b', 'Amber'], ['#ff8fb8', 'Pink'], ['#a3e65c', 'Lime']] },
  ink: { name: 'Dark buttons', all: [['#141416', 'Ink'], ['#4b3fd6', 'Indigo'], ['#c2410c', 'Rust'], ['#0f6b4b', 'Green']] },
};
const first = (key) => CHOICES[key].at ?? CHOICES[key].all[0][0];

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const settle = (t) => 1 - (1 - t) ** 4;

// ==== colour ====
const rgb = (text) => {
  const hex = text.trim().match(/^#([\da-f]{3}|[\da-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1);
  }
  const m = text.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return [r, g, b, a];
};
const hsl = ([r, g, b]) => {
  const [x, y, z] = [r / 255, g / 255, b / 255];
  const hi = Math.max(x, y, z);
  const lo = Math.min(x, y, z);
  const d = hi - lo;
  const l = (hi + lo) / 2;
  if (!d) return [0, 0, l];
  const h = hi === x ? ((y - z) / d + 6) % 6 : hi === y ? (z - x) / d + 2 : (x - y) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
};
const hexOf = ([r, g, b]) => `#${[r, g, b].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`;
// one as a panel writes it: its hex, and how much of it there is
const hexed = (text) => {
  const c = rgb(text);
  return c && c[3] > 0 ? [hexOf(c).toUpperCase().slice(1), `${Math.round(c[3] * 100)}%`] : null;
};
// a colour of one hue family, moved to another accent's
const retint = (text, accent) => {
  const c = rgb(text);
  const [, , l] = hsl(c);
  const [h, s] = hsl(rgb(accent));
  const out = `hsl(${h.toFixed(1)} ${(Math.min(1, s) * 100 * (l < 0.4 ? 0.8 : 1)).toFixed(1)}% ${(l * 100).toFixed(1)}%${c[3] < 1 ? ` / ${c[3]}` : ''})`;
  return out;
};
// a shadow with its throw and its blur scaled, and a little of its weight
const thrown = (text, by) => (by < 0.05 ? '0 0 0 0 transparent' : text
  .replace(/(-?[\d.]+)px/g, (_, n) => `${+(n * by).toFixed(2)}px`)
  .replace(/(rgba\([^)]*,\s*)([\d.]+)\)/g, (_, head, a) => `${head}${+(a * Math.min(2, by ** 0.6)).toFixed(3)})`));

// ==== cameras ====
// between two views of one plane, the way an eye moves: out, over and in
// (van Wijk's path). A view is its middle and how much of the plane it sees
const flight = (a, b) => {
  const rho = 1.25;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d1 = Math.hypot(dx, dy);
  if (d1 < 1e-3) {
    const S = Math.log(b.w / a.w) / rho;
    return { far: Math.abs(S), at: (t) => ({ x: a.x, y: a.y, w: a.w * Math.exp(rho * t * S) }) };
  }
  const b0 = (b.w ** 2 - a.w ** 2 + rho ** 4 * d1 ** 2) / (2 * a.w * rho ** 2 * d1);
  const b1 = (b.w ** 2 - a.w ** 2 - rho ** 4 * d1 ** 2) / (2 * b.w * rho ** 2 * d1);
  const r0 = Math.log(Math.sqrt(b0 ** 2 + 1) - b0);
  const S = (Math.log(Math.sqrt(b1 ** 2 + 1) - b1) - r0) / rho;
  return { far: S, at: (t) => {
    const s = t * S;
    const c = Math.cosh(r0);
    const u = (a.w / (rho ** 2 * d1)) * (c * Math.tanh(rho * s + r0) - Math.sinh(r0));
    return { x: a.x + u * dx, y: a.y + u * dy, w: (a.w * c) / Math.cosh(rho * s + r0) };
  } };
};
const camera = (draw) => {
  let run = 0;
  const cam = {
    view: null,
    put(view) { run += 1; cam.view = view; draw(view, false); },
    async fly(view, ms = 0) {
      if (!cam.view || document.hidden) { cam.put(view); return true; }
      const me = (run += 1);
      const path = flight(cam.view, view);
      const long = ms || clamp(420 + path.far * 420, 420, 1500);
      const t0 = performance.now();
      return new Promise((done) => {
        const step = (now) => {
          if (run !== me) { done(false); return; }
          const t = clamp((now - t0) / long);
          cam.view = t < 1 ? path.at(ease(t)) : view;
          draw(cam.view, t < 1);
          if (t < 1) requestAnimationFrame(step); else done(true);
        };
        requestAnimationFrame(step);
      });
    },
    stop() { run += 1; if (cam.view) draw(cam.view, false); },
  };
  return cam;
};

const root = document.querySelector('[data-ds]');
if (root) chapter();

function chapter() {
  const still = reduced();
  const one = (q, from = root) => from.querySelector(q);
  const all = (q, from = root) => [...from.querySelectorAll(q)];
  const said = one('[data-ds-said]');
  const say = (text) => { said.textContent = text; };
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const D = () => root.clientWidth / (root.clientWidth < 520 ? 400 : root.clientWidth < 660 ? 560 : 864); // --d, as the stylesheet has it
  const narrow = () => root.clientWidth < 660;

  // ==== the choices, and what they dress ====
  const now = Object.fromEntries(KEYS.map((k) => [k, first(k)]));
  const heard = []; // whoever wants telling when one changes
  const art = document.querySelector('[data-ds-art]'); // the node beside the chapter's name
  const vc = one('[data-vc]');
  const SHIPPED = {}; // Canvas's own values, as its stylesheet has them
  for (const name of ['--p-shadow-toolbar', '--p-shadow-card', '--p-shadow-card-hover', '--p-shadow-chip', '--p-teal', '--p-badge', '--p-chip', '--p-cyan']) SHIPPED[name] = getComputedStyle(vc).getPropertyValue(name).trim();
  const clothed = [vc]; // whatever is dressed in Canvas's
  const pulses = []; // and whatever is dressed in Pulse's
  let tokens = null; // tokens.css, read: [name, value]
  // Pulse's tokens for a set of choices: only what differs from the file
  const pulseWear = (c) => {
    const out = {};
    if (!tokens) return out;
    if (c.wash !== first('wash')) out['--bg'] = CHOICES.wash.all.find((a) => a[0] === c.wash)?.[2] ?? c.wash;
    if (c.face !== first('face')) out['--font-sans'] = `${c.face}, sans-serif`;
    // the inks are the buttons and the loudest bar of a chart; the words keep
    // their own
    if (c.ink !== first('ink')) Object.assign(out, { '--ink-900': c.ink, '--ink-800': c.ink, '--ink-700': c.ink, '--text-1': '#1d1d1f', '--text-2': '#44464a' });
    // (Pulse's own window multiplies its corners and its shadows by these)
    if (c.radius !== first('radius')) out['--round'] = c.radius / 16;
    if (c.depth !== first('depth')) out['--lift'] = c.depth;
    for (const [name, value] of tokens) {
      if (c.radius !== first('radius') && /radius|^--r-(?!full)/.test(name) && /^\d+px$/.test(value)) out[name] = `${Math.round((parseFloat(value) * c.radius) / 16)}px`;
      if (c.depth !== first('depth') && /shadow/.test(name) && /px/.test(value) && !/focus|highlight/.test(name)) out[name] = thrown(value, c.depth);
      if (c.cyan !== first('cyan')) {
        const at = rgb(value);
        if (!at || /shadow/.test(name)) continue;
        const [h, s] = hsl(at);
        if (h > 178 && h < 200 && s > 0.4) out[name] = name === '--color-primary-cyan' ? c.cyan : retint(value, c.cyan);
      }
    }
    return out;
  };
  const wear = (el, set) => {
    for (const name of el.worn ?? []) if (!(name in set)) el.style.removeProperty(name);
    for (const [name, value] of Object.entries(set)) el.style.setProperty(name, value);
    el.worn = Object.keys(set);
  };
  const dress = () => {
    const set = {};
    if (now.wash !== first('wash')) set['--p-canvas'] = now.wash;
    if (now.face !== first('face')) set['--p-font'] = `${now.face}, sans-serif`;
    if (now.radius !== first('radius')) Object.assign(set, { '--p-r-node': `${now.radius}px`, '--p-r-well': `${now.radius * 0.75}px` });
    if (now.depth !== first('depth')) for (const n of ['--p-shadow-toolbar', '--p-shadow-card', '--p-shadow-card-hover', '--p-shadow-chip']) set[n] = thrown(SHIPPED[n], now.depth);
    if (now.cyan !== first('cyan')) {
      set['--p-cyan'] = now.cyan;
      for (const n of ['--p-teal', '--p-badge', '--p-chip']) set[n] = retint(SHIPPED[n], now.cyan);
    }
    if (now.ink !== first('ink')) set['--p-ink'] = set['--p-ink-pill'] = now.ink;
    for (const el of clothed) wear(el, set);
    if (art) for (const [n, v] of [['--wash', now.wash], ['--ink-dark', now.ink], ['--cy', now.cyan], ['--round', now.radius / 16], ['--lift', now.depth], ['--face', now.face]]) art.style.setProperty(n, v);
    const worn = pulseWear(now);
    for (const el of pulses) wear(el, { ...worn, ...(el.guess?.() ?? {}) });
  };
  const set = (key, value, from) => {
    now[key] = value;
    dress();
    for (const f of heard) f(key, from);
  };
  let noted = () => {}; // told of a choice once it is made, by what it was and what it is
  const named = (key) => CHOICES[key].says?.(now[key]) ?? CHOICES[key].all.find((a) => a[0] === now[key])?.[1] ?? '';

  // the one control a value has: it stands in the inspector and in the editor
  const control = (key) => {
    const c = CHOICES[key];
    const box = document.createElement('div');
    box.className = `ds-try${key === 'face' ? ' is-faces' : ''}`;
    box.dataset.try = key;
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', c.name);
    const at = (input) => input.style.setProperty('--at', `${((input.value - input.min) / (input.max - input.min)) * 100}%`);
    if (c.ends) {
      box.innerHTML = `<input type="range" min="${c.ends[0]}" max="${c.ends[1]}" step="${c.ends[2]}" value="${now[key]}" aria-label="${c.name}" aria-valuetext="${named(key)}" />`;
      const input = one('input', box);
      at(input);
      let held = null;
      input.addEventListener('input', () => {
        held ??= now[key];
        root.classList.add('is-pulled');
        set(key, +input.value, 'control');
        at(input);
        input.setAttribute('aria-valuetext', named(key));
      });
      input.addEventListener('change', () => { root.classList.remove('is-pulled'); if (held != null) noted(key, held, now[key]); held = null; say(`${c.name}, ${named(key)}, everywhere`); });
      box.sync = () => { input.value = now[key]; at(input); input.setAttribute('aria-valuetext', named(key)); };
    } else {
      box.innerHTML = c.all.map(([v, name]) => (key === 'face'
        ? `<button type="button" class="is-face" data-v="${esc(v)}" style="font-family: ${v}">${name}</button>`
        : `<button type="button" class="is-swatch" data-v="${v}" style="--c: ${v}" aria-label="${name}"></button>`)).join('');
      box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        const was = now[key];
        set(key, b.dataset.v, 'control');
        noted(key, was, now[key]);
        say(`${c.name}, ${named(key)}, everywhere`);
      });
      box.sync = () => { for (const b of all('[data-v]', box)) b.setAttribute('aria-pressed', String(b.dataset.v === now[key])); };
      box.sync();
    }
    return box;
  };
  heard.push(() => { for (const box of all('[data-try]')) box.sync?.(); });

  // ==== hands ====
  const hand = (box, name, colour) => {
    const el = document.createElement('span');
    el.className = 'ds-hand';
    el.style.setProperty('--c', colour);
    el.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4.5 3.2 19.6 9.7l-6.7 2.2-2.8 6.6Z" /></svg><b>${name}</b>`;
    box.append(el);
    const at = { x: 0, y: 0 };
    const put = (x, y, o) => {
      Object.assign(at, { x, y });
      el.style.transform = `translate(${x}px, ${y}px)`;
      if (o != null) el.style.opacity = o;
    };
    return {
      at,
      put,
      show: (on) => el.animate({ opacity: [getComputedStyle(el).opacity, on ? 1 : 0] }, { duration: 240, fill: 'forwards' }),
      // in an arc, as a wrist moves, and not on a rail
      async go(x, y, ms = 0) {
        const from = { ...at };
        const far = Math.hypot(x - from.x, y - from.y);
        const mx = (from.x + x) / 2 + (y - from.y) * 0.12;
        const my = (from.y + y) / 2 - (x - from.x) * 0.12;
        const path = Array.from({ length: 13 }, (_, i) => {
          const t = i / 12;
          const a = (1 - t) ** 2;
          const b = 2 * t * (1 - t);
          return { transform: `translate(${a * from.x + b * mx + t * t * x}px, ${a * from.y + b * my + t * t * y}px)` };
        });
        put(x, y);
        await el.animate(path, { duration: ms || clamp(260 + far * 0.75, 260, 720), easing: 'cubic-bezier(0.45, 0.05, 0.2, 1)' }).finished.catch(() => {});
      },
      press: () => one('svg', el).animate({ scale: [1, 0.78, 1] }, { duration: 230, easing: 'ease-out' }),
      gone: () => el.remove(),
    };
  };
  const within = (el, box, fx = 0.5, fy = 0.5) => {
    const a = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    return [a.left - b.left + a.width * fx, a.top - b.top + a.height * fy];
  };

  // ==== windows ====
  // --d as it is inside a window, which is not the page's once it is full screen
  const rule = (win) => {
    const el = document.createElement('i');
    el.className = 'ds-rule';
    win.append(el);
    return () => el.offsetWidth / 1000 || D();
  };
  // what is in a window scrolls once it has been pressed, and stops when the
  // pointer goes, so the page is never caught by it on its way past (a finger
  // has to press and not only pass, and to press elsewhere to go)
  const inner = (win, area) => {
    const hall = () => win.classList.contains('is-hall');
    win.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' && area.contains(e.target)) win.classList.add('is-in'); });
    win.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !hall()) win.classList.remove('is-in'); });
    document.addEventListener('click', (e) => { if (e.pointerType === 'touch') win.classList.toggle('is-in', hall() || area.contains(e.target)); });
    area.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) win.classList.add('is-in'); });
  };
  // a window on its own, as large as the screen has room for. It is the same
  // window, carried into a dialog and back, so whatever is open in it, or
  // changed, stays so. The green light does it, as on any Mac, and so does the
  // button that says it
  const theater = (win, name, { before, after, settled, escape }) => {
    const buttons = all('[data-ds-hall]', win);
    const main = buttons.at(-1);
    const room = document.createElement('div'); // what keeps its room on the page
    let hall = null;
    const carry = (opens, into) => {
      const from = win.getBoundingClientRect();
      const was = before(opens);
      into();
      const to = win.getBoundingClientRect();
      after(opens, was);
      if (still || !from.width) return;
      win.animate([{ transformOrigin: '0 0', transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 460, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' }).finished.then(() => settled?.(), () => {});
    };
    const signs = (on) => {
      document.documentElement.classList.toggle('ds-is-hall', on);
      for (const b of buttons) b.setAttribute('aria-pressed', String(on));
      one('span', main).textContent = on ? 'Close' : 'Theater';
    };
    const shut = () => {
      if (!room.isConnected) return;
      carry(false, () => { if (hall.open) hall.close(); room.replaceWith(win); win.classList.remove('is-in', 'is-hall'); });
      signs(false);
      main.focus({ preventScroll: true });
    };
    const open = (keyed) => {
      if (!hall) {
        hall = document.createElement('dialog');
        hall.className = 'ds-hall';
        hall.setAttribute('aria-label', name);
        root.append(hall);
        hall.addEventListener('click', (e) => { if (e.target === hall) shut(); });
        hall.addEventListener('cancel', (e) => { e.preventDefault(); if (!escape?.()) shut(); });
        hall.addEventListener('close', shut); // a browser can shut it without asking
        hall.addEventListener('keydown', () => hall.classList.add('is-keyed'));
      }
      hall.classList.toggle('is-keyed', keyed);
      room.style.height = `${win.offsetHeight}px`;
      carry(true, () => { win.before(room); hall.append(win); hall.showModal(); win.classList.add('is-in', 'is-hall'); });
      signs(true);
      main.focus({ preventScroll: true });
      say(`${name}, full screen. Escape puts it back`);
    };
    const it = { get open() { return !!hall?.open; }, shut };
    for (const b of buttons) b.addEventListener('click', (e) => (it.open ? shut() : open(e.detail === 0)));
    for (const i of all('.ds-lights i', win)) i.addEventListener('click', () => { if (it.open) shut(); });
    return it;
  };
  // ==== by hand ====
  // The file open in Figma, and it is a file: anything in it can be pressed,
  // moved, measured and decided differently, new things can be drawn in it,
  // and all of it can be taken back. It has a page for the board, one for the
  // whole campaign that was made on it, and one for the components
  const figma = (() => {
    const fig = one('[data-ds-fig]');
    const stage = one('.ds-stage', fig);
    const floor = one('.ds-floor', fig); // what is seen of the file
    const plane = one('.ds-cam', fig); // the file
    const world = one('.vc-world', vc);
    const ground = one('.vc-viewport', vc);
    const title = one('.ds-frame-name', fig);
    const panel = one('[data-ds-inspect]', fig);
    const list = one('.ds-layers', fig);
    const store = one('.ds-assets', fig);
    const percent = one("[data-fig='zoom'] span", fig);
    const u = rule(fig);
    const node = (id, q = '') => one(`[data-n='${id}'] ${q}`.trim(), vc);
    const ICON = Object.fromEntries(all('[data-i]', one('[data-ds-icons]', fig).content).map((s) => [s.dataset.i, s.outerHTML]));

    // the parts of the board: what each is called, which token each of its
    // properties is, and which of the decisions it can be used to make again
    const NODE = { comp: true, vars: { radius: 'r-node', stroke: 'node-border', effect: 'shadow-card' }, tries: { radius: 'radius', effect: 'depth' } };
    const PARTS = {
      board: { name: 'Board', icon: 'l-frame', vars: { fill: 'canvas' }, tries: { fill: 'wash' } },
      rail: { name: 'Create rail', icon: 'inst', comp: true, vars: { stroke: 'border', effect: 'shadow-card' }, tries: { radius: 'radius', effect: 'depth' } },
      add: { name: 'Add button', icon: 'l-rect', vars: { fill: 'ink' }, tries: { fill: 'ink' } },
      agent: { name: 'Agent button', icon: 'l-rect', tries: { radius: 'radius' } },
      acts: { name: 'Top bar', icon: 'rows' },
      run: { name: 'Run again', icon: 'inst', comp: true, vars: { fill: 'chip', type: 'font' }, tries: { fill: 'cyan', type: 'face' } },
      brand: { name: 'Board name', icon: 'rows', vars: { fill: 'text-1', type: 'font' }, tries: { type: 'face' } },
      tools: { name: 'Toolbar', icon: 'inst', comp: true, vars: { stroke: 'border', effect: 'shadow-toolbar' }, tries: { effect: 'depth' } },
      image: { ...NODE, name: 'Image', icon: 'inst' },
      prompt: { ...NODE, name: 'Text Prompt', icon: 'inst' },
      video: { ...NODE, name: 'Video', icon: 'inst' },
      name: { name: 'Name', icon: 'type', vars: { fill: 'text-1', type: 'font' }, tries: { type: 'face' } },
      badge: { name: 'Model badge', icon: 'l-frame', vars: { type: 'font' }, tries: { type: 'face' } },
      well: { name: 'Result', icon: 'pic', vars: { radius: 'r-well', fill: 'inset' }, tries: { radius: 'radius' } },
      words: { name: 'Prompt', icon: 'type', vars: { radius: 'r-well', fill: 'inset', stroke: 'node-border', type: 'font' }, tries: { type: 'face' } },
      ports: { name: 'Handle', icon: 'l-rect', vars: { fill: 'type-image' } },
      set: { name: 'Set', icon: 'comp', comp: true },
      shape: { name: 'Rectangle', icon: 'l-rect' },
    };
    const DEEP = [['ports', '.vc-port'], ['badge', '.vc-badge'], ['name', '.vc-type'], ['well', '.vc-well'], ['words', '.vc-prompt']];
    const KIND = { 'is-text': 'prompt', 'is-image': 'image', 'is-video': 'video' };
    const CHROME = [['rail', '.vc-rail', [['add', '.vc-rail-add'], ['agent', '.vc-rail-agent']]], ['acts', '.vc-pills', [['run', '.vc-pill.is-run']]], ['run', '.vc-pill.is-run', []], ['tools', '.vc-toolbar', []], ['brand', '.vc-brand', []]];
    const kindOf = (n) => KIND[[...n.classList].find((c) => KIND[c])];
    const about = (p) => (p.id === 'shape' || p.id === 'set' ? { ...PARTS[p.id], name: p.el.dataset.name, icon: p.el.dataset.icon ?? PARTS[p.id].icon } : p.id === 'image' && p.el.classList.contains('is-sel') ? { ...PARTS.image, vars: { ...NODE.vars, stroke: 'cyan', effect: 'shadow-sel' }, tries: { radius: 'radius', stroke: 'cyan' } } : PARTS[p.id]);

    // ---- the pages ----
    // the board as the app shows it; the same board let out to all that was
    // made on it; and the components, copied from the ones in use
    const LEAVES = {
      board: { name: 'Board', w: 1180, h: 801, wk: 0.756, x: 115, y: 77 },
      campaign: { name: 'PRISMA campaign', w: 4060, h: 2560, wk: 1, x: 120, y: 900 },
      parts: { name: 'Components', w: 2150, h: 1370, wk: 1 },
    };
    let leaf = 'board';
    const size = { w: 1180, h: 801, wk: 0.756, k: 1 };
    const yard = document.createElement('div'); // whatever is drawn lies here, over the frames
    yard.className = 'vc ds-yard';
    const kit = document.createElement('div');
    kit.className = 'vc ds-kit';
    kit.hidden = true;
    plane.append(kit, yard);
    clothed.push(kit, yard);
    const stock = () => {
      if (kit.childElementCount) return;
      const copy = (el, state = '') => {
        const c = el.cloneNode(true);
        c.classList.remove('is-sel');
        if (state) c.classList.add(state);
        one('video', c)?.remove();
        c.style.transform = '';
        return c;
      };
      const set = (name, x, y, w, h, fill, icon = 'comp') => {
        const el = document.createElement('div');
        el.className = `ds-set${icon === 'comp' ? '' : ' is-one'}`;
        Object.assign(el.dataset, { name, icon });
        el.style.cssText = `width: ${w}px; height: ${h}px; transform: translate(${x}px, ${y}px)`;
        el.innerHTML = `<b class="ds-set-name">${ICON.comp}${name}</b>`;
        fill(el);
        kit.append(el);
      };
      set('Node', 0, 0, 1420, 1090, (el) => {
        [['n1', 50, 360], ['n2', 460, 400], ['n5', 920, 420]].forEach(([id, x]) => ['', 'is-hovered', 'is-sel'].forEach((state, i) => {
          const c = copy(node(id), state);
          c.dataset.n = '';
          c.style.transform = `translate(${x}px, ${50 + i * 342}px)`;
          el.append(c);
        }));
      });
      const row = (el, gap, ...nodes) => { const r = document.createElement('div'); r.className = 'ds-kit-row'; r.style.gap = `${gap}px`; r.append(...nodes); el.append(r); };
      set('Create rail', 1500, 0, 150, 430, (el) => row(el, 0, copy(one('.vc-rail', vc))));
      set('Button', 1730, 0, 330, 430, (el) => { for (const p of all('.vc-pill', vc)) row(el, 0, copy(p)); el.classList.add('is-list'); });
      set('Handle', 1500, 530, 560, 210, (el) => row(el, 64, ...['#9b9cf1', '#8bd6d9', '#ffb366'].flatMap((c) => ['is-wired', 'is-free'].map((s) => {
        const p = document.createElement('span');
        p.className = `vc-port ${s}`;
        p.style.setProperty('--pc', c);
        return p;
      }))));
      set('Node type', 1500, 840, 560, 250, (el) => row(el, 44, ...['n1', 'n2', 'n5'].map((id) => copy(node(id, '.vc-head-icon')).cloneNode(true)).map((c, i) => { c.classList.add('is-big', ['is-text', 'is-image', 'is-video'][i]); return c; })));
      set('Toolbar', 0, 1190, 760, 160, (el) => row(el, 0, copy(one('.vc-toolbar', vc))));
      set('Model badge', 840, 1190, 580, 160, (el) => row(el, 22, ...[...new Map(all('.vc-badge', world).map((b) => [b.textContent, b])).values()].slice(0, 4).map((b) => { const s = document.createElement('span'); s.className = [...b.closest('.vc-node').classList].find((c) => KIND[c]); s.append(copy(b)); return s; })));
    };

    // ---- the camera ----
    const shot = camera((v, moving) => {
      const k = floor.clientWidth / v.w;
      size.k = k;
      plane.style.willChange = moving ? 'transform' : '';
      plane.style.transform = `translate(${floor.clientWidth / 2 - v.x * k}px, ${floor.clientHeight / 2 - v.y * k}px) scale(${k})`;
      plane.style.setProperty('--k', k);
      percent.textContent = `${Math.round(k * 100)}%`;
      trace();
    });
    const rests = () => (narrow() ? { t: 54 * u(), b: (picked ? 268 : 20) * u(), s: 14 * u() } : { t: 34 * u(), b: 74 * u(), s: 26 * u() });
    // the view that stands so much of the file in what is seen, clear of the tools
    const seeing = (r, most = 9) => {
      const { t, b, s } = rests();
      const [W, H] = [floor.clientWidth, floor.clientHeight];
      const k = Math.min((W - 2 * s) / r.w, (H - t - b) / r.h, most);
      return { x: r.x + r.w / 2, y: r.y + r.h / 2 + (b - t) / 2 / k, w: W / k };
    };
    const whole = () => seeing({ x: 0, y: 0, w: LEAVES[leaf].w, h: LEAVES[leaf].h });
    // on the page it opens near enough to read; full screen it opens on all of it
    const opening = () => (leaf !== 'board' || house.open ? whole() : { x: narrow() ? 626 : 640, y: narrow() ? 300 : 408, w: floor.clientWidth / ((narrow() ? 0.94 : 0.7) * u()) });
    let moved = false; // the reader has taken the camera
    const see = (view, ms) => { if (still) shot.put(view); else shot.fly(view, ms); };
    const zoomed = (k, [x, y] = [floor.clientWidth / 2, floor.clientHeight / 2]) => {
      const to = clamp(k, 0.04, 8);
      const v = shot.view;
      const [px, py] = [(x - floor.clientWidth / 2), (y - floor.clientHeight / 2)];
      moved = true;
      return { x: v.x + px / size.k - px / to, y: v.y + py / size.k - py / to, w: floor.clientWidth / to };
    };
    const panned = (dx, dy) => { moved = true; shot.put({ ...shot.view, x: shot.view.x - dx / size.k, y: shot.view.y - dy / size.k }); };
    // the room it has has changed: the same middle, as large as it was
    let had = [0, 0, 0];
    const refit = () => {
      const is = [floor.clientWidth, floor.clientHeight, u()];
      if (!is[0] || is.every((n, i) => n === had[i])) return;
      if (moved && shot.view && had[0]) shot.put({ ...shot.view, w: (shot.view.w * is[0] * had[2]) / (had[0] * is[2]) });
      else shot.put(opening());
      had = is;
    };

    // ---- where things stand ----
    const at = (el) => { const m = el.style.transform.match(/translate\((-?[\d.]+)px(?:, (-?[\d.]+)px)?/); return m ? [+m[1], +(m[2] ?? 0)] : [0, 0]; }; // (Safari leaves out a nought)
    const own = (el) => el.matches('.vc-node, .ds-shape, .ds-set'); // it is placed by where it says it is
    const times = (el) => (world.contains(el) ? size.wk : 1);
    const wires = all('.vc-edge-line', vc).map((p) => {
      const [A, Z] = p.dataset.e.split(' ').map((id) => node(id));
      const n = p.getAttribute('d').match(/-?[\d.]+/g).map(Number);
      return { p, A, Z, out: n[1] - at(A)[1], in: n.at(-1) - at(Z)[1] };
    });
    const rewire = (el) => {
      for (const w of wires) {
        if (w.A !== el && w.Z !== el) continue;
        const [ax, ay] = at(w.A);
        const [zx, zy] = at(w.Z);
        const x = ax + parseFloat(w.A.style.width);
        const [m, n] = zx - x < 60 ? [x + 90, zx - 90] : [(x + zx) / 2, (x + zx) / 2];
        w.p.setAttribute('d', `M${x} ${ay + w.out}C${m} ${ay + w.out} ${n} ${zy + w.in} ${zx} ${zy + w.in}`);
        w.p.style.display = w.A.hidden || w.Z.hidden ? 'none' : '';
      }
    };
    const put = (el, x, y) => { el.style.transform = `translate(${x}px, ${y}px)`; if (el.dataset.n) rewire(el); };
    // in what is seen, and in the file's own pixels
    const box = (el) => {
      const a = el.getBoundingClientRect();
      const b = floor.getBoundingClientRect();
      return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
    };
    const spot = (el) => {
      const a = el.getBoundingClientRect();
      const b = plane.getBoundingClientRect();
      return { x: (a.left - b.left) / size.k, y: (a.top - b.top) / size.k, w: a.width / size.k, h: a.height / size.k };
    };
    const around = (rs) => {
      const [l, t] = [Math.min(...rs.map((r) => r.x)), Math.min(...rs.map((r) => r.y))];
      return { x: l, y: t, w: Math.max(...rs.map((r) => r.x + r.w)) - l, h: Math.max(...rs.map((r) => r.y + r.h)) - t };
    };
    const inFile = ([x, y]) => [shot.view.x + (x - floor.clientWidth / 2) / size.k, shot.view.y + (y - floor.clientHeight / 2) / size.k];

    // ---- taking things back ----
    const past = [];
    const ahead = [];
    const keep = (els) => els.map((el) => [el, el.style.cssText, el.hidden, el.className]);
    const back = (kept) => {
      for (const [el, css, hidden, name] of kept) { el.style.cssText = css; el.hidden = hidden; el.className = name; if (el.dataset.n) rewire(el); }
      if (picked && els().some((el) => el.hidden)) pick(null);
      layers();
    };
    const did = (undo, redo) => { past.push({ undo, redo }); ahead.length = 0; if (past.length > 80) past.shift(); };
    const kept = (before, list_) => { const after = keep(list_); did(() => back(before), () => back(after)); };
    const undo = (from, to, which) => {
      const x = from.pop();
      if (!x) return;
      x[which]();
      to.push(x);
      inspect();
      trace();
      say(which === 'undo' ? 'Undone' : 'Done again');
    };
    noted = (key, a, b) => { if (a !== b) did(() => set(key, a, 'undo'), () => set(key, b, 'undo')); };

    // ---- the marks over a part ----
    const sel = one('.ds-sel', fig);
    const over = one('.ds-hover', fig);
    const marks = one('.ds-gaps', fig);
    const net = one('.ds-net', fig);
    let picked = null; // { id, el } or, of several, { id: 'many', all }
    let pointed = null;
    let guides = []; // what lines up, while something is carried
    let alt = false;
    let dev = false;
    const els = () => (picked ? picked.all ?? [picked.el] : []);
    const bounds = () => around(els().map(box));
    const place = (mark, r, comp) => {
      mark.style.transform = `translate(${r.x}px, ${r.y}px)`;
      mark.style.width = `${r.w}px`;
      mark.style.height = `${r.h}px`;
      mark.style.setProperty('--line', comp ? 'var(--ds-comp)' : 'var(--ds-pick)');
    };
    const real = (el, n) => Math.round(n / size.k / times(el)); // a node is drawn smaller by the board it is on
    const line = (x1, y1, x2, y2, cls = '') => {
      const l = document.createElementNS(SVG, 'line');
      for (const [k, v] of Object.entries({ x1, y1, x2, y2 })) l.setAttribute(k, v);
      if (cls) l.setAttribute('class', cls);
      return l;
    };
    const tag = (x, y, n) => {
      const g = document.createElementNS(SVG, 'g');
      const w = (String(n).length * 7 + 9) * u();
      g.innerHTML = `<rect x="${x - w / 2}" y="${y - 8.5 * u()}" width="${w}" height="${17 * u()}" rx="${4 * u()}" /><text x="${x}" y="${y}">${n}</text>`;
      return g;
    };
    const measure = (a, b, el) => {
      const out = [];
      const [A, B] = [a, b].map((r) => ({ l: r.x, t: r.y, r: r.x + r.w, b: r.y + r.h, cx: r.x + r.w / 2, cy: r.y + r.h / 2 }));
      const draw_ = (x1, y1, x2, y2) => {
        const n = real(el, Math.hypot(x2 - x1, y2 - y1));
        if (n < 1) return;
        out.push(line(x1, y1, x2, y2), tag((x1 + x2) / 2 + (x1 === x2 ? 16 * u() : 0), (y1 + y2) / 2 + (y1 === y2 ? 14 * u() : 0), n));
      };
      const inside = (P, Q) => P.l >= Q.l - 1 && P.r <= Q.r + 1 && P.t >= Q.t - 1 && P.b <= Q.b + 1;
      const [I, O] = inside(A, B) ? [A, B] : inside(B, A) ? [B, A] : [];
      if (I) {
        draw_(O.l, I.cy, I.l, I.cy); draw_(I.r, I.cy, O.r, I.cy);
        draw_(I.cx, O.t, I.cx, I.t); draw_(I.cx, I.b, I.cx, O.b);
      } else {
        if (B.l >= A.r || A.l >= B.r) {
          const [x1, x2, y] = B.l >= A.r ? [A.r, B.l, A.cy] : [A.l, B.r, A.cy];
          draw_(x1, y, x2, y);
          if (y < B.t || y > B.b) out.push(line(x2, y, x2, y < B.t ? B.t : B.b, 'is-far'));
        }
        if (B.t >= A.b || A.t >= B.b) {
          const [y1, y2, x] = B.t >= A.b ? [A.b, B.t, A.cx] : [A.t, B.b, A.cx];
          draw_(x, y1, x, y2);
          if (x < B.l || x > B.r) out.push(line(x, y2, x < B.l ? B.l : B.r, y2, 'is-far'));
        }
      }
      return out;
    };
    const sizable = (el) => el?.matches('.vc-node, .ds-shape:not(.is-text, .is-note, .is-made)');
    const trace = () => {
      sel.classList.toggle('is-on', !!picked && !fig.classList.contains('is-present'));
      over.classList.toggle('is-on', !!pointed && !els().includes(pointed.el));
      marks.replaceChildren(...guides);
      if (picked) {
        const r = bounds();
        const about_ = picked.all ? null : about(picked);
        place(sel, r, about_?.comp);
        const has = !!about_?.tries?.radius && r.w > 60 * u();
        sel.classList.toggle('has-corners', has);
        sel.classList.toggle('is-sizable', sizable(picked.el));
        if (has) sel.style.setProperty('--rr', `${Math.max((parseFloat(getComputedStyle(picked.el).borderTopLeftRadius) || 0) * times(picked.el) * size.k * 0.62, 9 * u())}px`);
        one('em', sel).textContent = `${real(els()[0], r.w)} × ${real(els()[0], r.h)}`;
        if (pointed && (alt || dev) && !els().includes(pointed.el)) marks.append(...measure(r, box(pointed.el), els()[0]));
      }
      if (pointed) place(over, box(pointed.el), about(pointed).comp);
    };

    // ---- the inspector: whatever the browser says is true of the part ----
    const read = (part) => {
      const { el } = part;
      const c = getComputedStyle(el);
      const p = spot(el);
      const k = times(el);
      const out = { w: Math.round(p.w / k), h: Math.round(p.h / k), opacity: Math.round(parseFloat(c.opacity) * 100) };
      [out.x, out.y] = own(el) ? at(el).map(Math.round) : [Math.round(p.x), Math.round(p.y)];
      out.radius = Math.round(parseFloat(c.borderTopLeftRadius)) || 0;
      if (el === vc) { out.fill = hexed(getComputedStyle(ground).backgroundColor); return out; }
      if (el.matches('.is-polygon, .is-star')) { out.fill = hexed(getComputedStyle(one('path', el)).fill); return out; }
      const mark = one(':scope > svg [stroke]', el);
      if (part.id === 'shape' && mark) { out.stroke = hexed(getComputedStyle(mark).stroke); out.weight = parseFloat(getComputedStyle(mark).strokeWidth); return out; }
      const words = ['name', 'badge', 'words', 'run', 'brand'].includes(part.id) || el.classList.contains('is-text');
      out.fill = part.id === 'name' || part.id === 'brand' || el.classList.contains('is-text') ? hexed(c.color) : /gradient/.test(c.backgroundImage) ? ['Linear', '100%'] : hexed(c.backgroundColor);
      if (parseFloat(c.borderTopWidth) > 0 && part.id !== 'set') out.stroke = hexed(c.borderTopColor);
      if (c.boxShadow !== 'none') {
        const s = c.boxShadow.split(/,(?![^(]*\))/).find((x) => !/inset/.test(x) && !/0px 0px 0px/.test(x) && (rgb(x)?.[3] ?? 1) > 0);
        const n = s?.replace(/rgba?\([^)]*\)/, '').match(/-?[\d.]+(?=px)/g);
        if (n) out.effect = [+n[0], Math.round(+n[1]), Math.round(+n[2]), ...hexed(s)];
      }
      if (words) out.type = [c.fontFamily.split(',')[0].replace(/["']/g, '').replace('ui-monospace', 'SF Mono'), { 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 650: 'SemiBold', 700: 'Bold' }[c.fontWeight] ?? c.fontWeight, +parseFloat(c.fontSize).toFixed(1)];
      return out;
    };
    const INKS = ['#d9d9d9', '#ffffff', '#141416', '#49e0f5', '#9b9cf1', '#8bd6d9', '#ffb366', '#eef3f3'];
    const field = (f, inner, cls = '') => `<span class="ds-field ${cls}" data-f="${f}">${inner}</span>`;
    const num = (f, mark, value, name, can = true, unit = '') => (can ? `<label class="ds-field is-num" data-f="${f}"><i title="${name}">${mark}</i><input type="text" inputmode="numeric" data-num="${f}" value="${value}${unit}" aria-label="${name}" /></label>` : field(f, `<i>${mark}</i><span>${value}${unit}</span>`));
    const group = (name, inner, more = '') => `<div class="ds-group"><h5>${name}${more}</h5>${inner}</div>`;
    const ALIGN = [['l', 'Align left'], ['c', 'Align horizontal centres'], ['r', 'Align right'], ['t', 'Align top'], ['m', 'Align vertical centres'], ['b', 'Align bottom']];
    const aligns = () => `<div class="ds-aligns">${ALIGN.map(([k, name]) => `<button type="button" data-align="${k}" aria-label="${name}">${ICON[`al-${k}`]}</button>`).join('')}</div>`;
    const swatches = (attr, colours, is) => `<div class="ds-inks">${colours.map((c) => `<button type="button" ${attr}="${c}" style="--c: ${c}" aria-label="${c}" aria-pressed="${c === is}"></button>`).join('')}</div>`;
    const inspect = () => {
      // what had the keyboard is about to go, so the file takes it
      if (panel.contains(document.activeElement)) floor.focus({ preventScroll: true });
      fig.classList.toggle('has-pick', !!picked);
      if (dev) { spec(); return; }
      if (!picked) {
        // nothing picked, so it is the page's own: the six things that were
        // decided, kept as styles, and everything is made from them
        panel.innerHTML = `<div class="ds-me">${ICON.page}<b>${LEAVES[leaf].name}</b></div>${group('Page', field('fill', '<u style="background: #f5f5f5"></u><span>F5F5F5</span><em>100%</em>', 'is-wide'))}${group('Styles', KEYS.map((k) => `<span class="ds-style"><b>${CHOICES[k].name}</b><span data-slot="${k}"></span></span>`).join(''))}`;
      } else if (picked.all) {
        const r = around(els().map((el) => { const [x, y] = at(el); return { x, y, w: el.offsetWidth, h: el.offsetHeight }; }));
        panel.innerHTML = `<div class="ds-me">${ICON.rows}<b>${els().length} selected</b></div>${group('Position', aligns() + num('x', 'X', Math.round(r.x), 'X') + num('y', 'Y', Math.round(r.y), 'Y'))}${group('Layout', num('w', 'W', Math.round(r.w), 'Width', false) + num('h', 'H', Math.round(r.h), 'Height', false))}`;
      } else {
        const P = about(picked);
        const { el } = picked;
        const r = read(picked);
        const vars = P.vars ?? {};
        const v = (name, value) => vars[name] ?? value;
        const isVar = (name) => (vars[name] ? ' is-var' : '');
        const colour = (name, c) => field(name, `<u style="background: ${c[0] === 'Linear' ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)' : `#${c[0]}`}; opacity: ${c[1] === '100%' ? 1 : 0.4}"></u><span>${v(name, c[0])}</span><em>${vars[name] ? (c[0] === 'Linear' ? '' : c[0]) : c[1]}</em>`, `is-wide${isVar(name)}`);
        const slot = (name) => (P.tries?.[name] ? `<span data-slot="${P.tries[name]}"></span>` : '');
        const shape = picked.id === 'shape';
        const can = own(el) || CHROME.some(([id]) => id === picked.id && id !== 'run');
        const node_ = el.matches('.vc-node');
        panel.innerHTML = `<div class="ds-me${P.comp ? ' is-comp' : ''}">${ICON[P.icon] ?? ''}<b>${esc(P.name)}</b><button type="button" class="ds-shut" data-fig="none" aria-label="Close">${ICON.shut}</button></div>
          ${node_ ? group('State', `<div class="ds-seg">${[['', 'Default'], ['is-hovered', 'Hover'], ['is-sel', 'Selected']].map(([c, name]) => `<button type="button" data-state="${c}" aria-pressed="${c ? el.classList.contains(c) : !el.matches('.is-hovered, .is-sel')}">${name}</button>`).join('')}</div>`) : ''}
          ${group('Position', (own(el) ? aligns() : '') + num('x', 'X', r.x, 'X', can) + num('y', 'Y', r.y, 'Y', can))}
          ${el.classList.contains('is-note') ? '' : group('Layout', num('w', 'W', r.w, 'Width', sizable(el)) + num('h', 'H', r.h, 'Height', shape && sizable(el)))}
          ${el === vc || el.classList.contains('is-note') ? '' : group('Appearance', num('opacity', ICON.opacity, r.opacity, 'Opacity', true, '%') + (shape && el.matches('.is-rect, .is-frame') ? num('radius', ICON.radius, r.radius, 'Corner radius') : r.radius || P.tries?.radius ? field('radius', `<i>${ICON.radius}</i><span>${v('radius', r.radius)}</span>${vars.radius ? `<em>${r.radius}</em>` : ''}`, vars.radius ? 'is-wide is-var' : '') : '') + slot('radius'))}
          ${r.fill || P.tries?.fill ? group('Fill', colour('fill', r.fill ?? ['FFFFFF', '100%']) + slot('fill') + (shape ? swatches('data-ink', INKS, `#${r.fill?.[0]}`.toLowerCase()) : '')) : ''}
          ${r.stroke ? group('Stroke', colour('stroke', r.stroke) + slot('stroke') + (shape ? swatches('data-ink', INKS, `#${r.stroke[0]}`.toLowerCase()) + num('weight', '≡', r.weight, 'Weight') : '')) : ''}
          ${r.effect || P.tries?.effect ? group('Effects', field('effect', r.effect ? `<i>☀</i><span>${v('effect', 'Drop shadow')}</span><em>${r.effect[1]}, ${r.effect[2]}</em>` : '<i>☀</i><span>None</span>', `is-wide${r.effect ? isVar('effect') : ''}`) + slot('effect')) : ''}
          ${r.type ? group('Typography', field('type', `<i>Aa</i><span>${r.type[0]}</span><em>${v('type', '')}</em>`, `is-wide${isVar('type')}`) + field('weight', `<span>${r.type[1]}</span>`) + num('size', '↕', r.type[2], 'Size', shape) + slot('type')) : ''}`;
      }
      for (const slot of all('[data-slot]', panel)) slot.replaceWith(control(slot.dataset.slot));
    };
    // only what a change can have altered, so a control being held stays held
    const refresh = () => {
      const holding = panel.contains(document.activeElement) && document.activeElement !== panel;
      if (!holding && !root.classList.contains('is-pulled')) { inspect(); return; }
      if (dev || !picked || picked.all) return;
      const r = read(picked);
      // a value that has a token's name stands after it, and one that has
      // none is all there is
      const say_ = (f, text) => { const el = one(`[data-f='${f}'].is-var em, [data-f='${f}']:not(.is-var) span`, panel); if (el) el.textContent = text; };
      for (const f of ['fill', 'stroke']) if (r[f]) { say_(f, r[f][0]); const s = one(`[data-f='${f}'] u`, panel); if (s && r[f][0] !== 'Linear') s.style.background = `#${r[f][0]}`; }
      say_('radius', r.radius);
      if (r.effect) { const el = one("[data-f='effect'] em", panel); if (el) el.textContent = `${r.effect[1]}, ${r.effect[2]}`; }
      const face = one("[data-f='type'] span", panel);
      if (face && r.type) [face.textContent] = r.type;
    };
    const readings = () => { for (const input of all('[data-num]', panel)) { if (input === document.activeElement || picked?.all) continue; const n = read(picked)[input.dataset.num]; if (n != null) input.value = `${n}${input.dataset.num === 'opacity' ? '%' : ''}`; } };
    heard.push((key) => {
      trace();
      refresh();
      if (key === 'cyan' || key === 'wash') setTimeout(() => { refresh(); trace(); }, 560); // once its colour has come across
    });
    // the same part, as whoever builds it reads it
    const spec = () => {
      const P = picked && !picked.all ? about(picked) : null;
      const css = [];
      if (P) {
        const r = read(picked);
        const T = (name, value) => (P.vars?.[name] ? `<b>var</b>(<i>--p-${P.vars[name]}</i>)` : `<u>${value}</u>`);
        const hex = (c) => (c[0] === 'Linear' ? '<b>linear-gradient</b>(<u>#3b82f6</u>, <u>#8b5cf6</u>)' : `<u>#${c[0].toLowerCase()}</u>`);
        css.push(['width', `<u>${r.w}px</u>`], ['height', `<u>${r.h}px</u>`]);
        if (r.radius) css.push(['border-radius', T('radius', `${r.radius}px`)]);
        if (r.fill) css.push([r.type && picked.id !== 'badge' && picked.id !== 'words' && picked.id !== 'run' ? 'color' : 'background', P.vars?.fill ? T('fill') : hex(r.fill)]);
        if (r.stroke) css.push(['border', `<u>1px</u> solid ${P.vars?.stroke ? T('stroke') : hex(r.stroke)}`]);
        if (r.effect) css.push(['box-shadow', P.vars?.effect ? T('effect') : `<u>${r.effect[0]} ${r.effect[1]}px ${r.effect[2]}px</u>`]);
        if (r.type) css.push(['font', `<u>${{ Regular: 400, Medium: 500, SemiBold: 600, Bold: 700 }[r.type[1]] ?? 500} ${r.type[2]}px</u> ${T('type', r.type[0])}`]);
      }
      const used = P ? Object.values(P.vars ?? {}) : [];
      panel.innerHTML = P ? `<div class="ds-me${P.comp ? ' is-comp' : ''}">${ICON[P.icon] ?? ''}<b>${esc(P.name)}</b></div>${group('Code', `<pre class="ds-css">${css.map(([k, v]) => `<s>${k}</s>: ${v};`).join('\n')}</pre>`, '<button type="button" data-fig="copy">Copy</button>')}${used.length ? group('Variables', used.map((n) => field(n, `<i>${ICON.variable}</i><span>${n}</span><em>${esc(getComputedStyle(vc).getPropertyValue(`--p-${n}`).trim().split(',')[0].slice(0, 16))}</em>`, 'is-wide is-var')).join('')) : ''}` : `<div class="ds-me">${ICON.dev}<b>Dev Mode</b></div>${group('Inspect', '<p class="ds-hint">Pick anything to read its CSS.</p>')}`;
    };

    // ---- the layers ----
    const open = new Set([vc]);
    let rows = [];
    const inside = (p) => (p.el.matches('.vc-node') ? DEEP.toReversed().map(([id, q]) => ({ id, el: id === 'name' ? one('.vc-name', p.el) : one(q, p.el) })).filter((x) => x.el) : (CHROME.find(([id]) => id === p.id)?.[2] ?? []).map(([id, q]) => ({ id, el: one(q, p.el) })).filter((x) => x.el));
    const gist = (el) => (one('.vc-badge', el)?.textContent ?? one('.vc-prompt', el)?.textContent ?? '').slice(0, 40);
    const layers = () => {
      const out = [];
      const add = (p, deep, more = {}) => {
        const has = more.kids ?? inside(p);
        out.push({ ...p, deep, has: has.length > 0, gist: p.el.matches('.vc-node') ? gist(p.el) : '' });
        if (has.length && open.has(p.el)) for (const x of has) add(x, deep + 1);
      };
      const nodes = (from) => all('.vc-node', from).filter((n) => !n.hidden).map((el) => ({ id: kindOf(el), el }));
      for (const el of all('.ds-shape', yard).filter((x) => !x.hidden).toReversed()) add({ id: 'shape', el }, 0);
      if (leaf === 'parts') for (const el of all('.ds-set', kit)) add({ id: 'set', el }, 0, { kids: nodes(el) });
      else add({ id: 'board', el: vc }, 0, { kids: [...(leaf === 'board' ? ['brand', 'acts', 'rail', 'tools'].map((id) => ({ id, el: one(CHROME.find((c) => c[0] === id)[1], vc) })).filter((x) => !x.el.hidden) : []), ...nodes(world)] });
      rows = out;
      list.innerHTML = rows.map((r, i) => {
        const P = about(r);
        const mine = els().includes(r.el);
        return `<button type="button" data-row="${i}" style="--in: ${r.deep}"${P.comp ? ' class="is-comp"' : ''} aria-pressed="${mine}"${r.has ? ` aria-expanded="${open.has(r.el)}"` : ''} tabindex="${mine || (!picked && !i) ? 0 : -1}"><i>${r.has ? ICON.fold : ''}</i>${ICON[leaf === 'parts' && P.icon === 'inst' ? 'comp' : P.icon] ?? ''}<span>${esc(r.id === 'board' ? LEAVES[leaf].name : P.name)}</span>${r.gist ? `<em>${esc(r.gist)}</em>` : ''}</button>`;
      }).join('');
      if (!one('[tabindex="0"]', list)) one('button', list)?.setAttribute('tabindex', '0');
    };
    const shown = () => {
      const b = one("[aria-pressed='true']", list);
      if (!b) return;
      const y = b.offsetTop - list.offsetTop;
      if (y < list.scrollTop || y > list.scrollTop + list.clientHeight - b.offsetHeight) list.scrollTop = y - list.clientHeight / 2;
    };
    list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-row]');
      if (!b) return;
      const r = rows[b.dataset.row];
      const i = +b.dataset.row;
      if (e.target.closest('i') && r.has) { if (open.has(r.el)) open.delete(r.el); else open.add(r.el); layers(); } else { pick(r); bring(); }
      one(`[data-row='${i}']`, list)?.focus({ preventScroll: true });
    });
    list.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-row]'); pointed = b && e.pointerType !== 'touch' ? rows[b.dataset.row] : null; trace(); });
    list.addEventListener('pointerleave', () => { pointed = null; trace(); });
    list.addEventListener('keydown', (e) => {
      const b = e.target.closest('[data-row]');
      if (!b) return;
      const i = +b.dataset.row;
      const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: rows.length - 1 }[e.key];
      const r = rows[i];
      if (to != null) one(`[data-row='${clamp(to, 0, rows.length - 1)}']`, list).focus();
      else if ((e.key === 'ArrowRight' && r.has && !open.has(r.el)) || (e.key === 'ArrowLeft' && open.has(r.el))) { if (e.key === 'ArrowRight') open.add(r.el); else open.delete(r.el); layers(); one(`[data-row='${i}']`, list).focus(); } else return;
      e.preventDefault();
      e.stopPropagation();
    });

    // ---- picking ----
    const pick = (p) => {
      picked = p && p.all?.length === 1 ? { id: partOf(p.all[0]).id, el: p.all[0] } : p?.all && !p.all.length ? null : p;
      pointed = null;
      if (picked && !picked.all) for (let el = picked.el.parentElement; el && el !== plane; el = el.parentElement) if (el === vc || el.matches('.vc-node, .vc-rail, .vc-pills, .ds-set')) open.add(el);
      inspect();
      layers();
      shown();
      trace();
    };
    const partOf = (el) => ({ id: el.matches('.ds-shape') ? 'shape' : el.matches('.ds-set') ? 'set' : kindOf(el) ?? CHROME.find(([, q]) => el.matches(q))?.[0] ?? 'board', el });
    // come to whatever is picked, if it cannot be seen whole or is too small to be
    const bring = (always = false) => {
      if (!picked) return;
      const r = bounds();
      const { t, b, s } = rests();
      const fits = r.x > s / 2 && r.y > t / 2 && r.x + r.w < floor.clientWidth - s / 2 && r.y + r.h < floor.clientHeight - b && r.w > 24 * u();
      if (fits && !always) return;
      moved = true;
      const k = size.k;
      const p = inFile([r.x, r.y]);
      see(seeing({ x: p[0], y: p[1], w: r.w / k, h: r.h / k }, (always ? 2.4 : 1.15) * u()));
    };
    // what a press is on, from the outside in
    const chain = (t) => {
      const mine = t.closest('.ds-shape');
      if (mine) return [{ id: 'shape', el: mine }];
      const n = t.closest('.vc-node');
      if (n) {
        const deep = DEEP.find(([, q]) => { const x = t.closest(q); return x && n.contains(x); });
        const el = deep && t.closest(deep[1]);
        return [{ id: kindOf(n), el: n }, ...(deep ? [{ id: deep[0], el: deep[0] === 'name' ? one('.vc-name', el) : el }] : [])];
      }
      for (const [id, q, more] of CHROME) {
        const el = t.closest(q);
        if (!el) continue;
        const deep = more.find(([, x]) => t.closest(x));
        return [{ id, el }, ...(deep ? [{ id: deep[0], el: t.closest(deep[1]) }] : [])];
      }
      const set_ = t.closest('.ds-set');
      if (set_) return [{ id: 'set', el: set_ }];
      return t.closest('.ds-frame-name') ? [{ id: 'board', el: vc }] : [];
    };

    // ---- the tools ----
    const TOOLS = { move: ['Move', 'V'], hand: ['Hand tool', 'H'], frame: ['Frame', 'F'], section: ['Section', '⇧S'], rect: ['Rectangle', 'R'], line: ['Line', 'L'], arrow_: ['Arrow', '⇧L'], ellipse: ['Ellipse', 'O'], polygon: ['Polygon', ''], star: ['Star', ''], pen: ['Pen', 'P'], pencil: ['Pencil', '⇧P'], text: ['Text', 'T'], code: ['Code', 'B'], comment: ['Comment', 'C'] };
    let tool = 'move';
    let spaced = false;
    const tools = one('.ds-figtools', fig);
    const choose = (to) => {
      if (to !== 'pen') penned?.end();
      tool = to;
      floor.dataset.tool = spaced ? 'hand' : to;
      for (const b of all('[data-tool]', tools)) {
        const mine = (b.dataset.group ?? b.dataset.tool).split(' ').includes(to);
        if (mine) { b.dataset.tool = to; b.innerHTML = ICON[to]; b.setAttribute('aria-label', TOOLS[to][0]); }
        b.setAttribute('aria-pressed', String(mine));
      }
    };
    const count = {};
    const LABEL = { rect: 'Rectangle', ellipse: 'Ellipse', line: 'Line', arrow_: 'Arrow', polygon: 'Polygon', star: 'Star', frame: 'Frame', section: 'Section', pencil: 'Vector', pen: 'Vector', text: 'Text', code: 'Code', note: 'Comment', made: '' };
    const add = (kind, name) => {
      const el = document.createElement('div');
      const n = (count[LABEL[kind]] = (count[LABEL[kind]] ?? 0) + 1);
      el.className = `ds-shape is-${kind}`;
      Object.assign(el.dataset, { name: name ?? `${LABEL[kind]} ${n}`, leaf, icon: { rect: 'l-rect', ellipse: 'l-ellipse', line: 'l-line', arrow_: 'l-arrow', polygon: 'l-polygon', star: 'l-star', frame: 'l-frame', section: 'l-section', pencil: 'l-vector', pen: 'l-vector', text: 'type', code: 'l-code', note: 'l-note', made: 'inst' }[kind] });
      yard.append(el);
      return el;
    };
    const born = (el) => { did(() => { el.hidden = true; if (els().includes(el)) pick(null); else layers(); }, () => { el.hidden = false; layers(); }); };
    const sizeTo = (el, x, y, w, h) => { el.style.width = `${Math.max(1, Math.round(w))}px`; el.style.height = `${Math.max(1, Math.round(h))}px`; put(el, Math.round(x), Math.round(y)); };
    const vector = (w, h, path) => `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${path}" stroke="#141416" stroke-width="3" vector-effect="non-scaling-stroke" /></svg>`;

    const star_ = (points, deep) => Array.from({ length: points * (deep < 1 ? 2 : 1) }, (_, i, n = points * (deep < 1 ? 2 : 1)) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; const q = i % 2 && deep < 1 ? deep : 1; return [Math.cos(a) * q, Math.sin(a) * q]; });
    const fitted = (pts, w, h) => { const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]); const [x, y] = [Math.min(...xs), Math.min(...ys)]; const [sx, sy] = [w / (Math.max(...xs) - x), h / (Math.max(...ys) - y)]; return `M${pts.map((p) => `${((p[0] - x) * sx).toFixed(1)} ${((p[1] - y) * sy).toFixed(1)}`).join('L')}Z`; };
    const filled = (w, h, path) => `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${path}" style="fill: var(--fill, #d9d9d9); stroke: none; pointer-events: auto" /></svg>`;
    const headed = (w, h, up, back_) => { // a line with a head on the end that was drawn last
      const [x1, y1, x2, y2] = back_ ? [w, up ? 0 : h, 0, up ? h : 0] : [0, up ? h : 0, w, up ? 0 : h];
      const a = Math.atan2(y2 - y1, x2 - x1);
      const n = clamp(Math.hypot(w, h) * 0.3, 6, 22);
      const wing = (t) => `${(x2 - Math.cos(a + t) * n).toFixed(1)} ${(y2 - Math.sin(a + t) * n).toFixed(1)}`;
      return `M${x1} ${y1}L${x2} ${y2}M${wing(0.52)}L${x2} ${y2}L${wing(-0.52)}`;
    };
    const INSIDE = {
      polygon: (el, w, h) => { el.innerHTML = filled(w, h, fitted(star_(3, 1), w, h)); },
      star: (el, w, h) => { el.innerHTML = filled(w, h, fitted(star_(5, 0.42), w, h)); },
      section: (el) => { el.innerHTML = `<b>${esc(el.dataset.name)}</b>`; },
      code: (el) => { el.innerHTML = '<pre><i>export default</i> () => (\n  &lt;<b>Node</b> <u>type</u>=<q>"image"</q> /&gt;\n)</pre>'; },
    };

    // each is what a press does until it is let go
    const pan = (p0) => { let last = p0; const from = shot.view; return { move(p) { panned(p[0] - last[0], p[1] - last[1]); last = p; }, cancel() { shot.put(from); } }; };
    const haul = (list_, p0) => {
      const before = keep(list_);
      const from = list_.map(at);
      const r0 = around(list_.map(box));
      const others = [...all('.vc-node', leaf === 'parts' ? kit : world), ...all('.ds-shape', yard)].filter((el) => !el.hidden && !list_.includes(el)).map(box).filter((r) => r.x < floor.clientWidth && r.y < floor.clientHeight && r.x + r.w > 0 && r.y + r.h > 0);
      if (leaf !== 'parts') others.push(box(vc));
      root.classList.add('is-pulled');
      return {
        move(p, e) {
          let [dx, dy] = [p[0] - p0[0], p[1] - p0[1]];
          if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
          guides = [];
          // it takes to the edges and the middles of what is near it
          const near = (axis, len, d_) => {
            let best = null;
            for (const o of others) for (const a of [0, 0.5, 1]) for (const b of [0, 0.5, 1]) {
              const off = o[axis] + o[len] * b - (r0[axis] + d_ + r0[len] * a);
              if (Math.abs(off) < 5 && (!best || Math.abs(off) < Math.abs(best.off))) best = { off, at: o[axis] + o[len] * b, o };
            }
            return best;
          };
          const X = e.metaKey ? null : near('x', 'w', dx);
          const Y = e.metaKey ? null : near('y', 'h', dy);
          if (X) dx += X.off;
          if (Y) dy += Y.off;
          const r = { x: r0.x + dx, y: r0.y + dy, w: r0.w, h: r0.h };
          if (X) guides.push(line(X.at, Math.min(r.y, X.o.y), X.at, Math.max(r.y + r.h, X.o.y + X.o.h), 'is-guide'));
          if (Y) guides.push(line(Math.min(r.x, Y.o.x), Y.at, Math.max(r.x + r.w, Y.o.x + Y.o.w), Y.at, 'is-guide'));
          list_.forEach((el, i) => put(el, Math.round(from[i][0] + dx / size.k / times(el)), Math.round(from[i][1] + dy / size.k / times(el))));
          trace();
          readings();
        },
        up() { guides = []; root.classList.remove('is-pulled'); kept(before, list_); inspect(); trace(); },
        cancel() { guides = []; root.classList.remove('is-pulled'); back(before); trace(); },
      };
    };
    const stretch = (el, i, p0) => {
      const before = keep([el]);
      const [x, y] = at(el);
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      const [left, top] = [i === 0 || i === 2, i < 2];
      const k = size.k * times(el);
      const shape = el.matches('.ds-shape');
      root.classList.add('is-pulled');
      return {
        move(p, e) {
          let dw = ((p[0] - p0[0]) / k) * (left ? -1 : 1);
          let dh = ((p[1] - p0[1]) / k) * (top ? -1 : 1);
          if (e.shiftKey && shape) { const s = Math.max((w + dw) / w, (h + dh) / h); dw = w * s - w; dh = h * s - h; }
          const W = shape ? Math.max(4, w + dw) : clamp(w + dw, 240, 760);
          const H = Math.max(4, h + dh);
          if (shape) sizeTo(el, left ? x + w - W : x, top ? y + h - H : y, W, H);
          else { el.style.width = `${Math.round(W)}px`; put(el, Math.round(left ? x + w - W : x), y); }
          trace();
          readings();
        },
        up() { root.classList.remove('is-pulled'); kept(before, [el]); inspect(); trace(); },
        cancel() { root.classList.remove('is-pulled'); back(before); trace(); },
      };
    };
    const corner = (s, i, p0) => {
      const r0 = now.radius;
      const right = i % 2 ? -1 : 1;
      root.classList.add('is-pulled');
      return {
        move(p) { set('radius', Math.round(clamp(r0 + ((p[0] - p0[0]) * right) / size.k / times(picked.el), 0, 28)), 'corner'); },
        up() { root.classList.remove('is-pulled'); noted('radius', r0, now.radius); inspect(); say(`Corners, ${named('radius')}, everywhere`); },
      };
    };
    const lasso = (p0, more) => {
      const had_ = more ? els().filter(own) : [];
      if (!more) pick(null);
      const all_ = [...all('.vc-node', leaf === 'parts' ? kit : world), ...all('.ds-shape', yard)].filter((el) => !el.hidden);
      return {
        move(p) {
          const r = around([{ x: p0[0], y: p0[1], w: 0, h: 0 }, { x: p[0], y: p[1], w: 0, h: 0 }]);
          net.classList.add('is-on');
          place(net, r);
          const hit = all_.filter((el) => { const o = box(el); return o.x < r.x + r.w && o.x + o.w > r.x && o.y < r.y + r.h && o.y + o.h > r.y; });
          const want = [...new Set([...had_, ...hit])];
          if (want.length !== els().length || want.some((el) => !els().includes(el))) pick({ id: 'many', all: want });
        },
        up() { net.classList.remove('is-on'); if (picked?.all) say(`${els().length} selected`); },
        cancel() { net.classList.remove('is-on'); },
      };
    };
    const sketching = (kind, p0) => {
      const [x0, y0] = inFile(p0);
      let el = null;
      return {
        move(p, e) {
          el ??= add(kind);
          let [x, y] = inFile(p);
          if (kind === 'line' || kind === 'arrow_') {
            const [w, h] = [Math.max(1, Math.abs(x - x0)), Math.max(1, Math.abs(y - y0))];
            const up = (x - x0) * (y - y0) < 0;
            el.innerHTML = vector(w, h, kind === 'arrow_' ? headed(w, h, up, x < x0) : up ? `M0 ${h}L${w} 0` : `M0 0L${w} ${h}`);
          } else if (e.shiftKey) { const s = Math.max(Math.abs(x - x0), Math.abs(y - y0)); x = x0 + s * Math.sign(x - x0 || 1); y = y0 + s * Math.sign(y - y0 || 1); }
          sizeTo(el, Math.min(x, x0), Math.min(y, y0), Math.abs(x - x0), Math.abs(y - y0));
          INSIDE[kind]?.(el, Math.max(1, Math.abs(x - x0)), Math.max(1, Math.abs(y - y0)));
          picked = { id: 'shape', el };
          trace();
        },
        up() {
          if (!el) {
            el = add(kind);
            const [w, h] = { line: [100, 1], arrow_: [100, 1], section: [320, 220], frame: [200, 200], code: [230, 92] }[kind] ?? [100, 100];
            if (h === 1) el.innerHTML = vector(w, h, kind === 'arrow_' ? headed(w, 0, false, false) : `M0 0L${w} 0`);
            sizeTo(el, x0, y0, w, h);
            INSIDE[kind]?.(el, w, h);
          }
          choose('move');
          born(el);
          pick({ id: 'shape', el });
          say(`${el.dataset.name} drawn`);
        },
      };
    };
    // the pen: a press sets a point, a press held and pulled bends the line
    // through it, and the first point closes it. Return or Escape leaves it open
    let penned = null;
    const pen = (p0) => {
      const c0 = inFile(p0);
      if (!penned) {
        const el = add('pen');
        const pts = [];
        const it = penned = {
          pts,
          draw(loose, closed) {
            const all_ = [...pts, ...(loose ? [{ x: loose[0], y: loose[1], hx: 0, hy: 0 }] : [])];
            const r = around(all_.flatMap((q) => [{ x: q.x, y: q.y, w: 0, h: 0 }, { x: q.x + q.hx, y: q.y + q.hy, w: 0, h: 0 }, { x: q.x - q.hx, y: q.y - q.hy, w: 0, h: 0 }]));
            const n = (x, y) => `${(x - r.x).toFixed(1)} ${(y - r.y).toFixed(1)}`;
            const to = (a, b) => `C${n(a.x + a.hx, a.y + a.hy)} ${n(b.x - b.hx, b.y - b.hy)} ${n(b.x, b.y)}`;
            const path = `M${n(all_[0].x, all_[0].y)}${all_.slice(1).map((q, i) => to(all_[i], q)).join('')}${closed ? `${to(all_.at(-1), all_[0])}Z` : ''}`;
            const [w, h] = [Math.max(1, r.w), Math.max(1, r.h)];
            const dots = it.done ? '' : pts.map((q) => `<circle cx="${(q.x - r.x).toFixed(1)}" cy="${(q.y - r.y).toFixed(1)}" r="${(3.4 / size.k).toFixed(2)}" />`).join('');
            el.innerHTML = `${vector(w, h, path)}${dots && `<svg class="is-dots" viewBox="0 0 ${w} ${h}">${dots}</svg>`}`;
            if (closed) one('path', el).style.fill = 'var(--fill, #d9d9d9)';
            sizeTo(el, r.x, r.y, w, h);
          },
          end(closed) {
            penned = null;
            it.done = true;
            if (pts.length < 2) { el.remove(); return; }
            it.draw(null, closed);
            born(el);
            choose('move');
            pick({ id: 'shape', el });
            say(`${el.dataset.name} drawn`);
          },
        };
      }
      const me = penned;
      const [head] = me.pts;
      if (me.pts.length > 1 && Math.hypot(c0[0] - head.x, c0[1] - head.y) * size.k < 9) return { up() { me.end(true); } };
      const q = { x: c0[0], y: c0[1], hx: 0, hy: 0 };
      me.pts.push(q);
      me.draw();
      return { move(p) { const c = inFile(p); if (Math.hypot(c[0] - q.x, c[1] - q.y) * size.k > 4) { q.hx = c[0] - q.x; q.hy = c[1] - q.y; } me.draw(); }, up() {} };
    };
    floor.addEventListener('pointermove', (e) => { if (penned && !act && e.pointerType !== 'touch') { const b = floor.getBoundingClientRect(); penned.draw(inFile([e.clientX - b.left, e.clientY - b.top])); } });
    const pencil = (p0) => {
      const el = add('pencil');
      const pts = [inFile(p0)];
      const draw_ = () => {
        const r = around(pts.map(([x, y]) => ({ x, y, w: 0, h: 0 })));
        const [w, h] = [Math.max(1, r.w), Math.max(1, r.h)];
        const q = pts.map(([x, y]) => [+(x - r.x).toFixed(1), +(y - r.y).toFixed(1)]);
        const mid = (a, b) => `${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}`;
        el.innerHTML = vector(w, h, q.length < 3 ? `M${q.map((c) => c.join(' ')).join('L')}` : `M${q[0].join(' ')}${q.slice(1, -1).map((c, i) => `Q${c.join(' ')} ${mid(c, q[i + 2])}`).join('')}`);
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        put(el, r.x, r.y);
      };
      return {
        move(p) { const c = inFile(p); const l = pts.at(-1); if (Math.hypot(c[0] - l[0], c[1] - l[1]) * size.k > 2) { pts.push(c); draw_(); } },
        up() { if (pts.length < 2) { el.remove(); return; } born(el); layers(); say('Drawn'); },
        cancel() { el.remove(); },
      };
    };
    // words, and words about something
    const write = (p0, note) => {
      const [x, y] = inFile(p0);
      const el = add(note ? 'note' : 'text');
      const words = document.createElement('div');
      words.className = 'is-writing';
      words.contentEditable = 'plaintext-only';
      if (words.contentEditable !== 'plaintext-only') words.contentEditable = 'true';
      words.setAttribute('role', 'textbox');
      words.setAttribute('aria-label', note ? 'Add a comment' : 'Text');
      words.dataset.hint = note ? 'Add a comment' : '';
      el.append(words);
      put(el, Math.round(x), Math.round(y - (note ? 0 : 14)));
      choose('move');
      const done = () => {
        words.contentEditable = 'false';
        words.classList.remove('is-writing');
        const text_ = words.textContent.trim();
        if (!text_) { el.remove(); pick(null); return; }
        el.dataset.name = text_.slice(0, 40);
        born(el);
        if (note) { pick(null); say('Comment left'); } else pick({ id: 'shape', el });
        if (document.activeElement === document.body) floor.focus({ preventScroll: true });
      };
      words.addEventListener('blur', done, { once: true });
      words.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Escape' || (e.key === 'Enter' && note && !e.shiftKey)) { e.preventDefault(); words.blur(); }
      });
      return { up() { words.focus({ preventScroll: true }); } };
    };

    // ---- a press ----
    const down = new Map(); // the fingers
    let act = null;
    const where = (e) => { const b = floor.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const pinch = () => {
      const two = () => { const [a, b] = [...down.values()]; return { c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; };
      let was = two();
      return { move() { const is = two(); panned(is.c[0] - was.c[0], is.c[1] - was.c[1]); shot.put(zoomed((size.k * is.d) / was.d, is.c)); was = is; } };
    };
    const press = (e, p, finger) => {
      const mark = e.target.closest('.ds-sel s, .ds-sel b');
      if (mark?.tagName === 'S') return corner(mark, all('s', sel).indexOf(mark), p);
      if (mark) return stretch(picked.el, all('b', sel).indexOf(mark), p);
      if (e.button === 1 || spaced || tool === 'hand') return pan(p);
      if (tool === 'pencil') return pencil(p);
      if (tool === 'pen') return pen(p);
      if (tool === 'text' || tool === 'comment') return write(p, tool === 'comment');
      if (tool !== 'move') return sketching(tool, p);
      const on = chain(e.target);
      if (!on.length) return finger ? { ...pan(p), tap() { pick(null); } } : lasso(p, e.shiftKey);
      const top = on[0];
      const mine = els().includes(top.el);
      const within_ = mine || (picked && !picked.all && top.el.contains(picked.el));
      // a second press goes further in, as it does there
      let later = null;
      const further = () => { pick(within_ && !picked.all ? on[1] ?? top : top); if (narrow()) bring(); };
      if (e.shiftKey && own(top.el)) { const many = els().filter(own); pick({ id: 'many', all: mine ? many.filter((el) => el !== top.el) : [...many, top.el] }); }
      else if (e.metaKey) pick(on.at(-1));
      else if (finger || within_) later = further;
      else pick(top);
      if (finger && !(house.open && mine)) return { ...pan(p), tap: later };
      if (top.id === 'board' || top.id === 'run') return { tap: later };
      let inner_ = null;
      return {
        move(p_, e_) { if (!inner_) { if (picked && !els().includes(top.el)) pick(top); inner_ = haul(els().filter((el) => own(el) || el === top.el), p); } inner_.move(p_, e_); },
        up() { inner_?.up(); },
        cancel() { inner_?.cancel(); },
        tap: later,
      };
    };
    floor.addEventListener('pointerdown', (e) => {
      if (e.button === 2 || fig.classList.contains('is-present') || e.target.closest('.ds-figtools, .ds-menu, .is-writing, .ds-leaf')) return;
      shutMenu();
      const p = where(e);
      down.set(e.pointerId, p);
      if (down.size === 2) { act?.on?.cancel?.(); act = { on: pinch(), far: true }; return; }
      if (down.size > 2) return;
      floor.focus({ preventScroll: true });
      pointed = null;
      act = { on: press(e, p, e.pointerType === 'touch'), p, far: false };
      try { floor.setPointerCapture(e.pointerId); } catch { /* it has already gone */ }
    });
    floor.addEventListener('pointermove', (e) => {
      if (!down.has(e.pointerId)) return;
      const p = where(e);
      down.set(e.pointerId, p);
      if (!act?.on) return;
      if (!act.far && Math.hypot(p[0] - act.p[0], p[1] - act.p[1]) < 3) return;
      act.far = true;
      act.on.move?.(p, e);
    });
    const lift = (e) => {
      if (!down.delete(e.pointerId) || !act) return;
      const { on, far } = act;
      if (down.size) { if (down.size === 1) act = { on: pan([...down.values()][0]), p: [...down.values()][0], far: true }; return; }
      act = null;
      if (e.type === 'pointercancel') { on?.cancel?.(); return; }
      if (!far && on?.tap) on.tap();
      else if (far || !on?.tap) on?.up?.();
    };
    for (const type of ['pointerup', 'pointercancel']) floor.addEventListener(type, lift);
    floor.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch' || down.size || tool !== 'move' || spaced) return;
      const on = chain(e.target);
      pointed = (picked && !picked.all && on[0]?.el.contains(picked.el) ? on.at(-1) : on[0]) ?? null;
      trace();
    });
    floor.addEventListener('pointerleave', () => { if (down.size) return; pointed = null; trace(); });
    floor.addEventListener('dblclick', (e) => { const el = e.target.closest?.('.ds-shape.is-text'); if (el && tool === 'move') rewrite_(el); });
    const rewrite_ = (el) => {
      const words = el.firstElementChild;
      const was = words.textContent;
      words.contentEditable = 'true';
      words.classList.add('is-writing');
      words.focus({ preventScroll: true });
      getSelection().selectAllChildren(words);
      words.addEventListener('blur', () => { words.contentEditable = 'false'; words.classList.remove('is-writing'); const is = words.textContent; if (!is.trim()) words.textContent = was; else if (is !== was) did(() => { words.textContent = was; }, () => { words.textContent = is; }); el.dataset.name = words.textContent.slice(0, 40); layers(); trace(); }, { once: true });
    };
    floor.addEventListener('scroll', () => floor.scrollTo(0, 0)); // words being written would pull it along
    // on the page the wheel is the page's, unless it is a pinch; full screen it
    // is the file's
    floor.addEventListener('wheel', (e) => {
      const near = e.ctrlKey || e.metaKey;
      if (!near && !house.open) return;
      e.preventDefault();
      const by = e.deltaMode ? 16 : 1;
      if (near) shot.put(zoomed(size.k * Math.exp(-clamp(e.deltaY * by, -60, 60) * 0.01), where(e)));
      else panned(-(e.shiftKey ? e.deltaY : e.deltaX) * by, -(e.shiftKey ? 0 : e.deltaY) * by);
    }, { passive: false });

    // ---- what a panel changes ----
    const change = (f, value) => {
      if (Number.isNaN(value) || !picked) return;
      const list_ = els();
      const r = picked.all ? around(list_.map((el) => { const [x, y] = at(el); return { x, y, w: 0, h: 0 }; })) : read(picked);
      for (const el of list_) {
        const [x, y] = at(el);
        if (f === 'x') put(el, x + value - r.x, y);
        else if (f === 'y') put(el, x, y + value - r.y);
        else if (f === 'w') { el.style.width = `${el.matches('.vc-node') ? clamp(value, 240, 760) : Math.max(1, value)}px`; if (el.dataset.n) rewire(el); }
        else if (f === 'h') el.style.height = `${Math.max(1, value)}px`;
        else if (f === 'opacity') el.style.opacity = clamp(value / 100);
        else if (f === 'radius') el.style.borderRadius = `${Math.max(0, value)}px`;
        else if (f === 'size') el.style.fontSize = `${clamp(value, 4, 400)}px`;
        else if (f === 'weight') el.style.setProperty('--weight', clamp(value, 0.5, 60));
      }
      trace();
    };
    let holding = null;
    panel.addEventListener('focusin', (e) => { if (e.target.dataset.num) { holding = keep(els()); e.target.select(); } });
    panel.addEventListener('change', (e) => { const f = e.target.dataset.num; if (!f) return; change(f, parseFloat(e.target.value)); kept(holding, els()); holding = keep(els()); readings(); });
    panel.addEventListener('keydown', (e) => {
      const f = e.target.dataset?.num;
      if (!f) return;
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { if (e.key === 'Escape') { e.preventDefault(); e.target.value = e.target.defaultValue; } e.target.blur(); floor.focus({ preventScroll: true }); return; }
      const by = { ArrowUp: 1, ArrowDown: -1 }[e.key];
      if (!by) return;
      e.preventDefault();
      const n = parseFloat(e.target.value) + by * (e.shiftKey ? 10 : 1);
      e.target.value = f === 'opacity' ? `${clamp(n, 0, 100)}%` : n;
      change(f, n);
    });
    // a number is pulled by its letter
    panel.addEventListener('pointerdown', (e) => {
      const mark = e.target.closest('.is-num > i');
      if (!mark || e.button) return;
      e.preventDefault();
      const input = one('input', mark.parentElement);
      const f = input.dataset.num;
      const before = keep(els());
      const n0 = parseFloat(input.value);
      const x0 = e.clientX;
      mark.setPointerCapture(e.pointerId);
      const move = (m) => { const n = Math.round(n0 + (m.clientX - x0) * (f === 'opacity' ? 0.5 : 1)); const to = f === 'opacity' ? clamp(n, 0, 100) : n; input.value = f === 'opacity' ? `${to}%` : to; change(f, to); };
      mark.addEventListener('pointermove', move);
      mark.addEventListener('lostpointercapture', () => { mark.removeEventListener('pointermove', move); kept(before, els()); readings(); }, { once: true });
    });
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const { align, state, ink } = b.dataset;
      const before = keep(els());
      if (align) {
        const g = (el) => { const [x, y] = at(el); return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
        const list_ = els();
        const on = picked.all ? around(list_.map(g)) : list_[0].matches('.vc-node') && world.contains(list_[0]) ? { x: -size.x / size.wk, y: -size.y / size.wk, w: size.w / size.wk, h: size.h / size.wk } : { x: 0, y: 0, w: LEAVES[leaf].w, h: LEAVES[leaf].h };
        for (const el of list_) {
          const r = g(el);
          const x = { l: on.x, c: on.x + (on.w - r.w) / 2, r: on.x + on.w - r.w }[align] ?? r.x;
          const y = { t: on.y, m: on.y + (on.h - r.h) / 2, b: on.y + on.h - r.h }[align] ?? r.y;
          put(el, Math.round(x), Math.round(y));
        }
        kept(before, list_);
        trace();
        readings();
      } else if (state != null) {
        picked.el.classList.remove('is-hovered', 'is-sel');
        if (state) picked.el.classList.add(state);
        kept(before, els());
        inspect();
        trace();
        one(`[data-state='${state}']`, panel)?.focus({ preventScroll: true });
      } else if (ink) {
        const { el } = picked;
        if (el.matches('.is-text')) el.style.color = ink; else if (el.matches('.is-polygon, .is-star')) el.style.setProperty('--fill', ink); else if (one(':scope > svg', el)) el.style.setProperty('--stroke', ink); else el.style.background = ink;
        kept(before, els());
        inspect();
        one(`[data-ink='${ink}']`, panel)?.focus({ preventScroll: true });
      }
    });

    // ---- menus, and what is in them ----
    let menuOf = null;
    const shutMenu = (keyed = false) => {
      if (!menuOf) return false;
      menuOf.el.remove();
      menuOf.by.setAttribute('aria-expanded', 'false');
      if (keyed) menuOf.by.focus({ preventScroll: true });
      menuOf = null;
      return true;
    };
    const menu = (by, items, keyed) => {
      const again = menuOf?.by === by;
      shutMenu();
      if (again) return;
      const el = document.createElement('div');
      el.className = 'ds-menu';
      el.setAttribute('role', 'menu');
      el.innerHTML = items.map((x, i) => (x ? `<button type="button" role="${x.on == null ? 'menuitem' : 'menuitemradio'}"${x.on == null ? '' : ` aria-checked="${x.on}"`} data-at="${i}" tabindex="-1"${x.off ? ' aria-disabled="true"' : ''}><i>${x.on ? ICON.tick : ''}</i><span>${x.name}</span><kbd>${x.key ?? ''}</kbd></button>` : '<hr />')).join('');
      stage.append(el);
      const [a, s] = [by.getBoundingClientRect(), stage.getBoundingClientRect()];
      const up = a.top - s.top > s.height * 0.6;
      el.style.left = `${clamp(a.left - s.left - (up ? el.offsetWidth / 2 : 0), 6, s.width - el.offsetWidth - 6)}px`;
      el.style.top = `${up ? a.top - s.top - el.offsetHeight - 10 * u() : a.bottom - s.top + 5 * u()}px`;
      by.setAttribute('aria-expanded', 'true');
      menuOf = { by, el };
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-at]'); if (!b || b.getAttribute('aria-disabled')) return; const x = items[b.dataset.at]; shutMenu(); x.go(); });
      el.addEventListener('keydown', (e) => {
        const bs = all('button', el);
        const i = bs.indexOf(document.activeElement);
        const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: bs.length - 1 }[e.key];
        if (to != null) { e.preventDefault(); bs[(to + bs.length) % bs.length].focus(); } else if (e.key === 'Tab') shutMenu(true);
        if (to != null || !['Escape'].includes(e.key)) e.stopPropagation();
      });
      if (keyed) one('button', el).focus();
      else el.tabIndex = -1;
    };
    document.addEventListener('pointerdown', (e) => { if (menuOf && !menuOf.el.contains(e.target) && !menuOf.by.contains(e.target)) shutMenu(); });
    let toasted = 0;
    const toast = (text_) => {
      const el = one('.ds-toast', fig);
      el.textContent = text_;
      el.classList.add('is-on');
      clearTimeout(toasted);
      toasted = setTimeout(() => el.classList.remove('is-on'), 2200);
      say(text_);
    };
    const copy = (text_, told_) => navigator.clipboard?.writeText(text_).then(() => toast(told_), () => toast('Could not copy it'));

    // ---- a page of the file ----
    const turn = (to) => {
      leaf = to;
      const L = LEAVES[to];
      Object.assign(size, { w: L.w, h: L.h, wk: L.wk, x: L.x, y: L.y });
      if (to === 'parts') stock();
      vc.hidden = title.hidden = to === 'parts';
      kit.hidden = to !== 'parts';
      for (const el of yard.children) el.classList.toggle('is-elsewhere', el.dataset.leaf !== to);
      title.textContent = L.name;
      if (to !== 'parts') {
        plane.style.width = `${L.w}px`;
        plane.style.height = `${L.h}px`;
        vc.classList.toggle('is-whole', to === 'campaign');
        world.style.transform = `translate(${L.x}px, ${L.y}px) scale(${L.wk})`;
        ground.style.backgroundSize = `${38 * L.wk}px ${38 * L.wk}px`;
        ground.style.backgroundPosition = `${L.x}px ${L.y}px`;
      }
      for (const b of all('[data-leaf]', fig)) if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.leaf === to));
      one('.ds-leaf span', fig).textContent = L.name;
      moved = false;
      pick(null);
      list.scrollTop = 0;
      shot.put(opening());
      say(`${L.name}, open`);
    };
    // what can be taken out of the library and put on a page
    const GOODS = [['Text Prompt', () => node('n1'), 360], ['Image', () => node('n2'), 400], ['Video', () => node('n5'), 420], ['Create rail', () => one('.vc-rail', vc), 64], ['Toolbar', () => one('.vc-toolbar', vc), 420], ['Run again', () => one('.vc-pill.is-run', vc), 110]];
    const goods = () => {
      if (store.childElementCount) return;
      store.innerHTML = GOODS.map(([name], i) => `<button type="button" data-good="${i}"><span class="vc"></span><b>${name}</b></button>`).join('');
      all('.vc', store).forEach((el, i) => { const c = GOODS[i][1]().cloneNode(true); one('video', c)?.remove(); c.classList.remove('is-sel'); c.removeAttribute('data-n'); c.style.transform = ''; el.style.setProperty('--of', GOODS[i][2]); el.append(c); clothed.push(el); });
      dress();
    };
    const lay = (i, p = [floor.clientWidth / 2, floor.clientHeight / 2]) => {
      const [name, from, w] = GOODS[i];
      const c = from().cloneNode(true);
      one('video', c)?.remove();
      c.classList.remove('is-sel');
      const [x, y] = inFile(p);
      let el = c;
      if (c.matches('.vc-node') && leaf !== 'parts') {
        c.dataset.n = `new-${past.length}`;
        c.style.transform = '';
        world.append(c);
        put(c, Math.round((x - size.x) / size.wk - w / 2), Math.round((y - size.y) / size.wk - c.offsetHeight / 2));
      } else {
        el = add('made', name);
        c.removeAttribute('data-n');
        c.style.transform = '';
        el.append(c);
        put(el, Math.round(x - el.offsetWidth / 2), Math.round(y - el.offsetHeight / 2));
      }
      born(el);
      pick(partOf(el));
      say(`${name}, placed`);
      return el;
    };
    store.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-good]');
      if (!b || e.button || e.pointerType === 'touch') return;
      e.preventDefault();
      let el = null;
      let on = null;
      const move = (m) => {
        const p = where(m);
        if (!el) {
          if (p[0] < 0 || p[0] > floor.clientWidth || p[1] < 0 || p[1] > floor.clientHeight) return;
          el = lay(b.dataset.good, p);
          on = haul([el], p);
          past.pop(); // where it is put down is where it was put
        }
        on.move(p, m);
      };
      const up = () => { removeEventListener('pointermove', move); if (on) { on.up(); past.pop(); born(el); } else lay(b.dataset.good); floor.focus({ preventScroll: true }); };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up, { once: true });
    });
    store.addEventListener('click', (e) => { const b = e.target.closest('[data-good]'); if (b && (e.detail === 0 || e.pointerType === 'touch')) lay(b.dataset.good); });

    // ---- everything else that has a button or a key ----
    const zoomBy = (by) => see(zoomed(size.k * by), 220);
    const bare = (on = !fig.classList.contains('is-bare')) => { fig.classList.toggle('is-bare', on); refit(); };
    const gone = () => {
      const list_ = els().filter((el) => own(el) && !el.matches('.ds-set'));
      if (!list_.length) return;
      const before = keep(list_);
      for (const el of list_) { el.hidden = true; if (el.dataset.n) rewire(el); }
      kept(before, list_);
      pick(null);
      say('Deleted');
    };
    const afresh = () => { while (past.length) past.pop().undo(); ahead.length = 0; for (const k of KEYS) set(k, first(k), 'undo'); turn('board'); pick({ id: 'image', el: node('n2') }); toast('The file is as it was'); };
    let before_ = null; // what it was like before it was shown
    const present = (on) => {
      if (on === fig.classList.contains('is-present')) return;
      if (on) { before_ = { leaf, view: shot.view, bare: fig.classList.contains('is-bare') }; if (leaf === 'parts') turn('board'); }
      fig.classList.toggle('is-present', on);
      had = [0, 0, 0];
      if (on) { pick(null); shot.put(whole()); toast('Press Esc to go back to the file'); } else { if (before_.leaf !== leaf) turn(before_.leaf); shot.put(before_.view); }
      had = [floor.clientWidth, floor.clientHeight, u()];
    };
    const inDev = (on = !dev) => {
      dev = on;
      fig.classList.toggle('is-dev', on);
      const b = one("[data-fig='mode']", fig);
      one('svg', b).outerHTML = ICON[on ? 'dev' : 'design'];
      b.classList.toggle('is-on', on);
      inspect();
      trace();
      say(on ? 'Dev Mode' : 'Design');
    };
    const side = (to) => {
      if (to === 'assets') goods();
      fig.classList.toggle('is-assets', to === 'assets');
      for (const x of all('[data-side]', fig)) x.setAttribute('aria-pressed', String(x.dataset.side === to));
    };
    const DO = {
      menu: (b, keyed) => menu(b, [{ name: 'Undo', key: '⌘Z', off: !past.length, go: () => undo(past, ahead, 'undo') }, { name: 'Redo', key: '⇧⌘Z', off: !ahead.length, go: () => undo(ahead, past, 'redo') }, null, { name: 'Zoom to fit', key: '⇧1', go: () => { moved = false; see(whole()); } }, { name: 'Hide the panels', key: '⇧\\', go: () => bare() }, { name: 'Present', go: () => present(true) }, null, { name: 'Put the file back as it was', go: afresh }], keyed),
      zoom: (b, keyed) => menu(b, [{ name: 'Zoom in', key: '+', go: () => zoomBy(1.4) }, { name: 'Zoom out', key: '−', go: () => zoomBy(1 / 1.4) }, { name: 'Zoom to 100%', key: '⇧0', go: () => see(zoomed(1), 260) }, { name: 'Zoom to fit', key: '⇧1', go: () => see(whole()) }, { name: 'Zoom to selection', key: '⇧2', off: !picked, go: () => bring(true) }], keyed),
      leaf: (b, keyed) => menu(b, Object.entries(LEAVES).map(([k, x]) => ({ name: x.name, on: k === leaf, go: () => turn(k) })), keyed),
      bare: () => bare(),
      present: () => present(true),
      leave: () => present(false),
      share: () => copy(`${location.href.split('#')[0]}#system`, 'Link copied to clipboard'),
      copy: () => copy(one('.ds-css', panel).textContent, 'Copied as CSS'),
      none: () => pick(null),
      mode: (b, keyed) => menu(b, [{ name: 'Design', on: !dev, go: () => inDev(false) }, { name: 'Dev Mode', key: '⇧D', on: dev, go: () => inDev(true) }], keyed),
      actions: () => { bare(false); side('assets'); },
      agent: () => { if (house.open) house.shut(); document.getElementById('pulse').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); },
    };
    fig.addEventListener('click', (e) => {
      const b = e.target.closest('[data-fig], [data-tool], [data-more], button[data-leaf], [data-side]');
      if (!b) return;
      const keyed = e.detail === 0;
      if (b.dataset.fig) DO[b.dataset.fig](b, keyed);
      else if (b.dataset.more) menu(b, b.dataset.more.split(' ').map((t) => ({ name: TOOLS[t][0], key: TOOLS[t][1], on: t === tool, go: () => choose(t) })), keyed);
      else if (b.dataset.tool) choose(b.dataset.tool);
      else if (b.dataset.leaf) turn(b.dataset.leaf);
      else side(b.dataset.side);
    });
    // Escape, from the least of what it could mean
    const less = () => {
      if (shutMenu(true)) return true;
      if (fig.classList.contains('is-present')) { present(false); return true; }
      if (act?.on) { act.on.cancel?.(); act = null; down.clear(); return true; }
      if (penned) { penned.end(); return true; }
      if (tool !== 'move') { choose('move'); return true; }
      return false;
    };
    const LETTER = Object.fromEntries(Object.entries(TOOLS).filter(([, [, key]]) => key).map(([k, [, key]]) => [key.toLowerCase(), k]));
    fig.addEventListener('keydown', (e) => {
      if (e.key === 'Alt') { alt = true; trace(); }
      if (e.target.matches('input, [contenteditable="true"], [contenteditable="plaintext-only"]') && e.key !== 'Escape') return;
      const key = e.key.toLowerCase();
      const on = e.target === floor || e.target === fig;
      const did_ = () => { e.preventDefault(); return true; };
      if (e.key === 'Escape') { if (less()) did_(); else if (picked && !house.open) { pick(null); did_(); } return; }
      if ((e.metaKey || e.ctrlKey) && key === 'z') { did_(); if (e.shiftKey) undo(ahead, past, 'redo'); else undo(past, ahead, 'undo'); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.shiftKey && ['!', '1'].includes(e.key)) { did_(); see(whole()); } else if (e.shiftKey && ['@', '2', '"'].includes(e.key)) { did_(); bring(true); } else if (e.shiftKey && [')', '0'].includes(e.key)) { did_(); see(zoomed(1), 260); } else if (e.shiftKey && key === 'd') { did_(); inDev(); } else if (e.shiftKey && ['|', '\\'].includes(e.key)) { did_(); bare(); } else if (['+', '='].includes(e.key)) { did_(); zoomBy(1.4); } else if (['-', '_'].includes(e.key)) { did_(); zoomBy(1 / 1.4); } else if (['Backspace', 'Delete'].includes(e.key)) { did_(); gone(); } else if (penned && e.key === 'Enter') { did_(); penned.end(); } else if (LETTER[(e.shiftKey ? '⇧' : '') + key]) { did_(); choose(LETTER[(e.shiftKey ? '⇧' : '') + key]); } else if (on && e.key === ' ') { did_(); spaced = true; floor.dataset.tool = 'hand'; } else if (on && e.key === 'Enter' && picked && !picked.all) { did_(); const kid = inside(picked)[0]; if (kid) pick(kid); } else if (on && e.key.startsWith('Arrow') && els().some((el) => own(el))) {
        did_();
        const n = e.shiftKey ? 10 : 1;
        const list_ = els().filter(own);
        const before = keep(list_);
        for (const el of list_) { const [x, y] = at(el); put(el, x + ({ ArrowLeft: -n, ArrowRight: n }[e.key] ?? 0), y + ({ ArrowUp: -n, ArrowDown: n }[e.key] ?? 0)); }
        kept(before, list_);
        trace();
        readings();
      }
    });
    // the file is ringed when Tab has come to it, and not after every key
    floor.addEventListener('blur', () => floor.classList.remove('is-ringed'));
    addEventListener('keyup', (e) => {
      if (e.key === 'Tab') floor.classList.toggle('is-ringed', document.activeElement === floor);
      if (e.key === 'Alt' && alt) { alt = false; trace(); }
      if (e.key === ' ' && spaced) { spaced = false; floor.dataset.tool = tool; }
    });
    addEventListener('blur', () => { alt = false; spaced = false; floor.dataset.tool = tool; });

    // ---- on the page, and full screen ----
    let lane = null; // what was being looked at on the page
    const house = theater(fig, 'Canvas, open in Figma', {
      before: (opens) => { shutMenu(); present(false); if (opens) lane = { view: shot.view, moved, leaf }; },
      after: (opens) => {
        moved = false;
        if (!opens && lane?.leaf === leaf && lane.moved) { moved = true; shot.put(lane.view); } else shot.put(opening());
        had = [floor.clientWidth, floor.clientHeight, u()];
        shown();
      },
      settled: () => trace(),
      escape: less,
    });
    inner(fig, stage);
    choose('move');
    turn('board');
    if (!narrow()) pick({ id: 'image', el: node('n2') });
    said.textContent = '';
    new ResizeObserver(refit).observe(floor);
    return { floor, clip: one('.vc-clip', vc) };
  })();
  // ==== in code ====
  let build = null; // the agents' page, once there is a library to build it from
  let arrive = null;
  const ide = one('[data-ds-ide]');
  const code = one('.ds-code', ide);
  const tree = one('.ds-tree-list', ide);
  const crumbs = one('.ds-crumbs', ide);
  const mapBox = one('.ds-map', ide);
  const pop = one('.ds-pop', ide);
  const wall = one('.ds-wall', ide);
  const HOME = 'vicino-ds/';
  // the line of the file each decision was written on
  const LINE = { wash: '--bg', ink: '--ink-900', cyan: '--color-primary-cyan', radius: '--r-lg', depth: '--shadow-2', face: '--font-sans' };
  const KEYOF = Object.fromEntries(Object.entries(LINE).map(([k, t]) => [t, k]));
  // before a value arrives, what is made from it has none
  const RAW = { wash: '#ffffff', ink: '#8b8b8b', cyan: '#a6a6a6', radius: 0, depth: 0, face: "'Times New Roman'" };
  const landed = new Set(still ? KEYS : []);
  const text = {}; // each file, as it was fetched, or its part of one
  const homeOf = {}; // which of the token files a token is written in
  const users = {}; // what tokens each component's CSS asks for
  let feeds = null; // a token, and every token made from it
  let file = 'tokens';
  let lib = null;

  const get = async (url, as = 'text') => { const r = await fetch(url); if (!r.ok) throw new Error(url); return r[as](); };
  // how many components ask for a token, or for a token made from it
  const usedBy = (token) => {
    const reach = feeds(token);
    return Object.keys(users).filter((n) => [...users[n]].some((t) => reach.has(t)));
  };

  // ---- the colours of the code ----
  const cls = (c, t) => `<b class="c-${c}">${t}</b>`;
  const chip = (t) => `<u class="c-x" style="background: ${t}"></u>`;
  const value = (t) => esc(t).replace(/(#[\da-f]{3,8}\b|(?:rgba?|hsla?)\([^)]*\))|var\((--[\w-]+)|(-?\d*\.?\d+(?:px|%|vw|vh|ms|s|em|rem|deg|fr)?\b)|('[^']*')|([\w-]+)(?=\()/gi, (m, colour, v, n, q, f) => {
    if (colour) return chip(colour) + (colour[0] === '#' ? cls('v', colour) : `${cls('f', colour.slice(0, colour.indexOf('(')))}${colour.slice(colour.indexOf('(')).replace(/[\d.]+%?/g, (x) => cls('n', x))}`);
    if (v) return `${cls('f', 'var')}(<a class="c-go" data-go="${v}">${v}</a>`;
    if (n) return cls('n', n);
    if (q) return cls('v', q);
    return f ? cls('f', f) : m;
  });
  const cssLines = (src) => {
    let deep = false; // inside a comment that runs over the line
    let open = false; // inside a value that does
    let late = ''; // and the name it belongs to, where it starts on the next
    return src.split('\n').map((raw) => {
      let out = '';
      let token = '';
      let rest = raw;
      while (rest) {
        if (deep) {
          const end = rest.indexOf('*/');
          out += cls('c', esc(end < 0 ? rest : rest.slice(0, end + 2)));
          rest = end < 0 ? '' : rest.slice(end + 2);
          deep = end < 0;
          continue;
        }
        const at = rest.indexOf('/*');
        const part = at < 0 ? rest : rest.slice(0, at);
        if (part) {
          const m = part.match(/^(\s*)(--[\w-]+|[a-z-]+)(\s*:\s*)([^;{]*)(;?)(.*)$/i);
          if (open) {
            // a value begun on the line before: the typeface's
            const key = KEYOF[late];
            const [, pad, head, tail] = part.match(/^(\s*)([^,;]*)(.*)$/);
            out += key ? `${pad}<button type="button" class="ds-value" data-key="${key}" aria-haspopup="dialog" aria-expanded="false">${value(head)}</button>${value(tail)}` : value(part);
            token = late;
            late = '';
            open = !/;/.test(part);
          }
          else if (m && !/[{,]\s*$/.test(part)) {
            token = m[2].startsWith('--') ? m[2] : '';
            const wraps = !m[4].trim() && folderOf[file] === 'tokens';
            if (wraps) { late = token; token = ''; }
            const key = KEYOF[token];
            const drawn = value(m[4]);
            out += `${m[1]}${cls('p', m[2])}${m[3]}${key && folderOf[file] === 'tokens' ? `<button type="button" class="ds-value" data-key="${key}" aria-haspopup="dialog" aria-expanded="false">${drawn}</button>` : `<q>${drawn}</q>`}${m[5]}${esc(m[6])}`;
            open = !m[5] && !part.includes('}');
          } else out += /^\s*@/.test(part) ? cls('k', esc(part)) : esc(part).replace(/^([^{}]+)/, (x) => (x.trim() ? cls('s', x) : x)).replace(/[{}]/g, (x) => cls('y', x));
        }
        rest = at < 0 ? '' : rest.slice(at);
        deep = at >= 0;
        if (deep) { // the comment's own opening, so that it is not found again
          const end = rest.indexOf('*/', 2);
          out += cls('c', esc(end < 0 ? rest : rest.slice(0, end + 2)));
          rest = end < 0 ? '' : rest.slice(end + 2);
          deep = end < 0;
        }
      }
      return [out, token];
    });
  };
  const mdLines = (src) => src.split('\n').map((raw) => [/^#/.test(raw) ? `<b class="c-t">${esc(raw)}</b>` : esc(raw)
    .replace(/^- /, cls('k', '- '))
    .replace(/\*\*(.+?)\*\*/, (m) => cls('f', m))
    .replace(/(#[\da-f]{6})\b/gi, (m) => chip(m) + cls('v', m))
    .replace(/(--[\w-]+(?:\*)?)/g, (m) => cls('p', m)), '']);
  // the rules of it that are one of the six values
  const RULES = { Typography: 'face', Surfaces: 'wash', Radius: 'radius', Cyan: 'cyan' };
  // the guide, its own words, a file to each thing an agent goes to it for
  const guideFiles = (src) => {
    const doc = new DOMParser().parseFromString(src, 'text/html');
    const words = (el) => el.textContent.replace(/\s+/g, ' ').trim();
    const under = (name) => { const out = []; let el = [...doc.querySelectorAll('h2')].find((h) => words(h).startsWith(name)); while ((el = el?.nextElementSibling) && el.tagName !== 'H2') out.push(el); return out; };
    const deep = (list, q) => list.flatMap((el) => (el.matches(q) ? [el] : [...el.querySelectorAll(q)]));
    const bold = (t) => t.replace(/^([^.]{3,60}?)\. /, '**$1.** ');
    const contract = deep(under('Prompt contract'), 'p').map(words);
    const rules = contract.filter((t) => /^[A-Z][^.]{2,60}\. /.test(t) && !/^(Before|Extraction|Generate)/.test(t));
    const isPart = (t) => /^(Cards|Command summaries|Campaigns|AI assistant|Report callouts|Sidebar|Layout)/.test(t);
    text.start = ['# How an AI agent draws a Pulse page', '', ...contract.filter((t) => !rules.includes(t)).flatMap((t) => [t, ''])].join('\n').trimEnd();
    text.rules = ['# Rules', '', ...rules.filter((t) => !isPart(t)).flatMap((t) => [bold(t), ''])].join('\n').trimEnd();
    text.patterns = ['# Patterns', '', ...rules.filter(isPart).flatMap((t) => [bold(t), ''])].join('\n').trimEnd();
    text.avoid = ['# Never', '', ...deep(under('What to avoid'), 'li').map((el) => `- ${bold(words(el))}`)].join('\n');
    text.check = ['# Check before you hand it over', '', ...deep(under('What to keep'), 'tr').filter((r) => r.querySelector('td')).map((r) => `- **${words(r.children[0])}.** ${words(r.children[1])}`), '', '## Do it again if', '', ...deep(under('Fail'), 'p').map(words)].join('\n');
  };
  // and the tokens, a file to each kind, each with the comment over it
  const SHELF = [['motion', /^--(ease|dur)/], ['charts', /^--(chart|diagram)/], ['status', /^--(status|severity|generation|data-status|trend|platform|perception|creative)/], ['colors', /^--(green|success|info|red|amber|blue|indigo|orange|yellow|teal|pink|cyan|brand|navy|pulse-lime)\b/], ['type', /^--(fs|type|fw|lh|tracking|heading|display)-/], ['space', /^--(control|chip|module|inner|space|layout|grid|section|bp|panel)-/]];
  const tokenFiles = (src) => {
    const out = { tokens: [], colors: [], status: [], charts: [], type: [], space: [], motion: [] };
    const lines = src.split('\n');
    const at = lines.findIndex((l) => l.startsWith(':root'));
    let over = []; // a comment, until it is known whose it is
    let mine = null; // and a value that runs over its line
    let deep = false;
    for (const l of lines.slice(at + 1, lines.lastIndexOf('}'))) {
      const name = !deep && !mine && l.match(/^\s*(--[\w-]+)/)?.[1];
      if (name) mine = SHELF.find(([, re]) => re.test(name))?.[0] ?? 'tokens';
      if (name) homeOf[name] = mine;
      if (mine) { out[mine].push(...over, l); over = []; if (l.includes(';')) mine = null; } else over.push(l);
      if (l.includes('/*')) deep = true;
      if (l.includes('*/')) deep = false;
    }
    for (const [n, body] of Object.entries(out)) text[n] = [...(n === 'tokens' ? lines.slice(0, at) : []), ':root {', ...body, '}'].join('\n').replace(/\n\s*\n(?=\s*\n)/g, '\n').replace(':root {\n\n', ':root {\n');
  };

  // a page of markup, as it would be written: a tag to a line, its drawings
  // folded away
  const VOID = /^(img|input|br|hr|source)$/;
  const pretty = (el, pad = '') => {
    const tag = el.tagName.toLowerCase();
    const attrs = [...el.attributes].filter((a) => !/^(style|tabindex|aria-(hidden|pressed|current|expanded|controls|checked|selected|live)|loading|decoding|hidden|inert|data-(n|edge))$/.test(a.name) && !(a.name === 'alt' && !a.value)).map((a) => ` ${a.name}${a.value ? `="${a.value.replace(/"/g, '&quot;')}"` : ''}`).join('');
    if (tag === 'svg') return `${pad}<svg${attrs}>…</svg>`;
    if (VOID.test(tag)) return `${pad}<${tag}${attrs} />`;
    const kids = [...el.childNodes].filter((n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()));
    if (!kids.some((n) => n.nodeType === 1)) return `${pad}<${tag}${attrs}>${el.textContent.replace(/\s+/g, ' ').trim()}</${tag}>`;
    return [`${pad}<${tag}${attrs}>`, ...kids.map((n) => (n.nodeType === 1 ? pretty(n, `${pad}  `) : `${pad}  ${n.textContent.replace(/\s+/g, ' ').trim()}`)), `${pad}</${tag}>`].join('\n');
  };
  const htmlLines = (src) => src.split('\n').map((raw) => [esc(raw).replace(/&lt;(\/?)([\w-]+)((?:\s+[\w:-]+(?:="[^"]*")?)*)(\s*\/?>)/g, (_, end, tag, attrs, shut) => `${cls('b', `&lt;${end}`)}${cls('g', tag)}${attrs.replace(/([\w:-]+)(="[^"]*")?/g, (m, name, v) => `${cls('p', name)}${v ? `=${cls('q', v.slice(1))}` : ''}`)}${cls('b', shut)}`), '']);

  // ---- the project ----
  // every file by the folder it is in, as the explorer has it
  const leafs = Object.fromEntries(all('[data-open]', tree).map((b) => [b.dataset.open, b]));
  const folderOf = {};
  for (const [id, b] of Object.entries(leafs)) folderOf[id] = id === 'node' ? 'canvas' : b.closest('[data-kind]').dataset.kind; // (the node is Canvas's, and is not fetched with the library)
  const dirs = (el) => { const out = []; for (let d = el.closest('.ds-dir'); d; d = d.parentElement.closest('.ds-dir')) out.unshift(d); return out; };
  const nameOf = (id) => leafs[id].dataset.name;
  const pathOf = (id) => dirs(leafs[id]).map((x) => one('.ds-folder span', x).textContent);
  const iconOf = (id) => one('.ds-ext', leafs[id]).outerHTML;
  // what is not in the library, and is written or fetched when it is asked for
  const WRITTEN = {
    node: () => pretty(one("[data-n='n2']", vc)),
  };

  // ---- the file on the screen ----
  const LINKS = { tokens: ['vicino-ds/brand.html', 'Brand book'], guide: ['vicino-ds/guide.html', 'Whole guide'], components: ['vicino-ds/components/html-component-preview.html', 'All 62 components'] };
  const link = one('.ds-tabs a', ide);
  const ln = one('[data-ds-ln]', ide);
  const roll = one('.ds-roll', ide);
  const places = {};
  const keepPlace = () => { if (file && one('.is-now', code)) places[file] = [code.scrollTop, all('.ds-l', code).indexOf(one('.is-now', code))]; };
  const drawFile = () => {
    const src = text[file];
    if (!src) return;
    const { lang } = leafs[file].dataset;
    const raw = src.split('\n');
    const lines = { md: mdLines, html: htmlLines, css: cssLines }[lang](src);
    code.classList.toggle('is-prose', lang === 'md');
    code.innerHTML = lines.map(([line_, token], i) => {
      const key = file === 'tokens' && KEYOF[token];
      const deep = raw[i].search(/\S|$/);
      const rule = file === 'rules' && RULES[raw[i].match(/^\*\*(\w+)\./)?.[1]];
      const note = key ? `<div class="ds-lens-note"><button type="button" tabindex="-1" data-users="${token}">${key === 'wash' ? 'the ground every page stands on' : `${usedBy(token).length} component files use this`}</button></div>` : '';
      return `${note}<div class="ds-l${key && !landed.has(key) ? ' is-empty' : ''}"${token ? ` data-t="${token}"` : ''}${rule ? ` data-rule="${rule}"` : ''}><s>${i + 1}</s><span${lang !== 'md' && deep > 1 ? ` style="--g: ${deep}"` : ''}>${line_ || ' '}</span></div>`;
    }).join('');
    const [top, line_] = places[file] ?? [0, 0]; // a file opens where it was left
    code.scrollTop = top;
    stand(all('.ds-l', code)[line_]);
    rewrite();
    sketch();
    outline();
  };
  // where the reader is in it
  let wide1 = 0; // how wide a letter of it is
  const caret = document.createElement('i');
  caret.className = 'ds-caret';
  const stand = (l, x = 0) => {
    one('.is-now', code)?.classList.remove('is-now');
    if (!l) return;
    l.classList.add('is-now');
    const words = one('span', l);
    if (!wide1) { const p = document.createElement('b'); p.textContent = 'x'.repeat(100); p.style.cssText = 'position: absolute; visibility: hidden'; code.append(p); wide1 = p.offsetWidth / 100; p.remove(); }
    const col = code.classList.contains('is-prose') ? 0 : clamp(Math.round(x / wide1), 0, words.textContent.trimEnd().length);
    caret.style.left = `${words.offsetLeft + col * wide1}px`;
    l.append(caret);
    ln.textContent = `Ln ${one('s', l).textContent}, Col ${col + 1}`;
  };
  // the file in small, down its side, in its own colours
  const TINT = { c: '#5d6268', p: '#6fa3c7', v: '#b57a62', n: '#93a988', s: '#b79c68', f: '#b8b88e', t: '#5b8fc2', k: '#a573a1', g: '#5fae74', q: '#86aecf', b: '#6d7277' };
  const sketch = () => {
    const c = one('canvas', mapBox);
    const [w, h] = [mapBox.clientWidth, mapBox.clientHeight];
    if (!w) { scrolled(); return; }
    const lines = all('.ds-l > span', code);
    const step = 2;
    const long = Math.max(h, lines.length * step);
    const dpr = Math.min(devicePixelRatio, 2, 15000 / long);
    c.width = w * dpr;
    c.height = long * dpr;
    c.style.height = `${long}px`;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    lines.forEach((l, i) => {
      let x = 5;
      const put = (t, colour) => { for (const m of t.matchAll(/\S+|\s+/g)) { const n = m[0].length * 0.82; if (m[0].trim() && x < w) { g.fillStyle = colour; g.fillRect(x, i * step, Math.min(n, w - x) - 0.3, 1.2); } x += n; } };
      const walk = (el, colour) => { for (const n of el.childNodes) { if (n.nodeType === 3) put(n.textContent, colour); else if (n.className === 'c-x') { g.fillStyle = n.style.background; g.fillRect(x, i * step - 0.2, 2.4, 1.6); x += 2.8; } else walk(n, TINT[n.className?.slice?.(2)] ?? colour); } };
      walk(l, '#8b9096');
    });
    mapBox.long = lines.length * step;
    scrolled();
  };
  const scrolled = () => {
    const [i, r] = [one('i', mapBox), one('i', roll)];
    const [at, high, seen_] = [code.scrollTop, code.scrollHeight, code.clientHeight];
    const share = clamp(seen_ / high);
    mapBox.off = Math.max(0, (mapBox.long ?? 0) - mapBox.clientHeight) * (at / Math.max(1, high - seen_));
    one('canvas', mapBox).style.transform = `translateY(${-mapBox.off}px)`;
    i.style.height = `${mapBox.long * share}px`;
    i.style.transform = `translateY(${mapBox.long * (at / high) - mapBox.off}px)`;
    r.style.height = `${Math.max(28, share * seen_)}px`;
    r.style.transform = `translateY(${(at / Math.max(1, high - seen_)) * (seen_ - Math.max(28, share * seen_))}px)`;
    roll.hidden = share > 0.999;
  };
  let popAt = 0; // where the file was when a value was opened
  code.addEventListener('scroll', () => { scrolled(); if (Math.abs(code.scrollTop - popAt) > 6) shutPop(); });
  mapBox.addEventListener('click', (e) => glide(((e.clientY - mapBox.getBoundingClientRect().top + mapBox.off) / mapBox.long) * code.scrollHeight - code.clientHeight / 2));
  roll.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    roll.setPointerCapture(e.pointerId);
    const to = (y) => { code.scrollTop = ((y - roll.getBoundingClientRect().top) / roll.clientHeight) * code.scrollHeight - code.clientHeight / 2; };
    if (e.target === roll) to(e.clientY);
    const [y0, s0] = [e.clientY, code.scrollTop];
    const move = (m) => { code.scrollTop = s0 + ((m.clientY - y0) / roll.clientHeight) * code.scrollHeight; };
    roll.addEventListener('pointermove', move);
    roll.addEventListener('lostpointercapture', () => roll.removeEventListener('pointermove', move), { once: true });
  });
  let gliding = 0;
  const glide = (to, ms = 420) => {
    const me = (gliding += 1);
    const from = code.scrollTop;
    const end = clamp(to, 0, code.scrollHeight - code.clientHeight);
    if (still || document.hidden) { code.scrollTop = end; return; }
    const t0 = performance.now();
    const step = (t) => {
      if (me !== gliding) return;
      const k = clamp((t - t0) / ms);
      code.scrollTop = from + (end - from) * ease(k);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const lineOf = (token) => one(`.ds-l[data-t='${token}']`, code);
  const reveal = (token) => { const l = lineOf(token); if (l) glide(l.offsetTop - code.clientHeight * 0.42); return l; };
  const toLine = (n) => { const l = all('.ds-l', code)[n - 1]; if (!l) return; stand(l); glide(l.offsetTop - code.clientHeight * 0.4); };

  // ---- what has been changed and not yet committed ----
  let base = { ...now }; // the choices as they were last committed
  let written = 0; // and how many of the values had come by then
  const altered = () => {
    const [is, was] = [pulseWear(now), pulseWear(base)];
    const names = new Set([...Object.keys(is), ...Object.keys(was)].filter((n) => is[n] !== was[n] && homeOf[n]));
    const files = new Set([...names].map((n) => homeOf[n]));
    if (landed.size > written) files.add('tokens');
    return { names, files };
  };
  // the file, wherever a choice has changed it
  const rewrite = () => {
    if (!tokens) return;
    const { names, files } = altered();
    const worn = pulseWear(now);
    if (folderOf[file] === 'tokens') for (const l of all('.ds-l[data-t]', code)) {
      const n = l.dataset.t;
      const mine = n in worn;
      if (mine || l.worn) {
        const v = worn[n] ?? tokens.find(([x]) => x === n)[1].split(n === LINE.face ? ',' : '\n')[0];
        const t = one('.ds-value, q', l);
        if (t) t.innerHTML = value(mine && n === LINE.face ? v.split(',')[0] : v.startsWith('hsl') ? `#${hexed(getColour(v))[0].toLowerCase()}` : v);
        l.worn = mine;
      }
      l.classList.toggle('is-changed', names.has(n) || (file === 'tokens' && !!KEYOF[n] && landed.has(KEYOF[n]) && landed.size > written));
    }
    for (const [id, b] of Object.entries(leafs)) b.classList.toggle('is-changed', files.has(id));
    for (const x of all('.ds-dir', tree)) x.classList.toggle('has-changed', !!one('.is-changed', x));
    const badge = one("[data-act='git']", ide);
    badge.dataset.count = files.size || '';
    one('[data-ds-branch]', ide).textContent = files.size ? 'main*' : 'main';
    drawTabs();
    if (sides.dataset.view === 'git') drawGit(files);
  };
  const probe = document.createElement('i');
  const getColour = (v) => { probe.style.color = v; root.append(probe); const c = getComputedStyle(probe).color; probe.remove(); return c; };

  // ---- the files that are open ----
  // one opened by a single press is only passing through, in italics, and the
  // next takes its place; pressed twice, or changed, it stays
  let shelf = ['rules', 'SignalCard', 'tokens'].map((id) => ({ id, stays: true }));
  const shelfBox = one('.ds-tabs-list', ide);
  const drawTabs = () => {
    const held = shelfBox.contains(document.activeElement) ? document.activeElement.closest('[data-tab]')?.dataset.tab : null;
    shelfBox.innerHTML = shelf.map(({ id, stays }) => `<span class="ds-file-tab${stays ? '' : ' is-passing'}${id === file ? ' is-on' : ''}${leafs[id].classList.contains('is-changed') ? ' is-changed' : ''}" data-tab="${id}"><button type="button" aria-pressed="${id === file}">${iconOf(id)}<span>${nameOf(id)}</span></button><button type="button" class="is-shut" tabindex="-1" aria-label="Close ${nameOf(id)}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 4.5 7 7M11.5 4.5l-7 7" /></svg></button></span>`).join('');
    const on = one('.is-on', shelfBox);
    if (on && (on.offsetLeft < shelfBox.scrollLeft || on.offsetLeft + on.offsetWidth > shelfBox.scrollLeft + shelfBox.clientWidth)) shelfBox.scrollLeft = on.offsetLeft - 20;
    if (held) one(`[data-tab='${held}'] button`, shelfBox)?.focus({ preventScroll: true });
  };
  shelfBox.addEventListener('click', (e) => {
    const { tab } = e.target.closest('[data-tab]')?.dataset ?? {};
    if (!tab) return;
    if (!e.target.closest('.is-shut')) { open(tab, 'tab'); return; }
    const i = shelf.findIndex((x) => x.id === tab);
    shelf.splice(i, 1);
    if (tab !== file) { drawTabs(); return; }
    const next = shelf[i] ?? shelf[i - 1];
    delete places[tab];
    code.replaceChildren();
    if (next) open(next.id, 'tab'); else {
      file = null;
      crumbs.textContent = '';
      ln.textContent = '';
      ide.classList.add('is-none');
      for (const b of Object.values(leafs)) b.setAttribute('aria-pressed', 'false');
      drawTabs();
      sketch();
      outline();
      clearWall();
    }
  });
  const stay = (id) => { const x = shelf.find((y) => y.id === id); if (x && !x.stays) { x.stays = true; drawTabs(); } };
  shelfBox.addEventListener('dblclick', (e) => stay(e.target.closest('[data-tab]')?.dataset.tab));

  const unfold = (key, on) => {
    const b = one(`[data-folder='${key}']`, tree);
    // where there is room for only a few rows, one folder of a kind is open at a time
    if (on && narrow()) for (const d_ of b.closest('.ds-dir').parentElement.children) if (d_.matches('.ds-dir') && !d_.contains(b)) unfold(one('.ds-folder', d_).dataset.folder, false);
    b.setAttribute('aria-expanded', String(on));
    b.nextElementSibling.hidden = !on;
  };
  const trail = ['tokens']; // where the reader has been, for the two arrows
  let here = 0;
  const arrows = all('[data-go-to]', ide);
  const open = (id, from) => {
    if (!text[id]) {
      const made = WRITTEN[id]?.();
      if (made?.then) { made.then((t) => { text[id] = t.replace(/\r/g, '').trimEnd(); open(id, from); }, () => {}); return; }
      if (!made) return;
      text[id] = made;
    }
    if (!shelf.some((x) => x.id === id)) {
      const i = shelf.findIndex((x) => !x.stays);
      if (i < 0) shelf.push({ id, stays: false }); else shelf[i] = { id, stays: false };
    }
    if (from !== 'arrow' && trail[here] !== id) { trail.length = here + 1; trail.push(id); here += 1; }
    arrows[0].disabled = here === 0;
    arrows[1].disabled = here === trail.length - 1;
    keepPlace();
    file = id;
    ide.classList.remove('is-none');
    shutPop();
    const kind = folderOf[id];
    if (from !== 'tree') for (const d_ of dirs(leafs[id])) unfold(one('.ds-folder', d_).dataset.folder, true);
    for (const [x, b] of Object.entries(leafs)) b.setAttribute('aria-pressed', String(x === id));
    const b = leafs[id];
    if (from !== 'tree') tree.scrollTop += b.getBoundingClientRect().top - tree.getBoundingClientRect().top - tree.clientHeight / 2;
    crumbs.innerHTML = [...pathOf(id).map(esc), `${iconOf(id)}${nameOf(id)}`, '…'].join('<svg viewBox="0 0 16 16"><path d="m6 4 4 4-4 4" /></svg>');
    const [href, called] = LINKS[kind] ?? LINKS.tokens;
    link.href = href;
    link.title = called;
    one('span', link).textContent = `${called} (opens in a new tab)`;
    one('[data-ds-lang]', ide).textContent = { md: 'Markdown', css: 'CSS', html: 'HTML' }[b.dataset.lang];
    drawFile();
    if (kind === 'components') visit(id, from === 'wall' ? from : 'code'); else if (from !== 'land') clearWall();
  };
  for (const a of arrows) a.addEventListener('click', () => { here = clamp(here + +a.dataset.goTo, 0, trail.length - 1); open(trail[here], 'arrow'); });
  if (narrow()) unfold('tokens', true);
  tree.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (b) { open(b.dataset.open, 'tree'); return; }
    const f = e.target.closest('[data-folder]');
    if (f) unfold(f.dataset.folder, f.getAttribute('aria-expanded') !== 'true');
  });
  tree.addEventListener('dblclick', (e) => stay(e.target.closest('[data-open]')?.dataset.open));
  // one stop for the Tab key, and the arrows from there, as a tree has it
  const reach = (b) => { for (const x of all('button', tree)) x.tabIndex = x === b ? 0 : -1; b.focus(); };
  tree.addEventListener('focusin', (e) => { if (e.target.matches('button')) for (const x of all('button', tree)) x.tabIndex = x === e.target ? 0 : -1; });
  tree.addEventListener('keydown', (e) => {
    const list = all('button', tree).filter((b) => b.offsetWidth);
    const b = document.activeElement;
    const i = list.indexOf(b);
    const f = b.dataset.folder;
    const isOpen = f && b.getAttribute('aria-expanded') === 'true';
    if (e.key === 'ArrowRight' && f && !isOpen) { e.preventDefault(); unfold(f, true); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); if (isOpen) unfold(f, false); else { const up = dirs(b).at(f ? -2 : -1); if (up) reach(one('.ds-folder', up)); } return; }
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, ArrowRight: f ? i + 1 : -1, Home: 0, End: list.length - 1 }[e.key];
    if (to == null || !list[to]) return;
    e.preventDefault();
    reach(list[to]);
  });

  // ---- its side bar: the files, a search of them all, and what has changed ----
  const sides = one('.ds-tree', ide);
  const VIEWS = { files: 'Explorer', search: 'Search', git: 'Source Control' };
  const acts = all('[data-act]', ide);
  const flank = one('[data-ds-sides]', ide);
  const showSides = (on) => { ide.classList.toggle('is-flush', !on); flank.setAttribute('aria-pressed', String(on)); for (const a of acts) a.setAttribute('aria-pressed', String(on && a.dataset.act === sides.dataset.view)); sketch(); };
  const showView = (to) => {
    sides.dataset.view = to;
    one('[data-ds-view-name]', ide).textContent = VIEWS[to];
    showSides(true);
    if (to === 'git') drawGit(altered().files);
    if (to === 'search') one('.ds-search input', ide).focus({ preventScroll: true });
  };
  for (const a of acts) a.addEventListener('click', () => { if (a.getAttribute('aria-pressed') === 'true') showSides(false); else showView(a.dataset.act); });
  flank.addEventListener('click', () => showSides(ide.classList.contains('is-flush')));
  for (const b of all('[data-fold]', ide)) b.addEventListener('click', () => {
    const on = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(on));
    one(`[data-in-fold='${b.dataset.fold}']`, ide).hidden = !on;
    outline();
  });
  one("[data-in-fold='timeline']", ide).innerHTML = '<p>The active editor cannot provide timeline information.</p>';
  // what the file has in it, by its headings or its rules
  const lineup = one("[data-in-fold='outline']", ide);
  const outline = () => {
    if (lineup.hidden) return;
    const { lang } = file ? leafs[file].dataset : {};
    const src = (text[file] ?? '').split('\n');
    const found = src.flatMap((l, i) => {
      const m = lang === 'md' ? l.match(/^(#+) (.+)|^(?:- )?\*\*(.+?)\.?\*\*/) : lang === 'css' ? l.match(/^\s*(--[\w-]+)(?=:)|^([.#@:][^{]+)\{/) : lang === 'html' ? l.match(/^ {0,6}<(\w+)[^>]*?class="([^"]+)"/) : null;
      return m ? [[i + 1, (lang === 'html' ? `${m[1]}.${m[2].split(' ')[0]}` : m[2] ?? m[1] ?? m[3]).trim()]] : [];
    }).slice(0, 80);
    lineup.innerHTML = found.length ? found.map(([n, t]) => `<button type="button" data-line="${n}"><i>${lang === 'md' ? '#' : lang === 'css' ? '◇' : '▫'}</i><span>${esc(t)}</span></button>`).join('') : '<p>No symbols found in this document.</p>';
  };
  lineup.addEventListener('click', (e) => { const b = e.target.closest('[data-line]'); if (b) toLine(+b.dataset.line); });

  const seek = one('.ds-search', ide);
  const seekIn = one('input', seek);
  let seeking = 0;
  seekIn.addEventListener('input', () => { clearTimeout(seeking); seeking = setTimeout(find, 140); });
  const find = () => {
    const q = seekIn.value.trim().toLowerCase();
    const [told_, out] = [one('p', seek), one('div', seek)];
    if (q.length < 2) { told_.textContent = ''; out.replaceChildren(); return; }
    let n = 0;
    const hits = Object.keys(leafs).filter((id) => text[id]).map((id) => ({ id, lines: text[id].split('\n').flatMap((l, i) => (l.toLowerCase().includes(q) ? [[i + 1, l.trim()]] : [])) })).filter((h) => h.lines.length);
    for (const h of hits) n += h.lines.length;
    told_.textContent = n ? `${n} result${n === 1 ? '' : 's'} in ${hits.length} file${hits.length === 1 ? '' : 's'}` : 'No results found';
    const mark = (l) => { const i = l.toLowerCase().indexOf(q); const from = Math.max(0, i - 14); return `${from ? '…' : ''}${esc(l.slice(from, i))}<mark>${esc(l.slice(i, i + q.length))}</mark>${esc(l.slice(i + q.length, i + 60))}`; };
    let left = 160;
    out.innerHTML = hits.map(({ id, lines }) => { const some = lines.slice(0, Math.max(0, left)); left -= some.length; return some.length ? `<div><b>${iconOf(id)}<span>${nameOf(id)}</span><small>${lines.length}</small></b>${some.map(([i, l]) => `<button type="button" data-in="${id}" data-line="${i}">${mark(l)}</button>`).join('')}</div>` : ''; }).join('');
  };
  seek.addEventListener('click', (e) => { const b = e.target.closest('[data-line]'); if (!b) return; if (file !== b.dataset.in) open(b.dataset.in, 'search'); toLine(+b.dataset.line); });

  const git = one('.ds-git', ide);
  const drawGit = (files) => {
    const list = Object.keys(leafs).filter((id) => files.has(id));
    git.innerHTML = `<p class="ds-note_">${list.length ? 'Message (⌘⏎ to commit on “main”)' : 'Nothing to commit on “main”'}</p><button type="button" class="ds-commit" data-commit${list.length ? '' : ' disabled'}>✓ Commit</button><b><span>Changes</span>${list.length > (landed.size > written ? 1 : 0) || altered().names.size ? '<button type="button" data-discard aria-label="Discard all changes" title="Discard all changes"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6.5h6a3.3 3.3 0 0 1 0 6.6H7M3.5 6.5 6.3 3.7M3.5 6.5l2.8 2.8" /></svg></button>' : ''}<small>${list.length}</small></b>${list.map((id) => `<button type="button" data-in="${id}">${iconOf(id)}<span>${nameOf(id)}</span><small>${pathOf(id).join('/')}</small><em>M</em></button>`).join('')}`;
  };
  git.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.in) { open(b.dataset.in, 'git'); const l = one('.is-changed', code); if (l) toLine(+one('s', l).textContent); } else if (b.matches('[data-discard]')) { for (const k of KEYS) if (now[k] !== base[k]) set(k, base[k], 'git'); rewrite(); say('Changes discarded'); } else { base = { ...now }; written = landed.size; rewrite(); say('Committed to main'); }
  });

  // ---- going to a file by its name ----
  const quick = one('.ds-quick', ide);
  const asker = one('[data-ds-quick]', ide);
  const quickIn = one('input', quick);
  const quickBox = one('[role]', quick);
  const offer = () => {
    const q = quickIn.value.trim().toLowerCase();
    const found = Object.keys(leafs).filter((id) => `${pathOf(id).join('/')}/${nameOf(id)}`.toLowerCase().includes(q));
    const first_ = q ? found : [...new Set([...trail.toReversed(), ...found])];
    quickBox.innerHTML = first_.slice(0, 9).map((id, i) => `<button type="button" tabindex="-1" data-in="${id}"${i ? '' : ' class="is-at"'}>${iconOf(id)}<span>${nameOf(id)}</span><small>${pathOf(id).join('/')}</small></button>`).join('') || '<p>No matching results</p>';
  };
  const shutQuick = (back) => { if (quick.hidden) return false; quick.hidden = true; asker.setAttribute('aria-expanded', 'false'); if (back) asker.focus({ preventScroll: true }); return true; };
  const openQuick = () => { quick.hidden = false; asker.setAttribute('aria-expanded', 'true'); quickIn.value = ''; offer(); quickIn.focus({ preventScroll: true }); };
  asker.addEventListener('click', () => { if (!shutQuick()) openQuick(); });
  quickIn.addEventListener('input', offer);
  quickIn.addEventListener('keydown', (e) => {
    const list = all('button', quickBox);
    const i = list.findIndex((b) => b.classList.contains('is-at'));
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (by && list.length) { e.preventDefault(); list[i].classList.remove('is-at'); list[(i + by + list.length) % list.length].classList.add('is-at'); }
    if (e.key === 'Enter' && list[i]) { e.preventDefault(); shutQuick(true); open(list[i].dataset.in, 'quick'); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shutQuick(true); }
  });
  quickBox.addEventListener('click', (e) => { const b = e.target.closest('[data-in]'); if (b) { shutQuick(true); open(b.dataset.in, 'quick'); } });
  quick.addEventListener('focusout', (e) => { if (!quick.contains(e.relatedTarget) && e.relatedTarget !== asker) shutQuick(); });

  // ---- one of the values, changed where it is written ----
  const shutPop = (back = false) => {
    if (pop.hidden) return;
    pop.hidden = true;
    const b = one("[aria-expanded='true']", code);
    b?.setAttribute('aria-expanded', 'false');
    if (back) b?.focus({ preventScroll: true });
  };
  const openPop = (b, keys) => {
    const { key } = b.dataset;
    shutPop();
    pop.innerHTML = `<b>${CHOICES[key].name}</b>`;
    pop.append(control(key));
    pop.setAttribute('aria-label', CHOICES[key].name);
    pop.hidden = false;
    popAt = code.scrollTop;
    b.setAttribute('aria-expanded', 'true');
    const [x, y] = within(b, pop.parentElement, 0, 1);
    const over_ = y + pop.offsetHeight + 12 > pop.parentElement.clientHeight;
    pop.style.translate = `${Math.min(x, pop.parentElement.clientWidth - pop.offsetWidth - 12)}px ${over_ ? y - b.offsetHeight - pop.offsetHeight - 8 : y + 6}px`;
    (keys ? one("input, [aria-pressed='true']", pop) ?? one('button', pop) : pop).focus({ preventScroll: true });
  };
  code.addEventListener('click', (e) => {
    const l_ = e.target.closest('.ds-l');
    if (l_) stand(l_, e.clientX - one('span', l_).getBoundingClientRect().left);
    const go = e.target.closest('[data-go]');
    if (go) { open(homeOf[go.dataset.go] ?? 'tokens', 'code'); lens(go.dataset.go); return; }
    const b = e.target.closest('.ds-value');
    if (b) {
      const was = b.getAttribute('aria-expanded') === 'true';
      lens(LINE[b.dataset.key], false);
      if (was) shutPop(); else openPop(b, e.detail === 0);
      return;
    }
    const note = e.target.closest('[data-users]');
    const t = note?.dataset.users ?? e.target.closest('.ds-l[data-t]')?.dataset.t;
    if (t) { if (note) preview(true); lens(t, false); return; }
    const rule = e.target.closest('[data-rule]')?.dataset.rule;
    if (rule) { for (const l of all('.is-lens', code)) l.classList.remove('is-lens'); e.target.closest('.ds-l').classList.add('is-lens'); light(LINE[rule]); }
  });
  ide.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'p' && !e.shiftKey) { e.preventDefault(); openQuick(); return; }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); showSides(ide.classList.contains('is-flush')); return; }
    if (e.key !== 'Escape') return;
    if (!pop.hidden) { e.preventDefault(); e.stopPropagation(); shutPop(true); } else if (!hall.open) clearWall();
  });
  document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('.ds-value')) shutPop(); });
  inner(ide, one('.ds-desk', ide));

  // ---- what is made from them, put away until it is wanted ----
  const peek = one('[data-ds-view]', ide);
  const seenAll = () => ide.classList.contains('is-open-view');
  const preview = (on) => {
    if (on === seenAll()) return;
    ide.classList.toggle('is-open-view', on);
    peek.setAttribute('aria-expanded', String(on));
    say(on ? 'Preview open' : 'Preview closed');
    wide1 = 0;
    drawTabs();
    if (text[file]) { sketch(); stand(one('.is-now', code)); }
    if (!on || !strips) return;
    eye.put(wide_());
    if (folderOf[file] === 'components') visit(file, 'code');
  };
  peek.addEventListener('click', () => preview(!seenAll()));
  one('[data-ds-unview]', ide).addEventListener('click', () => { preview(false); peek.focus({ preventScroll: true }); });
  // and what the agents made with them is the next thing on the page
  for (const b of all('[data-ds-agents]', ide)) b.addEventListener('click', () => { if (hall.open) hall.shut(); document.getElementById('pulse').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); });

  // ---- on the page, and full screen ----
  const sized = () => { wide1 = 0; if (text[file]) { sketch(); stand(one('.is-now', code)); } if (strips) clearWall(); };
  const hall = theater(ide, 'The design system, in a code editor', {
    before: () => { shutPop(); return [code, tree].map((el) => el.scrollTop / el.scrollHeight); }, // its lines are another height there
    after: (opens, [a, b]) => { code.scrollTop = a * code.scrollHeight; tree.scrollTop = b * tree.scrollHeight; drawTabs(); sized(); },
    escape: () => { if (shutQuick(true)) return true; if (pop.hidden) return false; shutPop(true); return true; },
  });

  // ---- the wall ----
  // strips of it, side by side: a row holds what stands abreast
  const WALL = [
    [980, ['GeoChart'], ['MetricCard', 'MetricCard-2', 'MetricCard-3', 'MetricCard-4'], ['FunnelChart'], ['DonutChart', 'PieChart'], ['DataTable'], ['CampaignRow']],
    [640, ['ActivityHeatmap'], ['WordCloud'], ['ConfirmBar'], ['SignalCard'], ['SignalCard-2'], ['SignalCard-3'], ['ApprovalChain', 'Popover'], ['Timeline']],
    [1126, ['ComboChart'], ['LineChart'], ['CalendarPostBlock', 'CalendarPostBlock-2', 'CalendarPostBlock-3'], ['MirroredBarChart'], ['CommandSummary'], ['ReportCallout', 'ReportCallout-2', 'ActionCard']],
    [460, ['StatList'], ['StatList-2'], ['RadarChart'], ['ScoreGauge'], ['StatList-3'], ['DataList'], ['MetricBlock', 'MetricBlock-2']],
    [920, ['CalendarPopover'], ['StatusPill'], ['Modal'], ['FeedbackState'], ['SignalRow'], ['SourceCitationRow']],
    [572, ['VerticalBarChart'], ['TreemapChart'], ['VerticalBarChart-2'], ['PlatformPreview'], ['DateRangeControl']],
    [1166, ['Button'], ['Icon', 'Sidebar']],
  ];
  const sheets = new Map(); // a component's CSS, once, for every copy of it
  const sheet = (css) => {
    if (!sheets.has(css)) { const s = new CSSStyleSheet(); s.replaceSync(css); sheets.set(css, s); }
    return sheets.get(css);
  };
  const part = (key) => {
    const c = lib[key];
    const el = document.createElement('div');
    el.className = 'ds-part';
    el.inert = true;
    const shade = el.attachShadow({ mode: 'open' });
    shade.adoptedStyleSheets = [sheet(':host { display: block } * { animation-duration: 0s !important }'), ...c.css.filter((n) => text[n]).map((n) => sheet(text[n])), ...(c.own ? [sheet(c.own)] : [])];
    shade.innerHTML = c.html;
    return el;
  };
  let strips = null;
  let wallAt = null;
  const eye = camera((v, moving) => {
    const k = wall.clientWidth / v.w;
    strips.style.willChange = moving ? 'transform' : '';
    strips.style.transform = `translate(${wall.clientWidth / 2 - v.x * k}px, ${wall.clientHeight / 2 - v.y * k}px) scale(${k})`;
    strips.style.setProperty('--k', k);
    wall.style.setProperty('--names', k > 0.42 ? 1 : 0);
  });
  const wide_ = () => {
    const [w, h] = [strips.offsetWidth, strips.offsetHeight];
    const ratio = wall.clientWidth / wall.clientHeight;
    if (ratio < 1.3 && !narrow()) return { x: 868, y: 868 / ratio, w: 1736 }; // beside the code, its first two strips from the top
    const see = Math.min(narrow() ? 1320 : h * 0.62 * ratio, w);
    return { x: Math.min(w * 0.36, w / 2), y: h * 0.4, w: see };
  };
  const every = () => { const h = strips.offsetHeight; return { x: strips.offsetWidth / 2, y: h / 2, w: Math.min(strips.offsetWidth, h * (wall.clientWidth / wall.clientHeight)) }; };
  const told = one('[data-ds-told]', ide);
  const PLAIN = told.innerHTML;
  const go = (view) => { if (!wall.clientWidth) return; if (still) eye.put(view); else eye.fly(view); };
  const clearWall = () => {
    wall.classList.remove('is-lens', 'is-solo');
    for (const el of all('.is-user, .is-open', ide)) el.classList.remove('is-user', 'is-open');
    for (const l of all('.is-lens', code)) l.classList.remove('is-lens');
    told.innerHTML = PLAIN;
    if (strips) go(wide_());
  };
  // one component, come up to
  const visit = (name, from) => {
    if (!strips) return;
    wall.classList.remove('is-lens');
    for (const el of all('.is-user, .is-open', ide)) el.classList.remove('is-user', 'is-open');
    const tiles = all('.ds-tile', strips).filter((t) => t.dataset.of === name || lib[t.dataset.c].css.at(-1) === name);
    const tile = (from === 'wall' && wallAt && tiles.includes(wallAt) ? wallAt : tiles[0]);
    if (!tile) { told.innerHTML = `<em>${name}</em>`; return; }
    wall.classList.add('is-solo');
    tile.classList.add('is-open');
    told.innerHTML = `<em>${name}</em>`;
    const k = strips.getBoundingClientRect().width / strips.offsetWidth;
    const a = tile.getBoundingClientRect();
    const b = strips.getBoundingClientRect();
    const r = { x: (a.left - b.left) / k, y: (a.top - b.top) / k, w: a.width / k, h: a.height / k };
    const ratio = wall.clientWidth / wall.clientHeight;
    go({ x: r.x + r.w / 2, y: r.y + r.h / 2, w: Math.max(r.w * 1.22, r.h * 1.2 * ratio, 620) });
  };
  // everything that uses a token, lit where it stands
  const light = (token) => {
    const names = usedBy(token);
    wall.classList.remove('is-solo');
    wall.classList.add('is-lens');
    for (const t of all('.ds-tile', strips ?? wall)) {
      t.classList.remove('is-open');
      t.classList.toggle('is-user', lib[t.dataset.c].css.some((n) => names.includes(n)));
    }
    for (const b of all('button', tree)) b.classList.toggle('is-user', names.includes(b.dataset.open));
    for (const d_ of all('.ds-dir', tree)) one('.ds-folder', d_).classList.toggle('is-user', !!one('[data-open].is-user', d_));
    told.innerHTML = names.length ? `<em>${token}</em> is used in ${names.length} component file${names.length === 1 ? '' : 's'}` : `<em>${token}</em> is used by the pages themselves`;
    if (!names.length) wall.classList.remove('is-lens');
    if (strips) go(every());
    say(told.textContent);
  };
  const lens = (token, scroll = true) => {
    for (const l of all('.is-lens', code)) l.classList.remove('is-lens');
    const l = scroll ? reveal(token) : lineOf(token);
    l?.classList.add('is-lens');
    if (l) stand(l);
    light(token);
  };
  const buildWall = () => {
    const pulse = document.createElement('div');
    pulse.className = 'ds-pulse';
    strips = document.createElement('div');
    strips.className = 'ds-strips';
    for (const [w, ...rows] of WALL) {
      const strip = document.createElement('div');
      strip.className = 'ds-strip';
      strip.style.width = `${w}px`;
      for (const names of rows) {
        const row = document.createElement('div');
        row.className = 'ds-row';
        for (const key of names) {
          if (!lib[key]) continue;
          const tile = document.createElement('div');
          tile.className = 'ds-tile';
          tile.dataset.c = key;
          tile.dataset.of = lib[key].of;
          if (names.length > 1 && lib[key].w < 330 && lib[key].w < w / names.length) tile.style.flex = `0 1 ${lib[key].w}px`;
          tile.innerHTML = `<small>${lib[key].of}</small>`;
          tile.append(part(key));
          row.append(tile);
        }
        strip.append(row);
      }
      strips.append(strip);
    }
    pulse.append(strips);
    wall.replaceChildren(pulse);
    // the wall has only what has arrived of the values
    pulse.guess = () => pulseWear({ ...now, ...Object.fromEntries(KEYS.filter((k) => !landed.has(k)).map((k) => [k, RAW[k]])) });
    pulses.push(pulse);
    dress();
    if (wall.clientWidth) eye.put(wide_());
  };
  // held and pulled, by a mouse anywhere, and by a finger across
  wall.addEventListener('pointerdown', (e) => {
    if (!strips || e.button) return;
    const from = { ...eye.view };
    const k = wall.clientWidth / from.w;
    const [x0, y0] = [e.clientX, e.clientY];
    let moved = false;
    const move = (m) => {
      if (!moved && Math.hypot(m.clientX - x0, m.clientY - y0) < 5) return;
      if (!moved) { moved = true; wall.setPointerCapture(e.pointerId); wall.classList.add('is-held'); }
      eye.put({ ...from, x: clamp(from.x - (m.clientX - x0) / k, 0, strips.offsetWidth), y: clamp(from.y - (m.clientY - y0) / k, 0, strips.offsetHeight) });
    };
    const up = (u) => {
      wall.removeEventListener('pointermove', move);
      wall.removeEventListener('pointerup', up);
      wall.removeEventListener('pointercancel', up);
      wall.classList.remove('is-held');
      if (moved || u.type === 'pointercancel') return;
      wallAt = u.target.closest('.ds-tile');
      if (wallAt) { const name = lib[wallAt.dataset.c].css.includes(wallAt.dataset.of) ? wallAt.dataset.of : lib[wallAt.dataset.c].css.at(-1); open(name, 'wall'); } else { open('tokens'); clearWall(); }
    };
    wall.addEventListener('pointermove', move);
    wall.addEventListener('pointerup', up);
    wall.addEventListener('pointercancel', up);
  });
  for (const b of all('[data-eye]', ide)) b.addEventListener('click', () => {
    if (!strips) return;
    if (b.dataset.eye === 'all') { if (users[file]) open('tokens', 'land'); clearWall(); return; }
    go({ ...eye.view, w: clamp(eye.view.w * (b.dataset.eye === 'in' ? 0.62 : 1.6), 420, strips.offsetWidth * 1.05) });
  });

  // ---- everything it is made from, brought in as the chapter comes near ----
  let ready = null;
  const load = () => (ready ??= (async () => {
    const names = Object.keys(folderOf).filter((n) => folderOf[n] === 'components');
    const [css, page, library] = await Promise.all([get(`${HOME}components/tokens.css`), get(`${HOME}guide.html`), get('assets/case/vicino/system/library.json', 'json'), ...names.map(async (n) => { text[n] = await get(`${HOME}components/${n}/${n}.css`); })]);
    const sheet_ = css.replace(/^\uFEFF/, '').replace(/\r/g, '').trimEnd();
    guideFiles(page);
    lib = library;
    const bare = sheet_.replace(/\/\*[\s\S]*?\*\//g, '');
    tokens = [...bare.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map((m) => [m[1], m[2].replace(/\s+/g, ' ')]);
    tokenFiles(sheet_);
    const asks = (t) => new Set([...t.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]));
    for (const n of names) users[n] = asks(text[n].replace(/\/\*[\s\S]*?\*\//g, ''));
    const from = tokens.map(([n, v]) => [n, asks(v)]);
    feeds = (token) => {
      const reach = new Set([token]);
      for (let more = true; more;) { more = false; for (const [n, r] of from) if (!reach.has(n) && [...r].some((x) => reach.has(x))) { reach.add(n); more = true; } }
      return reach;
    };
    // its tokens are the file's own, given to a page of Pulse instead of to
    // this one
    const style = document.createElement('style');
    style.textContent = sheet_.replace(/@import url\([^)]*\)[^;]*;/, '').replace(':root', '.ds-pulse');
    document.head.append(style);
    root.style.setProperty('--ds-ready', '1');
    drawFile();
    buildWall();
    build?.();
  })().catch(() => {})); // without the library, the chapter is as the page has it

  // ==== in parts ====
  // everything the file came to, each in a tile: the values, the pieces made
  // from them and the rules for using them. A value is changed where it
  // stands, a piece is the real one and works, and a rule can be broken to
  // see what it is for. Each says which file it became, and opens it
  const bench = (() => {
    const box = one('[data-ds-parts]');
    pulses.push(box); // it is dressed as Pulse is, and the node on it as Canvas
    clothed.push(one('.ds-spec', box));
    for (const put of all('[data-put]', box)) put.append(control(put.dataset.put));

    // ---- the colours: one stands open, with its name and what else it could be ----
    const hues = all('.ds-hue', box);
    const turnTo = (h) => { for (const x of hues) x.classList.toggle('is-on', x === h); };
    const shown = () => {
      for (const h of hues) {
        const key = h.dataset.hue;
        if (!key) continue;
        h.style.setProperty('--c', now[key]);
        const [, , l] = hsl(rgb(now[key]));
        h.classList.toggle('is-dark', l < 0.45);
        one('em', h).textContent = now[key];
        one('button', h).setAttribute('aria-label', `${one('b', h).textContent}, ${named(key)}, ${now[key]}`);
      }
      for (const el of all('[data-says]', box)) el.textContent = named(el.dataset.says);
      one('.is-cyan .ds-break', box).setAttribute('aria-label', `${named('cyan')} only means ready. Press to see it broken`);
      box.style.setProperty('--at-round', now.radius / 16);
      box.style.setProperty('--at-lift', now.depth);
      box.style.setProperty('--at-face', now.face);
      box.style.setProperty('--at-wash', now.wash);
    };
    for (const h of hues) {
      if (h.dataset.hue) h.append(control(h.dataset.hue));
      h.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') turnTo(h); });
      h.addEventListener('focusin', () => turnTo(h));
      h.addEventListener('click', () => turnTo(h));
    }
    heard.push(shown);
    shown();

    // ---- the easing, run along its own curve ----
    const curve = one('.ds-curve', box);
    const dot = one('.ds-run', curve);
    const run = () => {
      if (still || dot.getAnimations({ subtree: true }).length) return;
      const how = { duration: 1100, fill: 'none' };
      dot.animate({ left: ['0%', '100%'] }, { ...how, easing: 'linear' });
      one('i', dot).animate({ top: ['100%', '0%'] }, { ...how, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    };
    curve.addEventListener('pointerenter', run);
    curve.addEventListener('click', run);

    // ---- the pieces, which are the library's own and do what they do ----
    const inside = (cls) => one(`.is-${cls} .ds-live`, box)?.shadowRoot;
    const node_ = one('.ds-spec .vc-node', box);
    node_.addEventListener('click', () => node_.classList.toggle('is-sel'));
    inside('buttons')?.addEventListener('click', async (e) => {
      const b = e.target.closest('.btn');
      if (!b || b.matches('.is-loading, .is-success') || b.matches('.btn--ghost')) return;
      const words = one('.btn__label', b);
      const was = words.textContent;
      b.style.minWidth = `${b.offsetWidth}px`;
      b.classList.add('is-loading');
      await wait(900);
      b.classList.replace('is-loading', 'is-success');
      words.textContent = 'Done';
      await wait(1300);
      b.classList.remove('is-success');
      words.textContent = was;
      b.style.minWidth = '';
    });
    const dates = inside('dates');
    if (dates) {
      // two weeks of a real calendar, from the Sunday before June 2026
      const DAY = 864e5;
      const TODAY = Date.UTC(2026, 5, 8);
      let top = Date.UTC(2026, 4, 31);
      let chosen = Date.UTC(2026, 5, 10);
      const days = [...dates.querySelectorAll('.date-picker__day')];
      const month = dates.querySelector('.date-picker__month');
      const lay = () => {
        const mid = new Date(top + 7 * DAY);
        month.textContent = mid.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
        days.forEach((b, i) => {
          const t = top + i * DAY;
          const d = new Date(t);
          b.textContent = d.getUTCDate();
          b.classList.toggle('is-muted', d.getUTCMonth() !== mid.getUTCMonth());
          b.classList.toggle('is-today', t === TODAY);
          b.classList.toggle('is-selected', t === chosen);
        });
      };
      const [back_, on_] = dates.querySelectorAll('.date-picker__nav');
      back_.setAttribute('aria-label', 'Earlier');
      on_.setAttribute('aria-label', 'Later');
      dates.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b || b === month) return;
        const i = days.indexOf(b);
        if (i >= 0) chosen = top + i * DAY;
        else if (b === back_ || b === on_) top += (b === on_ ? 14 : -14) * DAY;
        else if (b.textContent === 'Clear') chosen = 0;
        else { chosen = TODAY; top = Date.UTC(2026, 4, 31); }
        lay();
      });
    }

    // ---- the rules, kept and broken ----
    for (const b of all('.ds-break', box)) b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      one('.ds-live', b)?.classList.toggle('is-broken', on);
      say(`${one('.ds-cap b', b.parentElement).textContent}: ${on ? 'broken' : 'kept'}`);
    });

    // ---- where each of them went ----
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-ds-to]');
      if (!b) return;
      const { dsTo: id, at: where } = b.dataset;
      await load();
      ide.classList.add('is-in'); // it has been opened by hand, so what lands leaves it where it is
      ide.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
      open(id, 'card');
      for (let i = 0; i < 40 && file !== id; i += 1) await wait(50); // one that is fetched when it is asked for
      if (!where || file !== id) return;
      if (id === 'rules') {
        const l = all('.ds-l', code).find((x) => one('span', x).textContent.startsWith(`**${where}`));
        if (!l) return;
        code.scrollTop += l.getBoundingClientRect().top - code.getBoundingClientRect().top - code.clientHeight * 0.2;
        stand(l);
        l.classList.add('is-landing');
        setTimeout(() => l.classList.remove('is-landing'), 1400);
      } else {
        const l = reveal(where);
        if (l) { stand(l); l.classList.add('is-landing'); setTimeout(() => l.classList.remove('is-landing'), 1400); }
      }
    });
    const TILE = { wash: 'colour', ink: 'colour', cyan: 'colour', radius: 'corners', depth: 'shade', face: 'face' };
    return {
      // a value come down from the drawing, at the tile that keeps it
      got(key) {
        const t = one(`.is-${TILE[key]}`, box);
        if (still || !t) return;
        t.animate({ scale: [1, 1.018, 1] }, { duration: 420, easing: 'ease-out' });
      },
    };
  })();

  // ==== with agents ====
  const studio = one('[data-ds-studio]');
  const pulse_ = one('[data-pulse]', studio);
  const app = one('.cs-pulse-app', studio);
  const view = one('.cs-pulse-view', app);
  const crew = one('.ds-hands', studio);
  const why = one('[data-ds-why]', studio);
  const switches = Object.fromEntries(all('[data-file]', studio).map((b) => [b.dataset.file, b]));
  const given = Object.fromEntries(FILES.map((f) => [f, true]));
  // what a page is made of, and which of the library's files each part is
  const MADE = [['.cs-pulse-side, .cs-pulse-top', 'Sidebar'], ['.cs-pulse-head, .cs-pulse-phead', 'PageNavTabs'], ['.cs-pulse-live', 'SegmentedTabs'], ['.cs-pulse-hero', 'CommandSummary'], ['.cs-pulse-metric', 'MetricCard'], ['.cs-pulse-queue', 'PostChip'], ['.cs-pulse-signals', 'SignalCard'], ['.cs-pulse-sig', 'SignalRow'], ['.cs-pulse-weekcard, .cs-pulse-monthcard', 'CalendarPostBlock'], ['.cs-pulse-camp', 'MediaCard'], ['.cs-pulse-asset', 'MediaPreview'], ['.cs-pulse-insight', 'ReportCallout'], ['.cs-pulse-asks', 'ApprovalChain'], ['.cs-pulse-preview', 'PlatformPreview'], ['.cs-pulse-lib > *', 'GeoChart'], ['.cs-pulse-card', 'Card'], ['.cs-pulse-dock', 'Field']];
  const EVERY = MADE.map(([q]) => q).join(', ');
  const fileOf = (el) => el.dataset.lib ?? MADE.find(([q]) => el.matches(q))[1];
  const partsOf = (id, whole) => all(EVERY, app).filter((el) => {
    const its = el.closest('[data-page]');
    return (its ? its.dataset.page === id : whole) && !el.parentElement.closest(EVERY) && el.offsetWidth > 0;
  });
  let asked = 'home';

  // ---- what the guide keeps out, and what an agent puts in without it ----
  const LOUD_ = {
    home: ['👋', 'Welcome back, Maya!', 'Let’s make today AMAZING!'],
    strategy: ['🏆', 'Your Winning Strategy', 'Unlock your brand’s full potential!'],
    calendar: ['📅', 'Content Calendar', 'Never miss a post again!'],
    signal: ['🔥', 'What’s Buzzing', 'Real-time insights, supercharged by AI!'],
    analytics: ['📊', 'Analytics Dashboard', 'Your numbers are looking GREAT!'],
    campaigns: ['🚀', 'Campaigns', 'Launch faster than ever before!'],
    vault: ['💎', 'Asset Library', 'All your amazing content in one place!'],
    approve: ['✅', 'Pending Approvals', 'Don’t keep your team waiting!'],
  };
  const loud = (el, words, mark) => { if (el && words) el.dataset.loud = words; if (el && mark) el.dataset.mark = mark; };
  for (const [id, [mark, name, line]] of Object.entries(LOUD_)) {
    const p = one(`[data-page='${id}']`, app);
    loud(one('.cs-pulse-title', p), name, mark);
    loud(one('.cs-pulse-title ~ .cs-pulse-sub', p), line);
    loud(one(`.cs-pulse-nav [data-go='${id}']`, app), '', id === 'home' ? '🏠' : mark);
    const beside = one('.cs-pulse-lede .cs-pulse-btn, .cs-pulse-tools', p);
    if (beside) for (const t of ['Get started', 'Learn more']) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cs-pulse-btn is-extra';
      b.dataset.say = 'The guide allows one dark button on a page';
      b.textContent = t;
      if (beside.matches('.cs-pulse-btn')) beside.after(b); else beside.append(b);
    }
  }
  // Home is given the front of a landing page, over what it is for
  const hype = document.createElement('div');
  hype.className = 'cs-pulse-hype';
  hype.innerHTML = `<span class="is-badge">✨ Introducing Pulse 2.0: Now with Agentic Insights →</span><b class="is-big">Supercharge Your Brand with <i>AI-Powered</i> Insights</b>
    <p>It’s not just analytics. It’s clarity. Seamlessly unlock your brand’s full potential with the all-in-one platform built for modern teams.</p>
    <span class="is-asks"><button type="button" class="cs-pulse-btn" data-say="The guide would have left this out">Get Started Free</button><button type="button" class="cs-pulse-ghost" data-say="The guide would have left this out">▶ Watch Demo</button></span><small>🔒 No credit card required · ⚡ Setup in 30 seconds</small>
    <span class="is-stats"><span><b>10x</b><small>Faster Growth</small></span><span><b>99.9%</b><small>Uptime</small></span><span><b>50K+</b><small>Happy Brands</small></span></span>
    <span class="is-three"><span><i>⚡</i><b>Lightning Fast</b><small>Get insights in seconds, not hours. Built for speed at every scale.</small></span><span><i>🧠</i><b>AI-Powered</b><small>Smart recommendations that learn and grow with your brand.</small></span><span><i>🔒</i><b>Enterprise-Grade</b><small>Bank-level security, so you can focus on what matters most.</small></span></span>`;
  one("[data-page='home']", app).prepend(hype);
  const fine = document.createElement('span');
  fine.className = 'cs-pulse-hype-ok';
  fine.textContent = 'All Systems Operational';
  one('.cs-pulse-live', app).prepend(fine);
  loud(one('.cs-pulse-lede > b', app), '🎉 Congrats, your launch is LIVE! You have 1 item that needs your attention!');
  loud(one('.cs-pulse-dock > span', app), '✨ Ask me anything! I’m your AI assistant!');
  // without the components every card has a stripe, one of three, and an emoji
  for (const p of all('[data-page]', app)) all('.cs-pulse-card, .cs-pulse-hero, .cs-pulse-live, .cs-pulse-sig, .cs-pulse-metric, .cs-pulse-camp, .cs-pulse-insight', p).forEach((el, i) => { el.dataset.v = i % 3; });
  const MARKS = ['📈', '🎯', '⚡', '💡', '🚀', '🔥', '💎', '🧠', '🌟', '🎨', '📣', '🤝'];
  all('.cs-pulse-card-head, .cs-pulse-tile, .cs-pulse-metric', app).forEach((el, i) => { el.dataset.icon = MARKS[i % MARKS.length]; });

  // ---- the library's own charts, on Analytics ----
  const CHARTS = [
    { c: 'GeoChart', w: 12, map: true, say: { 'Audience by Region': 'Where the tickets went', 'share of total audience · all platforms · last 30 days': 'share of tickets sold · first week' } },
    { c: 'DonutChart', w: 6, say: { 'Spend Allocation': 'Launch spend', 'campaign budget by line · this month': 'budget by line · first week', 'Monthly spend': 'So far', 'Creator fees': 'Artists’ clips', Tools: 'Posters' } },
    { c: 'VerticalBarChart-2', w: 6 },
  ];
  let slots = [];
  const LOUDLY = `h2, h3, [class*='title'] { font-weight: 800 !important } h2::after, [class*='title']:not(:has(*))::after { content: ' ✨' }`;
  // what an agent draws when it has no components to draw with
  const GUESS = `:host { display: block; --a: var(--color-purple); --b: var(--color-primary-cyan) } .g { box-sizing: border-box; padding: 22px; border: 1px solid var(--border-strong); border-left: 5px solid var(--a); border-radius: 22px; background: color-mix(in srgb, var(--a) 6%, var(--canvas)); box-shadow: 0 12px 40px color-mix(in srgb, var(--a) 26%, transparent); font: 400 14px/1.5 var(--font-sans); color: var(--text) }
    header { display: flex; align-items: center; gap: 12px; margin-bottom: 18px } header > i { display: grid; place-items: center; width: 46px; height: 46px; border-radius: 14px; background: linear-gradient(135deg, var(--a), var(--b)); font-size: 23px; font-style: normal } h2 { margin: 0; font-size: 19px; font-weight: 700 } header small { display: block; font-size: 12px; color: var(--text-3) }
    header > em { flex: none; white-space: nowrap; margin-left: auto; padding: 5px 12px; border-radius: 99px; background: rgb(34 197 94 / 0.14); box-shadow: inset 0 0 0 1px rgb(34 197 94 / 0.45); font-size: 12px; font-style: normal; font-weight: 700; color: var(--success-700) }
    strong { display: block; width: fit-content; margin: 0 auto; background: linear-gradient(90deg, var(--a), #d946ef); background-clip: text; -webkit-background-clip: text; font-size: 40px; font-weight: 800; line-height: 1.15; color: transparent }
    ul { display: grid; gap: 15px; margin: 0; padding: 0; list-style: none } li { display: grid; grid-template-columns: 130px 1fr 44px; align-items: center; gap: 12px } li > i { display: block; height: 12px; border-radius: 99px; background: color-mix(in srgb, var(--a) 16%, transparent) } li > i::before { content: ''; display: block; width: var(--n); height: 100%; border-radius: 99px; background: linear-gradient(90deg, var(--a), #d946ef, var(--b)); box-shadow: 0 0 14px var(--a) }
    .pie { width: 172px; height: 172px; margin: 10px auto 14px; border-radius: 50%; background: radial-gradient(circle, var(--canvas) 52%, transparent 53%), conic-gradient(#6366f1 0 44%, #a855f7 0 71%, #ec4899 0 88%, #38bdf8 0); box-shadow: 0 0 44px color-mix(in srgb, var(--a) 60%, transparent) }
    .bars { display: flex; align-items: flex-end; gap: 12px; height: 226px } .bars i { flex: 1; height: var(--n); border-radius: 12px 12px 4px 4px; background: linear-gradient(#ec4899, #a855f7 45%, var(--a)); box-shadow: 0 0 20px color-mix(in srgb, var(--a) 55%, transparent) }`;
  // a card is as tall as the row it stands in, and a ring half a page wide
  // keeps its list beside it
  const FILL = ':host { height: 100% } :host > * { height: 100%; box-sizing: border-box; max-width: none !important } button { color: inherit }';
  const FIT = { DonutChart: '.donut__body { flex: 1; gap: 18px } .donut__plot { width: 148px } .donut__center-value { font-size: 21px } .donut__legend-meta { display: none }', VerticalBarChart: '.vbar__stat { padding: 12px 12px } .vbar__stat-row { gap: 6px } .vbar__stat-delta { white-space: nowrap }' };
  const rough = (slot) => {
    const was = Object.assign(document.createElement('div'), { innerHTML: slot.html });
    const words = (q) => one(q, was)?.textContent.trim() ?? '';
    const top = (mark, up) => `<header><i>${mark}</i><div><h2>${words("h2, [class*='title']")}</h2><small>AI-powered insights, in real time</small></div><em>↑ ${up}</em></header>`;
    const inner = slot.c === 'GeoChart'
      ? `${top('🌍', '46%')}<ul>${all('.geo__row', was).map((r) => [one('.geo__row-name', r).textContent, parseInt(one('.geo__row-value', r).textContent, 10)]).map(([n, v]) => `<li>${n}<i style="--n: ${v}%"></i>${v}%</li>`).join('')}</ul>`
      : slot.c === 'DonutChart' ? `${top('💰', '12%')}<div class="pie"></div><strong>${words('.donut__center-value')}</strong>`
        : `${top('📊', '24%')}<div class="bars">${[42, 58, 35, 76, 61, 88, 52, 70].map((n) => `<i style="--n: ${n}%"></i>`).join('')}</div>`;
    return `<div class="g">${inner}</div>`;
  };

  // the words of a component, given over to PRISMA
  const reword = (shade, words) => {
    if (!words) return;
    if (Array.isArray(words)) {
      ['.metric-card__label', '.metric-card__value', '.metric-card__delta', '.metric-card__unit'].forEach((q, i) => {
        const el = one(q, shade);
        if (!el || !words[i]) return;
        if (el.firstElementChild) el.lastChild.data = words[i]; else el.textContent = words[i]; // an arrow stands before some of them
      });
      return;
    }
    const walk = document.createTreeWalker(shade, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const t = walk.currentNode;
      const to = words[t.data.trim().replace(/\s+/g, ' ')];
      if (to) t.data = t.data.match(/^\s*/)[0] + to + t.data.match(/\s*$/)[0];
    }
  };
  // the map as the library draws it has no South America to light: its land
  // is in with the rest. The festival is in Chile, so it is taken out and
  // given a region of its own
  const andes = (shade) => {
    const rest = one('.geo__region--other', shade);
    const svg = rest?.ownerSVGElement;
    if (!svg) return;
    const [, , W, H] = svg.getAttribute('viewBox').split(/\s+/).map(Number);
    const south = [];
    const kept = [];
    for (const bit of rest.getAttribute('d').match(/M[^M]+/g) ?? []) {
      const n = bit.match(/-?\d+(?:\.\d+)?/g).map(Number);
      const [x, y] = [n[0] / W, n[1] / H];
      (x > 0.235 && x < 0.41 && y > 0.5 ? south : kept).push(bit);
    }
    if (!south.length) return;
    rest.setAttribute('d', kept.join(''));
    const p = rest.cloneNode();
    p.setAttribute('d', south.join(''));
    p.setAttribute('class', 'geo__region geo__region--sea');
    for (const el of all('.geo__region--sea', shade)) el.setAttribute('class', 'geo__region geo__region--anz');
    svg.append(p);
    const REGION = [['South America', 'CL · AR · BR · PE', '46%', '+31%', 'up'], ['Europe', 'UK · DE · FR · ES', '21%', '+8%', 'up'], ['North America', 'US · CA · MX', '17%', '+4%', 'up'], ['East Asia', 'JP · KR · TW', '9%', 'flat', 'flat'], ['ANZ', 'AU · NZ', '7%', '−2%', 'down']];
    all('.geo__row', shade).forEach((row, i) => {
      const [name, where, share, delta, way] = REGION[i];
      one('.geo__row-name', row).textContent = name;
      one('.geo__row-markets', row).textContent = where;
      one('.geo__row-value', row).textContent = share;
      const d = one('.geo__row-delta', row);
      d.textContent = delta;
      d.className = `geo__row-delta geo__row-delta--${way}`;
    });
    const spot_ = one('.geo__chip', shade);
    spot_.textContent = '46%';
    spot_.style.left = '32%';
    spot_.style.top = '66%';
    one('.geo__region--eastasia', shade)?.setAttribute('class', 'geo__region geo__region--anz');
    one('.geo__region--europe', shade)?.setAttribute('style', 'fill: var(--chart-seq-400)');
  };

  const fitCharts = () => { pulse_.style.setProperty('--z', ((narrow() ? 0.92 : 0.84) * parseFloat(getComputedStyle(one('.cs-pulse-title', app)).fontSize || 0) / (narrow() ? 28 : 32) || 0.8).toFixed(4)); };
  const chart = (s) => {
    const el = document.createElement('div');
    const inner = part(s.c);
    const shade = inner.shadowRoot;
    el.style.setProperty('--w', s.w);
    el.dataset.lib = lib[s.c].of;
    reword(shade, s.say);
    if (s.map) andes(shade);
    el.append(inner);
    slots.push({ ...s, shade, html: shade.innerHTML, own: [...shade.adoptedStyleSheets], name: lib[s.c].of });
    return el;
  };

  // ---- the app as the folders it was given leave it ----
  // the colours an agent picks when it is given none
  const veil = (c) => Object.fromEntries([['50', 0.13], ['100', 0.2], ['200', 0.42]].map(([n, a]) => [n, `rgb(${c} / ${a})`]));
  const shades = (name, c, six, seven) => ({ ...Object.fromEntries(Object.entries(veil(c)).map(([n, v]) => [`--${name}-${n}`, v])), [`--${name}-600`]: six, [`--${name}-700`]: seven });
  const slop = () => ({
    ...pulseWear({ ...now, face: 'Inter', radius: 24 }), '--font-sans': "'Inter', system-ui, sans-serif",
    '--bg': '#030712', '--canvas': '#0f1629', '--surface': '#121a30', '--surface-2': '#1a2340', '--surface-3': '#2b3658', '--sheet': '#10182c', '--milk': '15 22 41', '--shade': '139 92 246',
    '--border': 'rgb(255 255 255 / 0.1)', '--border-strong': 'rgb(255 255 255 / 0.17)', '--ink-900': '#7c3aed', '--ink-800': '#8b5cf6', '--ink-700': '#6366f1', '--ink-600': '#94a3b8',
    '--text-1': '#f8fafc', '--text-2': '#cbd5e1', '--text-3': '#94a3b8', '--text-4': '#8390ab', '--text-5': '#64748b', '--ink-soft': 'rgb(255 255 255 / 0.07)', '--ink-line': 'rgb(255 255 255 / 0.14)', '--white-glass': 'rgb(255 255 255 / 0.06)',
    '--color-primary-cyan': '#a855f7', '--pulse-cyan-strong': '#c084fc', '--pulse-cyan-dark': '#d8b4fe', '--pulse-cyan-soft': 'rgb(168 85 247 / 0.17)', '--pulse-cyan-line': 'rgb(168 85 247 / 0.45)',
    ...shades('cyan', '168 85 247', '#c084fc', '#d8b4fe'), ...shades('indigo', '99 102 241', '#a5b4fc', '#c7d2fe'), ...shades('success', '16 185 129', '#34d399', '#6ee7b7'), ...shades('amber', '245 158 11', '#fbbf24', '#fcd34d'), ...shades('blue', '56 189 248', '#7dd3fc', '#bae6fd'), ...shades('red', '239 68 68', '#f87171', '#fca5a5'),
    '--color-green': '#10b981', '--color-blue': '#38bdf8', '--color-amber': '#f59e0b', '--data-status-risk-soft': 'rgb(245 158 11 / 0.13)', '--data-status-risk-line': 'rgb(245 158 11 / 0.36)',
    '--surface-glass': 'rgb(255 255 255 / 0.05)', '--surface-glass-strong': '#10182c', '--surface-edge': 'rgb(255 255 255 / 0.1)', '--surface-edge-strong': 'rgb(255 255 255 / 0.17)', '--surface-highlight': 'inset 0 1px 0 rgb(255 255 255 / 0.08)', '--surface-shadow-rest': '0 10px 38px rgb(124 58 237 / 0.2)', '--button-glass': 'rgb(255 255 255 / 0.08)',
    '--chart-1-line': '#d946ef', '--chart-1-strong': '#ec4899', '--chart-emphasis': '#ec4899', '--chart-2': '#ec4899', '--chart-4': '#818cf8', '--chart-seq-300': '#c084fc', '--chart-seq-500': '#d946ef',
  });
  // until all three have come down the wires the page is only waiting
  let came = still;
  // the two typefaces that go with it are fetched the first time it is seen
  const faces = () => {
    if (document.querySelector('[data-ds-faces]')) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.dataset.dsFaces = '';
    l.href = 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@1&family=Inter:wght@400..800&display=swap';
    document.head.append(l);
  };
  const lacks = (f) => came && !given[f];
  const take = () => {
    app.classList.toggle('is-guess', lacks('tokens'));
    app.classList.toggle('is-bare', lacks('components'));
    app.classList.toggle('is-loose', lacks('guide'));
    for (const s of slots) {
      const own = !lacks('components');
      if (s.plain !== !own) { s.shade.innerHTML = own ? s.html : rough(s); s.plain = !own; }
      s.shade.adoptedStyleSheets = [...(own ? s.own : [sheet(GUESS)]), sheet(FILL), ...(own && FIT[s.name] && !narrow() ? [sheet(FIT[s.name])] : []), ...(lacks('guide') ? [sheet(LOUDLY)] : [])];
    }
    dress();
  };
  const WHY = { tokens: 'No tokens: an agent picks its own colours, and it picks purple', components: 'No components: every card is made up, with an emoji on it', guide: 'No guide: nothing says what to leave out' };
  const whole_ = one('[data-ds-all]', studio);
  const give = (list, on, quiet) => {
    for (const f of [list].flat()) { given[f] = on; switches[f].setAttribute('aria-checked', String(on)); }
    const missing = FILES.filter((x) => !given[x]);
    whole_.setAttribute('aria-checked', String(missing.length < FILES.length));
    whole_.classList.toggle('is-part', missing.length > 0 && missing.length < FILES.length);
    if (!missing.length || !quiet) came = true;
    if (missing.length && !quiet) faces();
    take();
    if (quiet) return;
    const said = missing.length === FILES.length ? 'No design system: this is what an agent makes on its own' : missing.length ? WHY[missing.includes(list) ? list : missing[0]] : '';
    why.textContent = said;
    why.classList.toggle('is-off', missing.length > 0);
    if (Array.isArray(list) || list === 'guide') view.scrollTop = 0; // what comes or goes with it is at the top
    if (!still) partsOf(asked, true).forEach((el, i) => el.animate({ opacity: [0.25, 1], scale: [0.985, 1] }, { duration: 320, delay: i * 24, easing: 'ease-out', fill: 'backwards' }));
    say(missing.length ? said : 'The whole design system is back');
  };
  for (const [f, b] of Object.entries(switches)) b.addEventListener('click', () => { hush(); give(f, !given[f]); });
  whole_.addEventListener('click', () => { hush(); give(FILES, !FILES.every((f) => given[f])); });

  // ---- three of them at once, each with its own part of the page ----
  const CREW = ['#6366f1', '#d97706', '#0d7685'];
  const built = new Set();
  let building = null;
  const hush = () => {
    if (!building) return;
    building = null;
    crew.replaceChildren();
    for (const b of Object.values(switches)) b.classList.remove('is-read');
    for (const el of all('.is-wait', app)) el.classList.remove('is-wait');
  };
  const construct = async (id) => {
    hush();
    asked = id;
    const whole = !built.size;
    built.add(id);
    if (still || !slots.length) return;
    const me = {};
    building = me;
    const off = () => building !== me;
    const parts = partsOf(id, whole);
    for (const el of parts) el.classList.add('is-wait');
    await wait(whole ? 240 : 160);
    if (off()) return;
    await Promise.all(CREW.map(async (c, i) => {
      const h = hand(crew, 'agent', c);
      const tag_ = crew.lastElementChild.querySelector('b');
      const f = FILES[i];
      const [x, y] = within(switches[f], crew, 0.6, 0.7);
      h.put(x, y + 50 * D(), 0);
      await wait(i * (whole ? 110 : 50));
      h.show(true);
      await h.go(x, y, whole ? 340 : 180);
      if (off()) return;
      tag_.textContent = given[f] ? 'reading' : 'guessing';
      if (given[f]) switches[f].classList.add('is-read');
      await wait(whole ? 780 : 200);
      switches[f].classList.remove('is-read');
      const low = one('.cs-pulse-win', studio).getBoundingClientRect().bottom;
      for (const el of parts.filter((_, n) => n % 3 === i)) {
        if (off()) return;
        const r = el.getBoundingClientRect();
        if (r.top > low - 8) { el.classList.remove('is-wait'); continue; } // under the fold, it is simply there
        tag_.textContent = given.components ? `${fileOf(el)}.css` : 'made up';
        await h.go(...within(el, crew, 0.34, Math.min(0.5, 70 / r.height)), whole ? 0 : 230);
        if (off()) return;
        h.press();
        await wait(whole ? 150 : 70);
        if (off()) return;
        el.classList.remove('is-wait');
        el.animate([{ opacity: 0, transform: 'translateY(14px) scale(0.965)' }, { opacity: 1, transform: 'none' }], { duration: 440, easing: 'cubic-bezier(0.2, 1.25, 0.4, 1)' });
        await wait(whole ? 260 : 70);
      }
      if (off()) return;
      tag_.textContent = 'done';
      await wait(whole ? 360 : 160);
      h.show(false);
      await wait(200);
    }));
    if (off()) return;
    hush();
    say(`${one(`[data-page='${id}'] .cs-pulse-title`, app).textContent}, built`);
  };
  // a page is built the first time it is opened, and is there after that; and
  // whoever presses anything while it is being built has the whole of it
  // (a finger set down may only be scrolling past, so that waits for the tap)
  for (const it of ['pointerdown', 'keydown', 'click']) app.addEventListener(it, (e) => { if (it !== 'pointerdown' || e.pointerType !== 'touch') { started = true; hush(); } }, true);
  app.addEventListener('pulse:page', (e) => {
    if (e.detail === asked) return;
    if (built.has(e.detail)) { hush(); asked = e.detail; } else construct(e.detail);
  });

  build = () => {
    one('.cs-pulse-lib', app).append(...CHARTS.map(chart));
    pulse_.guess = () => (lacks('tokens') ? slop() : {});
    pulses.push(pulse_);
    fitCharts();
    take();
    if (still) return;
    for (const el of partsOf('home', true)) el.classList.add('is-wait');
    building = {};
    begin();
  };
  // it starts when the folders have come and there is a page to see
  let inView = false;
  let started = still;
  const begin = () => {
    if (started || !inView || !slots.length || !FILES.every((f) => given[f])) return;
    started = true;
    construct(asked);
  };
  arrive = (f) => { give(f, true, true); begin(); };

  // ==== what goes from one plate to the next ====
  const falls = all('[data-ds-fall]').map((el) => {
    const svg = one('svg', el);
    const name = el.dataset.dsFall;
    const strands = all('[data-chip]', el).map((chip_) => {
      const key = chip_.dataset.chip;
      const path = (c) => {
        const p = document.createElementNS(SVG, 'path');
        p.setAttribute('class', c);
        p.setAttribute('pathLength', '1');
        svg.append(p);
        return p;
      };
      const tint = getComputedStyle(one(`[data-out='${key}']`)).getPropertyValue('--wc');
      return { key, chip: chip_, from: one(`[data-out='${key}']`), to: one(`[data-in='${key}']`), track: path('is-track'), flow: Object.assign(path('is-flow'), { tint }), landed: false };
    });
    return { el, name, strands, at: 0, to: 0 };
  });
  const string = (f) => {
    for (const s of f.strands) {
      if (s.flow.tint) s.flow.style.stroke = s.flow.tint;
      const [x, y] = within(s.from, f.el);
      const [u, w] = within(s.to, f.el);
      const b = (w - y) * 0.52;
      s.curve = [x, y, x, y + b, u, w - b, u, w];
      for (const p of [s.track, s.flow]) p.setAttribute('d', `M${x} ${y}C${x} ${y + b} ${u} ${w - b} ${u} ${w}`);
    }
  };
  const along = ([x, y, a, b, c, d, u, w], t) => {
    const s = 1 - t;
    const [i, j, k, l] = [s ** 3, 3 * s * s * t, 3 * s * t * t, t ** 3];
    return [i * x + j * a + k * c + l * u, i * y + j * b + k * d + l * w];
  };
  // the values, come to their file, are written on their lines one after
  // another, and everything made from them takes them up
  const setDown = async () => {
    for (const key of KEYS) {
      landed.add(key);
      dress();
      rewrite();
      const l = file === 'tokens' ? lineOf(LINE[key]) : null;
      if (!l) continue;
      l.classList.remove('is-empty');
      if (still) continue;
      if (!ide.classList.contains('is-in')) reveal(LINE[key]);
      l.classList.add('is-landing');
      setTimeout(() => l.classList.remove('is-landing'), 1200);
      if (!ide.classList.contains('is-in')) stand(l);
      await wait(260);
    }
    // and with all of them in, the file goes back to the colours
    if (still) return;
    await wait(1100);
    if (file === 'tokens' && !ide.classList.contains('is-in')) stand(reveal(LINE.wash));
  };
  const land = (f, s) => {
    if (s.landed) return;
    s.landed = true;
    s.to.classList.add('is-lit');
    if (f.name === 'values') { bench.got(s.key); return; }
    if (f.name === 'files') { arrive?.(s.key); return; }
    // a kind of thing come to the project is a folder of it
    const kind = s.key.slice(2);
    const row = one(`[data-kind='${kind}'] > .ds-folder`, tree);
    if (row && !still) { row.classList.add('is-landing'); setTimeout(() => row.classList.remove('is-landing'), 1400); }
    if (kind === 'tokens') setDown();
  };
  const draw = (f) => {
    const n = f.strands.length;
    f.strands.forEach((s, i) => {
      const t = ease(clamp(f.at * 1.9 - (0.9 * i) / (n - 1)));
      s.flow.style.strokeDashoffset = 1 - t;
      const [x, y] = along(s.curve, t);
      // it leaves the slot growing, and goes into the next one shrinking
      const size_ = clamp(Math.min(t * 8, (1 - t) * 8));
      s.chip.style.transform = `translate(${x}px, ${y}px) scale(${0.3 + 0.7 * size_})`;
      s.chip.style.opacity = size_;
      if (t > 0.01) s.from.classList.add('is-lit');
      if (t > 0.985) land(f, s);
    });
  };
  let frame = 0;
  const tick = () => {
    frame = 0;
    const high = innerHeight;
    let more = false;
    for (const f of falls) {
      const r = f.el.getBoundingClientRect();
      f.to = still ? 1 : clamp((high * 0.74 - r.top) / (r.height + high * 0.2));
      const gap = f.to - f.at;
      if (Math.abs(gap) < 0.0006) {
        if (gap) { f.at = f.to; draw(f); }
        continue;
      }
      f.at = still ? f.to : f.at + gap * 0.12;
      draw(f);
      more = true;
    }
    if (more) wake();
  };
  const wake = () => { frame ||= requestAnimationFrame(tick); };
  heard.push((key) => { if (key !== 'all') { rewrite(); recoin(); } });
  // what goes down the wires is whatever the values are now
  const coin = Object.fromEntries(KEYS.map((k) => [k, one(`[data-chip='${k}']`)]));
  const recoin = () => {
    for (const k of ['wash', 'ink', 'cyan']) coin[k].innerHTML = `<u style="background: ${now[k]}"></u>${now[k]}`;
    coin.radius.textContent = named('radius');
    coin.face.textContent = named('face');
  };

  // ==== setting it going ====
  root.classList.add('is-live');
  for (const key of KEYS) one(`[data-out='${key}']`).classList.add('is-lit');
  let wide = root.clientWidth;
  new ResizeObserver(() => {
    if (Math.abs(root.clientWidth - wide) < 1) return;
    wide = root.clientWidth;
    falls.forEach((f) => { string(f); draw(f); });
    if (strips) clearWall();
    if (text[file]) { wide1 = 0; sketch(); }
    if (slots.length) { fitCharts(); take(); }
  }).observe(root);
  falls.forEach((f) => { string(f); draw(f); });
  addEventListener('scroll', wake, { passive: true });
  wake();
  const seen = (el, at, go, margin = '0px') => new IntersectionObserver((all, me) => {
    if (all.some((x) => x.isIntersecting)) { me.disconnect(); go(); }
  }, { threshold: at, rootMargin: margin }).observe(el);
  new IntersectionObserver(([x]) => { if (still) return; if (x.isIntersecting) figma.clip.play().catch(() => {}); else figma.clip.pause(); }, { threshold: 0.2 }).observe(figma.floor);
  // the node by the name comes apart when it is seen, and closes under a pointer
  if (art) {
    if (still) art.classList.add('is-open');
    else {
      seen(art, 0.7, () => setTimeout(() => art.classList.add('is-open'), 450));
      art.addEventListener('pointerenter', () => art.classList.remove('is-open'));
      art.addEventListener('pointerleave', () => art.classList.add('is-open'));
      art.addEventListener('pointercancel', () => art.classList.add('is-open'));
    }
  }
  seen(root, 0, load, '1400px');
  if (!still) {
    for (const f of FILES) give(f, false, true);
    // by how far up the window it has come, since on a phone it is taller than one
    seen(app, 0, () => { inView = true; begin(); }, '0px 0px -36% 0px');
  }
}
