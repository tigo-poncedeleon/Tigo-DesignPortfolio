// The component library, taken out of its own pages.
//
//   node tools/vicino-library.mjs [chrome]      (the site served on :8795)
//
// The Design System chapter of the Vicino case study stands Pulse's real
// components on a wall and builds a page of Pulse from them. Each component
// lives on a specimen page of its own (vicino-ds/components/<Name>), and
// about half of them are drawn by a script on that page, so this opens every
// page, lets it finish, and takes the markup it ended with. The stylesheets
// are not copied: the chapter reads them where they are, so a change to a
// component's CSS is a change to the wall. Run it again when a component's
// markup changes. It writes assets/case/vicino/system/library.json.

import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const bin = process.argv[2] ?? join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const site = process.env.SITE ?? 'http://localhost:8795';
const to = join(dirname(fileURLToPath(import.meta.url)), '../assets/case/vicino/system/library.json');

// [what the chapter calls it, the component, the part of its page, and the
// class its stylesheet expects round it, where it expects one]
const TAKE = [
  ['GeoChart', 'GeoChart', '.geo'],
  ['ComboChart', 'ComboChart', '.combo'],
  ['CommandSummary', 'CommandSummary', '.command-summary'],
  ['LineChart', 'LineChart', '.line-chart'],
  ['MirroredBarChart', 'MirroredBarChart', '.mirror'],
  ['FunnelChart', 'FunnelChart', '.funnel'],
  ['CalendarPopover', 'CalendarPopover', '.calendar-popover-stage .modal-dialog'],
  ['DataTable', 'DataTable', '.data-table-card'],
  ['TreemapChart', 'TreemapChart', '.treemap'],
  ['ActivityHeatmap', 'ActivityHeatmap', '.heatmap'],
  ['DonutChart', 'DonutChart', '.donut'],
  ['WordCloud', 'WordCloud', '.cloud'],
  ['VerticalBarChart', 'VerticalBarChart', '.vbar'],
  ['VerticalBarChart-2', 'VerticalBarChart', '.vbar@1'],
  ['RadarChart', 'RadarChart', '.radar'],
  ['PieChart', 'PieChart', '.pie'],
  ['HorizontalBarChart', 'HorizontalBarChart', '.hbar-specimen-frame@1'],
  ['ScoreGauge', 'ScoreGauge', '.score'],
  ['SignalCard', 'SignalCard', '.sig-card-v2'],
  ['SignalCard-2', 'SignalCard', '.sig-card-v2@1'],
  ['SignalCard-3', 'SignalCard', '.sig-card-v2@2'],
  ['SignalRow', 'SignalRow', '.signal-specimen'],
  ['MetricCard', 'MetricCard', '.metric-card'],
  ['MetricCard-2', 'MetricCard', '.metric-card@1'],
  ['MetricCard-3', 'MetricCard', '.metric-card@2'],
  ['MetricCard-4', 'MetricCard', '.metric-card@3'],
  ['MetricBlock', 'MetricBlock', '.metric-block'],
  ['MetricBlock-2', 'MetricBlock', '.metric-block@1'],
  ['ApprovalChain', 'ApprovalChain', '.approval-block'],
  ['ConfirmBar', 'ConfirmBar', '.confirm-bar'],
  ['CalendarPostBlock', 'CalendarPostBlock', '.calendar-post-block'],
  ['CalendarPostBlock-2', 'CalendarPostBlock', '.calendar-post-block@1'],
  ['CalendarPostBlock-3', 'CalendarPostBlock', '.calendar-post-block@2'],
  ['CampaignRow', 'PostChip', '.camp-row-inner'],
  ['Timeline', 'Timeline', '.timeline'],
  ['StatList', 'StatList', '.stat-card', 'ds-stat-list'],
  ['StatList-2', 'StatList', '.stat-card@1', 'ds-stat-list'],
  ['StatList-3', 'StatList', '.stat-card@2', 'ds-stat-list'],
  ['SegmentedTabs', 'SegmentedTabs', '.page-nav-list'],
  ['ReportRangeTabs', 'ReportRangeTabs', '.report-range-tabs'],
  ['SignalSeverityTabs', 'SignalSeverityTabs', '.signal-tabs'],
  ['AnalyticsSubtabs', 'AnalyticsSubtabs', '.analytics-subtab-switch'],
  ['Sidebar', 'Sidebar', '.sidebar'],
  ['Button', 'Button', '.button-set'],
  ['StatusPill', 'StatusPill', '.status-specimen'],
  ['Popover', 'Popover', '.date-picker'],
  ['Modal', 'Modal', '.modal-dialog'],
  ['FeedbackState', 'FeedbackState', '.grid'],
  ['ReportCallout', 'ReportCallout', '.report-callout'],
  ['ReportCallout-2', 'ReportCallout', '.report-callout@1'],
  ['ActionCard', 'ActionCard', '.card'],
  ['SourceCitationRow', 'SourceCitationRow', '.source-citation-row'],
  ['DateRangeControl', 'DateRangeControl', '.date-range-control'],
  ['ChartShell', 'ChartShell', '.chart-shell'],
  ['DataList', 'DataList', '.data-list'],
  ['PlatformPreview', 'PlatformPreview', '.ig-post'],
  ['PlatformPreview-2', 'PlatformPreview', '.yt-post'],
  ['Icon', 'Icon', '.icon-handoff-grid'],
  ['Field', 'Field', '.ds-field'],
];

const port = 9500 + Math.floor(Math.random() * 400);
const chrome = spawn(bin, [`--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'lib-'))}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
for (let i = 0; i < 60; i += 1) {
  try { await fetch(`http://127.0.0.1:${port}/json/version`); break; } catch { await sleep(150); }
}

// what a page gives: the part's markup once its script has run, the
// stylesheets it links, and any rule in the page's own <style> that reaches
// inside the part (the rest is the specimen page's furniture)
const take = (selector) => {
  const [q, n = 0] = selector.split('@');
  const el = document.querySelectorAll(q)[n];
  if (!el) return null;
  const parts = [el, ...el.querySelectorAll('*')];
  const own = [];
  for (const sheet of document.styleSheets) {
    if (sheet.href) continue;
    for (const rule of sheet.cssRules) {
      if (rule.selectorText && !/^(\*|html|body|:root)/.test(rule.selectorText) && parts.some((p) => { try { return p.matches(rule.selectorText.replace(/::?(before|after|hover|focus[\w-]*)/g, '') || '*'); } catch { return false; } })) own.push(rule.cssText);
    }
  }
  const copy = el.cloneNode(true);
  copy.querySelectorAll('script').forEach((s) => s.remove());
  copy.querySelectorAll('a[href]').forEach((a) => a.removeAttribute('href'));
  const html = copy.outerHTML.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').replace(/> </g, '><')
    // the map and the charts are drawn to a thousandth; a tenth is enough
    .replace(/(\d+\.\d)\d+(?=[ ,LMCQHVAZz"-])/g, '$1');
  const box = el.getBoundingClientRect();
  return { html, css: [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute('href')).filter((h) => !/tokens\.css|^http/.test(h)).map((h) => h.split('/').pop().replace('.css', '')), own: own.join('\n'), w: Math.round(box.width), h: Math.round(box.height) };
};

const found = {};
const names = [...new Set(TAKE.map((t) => t[1]))];
await Promise.all([0, 1, 2, 3, 4, 5].map(async (lane) => {
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((done) => { ws.onopen = done; });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { waiting.get(m.id)?.(m.result ?? m); waiting.delete(m.id); } };
  const send = (method, params = {}) => new Promise((done) => { waiting.set(++id, done); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1240, height: 1000, deviceScaleFactor: 1, mobile: false });
  for (let i = lane; i < names.length; i += 6) {
    await send('Page.navigate', { url: `${site}/vicino-ds/components/${names[i]}/${names[i]}.html` });
    await sleep(1300);
    for (const [key, name, part, round] of TAKE.filter((t) => t[1] === names[i])) {
      const { result } = await send('Runtime.evaluate', { expression: `(${take})(${JSON.stringify(part)})`, returnByValue: true });
      if (!result?.value) { console.log('nothing at', key, part, result?.description ?? ''); continue; }
      if (round) result.value.html = `<div class="${round}">${result.value.html}</div>`;
      found[key] = { of: name, ...result.value };
    }
  }
  ws.close();
}));
chrome.kill();

const library = Object.fromEntries(TAKE.filter(([key]) => found[key]).map(([key]) => [key, found[key]]));
mkdirSync(dirname(to), { recursive: true });
writeFileSync(to, JSON.stringify(library));
for (const [key, c] of Object.entries(library)) console.log(key, `${c.w}x${c.h}`, `${(c.html.length / 1000).toFixed(1)}k`, c.css.join(' '), c.own ? `+${c.own.length}` : '');
console.log((JSON.stringify(library).length / 1000).toFixed(0), 'k in all');
