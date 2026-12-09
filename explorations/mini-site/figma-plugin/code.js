// Mini site prototype: builds the stripped-down phone site from
// ../index.html in Figma, as a clickable prototype whose five
// micro-interactions are wired with Smart Animate.
//
// Run it once (Plugins > Development > Mini site prototype). It adds a page
// called "Mini site prototype" with every screen on it, every interaction
// wired, and the flow's starting point set on "01 Intro"; press Present.
//
// How the motion is made. Smart Animate tweens every layer that has the same
// name in the frame it leaves and the frame it lands on, so each screen is
// drawn by ONE builder, and its states differ only in where those layers
// sit, how big they are, and how opaque. A move that needs two beats (the
// dot ducks, THEN pours; the tile squashes, THEN springs open) is two frames,
// chained by an After-delay so short you never see it wait.

const W = 390;
const H = 844;

const C = {
  bg: '#fafafa',
  ink: '#444343',
  ink3: '#6f6e6e',
  yellow: '#fffec9',
  blue: '#c9f0ff',
  pink: '#ffc9c9',
  lavender: '#cdcbfd',
  green: '#c9fecb',
  apricot: '#fca263',
  wash: '#ffe2c6',
  white: '#ffffff',
  done: '#2f8f4e',
};

const TILES = [
  { key: 'vicino', title: 'Vicino AI', meta: 'UX Engineer Intern · 2026', color: C.blue },
  { key: 'pantrypal', title: 'PantryPal', meta: 'Product Designer · on the App Store', color: C.pink },
  { key: 'nextlevel', title: 'Next Level', meta: 'Web design · drone cleaning', color: C.lavender },
];

const PILLS = [
  { key: 'home', color: C.blue },
  { key: 'work', color: C.pink },
  { key: 'about', color: C.green },
];

const BIO =
  'I’m a product design engineer studying Media Arts & Design and Computer Science at the University of Chicago, graduating in May 2027. I design things, then build them.';

// ---------------------------------------------------------------- drawing

const FONT = {};

async function loadFonts() {
  const want = {
    regular: [{ family: 'Inter', style: 'Regular' }],
    semibold: [
      { family: 'Inter', style: 'Semi Bold' },
      { family: 'Inter', style: 'SemiBold' },
      { family: 'Inter', style: 'Bold' },
    ],
  };
  for (const [k, options] of Object.entries(want)) {
    for (const f of options) {
      try {
        await figma.loadFontAsync(f);
        FONT[k] = f;
        break;
      } catch (e) {
        /* try the next one */
      }
    }
    if (!FONT[k]) throw new Error('Inter ' + k + ' is not available');
  }
}

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

function paint(hex, opacity = 1) {
  return [{ type: 'SOLID', color: rgb(hex), opacity }];
}

function frame(parent, name, { x = 0, y = 0, w, h, color = null, radius = 0, clip = true, opacity = 1 }) {
  const f = figma.createFrame();
  f.name = name;
  f.resize(w, h);
  f.fills = color ? paint(color) : [];
  f.cornerRadius = radius;
  f.clipsContent = clip;
  f.opacity = opacity;
  parent.appendChild(f);
  f.x = x;
  f.y = y;
  return f;
}

function rect(parent, name, { x = 0, y = 0, w, h, color, radius = 0, opacity = 1 }) {
  const r = figma.createRectangle();
  r.name = name;
  r.resize(w, h);
  r.fills = paint(color);
  r.cornerRadius = radius;
  r.opacity = opacity;
  parent.appendChild(r);
  r.x = x;
  r.y = y;
  return r;
}

function ellipse(parent, name, { x = 0, y = 0, d, color, opacity = 1 }) {
  const e = figma.createEllipse();
  e.name = name;
  e.resize(d, d);
  e.fills = paint(color);
  e.opacity = opacity;
  parent.appendChild(e);
  e.x = x;
  e.y = y;
  return e;
}

function text(parent, name, chars, { x = 0, y = 0, size = 15, weight = 'regular', color = C.ink, width = 0, lineHeight = 0, tracking = 0, opacity = 1, upper = false }) {
  const t = figma.createText();
  t.fontName = FONT[weight];
  t.characters = chars;
  t.fontSize = size;
  t.fills = paint(color);
  if (tracking) t.letterSpacing = { value: tracking, unit: 'PERCENT' };
  if (lineHeight) t.lineHeight = { value: lineHeight, unit: 'PERCENT' };
  if (upper) t.textCase = 'UPPER';
  if (width) {
    t.textAutoResize = 'HEIGHT';
    t.resize(width, t.height);
  }
  t.name = name;
  t.opacity = opacity;
  parent.appendChild(t);
  t.x = x;
  t.y = y;
  return t;
}

// Turn a layer about a point, the way CSS's rotate() turns about the middle.
function rotateAbout(node, cx, cy, deg) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const w = node.width;
  const h = node.height;
  node.relativeTransform = [
    [c, s, cx - (c * w) / 2 - (s * h) / 2],
    [-s, c, cy + (s * w) / 2 - (c * h) / 2],
  ];
}

// ---------------------------------------------------------------- the menu
// The yellow square and the three pills it drops, on every screen, closed or
// open, so Smart Animate always has the same layers to move between.

function drawMenu(f, { open = false, hidden = false }) {
  const scrim = rect(f, 'Scrim', { w: W, h: H, color: C.bg, opacity: open ? 0.88 : 0 });
  if (open) {
    try {
      scrim.effects = [{ type: 'BACKGROUND_BLUR', radius: 8, visible: true }];
    } catch (e) {
      /* an older or newer effect shape: the scrim does without the blur */
    }
  }

  const BX = W - 24 - 52;
  const BY = 56;

  const pills = PILLS.map((p, i) => {
    // Closed, each pill is a sliver tucked inside the square, see-through;
    // open, it hangs below it. The farther pills travel farther in the same
    // time, so they land one after another: the follow-through.
    const g = open
      ? { x: W - 24 - 150, y: 124 + i * 62, w: 150, h: 52 }
      : { x: BX + 6, y: BY + 18, w: 40, h: 16 };
    const pill = frame(f, 'Pill / ' + p.key, { ...g, color: p.color, radius: 26, opacity: open ? 1 : 0 });
    text(pill, 'Word', p.key, { x: 22, y: 14, size: 18, weight: 'semibold' });
    return pill;
  });

  const button = frame(f, 'Menu button', { x: BX, y: BY, w: 52, h: 52, color: C.yellow, radius: 16, opacity: hidden ? 0 : 1 });
  const lines = [17, 24.5, 32].map((y, i) => rect(button, 'Line ' + (i + 1), { x: 14, y, w: 24, h: 3, color: C.ink, radius: 2 }));
  if (open) {
    rotateAbout(lines[0], 26, 26, -45);
    lines[1].opacity = 0;
    lines[1].resize(2, 3);
    lines[1].x = 25;
    rotateAbout(lines[2], 26, 26, 45);
  }
  return { scrim, pills, button };
}

// ---------------------------------------------------------------- Home
// states: intro (everything below and see-through), duck (the dot pressed
// small), poured (the wash grown out of the dot over the page), pressed
// (one tile squashed), open (one tile grown into its case study), menu.

function drawHome(f, o = {}) {
  f.fills = paint(C.bg);
  f.clipsContent = true;
  const fade = (node, dy) => {
    if (o.intro) {
      node.y += dy;
      node.opacity = 0;
    }
    if (o.open) {
      node.y -= 30;
      node.opacity = 0;
    }
  };

  const name = text(f, 'Name', 'Tigo Ponce de León', { x: 24, y: 56, size: 24, weight: 'semibold', tracking: -2 });
  const dotC = { x: 24 + name.width + 10 + 9, y: 56 + name.height / 2 };
  const dotD = o.duck ? 10 : o.poured ? 22 : 18;
  const dot = ellipse(f, 'Dot', { x: dotC.x - dotD / 2, y: dotC.y - dotD / 2, d: dotD, color: C.apricot });
  const tag = text(f, 'Tagline', 'Design + CS @ UChicago', { x: 24, y: 56 + name.height + 4, size: 15, color: C.ink3 });
  const label = text(f, 'Label', 'Selected work', { x: 24, y: tag.y + tag.height + 52, size: 13, color: C.ink3, tracking: 8, upper: true });

  // The wash, under everything: a dot's worth of it at rest, a disc that
  // covers the phone when poured.
  const pourD = o.poured ? 2000 : 18;
  const pour = ellipse(f, 'Pour', { x: dotC.x - pourD / 2, y: dotC.y - pourD / 2, d: pourD, color: C.wash });
  f.insertChild(0, pour);

  fade(pour, 24);
  fade(name, 24);
  fade(dot, 24);
  fade(tag, 36);
  fade(label, 48);

  const top = label.y + label.height + 14 + (o.intro ? -48 : o.open ? 30 : 0);
  const tiles = {};
  // The tile that is pressed or opened is drawn last, over its neighbours,
  // so they slide away beneath it.
  const order = TILES.filter((t) => t.key !== (o.pressed || o.open)).concat(TILES.filter((t) => t.key === (o.pressed || o.open)));
  for (const t of order) {
    const i = TILES.indexOf(t);
    let g = { x: 24, y: top + i * 164, w: W - 48, h: 150, radius: 26 };
    let titleSize = 24;
    let pad = 22;
    if (o.pressed === t.key) {
      // squash: wider and shorter, about the same middle
      g = { x: 24 - 5, y: g.y + 7.5, w: W - 48 + 10, h: 135, radius: 26 };
    }
    if (o.open === t.key) {
      g = { x: 0, y: 0, w: W, h: 430, radius: 0 };
      titleSize = 40;
      pad = 32;
    }
    const tile = frame(f, 'Tile / ' + t.key, { x: g.x, y: g.y, w: g.w, h: g.h, color: t.color, radius: g.radius });
    const meta = text(tile, 'Meta', t.meta, { size: 15, color: C.ink3 });
    const title = text(tile, 'Title', t.title, { size: titleSize, weight: 'semibold', tracking: -2 });
    const left = o.open === t.key ? 24 : 22;
    meta.x = left;
    meta.y = g.h - pad - meta.height;
    title.x = left;
    title.y = meta.y - 6 - title.height;
    if (o.intro) {
      tile.y += 80 + i * 40;
      tile.opacity = 0;
    }
    if (o.open && o.open !== t.key) {
      tile.y += 420;
      tile.opacity = 0;
    }
    tiles[t.key] = tile;
  }

  let back = null;
  if (o.open) {
    text(f, 'Case body', 'A placeholder case study. The real one walks through the problem, the sketches, and what shipped.\n\nHere it only has to show the tile growing into the page, and shrinking home again.', {
      x: 24,
      y: 458,
      width: W - 48,
      size: 17,
      lineHeight: 150,
    });
    back = frame(f, 'Back', { x: 24, y: 56, w: 52, h: 52, color: C.white, radius: 26 });
    back.fills = paint(C.white, 0.7);
    text(back, 'Arrow', '←', { x: 15, y: 12, size: 22 });
  }

  const menu = drawMenu(f, { open: o.menu, hidden: o.intro });
  return { dot, tiles, back, ...menu };
}

// ---------------------------------------------------------------- About

function drawAbout(f, o = {}) {
  f.fills = paint(C.bg);
  f.clipsContent = true;
  const lift = (node, dy) => {
    if (o.intro) {
      node.y += dy;
      node.opacity = 0;
    }
  };

  const title = text(f, 'About title', 'About', { x: 24, y: 152, size: 40, weight: 'semibold', tracking: -2 });
  const avatar = frame(f, 'Avatar', { x: 24, y: title.y + title.height + 24, w: 96, h: 96, color: C.lavender, radius: 48 });
  const initial = text(avatar, 'Initial', 'T', { size: 32, weight: 'semibold' });
  initial.x = (96 - initial.width) / 2;
  initial.y = (96 - initial.height) / 2;
  const bio = text(f, 'Bio', BIO, { x: 24, y: avatar.y + 96 + 20, width: W - 48, size: 17, lineHeight: 150 });

  const bw = o.copied ? 240 : 180;
  const copy = frame(f, 'Copy button', { x: 24, y: bio.y + bio.height + 28, w: bw, h: 56, color: o.copied ? C.done : C.ink, radius: 28 });
  const idle = text(copy, 'Idle label', 'Copy email', { size: 17, weight: 'semibold', color: C.bg });
  const done = text(copy, 'Done label', 'Copied ✓', { size: 17, weight: 'semibold', color: C.bg });
  idle.x = (bw - idle.width) / 2;
  done.x = (bw - done.width) / 2;
  const mid = (56 - idle.height) / 2;
  // the old word leaves upward as the new one comes up from below
  idle.y = o.copied ? mid - 56 : mid;
  idle.opacity = o.copied ? 0 : 1;
  done.y = o.copied ? mid : mid + 56;
  done.opacity = o.copied ? 1 : 0;

  lift(title, 24);
  lift(avatar, 48);
  lift(bio, 72);
  lift(copy, 96);

  const menu = drawMenu(f, { open: o.menu });
  return { copy, ...menu };
}

// ---------------------------------------------------------------- wiring

const ease = {
  out: { type: 'CUSTOM_CUBIC_BEZIER', easingFunctionCubicBezier: { x1: 0.16, y1: 1, x2: 0.3, y2: 1 } },
  in: { type: 'EASE_IN' },
  easeOut: { type: 'EASE_OUT' },
  back: { type: 'EASE_OUT_BACK' },
  bouncy: { type: 'BOUNCY' },
};

function smart(easing, duration) {
  return { type: 'SMART_ANIMATE', easing, duration };
}

function go(destination, transition) {
  return { type: 'NODE', destinationId: destination.id, navigation: 'NAVIGATE', transition };
}

// A spring easing is newer than some copies of the API; if this Figma turns
// one down, the same move goes out on the overshooting ease-out instead.
async function wire(node, reactions) {
  try {
    await node.setReactionsAsync(reactions);
  } catch (e) {
    const plain = JSON.parse(JSON.stringify(reactions).replace(/"type":"BOUNCY"/g, '"type":"EASE_OUT_BACK"'));
    await node.setReactionsAsync(plain);
  }
}

const onClick = (dest, transition) => ({ trigger: { type: 'ON_CLICK' }, actions: [go(dest, transition)] });
const after = (seconds, dest, transition) => ({ trigger: { type: 'AFTER_TIMEOUT', timeout: seconds }, actions: [go(dest, transition)] });

// ---------------------------------------------------------------- build

async function main() {
  await loadFonts();

  const page = figma.createPage();
  page.name = 'Mini site prototype';
  await figma.setCurrentPageAsync(page);

  const GAP_X = 120;
  const GAP_Y = 260;
  const frames = [];
  const screen = (name, col, row, note) => {
    const f = figma.createFrame();
    f.name = name;
    f.resize(W, H);
    f.cornerRadius = 0;
    page.appendChild(f);
    f.x = col * (W + GAP_X);
    f.y = row * (H + GAP_Y);
    frames.push(f);
    if (note) {
      const t = text(page, name + ' · note', note, { x: f.x, y: f.y - 70, width: W, size: 14, color: C.ink3, lineHeight: 140 });
      t.locked = true;
    }
    return f;
  };

  // Row 1: arriving, Home, and the two things Home's header does.
  const fIntro = screen('01 Intro', 0, 0, '01 · Intro: waits a beat, then the page rises in (slow in & slow out, staging).');
  const fHome = screen('02 Home', 1, 0, '02 · Home. Tap the menu square, the orange dot, or any tile.');
  const fMenu = screen('03 Home · menu open', 2, 0, '03 · Menu: the lines fold into an ×, the pills drop and overshoot (follow-through & overlapping action).');
  const fDuck = screen('04 Home · dot ducks', 3, 0, '04 · The dot ducks first (anticipation)…');
  const fPoured = screen('05 Home · colour poured', 4, 0, '05 · …then pours its colour over the page (exaggeration). Tap it again to drain it.');

  // Row 2: the tiles, squashed, then open.
  const fPressed = {};
  const fCase = {};
  TILES.forEach((t, i) => {
    fPressed[t.key] = screen('06 Home · ' + t.title + ' pressed', i, 1, i === 0 ? '06 · A tapped tile squashes (squash & stretch)…' : '');
    fCase[t.key] = screen('07 Case · ' + t.title, 3 + i, 1, i === 0 ? '07 · …then springs open into its case study. ← shrinks it home.' : '');
  });

  // Row 3: About.
  const fAboutIntro = screen('08 About · arriving', 0, 2, '08 · About rises in, like Home.');
  const fAbout = screen('09 About', 1, 2, '09 · About. Tap Copy email.');
  const fAboutMenu = screen('10 About · menu open', 2, 2, '10 · The same menu, over About.');
  const fCopied = screen('11 About · copied', 3, 2, '11 · The button stretches into “Copied ✓” and settles back (secondary action).');

  const intro = drawHome(fIntro, { intro: true });
  const home = drawHome(fHome);
  const menu = drawHome(fMenu, { menu: true });
  drawHome(fDuck, { duck: true });
  const poured = drawHome(fPoured, { poured: true });
  const pressed = {};
  const cases = {};
  for (const t of TILES) {
    pressed[t.key] = drawHome(fPressed[t.key], { pressed: t.key });
    cases[t.key] = drawHome(fCase[t.key], { open: t.key });
  }
  drawAbout(fAboutIntro, { intro: true });
  const about = drawAbout(fAbout);
  const aboutMenu = drawAbout(fAboutMenu, { menu: true });
  drawAbout(fCopied, { copied: true });

  // 1. The intro.
  await wire(fIntro, [after(0.4, fHome, smart(ease.out, 0.9))]);
  await wire(fAboutIntro, [after(0.15, fAbout, smart(ease.out, 0.8))]);

  // 2. The menu, from Home and from About.
  const openMenu = smart(ease.bouncy, 0.7);
  const closeMenu = smart(ease.easeOut, 0.35);
  for (const [s, to] of [
    [home, fMenu],
    [poured, fMenu],
    [about, fAboutMenu],
    ...TILES.map((t) => [cases[t.key], fMenu]),
  ]) {
    await wire(s.button, [onClick(to, openMenu)]);
  }
  for (const [m, base] of [
    [menu, fHome],
    [aboutMenu, fAbout],
  ]) {
    await wire(m.button, [onClick(base, closeMenu)]);
    await wire(m.scrim, [onClick(base, closeMenu)]);
    await wire(m.pills[0], [onClick(fIntro, smart(ease.in, 0.3))]); // home: replays the intro
    await wire(m.pills[1], [onClick(fHome, closeMenu)]); // work: the tiles on Home
    await wire(m.pills[2], [onClick(base === fAbout ? fAbout : fAboutIntro, closeMenu)]); // about
  }

  // 3. The colour dot.
  await wire(home.dot, [onClick(fDuck, smart(ease.in, 0.15))]);
  await wire(fDuck, [after(0.01, fPoured, smart(ease.out, 0.9))]);
  await wire(poured.dot, [onClick(fHome, smart(ease.out, 0.8))]);

  // 4. The tiles.
  for (const t of TILES) {
    for (const s of [home, poured]) await wire(s.tiles[t.key], [onClick(fPressed[t.key], smart(ease.easeOut, 0.12))]);
    await wire(fPressed[t.key], [after(0.05, fCase[t.key], smart(ease.back, 0.6))]);
    await wire(cases[t.key].back, [onClick(fHome, smart(ease.back, 0.55))]);
  }

  // 5. The email button.
  await wire(about.copy, [onClick(fCopied, smart(ease.bouncy, 0.6))]);
  await wire(fCopied, [after(1.4, fAbout, smart(ease.easeOut, 0.4))]);

  page.flowStartingPoints = [{ nodeId: fIntro.id, name: 'Mini site' }];
  figma.viewport.scrollAndZoomIntoView(frames);
  figma.closePlugin('Built the mini site: ' + frames.length + ' screens. Press Present to play it from 01 Intro.');
}

main().catch((e) => {
  console.error(e);
  figma.closePlugin('Could not build the mini site: ' + (e && e.message ? e.message : e));
});
