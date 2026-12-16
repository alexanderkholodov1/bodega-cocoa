// La base común de todas las páginas: los ajustes de cada persona (tema, letra, movimiento, enlaces, idioma), el menú ☰,
// «Volver» al lugar exacto de antes, preguntar antes de una acción con consecuencias y el aviso con «Deshacer».
// No sabe nada de reservas ni de inventario: app.js le pasa lo que necesita (las páginas de cada cuenta, cómo deshacer).
import { AUTOR, contactos } from './autor.js';

// Cuánto tiempo, como lo diría una persona: «45 min», «2 h 13 min», «1 día», «3 días». Un solo lugar para todo el portal.
export function duracion(ms) {
  const m = Math.max(1, Math.round(Math.abs(ms) / 60e3));
  if (m < 60) return `${m} min`;
  if (m < 1440) { const h = Math.floor(m / 60), r = m % 60; return `${h} h${r && h < 6 ? ` ${r} min` : ''}`; }
  const d = Math.round(m / 1440); return `${d} ${d === 1 ? 'día' : 'días'}`;
}
// Un WhatsApp como lo escriben las personas, en el formato que abre wa.me: «0991234567» o «099 123 4567» son de Ecuador
// (+593 99 123 4567); con «+» va tal cual. Devuelve '' si no parece un número de celular.
export function whatsapp(w) {
  const d = String(w || '').replace(/[^\d+]/g, '');
  if (/^09\d{8}$/.test(d)) return `+593 ${d.slice(1, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  if (/^5939\d{8}$/.test(d)) return `+593 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8)}`;
  if (/^\+\d{10,15}$/.test(d)) return String(w).trim();
  return '';
}
export const hace = t => (Date.now() - t < 60e3 ? 'ahora' : `hace ${duracion(Date.now() - t)}`);

// ---------- ajustes: se guardan en este navegador y se aplican antes de dibujar (ver el script del <head>) ----------
const CLAVE = 'bc-ajustes';
export const PRED = { tema: 'sistema', letra: 100, movimiento: 'sistema', subrayar: false, espaciado: false, foco: false, idioma: 'es' };
// El tamaño de la letra es un porcentaje que elige la persona (de 80 a 200); los nombres de antes se convierten
const LETRA_ANTES = { normal: 100, grande: 112.5, 'muy-grande': 125 };
export const letraDe = v => Math.min(200, Math.max(80, +(LETRA_ANTES[v] ?? v) || 100));
export function ajustes() { try { const a = { ...PRED, ...JSON.parse(localStorage.getItem(CLAVE)) }; a.letra = letraDe(a.letra); return a; } catch { return { ...PRED }; } }
const mqOscuro = matchMedia('(prefers-color-scheme: dark)'), mqQuieto = matchMedia('(prefers-reduced-motion: reduce)');
export function aplicar(a = ajustes()) {
  const h = document.documentElement;
  h.dataset.theme = a.tema === 'sistema' ? (mqOscuro.matches ? 'dark' : 'light') : { claro: 'light', oscuro: 'dark', contraste: 'contraste' }[a.tema] || 'light';
  h.style.setProperty('--t-root', `${letraDe(a.letra)}%`);
  h.dataset.espaciado = a.espaciado ? 'amplio' : ''; h.dataset.foco = a.foco ? 'fuerte' : '';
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
    : `<a href="${x.h}" ${x.actual ? 'aria-current="page"' : ''}>${x.t}${x.n ? ` <span class="count">${x.n}${x.q ? ` ${x.q}` : ''}</span>` : ''}</a>`;
  dMenu.innerHTML = `<div class="cajon-in"><header><b>${titulo}</b><button type="button" class="icon-btn" data-cerrar-menu aria-label="Cerrar el menú"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" stroke-width="2"/></svg></button></header>
    ${nav.length ? `<nav class="cajon-nav" aria-label="Ir a">${nav.map(enlace).join('')}</nav>` : ''}
    <div class="cajon-aj"><button type="button" class="btn-2 wide" data-abrir-ajustes>Ajustes</button><button type="button" class="btn-3 wide" data-abrir-soporte>Soporte técnico</button></div>
    ${cuenta.length ? `<nav class="cajon-nav cajon-cta" aria-label="Tu cuenta">${cuenta.map(enlace).join('')}</nav>` : ''}</div>`;
  abrir(dMenu); document.getElementById('menu')?.setAttribute('aria-expanded', 'true');
  dMenu.addEventListener('close', () => document.getElementById('menu')?.setAttribute('aria-expanded', 'false'), { once: true });
  dMenu.querySelector('[aria-current]')?.focus();
}

// ---------- la ventana de ajustes: apariencia, letra, movimiento, lectura, idioma y tu perfil ----------
let dAjustes;
function cuerpoAjustes() {
  const a = ajustes(), { perfil } = fuenteMenu();
  return `<form method="dialog" class="modal-in aj-v"><header class="aj-cab"><h3>Ajustes</h3><button type="button" class="icon-btn" data-cerrar-ajustes aria-label="Cerrar los ajustes"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" stroke-width="2"/></svg></button></header>
    ${grupo('tema', 'Apariencia', a)}
    <fieldset class="seg-f aj-letra"><legend>Tamaño de la letra</legend>
      <div class="aj-fila"><button type="button" class="btn-3 sm" data-letra-paso="-5" aria-label="Letra más pequeña">A−</button>
        <input type="range" min="80" max="200" step="5" value="${a.letra}" data-ajuste="letra" aria-label="Tamaño de la letra, en porcentaje" aria-valuetext="${a.letra} por ciento">
        <button type="button" class="btn-3 sm" data-letra-paso="5" aria-label="Letra más grande">A+</button>
        <label class="aj-num"><input type="number" min="80" max="200" step="5" value="${a.letra}" data-ajuste="letra" aria-label="Porcentaje"> %</label></div>
      <p class="aj-muestra">Así se lee el texto del portal.</p>
      <button type="button" class="btn-3 sm" data-letra-paso="0" ${a.letra === 100 ? 'disabled' : ''}>Volver al 100 %</button></fieldset>
    ${grupo('movimiento', 'Movimiento', a)}
    <fieldset class="seg-f"><legend>Lectura y accesibilidad</legend>
      <label class="chk"><input type="checkbox" data-ajuste="subrayar" ${a.subrayar ? 'checked' : ''}><span>Subrayar los enlaces</span></label>
      <label class="chk"><input type="checkbox" data-ajuste="espaciado" ${a.espaciado ? 'checked' : ''}><span>Más espacio entre letras y líneas</span></label>
      <label class="chk"><input type="checkbox" data-ajuste="foco" ${a.foco ? 'checked' : ''}><span>Marcar más fuerte dónde está el teclado</span></label></fieldset>
    <fieldset class="seg-f"><legend>Idioma</legend><div class="seg3"><label><input type="radio" name="aj-idioma" value="es" checked><span>Español</span></label><label><input type="radio" name="aj-idioma" value="en" data-completa="El portal en inglés" data-completa-d="Toda la plataforma, los correos y los comprobantes en inglés, para estudiantes de intercambio y profesores visitantes."><span>English</span></label></div></fieldset>
    ${perfil ? `<fieldset class="seg-f"><legend>Tu perfil</legend><a class="btn-3" href="${perfil}" data-cerrar-ajustes>Mi perfil: tus datos y tu WhatsApp</a></fieldset>` : ''}
    <p class="small">Se guardan en este navegador y se aplican en todas las páginas.</p>
    <div class="row grupo"><button class="btn" value="ok">Listo</button><button type="button" class="btn-3" data-ajustes-pred>Volver a lo predeterminado</button></div></form>`;
}
export function abrirAjustes() {
  if (!dAjustes) { dAjustes = document.createElement('dialog'); dAjustes.id = 'ajustes-v'; dAjustes.className = 'ventana'; dAjustes.setAttribute('aria-label', 'Ajustes'); document.body.append(dAjustes); }
  dAjustes.innerHTML = cuerpoAjustes(); if (dMenu?.open) cerrar(dMenu); abrir(dAjustes); dAjustes.querySelector('input:checked')?.focus();
}
// Al cambiar algo, los controles de la ventana se ponen al día en su lugar: no se redibuja, así el foco del teclado
// sigue donde estaba (y un campo que pierde el foco no se borra mientras se usa)
function redibujarAjustes() {
  if (!dAjustes?.open) return; const a = ajustes();
  dAjustes.querySelectorAll('[data-ajuste]').forEach(el => { const k = el.dataset.ajuste;
    if (el.type === 'checkbox') el.checked = !!a[k]; else if (el.type === 'radio') el.checked = el.value === a[k];
    else if (k === 'letra' && el !== document.activeElement) { el.value = a.letra; if (el.type === 'range') el.setAttribute('aria-valuetext', `${a.letra} por ciento`); } });
  const cien = dAjustes.querySelector('[data-letra-paso="0"]'); if (cien) cien.disabled = a.letra === 100;
}

// ---------- lo que viene: el candado rojo ----------
// Lo que no entra en esta versión se ve completo, con un candado rojo. Cualquier control con data-completa="Qué es" lo
// lleva (lo dibuja el CSS) y abre esta ventana: se desbloquea si se sigue trabajando con el autor. Nunca «no funciona».
// data-completa-d agrega una línea sobre qué hacer mientras tanto.
let dCompleta;
// Invitar a seguir con el autor es para la bodega (el administrador) y para quien lee las páginas públicas; no para un
// estudiante que usa el portal
const paraLaBodega = () => !document.getElementById('portal') || document.body.classList.contains('adm');
export function versionCompleta(que, mientras = '') {
  if (!dCompleta) { dCompleta = document.createElement('dialog'); dCompleta.id = 'completa'; dCompleta.className = 'ventana'; document.body.append(dCompleta); }
  dCompleta.innerHTML = `<form method="dialog" class="modal-in completa"><p class="completa-et"><span class="candado-i" aria-hidden="true"></span>Trabajo a futuro</p><h3>${que}</h3>
    ${mientras ? `<p>${mientras}</p>` : ''}<p class="small">Está prevista para la siguiente etapa de la plataforma. Lo que ves aquí muestra cómo se verá y cómo se usará.</p>
    <div class="row grupo">${paraLaBodega() ? '<button type="button" class="btn" data-abrir-soporte>Contactar al autor</button>' : ''}<button class="${paraLaBodega() ? 'btn-3' : 'btn'}" value="ok">Entendido</button></div></form>`;
  abrir(dCompleta); dCompleta.querySelector('.btn').focus();
}
// Soporte técnico: quién hizo la plataforma y cómo pedirle ayuda (pasar los datos del sistema anterior, ajustes, algo
// que no funciona). Está en el menú de todas las páginas.
let dSoporte;
export function abrirSoporte() {
  if (!dSoporte) { dSoporte = document.createElement('dialog'); dSoporte.id = 'soporte'; dSoporte.className = 'ventana'; dSoporte.setAttribute('aria-label', 'Soporte técnico'); document.body.append(dSoporte); }
  dSoporte.innerHTML = `<form method="dialog" class="modal-in soporte"><p class="completa-et">Soporte técnico</p><h3>${AUTOR.nombre}</h3>
    <p>Diseñó y construyó la plataforma de la Bodega COCOA. Escríbele para:</p>
    <ul><li>Pasar en un solo paso los datos del sistema anterior: inventario, cuentas e historial.</li><li>Sumar lo que está previsto para la siguiente etapa.</li><li>Ajustar la plataforma a cómo trabaja la bodega, o avisar de algo que no funciona.</li></ul>
    <dl class="kv contacto">${contactos().map(([t, v, h]) => `<div><dt>${t}</dt><dd><a href="${h}" ${h.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener"'}>${v}</a></dd></div>`).join('')}</dl>
    <div class="row grupo"><a class="btn" href="${contactos()[0][2]}">Escribirle un correo</a><button class="btn-3" value="ok">Cerrar</button></div></form>`;
  for (const d of [dMenu, dCompleta]) if (d?.open) cerrar(d);
  abrir(dSoporte); dSoporte.querySelector('.btn').focus();
}
// El pie de la portada y de las funciones muestra el contacto del autor desde AUTOR
for (const el of document.querySelectorAll('[data-autor-contacto]')) el.innerHTML = `Contacto del autor: ${contactos().map(([t, v, h]) => `<a href="${h}" ${h.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener"'} title="${t}">${t === 'Correo' ? v : t}</a>`).join(' · ')}`;
document.addEventListener('click', e => {
  if (e.target.closest('[data-abrir-soporte]')) { e.preventDefault(); return abrirSoporte(); }
  const c = e.target.closest('[data-completa]'); if (c) { e.preventDefault(); return versionCompleta(c.dataset.completa, c.dataset.completaD || ''); }
  if (e.target.closest('[data-abrir-ajustes]')) { e.preventDefault(); return abrirAjustes(); }
  if (e.target.closest('[data-cerrar-ajustes]')) return cerrar(dAjustes);
  if (e.target.closest('[data-ajustes-pred]')) { guardar({ ...PRED }); return redibujarAjustes(); }
  const p = e.target.closest('[data-letra-paso]'); if (p) { const n = +p.dataset.letraPaso; guardar({ letra: n ? letraDe(ajustes().letra + n) : 100 }); return redibujarAjustes(); }
});
document.addEventListener('click', e => {
  if (e.target.closest('#menu')) return abrirMenu();
  if (e.target.closest('[data-cerrar-menu]') || (dMenu?.open && e.target.closest('#menu-panel a'))) cerrar(dMenu);
});
document.addEventListener('change', e => {
  const k = e.target.dataset?.ajuste; if (!k) return;
  guardar({ [k]: e.target.type === 'checkbox' ? e.target.checked : k === 'letra' ? letraDe(e.target.value) : e.target.value }); redibujarAjustes();
});
// El deslizador de la letra se aplica mientras se mueve
document.addEventListener('input', e => { if (e.target.dataset?.ajuste === 'letra' && e.target.type === 'range') { guardar({ letra: letraDe(e.target.value) }); const n = dAjustes?.querySelector('.aj-num input'); if (n) n.value = e.target.value; } });
// Enter en el porcentaje lo aplica sin cerrar la ventana
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('.aj-num input')) { e.preventDefault(); guardar({ letra: letraDe(e.target.value) }); e.target.value = letraDe(e.target.value); redibujarAjustes(); } });
