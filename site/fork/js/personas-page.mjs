// The personas page (site/fork/personas.html): add, pick, rename and remove personas (names and ids in this browser
// only; persona.mjs). Picking one changes which data every page reads and saves from then on. Removing one takes it off
// this list only: its spreadsheets stay in Drive until deleted there. Only in the fork; see FORK.md.
import { MAIN, listPersonas, savePersonas, setActive, activePersona, newId, cleanName, NAME_MAX } from './persona.mjs';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter((k) => k != null)); return n; };
const say = (t) => { $('pnStatus').textContent = t; };

function draw() {
  const list = listPersonas(), active = activePersona() || MAIN;
  $('pnActive').textContent = active.name;
  // The bar names the persona in use (toggle.js fills it when a page loads): keep it right here as it changes.
  const bar = document.getElementById('forkPersonaName'), link = document.getElementById('forkPersona');
  if (bar) bar.textContent = active.name;
  if (link) link.classList.toggle('fork-persona-other', active.id !== MAIN.id);
  const row = (p) => {
    const inUse = p.id === active.id;
    const li = el('li', { className: 'pn-row' + (inUse ? ' pn-in-use' : '') },
      el('span', { className: 'pn-name' }, p.name), inUse ? el('span', { className: 'pn-tag' }, 'in use') : null);
    if (!inUse) li.append(el('button', { type: 'button', className: 'pn-btn', onclick: () => { setActive(p.id); say(`${p.name} is in use. Pages you open now read and save ${p.id === MAIN.id ? 'your own data' : `${p.name}'s data`}.`); draw(); } }, `Use ${p.name}`));
    if (p.id !== MAIN.id) {
      li.append(el('button', { type: 'button', className: 'pn-btn pn-quiet', onclick: () => {
        const name = cleanName(prompt(`New name for ${p.name}`, p.name));
        if (!name) return;
        savePersonas(listPersonas().map((x) => (x.id === p.id ? { ...x, name } : x))); say(`Renamed to ${name}. Its spreadsheet keeps the name it was made with.`); draw();
      } }, 'Rename'));
      li.append(el('button', { type: 'button', className: 'pn-btn pn-quiet', onclick: () => {
        if (!confirm(`Take ${p.name} off this list? Its spreadsheets stay in your Google Drive until you delete them there.`)) return;
        if (inUse) setActive(MAIN.id);
        savePersonas(listPersonas().filter((x) => x.id !== p.id)); say(`${p.name} is off the list. Its spreadsheets are still in your Drive: "My Knee Score results (${p.name})" and the others made for it.`); draw();
      } }, 'Remove from this list'));
    }
    return li;
  };
  $('pnList').replaceChildren(row(MAIN), ...list.map(row));
}

function add() {
  const name = cleanName($('pnName').value);
  if (!name) { say('Give the persona a name first.'); return; }
  if (listPersonas().some((p) => p.name.toLowerCase() === name.toLowerCase())) { say(`There is already a persona called ${name}.`); return; }
  savePersonas([...listPersonas(), { id: newId(), name }]);
  $('pnName').value = '';
  say(`Added ${name}. Choose "Use ${name}" to switch to it.`);
  draw();
}

function start() {
  $('pnName').maxLength = NAME_MAX;
  $('pnAdd').addEventListener('click', add);
  $('pnName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
  draw();
}
const on = () => !document.documentElement.classList.contains('fork-off');
if (document.getElementById('pnList')) {
  if (on()) start();
  else document.addEventListener('fork-customisations', (e) => { if (e.detail.on) location.reload(); });
}
