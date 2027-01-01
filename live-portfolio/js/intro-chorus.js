// intro-chorus.js — Chorus, one of the laptop's landing intros (js/intro.js).
//
// The composer's caret splits into eight, and each flies up to be an
// upright stroke in a hello. They stand there a moment, eight thin lines
// and nothing else; then every one opens into its word, in lettering of its
// own, the way that lettering is made: slid out from behind the stroke,
// brushed, blown up, rippled, filled in a pixel at a time. They start as
// hairlines and swell together until the eight are one block, hold, and
// draw back into their strokes, and the strokes come home.
//
// Each has its own way of opening and all of them have one pace: slow to
// begin, slow to finish, and no stops between. Nothing in a word waits for
// the thing before it to be done, and the closing is the opening run
// backwards, not a snap.
//
// It was twelve words once, set about the page in the site's own type and
// all typed. Scattered, they read as a word cloud; one block is a single
// thing on a quiet page, with the variety inside it.
//
// The letters are outlines, at the foot of this file, so there is no font to
// load and they are the same on every machine. Everything is drawn on one
// canvas from the time alone.

import { C, bezier, clamp, seeded, lerp, seg, inOut, soft, settle, popped, rgb, seat, sheet } from './intro-kit.js';

// Lays Chorus out on the stage, to land on the page's own caret. Returns what
// draws it at a time, and when the first and the last of the eight are home.
export function chorus(stage, el) {
  const { ctx: page, W, Ht } = sheet(stage), caret = seat(el), S = Math.min(W / 1440, Ht / 900), mid = { x: W / 2, y: Ht * 0.49 };
  let ctx = page; // what is being drawn on
  const GO = 320, FLY = 560, OPEN = 960, LOCK = 2020, SHUT = 2170, CLOSE = 560, OVER = 120;
  const INK = rgb(C.ink), paint = (a, b, p) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], p))).join(' ')})`;
  const nums = (s) => s.split(' ').map(Number);
  // A word slides out of its stroke and swells to its full weight as one move.
  // The swelling begins while the letters are still on their way, is spread
  // over all the time there is, and dies away into the block. It came late once
  // and most of it at once, after the letters had all but stopped, and that
  // was a second push. The slide eases away from the stroke, slows all
  // the way in, and has no bounce in it, for the same reason: a letter going
  // back a little as it swells is a stumble. The letters follow each other so
  // closely that they leave together; further apart, they came in batches.
  const heft = bezier(0.33, 0, 0.45, 1), pull = (a) => 1 - (1 + a + a * a / 2) * Math.exp(-a), glide = (t) => pull(clamp(t / 860) * 13) / pull(13);
  // For what is made of many small parts, the brush's strokes and the pixels:
  // paced is when each one's turn comes, given how much is done before it, so
  // that the whole gathers speed once and loses it once. And ebb is how a word
  // runs back through its opening as it closes.
  const even = bezier(0.4, 0, 0.6, 1), paced = bezier(0, 0.28, 1, 0.72), ebb = bezier(0.28, 0.24, 0.72, 0.8);

  // an outline part of the way from its lightest to its heaviest
  const trace = (go, a, b, w, only) => {
    const p = new Path2D(); let i = 0, n = -1;
    const at = () => { const v = b ? b[i] + (a[i] - b[i]) * w : a[i]; i++; return v; };
    for (const c of go) {
      if (c === 'M') n++;
      if (only && !only.includes(n)) { i += { M: 2, L: 2, Q: 4, C: 6, Z: 0 }[c]; continue; }
      if (c === 'M') p.moveTo(at(), at()); else if (c === 'L') p.lineTo(at(), at()); else if (c === 'Q') p.quadraticCurveTo(at(), at(), at(), at());
      else if (c === 'C') p.bezierCurveTo(at(), at(), at(), at(), at(), at()); else p.closePath();
    }
    return p;
  };
  const span = (go, a) => { let x0 = 1e9, x1 = -1e9, i = 0; for (const c of go) { const k = { M: 1, L: 1, Q: 2, C: 3, Z: 0 }[c]; for (let j = 0; j < k; j++, i += 2) { x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); } } return [x0, x1]; };
  const bar = ([x0, x1, y0, y1], r = 0) => { ctx.beginPath(); if (r) ctx.roundRect(x0, y0, x1 - x0, y1 - y0, r); else ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.fill(); };

  // The l of Hola is its stroke, as tall as the letter from the start, and its
  // head and foot open out sideways from the stem, each at its own height. It is
  // all one outline. (They slid out from behind in two halves once, and stood in
  // steps until the halves met; and the stroke was short, so that for a while
  // the l was smaller than the word it was in.)
  const rooted = (g, w, [x0, x1, y0, y1], t) => {
    const ends = soft(seg(t, 240, 520)), edge = soft(seg(t, 40, 260));
    return trace(g.go, g.a.map((v, i) => { const p = lerp(g.b[i], v, w); return i % 2 ? lerp(p < (y0 + y1) / 2 ? y0 : y1, p, edge) : lerp(Math.max(x0, Math.min(x1, p)), p, ends); }));
  };

  // Slid out from behind its stroke, to both sides, the outermost letter
  // first, and getting heavier all the while.
  const slide = (q, t, w) => {
    const { go, lean = 0 } = q, L = go.length, [a0, a1, a2, a3] = q.thin, [b0, b1, b2, b3] = q.full;
    const s = [lerp(a0, b0, w), lerp(a1, b1, w), lerp(a2, b2, w), lerp(a3, b3, w)], cx = (s[0] + s[1]) / 2;
    const paths = go.map((g) => trace(g.go, g.a, g.b, w));
    for (const side of [-1, 1]) {
      const far = side < 0 ? cx - lerp(go[0].thin[0], go[0].full[0], w) : lerp(go[L - 1].thin[1], go[L - 1].full[1], w) - cx;
      ctx.save(); ctx.beginPath();
      const m = cx - side * q.hair; ctx.moveTo(m + lean * 2000, -2000); ctx.lineTo(m - lean * 1000, 1000); ctx.lineTo(cx + side * 9000, 1000); ctx.lineTo(cx + side * 9000, -2000); ctx.clip();
      for (let i = side < 0 ? 0 : q.at; side < 0 ? i <= q.at : i < L; i++) {
        if (q.root && i === q.at) continue;
        const p = glide(t - (side < 0 ? i : L - 1 - i) * q.lag);
        ctx.save(); ctx.translate(-side * (far + 20) * (1 - p), 0); ctx.fill(paths[i]); ctx.restore();
      }
      ctx.restore();
    }
    if (q.root) ctx.fill(rooted(go[q.at], w, s, t));
    else if (lean) { ctx.beginPath(); ctx.moveTo(s[0] - lean * s[3], s[3]); ctx.lineTo(s[1] - lean * s[3], s[3]); ctx.lineTo(s[1] - lean * s[2], s[2]); ctx.lineTo(s[0] - lean * s[2], s[2]); ctx.fill(); } else bar(s);
  };

  // Written, in the order the strokes are written in. Each is the letter
  // seen through the brush's track so far.
  const TRACKS = [
    [0, 50, [285, -200, 285, -440], 0], [0, 50, [285, -200, 285, 15], 0], [0, 85, [390, -690, 330, -560, 230, -400, 120, -280, 50, -205], 60],
    [0, 80, [590, -780, 560, -640, 470, -500, 370, -392], 130], [0, 68, [530, -520, 640, -555, 790, -560, 800, -500, 740, -450, 676, -400], 190], [0, 74, [615, -420, 625, -250, 620, -80, 580, 40, 530, -10, 470, -45], 270],
    [0, 60, [455, -340, 430, -200, 400, -85], 350], [0, 78, [750, -245, 850, -180, 895, -95], 400],
    [1, 48, [1322, -715, 1290, -600, 1240, -450, 1215, -350, 1240, -300, 1330, -200, 1400, -120, 1420, -45], 330], [1, 46, [1398, -520, 1350, -400, 1308, -290, 1238, -200, 1095, -105], 420], [1, 50, [1040, -400, 1180, -440, 1300, -460, 1425, -510], 480],
    [1, 58, [1505, -635, 1640, -670, 1770, -650, 1710, -590, 1635, -530], 500], [1, 66, [1640, -540, 1690, -440, 1710, -250, 1700, -100, 1620, -10, 1560, -60, 1500, -108], 560], [1, 60, [1405, -365, 1550, -400, 1700, -415, 1850, -415, 1965, -410], 640],
  ].map(([n, r, p, at]) => {
    const pts = []; for (let i = 0; i < p.length; i += 2) pts.push([p[i], p[i + 1]]);
    const long = pts.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]), 0);
    return { n, r, pts, at, long };
  });
  {
    const all = TRACKS.reduce((sum, s) => sum + s.long * s.r, 0), order = [...TRACKS].sort((a, b) => a.at - b.at), done = (at) => order.filter((s) => s.at < at).reduce((sum, s) => sum + s.long * s.r, 0) / all;
    for (const [s, from, to] of order.map((s) => [s, done(s.at), done(s.at) + s.long * s.r / all])) { s.at = 640 * paced(from); s.takes = 640 * paced(to) - s.at + 230; }
  }
  let pad = null;
  const brush = (q, t) => {
    if (t > 990) return q.go.forEach((g) => ctx.fill(trace(g.go, g.a)));
    const m = ctx.getTransform(), k = m.a, w = Math.ceil(2000 * k) + 1, hh = Math.ceil(940 * k) + 1, x = Math.floor(m.e), y = Math.floor(m.f - 830 * k);
    if (!pad) { pad = document.createElement('canvas').getContext('2d'); pad.canvas.width = w; pad.canvas.height = hh; }
    pad.setTransform(1, 0, 0, 1, 0, 0); pad.globalCompositeOperation = 'source-over'; pad.clearRect(0, 0, w, hh); pad.setTransform(k, 0, 0, k, m.e - x, m.f - y);
    pad.lineCap = pad.lineJoin = 'round'; pad.strokeStyle = '#000';
    for (const s of TRACKS) {
      let left = s.long * even(seg(t, s.at, s.takes)); if (left <= 0) continue;
      pad.lineWidth = s.r * 2 * soft(seg(t, s.at, 130)); pad.beginPath(); pad.moveTo(...s.pts[0]);
      for (let i = 1; i < s.pts.length && left > 0; i++) { const [x0, y0] = s.pts[i - 1], [x1, y1] = s.pts[i], d = Math.hypot(x1 - x0, y1 - y0), p = Math.min(1, left / d); pad.lineTo(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p); left -= d; }
      pad.stroke();
    }
    pad.globalCompositeOperation = 'source-in'; pad.fillStyle = ctx.fillStyle; const both = new Path2D(); q.go.forEach((g) => both.addPath(trace(g.go, g.a))); pad.fill(both);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(pad.canvas, x, y); ctx.restore();
    if (t < 420) bar(q.thin, 12);
  };

  // Four lines that were one, and the rings go out from the middle of the O.
  const ripple = (q, t) => {
    const [O, , A_] = q.go, p = settle(t, 620), [x0, x1] = q.thin;
    // (all four in one go: filled one by one, they show hairline gaps while they are still a single stroke)
    ctx.beginPath(); [979, 1049, 1120, 1190].forEach((x, i) => { const a = lerp(x0 + (x1 - x0) * i / 4, x, p); ctx.rect(a, -809, lerp(x0 + (x1 - x0) * (i + 1) / 4, x + 35, p) - a, 809); }); ctx.fill();
    [-176, -105, -35].forEach((y, i) => { const f = inOut(seg(t, 130 + i * 40, 460)); if (f) bar([1207, 1225 + 281 * f, y, y + 35]); });
    [[6, 7], [4, 5], [2, 3], [0, 1]].forEach((pair, i) => { const f = settle(t - 70 - i * 60, 760); if (f <= 0) return; ctx.save(); ctx.translate(467, -404); ctx.scale(f, f); ctx.translate(-467, 404); ctx.fill(trace(O.go, O.a, null, 1, pair)); ctx.restore(); });
    const wipe = (n, x, y, w, hh) => { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, hh); ctx.clip(); ctx.fill(trace(A_.go, A_.a, null, 1, [n])); ctx.restore(); };
    [[5, 0], [6, 50], [7, 100], [8, 150], [11, 70], [10, 120], [9, 170]].forEach(([n, at]) => { const f = inOut(seg(t, 100 + at * 0.8, 520)); if (f) wipe(n, 1500, -830 * f, 1000, 840); });
    [2, 3, 4].forEach((n, i) => { const f = inOut(seg(t, 330 + i * 40, 420)); if (f) wipe(n, 1840, -300, 330 * f, 320); });
    [1, 0].forEach((n, i) => { const f = inOut(seg(t, 420 + i * 60, 420)); if (f) wipe(n, 1900, -1150, 460 * f, 300); });
  };

  // Blown up out of its stroke, piece by piece.
  const PIECES = [[0, [1, 2], 500, -530, 0], [0, [3], 560, -150, 80], [1, [1], 880, -480, 130], [1, [0], 1300, -540, 210], [1, [2, 3], 1240, -280, 270]];
  const swell = (q, t) => {
    const p = settle(t, 700), n = settle(t - 40, 700), [a, b] = q.go;
    ctx.save(); ctx.beginPath(); ctx.rect(618, -900, 600, 1000); ctx.clip(); ctx.translate(-280 * (1 - n), 0); ctx.fill(trace(a.go, a.a, null, 1, [0])); ctx.restore();
    const s = q.thin.map((v, i) => lerp(v, q.full[i], p)); bar(s, Math.min((s[1] - s[0]) / 2, 98.5) * soft(seg(t, 0, 80)));
    for (const [g, part, x, y, at] of PIECES) {
      const f = settle(t - at * 0.75, 760); if (f <= 0) continue;
      ctx.save(); ctx.translate(x, y); ctx.scale(f, f); ctx.translate(-x, -y); ctx.fill(trace(q.go[g].go, q.go[g].a, null, 1, part)); ctx.restore();
    }
  };

  // Filled in a pixel at a time, spreading from its stroke. Each grows into its
  // place: when they were simply there or not, they came as a flicker.
  const rnd = seeded(9), CELLS = []; { const c = nums(VOICES.konni.cells); for (let i = 0; i < c.length; i += 2) { const row = (c[i + 1] - 1700) / 61.85, col = (c[i] - 125) / 61.85; CELLS.push([c[i], c[i + 1], (Math.max(0, Math.abs(row) - 5) + Math.abs(col) * 0.8) * 13 + rnd() * 70]); } }
  CELLS.sort((a, b) => a[2] - b[2]).forEach((c, i) => { c[2] = 640 * paced(i / CELLS.length); });
  const pixels = (q, t) => { ctx.beginPath(); for (const [x, y, at] of CELLS) { const f = soft(seg(t, at, 190)); if (f) ctx.rect(x + 36 * (1 - f), y + 36.5 * (1 - f), 72 * f, 73 * f); } ctx.fill(); if (t < 700) bar(q.thin); };

  // each: its lettering, its colour, its stroke when it lands and when it is full, and how it opens
  const cast = [
    { v: 'hello', ink: C.apricot, by: slide, at: 2, lag: 11, thin: [1345, 1393, -723, 0], full: [1880, 2104, -725, 0] },
    { v: 'hola', ink: C.rose, by: slide, at: 2, root: true, lag: 11, thin: [1228, 1255, -723, 0], full: [1394, 1584, -755, 0] },
    { v: 'bonjour', ink: C.ink, by: slide, at: 0, lag: 8, lean: 0.2327, thin: [45.4, 113, -742, -7], full: [43.4, 169, -742, -7] },
    { v: 'marhaba', ink: C.sage, by: slide, at: 0, lag: 0, thin: [25, 125, -777, -24], full: [25, 165, -768, -24] },
    { v: 'nihao', ink: C.ink, by: brush, thin: [268, 306, -395, -20] },
    { v: 'ola', ink: C.ink, by: ripple, thin: [1047, 1157, -809, 0] },
    { v: 'annyeong', ink: C.sky, by: swell, thin: [589, 648, -792, -198], full: [520, 717, -793, -198] },
    { v: 'konni', ink: C.lilac, by: pixels, thin: [125, 197, 1398, 2028] },
  ].map((q) => {
    const V = VOICES[q.v], s = V.s * S, X = mid.x + V.x * S, Y = mid.y + V.y * S, f = q.full || q.thin;
    q.go = (V.letters || []).map(([go, a, b]) => { a = nums(a); b = b && nums(b); return { go, a, b, full: span(go, a), thin: b && span(go, b) }; });
    // it is held by its stroke, and the word grows out around it
    const hold = X + (f[0] + f[1]) / 2 * s;
    q.set = (w) => { const m = (lerp(q.thin[0], f[0], w) + lerp(q.thin[1], f[1], w)) / 2; ctx.translate(hold - m * s, Y); ctx.scale(s, s); };
    const lean = q.lean || 0;
    q.bar = { x: hold - lean * (q.thin[2] + q.thin[3]) / 2 * s, y: Y + (q.thin[2] + q.thin[3]) / 2 * s, w: (q.thin[1] - q.thin[0]) * s, h: (q.thin[3] - q.thin[2]) * s, lean };
    q.hair = 1 / s; q.far = Math.hypot(q.bar.x - caret.left, q.bar.y - caret.top); q.rgb = rgb(q.ink);
    return q;
  });
  const near = [...cast].sort((a, b) => a.far - b.far), big = cast[0].bar;
  near.forEach((q, i) => { q.go0 = GO + i * 28; q.shut = SHUT + i * 20; q.back = q.shut + CLOSE - OVER; q.home = q.back + 580; });
  [...cast].sort((a, b) => Math.abs(a.bar.x - big.x) - Math.abs(b.bar.x - big.x)).forEach((q, i) => { q.on = OPEN + i * 14; });
  const last = near[7].home, first = near[0].home, gone = near[7].go0;

  const cx = caret.left + caret.width / 2, cy = caret.top + caret.height / 2;
  const upX = bezier(0.5, 0, 0.18, 1), upY = bezier(0.28, 0.1, 0.12, 1), inX = bezier(0.55, 0, 0.16, 1), inY = bezier(0.4, 0, 0.1, 1);
  const slab = (x, y, w, hh, lean) => { ctx.beginPath(); ctx.moveTo(x - w / 2 - lean * hh / 2, y + hh / 2); ctx.lineTo(x + w / 2 - lean * hh / 2, y + hh / 2); ctx.lineTo(x + w / 2 + lean * hh / 2, y - hh / 2); ctx.lineTo(x - w / 2 + lean * hh / 2, y - hh / 2); ctx.fill(); };

  // out, up first and then across, and drawn out as it goes
  const flight = (q, t) => {
    const b = q.bar, p = (t - q.go0) / FLY, v = (upX(p + 0.02) - upX(p - 0.02)) * (b.x - cx) / 1000;
    return {
      p, x: lerp(cx, b.x, upX(p)), y: lerp(cy, b.y, upY(p)), w: lerp(caret.width, b.w, settle(t - q.go0 - 60, FLY)), h: lerp(caret.height, b.h, popped(t - q.go0 - 110, FLY)),
      lean: lerp(0, b.lean, soft(p)) - Math.max(-0.5, Math.min(0.5, v)),
    };
  };

  // and home again, setting off while its word is still drawing in
  const homeward = (q, t) => {
    const b = q.bar, p = (t - q.back) / (q.home - q.back), g = settle(t - q.back - 60, 460);
    return { p, x: lerp(b.x, cx, inX(p)), y: lerp(b.y, cy, inY(p)), w: lerp(b.w, caret.width, g), h: lerp(b.h, caret.height, g), lean: b.lean * (1 - soft(clamp(p * 2))) };
  };

  const film = (t) => {
    if ((t > 120 && t < gone) || t >= first) { ctx.globalAlpha = seg(t, 120, 60); ctx.fillStyle = C.ink; ctx.fillRect(caret.left, caret.top, caret.width, caret.height); ctx.globalAlpha = 1; }
    for (const q of cast) {
      const b = q.bar;
      if (t < q.go0 || t >= q.home) continue;
      const f = t < q.back ? flight(q, t) : homeward(q, t), shut = t >= q.back + OVER;
      if (t < q.on || shut) {
        ctx.fillStyle = shut ? paint(q.rgb, INK, soft(seg(f.p, 0.4, 0.4))) : paint(INK, q.rgb, soft(seg(f.p, 0.12, 0.45)));
        slab(f.x, f.y, f.w, f.h, f.lean);
      } else {
        const whole = LOCK - q.on, o = t < q.shut ? t - q.on : whole * (1 - ebb(seg(t, q.shut, CLOSE))), w = heft(seg(o, 60, whole - 60));
        ctx.save();
        // some open a moment before their stroke has quite landed, and all are
        // still closing as it leaves, so the word goes that way with it and
        // nothing jumps
        if (t < q.go0 + 110 + FLY || t > q.back) { ctx.translate(f.x, f.y); ctx.transform(1, 0, b.lean - f.lean, f.h / b.h, 0, 0); ctx.translate(-b.x, -b.y); }
        q.set(w); ctx.fillStyle = q.ink; q.by(q, o, w); ctx.restore();
      }
    }
  };
  const show = (t) => { ctx.clearRect(0, 0, W, Ht); if (t <= last) film(t); };
  // The graphics card makes itself ready for a kind of drawing the first time
  // it is asked for one, which takes it most of a frame or more, and was a
  // hitch just as the words opened. So a moment from each part of this is drawn
  // before it starts, one over another, on a sheet that nobody sees. (They
  // were drawn on the page's own and wiped off again, but what is wiped before
  // it is shown, Chrome never draws.) Copying a corner of the sheet, a blank
  // one, is what has it really drawn.
  const spare = document.createElement('canvas');
  spare.width = page.canvas.width; spare.height = page.canvas.height;
  ctx = spare.getContext('2d'); ctx.setTransform(page.getTransform());
  for (const t of [420, 980, 1010, 1060, 1110, 1170, 1230, 1300, 1420, 1600, 1950, 2600, 2720, 2900]) film(t);
  page.drawImage(spare, 0, 0, 1, 1, 0, 0, 1, 1);
  ctx = page; spare.width = spare.height = 0;
  return { show, first, last };
}

// The eight voices of the chorus: where each stands in the block they make,
// and its letters as outlines, in thousandths of its size. The first four
// are drawn twice, at their heaviest and at their lightest. The faces are
// Archivo, Fraunces, Bodoni Moda, Reem Kufi, Monoton, Ma Shan Zheng, Bagel
// Fat One and DotGothic16, all under the SIL Open Font License.
const VOICES = {
  hello: { x: -488.5, y: 58.8, s: 0.24999, letters: [['MLLLLLLLLLLLZ', '74 0 74 -688 321 -688 321 -444 688 -444 688 -688 935 -688 935 0 688 0 688 -255 321 -255 321 0', '98 0 98 -686 152 -686 152 -374 588 -374 588 -686 642 -686 642 0 588 0 588 -326 152 -326 152 0'], ['MQQQQQQQQQLLQQQQQQQLQQQQZMLQQQQQQQZ', '1424 12 1311 12 1226 -17 1140 -46 1093 -107 1045 -169 1045 -264 1045 -357 1092 -418 1139 -480 1222 -510 1305 -540 1414 -540 1528 -540 1611 -511 1694 -482 1739 -421 1784 -360 1784 -264 1784 -226 1279 -226 1281 -189 1298 -164 1315 -139 1348 -127 1380 -115 1426 -115 1456 -115 1480 -121 1503 -127 1519 -137 1535 -148 1543 -161 1551 -174 1551 -188 1783 -188 1783 -138 1755 -100 1726 -63 1677 -38 1627 -13 1562 0 1497 12 1424 12 1280 -328 1544 -328 1544 -345 1536 -360 1528 -375 1513 -387 1497 -399 1475 -406 1452 -413 1424 -413 1380 -413 1350 -401 1320 -390 1303 -370 1285 -351 1280 -328', '1005 12 934 12 884 -17 833 -47 807 -108 780 -169 780 -263 780 -358 807 -418 833 -479 885 -508 937 -538 1013 -538 1085 -538 1134 -509 1182 -480 1207 -426 1232 -373 1232 -300 1232 -250 831 -250 831 -170 853 -121 874 -73 914 -52 953 -31 1008 -31 1054 -31 1086 -43 1118 -55 1139 -75 1159 -95 1170 -121 1180 -147 1181 -174 1227 -174 1226 -140 1214 -107 1201 -74 1175 -47 1149 -20 1107 -4 1065 12 1005 12 831 -293 1182 -293 1182 -350 1169 -388 1156 -427 1133 -450 1109 -474 1078 -484 1046 -495 1008 -495 953 -495 915 -473 876 -452 855 -407 834 -363 831 -293'], ['MLLLZ', '1880 0 1880 -725 2104 -725 2104 0', '1345 0 1345 -723 1393 -723 1393 0'], ['MLLLZ', '2224 0 2224 -725 2448 -725 2448 0', '1539 0 1539 -723 1587 -723 1587 0'], ['MQQQQQQQQQQQQZMQQQLQQQQQQLQQQZ', '2913 12 2804 12 2721 -18 2638 -49 2591 -110 2544 -171 2544 -264 2544 -357 2591 -418 2638 -480 2721 -510 2804 -540 2913 -540 3022 -540 3105 -510 3188 -480 3235 -418 3282 -357 3282 -264 3282 -171 3235 -110 3188 -49 3105 -18 3022 12 2913 12 2913 -129 2962 -129 2993 -146 3023 -163 3037 -191 3051 -220 3051 -254 3051 -274 3051 -308 3037 -336 3023 -365 2993 -382 2962 -399 2913 -399 2864 -399 2834 -382 2803 -365 2789 -336 2775 -308 2775 -274 2775 -254 2775 -220 2789 -191 2803 -163 2834 -146 2864 -129 2913 -129', '1928 12 1856 12 1805 -17 1754 -47 1727 -108 1700 -169 1700 -263 1700 -358 1727 -418 1754 -479 1805 -508 1856 -538 1928 -538 2001 -538 2052 -508 2102 -479 2129 -418 2156 -358 2156 -263 2156 -169 2129 -108 2102 -47 2052 -17 2001 12 1928 12 1928 -31 1983 -31 2023 -53 2062 -75 2084 -123 2105 -171 2105 -248 2105 -278 2105 -356 2084 -403 2062 -451 2023 -473 1983 -495 1928 -495 1873 -495 1834 -473 1794 -451 1773 -403 1751 -356 1751 -278 1751 -248 1751 -171 1773 -123 1794 -75 1834 -53 1873 -31 1928 -31']] },
  hola: { x: -475.08, y: -150.47, s: 0.20338, letters: [['MLLLZMQQLQQQLQQQLQQLQQLQQQLQQQLQQZMQQLQQQLQQQLQQLQQLQQQLQQQLQQZ', '185 -383 593 -383 593 -277 185 -277 311 -153 311 -136 316 -127 321 -118 335 -110 350 -101 381 -84 381 -49 381 -25 367 -13 354 0 327 0 79 0 53 0 39 -13 25 -25 25 -49 25 -84 56 -101 71 -110 85 -118 90 -127 95 -136 95 -153 95 -547 95 -563 90 -573 85 -582 71 -590 56 -598 25 -615 25 -651 25 -674 39 -687 53 -700 79 -700 327 -700 354 -700 367 -687 381 -674 381 -651 381 -615 350 -598 335 -590 321 -582 316 -573 311 -563 311 -547 720 -153 720 -136 725 -127 730 -118 744 -110 759 -101 790 -84 790 -49 790 -25 777 -13 763 0 737 0 488 0 462 0 448 -13 435 -25 435 -49 435 -84 466 -101 481 -110 495 -118 500 -127 505 -136 505 -153 505 -547 505 -563 500 -573 495 -582 481 -590 466 -598 435 -615 435 -651 435 -674 448 -687 462 -700 488 -700 737 -700 763 -700 777 -687 790 -674 790 -651 790 -615 759 -598 744 -590 730 -582 725 -573 720 -563 720 -547', '126 -342 546 -342 546 -320 126 -320 143 -57 143 -44 150 -37 157 -30 171 -28 206 -23 223 -20 223 -10 223 -5 220 -3 216 0 209 0 49 0 43 0 39 -3 35 -5 35 -10 35 -20 52 -23 86 -28 101 -30 108 -37 115 -44 115 -57 115 -644 115 -656 109 -663 103 -670 91 -671 52 -677 35 -679 35 -689 35 -695 39 -697 43 -700 49 -700 209 -700 216 -700 220 -697 223 -695 223 -689 223 -679 206 -677 166 -671 155 -670 149 -663 143 -656 143 -644 564 -57 564 -44 571 -37 579 -30 593 -28 628 -23 645 -20 645 -10 645 -5 641 -3 638 0 631 0 471 0 464 0 460 -3 457 -5 457 -10 457 -20 473 -23 508 -28 522 -30 529 -37 537 -44 537 -57 537 -644 537 -656 530 -663 524 -670 513 -671 473 -677 457 -679 457 -689 457 -695 460 -697 464 -700 471 -700 631 -700 638 -700 641 -697 645 -695 645 -689 645 -679 628 -677 588 -671 576 -670 570 -663 564 -656 564 -644'], ['MQQQQQQQQQQQQZMQQQQQQQQQQQQZ', '1080 -458 1154 -458 1209 -428 1263 -398 1293 -345 1323 -292 1323 -222 1323 -159 1292 -106 1261 -54 1204 -23 1148 9 1073 9 1000 9 945 -21 890 -51 860 -104 830 -157 830 -227 830 -291 861 -343 893 -395 949 -427 1005 -458 1080 -458 1113 -85 1126 -89 1132 -105 1139 -122 1137 -154 1135 -186 1122 -236 1109 -287 1095 -316 1082 -345 1068 -356 1054 -367 1041 -364 1028 -360 1021 -344 1015 -327 1017 -295 1019 -263 1032 -213 1045 -162 1058 -133 1072 -104 1086 -93 1100 -82 1113 -85', '909 -434 967 -434 1012 -406 1057 -377 1083 -328 1109 -278 1109 -213 1109 -148 1083 -97 1057 -47 1012 -18 967 10 908 10 850 10 805 -18 760 -47 734 -97 708 -147 708 -211 708 -277 734 -327 760 -377 805 -406 850 -434 909 -434 946 -15 994 -24 1026 -59 1058 -94 1072 -143 1086 -192 1078 -243 1069 -302 1040 -342 1011 -383 967 -401 923 -418 871 -409 823 -400 791 -365 759 -330 745 -281 731 -232 739 -181 748 -122 777 -82 807 -41 850 -24 894 -6 946 -15'], ['MLQQLQQQQLQQQQLQQLQQLQQQQLQQQQZ', '1584 -713 1584 -133 1584 -108 1586 -100 1589 -91 1595 -86 1600 -82 1610 -73 1616 -64 1621 -55 1621 -40 1621 -21 1610 -11 1599 0 1580 0 1398 0 1379 0 1368 -11 1357 -21 1357 -40 1357 -55 1362 -64 1368 -73 1378 -82 1383 -86 1389 -91 1391 -100 1394 -108 1394 -133 1394 -575 1394 -595 1390 -603 1387 -611 1378 -616 1374 -619 1362 -627 1357 -635 1352 -643 1352 -656 1352 -670 1360 -681 1369 -691 1390 -700 1480 -737 1505 -747 1520 -751 1534 -755 1547 -755 1565 -755 1574 -743 1584 -732 1584 -713', '1255 -705 1255 -52 1255 -40 1261 -34 1266 -27 1281 -25 1308 -21 1315 -20 1318 -17 1322 -13 1322 -9 1322 -4 1318 -2 1315 0 1308 0 1176 0 1168 0 1165 -2 1162 -4 1162 -9 1162 -13 1165 -17 1169 -20 1176 -21 1202 -25 1217 -27 1223 -34 1228 -40 1228 -52 1228 -661 1228 -672 1224 -677 1220 -682 1209 -682 1167 -682 1159 -682 1155 -685 1152 -688 1152 -692 1152 -696 1155 -699 1158 -702 1166 -704 1214 -718 1224 -721 1229 -722 1235 -723 1239 -723 1246 -723 1251 -718 1255 -713 1255 -705'], ['MLLLQQQQLQQQQQQQQQLQQQQQQQQQQQQQZMQQQQLQQQQQQQQLQQQQZ', '1904 -80 1904 -94 1887 -95 1887 -352 1887 -369 1879 -379 1872 -389 1858 -389 1849 -389 1841 -384 1834 -378 1834 -369 1834 -345 1834 -305 1809 -284 1785 -262 1739 -262 1696 -262 1676 -281 1656 -299 1656 -331 1656 -363 1682 -392 1709 -421 1762 -440 1815 -458 1894 -458 1990 -458 2033 -422 2076 -387 2076 -325 2076 -129 2076 -123 2079 -117 2083 -111 2092 -111 2096 -111 2099 -113 2103 -114 2106 -116 2108 -118 2111 -119 2115 -120 2119 -120 2129 -120 2134 -111 2140 -102 2140 -89 2140 -66 2125 -43 2111 -20 2084 -5 2057 10 2020 10 1971 10 1937 -15 1904 -41 1904 -80 1641 -103 1641 -172 1696 -210 1751 -248 1848 -248 1869 -248 1887 -245 1905 -243 1916 -238 1898 -181 1890 -187 1883 -189 1877 -191 1868 -191 1851 -191 1840 -178 1830 -164 1830 -142 1830 -120 1841 -108 1852 -95 1871 -95 1883 -95 1892 -100 1901 -104 1904 -109 1915 -54 1897 -24 1857 -7 1818 10 1773 10 1711 10 1676 -22 1641 -54 1641 -103', '1639 -43 1639 -55 1639 -60 1639 -302 1639 -356 1611 -384 1582 -412 1534 -412 1487 -412 1463 -393 1439 -374 1439 -344 1439 -323 1439 -309 1434 -301 1429 -294 1419 -294 1408 -294 1403 -303 1399 -312 1399 -325 1399 -354 1415 -379 1432 -404 1463 -420 1495 -435 1540 -435 1595 -435 1631 -402 1666 -370 1666 -310 1666 -45 1666 -30 1672 -21 1679 -12 1693 -12 1701 -12 1706 -16 1712 -19 1715 -26 1717 -29 1719 -32 1721 -34 1725 -34 1729 -34 1731 -32 1733 -29 1733 -23 1733 -14 1728 -6 1723 1 1713 6 1703 10 1689 10 1664 10 1652 -4 1639 -17 1639 -43 1377 -96 1377 -150 1422 -182 1466 -215 1540 -215 1566 -215 1596 -210 1626 -205 1649 -196 1647 -173 1623 -181 1595 -187 1568 -192 1537 -192 1476 -192 1441 -168 1406 -143 1406 -97 1406 -54 1434 -33 1462 -12 1503 -12 1548 -12 1587 -34 1626 -56 1655 -95 1665 -78 1638 -37 1595 -13 1553 10 1501 10 1444 10 1411 -18 1377 -46 1377 -96']] },
  bonjour: { x: -465.27, y: 164.33, s: 0.1007, letters: [['MLLLLLLQQQQQQQQQQQQQZMLQQQQQQQLLLQQQQQQQLZ', '-47 0 -47 -7 45 -7 216 -742 128 -742 128 -750 438 -750 566 -750 627 -714 688 -677 688 -595 688 -550 665 -514 642 -478 603 -451 563 -424 513 -407 463 -391 409 -385 473 -382 524 -366 574 -349 603 -316 633 -283 633 -229 633 -173 605 -130 577 -87 529 -58 481 -29 420 -15 359 0 293 0 200 -7 293 -7 329 -7 360 -27 391 -46 414 -81 437 -116 450 -162 463 -207 463 -260 463 -304 450 -331 438 -357 415 -369 392 -381 359 -381 258 -381 259 -389 363 -389 391 -389 420 -406 449 -423 474 -455 498 -486 513 -530 527 -573 527 -625 527 -657 518 -684 509 -710 489 -726 468 -742 435 -742 371 -742', '-45 0 -45 -7 47 -7 218 -742 130 -742 130 -750 410 -750 531 -750 581 -715 630 -680 630 -605 630 -564 611 -527 591 -490 556 -460 522 -430 476 -411 430 -392 377 -386 440 -383 484 -366 529 -349 552 -318 575 -287 575 -240 575 -184 551 -139 527 -95 484 -64 442 -32 385 -16 329 0 265 0 142 -7 265 -7 311 -7 347 -28 384 -49 410 -85 437 -121 451 -166 465 -211 465 -260 465 -304 450 -331 435 -357 407 -369 379 -381 341 -381 202 -381 204 -389 335 -389 364 -389 397 -403 431 -417 461 -446 492 -474 511 -517 530 -559 530 -615 530 -649 518 -678 506 -707 480 -725 453 -742 410 -742 313 -742'], ['MQQQQQQQQQQQQZMQQQQQQQQQQQQQQQQZ', '877 10 795 10 752 -31 708 -72 708 -147 708 -209 732 -267 756 -325 798 -371 839 -416 893 -443 947 -470 1006 -470 1088 -470 1133 -427 1177 -385 1177 -310 1177 -248 1154 -191 1130 -133 1089 -88 1048 -43 993 -16 939 10 877 10 871 3 891 3 913 -18 934 -39 955 -74 975 -109 994 -152 1012 -195 1026 -242 1040 -288 1048 -331 1056 -374 1056 -407 1056 -433 1046 -448 1035 -462 1012 -462 991 -462 970 -441 948 -420 928 -385 907 -350 889 -307 870 -264 856 -218 842 -172 834 -129 826 -86 826 -52 826 -27 837 -12 848 3 871 3', '805 10 729 10 693 -36 656 -82 656 -149 656 -215 678 -273 700 -331 737 -375 775 -419 823 -445 871 -470 924 -470 1000 -470 1036 -424 1073 -377 1073 -310 1073 -244 1051 -186 1029 -128 992 -84 954 -40 906 -15 858 10 805 10 796 3 824 3 850 -15 876 -33 899 -64 923 -95 942 -134 962 -173 976 -216 991 -259 999 -302 1007 -345 1007 -382 1007 -419 989 -440 971 -462 932 -462 905 -462 879 -444 853 -426 829 -395 806 -364 786 -325 767 -286 752 -243 738 -200 730 -157 722 -115 722 -77 722 -41 740 -19 758 3 796 3'], ['MQQQQLQQQQQQQLQQQQQQQQLQQQQQQLQQQZMLLLLLZ', '1591 10 1549 10 1527 -11 1505 -31 1505 -67 1505 -79 1507 -91 1509 -103 1512 -113 1573 -316 1583 -356 1588 -382 1593 -408 1588 -421 1582 -435 1566 -435 1549 -435 1525 -411 1501 -387 1474 -345 1447 -303 1423 -249 1398 -194 1382 -133 1377 -133 1387 -175 1405 -221 1423 -268 1447 -312 1470 -356 1497 -392 1525 -427 1555 -448 1586 -469 1618 -469 1659 -469 1683 -450 1706 -430 1712 -396 1717 -362 1705 -319 1628 -52 1626 -48 1625 -43 1624 -37 1624 -33 1624 -25 1628 -21 1631 -16 1639 -16 1669 -16 1700 -52 1730 -87 1761 -160 1768 -158 1743 -97 1717 -60 1690 -23 1659 -7 1628 10 1591 10 1217 0 1333 -452 1262 -452 1262 -460 1467 -460 1348 0', '1489 10 1450 10 1430 -5 1410 -20 1410 -52 1410 -63 1412 -72 1414 -81 1416 -88 1483 -308 1495 -347 1500 -380 1506 -412 1498 -433 1490 -453 1462 -453 1437 -453 1405 -425 1374 -397 1343 -350 1312 -304 1286 -247 1260 -190 1245 -133 1240 -133 1249 -171 1267 -217 1285 -262 1309 -306 1333 -351 1361 -388 1390 -425 1421 -447 1452 -469 1484 -469 1528 -469 1550 -449 1572 -428 1576 -394 1580 -360 1568 -319 1486 -38 1485 -33 1484 -29 1483 -24 1483 -20 1483 -12 1487 -6 1491 -1 1502 -1 1544 -1 1575 -37 1606 -73 1637 -155 1644 -153 1623 -95 1601 -59 1579 -23 1552 -7 1526 10 1489 10 1130 0 1242 -452 1171 -452 1171 -460 1326 -460 1213 0'], ['MQQQQQQQQQQQQLQQQQQQLLLLLQQQQZMQQQQQQQQZ', '1678 260 1639 260 1611 246 1583 232 1567 210 1552 188 1552 164 1552 139 1562 121 1573 104 1590 94 1608 84 1629 84 1662 84 1684 104 1706 124 1706 158 1706 185 1686 206 1666 228 1631 228 1600 228 1576 210 1553 192 1553 164 1559 164 1559 186 1574 207 1589 227 1616 240 1642 253 1678 253 1713 253 1736 226 1758 199 1775 151 1791 104 1806 44 1928 -452 1862 -452 1862 -460 2061 -460 1940 12 1926 68 1899 113 1872 159 1836 192 1800 225 1760 243 1719 260 1678 260 2035 -589 1999 -589 1975 -614 1950 -639 1950 -675 1950 -711 1975 -735 1999 -760 2035 -760 2071 -760 2096 -735 2120 -711 2120 -675 2120 -639 2096 -614 2071 -589 2035 -589', '1568 260 1545 260 1522 252 1499 244 1485 228 1470 212 1470 189 1470 171 1477 158 1484 146 1496 140 1508 134 1522 134 1544 134 1559 147 1574 161 1574 183 1574 202 1561 217 1549 233 1524 233 1502 233 1487 220 1471 207 1471 189 1477 189 1477 208 1491 223 1504 237 1525 245 1546 253 1568 253 1603 253 1627 225 1651 197 1668 149 1684 102 1698 44 1820 -452 1751 -452 1751 -460 1904 -460 1783 12 1771 59 1751 103 1732 148 1705 183 1677 219 1643 239 1609 260 1568 260 1903 -639 1878 -639 1861 -657 1843 -675 1843 -700 1843 -725 1861 -742 1878 -760 1903 -760 1928 -760 1945 -742 1962 -725 1962 -700 1962 -675 1945 -657 1928 -639 1903 -639'], ['MQQQQQQQQQQQQZMQQQQQQQQQQQQQQQQZ', '2273 10 2191 10 2147 -31 2104 -72 2104 -147 2104 -209 2128 -267 2152 -325 2193 -371 2235 -416 2289 -443 2343 -470 2402 -470 2484 -470 2528 -427 2573 -385 2573 -310 2573 -248 2550 -191 2526 -133 2485 -88 2444 -43 2389 -16 2335 10 2273 10 2267 3 2287 3 2309 -18 2330 -39 2351 -74 2371 -109 2389 -152 2408 -195 2422 -242 2436 -288 2444 -331 2452 -374 2452 -407 2452 -433 2441 -448 2431 -462 2408 -462 2387 -462 2366 -441 2344 -420 2323 -385 2303 -350 2284 -307 2266 -264 2252 -218 2238 -172 2230 -129 2222 -86 2222 -52 2222 -27 2233 -12 2244 3 2267 3', '2113 10 2037 10 2001 -36 1964 -82 1964 -149 1964 -215 1986 -273 2008 -331 2045 -375 2083 -419 2131 -445 2179 -470 2232 -470 2308 -470 2344 -424 2381 -377 2381 -310 2381 -244 2359 -186 2337 -128 2300 -84 2262 -40 2214 -15 2166 10 2113 10 2104 3 2132 3 2158 -15 2184 -33 2207 -64 2231 -95 2250 -134 2270 -173 2284 -216 2299 -259 2307 -302 2315 -345 2315 -382 2315 -419 2297 -440 2279 -462 2240 -462 2213 -462 2187 -444 2161 -426 2137 -395 2114 -364 2094 -325 2075 -286 2060 -243 2046 -200 2038 -157 2030 -115 2030 -77 2030 -41 2048 -19 2066 3 2104 3'], ['MQQQLLLLLQQQQQQQLQQQQQZMQQQQLLLQQQQQQLQQQZ', '2728 10 2685 10 2661 -9 2638 -29 2633 -63 2629 -97 2640 -141 2718 -452 2653 -452 2653 -460 2854 -460 2772 -143 2762 -104 2758 -78 2753 -52 2758 -38 2763 -24 2780 -24 2796 -24 2821 -48 2846 -72 2873 -114 2900 -155 2924 -210 2949 -265 2965 -327 2971 -327 2960 -285 2942 -239 2924 -192 2901 -148 2877 -103 2849 -68 2821 -32 2791 -11 2760 10 2728 10 2994 10 2946 10 2924 -10 2901 -31 2901 -61 2901 -69 2903 -79 2904 -89 2906 -97 2998 -460 3132 -460 3019 -40 3018 -36 3018 -32 3017 -28 3017 -24 3017 -10 3030 -10 3047 -10 3066 -23 3085 -35 3107 -67 3130 -99 3156 -160 3163 -158 3139 -102 3115 -65 3091 -27 3062 -9 3033 10 2994 10', '2541 10 2493 10 2471 -11 2450 -31 2448 -66 2446 -100 2455 -141 2528 -452 2459 -452 2459 -460 2615 -460 2540 -152 2531 -113 2525 -80 2520 -47 2528 -27 2535 -6 2564 -6 2589 -6 2620 -34 2652 -62 2684 -109 2716 -155 2742 -212 2769 -269 2783 -327 2789 -327 2780 -288 2762 -243 2744 -198 2719 -153 2695 -108 2665 -71 2636 -34 2605 -12 2573 10 2541 10 2797 10 2758 10 2738 -10 2719 -30 2719 -52 2719 -58 2720 -68 2721 -77 2723 -85 2815 -460 2900 -460 2787 -38 2786 -33 2785 -29 2785 -24 2785 -20 2785 -1 2803 -1 2831 -1 2853 -17 2876 -32 2897 -66 2917 -100 2938 -155 2945 -153 2923 -95 2901 -59 2880 -23 2854 -7 2829 10 2797 10'], ['MLLLLLZMQQQQQQQQQQQQQQQLQQQQQQQZ', '3192 0 3307 -452 3227 -452 3227 -460 3434 -460 3322 0 3352 -149 3361 -187 3374 -230 3387 -273 3404 -316 3421 -358 3443 -393 3465 -427 3492 -448 3519 -469 3552 -469 3592 -469 3616 -447 3641 -424 3641 -388 3641 -354 3620 -331 3598 -307 3565 -307 3533 -307 3511 -328 3490 -349 3490 -381 3490 -412 3511 -432 3532 -452 3565 -452 3596 -452 3618 -435 3640 -418 3640 -388 3633 -388 3633 -421 3611 -442 3588 -462 3552 -462 3520 -462 3494 -441 3468 -420 3447 -386 3425 -352 3409 -310 3392 -269 3379 -227 3366 -185 3357 -149', '3004 0 3117 -452 3039 -452 3039 -460 3193 -460 3083 0 3117 -166 3126 -204 3139 -245 3151 -287 3168 -327 3185 -366 3205 -399 3226 -431 3252 -450 3277 -469 3307 -469 3340 -469 3359 -451 3377 -433 3377 -408 3377 -384 3364 -367 3351 -350 3327 -350 3303 -350 3288 -366 3274 -381 3274 -403 3274 -424 3287 -437 3301 -451 3326 -451 3347 -451 3362 -439 3376 -427 3376 -408 3369 -408 3369 -430 3353 -446 3337 -462 3307 -462 3278 -462 3253 -443 3229 -424 3208 -392 3188 -360 3172 -321 3156 -282 3143 -242 3131 -202 3122 -166']] },
  marhaba: { x: -472.16, y: 285.76, s: 0.08655, letters: [['MQQQLLLLLZ', '65 0 65 0 55 0 45 -1 35 -6 25 -11 25 -23 25 -769 165 -800 165 -140 245 -140 245 0', '65 0 65 0 55 0 45 -1 35 -6 25 -11 25 -23 25 -778 125 -800 125 -100 245 -100 245 0'], ['MQQQQQQQQZ', '308 208 284 208 267 191 250 174 250 150 250 126 267 109 284 92 308 92 332 92 349 109 366 126 366 150 366 174 349 191 332 208 308 208', '308 208 284 208 267 191 250 174 250 150 250 126 267 109 284 92 308 92 332 92 349 109 366 126 366 150 366 174 349 191 332 208 308 208'], ['MLLLZMLLLLLQQQZ', '325 0 325 -140 545 -140 545 0 205 0 205 -140 285 -140 285 -309 425 -340 425 -23 425 -11 415 -6 405 -1 395 0 385 0 385 0', '325 0 325 -100 545 -100 545 0 205 0 205 -100 325 -100 325 -278 425 -300 425 -23 425 -11 415 -6 405 -1 395 0 385 0 385 0'], ['MLLQQLQQQLLZ', '505 0 505 -140 653 -140 640 -153 628 -171 615 -190 601 -214 667 -342 704 -286 749 -240 794 -194 837 -167 880 -140 911 -140 1185 -140 1125 0', '505 0 505 -100 698 -100 677 -112 655 -138 632 -164 620 -183 676 -290 711 -235 755 -192 798 -149 846 -124 893 -100 941 -100 1185 -100 1125 0'], ['MLLLZMQQQQLLLQQQQQZ', '1384 0 1384 -140 1530 -140 1530 0 1125 150 1169 162 1198 159 1226 156 1242 142 1258 128 1264 107 1270 85 1270 60 1270 -309 1410 -340 1410 60 1410 113 1388 147 1365 180 1329 196 1293 211 1254 210 1214 209 1180 194 1145 178 1125 150', '1384 0 1384 -100 1530 -100 1530 0 1125 150 1182 165 1219 163 1255 161 1275 147 1295 133 1303 112 1310 91 1310 70 1310 -278 1410 -300 1410 60 1410 113 1388 147 1365 180 1329 196 1293 211 1254 210 1214 209 1180 194 1145 178 1125 150'], ['MLLLZMQQQQQQQQQQQQZMQQQQQQQQZ', '1490 0 1490 -140 1690 -140 1737 0 1734 0 1688 0 1649 -23 1610 -46 1587 -85 1563 -124 1563 -170 1563 -217 1587 -255 1610 -294 1649 -317 1688 -340 1735 -340 1781 -340 1819 -317 1857 -294 1880 -255 1903 -217 1903 -170 1903 -123 1880 -84 1857 -46 1819 -23 1781 0 1734 0 1734 -140 1747 -140 1755 -148 1763 -157 1763 -170 1763 -183 1755 -191 1747 -200 1734 -200 1721 -200 1712 -191 1703 -183 1703 -170 1703 -157 1712 -148 1721 -140 1734 -140', '1490 0 1490 -100 1690 -100 1755 0 1754 0 1713 0 1679 -20 1645 -40 1625 -74 1604 -109 1604 -150 1604 -192 1625 -226 1645 -260 1679 -280 1713 -300 1754 -300 1795 -300 1829 -280 1863 -260 1883 -226 1903 -192 1903 -150 1903 -109 1883 -74 1863 -40 1829 -20 1795 0 1754 0 1754 -100 1775 -100 1790 -114 1804 -129 1804 -150 1804 -171 1790 -185 1775 -200 1754 -200 1733 -200 1719 -185 1704 -171 1704 -150 1704 -129 1719 -114 1733 -100 1754 -100']] },
  ola: { x: -283.48, y: 301.39, s: 0.07518, letters: [['MQQQQQQQQQZMQQQQQQQQQQQQQQQQQZMQQQQQQQQQQQQQZMQQQQQQQQQQQQQZMQQQQQQQQQQQQQQQQQZMQQQQQQQQQQQQQZMQQQQQQQQQQQQQQQQQZMQQQQQQQQQQQQQQQQQZ', '330 -541 330 -541 302 -513 273 -484 273 -404 273 -324 330 -268 387 -211 467 -211 547 -211 604 -268 660 -324 660 -404 660 -484 604 -541 547 -598 467 -598 387 -598 330 -541 256 -316 256 -316 247 -337 238 -358 238 -404 238 -451 256 -493 274 -535 305 -566 336 -597 378 -615 420 -633 467 -633 513 -633 555 -615 598 -597 628 -566 659 -535 677 -493 695 -451 695 -404 695 -358 677 -316 659 -273 628 -243 598 -212 555 -194 513 -176 467 -176 420 -176 378 -194 336 -212 305 -243 274 -273 256 -316 239 -537 239 -537 221 -506 203 -476 203 -404 203 -333 239 -272 274 -211 334 -176 395 -141 467 -141 539 -141 599 -176 660 -211 695 -272 730 -333 730 -404 730 -476 695 -537 660 -597 599 -633 539 -668 467 -668 395 -668 334 -633 274 -597 239 -537 208 -254 208 -254 188 -289 168 -323 168 -404 168 -485 208 -554 248 -623 317 -663 386 -703 467 -703 548 -703 617 -663 686 -623 726 -554 766 -485 766 -404 766 -323 726 -254 686 -186 617 -146 548 -105 467 -105 386 -105 317 -146 248 -186 208 -254 159 -534 159 -534 146 -503 133 -472 133 -404 133 -336 159 -274 186 -212 230 -168 275 -123 337 -97 399 -70 467 -70 535 -70 597 -97 659 -123 703 -168 748 -212 774 -274 801 -336 801 -404 801 -472 774 -534 748 -596 703 -641 659 -686 597 -712 535 -738 467 -738 399 -738 337 -712 275 -686 230 -641 186 -596 159 -534 147 -219 147 -219 122 -262 98 -304 98 -404 98 -504 147 -589 197 -674 282 -724 367 -773 467 -773 567 -773 652 -724 737 -674 786 -589 836 -504 836 -404 836 -304 786 -219 737 -134 652 -85 567 -35 467 -35 367 -35 282 -85 197 -134 147 -219 94 -561 94 -561 78 -524 63 -486 63 -404 63 -322 94 -247 126 -172 181 -118 235 -64 310 -32 385 0 467 0 549 0 624 -32 699 -64 753 -118 807 -172 839 -247 871 -322 871 -404 871 -486 839 -561 807 -636 753 -690 699 -745 624 -777 549 -809 467 -809 385 -809 310 -777 235 -745 181 -690 126 -636 94 -561 62 -234 62 -234 45 -274 27 -315 27 -404 27 -494 62 -575 97 -656 156 -715 215 -774 296 -809 377 -844 467 -844 556 -844 637 -809 719 -774 778 -715 836 -656 871 -575 906 -494 906 -404 906 -315 871 -234 836 -152 778 -94 719 -35 637 0 556 35 467 35 377 35 296 0 215 -35 156 -94 97 -152 62 -234'], ['MLLLZMLLLLLLLLLLLLLZMLLLZMLLLZ', '979 -809 1014 -809 1014 0 979 0 1190 -809 1225 -809 1225 -176 1506 -176 1506 -141 1225 -141 1225 -105 1506 -105 1506 -70 1225 -70 1225 -35 1506 -35 1506 0 1190 0 1120 -809 1155 -809 1155 0 1120 0 1049 -809 1084 -809 1084 0 1049 0'], ['MLLLZMLLLZMLLLZMLLLZMLLLZMLLLLLLZMLLLZMLLLZMLLLZMLLLZMLLLZMLLLZ', '1951 -944 1923 -970 2249 -1129 2277 -1104 2007 -894 1979 -919 2304 -1078 2333 -1052 1933 -237 1947 -272 2067 -272 2082 -237 1906 -167 1919 -202 2095 -202 2110 -167 1878 -97 1892 -132 2123 -132 2137 -97 1593 0 1555 0 1875 -809 1913 -809 2232 0 2194 0 1894 -761 1898 -678 1918 -633 1668 0 1630 0 1937 -585 1956 -537 1744 0 1706 0 1974 -488 1993 -439 1819 0 1782 0 2459 0 2421 0 2102 -809 2139 -809 2063 -809 2383 0 2346 0 2026 -809 1988 -809 2308 0 2270 0 1950 -809']] },
  nihao: { x: -25.35, y: -161.75, s: 0.18239, letters: [['MQQQQQQQQQQQQQLLQQQQZMQQQQQQQQQQQQQQZMQQLLQQQQQLLQQQQQQQQQQQQZMQQQQQQQQQQQQQQQQQZMQQQQQQQQLLQQQQQQQQQQQQQZMQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQZMQQQQQQQQQLQQQQQQQQZ', '752 -254 754 -259 787 -258 819 -257 834 -251 852 -246 875 -235 897 -225 899 -225 904 -225 911 -217 918 -209 918 -204 918 -199 924 -192 931 -184 935 -164 938 -144 934 -133 930 -117 917 -106 904 -95 889 -93 879 -92 874 -93 868 -95 860 -105 830 -136 794 -175 774 -197 758 -211 747 -221 746 -225 744 -230 746 -238 750 -251 752 -254 373 -185 383 -215 388 -221 392 -228 407 -258 421 -288 434 -310 447 -332 452 -332 464 -332 470 -295 475 -258 466 -239 460 -228 458 -191 455 -155 452 -141 449 -129 431 -108 413 -87 405 -87 395 -87 384 -100 373 -114 368 -133 365 -149 366 -157 366 -165 373 -185 594 -400 598 -416 609 -413 619 -411 638 -390 662 -367 658 -330 656 -291 657 -260 660 -156 656 -80 652 -5 644 4 640 9 640 16 640 30 592 61 573 73 557 54 540 35 540 32 540 29 531 27 521 24 509 3 496 -18 486 -23 476 -29 476 -35 476 -41 472 -41 467 -41 469 -46 470 -51 500 -51 560 -52 570 -73 583 -102 587 -132 590 -163 590 -260 591 -387 594 -400 286 -433 296 -443 304 -438 311 -434 315 -417 319 -395 322 -390 329 -378 322 -334 312 -282 311 -189 309 -97 316 -73 322 -57 322 -35 322 -20 320 -14 317 -8 308 0 276 28 249 -26 239 -44 240 -61 241 -78 252 -150 257 -175 257 -229 257 -283 262 -303 267 -324 263 -348 258 -373 264 -390 274 -420 286 -433 652 -577 678 -580 737 -580 796 -581 800 -577 804 -574 824 -569 843 -564 847 -558 862 -543 862 -516 862 -496 840 -479 817 -462 734 -418 709 -405 691 -403 673 -400 673 -416 673 -426 679 -441 685 -457 691 -461 696 -465 711 -489 725 -513 727 -519 729 -526 727 -528 724 -530 714 -532 693 -534 652 -528 611 -523 585 -515 533 -498 531 -513 531 -519 534 -529 537 -541 544 -545 551 -549 582 -559 624 -573 652 -577 338 -721 343 -726 346 -725 348 -724 358 -713 370 -697 398 -683 425 -670 434 -655 441 -643 441 -639 441 -635 437 -626 430 -614 410 -600 383 -579 350 -543 317 -507 302 -482 297 -475 263 -424 229 -374 227 -369 223 -359 173 -305 116 -243 100 -228 84 -213 75 -213 63 -213 63 -215 63 -221 80 -251 96 -282 106 -296 123 -319 123 -324 123 -329 127 -329 130 -329 151 -358 171 -387 174 -395 177 -399 189 -415 201 -431 201 -437 201 -443 207 -447 212 -450 245 -517 278 -584 278 -591 278 -598 281 -600 283 -603 294 -628 304 -653 304 -658 304 -663 310 -668 316 -673 324 -693 331 -713 338 -721 512 -667 515 -678 532 -714 549 -750 549 -755 549 -761 560 -770 571 -780 578 -780 585 -780 617 -751 648 -722 652 -711 659 -693 641 -672 619 -648 601 -622 592 -608 563 -579 504 -516 439 -443 412 -419 384 -395 370 -398 366 -398 366 -400 366 -403 370 -410 376 -420 379 -427 382 -434 394 -450 453 -537 476 -584 508 -652 512 -667'], ['MQQQQQQQQQQQQLLQQQQQQLLQQQQQQLQQQQQQQQQQQQQQQQQQQQQLQQQQQQQQQQQQQQQQQQQQQQLLQZMQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQZMQQQQQQQQQQQQQZ', '1643 -689 1654 -691 1692 -688 1729 -685 1740 -680 1785 -662 1785 -643 1785 -634 1775 -620 1765 -607 1757 -607 1754 -607 1737 -596 1719 -585 1713 -579 1711 -578 1691 -568 1657 -551 1657 -543 1657 -541 1679 -517 1701 -493 1704 -483 1706 -473 1712 -462 1718 -450 1822 -452 1919 -456 1937 -451 1955 -447 1957 -424 1959 -403 1951 -391 1944 -381 1933 -376 1921 -371 1914 -375 1904 -380 1794 -379 1740 -379 1743 -345 1746 -295 1745 -231 1743 -168 1738 -162 1733 -157 1733 -145 1732 -133 1727 -125 1721 -118 1721 -110 1721 -102 1710 -82 1690 -47 1684 -33 1674 -25 1664 -18 1645 -7 1621 5 1603 5 1589 5 1585 3 1581 0 1575 -12 1565 -29 1565 -34 1565 -39 1561 -39 1557 -39 1554 -52 1551 -65 1544 -66 1537 -68 1515 -89 1497 -110 1502 -111 1512 -111 1535 -103 1558 -95 1580 -93 1596 -91 1601 -93 1606 -95 1618 -108 1635 -127 1645 -146 1654 -165 1663 -200 1670 -221 1670 -287 1670 -354 1663 -369 1658 -383 1655 -383 1651 -383 1635 -379 1581 -368 1506 -352 1489 -334 1479 -323 1473 -323 1451 -323 1425 -346 1411 -359 1408 -359 1405 -359 1405 -368 1405 -378 1408 -381 1415 -392 1482 -411 1549 -431 1608 -439 1641 -445 1641 -448 1641 -452 1633 -469 1624 -486 1617 -497 1604 -516 1605 -533 1605 -542 1617 -545 1634 -548 1644 -587 1648 -605 1660 -628 1665 -640 1664 -643 1662 -647 1651 -647 1637 -647 1593 -636 1548 -626 1537 -620 1526 -615 1517 -615 1512 -615 1511 -618 1509 -621 1509 -632 1509 -649 1532 -658 1565 -669 1643 -689 1262 -583 1265 -593 1274 -615 1282 -637 1285 -649 1288 -661 1297 -686 1306 -712 1307 -712 1308 -712 1328 -692 1362 -660 1350 -636 1340 -619 1327 -573 1320 -550 1315 -543 1312 -540 1310 -530 1308 -521 1308 -514 1307 -508 1309 -507 1317 -507 1330 -512 1342 -518 1346 -524 1353 -539 1365 -526 1370 -519 1393 -518 1415 -517 1422 -506 1428 -499 1428 -495 1428 -492 1423 -485 1405 -449 1397 -423 1392 -405 1387 -392 1381 -380 1381 -370 1381 -355 1342 -276 1336 -264 1338 -260 1339 -256 1367 -226 1395 -197 1410 -178 1424 -159 1441 -147 1451 -139 1454 -134 1457 -129 1457 -119 1457 -101 1451 -93 1445 -85 1445 -81 1445 -74 1434 -58 1422 -43 1418 -43 1409 -43 1389 -56 1368 -70 1365 -76 1362 -86 1358 -89 1353 -92 1353 -100 1353 -115 1344 -138 1334 -161 1319 -181 1306 -199 1301 -203 1296 -207 1288 -206 1274 -203 1185 -143 1111 -95 1103 -108 1100 -112 1116 -124 1135 -140 1195 -204 1246 -258 1243 -268 1241 -273 1219 -288 1186 -311 1191 -334 1194 -342 1190 -351 1185 -361 1188 -369 1193 -380 1197 -392 1201 -405 1199 -407 1197 -410 1175 -402 1152 -395 1127 -383 1098 -369 1086 -369 1074 -370 1057 -388 1038 -405 1043 -414 1047 -424 1083 -443 1117 -460 1219 -487 1231 -490 1235 -494 1238 -498 1242 -513 1259 -565 1262 -583 1325 -438 1325 -439 1321 -438 1316 -438 1309 -437 1301 -436 1293 -433 1281 -431 1276 -426 1271 -421 1262 -403 1248 -377 1245 -373 1240 -369 1241 -360 1242 -351 1247 -349 1253 -346 1253 -341 1253 -336 1267 -327 1280 -319 1283 -323 1286 -327 1296 -354 1325 -434 1325 -438']] },
  annyeong: { x: -76.35, y: 285.11, s: 0.24882, letters: [['MQQLQQQQLLQQQQQQQQQQLQQZMQQQLQQQQQQQQQQQQZMQQQQQQQQZMQQQQQQQLQQQQLQQQZ', '619 -198 576 -198 548 -224 519 -250 519 -288 519 -701 519 -742 546 -767 573 -793 619 -793 664 -793 690 -767 716 -741 716 -699 716 -543 730 -537 737 -568 755 -585 772 -603 802 -603 833 -603 854 -579 874 -556 874 -515 874 -473 852 -450 830 -427 802 -427 778 -427 762 -439 746 -452 737 -470 731 -481 724 -478 716 -476 716 -462 716 -288 716 -250 689 -224 662 -198 619 -198 20 -420 15 -462 27 -490 38 -519 57 -535 75 -551 92 -555 83 -578 64 -580 43 -599 21 -619 21 -662 21 -715 73 -747 124 -779 230 -779 303 -779 358 -754 413 -729 445 -674 476 -620 476 -531 476 -398 412 -337 348 -276 233 -276 178 -276 132 -291 85 -306 56 -338 26 -370 20 -420 112 -536 112 -512 134 -501 155 -491 213 -491 273 -491 296 -501 319 -511 319 -536 319 -559 296 -570 273 -581 213 -581 155 -581 134 -570 112 -560 112 -536 86 -97 85 -114 86 -123 86 -133 87 -160 94 -250 182 -250 226 -250 250 -230 273 -210 273 -177 273 -161 281 -150 289 -140 323 -140 620 -140 669 -140 696 -114 723 -89 723 -37 723 12 696 39 669 66 620 66 273 66 212 66 171 52 130 37 109 2 88 -34 86 -97'], ['MQQQQQQQQLQQQQQQQQQQLQQZMQQQQQQQQQQQQLQQQLQQZMQQQQQQQQQQQQQQZMQQQQQQQQQQZ', '1544 -300 1507 -300 1481 -319 1455 -339 1447 -369 1434 -365 1416 -365 1381 -365 1359 -389 1337 -413 1337 -448 1337 -487 1358 -511 1379 -536 1410 -536 1431 -536 1444 -530 1444 -561 1429 -556 1416 -556 1381 -556 1359 -580 1337 -604 1337 -640 1337 -678 1358 -702 1379 -727 1410 -727 1431 -727 1446 -722 1453 -754 1479 -773 1504 -793 1544 -793 1589 -793 1615 -767 1641 -741 1641 -699 1641 -390 1641 -351 1614 -325 1587 -300 1544 -300 920 -461 916 -523 917 -574 918 -626 922 -680 927 -733 955 -757 982 -782 1023 -782 1060 -782 1084 -760 1107 -738 1107 -699 1107 -675 1099 -658 1090 -641 1079 -628 1068 -615 1060 -603 1051 -591 1051 -577 1051 -549 1068 -541 1084 -534 1115 -534 1189 -534 1245 -534 1281 -509 1317 -484 1317 -426 1317 -318 1191 -318 1110 -318 1022 -318 974 -350 925 -383 920 -461 1011 -110 1011 -151 1024 -185 1036 -219 1069 -244 1102 -269 1162 -282 1222 -296 1316 -296 1408 -296 1467 -282 1526 -269 1560 -244 1593 -219 1606 -185 1619 -151 1619 -110 1619 -59 1592 -16 1565 26 1499 51 1433 76 1316 76 1199 76 1133 51 1066 26 1039 -16 1011 -59 1011 -110 1180 -185 1180 -175 1190 -168 1200 -162 1228 -159 1255 -156 1308 -156 1387 -156 1415 -162 1443 -169 1443 -185 1443 -202 1415 -208 1387 -214 1308 -214 1255 -214 1228 -211 1200 -208 1190 -202 1180 -196 1180 -185']] },
  konni: { x: 350.03, y: -211.17, s: 0.1279, cells: '186 -725 247 -725 309 -725 371 -725 433 -725 495 -725 557 -725 619 -725 680 -725 742 -725 186 -292 124 -230 124 -169 186 -107 247 -107 804 -107 309 -45 371 -45 433 -45 495 -45 557 -45 619 -45 680 -45 742 -45 371 151 371 213 371 275 309 337 309 398 247 460 247 522 186 584 371 584 433 584 866 584 186 646 309 646 495 646 866 646 186 708 247 708 495 708 866 708 124 770 186 770 495 770 804 770 124 831 495 831 804 831 62 893 495 893 742 893 62 955 557 955 619 955 680 955 186 1213 186 1275 186 1337 371 1337 433 1337 495 1337 557 1337 619 1337 680 1337 742 1337 804 1337 124 1398 124 1460 124 1522 124 1584 124 1646 124 1708 124 1770 371 1770 124 1831 371 1831 124 1893 433 1893 124 1955 495 1955 557 1955 619 1955 680 1955 742 1955 804 1955 433 2151 433 2213 371 2275 124 2337 186 2337 247 2337 309 2337 371 2337 433 2337 495 2337 557 2337 619 2337 680 2337 742 2337 309 2398 309 2460 247 2522 247 2584 371 2584 433 2584 495 2584 557 2584 619 2584 680 2584 186 2646 247 2646 309 2646 742 2646 186 2708 804 2708 804 2770 804 2831 680 2893 742 2893 247 2955 309 2955 371 2955 433 2955 495 2955 557 2955 619 2955 155 3213 650 3213 155 3275 650 3275 93 3337 650 3337 93 3398 278 3398 340 3398 402 3398 464 3398 526 3398 588 3398 650 3398 711 3398 773 3398 835 3398 93 3460 650 3460 93 3522 650 3522 93 3584 650 3584 93 3646 650 3646 93 3708 650 3708 93 3770 340 3770 402 3770 464 3770 526 3770 588 3770 650 3770 93 3831 278 3831 650 3831 711 3831 93 3893 278 3893 650 3893 773 3893 93 3955 340 3955 402 3955 464 3955 526 3955 588 3955 835 3955' },
};
