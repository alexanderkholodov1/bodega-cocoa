// La base común de todas las páginas: los ajustes de cada persona (tema, letra, movimiento, enlaces, idioma), el menú ☰,
// «Volver» al lugar exacto de antes, preguntar antes de una acción con consecuencias y el aviso con «Deshacer».
// No sabe nada de reservas ni de inventario: app.js le pasa lo que necesita (las páginas de cada cuenta, cómo deshacer).

// ---------- ajustes: se guardan en este navegador y se aplican antes de dibujar (ver el script del <head>) ----------
const CLAVE = 'bc-ajustes';
export const PRED = { tema: 'sistema', letra: 'normal', movimiento: 'sistema', subrayar: false, idioma: 'es' };
export function ajustes() { try { return { ...PRED, ...JSON.parse(localStorage.getItem(CLAVE)) }; } catch { return { ...PRED }; } }
const mqOscuro = matchMedia('(prefers-color-scheme: dark)'), mqQuieto = matchMedia('(prefers-reduced-motion: reduce)');
export function aplicar(a = ajustes()) {
  const h = document.documentElement;
  h.dataset.theme = a.tema === 'sistema' ? (mqOscuro.matches ? 'dark' : 'light') : { claro: 'light', oscuro: 'dark', contraste: 'contraste' }[a.tema] || 'light';
  h.dataset.letra = a.letra;
  h.dataset.motion = a.movimiento === 'reducir' || (a.movimiento === 'sistema' && mqQuieto.matches) ? 'reducir' : 'normal';
  h.dataset.links = a.subrayar ? 'subrayar' : '';
}
// Al cambiar un ajuste se avisa con el evento «bc-ajustes»: lo que depende del tamaño de la letra se vuelve a medir
export function guardar(cambio) { const a = { ...ajustes(), ...cambio }; localStorage.setItem(CLAVE, JSON.stringify(a)); aplicar(a); dispatchEvent(new CustomEvent('bc-ajustes', { detail: a })); return a; }
mqOscuro.addEventListener('change', () => aplicar()); mqQuieto.addEventListener('change', () => aplicar());
// Con «reducir movimiento» (del sistema o elegido aquí) nada se anima
export const quieto = () => document.documentElement.dataset.motion === 'reducir';
aplicar();

// ---------- abrir y cerrar con movimiento: ventanas, el menú y las listas que se despliegan ----------
export function abrir(d) { if (d.open) return; d.classList.remove('cerrando'); d.showModal(); }
export function cerrar(d) {
  if (!d?.open) return Promise.resolve();
  if (quieto()) { d.close(); return Promise.resolve(); }
  d.classList.add('cerrando');
  return new Promise(ok => setTimeout(() => { d.close(); d.classList.remove('cerrando'); ok(); }, 170));
}
// Tocar fuera de una ventana (en su fondo) la cierra, como en cualquier aplicación
document.addEventListener('click', e => { const d = e.target; if (d instanceof HTMLDialogElement && d.open && d.dataset.fuera !== 'no') cerrar(d); });

// ---------- preguntar antes: el detalle de lo que va a pasar, y la acción escrita en el botón ----------
let dConfirma;
export function confirmar({ titulo, detalle = '', si = 'Confirmar', no = 'Cancelar', campo = null }) {
  if (!dConfirma) { dConfirma = document.createElement('dialog'); dConfirma.id = 'confirma'; dConfirma.className = 'ventana'; document.body.append(dConfirma); }
  const d = dConfirma;
  d.innerHTML = `<form method="dialog" class="modal-in"><h3>${titulo}</h3>${detalle ? `<div class="confirma-d">${detalle}</div>` : ''}
    ${campo ? `<label>${campo.etiqueta}<textarea name="campo" rows="2" placeholder="${campo.placeholder || ''}"></textarea></label><p class="err" hidden role="alert"></p>` : ''}
    <div class="row grupo"><button class="btn" value="si">${si}</button><button class="btn-3" value="no" formnovalidate>${no}</button></div></form>`;
  return new Promise(ok => {
    const f = d.querySelector('form');
    f.addEventListener('submit', e => {
      const v = e.submitter?.value;
      if (v === 'si' && campo?.obligatorio && !f.campo.value.trim()) { e.preventDefault(); const p = f.querySelector('.err'); p.hidden = false; p.textContent = campo.obligatorio; f.campo.focus(); return; }
      e.preventDefault(); cerrar(d).then(() => ok(v === 'si' ? (campo ? f.campo.value.trim() : true) : false));
    });
    d.addEventListener('cancel', e => { e.preventDefault(); cerrar(d).then(() => ok(false)); }, { once: true });
    abrir(d); (campo ? f.campo : f.querySelector('[value=si]')).focus();
  });
}

// ---------- el aviso de abajo, con «Deshacer» cuando la acción se puede revertir ----------
let tAviso, alDeshacer = null;
export function aviso(msg, deshacer) {
  const t = document.getElementById('toast'); if (!t) return;
  alDeshacer = deshacer || null;
  t.innerHTML = `<span></span>${deshacer ? '<button type="button" class="toast-x" data-deshacer>Deshacer</button>' : ''}`;
  t.firstChild.textContent = msg; t.classList.add('on');
  clearTimeout(tAviso); tAviso = setTimeout(() => { t.classList.remove('on'); alDeshacer = null; }, deshacer ? 9000 : 5200);
}
function deshacerYa() { const f = alDeshacer; if (!f) return; alDeshacer = null; clearTimeout(tAviso); document.getElementById('toast')?.classList.remove('on'); f(); }
document.addEventListener('click', e => { if (e.target.closest('[data-deshacer]')) deshacerYa(); });
// Ctrl+Z deshace la última acción mientras su aviso está a la vista (y no se está escribiendo en un campo)
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && alDeshacer && !e.target.closest?.('input, textarea')) { e.preventDefault(); deshacerYa(); } });

// ---------- «Volver»: al lugar exacto de antes (la dirección guarda los filtros; aquí, la posición) ----------
// La pila es de esta pestaña: una dirección abierta por enlace directo no tiene antes, y «Volver» lleva a su página madre.
const PILA = 'bc-pila', POS = 'bc-pos';
const leer = k => { try { return JSON.parse(sessionStorage.getItem(k)) || null; } catch { return null; } };
let pila = leer(PILA) || [], pos = leer(POS) || {};
const guardarPila = () => { sessionStorage.setItem(PILA, JSON.stringify(pila.slice(-60))); sessionStorage.setItem(POS, JSON.stringify(pos)); };
let hashVisto = location.hash;
// Antes de cambiar de dirección se anota dónde estaba la página; addEventListener('hashchange') llega después del cambio
addEventListener('scroll', () => { pos[hashVisto] = scrollY; }, { passive: true });
// Devuelve true si se llegó volviendo (la dirección nueva es la anterior de la pila): entonces se restaura su posición
export function alLlegar(h = location.hash) {
  pos[hashVisto] = scrollY;
  let volvio = false;
  if (pila.length > 1 && pila[pila.length - 2] === h) { pila.pop(); volvio = true; }
  else if (pila[pila.length - 1] !== h) pila.push(h);
  hashVisto = h; guardarPila();
  return volvio;
}
export const posicion = h => pos[h] ?? 0;
export const hayAntes = () => pila.length > 1;
export function volver(madre) {
  if (hayAntes()) return history.back();
  if (madre) { pila = []; location.replace(madre); }
}
export function reiniciarPila(h = location.hash) { pila = h ? [h] : []; hashVisto = h; guardarPila(); }
if (!pila.length || pila[pila.length - 1] !== location.hash) { pila.push(location.hash); guardarPila(); }

// ---------- el menú ☰: navegación, ajustes y la cuenta ----------
const OPCIONES = {
  tema: [['sistema', 'Del sistema'], ['claro', 'Claro'], ['oscuro', 'Oscuro'], ['contraste', 'Alto contraste']],
  letra: [['normal', 'Normal'], ['grande', 'Grande'], ['muy-grande', 'Muy grande']],
  movimiento: [['sistema', 'Del sistema'], ['normal', 'Con movimiento'], ['reducir', 'Reducido']],
};
const grupo = (k, titulo, a) => `<fieldset class="seg-f"><legend>${titulo}</legend><div class="seg3">${OPCIONES[k].map(([v, t]) => `<label><input type="radio" name="aj-${k}" data-ajuste="${k}" value="${v}" ${a[k] === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
let fuenteMenu = () => ({ nav: [], cuenta: [] });
export const menuDe = f => { fuenteMenu = f; };
let dMenu;
export function abrirMenu() {
  if (!dMenu) { dMenu = document.createElement('dialog'); dMenu.id = 'menu-panel'; dMenu.className = 'cajon'; dMenu.setAttribute('aria-label', 'Menú'); document.body.append(dMenu); }
  const a = ajustes(), { nav = [], cuenta = [], titulo = 'Menú' } = fuenteMenu();
  const enlace = x => x.act ? `<button type="button" data-act="${x.act}" data-cerrar-menu>${x.t}</button>`
    : `<a href="${x.h}" ${x.actual ? 'aria-current="page"' : ''}>${x.t}${x.n ? ` <span class="count">${x.n}</span>` : ''}</a>`;
  dMenu.innerHTML = `<div class="cajon-in"><header><b>${titulo}</b><button type="button" class="icon-btn" data-cerrar-menu aria-label="Cerrar el menú"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" stroke-width="2"/></svg></button></header>
    ${nav.length ? `<nav class="cajon-nav" aria-label="Ir a">${nav.map(enlace).join('')}</nav>` : ''}
    <section class="cajon-aj" aria-label="Ajustes"><h2>Ajustes</h2>${grupo('tema', 'Tema', a)}${grupo('letra', 'Tamaño de la letra', a)}${grupo('movimiento', 'Movimiento', a)}
      <label class="chk"><input type="checkbox" data-ajuste="subrayar" ${a.subrayar ? 'checked' : ''}><span>Subrayar los enlaces</span></label>
      <fieldset class="seg-f"><legend>Idioma</legend><div class="seg3"><label><input type="radio" name="aj-idioma" value="es" checked><span>Español</span></label><label class="off"><input type="radio" name="aj-idioma" value="en" disabled><span>English</span></label></div><small>El inglés llega en la versión completa.</small></fieldset>
      <small>Se guardan en este navegador.</small></section>
    ${cuenta.length ? `<nav class="cajon-nav cajon-cta" aria-label="Tu cuenta">${cuenta.map(enlace).join('')}</nav>` : ''}</div>`;
  abrir(dMenu); document.getElementById('menu')?.setAttribute('aria-expanded', 'true');
  dMenu.addEventListener('close', () => document.getElementById('menu')?.setAttribute('aria-expanded', 'false'), { once: true });
  dMenu.querySelector('[aria-current]')?.focus();
}
document.addEventListener('click', e => {
  if (e.target.closest('#menu')) return abrirMenu();
  if (e.target.closest('[data-cerrar-menu]') || (dMenu?.open && e.target.closest('#menu-panel a'))) cerrar(dMenu);
});
document.addEventListener('change', e => {
  const k = e.target.dataset?.ajuste; if (!k) return;
  guardar({ [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
});
