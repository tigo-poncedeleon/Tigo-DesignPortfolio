# live-portfolio

The portfolio at <https://www.tigoponcedeleon.com>, live since 30 September
2026. It began as a draft beside the site before it, built from the Figma file
`MGcQ5N2Mo7NzXIOaaDWPYn`: first the frame "AI-Opening-Screen" (node
`1579:306`), then Home's frame (node `1595:527`). The sites it replaced are in
`../archive/` (its README says which was which).

## How it goes live

- This folder is the Vercel project's Root Directory (the project is
  `tigo-design-portfolio`). A push to `main` on GitHub is a production
  deploy; there is no build step, only `npm install` for the chat's one
  dependency.
- The bare domain redirects to `www.tigoponcedeleon.com`, which is the
  canonical address: every page's `<link rel="canonical">`, `og:url` and the
  sitemap name it.
- The root `.vercelignore` keeps the archive, the résumé's source, this
  README and `tools/` out of the upload; nothing in them is served.
- `vercel.json` sends the old site's addresses on (`work.html`,
  `about.html`, `play.html`, `ai.html`, and its card and icon under `Media/`),
  keeps HTML from being cached stale, and gives the chat 30 seconds.
- Old links into the page itself (`#vicino`, `#bio`, `#pong` and the rest)
  are translated by `js/router.js` into the screens that hold the same thing
  now.

## Running it

```sh
python3 live-portfolio/tools/serve.py
```

Then open <http://localhost:8793>. The server listens on this machine only
(127.0.0.1) and turns caching off, so every reload shows what is on disk.
In Claude Code the same server is the `portfolio` entry in
`.claude/launch.json`. It serves files and nothing else: there is no
`/api` locally, so the chat asks production's (below), and Vercel's redirects
and 404 page only happen there.

Add `?overlay` to the address to lay the Figma render over Home. Press **O**
to show or hide it, and **D** for difference mode, where anything that matches
goes black. Use a 1280×832 window, where one Figma pixel is one CSS pixel.
The render in `tools/figma-home.png` is the first frame's (`1579:306`).

## What it talks to

- **The chat** posts to `api/chat.js`, a Vercel function that calls Claude
  Haiku 4.5 through the Anthropic SDK with the system prompt written there.
  The key is the `ANTHROPIC_API_KEY` environment variable on the Vercel
  project (Production and Preview) and never reaches the browser. The page
  calls its own `/api/chat`; a copy of the site on localhost calls
  production's, which lets localhost in and no other origin. The proxy takes
  only what the chat sends (twenty messages at most, one photo, with the
  newest question) and rebuilds every message before it goes on. The
  composer's mood (friendly, whimsical or suspicious) is its `persona`
  field. A photo goes up as an image block, shrunk to 1200px, which Claude
  can see. The facts the chat knows are in the system prompt: change them
  there.
- **Vercel Web Analytics** counts page views, first-party and cookieless
  (`/_vercel/insights/script.js`, in each page's head). Load any page with
  `?va-ignore=1` once in a browser to stop it counting your own visits, and
  `?va-ignore=0` to start again.
- **The games** talk to nothing. They keep no scores past the one on screen.
  (The site before kept site-wide records in Vercel Blob through
  `api/scores.js`; that is in the archive, and its blob store is still on the
  project, unused.)

## The link previews

Each page's `og:image` is its own card in `assets/og/`: Home itself, and each
case study's opening tile, shot by `tools/og-cards.mjs` from a local server
and written to the file the page's `og:image` names (name pages after the
address to bake only those: `vicino pantrypal nextlevel`). Unfurlers cache a
card by its address for about a week, so when the art changes for good, give
the card a new name in its page's `og:image`, bake it, and delete the old
file: the case studies' cards are `-3` since their opening tiles were
redrawn, and then regrouped, in October 2026.
`apple-touch-icon.png` is the favicon's ink disc on the paper, opaque,
because iOS fills a clear corner with black.

## The pieces

- `index.html` is the one page: four screens down it, Home, Work, Play and
  About, each the height of the window, under a fixed masthead whose headline
  names the screen you are on. The hash follows the screen as you scroll
  (`#`, `#work`, `#play`, `#about`), so a reload comes back to it, and
  `#play/pong`, `#play/snake` or `#play/flappy` opens a game.
- `css/tokens.css` holds every number, in Figma pixels (`--u`), plus the
  springs the motion runs on.
- `js/main.js` boots the page and keeps track of which screen you are on.
- `js/prompt.js` is the composer's field and its block caret, which types
  out a greeting the first time Home is in view and backspaces it away
  again (the textarea's `data-greeting` in `index.html`; change the words
  there). On a phone there is no greeting, only the caret.
- `js/composer.js` is the rest of the pill: mood, send, and a
  photo pasted or dropped in.
- `js/chat.js` holds the conversation.
- `js/keyboard.js` makes room for a phone's keyboard: while the composer
  has it, Home fits what the keyboard leaves of the window, the composer
  just over it, and the page holds still on Home. It is the old site's
  keyboard lock (`archive/v2-live-portfolio/js/mobile.js`, whose notes say
  what was tried on a phone first), cut down to this page. A tap anywhere
  on Home, the composer's pill included, raises the keyboard.
- `js/nav.js` is the yellow menu. Its pages open in a row to the left of
  the square, on the name's line, or under the square in a window too
  narrow for that (under 960px wide). On a phone it is back on the
  square's line, and the name, or a screen's title, is wiped away to make
  room for it and drawn back in when it shuts. The page's gutters are 44
  frame pixels, not the frame's 74 and 102, to make room for the row.
- `css/glass.css` puts the phone's controls in glass: the composer and its
  mood card, a screen's title pill, the menu square and its pages, the
  clear square, a case study's back button, and the pills on the tiles.
  It is measured off iOS's own, and its notes say how and what each layer
  is for. It is last of the stylesheets and only for windows up to 760
  wide; above that everything is flat. Glass shows nothing through it from
  inside a parent that is masked, faded or blurred, so keep those off
  whatever a glass piece stands in. The phone's landing intros end on a
  likeness of the page, so a change to the glass is a change to
  `.intro-menu` and `.intro-prompt` in `css/intro.css` too. Autocorrect's
  keys (in that file) and Toss's falling hellos are the same glass; the
  hellos are drawn on a canvas in `js/intro-phone.js`, as Safari drops
  frames when shadows are painted again on every one. Unfold is paper.
- `js/theme.js` turns the page's colours: paper, then apricot, rose,
  lilac, sky and sage (an orange, and the menu's pink, lavender, blue and
  green poured thin), then ink, the dark, and back to paper. They are
  poured out of a dot after the name on Home, which is always the next
  colour round, and spread over the page from it; where a pointer can
  hover, coming onto the dot deals the rest out in a line beside it
  (`css/theme.css`). The one you leave it on is remembered in the browser
  and worn by every page: on a case study a wash changes only the paper,
  and ink turns the page and its reading dark while the work, the tiles,
  sheets, tickets and prints, stays as it was drawn, light ("the case
  studies in ink", at the foot of `css/case.css`).
- `js/about.js` is About's foot: the six icons, the line that says where
  each goes, and the email icon, which copies the address.
- `js/play/` holds the engine, the three games, and the stage. Picked up, a
  tile grows into the stage, the same tile made big, and all three games are
  played on one court there, 2:1 (840 × 420 in the games' own units), as
  big as the band allows; on a phone the stage is the whole screen.
- `js/play/dimension.js` is the switch beside Play's title, from 2D to 3D: a
  flat square that is a cube seen head-on, and tumbles across its tray to
  stand on its 3D side. It can be pressed, dragged or thrown, and what it
  was left on is kept for the visit. `js/play/play.js` hears of it through
  `onChange` and makes the tiles slabs (`data-solid`).
- In 3D everything on Play is clay, and `js/play/clay.js` is the clay: one
  material, one light, one palette and the rules they are used by, shared by
  whatever draws it. The pastels are for sets and furniture, the full
  plasticine colours for the cast, cream for what frames, yellow for what is
  pressed or played. `slab.js` presses the furniture once, as pictures the
  stylesheet cuts in nine (`css/play.css`, "in clay"), and `lettering.js`
  does the same for the words on the cards: the names, whose they were, the
  score and Play. `clay-kit.js` is the small WebGL 2 studio the letters and
  the games' sets are shot in, and `clay-type.js` its alphabet, which has
  only the letters the page uses. None of it is fetched until Play has been
  on screen.
- `js/play/pong-clay.js` stages Pong in it, `snake-clay.js` Snake and
  `flappy-clay.js` Flappy Bird. A set is only a view: the game underneath is
  `pong.js`, `snake.js` or `flappy.js`, its rules unchanged, so the switch can
  be thrown in the middle of one. What every set shares is in `clay-cast.js`:
  the family's face, the crumbs, the stars, the words said in coil letters,
  and `Show`, the class a set extends. A game without a set, one not named in
  `sets` in `play.js`, plays flat on clay. Without WebGL 2 they all do, and
  the tiles are plain slabs with the page's own type.

## The case studies

A Work tile opens its case study in the same tab: `vicino.html`,
`pantrypal.html` and `nextlevel.html`, each one long page, retold from the
old site's case study in the site's own language (the lit tiles, the
frosted pills, the chat's bubbles), but not at its one size: a case study
is read at a book's sizes, its words at 18.5 frame pixels and a chapter's
first sentence at 26, under chapter titles at 64 and part titles at 36
(`--t-*` in `css/case.css`), and spaced on a handful of distances, each
kept for one meaning, from a caption's 12 to a chapter's 144 (`--air-*`).
Each opens on its Work tile grown to fill the whole
window, edge to edge, and where the browser can carry a view across pages
the tile itself grows into it, its icon travelling on its own to its new
place, and shrinks home on the way back. The masthead carries only the back
button and the menu square: there is no title beside the back button. Come
from Home, the back button is a step back, as the browser's Back is, to
the screen you left (it says which) at the place you left it, however many
chapters the rail has jumped since, and so is any link to that same
screen; otherwise a way out opens Home afresh, already on its screen. Home
eases its jumps only once it has arrived (`html.is-arrived`), so a link in
never glides down to its screen from the top, and a pill's trip past the
screens between names only the one it is going to (`js/main.js`).

The opening tile's words keep to a column on the left: who it is at the
top (the icon, the name, what it is), and at the column's foot the role
and when, and the ways in, the first of them filled with the case's deep
colour. PantryPal's first is Apple's own Download on the App Store badge
(`assets/case/pantrypal/app-store-badge.svg`, the old site's copy of
Apple's file), drawn as Apple draws it. The role and when are dressed in
the case's own product, as the chapters' numbers are: Vicino's are a node
as Canvas draws one, standing on the board's dot grid and wired across
into the board, a spark running the wire (fast while the board runs);
PantryPal's are the app's own Kitchen Pass, its sign-up card, in the
app's two faces; Next Level's stand on a ruled construction line, on the
badge's blue grid, the icon drawn over its rings as the badge is in the
brand book. The work stands beside the words. Canvas runs off the tile's
right edge and its foot, as on the Work tile; the website ends at the
menu square's right edge and runs off the foot; PantryPal's three phones
stand one in front and two behind, and pressing one at the back brings
it to the front (`[data-fan]` in `js/case.js`). Canvas and the website
are ways in as well, and pointed at, a chip trails the pointer across
them saying where they go.

- `css/case.css` is every piece the three pages are built from, and
  `js/case.js` runs them: the menu (the index's own `js/nav.js`), the rise,
  the ring round the back button that fills as the page is read, the rail
  of chapters, the steppers, the numbers that roll up like an odometer, the
  pictures that open out to the window, and the living pieces below. `js/pantry-story.js`
  lays out the pictures PantryPal's story draws from the app's own
  drawings: the fifty dishes on one plate. PantryPal's brief tells its two
  facts as two drawings of one cook, mirrored, on tiles of one shape: the
  cook tipping good food into a full bin, signed with USDA's own symbol,
  and the cook too tired to scroll a screen of recipes written for no
  one. Both were drawn with Gemini (Nano Banana Pro) after the story
  map's pictures and lifted off their white
  (`assets/case/pantrypal/waste-bin.webp`, `weary-search.webp`). It ends
  on its question as a line of type, its last words marked in the app's
  butter. Nothing on PantryPal's page is set as a chat: its quotes are a
  house rule and a verdict, each on a rule of the case's colour. The
  rethink counts the old hub instead of explaining it: the first screen in
  the dark but for its fourteen tap targets, lit one after another as a
  great 14 counts up beside it, a bulb for each, and a "Cognitive
  overload" sticker slapped on the card's edge.
- PantryPal's story map, the row of chapters under its overview, is five
  illustrations drawn by hand in the app's own manner (its ink line, its
  flat colour, its palette and its Fugaz), each chapter told as a kitchen
  would: the pad and its pencil, the Figma screen with a prototype's
  noodle, the design system prepped in bowls with its buttons stacked like
  pancakes, fourteen pots on one stove, and the app's own chef served
  under a lifted cloche.
- PantryPal ends on the store's own word on it. Results stands the
  store's two screens side by side, each as it really reads: the listing
  on a phone, and App Store Connect's dashboard to November 1 in a
  browser's window, each to open (`assets/case/pantrypal/results/`).
  What I learned is the loop every chapter went round, four stops drawn
  in the story map's hand (`tools/story-art/pantrypal/lesson-*.svg`):
  grow the look in Figma, hand it to friends, ship it and listen, change
  your mind; and under it what every lap leaves behind, the system, which
  is what lets AI carry the work.
- PantryPal's ideas stand as paper: the Sketch chapter's three wireframes
  are graph-paper sheets taped to a board in a centred row, judged in pen
  by their names (a red cross beside two, the third ringed in green
  marker, never a mark on the drawings), with the ring's ink running on to
  the hub the kept one became in the first Figma build, standing under
  them. The look
  (2.1) is the app's own brand sheet, in its butter and ink: the chef on
  his plate with his food on one arc round him, the four colours as one
  strip of chips, and the two faces, each on the surface the app sets it
  on. The Ship chapter goes straight from the rethink to the app as it
  shipped: one card, panning across as the page scrolls or stepped along
  at two arrows in its corners, of all thirteen screens in the order a new
  chef meets them, the scan of Tigo's own fridge among them. Each is shot
  from the page's own live phone (`tools/pantry-screens.mjs`, run again
  whenever the live app changes), and a Current / Before switch turns the
  row to the Figma prototype's six screens, in the prototype's order.
- Each story is told in chapters, and every chapter opens the same way:
  its number and when it happened on a hairline, its title, and what it is
  about (`.cs-chapter`); a part of a chapter has a smaller head numbered
  within it (`.cs-part`, 2.1, 2.2). Every part of the story, its head, its
  words and its work, is laid out to be seen together in about one window:
  pictures stand beside the notes that explain them rather than over them.
  The overview before them is named, in the small capitals a label is set
  in, its facts beside its words. Each case numbers them in its own
  product's hand: PantryPal in the app's sticker type, Vicino as nodes on a
  board wired one into the next, Next Level in the badge's ring. A section
  is a chapter when it has an `id` and a `.cs-chapter`, and names its
  chapter in `data-chapter`; the rail (below) is built from them, so the
  list is written once.
- The rail is the page's one sign of where you are: every chapter, down the
  lane's left margin under the back button, the one being read marked, the
  ones before it done, and the count read in its head. It sits in the page
  just after the opening tile, so it comes up from under the tile's foot
  and then holds still (`position: sticky`). Each case dresses it in its
  own product, named by the page's `data-rail`: PantryPal's is the app's
  **Recipe**, its steps the app's own, ticked off, with the chef's hat in
  the step being read; Vicino's is a **Story run** down a pipeline of
  nodes, each queued, running or checked, a spark travelling the wire; Next
  Level's is a **Flight plan** on the badge's blue grid, the badge's drone
  flying it and spraying each chapter clean. Where a pointer can hover it
  stands folded, as narrow as the back button over it: the count, and a
  column of each chapter's mark in the same dress, the runner still going
  from one to the next (the hat in the step's own cell, the spark on the
  wire, the drone on the path). Pointed at, or tabbed into, it opens to its
  names into a margin kept empty for it, so it never reaches the story, and
  folds again a moment after the pointer leaves ("the rail, folded" in
  `css/case.css`). A touch screen, with nothing to hover with, has it open
  in the same margin. On a phone there is no rail.
- The overview ends on the story map, the chapters as a row of tiles each
  holding its own chapter's picture, which are also links to them, and the
  story is told in their order: PantryPal from the sketches to the App
  Store, Vicino from the board to its language to the product made of it, Next
  Level from Madrid to the mark on every surface. Every tile is an
  illustration drawn for it in its own work's manner: PantryPal's in the
  app's ink and colour (above), Vicino's in the pen of the sketchbook
  Canvas was mapped in, on white nodes lit by each chapter's port colour,
  with the agent from the first sheet going from the board to the system to
  Pulse, and Next Level's in the mark's own navy line and blue, each
  chapter one simple scene inside the badge's ring, borrowing its quarter,
  its waves and its drone, until the fourth is the badge itself. They are SVG in `tools/story-art/<case>/`;
  `tools/story-art.sh` bakes them into each case's `story/` folder.
- Below the opening tile nothing ever slides up under the masthead's
  buttons: the story keeps to the lane between them (`--lane-l`,
  `--lane-r`). On the left the lane starts past the open rail and 48 of air
  (`--rail-open`, `--rail-gap`), whether the rail stands open or folded; on
  the right it ends short of the menu square. The lane is a size container,
  and every piece that lays itself out by its room asks the lane
  (`@container lane`), not the window. The opening tile is the one thing as
  wide as the window, and it is a size container of its own (`hero`): its
  words and its work stand clear of the buttons, beside each other in a
  landscape window and as a poster, the words over the work, in a narrow
  or tall one. A phone has no room for a lane, and keeps to the gutters.
- Each story is set in one column, a channel down the middle of the
  window, 920 frame pixels at the most (`--col`); where centring it would
  leave less than 760 (`--col-min`), it holds at 760 and moves right of the
  middle, its left margin always wide enough for the open rail
  (`--main-pad-r`). Everything in it keeps to the column's two edges: the
  heads, the words, the tiles, the rows read across, the windows onto the
  real files and the software meant to be used in place, on a phone as on
  a desktop. Only the opening tile is wider. The words keep to a reading
  measure by standing in their head (`.cs-chapter`, `.cs-part`), beside its
  name where the column is 660 or wider, five twelfths for the name and
  seven for the words, and under it where it is narrower; the overview,
  the quote rows and the captions keep the same split, so one line runs
  down the page. Each section is a size container (`lane`), so a piece lays
  itself out by the column it stands in: the rows built for a wide column
  step down from 1100 and again from 860, and under 500, a phone's column
  or a window under about 1000, every piece stacks. (Until October 2026
  the words had 640, the work 880, and a few pieces stepped out onto a
  stage of 1192, `.cs-breakout`; then for a day everything kept to 640,
  and for a day it ran the whole lane, up to 1192.)
  PantryPal's running app stands in a card of the app's own kitchen, under
  its awning (`.cs-band`).
- The work runs on the page wherever it can, instead of being pictured:
  - PantryPal's **"The chef, live"** is the App Store build rebuilt for
    the browser (`assets/case/pantrypal/app/`, started by
    `js/pantry-demo.js`). The phone stands on its home screen, and
    PantryPal opens out of its icon into the cold open, then the Kitchen
    Pass, the tour, "Hey, chef!", the scanner, Type it in!, the deck, My
    shelf behind the wardrobe, My recipes, a recipe and Settings behind the
    chef, each screen doing what the app's does (`pantry-screens.js` says
    which Swift screen each one is). The kitchen behind them is the app's
    own: a scan is read and the two dishes at the front of the deck are
    written by the app's proxy and its Gemini prompts, and a food with no
    bundled drawing is drawn by its art store, all through this site's
    relay, `api/pantry.js`, which holds the app's key (and on this Mac
    `tools/serve.py`, which relays the same routes with the key from the
    app's own `Secrets.xcconfig`). The camera is the one thing a page
    cannot have: each scan door takes a picture the page carries instead
    (a receipt, `tools/pantry-receipt.mjs`, and Tigo's fridge), sending
    only its name, so the relay reads the photo off the site's own files
    and the browser never redraws or uploads it; if the kitchen does not
    answer, what it read off that picture once (`scan-readings.json`)
    stands in. The foods those pictures come back with that the app has
    no bundled drawing of were drawn by its art store once and lifted by
    its own subject lifter (`app/drawn/`, `tools/pantry-drawn.py`); they
    arrive as a fresh drawing does in the app, into a turning slot, and a
    food nothing draws wears the nearest one's drawing. The beam sweeps
    a shot at least twice, and the chef writes a whole menu before a dish
    lands, however fast the kitchen answers; a written dish takes a seat
    only if the shelf can cook it whole. **Choose from library** takes a
    real file. The phone brings iOS's keyboard (`pantry-keys.js`), since
    the app's screens are laid out around it. The phone stands on the page
    on its own under the chapter's opener ("Live app!", as every chapter
    opens on its sticker) with **Start over** under it, and nothing points
    at what to press. The logic is a port of `ChefBook.swift`,
    `IngredientName.swift`, `IngredientCategory` and `KnownIngredients`
    (`pantry-chef.js`); the header and each title band are the app's own
    pixels, cut from captures with the system's 9:41 bar over the art
    (`tools/pantry-captures.sh`), every title pill on a solid line and the
    back arrow on a coral band in butter (`tools/pantry-chrome.py`; the
    app dashes a provisional screen's pill and leaves that arrow red on
    red), and everything under them is drawn from
    the Swift sources' own numbers and laid over the 1.3 build's captures. The Season Pass
    rises over Settings from its promo, as the app's sheet does
    (`pantry-pass.js`, drawn from `PaywallSheet.swift`), its plans and Restore
    working, but nothing is sold: its buy button says the App Store sells it,
    and every shelf is free. "Hey, chef!" keeps its two doors, Scan my
    groceries and Type my groceries, however much the shelf holds, so a chef
    can type a few things and come back to scan the rest; the way on to the
    deck is Type it in!'s "See what I can cook", or a scan that lands. (The
    App Store build turns them into "See what I can cook" and "Add more
    groceries" once the shelf holds anything.) (Until November
    2026 the phone was a five-screen prototype beside a card listing its
    steps, the groceries typed in for you and two of the book's dishes
    standing in for the kitchen's; before that the card was a shelf of
    every ingredient the book knows, as stickers to stock it with.)
    The relay needs `PP_APP_SECRET` (the app's shared secret, from its
    `Secrets.xcconfig`) in the Vercel project's environment.
    `tools/pantry-app.sh` rebuilds everything the page takes from the
    app's repository.
  - Vicino's hero board runs when **Run the board** is pressed (the
    replica's own Run). The Problem, after the overview, is one launch on
    one Mac: before Vicino it goes through seven real apps, each drawn in
    the page, and after it is five cards on one board. Its name turns it
    over, Problem and Solution with a switch between them, and with it the
    sticky note on its side that says what is going on. An app pointed at
    in the Dock comes right up, any window can be dragged about the desk,
    and so can any card on the board, its wires with it; each side stays as
    it was left until its name is pressed while it is up
    (`css/vicino-desk.css`, `js/vicino-desk.js`, pictures in
    `assets/case/vicino/desk/`, linked from `vicino.html` alone). Wherever
    a wire is about to divide the page, the chapter before it is summed up
    on a sheet of paper, a sentence and three points, standing in a holder
    of the chapter's colour; pressed, the sheet comes up out of the holder
    and opens on the thinking behind them, and it is put back the same way
    (`css/vicino-sheets.css`, `js/vicino-sheets.js`, the same way). The two
    ways to build play out as they come into view. The Design
    System chapter shows how Canvas's look became Pulse's, in four
    plates one under another, each a card with its words cut into tinted
    paper, in the site's own face, and its own tool under them. Beside the chapter's name a node of
    Canvas is taken apart into the six things decided about it, and closes
    under a pointer. The first plate has the board of `canvas.html`, its
    nodes and its stylesheet
    (`assets/case/vicino/canvas/vicino-canvas.css`), open in Figma as a
    file that works: three pages, layers, an inspector that reads the
    browser's own computed values, tools to draw, write and comment with,
    snapping, undo, dev mode and present. Its icons are Figma's own, from
    `@create-figma-plugin/ui` (its licence is
    `assets/case/vicino/system/figma-icons-license.txt`), but for five
    it has older or not at all, traced from the app. The six values fall down the page
    along wires as the reader scrolls, into the second plate, which sets
    out everything that came of the file in a column to each kind: the
    tokens, which can be changed there; the components, a node of Canvas
    and four of the library's own in their own CSS, which work; and four of
    the rules, each of which can be broken to see what it is for. Every
    tile opens the file it became, at its line. The three kinds go on down
    into the third plate, an editor set
    out as VS Code is, where the values are written into `tokens.css` as
    they land, with tabs, a search through every file, source
    control for the values that have been changed, an outline and a way to a
    file by its name. Down its side are three folders and nothing else: the
    components, each its own file as it stands; the tokens, `tokens.css`
    cut into a file for each kind; and the guide for AI agents, cut from
    `vicino-ds/guide.html` into a file for each thing an agent goes to it
    for. The green light, or
    Theater, carries Figma or the editor into a dialog the size of the
    window and back. What the files
    make is a preview, shut until it is asked for: each component in its
    own CSS in a shadow root, and pressing a value lights everything that
    uses it, counted from the files. In the fourth, three agents build Pulse
    from those folders, page by page as each is first opened, and the
    design system can be switched off, whole or a folder at a time, to see
    what an agent makes without it: the look people call AI slop, copied
    from the lists they keep of it (the end of
    `css/vicino-pulse.css`). That
    Pulse is a working copy of the product, running PRISMA's launch: every
    page and tab of it works (Home, Strategy, Calendar, Signal, Analytics,
    Campaigns, Vault and the approve queue), a post can be scheduled, an
    asset used and a reply approved, and the counts follow through every
    page (`css/vicino-pulse.css`, `js/vicino-pulse.js`, pictures in
    `assets/case/vicino/pulse/`). It was drawn for the case study from the
    real app, not copied from its code, and is written in the design
    system's token names, so it takes the same values as everything else;
    it had a chapter to itself until December 2026, and `#pulse` leads to
    the plate now. One set of choices (`CHOICES`, at the top of the script)
    dresses all four plates, so a value changed in any changes in the
    rest. The components' markup comes from
    `assets/case/vicino/system/library.json`, which
    `tools/vicino-library.mjs` takes out of their own pages in
    `vicino-ds/`; run it again when a component's markup changes. The same
    folder has the board's far pictures in small. The library is fetched as
    the chapter comes near and not before. In a narrow lane the plates are
    laid out again: Figma's inspector is a sheet at the bottom, and the
    editor has the project over the file and opens one folder at a time
    (`css/vicino-system.css`, `js/vicino-system.js`, linked from
    `vicino.html` alone). The results are one
    polished card of words. The example's own prism splits one white beam, so
    a small six-sided glass stands in the card's upper right corner, in line
    with the tabs. Four tabs hold the writing: one for each thing that shipped
    (what it was, the decision that made it, what it taught) and one that
    looks back on all of them. At the foot of each is a tray of three numbers,
    each over the things it counts: `tokens.svg` is all 356 tokens in their
    own colours, and `pages.webp` is Pulse's eight pages. (Canvas's
    app icons are examples going into one, and not a count.) A tab
    turns the glass by a sixth; its beam swings round and the words
    change along the line it points down, by a conic mask at the beam's angle.
    The light itself stops short of the nearest words, which are measured. The
    glass can also be turned by hand, and the words go with it. The light is
    one fragment shader on a clear canvas between the card and its words
    (`js/vicino-light.js`): the beams, a ray followed through the glass and
    its three coated planes, and the glass again, upside down in the card's
    polish. It is turned down while the card is read and up while the glass
    turns. It is drawn only while something moves, and a browser with no
    WebGL 2 gets a picture of it at rest (`light.webp`, `light-tall.webp`,
    which must be taken again if the glass changes). All four pictures are in
    `assets/case/vicino/results/`. The numbers are counted from the source:
    `vicino-ds/components` for the 356 and the 62
    (`css/vicino-results.css`, `js/vicino-results.js`).
  - Next Level's interview answers as the chat does, after a beat. The
    nine versions of the mark are kept as a design tool keeps them, with
    Sebastien's two notes where he left them; the badge that shipped is
    drawn over its construction, measured off the shipped file; and a
    slider shrinks the last two candidates together to show why the ninth
    won. The website reads itself top to bottom in the rollout.
  - PantryPal's prototype is a reel the page scrolls through sideways on a
    wide window, and its six shipped screens turn over, one after another,
    to the prototype's screen at the same step.
  - Under reduced motion none of it moves: everything stands in its
    finished state.
- The opt-in to that transition is written inline in each page's head,
  not in a stylesheet: the scripts read computed style as soon as they
  start, and a read before a linked stylesheet has applied made the
  browser drop the transition.
- `canvas.html` is Canvas, the old site's working replica of Vicino's
  node editor (`assets/case/vicino/canvas/`, copied from
  `archive/v2-live-portfolio`). Opened plain, it is the instrument;
  `canvas.html?parked` is the finished board that runs in Vicino's opening
  tile. The board loads Manrope from Google Fonts. Since the copy, its
  edges take the colour of the port they carry, and it can run live.
  - Live Run, in the menu under the board's name, is the same editor as a
    working canvas, for Tigo's own demos. It asks for a password, then
    starts on a blank board where nodes are made (Create, right-click,
    Duplicate, copy and paste, or a wire let go on empty canvas), wired and
    run for real, several at once; running a node runs any image feeding
    it that has nothing to give yet. The model menus keep the shipped
    board's names, and `vicino-live.js` maps each to the Gemini model that
    answers it (`flux-2-pro` and `gpt-image-2` to `gemini-3-pro-image`,
    `ideogram-v3` to `gemini-3.1-flash-image`, `recraft-v4` to
    `gemini-3.1-flash-lite-image`, every video name to
    `gemini-omni-1.2-flash`). Gemini makes no 3D models, so a live run
    offers no 3D node. `vicino-live.js` is fetched only when Live Run is
    chosen; the relay is `api/canvas.js`, which needs `GEMINI_API_KEY` and
    `CANVAS_PASSCODE` (the password) in the Vercel project's environment,
    and turns away any request without the password (eight wrong tries
    lock an address out for a quarter of an hour). The password is kept on
    the device that entered it until the same menu forgets it. A clip
    comes back in three-megabyte parts the page joins, since a Vercel
    function answers 4.5 MB at most. A copy on localhost asks production's
    relay.
  - On either board, the rail's spark opens the AI Workflow Builder, docked
    on the left: a sentence becomes nodes placed and wired on the canvas
    (live, the relay's `plan` route asks Gemini for them; the test run
    plans from a few set patterns). The rail's cube opens the Asset
    Library beside it: the board's own frames and clip, and, in a live
    run, everything that run has generated. A plain click on a picture or
    clip in a node opens it full-window, and a node keeps its type once it
    holds something. Prompts are native textareas, so dictation apps such
    as Wispr Flow can write into them; an editable `<div>` let their
    pastes fall through.
- `vicino-ds/` is the Pulse design system's own documents (the brand book,
  the accent study, the home experiment, the component browser and
  library, the charts, the AI guide), copied unchanged from
  `archive/v2-live-portfolio/vicino-ds/`. The editor in the Design System
  chapter links to the brand book, the component browser and the guide, each
  in a new tab. A few
  pictures inside them point outside the folder and are missing, as they
  were on the old site.
- `assets/case/` holds each case's pictures, copied from the old site's
  `Media/` and from the work's own repositories. PantryPal's phones are a
  layout sweep of the 1.3 build (October 2026) in the iPhone 16 Pro frame
  from the PantryPal repo's App Store lab, and its UX Lab pictures are the
  lab's own prototypes, drawn again in ink for 4.1. Next Level's nine versions of the mark come from the
  first portfolio (`archive/v1-old-portfolio/Drone-Media/`), and its long
  website is the brand's site as it is live, captured top to bottom.
- The links to vicino.ai, the App Store, the website and the Pulse review
  go to the real places; nothing on these pages posts anywhere but the chat.

## The photo

About's photo is `assets/me.jpg`, square, 1000px. It is drawn twice: as the
small picture after "Tigo" in About's sentence, cropped in close on the face,
and as the portrait that opens out of it when it is pointed at or focused.
It is also who has the file open in Figma, on Vicino's page. Save a new
picture over it to change them all.
