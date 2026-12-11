// vicino-pulse.js — Vicino's Pulse chapter: the product, built from the
// design system, and the rules found in it (css/vicino-pulse.css).
//
// Pulse stands in the page as a working copy of itself. All eight of its
// pages open from the sidebar (or, in a narrow window, from the strip under
// its bar), and each page's tabs, filters and dark action do what they say:
// Home's four views, Calendar's week and month and its drafts scheduled into
// the free day, Signal's report and trends, Analytics over three ranges,
// Campaigns and the Vault filtered, a Vault picture sent to a draft, and the
// Approve queue worked through to empty and started over. What one page does
// shows on the others: the reply approved clears Home's decision and
// Signal's flag, and every count follows.
//
// Each place in the app where one of the nine rules is used names the token
// it uses, as data-r-<rule>; a rule pressed veils the window but for those
// places on the page that is open, selects each where it stands, as the
// board in 02 was read, and labels it with that token. It stays pressed as
// the reader moves about the app, and is read again on each page they open;
// pressed again, or a click outside the app and the rules, or Escape, and
// the window is whole. Wash is the one rule that is not a part but the
// ground under them, so it is shown the other way about: the surfaces are
// veiled and the ground left clear.

const root = document.querySelector('[data-pulse]');
if (root) pulse(root);

function pulse(root) {
  const win = root.querySelector('.cs-pulse-win');
  const app = root.querySelector('.cs-pulse-app');
  const main = root.querySelector('.cs-pulse-main');
  const view = root.querySelector('.cs-pulse-view');
  const dock = root.querySelector('.cs-pulse-dock');
  const marks = root.querySelector('.cs-pulse-marks');
  const boxes = root.querySelector('.cs-pulse-boxes');
  const veils = [...marks.querySelectorAll('.cs-pulse-veil')];
  const chips = [...root.querySelectorAll('.cs-pulse-rule')];
  const say = root.querySelector('.cs-pulse-say');
  const note = root.querySelector('.cs-pulse-toast');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const SVG = 'http://www.w3.org/2000/svg';
  const INK = '--ink-800 #1d1d1f';
  const CYAN = '--cyan-500 #49e0f5';

  // what each rule means, as 2.1 says it
  const RULES = {
    wash: ['Wash', 'the ground under every page'],
    ink: ['Ink', 'one dark action to a surface'],
    cyan: ['Cyan', 'focus and ready, never a fill'],
    ice: ['Ice', 'teal on ice means ready'],
    text: ['Greys', 'tone before a border'],
    radius: ['Radii', 'never the same twice in a stack'],
    face: ['Face', 'one face for every word'],
    depth: ['Depth', 'shadow follows height'],
    run: ['States', 'a run’s states, one ladder'],
  };
  const IDLE = say.textContent;

  // ======================================================================
  // the app
  // ======================================================================
  const pages = new Map([...app.querySelectorAll('[data-page]')].map((p) => [p.dataset.page, p]));
  const NAMES = { home: 'Home', strategy: 'Strategy', calendar: 'Calendar', signal: 'Signal', analytics: 'Analytics', campaigns: 'Campaigns', vault: 'Vault', approve: 'the Approve queue' };
  const navs = [...app.querySelectorAll('.cs-pulse-nav [data-go], .cs-pulse-strip [data-go]')];
  const strip = app.querySelector('.cs-pulse-strip');
  let page = 'home';

  // a part that has just come into view is faded up once, and let be
  const enter = (el, cls = 'is-entering') => {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    clearTimeout(el._enter);
    el._enter = setTimeout(() => el.classList.remove(cls), 1100);
  };
  // once the reader has moved about, Home is never shown in again
  const settle = () => root.classList.add('is-settled');

  function go(name, pick) {
    if (!pages.has(name)) return;
    settle();
    if (name !== page) {
      pages.get(page).hidden = true;
      const next = pages.get(name);
      next.hidden = false;
      enter(next);
      page = name;
      view.scrollTop = 0;
      for (const b of navs) {
        const here = b.dataset.go === name;
        if (here) {
          b.setAttribute('aria-current', 'page');
          b.setAttribute('data-r-ink', INK);
        } else {
          b.removeAttribute('aria-current');
          b.removeAttribute('data-r-ink');
        }
      }
      // (in the strip, the page opened is kept in sight, without the page
      // round the window moving)
      const lit = strip?.querySelector('[aria-current]');
      if (lit && strip.scrollWidth > strip.clientWidth) {
        strip.scrollTo({ left: lit.offsetLeft - (strip.clientWidth - lit.offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' });
      }
    }
    if (pick === 'reply') ask('reply');
    if (pick === 'trends') tab(app.querySelector('[data-tabs="sig"] [data-tab="trends"]'));
    changed();
  }

  // ---- tabs ----
  // A tab shows its panel; Analytics' tabs are a range, and Campaigns' and
  // the Vault's are filters, so theirs change what is in the one panel.
  function tab(t) {
    if (!t) return;
    const list = t.closest('[data-tabs]');
    const group = list.dataset.tabs;
    const key = t.dataset.tab;
    for (const b of list.children) {
      const on = b === t;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    }
    if (group === 'range') range(Number(key));
    else if (group === 'camp' || group === 'vault') filter(group, key);
    else {
      for (const p of app.querySelectorAll(`[data-panel^="${group}:"]`)) {
        const on = p.dataset.panel === `${group}:${key}`;
        if (p.hidden === on) {
          p.hidden = !on;
          if (on) enter(p);
        }
      }
    }
    settle();
    changed();
  }
  function filter(group, key) {
    const scope = app.querySelector(`[data-filter-scope="${group}"]`);
    for (const el of scope.children) {
      const show = key === 'all' || el.dataset.kind === key;
      if (el.hidden === show) {
        el.hidden = !show;
        if (show) enter(el);
      }
    }
  }
  // Analytics over a week, a month or a quarter: every number, bar and line
  // holds its three readings, and takes the one asked for
  function range(i) {
    const scope = pages.get('analytics');
    const pick = (s) => s.split('|')[i];
    for (const el of scope.querySelectorAll('[data-range-v]')) el.textContent = pick(el.dataset.rangeV);
    for (const el of scope.querySelectorAll('[data-range-d]')) {
      const d = pick(el.dataset.rangeD);
      el.firstChild.textContent = d;
      el.classList.toggle('is-down', d.startsWith('−') && el.dataset.rangeK !== 'good');
    }
    for (const el of scope.querySelectorAll('[data-range-w]')) el.style.setProperty('--v', pick(el.dataset.rangeW));
    for (const el of scope.querySelectorAll('[data-range-p]')) el.setAttribute('d', pick(el.dataset.rangeP));
    for (const sp of scope.querySelectorAll('.cs-pulse-spark')) {
      sp.classList.remove('is-again');
      void sp.getBoundingClientRect();
      sp.classList.add('is-again');
    }
  }

  // ---- a word from the app ----
  let noteT = 0;
  function toast(text) {
    note.textContent = text;
    note.classList.remove('is-on');
    void note.offsetWidth;
    note.classList.add('is-on');
    clearTimeout(noteT);
    noteT = setTimeout(() => note.classList.remove('is-on'), 2600);
  }

  // ---- Calendar: a draft set into the week ----
  const cal = pages.get('calendar');
  const tray = cal.querySelector('.cs-pulse-draftrow');
  const calCount = app.querySelector('.cs-pulse-nav [data-go="calendar"] em');
  // a post and a draft are made from the ones already there, without their
  // rule marks, so a new one is drawn exactly as its neighbours are
  const bare = (el) => {
    const c = el.cloneNode(true);
    for (const n of [c, ...c.querySelectorAll('*')]) {
      for (const a of [...n.attributes]) if (a.name.startsWith('data-r-')) n.removeAttribute(a.name);
    }
    return c;
  };
  const postMould = bare(cal.querySelector('.cs-pulse-day:nth-child(4) .cs-pulse-post'));
  const queuedPill = cal.querySelector('.cs-pulse-day:nth-child(6) .cs-pulse-pill').cloneNode(true);
  const draftMould = bare(tray.firstElementChild);
  function drafts() {
    const n = tray.children.length;
    cal.querySelector('[data-pulse-drafts]').textContent = n ? `${n} draft${n > 1 ? 's' : ''}` : 'None left';
  }
  function schedule(which) {
    const d = which === 'next' ? tray.querySelector('[data-draft]') : tray.querySelector(`[data-draft="${which}"]`);
    if (!d) return toast('Every draft is on the calendar');
    const title = d.dataset.title;
    const slot = cal.querySelector('[data-pulse-slot]');
    if (slot) {
      const post = postMould.cloneNode(true);
      const img = post.querySelector('img');
      img.src = d.dataset.img;
      img.loading = 'eager';
      post.querySelector('small').lastChild.textContent = '8:00 PM';
      post.querySelector('b').textContent = title;
      post.querySelector('.cs-pulse-pill').replaceWith(queuedPill.cloneNode(true));
      slot.replaceWith(post);
      enter(post, 'is-landing');
      // and into the month, on today
      const cell = cal.querySelector('.cs-pulse-cell.is-today');
      if (cell && !cell.querySelector('img')) {
        const m = document.createElement('img');
        m.src = d.dataset.img;
        m.alt = '';
        cell.append(m);
      }
      calCount.textContent = String(Number(calCount.textContent) + 1);
      toast(`“${title}” is set for tonight, 8:00 PM`);
    } else {
      toast(`“${title}” is set for Monday, 7:00 PM`);
    }
    d.remove();
    drafts();
    changed();
  }

  // ---- Vault: a picture picked, and sent to a draft ----
  const vault = pages.get('vault');
  function choose(a) {
    for (const t of vault.querySelectorAll('.cs-pulse-asset')) {
      const on = t === a;
      t.setAttribute('aria-pressed', String(on));
      t.querySelector('.cs-pulse-asset-pic').toggleAttribute('data-r-cyan', on);
      if (on) t.querySelector('.cs-pulse-asset-pic').setAttribute('data-r-cyan', CYAN);
    }
    changed();
  }
  function use() {
    const a = vault.querySelector('.cs-pulse-asset[aria-pressed="true"]');
    if (!a) return toast('Pick something in the Vault first');
    if (a.dataset.kind === 'brand') return toast('Pick a picture or a clip to post');
    const name = a.querySelector('b').textContent;
    const src = a.querySelector('img').getAttribute('src');
    if (![...tray.children].some((d) => d.dataset.title === name)) {
      const d = draftMould.cloneNode(true);
      const key = `v${tray.children.length}${Date.now() % 1000}`;
      d.dataset.draft = key;
      d.dataset.img = src;
      d.dataset.title = name;
      const img = d.querySelector('img');
      img.src = src;
      img.loading = 'eager';
      d.querySelector('b').textContent = name;
      d.querySelector('small').textContent = a.dataset.kind === 'clip' ? 'Reels · draft' : 'Instagram · draft';
      d.querySelector('[data-schedule]').dataset.schedule = key;
      tray.prepend(d);
      drafts();
      enter(d, 'is-landing');
    }
    go('calendar');
    tab(cal.querySelector('[data-tabs="cal"] [data-tab="week"]'));
    toast(`“${name}” is in a draft, ready to schedule`);
  }

  // ---- the Approve queue ----
  const queue = pages.get('approve');
  const rows = [...queue.querySelectorAll('[data-ask]')];
  const done = new Set();
  const pills = new Map(rows.map((r) => [r.dataset.ask, r.querySelector('.cs-pulse-pill').outerHTML]));
  const WORDS = ['Nothing', 'One', 'Two', 'Three'];
  const lede = app.querySelector('[data-pulse-lede]');
  const LEDE = lede.textContent;
  const due = app.querySelector('[data-pulse-due]');
  const replyPill = pages.get('signal').querySelector('.cs-pulse-sig.is-due .cs-pulse-pill');
  const sigCount = app.querySelector('.cs-pulse-nav [data-go="signal"] em');

  function ask(key) {
    if (done.has(key)) key = rows.find((r) => !done.has(r.dataset.ask))?.dataset.ask ?? 'clear';
    for (const r of rows) {
      const on = r.dataset.ask === key;
      r.setAttribute('aria-pressed', String(on));
      if (on) r.setAttribute('data-r-cyan', CYAN);
      else r.removeAttribute('data-r-cyan');
    }
    for (const pv of queue.querySelectorAll('[data-pv]')) {
      const on = pv.dataset.pv === key;
      if (pv.hidden === on) {
        pv.hidden = !on;
        if (on) enter(pv);
      }
    }
    changed();
  }
  function counts() {
    const n = rows.length - done.size;
    queue.querySelector('[data-pulse-asks]').textContent = n
      ? `${WORDS[n]} wait${n > 1 ? '' : 's'} on your sign-off before ${n > 1 ? 'they go' : 'it goes'} out.`
      : 'All clear: everything due today is on its way.';
    const left = queue.querySelector('[data-pulse-left]');
    left.textContent = n ? `${n} waiting` : 'All clear';
    left.classList.toggle('is-ready', !n);
    const em = app.querySelector('[data-pulse-count]');
    em.textContent = String(n);
    em.hidden = !n;
    const replied = done.has('reply');
    due.textContent = replied ? '0' : '1';
    due.parentElement.classList.toggle('is-due', !replied);
    lede.textContent = replied ? 'The launch wave is live, and today’s reply is out.' : LEDE;
    replyPill.lastChild.textContent = replied ? 'Reply sent' : 'Reply drafted';
    // (once the reply is out, the action that led to it opens the queue)
    for (const b of app.querySelectorAll('[data-pulse-review]')) b.firstChild.textContent = replied ? 'Open the queue' : 'Review the reply';
    sigCount.textContent = replied ? '1' : '2';
  }
  function approve(key) {
    const r = rows.find((x) => x.dataset.ask === key);
    if (!r || done.has(key)) return;
    done.add(key);
    r.classList.add('is-done');
    const p = r.querySelector('.cs-pulse-pill');
    p.className = 'cs-pulse-pill is-ready';
    p.setAttribute('data-r-run', '--state-ready #0d7685');
    p.textContent = 'Approved';
    enter(p, 'is-landing');
    counts();
    toast(`Approved: ${r.querySelector('b').textContent}`);
    const i = rows.indexOf(r);
    const next = [...rows.slice(i + 1), ...rows.slice(0, i)].find((x) => !done.has(x.dataset.ask));
    ask(next ? next.dataset.ask : 'clear');
  }
  function reset() {
    done.clear();
    for (const r of rows) {
      r.classList.remove('is-done');
      r.querySelector('.cs-pulse-pill').outerHTML = pills.get(r.dataset.ask);
    }
    counts();
    ask('reply');
  }

  // ---- one listener for every control in the app ----
  app.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || !app.contains(t)) return;
    if (t.getAttribute('role') === 'tab') return tab(t);
    if (t.dataset.schedule) return schedule(t.dataset.schedule);
    if (t.dataset.approve) return approve(t.dataset.approve);
    if (t.hasAttribute('data-reset')) return reset();
    if (t.hasAttribute('data-use')) return use();
    if (t.dataset.ask) return ask(t.dataset.ask);
    if (t.classList.contains('cs-pulse-asset')) return choose(t);
    if (t.dataset.say) toast(t.dataset.say);
    if (t.dataset.go) go(t.dataset.go, t.dataset.pick);
  });
  // the tabs move with the arrow keys, as tabs do
  app.addEventListener('keydown', (e) => {
    const t = e.target.closest?.('[role="tab"]');
    if (!t || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const all = [...t.parentElement.children];
    const i = all.indexOf(t);
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length;
    e.preventDefault();
    all[j].focus();
    tab(all[j]);
  });
  for (const list of app.querySelectorAll('[data-tabs]')) {
    for (const b of list.children) b.tabIndex = b.getAttribute('aria-selected') === 'true' ? 0 : -1;
  }
  for (const p of app.querySelectorAll('[data-panel]')) {
    const [g, k] = p.dataset.panel.split(':');
    const b = app.querySelector(`[data-tabs="${g}"] [data-tab="${k}"]`);
    if (b) p.setAttribute('aria-label', b.textContent);
  }

  // ======================================================================
  // the rules, found in it
  // ======================================================================
  let on = null;
  let face = 0;

  // ---- where a rule stands ----
  // A place counts only if it can be seen: drawn (on the page open, not
  // folded away in a narrow window), inside the window, not scrolled out
  // of the view, and not under the dock or the fade the page runs on into.
  const frame = () => {
    const r = win.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  };
  // (a surface to be veiled for Wash counts wherever it is drawn)
  function seen(el, f, whole = false) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const x = r.left - f.left, y = r.top - f.top;
    if (whole) return { x, y, w: r.width, h: r.height, r: radius(el, r) };
    const docked = dock.contains(el);
    let top = 0;
    let bottom = f.height - (docked ? 4 : 22);
    if (view.contains(el)) {
      const v = view.getBoundingClientRect();
      top = v.top - f.top;
      bottom = Math.min(bottom, v.bottom - f.top - 4);
    }
    if (x < 0 || y < top - 0.5 || x + r.width > f.width + 0.5 || y + r.height > bottom) return null;
    if (!docked) {
      const d = dock.getBoundingClientRect();
      if (r.bottom > d.top - 4 && r.top < d.bottom && r.right > d.left && r.left < d.right) return null;
    }
    return { x, y, w: r.width, h: r.height, r: radius(el, r) };
  }
  function radius(el, r) {
    const v = getComputedStyle(el).borderTopLeftRadius;
    const n = parseFloat(v) || 0;
    const px = v.endsWith('%') ? (Math.min(r.width, r.height) * n) / 100 : n;
    return Math.min(px, r.width / 2, r.height / 2);
  }
  function places(rule) {
    const f = frame();
    if (rule === 'wash') {
      const m = seen(main, f, true);
      return m ? [{ ...m, x: m.x + 6, y: m.y + 6, w: m.w - 12, h: m.h - 12, r: 0, el: main, tag: main.dataset.rWash }] : [];
    }
    const attr = `data-r-${rule}`;
    return [...app.querySelectorAll(`[${attr}]`)]
      .map((el) => {
        const p = seen(el, f);
        return p && { ...p, el, tag: el.getAttribute(attr) };
      })
      .filter(Boolean);
  }
  // the surfaces Wash veils, on any page
  const SURFACES = '[data-surface], .cs-pulse-card, .cs-pulse-hero, .cs-pulse-live, .cs-pulse-sig, .cs-pulse-metric, .cs-pulse-camp, .cs-pulse-insight, .cs-pulse-asset-pic, .cs-pulse-seg, .cs-pulse-ghost, .cs-pulse-btn, .cs-pulse-phead .cs-pulse-count';

  // ---- the veil ----
  // Two veils, one showing and one ready, so a rule followed by another
  // crossfades the one into the other rather than snapping.
  function veil(svg, rule, list) {
    const f = frame();
    svg.setAttribute('width', f.width);
    svg.setAttribute('height', f.height);
    svg.setAttribute('viewBox', `0 0 ${f.width} ${f.height}`);
    const [base, group] = svg.querySelector('mask').children;
    base.setAttribute('width', f.width);
    base.setAttribute('height', f.height);
    group.replaceChildren();
    // the ground: veil the surfaces, leave the wash; any other rule: veil
    // everything, cut a hole at each place
    const ground = rule === 'wash';
    base.setAttribute('fill', ground ? '#000' : '#fff');
    group.setAttribute('fill', ground ? '#fff' : '#000');
    const holes = ground
      ? [...app.querySelectorAll(SURFACES)].map((el) => seen(el, f, true)).filter(Boolean)
      : list;
    for (const p of holes) {
      const pad = ground ? 0 : 3;
      const r = document.createElementNS(SVG, 'rect');
      r.setAttribute('x', p.x - pad);
      r.setAttribute('y', p.y - pad);
      r.setAttribute('width', p.w + pad * 2);
      r.setAttribute('height', p.h + pad * 2);
      r.setAttribute('rx', p.r + pad);
      group.append(r);
    }
  }

  // ---- the selections ----
  function select(list, rule, instant) {
    for (const old of boxes.children) {
      old.classList.add('is-gone');
      setTimeout(() => old.remove(), instant ? 0 : 260);
    }
    // drawn still while the labels are measured, and set moving after
    marks.classList.add('is-instant');
    const made = [];
    const drawn = [];
    list.forEach((p, k) => {
      // a corner is the rule, so Radii is outlined round its own corner,
      // without the handles of a selection
      const round = rule === 'radius';
      const box = document.createElement('span');
      box.className = round ? 'cs-pulse-out' : 'cs-pulse-sel';
      // (a part smaller than its handles is given room round it)
      const pad = rule === 'wash' ? 0 : Math.min(p.w, p.h) < 14 ? 6 : 3;
      Object.assign(box.style, {
        left: `${p.x - pad}px`,
        top: `${p.y - pad}px`,
        width: `${p.w + pad * 2}px`,
        height: `${p.h + pad * 2}px`,
        borderRadius: round ? `${p.r + pad}px` : '',
      });
      box.style.setProperty('--k', k);
      if (!round) box.append(...Array.from({ length: 4 }, () => document.createElement('i')));
      const tag = document.createElement('span');
      tag.className = 'cs-pulse-tag';
      const hex = p.tag.match(/#[0-9a-f]{6}\b/i);
      if (hex) {
        const sw = document.createElement('i');
        sw.style.setProperty('--c', hex[0]);
        tag.append(sw);
      }
      tag.append(p.tag);
      if (rule === 'wash') tag.classList.add('is-in');
      box.append(tag);
      boxes.append(box);
      made.push({ tag, box });
      drawn.push(rectOf(box));
    });
    // Each label is set where it is clearest: over its place's corner, as
    // a design tool names a selection, or else beside it or under it,
    // wherever it stays inside the window and off every other label and
    // every other selection but the ones it stands inside.
    const edge = rectOf(win, 0);
    const placed = [];
    made.forEach(({ tag }, k) => {
      if (tag.classList.contains('is-in')) return;
      const own = drawn[k];
      const others = drawn.filter((d, j) => j !== k && !holds(d, own));
      let best = null;
      for (const at of rule === 'run' ? LADDER : SPOTS) {
        tag.className = `cs-pulse-tag ${at}`;
        const r = rectOf(tag);
        const inside = r.l >= edge.l + 4 && r.r <= edge.r - 4 && r.t >= edge.t + 4 && r.b <= edge.b - 4;
        if (!inside) continue;
        if (![...placed, ...others].some((o) => hits(o, r))) {
          best = at;
          break;
        }
        best ??= at;
      }
      tag.className = `cs-pulse-tag ${best ?? ''}`;
      placed.push(rectOf(tag));
    });
    marks.classList.toggle('is-instant', !!instant);
  }
  const SPOTS = ['', 'is-end', 'is-down', 'is-down is-end', 'is-side', 'is-side is-end'];
  // (the states stand one over another, so each is named beside itself)
  const LADDER = ['is-side', 'is-side is-end', ...SPOTS];
  const holds = (a, b) => a.l <= b.l && a.t <= b.t && a.r >= b.r && a.b >= b.b;
  const rectOf = (el, m = 3) => {
    const r = el.getBoundingClientRect();
    return { l: r.left - m, t: r.top - m, r: r.right + m, b: r.bottom + m };
  };
  const hits = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

  // ---- a rule, pressed ----
  function show(rule, instant = false) {
    const list = rule ? places(rule) : [];
    if (rule) {
      const next = veils[instant ? face : face ^ 1];
      veil(next, rule, list);
      if (!instant) {
        veils[face].classList.remove('is-on');
        face ^= 1;
      }
      next.classList.add('is-on');
    } else {
      veils.forEach((v) => v.classList.remove('is-on'));
    }
    select(list, rule, instant);
    return list.length;
  }
  // what the caption says: the rule, and, if this page has none of it,
  // which page does
  function tell(count) {
    if (!on) {
      say.textContent = IDLE;
      return;
    }
    const [name, line] = RULES[on];
    const b = document.createElement('b');
    b.textContent = name;
    if (count) {
      say.replaceChildren(b, ` ${line}`);
      return;
    }
    let most = null;
    let n = 0;
    for (const [key, p] of pages) {
      const k = p.querySelectorAll(`[data-r-${on}]`).length;
      if (key !== page && k > n) [most, n] = [key, k];
    }
    say.replaceChildren(b, ` ${line} · none on ${NAMES[page]}${most ? `; open ${NAMES[most]} to find it` : ''}`);
  }
  function press(rule) {
    on = rule === on ? null : rule;
    for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.rule === on));
    root.classList.toggle('is-reading', !!on);
    tell(show(on));
  }
  // something changed in the app: a rule pressed is read again, a frame on,
  // once the page has its new parts in place
  let pending = 0;
  function changed() {
    if (!on) return;
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => on && tell(show(on)));
  }

  for (const c of chips) c.addEventListener('click', () => press(c.dataset.rule));
  document.addEventListener('click', (e) => {
    if (on && !e.target.closest?.('.cs-pulse-rule, .cs-pulse-app')) press(on);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && on) press(on);
  });
  // a view scrolled is read again where it stands, at once
  let scrolling = 0;
  view.addEventListener('scroll', () => {
    if (!on || scrolling) return;
    scrolling = requestAnimationFrame(() => {
      scrolling = 0;
      if (on) tell(show(on, true));
    });
  }, { passive: true });
  // a window of a new size is read again where it stands, without the
  // selections drawing in a second time: at once, and again once it has
  // settled (its parts are sized from its width, and can land a frame after)
  let last = 0;
  let wait = 0;
  new ResizeObserver(() => {
    const w = win.clientWidth;
    if (w === last) return;
    last = w;
    if (!on) return;
    requestAnimationFrame(() => on && tell(show(on, true)));
    clearTimeout(wait);
    wait = setTimeout(() => on && tell(show(on, true)), 160);
  }).observe(win);

  // ======================================================================
  // the app's own life
  // ======================================================================
  // A light comes up on the frame's glass while the pointer is over it and
  // drifts after it, a beat behind (the lag is the frame's own
  // transition), and goes when the pointer leaves; never where motion is
  // unwanted, nor on a screen with no pointer to follow.
  const pane = root.querySelector('.cs-pulse-frame');
  if (matchMedia('(hover: hover)').matches) {
    let glint = 0;
    let at = null;
    pane.addEventListener('pointermove', (e) => {
      if (still.matches) return;
      pane.classList.add('is-lit');
      at = e;
      glint ||= requestAnimationFrame(() => {
        glint = 0;
        const r = pane.getBoundingClientRect();
        pane.style.setProperty('--gx', `${(((at.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
        pane.style.setProperty('--gy', `${(((at.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
      });
    });
    pane.addEventListener('pointerleave', () => {
      pane.classList.remove('is-lit');
      pane.style.removeProperty('--gx');
      pane.style.removeProperty('--gy');
    });
  }
  // Home's entrance is played once; after it, the page is let be.
  new MutationObserver((list, obs) => {
    if (!root.classList.contains('is-risen')) return;
    obs.disconnect();
    setTimeout(settle, 2600);
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
  // Its render climbs a point every couple of seconds while it is in view,
  // and stops short of done, so the queue never has to change its order.
  const pct = root.querySelector('[data-pulse-pct]');
  const bar = root.querySelector('[data-pulse-bar]');
  let p = 62;
  let tick = 0;
  const step = () => {
    if (p >= 94) return stop();
    p += 1;
    pct.textContent = `${p}%`;
    bar.style.setProperty('--pct', p);
  };
  const stop = () => {
    clearInterval(tick);
    tick = 0;
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !still.matches && !tick && p < 94) tick = setInterval(step, 2200);
    else if (!e.isIntersecting) stop();
  }, { threshold: 0.2 }).observe(win);
}
