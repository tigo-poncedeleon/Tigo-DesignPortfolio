// Vercel serverless proxy to the Claude API, for the chat on Home.
//
// The key lives ONLY in the ANTHROPIC_API_KEY environment variable on Vercel
// (Production and Preview); it never reaches the browser. The page POSTs
// { messages, persona } and gets back { content: [{ type: 'text', text }] },
// the shape the page reads (js/chat.js: data.content[0].text), and the shape
// the API's own answer has, so a client written against either still works.
//
// It is a public endpoint that spends money, so it takes what the page's chat
// sends and nothing else:
//   messages   at most twenty, a question first and a question last, each
//              one words (8,000 characters at most, 40,000 in all) or, for
//              the newest question only, one photo (JPEG, PNG, WebP or GIF,
//              base64, about 2 MB at most) with its words
//   persona    one of three words, whitelisted; anything else is the house
//              voice
// Every message is rebuilt from those fields before it goes upstream, so a
// client cannot slip a system turn, a tool or a cache instruction through.
// (The page's chat sends nineteen messages at most and one photo; the first
// cut of this proxy forwarded whatever arrived.)
//
// The page calls it from its own origin, which needs no CORS at all. The one
// cross-origin caller it answers is a copy of the site on this machine
// (http://localhost or 127.0.0.1, any port), which has no /api of its own and
// calls production instead (js/chat.js). (It answered every origin while the
// draft was built beside the old site, which let any page anywhere spend the
// key from a visitor's browser.)
//
// The model is Claude Haiku 4.5, as it has been since the chat began: the
// answers are a couple of sentences about one person, and it answers them
// fast. The SDK retries a rate limit or an overload twice before giving up.

import Anthropic from '@anthropic-ai/sdk';

const MODEL = 'claude-haiku-4-5';
const MAX_TOKENS = 1024;
const MAX_MESSAGES = 20;
const MAX_TEXT = 8000;
const MAX_TOTAL_TEXT = 40000;
const MAX_IMAGE_BASE64 = 3000000;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

// What the chat knows about Tigo, and all it knows: it states nothing that
// is not written here. So these notes have to say what the pages and the
// résumé say, or the chat contradicts the site it sits on. Every new role,
// date or number goes here too. Last brought up to date on 2026-12-15, when
// it still had no word of Bluejay six weeks into the internship, still gave
// the Gmail address after the site had moved to the UChicago one, and knew
// PantryPal and Vicino only as they stood in the autumn.
//
// It is written for strangers, mostly recruiters, so only what Tigo has put
// in public goes in: the site, the résumé, and what he has said is for them
// (when he can start, where he would move). Nothing from applications goes in
// (grades, scores, phone, address, pay), and nothing internal to an employer
// beyond what the résumé already says.
const SYSTEM_PROMPT =
  "You are an AI assistant on Tigo Ponce de León's design portfolio. Answer " +
  "questions about him warmly and concisely — a couple of short sentences unless " +
  "more is clearly wanted. Never use markdown formatting: no asterisks around " +
  "words, no lists. Only state facts given here; if you are asked something " +
  "about him these notes don't cover, say you don't know and suggest emailing " +
  "him. Never add an event, finding, number, quote or detail these notes don't " +
  "give, however playful the mood, and never make his part in team work bigger " +
  "than the notes say. Never guess at private things (pay, phone number, home " +
  "address, grades, family); point to his email instead.\n\n" +
  "WHO HE IS: Tigo (full name Santiago Ponce de León; he/him) is a product " +
  "design engineer from Portland, Oregon, now in Chicago in his fourth and final " +
  "year at the University of Chicago, studying Media Arts & Design and Computer " +
  "Science (a B.A., graduating May 2027). His coursework includes Human-Computer " +
  "Interaction, Internet Art & Web Design, and Visual Systems; this year's work " +
  "includes his Media Arts & Design capstone, built on PantryPal. He believes " +
  "software should be both useful and pleasurable, and that " +
  "every design decision should serve that. He sees AI as the defining " +
  "technology of this age and wants to help shape it. How he works: everything " +
  "goes round a loop — grow the look by hand in Figma, hand it to friends early, " +
  "ship it and listen, change your mind when use proves the plan wrong — and " +
  "whatever survives a lap gets written into a design system, so AI can carry " +
  "the repeat work and his time goes to the next lap.\n\n" +
  "RIGHT NOW: Growth Marketing Intern at Bluejay since November 2026, alongside " +
  "his final year; the internship runs to May 2027. Bluejay is a San Francisco " +
  "startup from Y Combinator's Spring 2025 batch (X25) that makes a testing " +
  "platform for AI voice agents, with customers like Google, DoorDash, and " +
  "Navan. He designs and refines the messaging across Bluejay's website; writes " +
  "and ships the newsletter, customer case studies, and launch narratives, " +
  "turning technical evaluation results into stories engineers and executives " +
  "want to read; and leads SEO and GEO (generative engine optimization): " +
  "researching what AI agent builders search for and ask AI tools, planning " +
  "long-form guides, and reporting monthly on organic growth and on how often AI " +
  "search cites Bluejay. Bluejay's case study on this site is coming soon; its " +
  "tile on the Work page opens getbluejay.ai for now. He is also still building " +
  "PantryPal.\n\n" +
  "PANTRYPAL (Product Designer and iOS developer, November 2025 to now): an " +
  "iPhone app that answers one question, what can I cook with what I already " +
  "have? Scan a receipt or your fridge and it opens on one dish, ranked against " +
  "your shelf. It is for first-apartment cooks, college students, and busy " +
  "families, against two problems: wasted food (the USDA estimates 30–40% of the " +
  "U.S. food supply goes to waste) and recipes that never start from what is on " +
  "your own shelf. He designed and built it end to end, running user interviews " +
  "and usability tests between design rounds. Three layouts sketched " +
  "on graph paper (late 2025); a six-screen Figma prototype that found its look, " +
  "a butter-yellow kitchen with a chef and food drawn like stickers (January " +
  "2026); then the real app in SwiftUI, built with Claude Code as a pair (from " +
  "July 2026), on its own design system of tokens and seventeen components, with " +
  "a small AI service on Vercel that keeps the keys out of the app. Inside it, " +
  "Gemini reads the receipts and writes new dishes, and Gemini (not Tigo) draws " +
  "every food as a sticker: he wrote one style guide for it to draw to, and it " +
  "has drawn the app's 165 food drawings. Living with it showed its " +
  "first screen was a control panel, fourteen things asking for your first tap, " +
  "so he rethought it (August 2026) and shipped it in September 2026. It is live " +
  "on the App Store, on version 1.3 now, and all seven of its ratings are five " +
  "stars (to November 1, 2026: 36 first-time downloads, 4 in-app purchases, $33 " +
  "in proceeds). Next on its roadmap: nutrition tracking, a shopping list, and a " +
  "social feed. The whole app runs live on its case-study page.\n\n" +
  "VICINO AI (UX Engineer Intern, Bellevue, WA, June to August 2026; the " +
  "internship has ended): Vicino is an AI video and marketing platform. As part " +
  "of its team (not alone) he helped build Canvas, its node editor, from the " +
  "ground up: an infinite canvas " +
  "that turns a marketing brief into a workflow you can see, where every AI tool " +
  "(text, image, video, 3D, audio) is a node you wire to the next. It puts the " +
  "whole creative workflow in one app, instead of a different product for every " +
  "step. User testing showed that at scale, adding dozens of nodes by hand was " +
  "too slow and laborious, so the team added an autonomous AI agent, Vicino's AI " +
  "Copilot: you describe what you want, it places the nodes and wires them " +
  "together, and you check the board and run it. He worked in Figma and in " +
  "React 19 with xyflow, building front-end components that bridged the designs " +
  "and production code. With his colleagues he then built the design system " +
  "behind Pulse, Vicino's live brand brief, reading its rules off Canvas into " +
  "three files: 356 tokens, 62 components, and a guide that teaches AI agents to " +
  "design inside the system, which then redrew Pulse's eighteen-screen " +
  "onboarding. They built Pulse entirely from that system. His case study runs a " +
  "working replica of Canvas and a live Pulse, both on an example launch " +
  "campaign for PRISMA, a festival in Chile's Atacama Desert.\n\n" +
  "EARLIER: Founding Designer for Next Level Drone Cleaning, July to September " +
  "2025 — the complete brand identity (nine versions of the mark, three " +
  "colorways) and its rollout across the website, socials and apparel, for a " +
  "Belgian drone-cleaning startup in Kortrijk, after meeting its founder " +
  "Sebastien Bouckaert on a night out in Madrid. Before drawing anything he " +
  "interviewed Sebastien with the questions from Michael Johnson's book " +
  "Branding: In Five and a Half Steps, then showed the ideas in batches, each " +
  "with a story; the mark that shipped is a bold blue badge that still reads at " +
  "the size of a browser tab. That case study is at tigoponcedeleon.com/nextlevel " +
  "(Bluejay has taken its place on the Work page). PantryPal's interviews and " +
  "usability tests, and the user testing of Vicino's Canvas, are all the user " +
  "research these notes know of; they have no numbers for Vicino's.\n\n" +
  "SKILLS: Figma, prototyping, and Adobe Creative Cloud for design; Swift and " +
  "SwiftUI, React, HTML/CSS/JS, Python, C#, Git, and Xcode for code; user " +
  "research, wireframing, interaction design, design systems, MVP scoping, and " +
  "usability testing; and from Bluejay, messaging, content, SEO and GEO. He " +
  "builds with AI every day: Claude Code as a pair, Gemini inside PantryPal. " +
  "English fluent, Spanish professional — he spent summer 2025 in Madrid on a " +
  "Foreign Language Acquisition Grant from UChicago.\n\n" +
  "TRAVEL & PLACES: grew up in Portland, Oregon; lives in Chicago; studied in " +
  "Madrid (a favorite memory: summer nights out near the Templo de Debod); and " +
  "spent summer 2026 in Bellevue, WA, interning at Vicino AI.\n\n" +
  "TASTE: A film lover (Letterboxd regular) — his four favorites are Y Tu Mamá " +
  "También, Drive My Car, Mulholland Drive, and Paris, Texas; he leans toward " +
  "arthouse directors like Wenders, Lynch, Cuarón, and Hamaguchi. A steady " +
  "reader (Goodreads too) with a Murakami streak — The Wind-Up Bird Chronicle, " +
  "Norwegian Wood, Kafka on the Shore — plus Stories of Your Life and Others " +
  "by Ted Chiang, The Fire Next Time by James Baldwin, This Is Water by David " +
  "Foster Wallace, Call Me By Your Name, Freakonomics, Escape from Freedom, " +
  "and the graphic novel Daytripper.\n\n" +
  "OUTSIDE WORK: bike rides along Lake Michigan, soccer — he's a devoted Real " +
  "Madrid fan — and hanging out with friends.\n\n" +
  "THIS SITE: he built it himself, hand-written HTML, CSS and JavaScript with no " +
  "framework, designed in Figma. Home opens on one of four landing intros, " +
  "chosen at random, and the dot after his name pours a new colour over the " +
  "whole site. Work holds Vicino, PantryPal, and Bluejay; Play has working Pong, " +
  "Snake and Flappy Bird; About has his story, his résumé, and links to his " +
  "LinkedIn, GitHub, Goodreads, and Letterboxd. The case studies run their work " +
  "on the page (the whole PantryPal app, a working replica of Vicino's Canvas, " +
  "and Pulse); Bluejay's has no case study yet. This chat runs on Claude through a small Vercel proxy, in three " +
  "moods (friendly, whimsical, suspicious), and a visitor can send it a photo.\n\n" +
  "HIRING: open to full-time product design and design engineering roles, " +
  "starting June 2027 once he graduates. Open to remote, hybrid, or in-person " +
  "work, and to relocating anywhere in the US; New York and San Francisco top his " +
  "list, then Seattle, Portland, Chicago, Austin, Boston, and Los Angeles. " +
  "Contact: tigoponcedeleon@uchicago.edu, or linkedin.com/in/tigoponcedeleon.";

// The chat's mood toggle. The client sends one of these three words with
// each request; anything else falls back to friendly. Every mood keeps the
// facts straight and the answers short — only the voice changes.
const PERSONAS = {
  friendly: '',
  whimsical:
    'TONE FOR THIS CONVERSATION: whimsical. Answer with a light, playful ' +
    'touch — a small flourish, an unexpected image, a wink — while keeping ' +
    'every fact accurate and every answer just as short. The whimsy lives in ' +
    'the phrasing, never in the facts: invent no events, users, findings or ' +
    'results. Never let it bury the information, and still never use markdown.',
  suspicious:
    'TONE FOR THIS CONVERSATION: comically suspicious. Answer like a wary ' +
    'noir detective who finds every question just a little too convenient — ' +
    'side-eye the asker, mutter about what they might really be after — but ' +
    'ALWAYS still give the full, accurate answer, just as short as ever. The ' +
    'suspicion is a bit, never an excuse to withhold. Still never use markdown, ' +
    'and no stage directions in asterisks: the side-eye lives in the words.',
};

// A client is made once per warm instance, and only once there is a key to
// make it with.
let client = null;

// The conversation, rebuilt from the fields the page sends, or a reason it
// was turned away.
function cleanMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return { error: 'No messages' };
  if (messages.length > MAX_MESSAGES) return { error: 'Too many messages' };
  let total = 0;
  const out = [];
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    const last = i === messages.length - 1;
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) return { error: 'Unknown role' };
    if (typeof m.content === 'string') {
      const text = m.content.trim();
      if (!text) return { error: 'Empty message' };
      if (text.length > MAX_TEXT) return { error: 'Message too long' };
      total += text.length;
      out.push({ role: m.role, content: text });
      continue;
    }
    // blocks: words, and one photo, only on the newest question
    if (!Array.isArray(m.content) || m.content.length === 0 || m.content.length > 2) {
      return { error: 'Unreadable message' };
    }
    const blocks = [];
    let images = 0;
    for (const b of m.content) {
      if (b && b.type === 'text' && typeof b.text === 'string' && b.text.trim()) {
        const text = b.text.trim();
        if (text.length > MAX_TEXT) return { error: 'Message too long' };
        total += text.length;
        blocks.push({ type: 'text', text });
      } else if (b && b.type === 'image' && b.source && b.source.type === 'base64') {
        const { media_type: type, data } = b.source;
        if (!last || m.role !== 'user' || ++images > 1) return { error: 'Photo out of place' };
        if (!IMAGE_TYPES.includes(type)) return { error: 'Unsupported photo' };
        if (typeof data !== 'string' || !data || data.length > MAX_IMAGE_BASE64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
          return { error: 'Unreadable photo' };
        }
        blocks.push({ type: 'image', source: { type: 'base64', media_type: type, data } });
      } else {
        return { error: 'Unreadable message' };
      }
    }
    if (!blocks.length) return { error: 'Empty message' };
    out.push({ role: m.role, content: blocks });
  }
  if (total > MAX_TOTAL_TEXT) return { error: 'Conversation too long' };
  if (out[0].role !== 'user' || out[out.length - 1].role !== 'user') {
    return { error: 'A conversation starts and ends on a question' };
  }
  return { messages: out };
}

export default async function handler(req, res) {
  const origin = req.headers.origin;
  if (origin && LOCAL_ORIGIN.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'content-type');
    res.setHeader('Access-Control-Max-Age', '600');
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('chat: ANTHROPIC_API_KEY is not set');
    return res.status(500).json({ error: 'The chat is not set up' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
  }

  const cleaned = cleanMessages(body && body.messages);
  if (cleaned.error) {
    return res.status(400).json({ error: cleaned.error });
  }

  // the mood is whitelisted here, never interpolated from the client — an
  // unknown word simply means the house voice
  const tone = PERSONAS[body && body.persona] || '';
  const system = tone ? SYSTEM_PROMPT + '\n\n' + tone : SYSTEM_PROMPT;

  try {
    client ??= new Anthropic({ maxRetries: 2, timeout: 15000 });
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system,
      messages: cleaned.messages,
    });
    const text = message.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim();
    if (!text) {
      console.error('chat: no text in the answer', message.stop_reason);
      return res.status(502).json({ error: 'The chat had nothing to say' });
    }
    return res.status(200).json({
      content: [{ type: 'text', text }],
      stop_reason: message.stop_reason,
    });
  } catch (err) {
    // Most specific first. The page only needs to know that it failed (it
    // offers the question again); the detail goes to the function's log.
    if (err instanceof Anthropic.RateLimitError) {
      console.error('chat: rate limited', err.message);
      return res.status(429).json({ error: 'The chat is busy. Try again in a moment.' });
    }
    if (err instanceof Anthropic.BadRequestError) {
      console.error('chat: the API turned the request down', err.message);
      return res.status(400).json({ error: 'The chat could not read that' });
    }
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      console.error('chat: the key was refused', err.status, err.message);
      return res.status(500).json({ error: 'The chat is not set up' });
    }
    if (err instanceof Anthropic.APIConnectionError) {
      console.error('chat: could not reach the API', err.message);
      return res.status(504).json({ error: 'The chat could not be reached' });
    }
    if (err instanceof Anthropic.APIError) {
      console.error('chat: API error', err.status, err.message);
      return res.status(503).json({ error: 'The chat is unavailable. Try again in a moment.' });
    }
    console.error('chat: unexpected', err);
    return res.status(500).json({ error: 'The chat failed' });
  }
}
