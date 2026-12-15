// bluejay-film.js — J's catch, played over Bluejay's tile when it is pointed at.
//
// The tile is a still from Bluejay's brand kit, J fishing at the edge of a
// lake. Pointed at, or reached by the keyboard at its pill, the still comes
// to life: a ten-second film, made from the picture, in which J gets a bite,
// lands a fish, lets it go and casts again (css/work.css, "Bluejay's scene").
// The film begins and ends on the picture, so it is shown only while it
// plays, over the still, and fades away again once it has run out.
//
// It starts the moment the pointer arrives. The film waits, loaded, at its
// first movement, a quarter of a second in, where the float has just begun
// to bob (its first frames are the picture, holding still), so pointing at
// the tile only has to show it and let it roll: there is no seeking and no
// waiting for it to report that it plays. Its colour is matched to the
// picture's, so it can be shown at once, with no fade to hide behind.
// (It used to seek back to its first frame on every pointing, wait to be
// told it was playing and then fade in, which put half a second between
// pointing and anything moving.)
//
// Once started it plays to its end, even if the pointer leaves, so the fish
// is never left hanging in the air; pointed at again while it plays, it
// simply carries on. Pointed at after it has ended, it plays from the start.
// A touch screen has no pointing, so there the tile keeps its still; so does
// a screen that asks for less motion.
//
// It is fetched only once the tile comes near the window, so it costs
// nothing to anyone who never scrolls to the Work screen, and is ready by
// the time the tile can be pointed at; and only where it can play, never on
// a touch screen or one that asks for less motion.

import { reduced } from './motion.js';

export function initBluejayFilm(tile) {
  const stage = tile?.querySelector('.bj-stage');
  const film = stage?.querySelector('.bj-film');
  if (!film) return;

  const near = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    near.disconnect();
    film.preload = 'auto';
    film.load();
  }, { rootMargin: '300px 0px' });
  if (matchMedia('(hover: hover)').matches && !reduced()) near.observe(tile);

  // where the film waits: its first movement
  const START = 0.25;
  const park = () => { if (film.paused) film.currentTime = START; };
  film.addEventListener('loadeddata', park, { once: true });

  const play = () => {
    if (reduced() || !film.paused) return;
    if (Math.abs(film.currentTime - START) > 0.02) film.currentTime = START;
    // a frame is there to show, so show it now rather than once it rolls
    if (film.readyState >= 2) stage.classList.add('is-filming');
    film.play().catch(() => stage.classList.remove('is-filming'));
  };

  film.addEventListener('playing', () => stage.classList.add('is-filming'));
  // run out, it fades back into the picture, and then waits again
  film.addEventListener('ended', () => {
    stage.classList.remove('is-filming');
    setTimeout(park, 400);
  });

  tile.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'touch') play();
  });
  tile.addEventListener('focusin', play);
}
