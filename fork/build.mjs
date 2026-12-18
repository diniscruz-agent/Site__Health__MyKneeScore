// A fork's address, at build time: in the built site (_site), every absolute link to the upstream's address
// (fork.json upstream_origin) becomes the fork's own (https:// + site/CNAME, a host or host/path), so canonical,
// Open Graph, sitemap and llms.txt addresses name the fork while the pages in site/ stay byte for byte as upstream's,
// and each upstream release merges without conflicts. Paths in keep_as_is (the frozen API copy) are not touched.
// Also applies fork.json text (the fork's own wording). No fork.json: nothing to do. Added in the fork diniscruz-agent/Site__Health__MyKneeScore (17 Dec 2026); see FORK.md.
// node fork/build.mjs [_site]   (fork/: everything the fork adds, in one folder; see FORK.md)
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
const dir = process.argv[2] || '_site';
if (!existsSync('fork/fork.json')) process.exit(0);
const fork = JSON.parse(readFileSync('fork/fork.json', 'utf8'));
const from = String(fork.upstream_origin || '').replace(/\/+$/, '');
const cname = existsSync(join(dir, 'CNAME')) ? readFileSync(join(dir, 'CNAME'), 'utf8').trim().split('\n')[0].trim() : '';
if (!from || !cname) { console.error('fork build: fork/fork.json upstream_origin and site/CNAME are both needed'); process.exit(1); }
const to = `https://${cname.replace(/\/+$/, '')}`;
if (to === from) process.exit(0);
const keep = (fork.keep_as_is || []).map((p) => p.replace(/^\/+/, ''));
// The fork's own pages (site/fork/) link to the original on purpose: their links to it are not rewritten.
const ownPages = ['fork/'];
const TEXT = new Set(['.html', '.xml', '.txt', '.json', '.js', '.mjs', '.css', '.md', '.webmanifest']);
// from + '/' or from at the end of a token (quote, space, <, ), #, ?): never a longer host that starts the same.
const re = new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[/"\'\\s<)#?]|$)', 'g');
let files = 0, links = 0;
const walk = (d) => { for (const n of readdirSync(d)) { const f = join(d, n); if (statSync(f).isDirectory()) walk(f); else visit(f); } };
const visit = (f) => {
  const rel = relative(dir, f).split('\\').join('/');
  if (!TEXT.has(extname(f)) || keep.some((k) => rel.startsWith(k)) || ownPages.some((k) => rel.startsWith(k))) return;
  const s = readFileSync(f, 'utf8'); let n = 0; const out = s.replace(re, () => (n++, to));
  if (n) { writeFileSync(f, out); files++; links += n; }
};
walk(dir);
// Fork wording (fork.json text): sentences that must say something else on the fork, replaced in the built site only.
// Each find must occur exactly once in its file, or the build stops: an upstream rewording is caught at the merge.
let texts = 0;
for (const t of fork.text || []) {
  const f = join(dir, t.file); const s = existsSync(f) ? readFileSync(f, 'utf8') : '';
  const n = s.split(t.find).length - 1;
  if (n !== 1) { console.error(`fork build: fork.json text for ${t.file} found ${n} times (needs exactly 1): ${t.find.slice(0, 80)}`); process.exit(1); }
  writeFileSync(f, s.replace(t.find, () => t.replace)); texts++;
}
if (texts) console.log(`fork build: ${texts} fork wording changes applied`);

// A shorter top menu (fork.json menu_hide; Dinis, 17 Dec 2026: "remove from the top navigation the stuff that's not
// relevant to me"): in each page's <ul id="mainMenu">, an item whose link ends in one of these paths is marked fork-hide,
// hidden while the customisations are on and shown again when they are off (Dinis: "the customisations need to be 100%
// reversible with that toggle"; site/fork/js/toggle.js, fork.css). Nothing is removed from the page.
let hidden = 0;
if ((fork.menu_hide || []).length) {
  const pages = []; const find = (d) => { for (const n of readdirSync(d)) { const f = join(d, n); if (statSync(f).isDirectory()) find(f); else if (f.endsWith('.html')) pages.push(f); } };
  find(dir);
  const hides = (href) => fork.menu_hide.some((h) => { const p = href.split(/[?#]/)[0]; return p === h || p.endsWith('/' + h); });
  for (const f of pages) {
    if (keep.some((k) => relative(dir, f).split('\\').join('/').startsWith(k))) continue;
    const s0 = readFileSync(f, 'utf8');
    const s1 = s0.replace(/(<ul id="mainMenu"[^>]*>)([\s\S]*?)(<\/ul>)/i, (m, open, body, close) =>
      open + body.replace(/[ \t]*<li\b[^>]*>\s*<a\b[^>]*\bhref="([^"]*)"[^>]*>[\s\S]*?<\/a>\s*<\/li>\n?/gi, (li, href) => {
        if (!hides(href)) return li;
        hidden++;
        return li.replace(/<li\b([^>]*)>/i, (tag, attrs) => (/\bclass="/i.test(attrs) ? `<li${attrs.replace(/\bclass="/i, 'class="fork-hide ')}>` : `<li class="fork-hide"${attrs}>`));
      }) + close);
    if (s1 !== s0) writeFileSync(f, s1);
  }
  console.log(`fork build: ${hidden} top-menu items hidden while customisations are on (${fork.menu_hide.join(', ')})`);
}

// The fork bar (fork.json bar), on every page but the frozen API's: which copy this is, the same page on the original
// (Dinis, 17 Dec 2026: "an easy way to move between the fork and the original one"), what differs, and debug mode.
// Plain links and one stylesheet (site/fork/fork.css): no script, so the pages' Content-Security-Policy is unchanged.
let bars = 0;
if (fork.bar) {
  const base = cname.includes('/') ? `/${cname.split('/').slice(1).join('/').replace(/^\/+|\/+$/g, '')}` : '';
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const own = (p) => `${base}/${p.replace(/^\/+/, '')}`;
  const pages = []; const find = (d) => { for (const n of readdirSync(d)) { const f = join(d, n); if (statSync(f).isDirectory()) find(f); else if (f.endsWith('.html')) pages.push(f); } };
  find(dir);
  for (const f of pages) {
    const rel = relative(dir, f).split('\\').join('/');
    if (keep.some((k) => rel.startsWith(k))) continue;
    let s = readFileSync(f, 'utf8');
    if (!/<body[^>]*>/i.test(s) || !/<\/head>/i.test(s) || /http-equiv="refresh"/i.test(s)) continue;
    const onOriginal = rel.startsWith('fork/') ? `${from}/` : `${from}/${rel.replace(/(^|\/)index\.html$/, '$1')}`;
    const bar = `<nav class="fork-bar" aria-label="Which copy of the site">` +
      `<span class="fork-bar-who">${esc(fork.bar.label)}</span>` +
      `<a href="${esc(onOriginal)}">${esc(fork.bar.original || 'This page on the original')}</a>` +
      `<a class="fork-only fork-persona" id="forkPersona" href="${own('fork/personas.html')}">Persona: <span id="forkPersonaName">Main (yours)</span></a>` +
      `<a class="fork-only" href="${own('fork/check-in.html')}">Check-in</a>` +
      `<a href="${own('fork/index.html')}">What differs</a>` +
      `<a href="${own('admin/requests.html')}">Debug</a>` +
      `<button type="button" class="fork-toggle" id="forkToggle" aria-pressed="true">Customisations: on</button></nav>`;
    s = s.replace(/<\/head>/i, `<script src="${own('fork/js/toggle.js')}"></script>\n<link rel="stylesheet" href="${own('fork/fork.css')}">\n</head>`);
    // After a leading skip link, so it stays the first thing on the page (axe "region").
    s = /<body[^>]*>\s*<a class="skip"[^>]*>[^<]*<\/a>/i.test(s) ? s.replace(/<body[^>]*>\s*<a class="skip"[^>]*>[^<]*<\/a>/i, (m) => `${m}\n${bar}`) : s.replace(/<body[^>]*>/i, (m) => `${m}\n${bar}`);
    writeFileSync(f, s); bars++;
  }
  console.log(`fork build: the fork bar on ${bars} pages`);
}
console.log(`fork build: ${links} links in ${files} files now name ${to} (was ${from}); kept as is: ${keep.join(', ') || 'none'}`);
