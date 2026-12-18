// The customisations switch in the fork bar (Dinis, 17 Dec 2026: "the customisations need to be 100% reversible with
// that toggle"). Off: this copy behaves as the original (the full top menu, no check-in); on (the default): Dinis's
// changes. Kept in this browser only (localStorage, no data). Loaded in <head> so the page never shows the wrong state.
// Only in the fork diniscruz-agent/Site__Health__MyKneeScore; see FORK.md.
// It also names the persona in use in the bar (site/fork/js/persona.mjs keeps the list), and reloads the page when the
// switch changes which persona's data the page should use, since every page reads its persona when it loads.
(function () {
  var KEY = 'mykneescore.fork.customisations', root = document.documentElement, off = false;
  function personaName() {
    try {
      var id = localStorage.getItem('mykneescore.fork.persona'), list = JSON.parse(localStorage.getItem('mykneescore.fork.personas') || '[]');
      for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id && /^p[a-z0-9]{6}$/.test(id)) return String(list[i].name || '').slice(0, 30);
    } catch (e) { /* none */ }
    return '';
  }
  try { off = localStorage.getItem(KEY) === 'off'; } catch (e) { /* storage blocked: customisations stay on */ }
  root.classList.toggle('fork-off', off);
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.getElementById('forkToggle'), pn = document.getElementById('forkPersonaName'), pl = document.getElementById('forkPersona');
    var other = personaName();
    if (pn && other) { pn.textContent = other; if (pl) pl.classList.add('fork-persona-other'); }
    if (!b) return;
    function show() { var o = root.classList.contains('fork-off'); b.setAttribute('aria-pressed', String(!o)); b.textContent = 'Customisations: ' + (o ? 'off' : 'on'); }
    show();
    b.addEventListener('click', function () {
      var nowOff = !root.classList.contains('fork-off');
      try { if (nowOff) localStorage.setItem(KEY, 'off'); else localStorage.removeItem(KEY); } catch (e) { /* this page only */ }
      root.classList.toggle('fork-off', nowOff);
      show();
      document.dispatchEvent(new CustomEvent('fork-customisations', { detail: { on: !nowOff } }));
      if (other) location.reload(); // this page read its persona's data when it loaded: reload it with the right one
    });
  });
})();
