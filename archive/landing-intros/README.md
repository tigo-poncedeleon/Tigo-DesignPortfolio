# landing-intros

Home's four landing intros, set aside on 21 Dec 2026 and kept here whole
so they can go back on. One of them used to play, picked at random, on a
fresh visit to Home from a laptop or desktop, and then handed over to the
site's own entrance:

- **Typed**: a line typed in the middle of the page, a slip on "design"
  caught and fixed, then a pointer that selects it all and deletes it
- **Chorus**: carets peel off the composer's, say hello across the page in
  twelve languages, and stream back into it
- **Blocks**: the same, in blocks of nine pastels, most holding a drawing
- **Pills**: pills of every colour say hello, then draw in to the caret

Since they came out, every visit opens on the entrance alone
(`live-portfolio/js/entrance.js`, which still takes the `intro` option they
call it with).

## Putting them back

The files sit in the same layout they had inside `live-portfolio/`, so
they move straight back:

```sh
git mv archive/landing-intros/js/intro.js live-portfolio/js/intro.js
git mv archive/landing-intros/css/intro.css live-portfolio/css/intro.css
```

Then two places in the site take them up again.

In `live-portfolio/index.html`, after the `theme.css` link:

```html
<link rel="stylesheet" href="css/intro.css" />
```

In `live-portfolio/js/main.js`, the import after `entrance.js`:

```js
import { startIntro } from './intro.js';
```

and at the foot of the boot, where the entrance is played:

```js
const intro = section === 'home' && !frame.hasAttribute('data-chat')
  && startIntro({ caret: prompt.caret, field: document.querySelector('.prompt-field') });
(intro || playEntrance({ caret: prompt.caret, section })).then(() => {
```

in place of the line that plays the entrance on its own. Last, point the
comments in `entrance.js` and `thinking.js` back at `js/intro.js`.

Once they are back, `?intro=typed` (or `chorus`, `blocks`, `pills`) asks
for one by name and `?intro=off` for none. The scratch page they were
worked out on, `explorations/landing-intros.html`, is in the working copy
but has never been committed.
