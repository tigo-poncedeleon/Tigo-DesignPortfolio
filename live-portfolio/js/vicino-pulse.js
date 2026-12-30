// vicino-pulse.js — Pulse, a working copy of it (css/vicino-pulse.css), in the
// last plate of Vicino's Design System chapter (js/vicino-system.js, which has
// the agents build each page the first time it is opened, and takes the
// system's files away from it and gives them back).
//
// All eight of its pages open from the sidebar (or, in a narrow window, from
// the strip under its bar), and each page's tabs, filters and dark action do
// what they say: Home's four views, Calendar's week and month and its drafts
// scheduled into the free day, Signal's report and trends, Analytics over
// three ranges, Campaigns and the Vault filtered, a Vault picture sent to a
// draft, and the Approve queue worked through to empty and started over. What
// one page does shows on the others: the reply approved clears Home's decision
// and Signal's flag, and every count follows. A page opened is told as
// pulse:page, for whoever builds it.

const root = document.querySelector('[data-pulse]');
if (root) pulse(root);

function pulse(root) {
  const app = root.querySelector('.cs-pulse-app');
  const view = root.querySelector('.cs-pulse-view');
  const note = root.querySelector('.cs-pulse-toast');
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const pages = new Map([...app.querySelectorAll('[data-page]')].map((p) => [p.dataset.page, p]));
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

  function go(name, pick) {
    if (!pages.has(name)) return;
    if (name !== page) {
      pages.get(page).hidden = true;
      const next = pages.get(name);
      next.hidden = false;
      enter(next);
      page = name;
      view.scrollTop = 0;
      for (const b of navs) {
        const here = b.dataset.go === name;
        if (here) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
      }
      // (in the strip, the page opened is kept in sight, without the page
      // round the window moving)
      const lit = strip?.querySelector('[aria-current]');
      if (lit && strip.scrollWidth > strip.clientWidth) {
        strip.scrollTo({ left: lit.offsetLeft - (strip.clientWidth - lit.offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' });
      }
    }
    app.dispatchEvent(new CustomEvent('pulse:page', { detail: name }));
    if (pick === 'reply') ask('reply');
    if (pick === 'trends') tab(app.querySelector('[data-tabs="sig"] [data-tab="trends"]'));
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
  // a post and a draft are made from the ones already there, so a new one is
  // drawn exactly as its neighbours are
  const postMould = cal.querySelector('.cs-pulse-day:nth-child(4) .cs-pulse-post').cloneNode(true);
  const queuedPill = cal.querySelector('.cs-pulse-day:nth-child(6) .cs-pulse-pill').cloneNode(true);
  const draftMould = tray.firstElementChild.cloneNode(true);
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
  }

  // ---- Vault: a picture picked, and sent to a draft ----
  const vault = pages.get('vault');
  function choose(a) {
    for (const t of vault.querySelectorAll('.cs-pulse-asset')) {
      const on = t === a;
      t.setAttribute('aria-pressed', String(on));
    }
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
    }
    for (const pv of queue.querySelectorAll('[data-pv]')) {
      const on = pv.dataset.pv === key;
      if (pv.hidden === on) {
        pv.hidden = !on;
        if (on) enter(pv);
      }
    }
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

  // ---- its own life ----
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
  }, { threshold: 0.2 }).observe(app);
}
