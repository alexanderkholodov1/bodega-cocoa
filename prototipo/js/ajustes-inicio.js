// Aplica los ajustes de la persona (tema, letra, movimiento, enlaces) antes de que la página se dibuje, para que no
// destelle el tema claro antes del oscuro. La lógica completa y el menú están en base.js; esto es solo el primer paso.
(function () {
  var a = {}; try { a = JSON.parse(localStorage.getItem('bc-ajustes')) || {}; } catch (e) {}
  var h = document.documentElement, mm = function (q) { return window.matchMedia && matchMedia(q).matches; }, t = a.tema || 'sistema';
  h.dataset.theme = t === 'sistema' ? (mm('(prefers-color-scheme: dark)') ? 'dark' : 'light') : ({ claro: 'light', oscuro: 'dark', contraste: 'contraste' })[t] || 'light';
  var L = { normal: 100, grande: 112.5, 'muy-grande': 125 }, n = Math.min(200, Math.max(80, +(L[a.letra] || a.letra) || 100));
  h.style.setProperty('--t-root', n + '%');
  h.dataset.espaciado = a.espaciado ? 'amplio' : ''; h.dataset.foco = a.foco ? 'fuerte' : '';
  h.dataset.motion = a.movimiento === 'reducir' || ((a.movimiento || 'sistema') === 'sistema' && mm('(prefers-reduced-motion: reduce)')) ? 'reducir' : 'normal';
  h.dataset.links = a.subrayar ? 'subrayar' : '';
})();
