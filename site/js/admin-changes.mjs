// /admin/changes/: every recorded change from this build's /changes.json (written by .github/ci/build.mjs from the git
// history), grouped by version, newest first. Text only (textContent).
// Changed in the fork diniscruz-agent/Site__Health__MyKneeScore (17 Dec 2026): changes.json is found from this module's
// own address, so the page works under a base path too (see FORK.md).
const box = document.getElementById('ccAll');
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

async function show() {
  let data;
  try { const r = await fetch(new URL('../changes.json', import.meta.url), { cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status)); data = await r.json(); }
  catch { box.replaceChildren(el('p', null, 'The change list is made when the site is deployed; it could not be read here.')); return; }
  const groups = new Map();
  for (const c of data.changes || []) { if (!groups.has(c.version)) groups.set(c.version, []); groups.get(c.version).push(c); }
  if (!groups.size) { box.replaceChildren(el('p', null, 'No changes are recorded in this build.')); return; }
  const out = [];
  for (const [version, list] of groups) {
    const d = el('details', 'cc-ver'); if (!out.length) d.open = true;
    d.append(el('summary', null, `${version} · ${list[0].date} · ${list.length} change${list.length === 1 ? '' : 's'}`));
    const ul = el('ul');
    for (const c of list) {
      const li = el('li'); li.append(el('b', null, c.what), el('span', 'cc-commit', ` (${c.commit})`));
      if (c.detail) li.append(el('p', 'cc-detail', c.detail));
      ul.append(li);
    }
    d.append(ul); out.push(d);
  }
  box.replaceChildren(...out);
}
show();
