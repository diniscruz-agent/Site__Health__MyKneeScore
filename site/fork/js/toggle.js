// The customisations switch in the fork bar (Dinis, 17 Dec 2026: "the customisations need to be 100% reversible with
// that toggle"). Off: this copy behaves as the original (the full top menu, no check-in); on (the default): Dinis's
// changes. Kept in this browser only (localStorage, no data). Loaded in <head> so the page never shows the wrong state.
// Only in the fork diniscruz-agent/Site__Health__MyKneeScore; see FORK.md.
(function () {
  var KEY = 'mykneescore.fork.customisations', root = document.documentElement, off = false;
  try { off = localStorage.getItem(KEY) === 'off'; } catch (e) { /* storage blocked: customisations stay on */ }
  root.classList.toggle('fork-off', off);
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.getElementById('forkToggle');
    if (!b) return;
    function show() { var o = root.classList.contains('fork-off'); b.setAttribute('aria-pressed', String(!o)); b.textContent = 'Customisations: ' + (o ? 'off' : 'on'); }
    show();
    b.addEventListener('click', function () {
      var nowOff = !root.classList.contains('fork-off');
      try { if (nowOff) localStorage.setItem(KEY, 'off'); else localStorage.removeItem(KEY); } catch (e) { /* this page only */ }
      root.classList.toggle('fork-off', nowOff);
      show();
      document.dispatchEvent(new CustomEvent('fork-customisations', { detail: { on: !nowOff } }));
    });
  });
})();
