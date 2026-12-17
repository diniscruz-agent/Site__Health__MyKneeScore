// Changed in the fork diniscruz-agent/Site__Health__MyKneeScore (17 Dec 2026): debug.css and requests.html are found
// from this module's own address, so the panel works under a base path too (see FORK.md).
// Debug mode: a panel on the right that pushes the page aside and shows every network call this page makes (the
// request and response, headers and bodies) and, beside them, what the site made of the data after decryption.
// Off unless this browser turned it on (/admin/requests.html, or ?debug=on; ?debug=off turns it off). Only the
// switch is kept (localStorage 'mykneescore.debug'); what the panel shows lives in this page's memory and is gone on
// reload. Access tokens are masked wherever they appear. Nothing is sent anywhere.
const KEY = 'mykneescore.debug', MAX = 300, CUT = 20000;
const entries = [];
let installed = false, panel = null, list = null, filter = '', seq = 0;
const opened = new Set(); // which items are open, kept across redraws

// The lasting switch is the button on /admin/requests.html. ?debug=on turns it on for this page load only and is
// taken out of the address; ?debug=off turns the lasting switch off (review MKS-17).
let onceOn = false, stopped = false;
export function debugOn() {
  try {
    const u = new URL(location.href), q = u.searchParams.get('debug');
    if (q === 'on') onceOn = true;
    if (q === 'off') localStorage.removeItem(KEY);
    if (q) { u.searchParams.delete('debug'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
    return onceOn || localStorage.getItem(KEY) === 'on';
  } catch { return false; }
}
export function setDebug(on) { try { if (on) localStorage.setItem(KEY, 'on'); else localStorage.removeItem(KEY); } catch { /* no storage */ } }

// Tokens never show: Google access tokens (ya29.), bearer values and token fields in bodies.
export function mask(s) {
  return String(s)
    .replace(/(Bearer\s+)[\w.~+/=-]+/gi, '$1[masked]')
    .replace(/ya29\.[\w.-]+/g, 'ya29.[masked]')
    .replace(/("?(?:access_token|refresh_token|id_token)"?\s*[:=]\s*"?)[^"&,\s}]+/gi, '$1[masked]');
}
// Key material never shows (review MKS-16): "raw" and "wrappedKey" anywhere, "sealed" in a record whose kind ends in
// "-key", and a JWK's private or secret parts. JSON is masked by field; other text (a multipart upload) by pattern.
const JWK_SECRET = ['d', 'p', 'q', 'dp', 'dq', 'qi', 'k'];
function maskKeysIn(v) {
  if (Array.isArray(v)) return v.map(maskKeysIn);
  // A JSON document held as a string inside JSON is opened and masked too (review MKS-22).
  if (typeof v === 'string' && /^\s*[[{]/.test(v)) { try { return JSON.stringify(maskKeysIn(JSON.parse(v))); } catch { return v; } }
  if (!v || typeof v !== 'object') return v;
  const out = {}, isKey = typeof v.kind === 'string' && /-key$/.test(v.kind), isJwk = typeof v.kty === 'string';
  for (const [k, x] of Object.entries(v)) {
    if (k === 'raw' || k === 'wrappedKey' || (isKey && k === 'sealed') || (isJwk && JWK_SECRET.includes(k))) out[k] = '[masked]';
    else out[k] = maskKeysIn(x);
  }
  return out;
}
export function maskBody(text) {
  let s = String(text);
  try { s = JSON.stringify(maskKeysIn(JSON.parse(s)), null, 2); } catch { /* not JSON: masked by pattern below */ }
  s = s.replace(/("(?:raw|wrappedKey)"\s*:\s*)"[^"]*"/g, '$1"[masked]"');
  s = s.replace(/(\\"(?:raw|wrappedKey)\\"\s*:\s*)\\"[^\\"]*\\"/g, '$1\\"[masked]\\"'); // escaped, inside a string
  if (/"kty"\s*:/.test(s)) s = s.replace(/("(?:d|p|q|dp|dq|qi|k)"\s*:\s*)"[^"]*"/g, '$1"[masked]"');
  return mask(s);
}
const cut = (s) => (s.length > CUT ? s.slice(0, CUT) + `\n… (${s.length - CUT} more characters)` : s);
const headersOf = (h) => { try { return Object.fromEntries(new Headers(h || {}).entries()); } catch { return {}; } };
function bodyText(b) {
  if (b == null) return '';
  if (typeof b === 'string') return b;
  if (b instanceof URLSearchParams) return b.toString();
  if (b instanceof Blob) return `[${b.type || 'binary'} ${b.size} bytes]`;
  if (b instanceof FormData) return [...b.entries()].map(([k, v]) => `${k}=${typeof v === 'string' ? v : '[file]'}`).join('\n');
  return `[${Object.prototype.toString.call(b).slice(8, -1)}]`;
}

function push(e) {
  if (stopped) return; // after Sign out nothing more is recorded on this page (review MKS-23)
  entries.push(e); if (entries.length > MAX) entries.shift();
  if (panel) draw();
}

// What the site made of the data: called by the page after it decrypts or reads something.
export function debugLog(label, data) {
  if (!installed) return;
  let text; try { text = typeof data === 'string' ? data : JSON.stringify(data, null, 2); } catch { text = String(data); }
  push({ id: ++seq, kind: 'app', at: Math.round(performance.now()), label, body: cut(maskBody(text)) });
}

export function installDebug() {
  if (installed || !debugOn() || typeof globalThis.fetch !== 'function') return false;
  installed = true;
  const real = globalThis.fetch;
  globalThis.fetch = async function debugFetch(input, init = {}) {
    const req = input instanceof Request ? input : null;
    const url = req ? req.url : String(input), method = (init.method || req?.method || 'GET').toUpperCase();
    const e = { id: ++seq, kind: 'net', at: Math.round(performance.now()), method, url: mask(url),
      reqHeaders: mask(JSON.stringify(headersOf(init.headers || req?.headers), null, 2)), reqBody: cut(maskBody(bodyText(init.body))) };
    if (req && init.body == null) req.clone().text().then((t) => { e.reqBody = cut(maskBody(t)); if (panel) draw(); }, () => {}); // review MKS-18
    const t0 = performance.now();
    try {
      const res = await real.call(this, input, init);
      e.ms = Math.round(performance.now() - t0); e.status = res.status;
      e.resHeaders = mask(JSON.stringify(headersOf(res.headers), null, 2));
      push(e);
      res.clone().text().then((t) => { e.resBody = cut(maskBody(t)); if (panel) draw(); }, () => { e.resBody = '[unreadable]'; });
      return res;
    } catch (err) {
      e.ms = Math.round(performance.now() - t0); e.status = 'failed'; e.resBody = mask(String(err)); push(e);
      throw err;
    }
  };
  // Each observability note, as it was before sealing (sg-obs's sg:obs.sent event).
  document.addEventListener('sg:obs.sent', (ev) => debugLog(`Observability note (${ev.detail?.status})`, ev.detail?.note));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
  return true;
}

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
function block(title, text) { const d = el('div', 'dbg-block'); d.append(el('div', 'dbg-h', title), el('pre', 'dbg-pre', text || '(empty)')); return d; }

function mount() {
  const css = el('link'); css.rel = 'stylesheet'; css.href = new URL('../css/debug.css', import.meta.url).href; document.head.append(css);
  const tab = el('button', 'dbg-tab', 'Debug'); tab.type = 'button'; tab.setAttribute('aria-expanded', 'false'); tab.setAttribute('aria-controls', 'dbgPanel');
  panel = el('aside', 'dbg-panel'); panel.id = 'dbgPanel'; panel.setAttribute('aria-label', 'Debug: network and data'); panel.hidden = true;
  const head = el('div', 'dbg-top');
  const title = el('strong', null, 'Debug');
  const find = el('input', 'dbg-find'); find.type = 'search'; find.placeholder = 'Filter'; find.setAttribute('aria-label', 'Filter the calls');
  find.addEventListener('input', () => { filter = find.value.toLowerCase(); draw(); });
  const clear = el('button', 'dbg-btn', 'Clear'); clear.type = 'button'; clear.addEventListener('click', () => { entries.length = 0; draw(); });
  const save = el('button', 'dbg-btn', 'Save'); save.title = 'Saves a file with your results in clear (not encrypted)'; save.type = 'button'; save.addEventListener('click', () => {
    const a = el('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(entries, null, 1)], { type: 'application/json' }));
    a.download = 'mykneescore-debug.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  const off = el('button', 'dbg-btn', 'Turn off'); off.type = 'button'; off.addEventListener('click', () => { setDebug(false); location.reload(); });
  head.append(title, find, clear, save, off);
  const note = el('p', 'dbg-note', 'Every call this page makes, and the data after decryption. Kept in this page only; tokens and keys are masked. Save writes your results to a file in clear. ');
  const more = el('a', null, 'Requests to Google'); more.href = new URL('../admin/requests.html', import.meta.url).href; note.append(more);
  list = el('div', 'dbg-list');
  panel.append(head, note, list);
  tab.addEventListener('click', () => {
    const open = panel.hidden; panel.hidden = !open; tab.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('dbg-open', open); if (open) draw();
  });
  document.body.append(tab, panel);
}

function draw() {
  if (!panel || panel.hidden) return;
  const shown = entries.filter((e) => !filter || JSON.stringify(e).toLowerCase().includes(filter));
  list.replaceChildren(...shown.map((e) => {
    const d = el('details', `dbg-item dbg-${e.kind}`); d.open = opened.has(e.id);
    d.addEventListener('toggle', () => { if (d.open) opened.add(e.id); else opened.delete(e.id); });
    if (e.kind === 'app') {
      d.append(el('summary', null, `${e.at} ms · ${e.label}`), block('Data (after decryption)', e.body));
    } else {
      let where = e.url; try { const u = new URL(e.url, location.href); where = u.host + u.pathname; } catch { /* as is */ }
      d.append(el('summary', null, `${e.at} ms · ${e.method} ${where} · ${e.status ?? '…'} · ${e.ms ?? '…'} ms`),
        block('URL', e.url), block('Request headers', e.reqHeaders), block('Request body', e.reqBody),
        block('Response headers', e.resHeaders || ''), block('Response body', e.resBody ?? '(reading…)'));
    }
    return d;
  }));
}

export function debugEntries() { return entries.slice(); }

// Sign out: the panel forgets everything and debug mode goes off, so the next person here sees nothing (MKS-17).
export function debugReset() {
  entries.length = 0; opened.clear(); onceOn = false; stopped = true; setDebug(false);
  if (panel) { draw(); }
}
