// A fork's address, at build time: in the built site (_site), every absolute link to the upstream's address
// (fork.json upstream_origin) becomes the fork's own (https:// + site/CNAME, a host or host/path), so canonical,
// Open Graph, sitemap and llms.txt addresses name the fork while the pages in site/ stay byte for byte as upstream's,
// and each upstream release merges without conflicts. Paths in keep_as_is (the frozen API copy) are not touched.
// No fork.json: nothing to do. Added in the fork diniscruz-agent/Site__Health__MyKneeScore (17 Dec 2026); see FORK.md.
// node .github/ci/fork-address.mjs [_site]
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
const dir = process.argv[2] || '_site';
if (!existsSync('fork.json')) process.exit(0);
const fork = JSON.parse(readFileSync('fork.json', 'utf8'));
const from = String(fork.upstream_origin || '').replace(/\/+$/, '');
const cname = existsSync(join(dir, 'CNAME')) ? readFileSync(join(dir, 'CNAME'), 'utf8').trim().split('\n')[0].trim() : '';
if (!from || !cname) { console.error('fork-address: fork.json upstream_origin and site/CNAME are both needed'); process.exit(1); }
const to = `https://${cname.replace(/\/+$/, '')}`;
if (to === from) process.exit(0);
const keep = (fork.keep_as_is || []).map((p) => p.replace(/^\/+/, ''));
const TEXT = new Set(['.html', '.xml', '.txt', '.json', '.js', '.mjs', '.css', '.md', '.webmanifest']);
// from + '/' or from at the end of a token (quote, space, <, ), #, ?): never a longer host that starts the same.
const re = new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[/"\'\\s<)#?]|$)', 'g');
let files = 0, links = 0;
const walk = (d) => { for (const n of readdirSync(d)) { const f = join(d, n); if (statSync(f).isDirectory()) walk(f); else visit(f); } };
const visit = (f) => {
  const rel = relative(dir, f).split('\\').join('/');
  if (!TEXT.has(extname(f)) || keep.some((k) => rel.startsWith(k))) return;
  const s = readFileSync(f, 'utf8'); let n = 0; const out = s.replace(re, () => (n++, to));
  if (n) { writeFileSync(f, out); files++; links += n; }
};
walk(dir);
console.log(`fork-address: ${links} links in ${files} files now name ${to} (was ${from}); kept as is: ${keep.join(', ') || 'none'}`);
