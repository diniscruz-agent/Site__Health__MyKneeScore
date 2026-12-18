// Personas (Dinis, 17 Dec 2026: "the mode of being able to test multiple users"; within one Google account, his choice):
// each persona keeps its own data under its own app-data prefix and its own results spreadsheet in the same Drive. The
// main persona is the original's data, unchanged. Only in the fork diniscruz-agent/Site__Health__MyKneeScore; see FORK.md.
// Kept in this browser only (localStorage): the list of personas (an id this page makes, and a name) and which one is in
// use. No health data. With the customisations switched off (site/fork/js/toggle.js), every page uses the main persona,
// exactly as the original (Dinis: "the customisations need to be 100% reversible with that toggle").
export const LIST_KEY = 'mykneescore.fork.personas';
export const ACTIVE_KEY = 'mykneescore.fork.persona';
const SWITCH_KEY = 'mykneescore.fork.customisations';
export const MAIN = Object.freeze({ id: 'main', name: 'Main (yours)' });
// A persona id: "p" and six lower-case letters or digits, no hyphen, so its app-data names (mykneescore-<id>-key.json...)
// can never equal another persona's or the main one's (store.mjs storeFiles).
export const ID = /^p[a-z0-9]{6}$/;
export const NAME_MAX = 30;

const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
export const newId = () => 'p' + Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');

export function listPersonas() {
  const ls = store(); if (!ls) return [];
  try {
    const raw = JSON.parse(ls.getItem(LIST_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((p) => p && ID.test(p.id) && cleanName(p.name)).map((p) => ({ id: p.id, name: cleanName(p.name) })) : [];
  } catch { return []; }
}
export function savePersonas(list) { const ls = store(); if (ls) ls.setItem(LIST_KEY, JSON.stringify(list.map((p) => ({ id: p.id, name: cleanName(p.name) })))); }
export function setActive(id) { const ls = store(); if (!ls) return; if (!id || id === MAIN.id) ls.removeItem(ACTIVE_KEY); else ls.setItem(ACTIVE_KEY, id); }

// The persona in use on this page: null for the main one, and always null while the customisations are off.
export function activePersona() {
  const ls = store(); if (!ls) return null;
  try {
    if (ls.getItem(SWITCH_KEY) === 'off') return null;
    const id = ls.getItem(ACTIVE_KEY);
    return listPersonas().find((p) => p.id === id) || null;
  } catch { return null; }
}

// What config.js takes from the persona in use: the original's values for the main one.
export function personaConfig(base) {
  const p = activePersona();
  if (!p) return { storePrefix: base.storePrefix, spreadsheetTitle: base.spreadsheetTitle };
  return { storePrefix: `${base.storePrefix}-${p.id}`, spreadsheetTitle: `${base.spreadsheetTitle} (${p.name})` };
}
