// entrance.js — the first load: the frame assembling itself, once, in under a
// second.
//
//   0ms     the name, line by line, rising and sharpening
//   120ms   the menu square pops in, while its three lines draw themselves
//           (every stroke carries pathLength="1")
//   300ms   the bottom line rises
//   320ms   the dot after the name pops in
//   700ms   the caret appears and starts to blink
//
// Everything is started in one go with fill:'backwards', so each piece holds
// its starting pose through its own delay. Only then is html.entered set,
// which lifts the CSS that kept the pieces hidden. The page is never visible
// in its final state before the animation has it. If script never runs, a CSS
// failsafe shows the page after 1.4s (css/base.css).
//
// The landing intros (set aside for now in archive/landing-intros/, and not
// on the live site) hand over to this when they play. They start it at once
// with a delay, so the masthead holds hidden through the intro and then
// comes in exactly as it always does; and with intro set, the bottom line
// stays where it is, since the intro has already brought the caret down to
// it and set it there.

import { SPRING, EASE, animate, reduced, u } from './motion.js';

export function playEntrance({ caret, section = 'home', delay = 0, intro = false } = {}) {
  const root = document.documentElement;
  const done = () => root.classList.add('entered');

  if (reduced()) {
    const frame = document.querySelector('.frame');
    done();
    return frame.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'linear' }).finished;
  }

  const k = u();
  // the headline: on Home the name, a line at a time, unless a conversation
  // restored by a reload has it stepped aside; on another screen, its title
  const lines = section !== 'home'
    ? document.querySelectorAll(`.headline > [data-for='${section}']`)
    : document.querySelector('.frame[data-chat]') ? [] : document.querySelectorAll('.name-line');
  // the menu square, or, when a conversation was open before a reload, the
  // clear square standing in its place
  const tiles = [document.querySelector('.menu[data-chat]') ? document.querySelector('.menu-clear') : document.querySelector('.menu-button')];
  // the bottom line of the screen the page opens on, if it has one
  const status = document.querySelector(`.screen[data-section='${section}'] .status`);
  const thread = document.querySelector('.thread');
  const running = [];

  lines.forEach((el, i) => {
    running.push(animate(el, [
      { opacity: 0, translate: `0 ${14 * k}px`, filter: 'blur(6px)' },
      { opacity: 1, translate: '0 0', filter: 'blur(0px)' },
    ], { duration: 760, easing: EASE.rise, delay: delay + i * 70 + (section !== 'home' ? 60 : 0), fill: 'backwards' }));
  });
  // on another screen, the title's pill swells in first, and the word
  // rises into it
  const pill = document.querySelector('.headline-pill');
  if (section !== 'home' && pill) {
    running.push(animate(pill, [
      { opacity: 0, scale: 0.92 },
      { opacity: 1, scale: 1 },
    ], { ...SPRING.pop, delay, fill: 'backwards' }));
  }

  // the dot after the name pops in once the name has nearly risen, as the
  // menu square does across from it
  const hues = section === 'home' && !document.querySelector('.frame[data-chat]') && document.querySelector('.hues');
  if (hues) {
    running.push(animate(hues, [
      { opacity: 0, scale: 0.4 },
      { opacity: 1, scale: 1 },
    ], { ...SPRING.pop, delay: delay + 320, fill: 'backwards' }));
  }

  tiles.forEach((tile, i) => {
    running.push(animate(tile, [
      { opacity: 0, scale: 0.6 },
      { opacity: 1, scale: 1 },
    ], { ...SPRING.pop, delay: delay + 120 + i * 60, fill: 'backwards' }));
    for (const stroke of tile.querySelectorAll('svg line')) {
      running.push(stroke.animate(
        [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
        { duration: 520, easing: EASE.draw, delay: delay + 220 + i * 60, fill: 'backwards' },
      ));
    }
  });

  // a conversation restored by a reload rises with the frame
  if (section === 'home' && thread.querySelector('.turn')) {
    running.push(animate(thread, [
      { opacity: 0, translate: `0 ${14 * k}px` },
      { opacity: 1, translate: '0 0' },
    ], { duration: 760, easing: EASE.rise, delay: delay + 180, fill: 'backwards' }));
  }

  // (Work and About have no bottom line; their pieces rise by themselves)
  if (status && !intro) {
    running.push(animate(status, [
      { opacity: 0, translate: `0 ${14 * k}px` },
      { opacity: 1, translate: '0 0' },
    ], { duration: 760, easing: EASE.rise, delay: 300, fill: 'backwards' }));
  }

  // The caret waits until everything else has nearly landed, then starts
  // its blink from lit — the last thing to arrive, and the one that asks.
  if (caret) {
    running.push(caret.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 700, fill: 'backwards' }));
    setTimeout(() => {
      caret.style.animation = 'none';
      void caret.offsetWidth;
      caret.style.animation = '';
    }, 700);
  }

  done();
  const all = Promise.allSettled(running.map((a) => a.finished));
  // kept, so an intro that is cut short can call its delayed entrance off
  all.animations = running;
  return all;
}
