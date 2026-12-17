// My Knee Score's site configuration for the reused template modules (Site__Template__Health-Check, pinned in README).
// No secrets belong here: an OAuth client ID is public by design. Off config.origin, or with no clientId, the Google
// Drive panel stays hidden and the page works exactly as the original.
// Changed in the fork diniscruz-agent/Site__Health__MyKneeScore (17 Dec 2026): origin is the fork's own (GitHub Pages,
// served under /Site__Health__MyKneeScore/); clientId is empty until the fork has its own Google Web client for that
// origin (upstream's client is bound to the upstream origin). See FORK.md.
export const config = Object.freeze({
  mode: 'google',
  origin: 'https://diniscruz-agent.github.io',
  clientId: '',
  storePrefix: 'mykneescore',
  spreadsheetTitle: 'My Knee Score results',
  painTitle: 'My Knee Score (not used)',
  responseLabel: /^(Short Knee Score|My Knee Score profile)$/,
  productName: 'My Knee Score',
  // Phase one: no sharing with a doctor or anyone else (Dinis, 13 Dec 2026, cl-1.health.conductor's decisions.md 3dc1c55).
  sharing: false,
  // Keep the sign-in in this tab across a reload, sealed, for up to an hour (Dinis, 14 Dec 2026). privacy.html says so.
  staySignedIn: true,
});
