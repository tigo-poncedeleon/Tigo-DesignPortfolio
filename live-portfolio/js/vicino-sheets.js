// vicino-sheets.js — the sheet that closes a chapter, picked up
// (css/vicino-sheets.css).
//
// Pressed, the sheet is copied into a dialog where it stands, and the copy is
// lifted to the middle of the window: moved, grown and opened at its fold in
// the one movement, while the page goes out of focus behind it. The sheet in
// the page is hidden until it is put back, so there is only ever one. A
// press outside it, Escape or the close button puts it back where it came
// from, from wherever it had got to. With reduced motion it fades.

import { reduced, animate, SPRING, EASE } from './motion.js';

// what a line of words is broken into, as it stands
const lines = (el) => {
  const out = [];
  let top = null;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walk.nextNode()) {
    const text = walk.currentNode;
    for (const m of text.data.matchAll(/\S+/g)) {
      range.setStart(text, m.index);
      range.setEnd(text, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (top === null || r.top > top + r.height * 0.5) { out.push([]); top = r.top; }
      out.at(-1).push(m[0]);
    }
  }
  return out.map((words) => words.join(' '));
};
const SET = '.vs-line, .vs-points b, .vs-points li > span';

for (const place of document.querySelectorAll('[data-sheet]')) {
  const small = place.querySelector('.vs-sheet');
  const press = place.querySelector('.vs-open');
  let dialog = null;
  let shutting = false;

  const lift = () => {
    if (dialog) return;
    shutting = false;
    const from = small.getBoundingClientRect();
    const unit = parseFloat(getComputedStyle(small.querySelector('.vs-head')).height) / 26;

    dialog = document.createElement('dialog');
    dialog.className = 'cs-zoom vs-dialog';
    dialog.setAttribute('aria-label', small.querySelector('.vs-of').textContent);
    const ground = document.createElement('div');
    ground.className = 'vs-ground';
    const seat = document.createElement('div');
    seat.className = 'vs-seat';
    const big = small.cloneNode(true);
    big.classList.add(...[...place.classList].filter((c) => c.startsWith('is-') && c !== 'is-risen'));
    big.querySelector('.vs-open').remove();
    const was = small.querySelectorAll(SET);
    big.querySelectorAll(SET).forEach((el, i) => {
      el.classList.add('is-set');
      el.replaceChildren(...lines(was[i]).flatMap((l, n) => (n ? [document.createElement('br'), l] : [l])));
    });
    seat.append(big);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'cs-zoom-close';
    close.setAttribute('aria-label', 'Close');
    close.innerHTML = '<svg viewBox="-2 -2 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>';
    dialog.append(ground, seat, close);
    document.body.append(dialog);
    dialog.showModal();

    // As large as the window will hold the whole of it, up to a size that is
    // still a page and not a poster; and never smaller than it lay, so where
    // the window is short it is read by scrolling.
    const lay = () => {
      const narrow = innerWidth <= 1000;
      const room = innerWidth - (narrow ? 24 : 144);
      big.style.setProperty('--p', `${unit}px`);
      seat.style.width = `${from.width}px`;
      seat.style.height = '';
      const fits = (innerHeight - (narrow ? 104 : 64)) / big.offsetHeight;
      const k = Math.min(room / from.width, 1.34, Math.max(narrow ? 1.08 : 1, fits));
      big.style.setProperty('--p', `${unit * k}px`);
      seat.style.width = `${from.width * k}px`;
      // its place is kept at its full height, so it is not centred again
      // while it is still opening
      seat.style.height = `${big.scrollHeight}px`;
    };
    lay();
    addEventListener('resize', lay);

    const rest = () => big.getBoundingClientRect();
    // the sheet as it lies in the page, said of the large one
    const lying = () => {
      const s = small.getBoundingClientRect();
      const b = seat.getBoundingClientRect();
      const k = s.width / b.width;
      return { transform: `translate(${s.left - b.left}px, ${s.top - b.top}px) scale(${k})`, height: `${s.height / k}px` };
    };
    const more = [...big.querySelectorAll('.vs-more > *')];

    place.classList.add('is-up');
    if (reduced()) {
      animate(dialog, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    } else {
      const t = { duration: SPRING.settle.duration * 1.2, easing: SPRING.settle.easing };
      big.animate([lying(), { transform: 'none', height: `${rest().height}px` }], t);
      ground.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease' });
      close.animate([{ opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1 }], { duration: 260, delay: 220, easing: EASE.rise, fill: 'backwards' });
      more.forEach((el, i) => el.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 480, delay: 190 + i * 70, easing: EASE.rise, fill: 'backwards' }));
    }

    const gone = () => {
      if (!dialog) return;
      removeEventListener('resize', lay);
      place.classList.remove('is-up');
      dialog.remove();
      dialog = null;
      press.focus({ preventScroll: true });
    };
    const putBack = async () => {
      if (shutting) return;
      shutting = true;
      if (reduced()) {
        await animate(dialog, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished.catch(() => {});
      } else {
        // from wherever it has got to, and however far down it was read
        const b = seat.getBoundingClientRect();
        const now = rest();
        const k = now.width / b.width;
        const at = { transform: `translate(${now.left - b.left}px, ${now.top - b.top}px) scale(${k})`, height: `${now.height / k}px` };
        for (const el of [big, ground, close, ...more]) {
          const o = getComputedStyle(el).opacity;
          for (const a of el.getAnimations()) a.cancel();
          if (el !== big) el.animate([{ opacity: o }, { opacity: 0 }], { duration: more.includes(el) ? 140 : 300, easing: 'ease', fill: 'forwards' });
        }
        await big.animate([at, lying()], { duration: 420, easing: 'cubic-bezier(0.3, 0.7, 0.1, 1)', fill: 'forwards' }).finished.catch(() => {});
      }
      dialog?.close();
      gone();
    };
    ground.addEventListener('click', putBack);
    dialog.addEventListener('click', (e) => { if (e.target === dialog) putBack(); });
    close.addEventListener('click', putBack);
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); putBack(); });
    dialog.addEventListener('close', gone);
  };
  press.addEventListener('click', lift);
}
