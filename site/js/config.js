// My Knee Score's site configuration for the reused template modules (Site__Template__Health-Check, pinned in README).
// No secrets belong here: an OAuth client ID is public by design. Off config.origin, or with no clientId, the Google
// Drive panel stays hidden and the page works exactly as the original.
// Changed in the fork diniscruz-agent/Site__Health__MyKneeScore (17 Dec 2026): origin is the fork's own (GitHub Pages,
// served under /Site__Health__MyKneeScore/). clientId is upstream's Web client "health-mykneescore", to which Dinis added
// the origin https://diniscruz-agent.github.io (17 Dec 2026): the same Cloud project, so the fork reads the same Drive
// data (drive.file and drive.appdata are tied to the project, not the address). See FORK.md.
// Changed in the fork (18 Dec 2026): personas. storePrefix and spreadsheetTitle come from the persona in use
// (site/fork/js/persona.mjs): the original's values for the main persona and whenever the customisations are off.
import { personaConfig } from '../fork/js/persona.mjs';
const forPersona = personaConfig({ storePrefix: 'mykneescore', spreadsheetTitle: 'My Knee Score results' });
export const config = Object.freeze({
  mode: 'google',
  origin: 'https://diniscruz-agent.github.io',
  clientId: '374618197906-hn3p10b2k47hsb4d223l7hvuem9navgk.apps.googleusercontent.com',
  storePrefix: forPersona.storePrefix,
  spreadsheetTitle: forPersona.spreadsheetTitle,
  painTitle: 'My Knee Score (not used)',
  responseLabel: /^(Short Knee Score|My Knee Score profile)$/,
  productName: 'My Knee Score',
  // Phase one: no sharing with a doctor or anyone else (Dinis, 13 Dec 2026, cl-1.health.conductor's decisions.md 3dc1c55).
  sharing: false,
  // Keep the sign-in in this tab across a reload, sealed, for up to an hour (Dinis, 14 Dec 2026). privacy.html says so.
  staySignedIn: true,
});
