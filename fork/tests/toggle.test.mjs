// The customisations switch on the built site (_site, after fork/build.mjs): with customisations on, the hidden top-menu
// items do not show and the check-in does; off, the page is the original's (every menu item, no check-in), and the
// choice holds across pages; on again, back as it was (Dinis: "100% reversible with that toggle"). Skips where
// Playwright is not installed or the site is not built. Only in the fork diniscruz-agent/Site__Health__MyKneeScore.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const require = createRequire(import.meta.url);
let chromium = null; try { ({ chromium } = require('playwright')); } catch { /* skipped below */ }
const SITE = new URL('../../_site/', import.meta.url).pathname;
const cname = existsSync(join(SITE, 'CNAME')) ? readFileSync(join(SITE, 'CNAME'), 'utf8').trim() : '';
const host = `https://${cname.split('/')[0]}`, base = cname.includes('/') ? `/${cname.split('/').slice(1).join('/')}` : '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const built = existsSync(join(SITE, 'fork', 'js', 'toggle.js'));

async function open(browser, path) {
  const ctx = await browser.newContext();
  await ctx.route(host + '/**', (route) => {
    let p = new URL(route.request().url()).pathname;
    if (base && p.startsWith(base)) p = p.slice(base.length) || '/';
    let f = join(SITE, p); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (p.includes('/api/v0/v0.8/gis.mjs')) return route.fulfill({ status: 200, contentType: 'text/javascript', body: 'export const loadGis = () => Promise.reject(new Error("offline"));' });
    if (!existsSync(f)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: TYPES[extname(f)] || 'application/octet-stream', body: readFileSync(f) });
  });
  await ctx.route(/^https:\/\/(dev\.send\.sgraph\.ai|accounts\.google\.com)\//, (route) => route.fulfill({ status: 200, body: '' }));
  const pg = await ctx.newPage();
  await pg.goto(host + base + path);
  return { ctx, pg };
}

test('the customisations switch', { skip: (!chromium && 'Playwright is not installed here') || (!built && 'the site is not built (_site)') }, async () => {
  const browser = await chromium.launch();
  try {
    const { ctx, pg } = await open(browser, '/');
    const paed = pg.locator('#mainMenu a[href$="paediatrics.html"]');
    const checkIn = pg.locator('.fork-bar a[href$="fork/check-in.html"]');
    assert.equal(await paed.isVisible(), false, 'on: Paediatrics is out of the menu');
    assert.equal(await checkIn.isVisible(), true, 'on: the check-in is in the bar');
    assert.equal(await pg.textContent('#forkToggle'), 'Customisations: on');
    await pg.click('#forkToggle');
    assert.equal(await pg.textContent('#forkToggle'), 'Customisations: off');
    assert.equal(await paed.isVisible(), true, 'off: the menu is the original\'s');
    assert.equal(await checkIn.isVisible(), false, 'off: no check-in');
    const p2 = await ctx.newPage();
    await p2.goto(host + base + '/fork/check-in.html');
    assert.equal(await p2.locator('.fork-off-note').isVisible(), true, 'off: the check-in page says it is off');
    assert.equal(await p2.locator('#ciForm').isVisible(), false);
    await p2.click('#forkToggle');
    assert.equal(await p2.locator('#ciForm').isVisible(), true, 'on again: the check-in is back');
    await pg.reload();
    assert.equal(await paed.isVisible(), false, 'on again: Paediatrics is out of the menu again');
    assert.equal(await pg.textContent('#forkToggle'), 'Customisations: on');
  } finally { await browser.close(); }
});

test('personas: their own data while on, the main data when the switch is off, and back', { skip: (!chromium && 'Playwright is not installed here') || (!built && 'the site is not built (_site)') }, async () => {
  const browser = await chromium.launch();
  try {
    const { pg } = await open(browser, '/fork/personas.html');
    const prefix = () => pg.evaluate(async (b) => (await import(b + '/js/config.js')).config.storePrefix, base);
    const title = () => pg.evaluate(async (b) => (await import(b + '/js/config.js?' + Math.random())).config.spreadsheetTitle, base);
    assert.equal(await pg.textContent('#pnActive'), 'Main (yours)');
    await pg.fill('#pnName', 'Test patient A');
    await pg.click('#pnAdd');
    await pg.click('button:has-text("Use Test patient A")');
    assert.equal(await pg.textContent('#pnActive'), 'Test patient A');
    assert.equal(await pg.textContent('#forkPersonaName'), 'Test patient A', 'the bar follows at once');
    const id = await pg.evaluate(() => localStorage.getItem('mykneescore.fork.persona'));
    assert.match(id, /^p[a-z0-9]{6}$/);
    await pg.goto(host + base + '/');
    assert.equal(await prefix(), `mykneescore-${id}`, 'on: the persona has its own app-data prefix');
    assert.equal(await title(), 'My Knee Score results (Test patient A)');
    assert.equal(await pg.textContent('#forkPersonaName'), 'Test patient A');
    await Promise.all([pg.waitForEvent('load'), pg.click('#forkToggle')]);
    assert.equal(await prefix(), 'mykneescore', 'off: the original\'s data');
    assert.equal(await title(), 'My Knee Score results');
    assert.equal(await pg.locator('#forkPersona').isVisible(), false, 'off: no persona in the bar');
    await Promise.all([pg.waitForEvent('load'), pg.click('#forkToggle')]);
    assert.equal(await prefix(), `mykneescore-${id}`, 'on again: the persona\'s data');
    assert.equal(await pg.textContent('#forkPersonaName'), 'Test patient A');
  } finally { await browser.close(); }
});
