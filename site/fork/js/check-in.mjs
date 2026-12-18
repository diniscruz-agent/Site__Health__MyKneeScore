// The check-in: every Short Knee Score question on one page, set to your last saved answers, so you change only what
// moved (Dinis, 17 Dec 2026: "I would like to see all the questions in one go, and I would like just to operate on a
// delta"); your details shown once, not asked again; and a 0 to 10 scale for each knee (0 to 2 discomfort, 3 to 6
// stiffness, 7 to 10 pain; Dinis chose these labels and both knees, 17 Dec 2026). Only in the fork
// diniscruz-agent/Site__Health__MyKneeScore (site/fork/; see FORK.md).
// The result is saved exactly as the original saves one (the same spreadsheet, label and answers, scored by the
// original's own score.mjs), so the original reads it too. The knee scale goes to a spreadsheet of its own, "My Knee
// Score knee scale", beside the original's. Everything is read and written in this browser and the person's own Drive.
import { questions } from '../../js/short-knee-score.mjs';
import { scoreOf, bandOf } from '../../js/score.mjs';
import { LABEL, errorText, enabled, openStore, connect, resume, newestFirst, showAccount } from '../../js/mks-store.mjs';
import { openProfile, readProfile, profileText } from '../../js/profile.mjs';
import { activePersona } from './persona.mjs';

export const SCALE_BANDS = Object.freeze([
  { id: 'discomfort', label: 'Discomfort', min: 0, max: 2 },
  { id: 'stiffness', label: 'Stiffness', min: 3, max: 6 },
  { id: 'pain', label: 'Pain', min: 7, max: 10 },
]);
export const SCALE_LABEL = 'My Knee Score knee scale';
// A persona's knee scale carries its name in the title, as its results do (review PS-R1).
const SCALE_SHEET = 'kneescale', SCALE_TITLE = (() => { const p = activePersona(); return p ? `My Knee Score knee scale (${p.name})` : 'My Knee Score knee scale'; })();
export const scaleQuestions = () => Object.freeze([
  { id: 'left', text: 'Left knee', type: 'number', optional: true, min: 0, max: 10, step: 1 },
  { id: 'right', text: 'Right knee', type: 'number', optional: true, min: 0, max: 10, step: 1 },
]);
export const bandWord = (n) => SCALE_BANDS.find((b) => n >= b.min && n <= b.max)?.label || '';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter((k) => k != null)); return n; };
const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const optionLabel = (q, v) => q.options.find((o) => o.value === v)?.label ?? '';

let store = null, last = null, lastScale = null, history = [], started = false;

// The questions, each with its choices; checked() reads the form.
function drawQuestions() {
  const box = $('ciQuestions');
  box.replaceChildren(...questions.map((q, i) => el('fieldset', { className: 'ci-q', id: `ciq-${q.id}` },
    el('legend', {}, el('span', { className: 'ci-num' }, `${i + 1}. `), q.text),
    el('div', { className: 'ci-opts' }, q.options.map((o) => el('label', { className: 'ci-opt' },
      el('input', { type: 'radio', name: q.id, value: String(o.value) }), el('span', {}, o.label)))),
    el('p', { className: 'ci-last', id: `cil-${q.id}` }))));
  const scale = $('ciScale');
  scale.replaceChildren(...scaleQuestions().map((q) => el('fieldset', { className: 'ci-q ci-scale', id: `cis-${q.id}` },
    el('legend', {}, q.text),
    el('div', { className: 'ci-bands' }, SCALE_BANDS.map((b) => el('div', { className: `ci-band ci-band-${b.id}` },
      el('div', { className: 'ci-band-keys' }, Array.from({ length: b.max - b.min + 1 }, (_, k) => b.min + k).map((n) => el('label', { className: 'ci-key' },
        el('input', { type: 'radio', name: `scale-${q.id}`, value: String(n), ariaLabel: `${n} out of 10, ${b.label.toLowerCase()}` }), el('span', { ariaHidden: 'true' }, String(n))))),
      el('span', { className: 'ci-band-label' }, `${b.label} ${b.min} to ${b.max}`)))),
    el('p', { className: 'ci-last', id: `cisl-${q.id}` }))));
  document.querySelectorAll('#ciForm input').forEach((i) => i.addEventListener('change', refresh));
}

function checked() {
  const a = {};
  for (const q of questions) { const v = document.querySelector(`input[name="${q.id}"]:checked`); a[q.id] = v ? Number(v.value) : null; }
  return a;
}
function checkedScale() {
  const s = {};
  for (const q of scaleQuestions()) { const v = document.querySelector(`input[name="scale-${q.id}"]:checked`); s[q.id] = v ? Number(v.value) : null; }
  return s;
}
function setChecked(name, value) {
  const i = document.querySelector(`input[name="${name}"][value="${value}"]`);
  if (i) i.checked = true;
}

// The score now, its change from the last saved one, and which answers moved.
function refresh() {
  const a = checked(), done = questions.every((q) => a[q.id] != null);
  let moved = 0;
  for (const q of questions) {
    const was = last?.answers?.[q.id], now = a[q.id], changed = last != null && now != null && now !== was;
    if (changed) moved++;
    $(`ciq-${q.id}`).classList.toggle('ci-changed', changed);
    $(`cil-${q.id}`).textContent = last ? `Last time (${day(last.savedAt)}): ${optionLabel(q, was) || 'not answered'}${changed ? '. Changed.' : ''}` : '';
  }
  const s = checkedScale();
  for (const q of scaleQuestions()) {
    const was = lastScale?.answers?.[q.id], changed = lastScale != null && s[q.id] != null && s[q.id] !== was;
    $(`cis-${q.id}`).classList.toggle('ci-changed', changed);
    $(`cisl-${q.id}`).textContent = lastScale && was != null ? `Last time (${day(lastScale.savedAt)}): ${was} out of 10, ${bandWord(was).toLowerCase()}${changed ? '. Changed.' : ''}` : '';
  }
  const out = $('ciScore');
  if (!done) { out.textContent = `Answer all ten questions to see your score (${questions.filter((q) => a[q.id] != null).length} of 10 answered).`; $('ciSave').disabled = true; return; }
  const score = scoreOf(a), band = bandOf(score).name;
  let text = `Score now: ${score} out of 100, ${band}.`;
  if (last) { const was = scoreOf(last.answers), d = score - was; text += ` Last saved: ${was} on ${day(last.savedAt)}; ${d === 0 ? 'no change' : `${d > 0 ? '+' : ''}${d}`}, ${moved} answer${moved === 1 ? '' : 's'} moved.`; }
  out.textContent = text;
  $('ciSave').disabled = !store?.signedInForSave;
}

// The story so far: each saved result, its score and how it moved from the one before.
function drawHistory() {
  const list = $('ciHistory');
  const rows = history.slice(0, 8);
  list.replaceChildren(...rows.map((r, i) => {
    const s = scoreOf(r.answers), before = rows[i + 1] || history[i + 1];
    const d = before ? s - scoreOf(before.answers) : null;
    const moved = before ? questions.filter((q) => r.answers[q.id] !== before.answers[q.id]).length : null;
    return el('li', {}, el('b', {}, `${day(r.savedAt)}: ${s}`), ` ${bandOf(s).name}`,
      d == null ? ' (first)' : ` (${d === 0 ? 'no change' : `${d > 0 ? '+' : ''}${d}`}, ${moved} answer${moved === 1 ? '' : 's'} moved)`);
  }));
  $('ciHistoryBox').hidden = rows.length === 0;
}

async function load(me) {
  showAccount(me);
  $('ciSignIn').hidden = true;
  $('ciStatus').textContent = 'Reading your last answers from your Google Drive...';
  try {
    history = newestFirst((await store.history()).filter((r) => r.answers && questions.every((q) => r.answers[q.id] != null)));
    last = history[0] || null;
    if (last) for (const q of questions) setChecked(q.id, last.answers[q.id]);
    try {
      const rows = await store.sheet(SCALE_SHEET, scaleQuestions(), { title: SCALE_TITLE }).list();
      lastScale = newestFirst(rows.filter((r) => r.label === SCALE_LABEL))[0] || null;
      if (lastScale) for (const q of scaleQuestions()) if (lastScale.answers[q.id] != null) setChecked(`scale-${q.id}`, lastScale.answers[q.id]);
    } catch { lastScale = null; }
    try {
      const p = await readProfile(openProfile(store), store);
      $('ciProfile').textContent = profileText(p) || 'No details saved yet.';
    } catch { $('ciProfile').textContent = 'Your details could not be read.'; }
    store.signedInForSave = true;
    $('ciStatus').textContent = last ? `Set to your answers of ${day(last.savedAt)}. Change only what moved, then save.` : 'No saved result yet: answer the ten questions, then save.';
  } catch (err) { $('ciStatus').textContent = `Your saved answers could not be read: ${errorText(err)}`; }
  drawHistory();
  refresh();
}

async function save() {
  const a = checked(), s = checkedScale();
  if (!questions.every((q) => a[q.id] != null)) return;
  const btn = $('ciSave'); btn.disabled = true;
  $('ciStatus').textContent = 'Saving to your Google Drive...';
  const savedAt = new Date().toISOString();
  const item = { id: crypto.randomUUID().replace(/-/g, ''), savedAt, label: LABEL, answers: a };
  try {
    await store.save(item);
    let scaleNote = '';
    if (s.left != null || s.right != null) {
      try {
        const row = { id: crypto.randomUUID().replace(/-/g, ''), savedAt, label: SCALE_LABEL, answers: { left: s.left, right: s.right } };
        await store.sheet(SCALE_SHEET, scaleQuestions(), { title: SCALE_TITLE }).save(row);
        lastScale = row; scaleNote = ' and your knee scale';
      } catch (err) { scaleNote = `; the knee scale was not saved (${errorText(err)})`; }
    }
    history = [item, ...history]; last = item;
    $('ciStatus').textContent = `Saved your result${scaleNote} on ${day(savedAt)}.`;
    drawHistory(); refresh();
  } catch (err) { $('ciStatus').textContent = `Not saved: ${errorText(err)}`; btn.disabled = false; }
}

async function start() {
  if (started) return;
  started = true;
  drawQuestions(); refresh();
  $('ciSave').addEventListener('click', save);
  if (!enabled()) { $('ciStatus').textContent = 'Saving works only on this copy\'s own address.'; return; }
  store = await openStore();
  if (!store) { $('ciStatus').textContent = 'Google sign-in did not load. You can still fill in the questions to see a score.'; return; }
  const me = await resume(store);
  if (me) return load(me);
  $('ciSignIn').hidden = false;
  $('ciStatus').textContent = 'Sign in to start from your last answers and to save.';
  $('ciGo').addEventListener('click', () => {
    $('ciGo').disabled = true;
    connect(store).then(load, (err) => { $('ciGo').disabled = false; $('ciStatus').textContent = errorText(err); });
  });
}
// Only while the customisations are on (site/fork/js/toggle.js); switched on later, it starts then.
const customisationsOn = () => !document.documentElement.classList.contains('fork-off');
if (typeof document !== 'undefined' && document.getElementById('ciForm')) {
  if (customisationsOn()) start();
  else document.addEventListener('fork-customisations', (e) => { if (e.detail.on) start(); });
}
