// The fork's check-in page (site/fork/check-in.html) in Chromium, with a fake Google store: it starts from the last
// saved answers, marks what moved, scores with the original's score.mjs, and saves a normal result plus the knee scale.
// Skips where Playwright is not installed. Only in the fork diniscruz-agent/Site__Health__MyKneeScore; see FORK.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { scoreOf } from '../../site/js/score.mjs';
import { bandWord, SCALE_BANDS } from '../../site/fork/js/check-in.mjs';

const require = createRequire(import.meta.url);
let chromium = null; try { ({ chromium } = require('playwright')); } catch { /* skipped below */ }
const ROOT = new URL('../../site/', import.meta.url).pathname;
const { config } = await import('../../site/js/config.js');
const ORIGIN = config.origin;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const answersOf = (v) => Object.fromEntries(Array.from({ length: 10 }, (_, i) => ['q' + (i + 1), v]));
const SEED = [
  { id: 'fictional0001', savedAt: '2026-11-01T10:00:00.000Z', label: 'Short Knee Score', answers: answersOf(5) },
  { id: 'fictional0002', savedAt: '2026-11-20T10:00:00.000Z', label: 'Short Knee Score', answers: answersOf(7.5) },
];
const fakeStore = (o) => `
const saved = ${JSON.stringify(o.seed || [])}; const sheets = ${JSON.stringify(o.sheets || {})};
window.__drive = { saved, sheets };
export function createDriveStore() {
  return {
    signIn: () => Promise.resolve({ name: 'Fictional Tester', email: 'fictional@example.com' }),
    resume: () => Promise.resolve(${o.resumed ? "{ name: 'Fictional Tester', email: 'fictional@example.com' }" : 'null'}),
    get driveGranted() { return ${Boolean(o.resumed)}; },
    grantDrive: () => Promise.resolve({ exists: true }),
    signOut: () => Promise.resolve(),
    save: (item) => { saved.push(item); return Promise.resolve({ created: true }); },
    history: () => Promise.resolve(saved.slice()),
    sheet: (name) => { const rows = sheets[name] = sheets[name] || [];
      return { list: () => Promise.resolve(rows.slice()), save: (item) => { rows.push(item); return Promise.resolve({ created: true }); }, remove: () => Promise.resolve({ removed: 0, rows: rows.slice() }) }; },
  };
}`;
async function open(browser, o) {
  const ctx = await browser.newContext();
  await ctx.route(ORIGIN + '/**', (route) => {
    let p = new URL(route.request().url()).pathname; if (p.endsWith('/')) p += 'index.html';
    if (p === '/api/v0/v0.8/drive-store.mjs') return route.fulfill({ status: 200, contentType: 'text/javascript', body: fakeStore(o) });
    if (p === '/api/v0/v0.8/gis.mjs') return route.fulfill({ status: 200, contentType: 'text/javascript', body: 'export const loadGis = () => Promise.resolve();' });
    const f = join(ROOT, p);
    if (!existsSync(f)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: TYPES[extname(f)] || 'application/octet-stream', body: readFileSync(f) });
  });
  await ctx.route('https://dev.send.sgraph.ai/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  const pg = await ctx.newPage();
  await pg.goto(ORIGIN + '/fork/check-in.html');
  return pg;
}

test('the knee scale bands: 0 to 2 discomfort, 3 to 6 stiffness, 7 to 10 pain', () => {
  assert.deepEqual(SCALE_BANDS.map((b) => [b.label, b.min, b.max]), [['Discomfort', 0, 2], ['Stiffness', 3, 6], ['Pain', 7, 10]]);
  assert.equal(bandWord(2), 'Discomfort'); assert.equal(bandWord(3), 'Stiffness'); assert.equal(bandWord(10), 'Pain');
});

test('check-in in the browser', { skip: (!chromium && 'Playwright is not installed here') || (!config.clientId && 'no Google client id') }, async (t) => {
  const browser = await chromium.launch();
  try {
    await t.test('signed in: starts from the last answers, marks what moved, saves a normal result and the knee scale', async () => {
      const pg = await open(browser, { resumed: true, seed: SEED, sheets: { kneescale: [{ id: 'fictionalk1', savedAt: '2026-11-20T10:00:00.000Z', label: 'My Knee Score knee scale', answers: { left: 2, right: 5 } }] } });
      await pg.waitForFunction(() => /Set to your answers of/.test(document.getElementById('ciStatus').textContent));
      for (let i = 1; i <= 10; i++) assert.equal(await pg.isChecked(`input[name="q${i}"][value="7.5"]`), true);
      assert.equal(await pg.isChecked('input[name="scale-left"][value="2"]'), true);
      assert.match(await pg.textContent('#ciScore'), new RegExp(`Score now: ${scoreOf(answersOf(7.5))} out of 100.*no change, 0 answers moved`));
      await pg.locator('#ciq-q1 label.ci-opt').filter({ hasText: 'Completely comfortable' }).click();
      await pg.locator('#cis-left label.ci-key').filter({ hasText: /^4$/ }).click();
      assert.equal(await pg.getAttribute('#ciq-q1', 'class'), 'ci-q ci-changed');
      assert.match(await pg.textContent('#cil-q1'), /Changed\./);
      const expect = scoreOf({ ...answersOf(7.5), q1: 10 });
      assert.match(await pg.textContent('#ciScore'), new RegExp(`Score now: ${expect} .*\\+${expect - scoreOf(answersOf(7.5))}, 1 answer moved`));
      await pg.click('#ciSave');
      await pg.waitForFunction(() => /Saved your result and your knee scale/.test(document.getElementById('ciStatus').textContent));
      const d = await pg.evaluate(() => window.__drive);
      const item = d.saved.at(-1);
      assert.equal(item.label, 'Short Knee Score');
      assert.deepEqual(item.answers, { ...answersOf(7.5), q1: 10 });
      assert.deepEqual(d.sheets.kneescale.at(-1).answers, { left: 4, right: 5 });
      assert.equal(await pg.locator('#ciHistory li').count(), 3);
    });
    await t.test('not signed in: offers Google sign-in, then loads the last answers', async () => {
      const pg = await open(browser, { resumed: false, seed: SEED });
      await pg.waitForSelector('#ciSignIn:not([hidden])');
      assert.equal(await pg.isDisabled('#ciSave'), true);
      await pg.click('#ciGo');
      await pg.waitForFunction(() => /Set to your answers of/.test(document.getElementById('ciStatus').textContent));
      assert.equal(await pg.isChecked('input[name="q3"][value="7.5"]'), true);
      assert.equal(await pg.isDisabled('#ciSave'), false);
    });
  } finally { await browser.close(); }
});
