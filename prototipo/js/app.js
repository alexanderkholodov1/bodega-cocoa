// Prototipo de la plataforma de reservas de la Bodega COCOA (identidad USFQ).
// Contiene: las secciones de la portada (lo que la plataforma propone, desde las decisiones del cliente) y una
// demostración que funciona: catálogo, carrito y envío como estudiante; panel del día y aprobación como bodega.
// El estado vive en localStorage; dos pestañas abiertas se actualizan solas entre sí (evento storage).
// El catálogo del portal sale de catalogo.js: el del curso, desde Firebase, o el inventado de la demo.
import { CATEGORIAS, finSemestre, seedItems, seedUsers, seedReservations, workday, at, iso, DEMO_CAST } from './data.js';
import { cargarCatalogo } from './catalogo.js';
import * as nube from './nube.js';
import { PRODUCCION } from './firebase.js';
import * as A from './admin.js';
import * as P from './panel.js';
import * as Rt from './ruta.js';
import * as T from './tabla.js';
import * as PG from './paginas.js';
import * as GE from './gestion.js';
import * as BA from './base.js';
import { icono, tipoDe, dibujo } from './iconos.js';
import * as EV from './eventos.js';
import * as G from './graficas.js';
import * as RP from './reportes.js';
import { historial } from './historial-demo.js';
import { feriado } from './periodos.js';
import { transiciones } from './reloj.js';
import { mesRango, isoDia } from './disponibilidad.js';

// N: la sesión de una cuenta real (Firebase). Sin N, el portal es la demo en localStorage.
let N = null;

// La portada siempre muestra la demo; el portal carga el catálogo de la bodega desde Firebase.
const CAT = document.getElementById('portal') ? await cargarCatalogo() : { fuente: 'demo', categorias: CATEGORIAS, items: seedItems(), cast: DEMO_CAST };

const B = { name: 'Bodega COCOA', prefix: 'BC', receiptHead: 'USFQ · Bodega COCOA', receiptLogo: 'img/usfq-dark.svg' };
const KEY = `bodega-cocoa-prototipo-v7:${CAT.fuente}`; // cada catálogo guarda sus propias reservas
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HOLDING = ['revision', 'aprobada', 'curso', 'vencida'];
const STATES = {
  revision: ['Por aprobar', 'La bodega todavía no la aprueba'], aprobada: ['Aprobada', 'Lista para retirar'],
  curso: ['En curso', 'Los equipos están contigo'], vencida: ['Vencida', 'Pasó la hora de devolver'],
  devuelta: ['Devuelta', 'Todo de vuelta en su lugar'], rechazada: ['Rechazada', 'La bodega no pudo aprobarla'],
  cancelada: ['Cancelada', 'La cancelaste tú o la bodega'], noretiro: ['No retirada', 'Las unidades se liberaron'],
};

// ---------- estado ----------
function fresh() {
  const t1 = workday(1), inv = A.emptyInv();
  const users = seedUsers(), res = [...seedReservations(B.prefix, CAT.items, CAT.cast), ...historial({ prefix: B.prefix, items: CAT.items, users })];
  return { items: A.buildItems(CAT.items, inv), inv, outbox: A.sembrarAvisos(res, users, CAT.items), users, res, seq: 2700, eventos: EV.sembrar({ at, workday, items: CAT.items, cast: CAT.cast }),
    cart: { lines: [], from: at(t1, '09:00'), to: at(t1, '17:00'), motivo: '', nota: '' },
    view: null, me: null, page: 'catalogo', arrivedOnce: false, born: Date.now() };
}
let S = load();
// En la producción no se retoma una sesión demo guardada en este navegador
if (PRODUCCION) { S.view = null; S.me = null; }
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Date.now() - s.born < 6 * 36e5) { const inv = s.inv || A.emptyInv(); return { ...s, inv, outbox: s.outbox || [], eventos: s.eventos || EV.sembrar({ at, workday, items: CAT.items, cast: CAT.cast }), items: A.buildItems(CAT.items, inv) }; } } catch {}
  return fresh();
}
// Los artículos no se guardan: salen del catálogo más lo que la bodega cambió (S.inv), así una importación nueva se ve al recargar.
function save() { if (N) return; localStorage.setItem(KEY, JSON.stringify({ ...S, items: undefined })); }
addEventListener('storage', e => { if (N || e.key !== KEY || !e.newValue) return;
  const before = new Set(S.res.map(r => r.id)); const nuevo = JSON.parse(e.newValue); S = { ...nuevo, items: A.buildItems(CAT.items, nuevo.inv) };
  const nuevas = S.res.filter(r => !before.has(r.id));
  render(); nuevas.forEach(r => { flashRow(r.id); if (S.view === 'bodega') toast(`Nueva reserva ${r.code} de ${user(r.userId).name}. Llegó sola, sin recargar.`); });
});

const item = id => S.items.find(i => i.id === id);
const user = id => S.users.find(u => u.id === id) || { id, name: id, email: id, role: 'estudiante', state: 'activo', stars: null, incidents: [] };
const me = () => user(S.me || 'u-cam');
const overlaps = (r, from, to) => r.from < to && from < (r.state === 'vencida' || r.state === 'curso' ? Math.max(r.to, Date.now() + 864e5) : r.to);

function usable(it) { return it.type === 'cantidad' ? it.qty : it.units.filter(u => u.state === 'ok').length; }
// Con una cuenta real, lo apartado sale de disponibilidad/ (nube.js): un estudiante no ve las reservas de otros
const holds = id => (N?.holds?.get(id) || []).filter(h => h.from < h.to);
function freeCount(it, from, to, exceptId) {
  if (N) return Math.max(0, usable(it) - holds(it.id).filter(h => h.res !== exceptId && h.from < to && from < h.to).reduce((n, h) => n + (h.qty || 0), 0));
  let held = 0;
  for (const r of S.res) if (r.id !== exceptId && HOLDING.includes(r.state) && overlaps(r, from, to))
    for (const l of r.lines) if (l.itemId === it.id) held += l.qty;
  return Math.max(0, usable(it) - held);
}
function spaceTaken(it, from, to, exceptId) {
  if (N) return holds(it.id).some(h => h.res !== exceptId && h.from < to && from < h.to && !it.pcs);
  return S.res.some(r => r.id !== exceptId && HOLDING.includes(r.state) && overlaps(r, from, to) && r.spaces.some(s => s.itemId === it.id && !it.pcs));
}
function pcsTaken(it, from, to, exceptId) {
  const t = new Set();
  if (N) { holds(it.id).filter(h => h.res !== exceptId && h.from < to && from < h.to).forEach(h => (h.pcs || []).forEach(p => t.add(p))); return t; }
  for (const r of S.res) if (r.id !== exceptId && HOLDING.includes(r.state) && overlaps(r, from, to))
    for (const s of r.spaces) if (s.itemId === it.id) s.pcs.forEach(p => t.add(p));
  return t;
}

// ---------- formato ----------
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const pad = n => String(n).padStart(2, '0');
const hm = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const isToday = t => iso(new Date(t)) === iso(new Date());
const day = t => { const d = new Date(t); if (isToday(t)) return 'hoy'; if (iso(d) === iso(new Date(Date.now() + 864e5))) return 'mañana'; return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`; };
const dayLong = t => { const d = new Date(t); return `${DIAS_L[d.getDay()]} ${d.getDate()} de ${MESES_L[d.getMonth()]} de ${d.getFullYear()}`; };
const when = t => `${day(t)} ${hm(t)}`;
const ago = BA.hace;

const tag = s => `<span class="st st-${s}"><i aria-hidden="true"></i><b>${STATES[s][0]}</b></span>`;
function stars(v) {
  if (v == null) return '';
  const pct = (v / 5) * 100;
  return `<span class="stars" role="img" aria-label="${String(v).replace('.', ',')} de 5 estrellas"><span class="stars-bg">★★★★★</span><span class="stars-fg" style="width:${pct}%">★★★★★</span></span> <b class="code">${v.toFixed(1).replace('.', ',')}</b>`;
}
function squares(free, total) {
  if (total > 10) return `<span class="bar" aria-hidden="true"><i style="width:${(free / total) * 100}%"></i></span>`;
  const n = total;
  return `<span class="sq" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < free ? 'on' : ''}"></i>`).join('')}</span>`;
}
// Solo fotos reales de la bodega (las del catálogo del curso). Lo que no tiene foto, o cuya foto no carga, muestra el ícono
// dibujado de lo que es (iconos.js): nunca una foto de stock, un recuadro gris vacío ni un ícono roto.
const FOTOS_ROTAS = new Set();
const photo = (it, cls = '') => it.src && !FOTOS_ROTAS.has(it.src)
  ? `<img class="ph ${cls}" src="${esc(it.src)}" alt="${esc(it.alt || it.name)}" loading="lazy" width="960" height="720" data-ico="${tipoDe(it)}">`
  : icono(it, cls);
document.addEventListener('error', e => {
  const i = e.target; if (!(i instanceof HTMLImageElement) || !i.classList.contains('ph')) return;
  FOTOS_ROTAS.add(i.getAttribute('src'));
  const d = document.createElement('div'); d.className = i.className.replace('ph', 'ph ph-ico'); d.setAttribute('role', 'img'); d.setAttribute('aria-label', `${i.alt}, sin foto`); d.innerHTML = dibujo(i.dataset.ico); i.replaceWith(d);
}, true);
const wa = u => `https://wa.me/?text=${encodeURIComponent(`Hola ${u.name.split(' ')[0]}, te escribimos de la Bodega COCOA.`)}`;

// El aviso de abajo. Con antes (una foto del estado tomada antes de actuar), ofrece «Deshacer»: vuelve todo a esa foto.
function toast(msg, antes) { BA.aviso(msg, antes && !N ? () => restaurar(antes) : null); }
const foto = () => JSON.stringify({ res: S.res, users: S.users, inv: S.inv, outbox: S.outbox, seq: S.seq, eventos: S.eventos });
function restaurar(antes) {
  const o = JSON.parse(antes); Object.assign(S, o); S.items = A.buildItems(CAT.items, S.inv); A.ui.reasign = null; A.ui.edit = null;
  save(); update(); BA.aviso('Se deshizo. Todo quedó como estaba antes.');
}
function flashRow(id) { requestAnimationFrame(() => document.querySelectorAll(`[data-res="${id}"]`).forEach(e => { e.classList.remove('fresh'); void e.offsetWidth; e.classList.add('fresh'); })); }


// ---------- portada: cada sección es una decisión del cliente, mostrada con una pieza real del producto ----------
const FEATURES = [
  { id: 'carrito', title: 'Una reserva, <em>todo tu rodaje</em>', text: 'Cámara, micrófono, trípode y estudio, en un solo envío.', show: 'carrito' },
  { id: 'real', title: 'Lo que ves libre, <em>está libre</em>', text: 'Las unidades se apartan al enviar: dos personas nunca se quedan con la misma.', show: 'real' },
  { id: 'agrupado', title: 'Diecisiete visores, <em>un artículo</em>', text: 'Los modelos iguales son uno; cada unidad guarda su código y su estado.', show: 'agrupado' },
  { id: 'codigo', title: 'La <em>unidad exacta</em>', text: 'Se escanea lo que sale; si no coincide, se advierte antes de entregar.', show: 'codigo' },
  { id: 'vivo', title: 'La bodega, <em>en vivo</em>', text: 'Las reservas llegan solas, sin recargar. Aprobar, rechazar o modificar todo.', show: 'vivo' },
  { id: 'estados', title: 'Cada reserva <em>dice en qué va</em>', text: 'Ocho estados con nombre y forma propia.', show: 'estados' },
  { id: 'espacios', title: 'Espacios con <em>su computadora</em>', text: 'Laboratorio con la computadora exacta; algunos espacios, solo profesores.', show: 'pcs' },
  { id: 'comprobante', title: 'El <em>comprobante</em>', text: 'Sale al aprobar: se imprime, se sella y se firma.', show: 'comprobante' },
  { id: 'responsable', title: 'Cada préstamo <em>tiene responsable</em>', text: 'Calificación a mano en cada devolución, bloqueo hasta devolver y WhatsApp a un toque.', show: 'puntaje' },
  { id: 'reglas', title: 'Las reglas de la bodega, <em>en el sistema</em>', text: '', show: 'reglas' },
];
const ROADMAP = [ // lo mismo que lleva el candado en el portal (data-completa), en el mismo orden de importancia
  ['Etiquetas QR en cada pieza', 'Hojas listas para imprimir y pegar, de todo el inventario, por tandas o por unidad; se sabe cuáles ya se imprimieron.'],
  ['Entregar y devolver con la cámara', 'El celular lee la etiqueta: la plataforma sabe qué pieza exacta sale y vuelve, aunque dos equipos se llamen igual.'],
  ['Aprobar con el QR del comprobante', 'Quien llega en persona muestra su código y la bodega aprueba y entrega en el momento.'],
  ['Asistente de WhatsApp', 'Reservar, ver tus reservas y recibir los recordatorios desde WhatsApp.'],
  ['Panel avanzado de la bodega', 'Plazos, minutos de margen, horarios, límites por rol y cierres se ajustan sin tocar código.'],
  ['Migración en un paso', 'El inventario, las cuentas y el historial del sistema actual pasan a la plataforma de una sola vez.'],
  ['Entrar con la cuenta USFQ', 'Con Microsoft, coordinado con Tecnología.'],
  ['Mantenimiento preventivo y compras', 'Avisos por horas de uso, y estadísticas para invertir donde más se pide.'],
  ['En inglés', 'La plataforma, los correos y los comprobantes, para intercambio y profesores visitantes.'],
  ['Pruebas con la gente del COCOA', 'Sesiones con estudiantes, profesores y la bodega para pulir cada pantalla con su uso real.'],
];
// Compatibilidad: lo que se probó y cómo (docs/specs/portada.md)
const COMPAT = [
  ['Navegadores', 'Chrome, Edge, Firefox y Safari recientes: se prueba en los tres motores (el de Chrome y Edge, el de Firefox y el de Safari).'],
  ['Pantallas', 'Del teléfono (360 px) a la pantalla grande: la barra se pliega, las tablas pasan a tarjetas y el calendario se mide para caber.'],
  ['Teclado', 'Todo se alcanza con Tab y se activa con Enter; Escape cierra ventanas y menús; Ctrl K busca en todo.'],
  ['Lectores de pantalla', 'Cada botón dice qué hace, las gráficas dicen sus cifras y los avisos se leen solos.'],
  ['Ajustes de cada persona', 'Tema claro, oscuro o de alto contraste; letra de 80 % a 200 %; menos movimiento; enlaces subrayados.'],
  ['Conexión', 'Sin instalar nada: es una página web. Lo que se escribe se guarda aunque se recargue.'],
];
function landing() {
  const ic = $('[data-iconos]'); if (ic) ic.innerHTML = ['camara', 'microfono', 'tripode', 'luz', 'visor', 'computadora', 'lente', 'mezcladora', 'estudio'].map(t => `<span>${dibujo(t)}</span>`).join('');
  const cp = $('[data-compat]'); if (cp) cp.innerHTML = COMPAT.map(([t, d]) => `<article class="compat-i"><h3>${t}</h3><p>${d}</p></article>`).join('');
  const host = $('#features'); if (!host) return;
  host.innerHTML = FEATURES.map((f, i) => `<article class="tile t-${f.id}" id="f-${f.id}">
    <div class="tile-t"><span class="num"><b class="code">${String(i + 1).padStart(2, '0')}</b></span><h3>${f.title}</h3>${f.text ? `<p>${f.text}</p>` : ''}</div>
    <div class="tile-v"><span class="tone" aria-hidden="true"></span><div class="proof" data-show="${f.show}"></div></div></article>`).join('');
  const rm = $('#roadmap'); if (rm) rm.innerHTML = ROADMAP.map(([t, d]) => `<li><b><span class="candado-i" aria-hidden="true"></span>${t}</b><span>${d}</span></li>`).join('');
}

// ---------- portada: piezas vivas, cada una se puede tocar ----------
const LS = { cart: { fx3: 1, sm7: 2, tripode: 1 }, pcs: new Set(['PC-11', 'PC-12']), arrivals: 0 };
function unitInfo(code) {
  const q = item('quest'), u = q.units.find(x => x.code === code);
  if (u.state === 'mant') return `<b>${code}</b> · En mantenimiento desde el ${day(Date.now() - 4 * 864e5)}: la correa está rota. No se puede reservar hasta que la bodega la libere.`;
  if (u.state === 'danada') return `<b>${code}</b> · Dañada: el lente izquierdo está rayado. Salió del catálogo.`;
  const r = S.res.find(x => HOLDING.includes(x.state) && x.lines.some(l => l.units.includes(code)));
  if (r) return `<b>${code}</b> · Prestada a ${esc(user(r.userId).name)} (${r.code}). Vuelve ${day(r.to)} a las ${hm(r.to)}.`;
  const n = parseInt(code.slice(4), 10);
  return `<b>${code}</b> · Disponible. Último préstamo hace ${(n * 3) % 11 + 2} días, devuelto completo y a tiempo.`;
}
function miniCart() {
  const ids = ['fx3', 'sm7', 'tripode'], total = ids.reduce((a, id) => a + LS.cart[id], 0) + 1;
  return `<div class="mini-cart"><h4>Mi reserva <span class="small">· ${total} ${total === 1 ? 'artículo' : 'artículos'}, un solo envío</span></h4><ul>${ids.map(id => { const it = item(id);
    return `<li><span class="mc-ico">${dibujo(tipoDe(it))}</span><b>${it.name}</b><span class="stepper sm"><button data-x="cdec" data-id="${id}" aria-label="Uno menos de ${it.name}" ${LS.cart[id] <= 0 ? 'disabled' : ''}>−</button><b>${LS.cart[id]}</b><button data-x="cinc" data-id="${id}" aria-label="Uno más de ${it.name}" ${LS.cart[id] >= 4 ? 'disabled' : ''}>+</button></span></li>`; }).join('')}
    <li><span class="mc-ico">${dibujo('microfono')}</span><b>Estudio Podcast</b><span class="code">10:00–12:00</span></li></ul>
    <p class="small">Motivo: episodio piloto de Podcast II</p><a class="btn" href="app.html?cuenta=estudiante">Armar mi reserva</a></div>`;
}
function showcase() {
  const q = item('quest');
  document.querySelectorAll('[data-show]').forEach(el => {
    const k = el.dataset.show;
    if (k === 'estados') el.innerHTML = Object.keys(STATES).map(s => `<li class="st-row">${tag(s)}<span>${STATES[s][1]}</span></li>`).join('');
    if (k === 'agrupado') el.innerHTML = `<div class="mini-card">${photo(q)}<div><b>${q.name}</b><span class="code">17 unidades · un solo artículo</span>
      <div class="avail">${squares(12, 15)}<span>12 de 15 libres hoy</span></div>
      <div class="units" role="group" aria-label="Unidades de ${q.name}">${q.units.map(u => `<button class="code u-${u.state}" data-x="unit" data-id="${u.code}" aria-pressed="false">${u.code}</button>`).join('')}</div>
      <p class="unit-info small" aria-live="polite">Toca una unidad para ver dónde está.</p>
      <small class="legend"><i class="u-ok"></i>disponible <i class="u-mant"></i>mantenimiento <i class="u-danada"></i>dañada</small></div></div>`;
    if (k === 'codigo') el.innerHTML = `<div class="scan"><label for="try-code">Unidad asignada <b class="code">FX3-02</b></label>
      <div class="scan-in"><input id="try-code" class="code" data-x="code" value="FX3-03" autocomplete="off" spellcheck="false" aria-describedby="try-msg"><em>escanea o escribe</em></div>
      <p id="try-msg" class="warn" role="status">FX3-03 no es la unidad asignada. Entrega FX3-02 o cambia la asignación antes de continuar.</p></div>`;
    if (k === 'comprobante') el.innerHTML = receipt(S.res.find(r => r.id === 'r-luc'), true);
    if (k === 'puntaje') { const us = ['u-cam', 'u-val', 'u-mat', 'u-die'].map(user);
      el.innerHTML = us.map(u => `<li><button class="urow" data-x="user" aria-expanded="false"><span><b>${esc(u.name)}</b><small>${(u.calificaciones || []).length ? `${u.calificaciones.length} ${u.calificaciones.length > 1 ? 'calificaciones' : 'calificación'}` : 'Sin calificaciones'}${u.state !== 'activo' ? ` · <em class="ustate ${u.state}">${u.state}</em>` : ''}</small></span>${stars(u.stars)}</button>
        <div class="uinc" hidden>${(u.calificaciones || []).length ? `<ul>${u.calificaciones.map(c => `<li><b>${c.n}</b> · ${esc(c.por)}${c.nota ? `: ${esc(c.nota)}` : ''}</li>`).join('')}</ul><p>El puntaje es el promedio de estas calificaciones, que la bodega pone a mano al recibir cada devolución.</p>` : '<p>Sin calificaciones todavía: empieza en 5.</p>'}
        ${u.state !== 'activo' || u.incidents.length ? `<a class="wa" href="${wa(u)}" target="_blank" rel="noopener">Escribir por WhatsApp</a>` : ''}</div></li>`).join(''); }
    if (k === 'carrito') el.innerHTML = miniCart();
    if (k === 'real') el.innerHTML = `<div class="race"><div class="race-a"><small class="code">10:41:07 · Valentina</small><b>Grabadora Zoom H6</b><div class="avail">${squares(1, 3)}<span>1 de 3 libres</span></div><em class="ok">Reserva enviada: la unidad queda apartada</em></div>
      <div class="race-b"><small class="code">10:41:09 · Mateo</small><b>Grabadora Zoom H6</b><div class="avail">${squares(0, 3)}<span>Sin unidades libres para estas fechas</span></div><em class="err">Lo ve antes de enviar y elige otra fecha</em></div></div>`;
    if (k === 'pcs') { const lab = item('lab'), taken = new Set(['PC-03', 'PC-04', 'PC-05', 'PC-06', 'PC-07', 'PC-08']);
      el.innerHTML = `<div class="mini-lab">${photo(lab)}<div><b>${lab.name}</b><p class="small">10:30–12:30 · elige tus computadoras</p><div class="pcs">${lab.pcs.map(p => taken.has(p)
          ? `<button class="code" disabled title="Ocupada: taller de Andrés Vela">${p.slice(3)}</button>`
          : `<button class="code" data-x="pc" data-id="${p}" aria-pressed="${LS.pcs.has(p)}" aria-label="Computadora ${p}">${p.slice(3)}</button>`).join('')}</div>
        <p class="small pc-count" aria-live="polite">${LS.pcs.size ? `Elegiste ${LS.pcs.size} ${LS.pcs.size === 1 ? 'computadora' : 'computadoras'}: ${[...LS.pcs].sort().join(', ')}` : 'Elige al menos una: el laboratorio se reserva con la computadora exacta.'}</p>
        <p class="who-only"><b>Estudio de TV</b> · solo profesores</p></div></div>`; }
    if (k === 'vivo') { const rs = S.res.filter(r => HOLDING.includes(r.state)).slice(0, 4);
      el.innerHTML = `<div class="mini-panel"><div class="mp-h"><b>Panel del día</b><span class="live"><i></i>en vivo</span></div><ul class="mp-list">${rs.map(r => `<li><span class="code">${r.code}</span><b>${esc(user(r.userId).name)}</b>${tag(r.state)}</li>`).join('')}</ul>
        <button class="btn-2 sm" data-x="arrive">Simular: llega una reserva</button></div>`; }
    if (k === 'reglas') el.innerHTML = `<ul class="rules">
      <li><b class="code">08:30–17:20</b><span>Retiros y devoluciones, de lunes a viernes. Se reserva a cualquier hora.</span></li>
      <li><b class="code">24 h</b><span>Todas las horas en formato de 24 horas: nadie confunde la mañana con la tarde.</span></li>
      <li><b class="code">1 h</b><span>Puedes cancelar hasta una hora antes del retiro.</span></li>
      <li><b class="code">15 min</b><span>De margen para devolver, que la bodega ajusta hasta 30.</span></li>
      <li><b class="code">1 semestre</b><span>Duración máxima, según el motivo de cada reserva.</span></li>
      <li><b class="code">kits</b><span>Cada kit lleva su lista de pilas, cables y accesorios, que se revisa al volver.</span></li>
      <li><b class="code">mantenimiento</b><span>Una unidad en mantenimiento o dañada sale del catálogo hasta que la bodega la libere.</span></li></ul>`;
  });
}
const NAMES = [['Sofía Andrade', 'Canon EOS R6 · Trípode'], ['Martín Cueva', 'Meta Quest 2 × 4'], ['Ana Lucía Paz', 'Estudio Podcast · Shure SM7B × 2']];
document.addEventListener('click', e => {
  const b = e.target.closest('[data-x]'); if (!b || b.tagName === 'INPUT') return;
  const x = b.dataset.x, id = b.dataset.id;
  if (x === 'unit') { b.closest('.units').querySelectorAll('[aria-pressed=true]').forEach(o => o.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true');
    const p = b.closest('.mini-card').querySelector('.unit-info'); p.innerHTML = unitInfo(id); p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }
  if (x === 'cinc' || x === 'cdec') { LS.cart[id] = Math.max(0, Math.min(4, LS.cart[id] + (x === 'cinc' ? 1 : -1))); const host = b.closest('[data-show]'); host.innerHTML = miniCart(); host.querySelector(`[data-x="${x}"][data-id="${id}"]`)?.focus(); }
  if (x === 'pc') { LS.pcs.has(id) ? LS.pcs.delete(id) : LS.pcs.add(id); b.setAttribute('aria-pressed', LS.pcs.has(id));
    b.closest('.mini-lab').querySelector('.pc-count').textContent = LS.pcs.size ? `Elegiste ${LS.pcs.size} ${LS.pcs.size === 1 ? 'computadora' : 'computadoras'}: ${[...LS.pcs].sort().join(', ')}` : 'Elige al menos una: el laboratorio se reserva con la computadora exacta.'; }
  if (x === 'user') { const open = b.getAttribute('aria-expanded') === 'true'; b.setAttribute('aria-expanded', !open); b.nextElementSibling.hidden = open; }
  if (x === 'arrive') { const [n, what] = NAMES[LS.arrivals++ % NAMES.length], list = b.closest('.mini-panel').querySelector('.mp-list');
    list.insertAdjacentHTML('afterbegin', `<li class="fresh"><span class="code">${B.prefix}-${2800 + LS.arrivals}</span><b>${n}</b>${tag('revision')}</li>`);
    if (list.children.length > 5) list.lastElementChild.remove(); }
});
document.addEventListener('input', e => {
  const t = e.target; if (t.dataset.x !== 'code') return;
  const v = t.value.trim().toUpperCase(), msg = $('#try-msg'), box = t.closest('.scan-in');
  if (!v) { msg.className = 'small'; msg.textContent = 'Escanea o escribe el código de la unidad que entregas.'; box.dataset.ok = ''; return; }
  const ok = v === 'FX3-02'; box.dataset.ok = ok ? 'yes' : 'no';
  msg.className = ok ? 'okbox' : 'warn';
  msg.textContent = ok ? 'Coincide. Puedes entregar FX3-02.' : `${v} no es la unidad asignada. Entrega FX3-02 o cambia la asignación antes de continuar.`;
});

// Lo que lleva una reserva, en una línea: «Sony FX3 × 2 · Estudio de TV»
// Lo que se entregó: los códigos de las unidades; lo que se presta por cantidad (sin código), por su nombre
const entregado = r => { const u = r.lines.flatMap(l => l.units); return u.length ? u.join(', ') : listaRes(r); };
const listaRes = r => [...r.lines.map(l => `${item(l.itemId).name}${l.qty > 1 ? ' × ' + l.qty : ''}`), ...r.spaces.map(s => item(s.itemId).name)].join(' · ');

// ---------- mi perfil: lo de la propia cuenta, para cualquier rol ----------
const ROL_T = { estudiante: 'Estudiante', profesor: 'Profesor', admin: 'Administrador' };
const ESTADO_T = { activo: 'Activa', bloqueado: 'Bloqueada', suspendido: 'Suspendida', baja: 'Archivada' };
function perfilView() {
  const u = me(), admin = S.view === 'bodega', mias = S.res.filter(r => r.userId === u.id), t = A.tiempo(u);
  const n = est => mias.filter(r => est.includes(r.state)).length;
  const mk = (txt, num, h) => `<a class="mk" href="${h}"><b>${num}</b><span>${txt}</span></a>`;
  const kp = admin ? '' : `<div class="mini-kpis">${mk('Reservas', mias.length, Rt.href('mis'))}${mk('Por aprobar', n(['revision']), Rt.href('mis', null, { estado: 'revision' }))}${mk('Por retirar', n(['aprobada']), Rt.href('mis', null, { estado: 'aprobada' }))}${mk('En curso', n(['curso']), Rt.href('mis', null, { estado: 'curso' }))}${n(['vencida']) ? mk('Vencidas', n(['vencida']), Rt.href('mis', null, { estado: 'vencida' })) : ''}${mk('Historial', n(['devuelta', 'rechazada', 'cancelada', 'noretiro']), Rt.href('mis', null, { estado: 'devuelta,rechazada,cancelada,noretiro' }))}</div>`;
  const estado = u.state === 'activo' ? 'Activa' : `${ESTADO_T[u.state]}${u.state === 'bloqueado' ? ': tienes una devolución vencida; se desbloquea al devolverla.' : u.state === 'suspendido' && u.suspension ? `: ${esc(u.suspension)}` : ''}`;
  return PG.cabeza('Mi perfil', `${ROL_T[u.role] || u.role} · ${esc(u.email)}`, `<button class="btn-2" data-act="logout">Cambiar de cuenta</button>`) + `<div class="dt-main">${kp}
    <div class="dt"><div class="dt-main"><section class="dc"><header><h2>Tus datos</h2></header><div class="dc-b"><dl class="kv"><div><dt>Nombre</dt><dd>${esc(u.name)}</dd></div><div><dt>Correo</dt><dd class="correo">${esc(u.email).replace('@', '<wbr>@')}</dd></div>
      <div><dt>Rol</dt><dd>${ROL_T[u.role] || u.role}</dd></div><div><dt>En la bodega desde</dt><dd>${t.desde}</dd></div><div><dt>Estado de la cuenta</dt><dd>${estado}</dd></div></dl>
      <form class="fm" data-form="perfil-wa"><label>WhatsApp <small>la bodega te escribe aquí si falta algo de un préstamo</small><input name="wa" type="tel" value="${esc(u.wa || '')}" placeholder="+593 99 000 0000" autocomplete="tel"></label><div class="row grupo"><button class="btn">Guardar</button><button type="button" class="btn-3" data-completa="Reservar y recibir avisos por WhatsApp" data-completa-d="Un asistente en WhatsApp para reservar, ver tus reservas y recibir los recordatorios. Hoy los avisos llegan a tu correo.">Reservar por WhatsApp</button></div></form></div></section></div>
      ${N ? `<form class="fm" data-form="perfil-clave"><label>Contraseña nueva <small>al menos 6 caracteres; cambia la inicial que te dio la bodega</small><input name="pass" type="password" autocomplete="new-password"></label><label>Repítela<input name="pass2" type="password" autocomplete="new-password"></label><div class="row grupo"><button class="btn-2">Cambiar mi contraseña</button></div></form>` : ''}
    <aside class="dt-side">${S.view === 'bodega' ? '' : PG.contactoBodega()}<section class="dc"><header><h2>Ajustes</h2></header><div class="dc-b"><p class="small">Apariencia, tamaño de la letra, movimiento, lectura e idioma. Se guardan en este navegador.</p><div class="grupo"><button class="btn-2" type="button" data-abrir-ajustes>Abrir los ajustes</button></div></div></section>
      ${admin ? `<section class="dc"><header><h2>Tu cuenta en el panel</h2></header><div class="dc-b"><p class="small">Ahí ves tu historial y lo que otros administradores ven de tu cuenta.</p><div class="grupo"><a class="btn-3" href="${Rt.href('cuenta', u.id)}">Ver en Cuentas</a></div></div></section>` : ''}</aside></div></div>`;
}

// ---------- comprobante ----------
function receipt(r, compact = false) {
  const u = user(r.userId);
  const rows = r.lines.map(l => { const it = item(l.itemId);
    return `<tr><td>${esc(it.name)}</td><td class="code">${l.units.length ? l.units.join(', ') : `${l.qty} u.`}</td></tr>`; }).join('')
    + r.spaces.map(s => { const it = item(s.itemId); return `<tr><td>${esc(it.name)}</td><td class="code">${s.pcs.length ? s.pcs.join(', ') : 'Espacio'}</td></tr>`; }).join('');
  return `<article class="receipt${compact ? ' compact' : ''}" aria-label="Comprobante ${r.code}">
    <header><span>${B.receiptLogo ? `<img class="rlogo" src="${B.receiptLogo}" alt="USFQ" width="76" height="24"> Bodega COCOA` : esc(B.receiptHead)}</span><b class="code rc">${r.code}</b></header>
    <dl><div><dt>Quién</dt><dd>${esc(u.name)}</dd></div>${r.motivo ? `<div><dt>Para qué</dt><dd>${esc(r.motivo)}</dd></div>` : ''}
    <div><dt>Retiro</dt><dd>${dayLong(r.from)}, ${hm(r.from)}</dd></div><div><dt>Devolución</dt><dd>${dayLong(r.to)}, ${hm(r.to)}</dd></div></dl>
    <table><thead><tr><th>Artículo</th><th>Unidades</th></tr></thead><tbody>${rows}</tbody></table>
    <footer><div class="sign"><span>Sello de la bodega</span></div><div class="sign"><span>Firma de ${esc(u.name.split(' ')[0])}</span></div>
    <p>Aprobó ${esc(r.approvedBy || 'la bodega')}</p></footer><div class="colorbar" aria-hidden="true"></div></article>`;
}

// ---------- demo: estudiante ----------
// Las horas que se pueden elegir: el horario de la bodega cada 10 minutos; las computadoras de laboratorio se devuelven
// a cualquier hora (TODO_EL_DIA)
const horas = (desde, hasta) => { const out = []; for (let m = desde; m <= hasta; m += 10) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`); return out; };
const TIMES = horas(8 * 60 + 30, 17 * 60 + 20), TODO_EL_DIA = horas(0, 23 * 60 + 50);
const dateIn = t => iso(new Date(t));
// enviada: la reserva recién creada en Firebase, hasta que el listener la traiga a S.res
let sent = null, enviada = null, errors = {};
// ---------- catálogo: pestañas Equipos y Espacios, filtros con conteos, 24 a la vez ----------
// Todo vive en la dirección (#/catalogo?vista=espacios&cat=grip&q=lente&libres=1&n=48): se puede enlazar, y «Volver»
// regresa al mismo punto.
const POR_PAGINA = 24;
const sinTildes = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const QUIEN = { profesores: 'Solo profesores', todos: 'Estudiantes y profesores' };
function filtrosCat() {
  const q = Rt.R.q;
  return { vista: q.get('vista') === 'espacios' ? 'espacios' : 'equipos', cat: q.get('cat') || '', quien: q.get('quien') || '', texto: q.get('q') || '',
    libres: q.get('libres') === '1', n: Math.max(POR_PAGINA, Math.ceil((+q.get('n') || POR_PAGINA) / POR_PAGINA) * POR_PAGINA) };
}
const hrefCat = cambios => { const f = filtrosCat(), p = { vista: f.vista === 'espacios' ? 'espacios' : '', cat: f.cat, quien: f.quien, q: f.texto, libres: f.libres ? 1 : '', ...cambios };
  return Rt.href('catalogo', null, p); };
function libreEnFechas(it) {
  const c = S.cart;
  if (it.type === 'espacio') return it.pcs ? pcsTaken(it, c.from, c.to).size < it.pcs.length : !spaceTaken(it, c.from, c.to);
  return freeCount(it, c.from, c.to) > 0;
}
function catalogoDatos() {
  const f = filtrosCat(), t = sinTildes(f.texto).trim();
  const enVista = S.items.filter(i => !i.hidden && !soloProf(i) && (f.vista === 'espacios' ? i.type === 'espacio' : i.type !== 'espacio'));
  const porTexto = enVista.filter(i => !t || t.split(/\s+/).every(p => sinTildes(`${i.name} ${i.area} ${i.brand || ''} ${(i.units || []).map(u => u.code).join(' ')}`).includes(p)));
  const base = f.libres ? porTexto.filter(libreEnFechas) : porTexto;
  // Primero lo que tiene foto: se reconoce de un vistazo; el resto sigue en su orden (sort es estable)
  const lista = base.filter(i => f.vista === 'espacios' ? (!f.quien || (i.who === 'profesores' ? 'profesores' : 'todos') === f.quien) : (!f.cat || i.cat === f.cat)).sort((a, b) => !a.src - !b.src);
  const cuenta = new Map(); for (const i of base) { const k = f.vista === 'espacios' ? (i.who === 'profesores' ? 'profesores' : 'todos') : i.cat; cuenta.set(k, (cuenta.get(k) || 0) + 1); }
  const nLibres = (f.vista === 'espacios' ? porTexto : porTexto.filter(i => !f.cat || i.cat === f.cat)).filter(libreEnFechas).length;
  return { f, enVista, base, lista, cuenta, nLibres, totales: { equipos: S.items.filter(i => !i.hidden && i.type !== 'espacio').length, espacios: S.items.filter(i => !i.hidden && !soloProf(i) && i.type === 'espacio').length } };
}
function filtrosView(d) {
  const { f, base, cuenta } = d;
  const opciones = f.vista === 'espacios'
    ? [{ id: '', name: 'Todos', n: base.length, k: 'quien' }, ...Object.entries(QUIEN).filter(([id]) => me().role === 'profesor' || id !== 'profesores').map(([id, name]) => ({ id, name, n: cuenta.get(id) || 0, k: 'quien' }))]
    : [{ id: '', name: 'Todas', n: base.length, k: 'cat' }, ...CAT.categorias.filter(k => k.id !== 'espacios').map(k => ({ id: k.id, name: k.name, n: cuenta.get(k.id) || 0, k: 'cat' }))];
  const actual = f.vista === 'espacios' ? f.quien : f.cat;
  // el estudiante solo ve los espacios que puede reservar: «Quién lo reserva» no le dice nada
  if (f.vista === 'espacios' && me().role !== 'profesor') return `<label class="f-ck"><input type="checkbox" data-cat-libres ${f.libres ? 'checked' : ''}><span>Solo lo libre en tus fechas</span><b>${d.nLibres.toLocaleString('es-EC')}</b></label>`;
  return `<h2>${f.vista === 'espacios' ? 'Quién lo reserva' : 'Categorías'}</h2>
    <ul class="f-lista">${opciones.map(o => `<li><a href="${hrefCat({ [o.k]: o.id })}" ${o.id === actual ? 'aria-current="true"' : ''} class="${o.n ? '' : 'cero'}" data-cerrar-filtros>${esc(o.name)}<span>${o.n.toLocaleString('es-EC')}</span></a></li>`).join('')}</ul>
    <label class="f-ck"><input type="checkbox" data-cat-libres ${f.libres ? 'checked' : ''}><span>Solo lo libre en tus fechas</span><b>${d.nLibres.toLocaleString('es-EC')}</b></label>`;
}

function studentView() {
  const c = S.cart, who = me();
  if (sent) { const r = S.res.find(x => x.id === sent) || enviada;
    return `<div class="done"><div class="done-in">${tag('revision')}<h3>Recibimos tu reserva <span class="code">${r.code}</span></h3>
      <p>Queda por aprobar y sus unidades ya están apartadas: nadie más puede tomarlas. ${PRODUCCION ? 'Cuando la bodega la apruebe, la ves aprobada en «Mis reservas», con tu comprobante.' : 'Te avisamos por correo cuando la bodega la apruebe, con tu comprobante.'}</p>
      <dl class="kv done-res"><div><dt>Retiro</dt><dd>${esc(day(r.from))}, ${hm(r.from)}</dd></div><div><dt>Devolución</dt><dd>${esc(day(r.to))}, ${hm(r.to)}</dd></div>
        <div><dt>Qué</dt><dd>${[...r.lines.map(l => `${esc(item(l.itemId).name)} × ${l.qty}`), ...(r.spaces || []).map(x => `${esc(item(x.itemId).name)}${x.pcs?.length ? ` (${x.pcs.join(', ')})` : ''}`)].join(' · ')}</dd></div></dl>
      <div class="row"><button class="btn" data-act="page" data-id="mis">Ver mis reservas</button><button class="btn-3" data-act="again">Hacer otra reserva</button>${N ? '' : '<button class="btn-2" data-act="to-bodega">Verla llegar a la bodega, como administrador</button>'}</div>
      ${qrAprobar(r)}</div></div>`; }
  const d = catalogoDatos(), { f } = d, list = d.lista.slice(0, f.n);
  const inCart = id => c.lines.find(l => l.itemId === id);
  const cards = list.map(it => {
    const line = inCart(it.id);
    if (it.type === 'espacio') {
      const prof = it.who === 'profesores' && who.role !== 'profesor';
      const taken = !it.pcs && spaceTaken(it, c.from, c.to);
      const pcsT = it.pcs ? pcsTaken(it, c.from, c.to) : null;
      const freePcs = it.pcs ? it.pcs.length - pcsT.size : 0;
      return `<article class="card${it.who === 'profesores' ? ' prof' : ''}${line && it.pcs ? ' eligiendo' : ''}" id="card-${esc(it.id)}">${photo(it)}<div class="card-b">${it.who === 'profesores' ? '<span class="solo-prof">Solo profesores</span>' : ''}<h4>${esc(it.name)}</h4>
        <p class="who">${it.who === 'profesores' ? 'Para clases y producciones' : it.pcs && who.role !== 'profesor' ? esc(topePcsTxt(it)) : 'Estudiantes y profesores'}</p><button class="link ficha" data-adm="ficha" data-id="${esc(it.id)}">Ver ficha y fechas</button>
        <p class="avail">${it.pcs ? `${squares(freePcs, it.pcs.length)}<span>${freePcs} de ${it.pcs.length} computadoras libres</span>` : taken ? '<span>Ocupado en ese horario</span>' : '<span>Libre en ese horario</span>'}</p>
        ${prof ? `<p class="hint">Si lo necesitas para una clase, pide a tu profesor que lo reserve.</p>`
          : line ? `${it.pcs ? elegirPcs(it, line) : ''}<button class="btn-2" data-act="rm" data-id="${it.id}">Quitar de mi reserva</button>`
          : taken ? `<button class="btn-2" data-act="later">Ver otras fechas</button>`
          : `<button class="btn" data-act="add" data-id="${it.id}">${it.pcs ? (topePcs(it) === 1 ? 'Elegir mi computadora' : 'Elegir computadoras') : 'Añadir a mi reserva'}</button>`}</div></article>`;
    }
    const total = usable(it), free = freeCount(it, c.from, c.to);
    return `<article class="card">${photo(it)}<div class="card-b"><h4>${esc(it.name)}</h4><p class="who">${esc(it.area)}${it.type === 'kit' ? ' · kit' : ''}</p><button class="link ficha" data-adm="ficha" data-id="${esc(it.id)}">Ver ficha y fechas</button>
      <p class="avail">${!total ? '<span>No está disponible para préstamo por ahora</span>' : free ? `${squares(free, total)}<span>${free} de ${total} ${total === 1 ? 'libre' : 'libres'}</span>` : '<span>Sin unidades libres para estas fechas</span>'}</p>
      ${line ? `<div class="stepper"><button name="dec-c-${esc(it.id)}" data-act="dec" data-id="${it.id}" aria-label="Uno menos de ${esc(it.name)}">−</button><b>${line.qty}</b><button name="inc-c-${esc(it.id)}" data-act="inc" data-id="${it.id}" aria-label="Uno más de ${esc(it.name)}" ${line.qty >= free ? 'disabled' : ''}>+</button><span>en tu reserva</span></div>`
        : free ? `<button class="btn" data-act="add" data-id="${it.id}">Añadir a mi reserva</button>` : total ? `<button class="btn-2" data-act="later">Ver otras fechas</button>` : ''}
      ${!N && it.id === CAT.cast.audio && free === 1 && !S.rival ? `<button class="sim" data-act="rival">Simular: otra persona la reserva ahora</button>` : ''}</div></article>`;
  }).join('');
  const nombreCat = f.vista === 'espacios' ? QUIEN[f.quien] : CAT.categorias.find(k => k.id === f.cat)?.name;
  const filtrado = [f.texto && `«${f.texto}»`, nombreCat, f.libres && 'solo lo libre en tus fechas'].filter(Boolean);
  const vacio = `<div class="vacio cat-vacio"><b>${f.vista === 'espacios' ? 'Ningún espacio' : 'Ningún equipo'}${filtrado.length ? ` con ${esc(filtrado.join(', '))}` : ''}</b>
    <span>${f.libres ? 'Prueba otras fechas arriba, o ' : 'Prueba con otra palabra, o '}<a href="${hrefCat({ cat: '', quien: '', q: '', libres: '' })}">mira todo ${f.vista === 'espacios' ? 'lo de Espacios' : 'el catálogo'}</a>.</span></div>`;
  const quedan = d.lista.length - list.length;
  const pie = d.lista.length ? `<div class="cat-pie"><p class="small">Mostrando ${list.length.toLocaleString('es-EC')} de ${d.lista.length.toLocaleString('es-EC')}</p>${quedan ? `<button class="btn-3" data-act="mas">Ver ${Math.min(quedan, POR_PAGINA)} más</button>` : ''}</div>` : '';
  const nActivos = (f.cat || f.quien ? 1 : 0) + (f.libres ? 1 : 0);
  return `<div class="shop"><div class="cat">
    <div class="when"><div class="rango-c"><span class="rango-l" id="rango-l">Retiro y devolución</span>
      <button type="button" class="rango-b" name="fechas" data-act="fechas" aria-haspopup="dialog" aria-labelledby="rango-l rango-t"><span id="rango-t" class="sr">Retiro ${dayLong(c.from)}, ${hm(c.from)}; devolución ${dayLong(c.to)}, ${hm(c.to)}. Cambiar las fechas</span>
        <span class="rango-p" aria-hidden="true"><small>Retiro</small><b>${day(c.from)} · ${hm(c.from)}</b></span><span class="rango-p" aria-hidden="true"><small>Devolución</small><b>${day(c.to)} · ${hm(c.to)}</b></span></button></div>
      <label class="search">Buscar<input type="search" name="q" value="${esc(f.texto)}" placeholder="${f.vista === 'espacios' ? 'Estudio, laboratorio, aula…' : 'Cámara, micrófono, lente…'}"></label></div>
    ${errors.dates ? `<p class="err" role="alert">${errors.dates}</p>` : ''}
    <nav class="cat-tabs" aria-label="Qué buscas"><a href="${Rt.href('catalogo')}" ${f.vista === 'equipos' ? 'aria-current="page"' : ''}>Equipos <span>${d.totales.equipos.toLocaleString('es-EC')}</span></a><a href="${Rt.href('catalogo', null, { vista: 'espacios' })}" ${f.vista === 'espacios' ? 'aria-current="page"' : ''}>Espacios <span>${d.totales.espacios}</span></a></nav>
    <div class="cat-cuerpo"><aside class="filtros" aria-label="Filtros del catálogo">${filtrosView(d)}</aside>
    <div class="cat-lista"><div class="cat-barra"><button class="btn-3 sm f-abrir" data-act="filtros" aria-haspopup="dialog">Filtros${nActivos ? ` (${nActivos})` : ''}</button>
      ${f.vista === 'espacios' && me().role === 'profesor' ? '<p class="small source">Los marcados «Solo profesores» los reservan los profesores, para una clase o un proyecto.</p>' : ''}</div>
    ${cards ? `<div class="grid">${cards}</div>${pie}` : vacio}</div></div>${barraEnvio()}</div>
    <aside class="cart" aria-label="Mi reserva">${cartView()}</aside></div>`;
}

// Cuántas computadoras de un espacio elige esta cuenta: el profesor, las que quiera o el espacio completo; el estudiante,
// las que diga el espacio (maxPcsEstudiante, 1 si no lo dice)
const topePcs = (it, u = me()) => u.role === 'profesor' ? Infinity : Math.max(1, it.maxPcsEstudiante ?? 1);
const topePcsTxt = it => { const n = topePcs(it, { role: 'estudiante' }); return n === 1 ? 'Una computadora por estudiante' : `Hasta ${n} computadoras por estudiante`; };
const soloProf = it => it.who === 'profesores' && me().role !== 'profesor';

// Las computadoras de un espacio, en su tarjeta del catálogo: libres y ocupadas en tus fechas; el estudiante cambia la
// suya con un toque. «Mi reserva» muestra solo lo elegido.
function elegirPcs(it, l) {
  const c = S.cart, taken = pcsTaken(it, c.from, c.to), tope = topePcs(it), libres = it.pcs.filter(p => !taken.has(p)), todas = libres.length && libres.every(p => l.pcs.includes(p)), errE = errors.esp?.[it.id];
  return `<div class="elige-pc"><p class="small"><b>${tope === Infinity ? 'Elige las computadoras, o todo el espacio' : tope === 1 ? 'Elige la computadora que vas a usar' : `Elige hasta ${tope} computadoras`}</b> · ${libres.length} de ${it.pcs.length} libres</p>
    <div class="pcs" role="group" aria-label="Computadoras de ${esc(it.name)}">${it.pcs.map(p => `<button class="code" name="pc-${esc(it.id)}-${p}" data-act="pc" data-sp="${it.id}" data-id="${p}" aria-pressed="${l.pcs.includes(p)}" aria-label="Computadora ${p}${taken.has(p) ? ', ocupada' : ''}" ${taken.has(p) ? 'disabled title="Ocupada"' : ''}>${p.slice(3)}</button>`).join('')}</div>
    ${tope === Infinity && libres.length ? `<div class="grupo"><button class="btn-3 sm" name="pcs-todas-${esc(it.id)}" data-act="pcs-todas" data-sp="${it.id}">${todas ? 'Quitar todas' : 'Todo el espacio'}</button></div>` : ''}
    <p class="small" aria-live="polite">${l.pcs.length ? `Elegiste ${l.pcs.join(', ')}` : 'Todavía no eliges ninguna.'}</p>${errE ? `<p class="err" role="alert">${esc(errE)}</p>` : ''}</div>`;
}

// El QR del comprobante: la bodega lo escanea y aprueba la reserva ahí mismo. Llega en la versión completa (candado).
// Lo usa también paginas.js (Mis reservas y la página de la reserva) por X.qrAprobar.
const qrAprobar = r => `<figure class="qr-recibo"><div class="candado qr-c"><img class="qr-futuro" src="img/qr-autor.svg" alt="Código QR de la reserva ${esc(r.code)}" width="140" height="140"></div>
  <figcaption>${r.state === 'aprobada' ? '<b>Para retirar</b><span>Muestra este código en la bodega: lo escanean y te entregan tu reserva.</span>' : '<b>¿Vas en persona?</b><span>Muestra este código en la bodega: lo escanean y aprueban tu reserva ahí mismo.</span>'}<button type="button" class="btn-3 sm" data-completa="Aprobar con el QR del comprobante" data-completa-d="El estudiante muestra este código en la bodega; el administrador lo escanea con su celular y aprueba y entrega la reserva en ese momento.">Cómo se usa</button></figcaption></figure>`;

// Quitar de «Mi reserva» (con × o bajando a 0) se deshace desde el aviso: la línea vuelve a su lugar, con su cantidad
function quitarLinea(l) {
  const c = S.cart, i = c.lines.indexOf(l); c.lines.splice(i, 1); delete errors.envio; save(); update();
  BA.aviso(`Quitaste ${item(l.itemId).name} de tu reserva.`, () => { S.cart.lines.splice(Math.min(i, S.cart.lines.length), 0, l); save(); update(); });
}
// La barra de enviar en el celular: va al final del catálogo y se queda abajo mientras se recorre
function barraEnvio() {
  const n = S.cart.lines.length; if (!n) return '';
  return `<div class="envio-barra">${errors.envio ? `<p class="err" role="alert">${esc(errors.envio)}</p>` : ''}<a href="#mi-reserva" data-act="ver-reserva">Mi reserva · ${n} ${n === 1 ? 'artículo' : 'artículos'}</a><button class="btn" data-act="send" ${busy ? 'disabled' : ''}>${busy ? 'Enviando…' : 'Enviar reserva'}</button></div>`;
}

function cartView() {
  const c = S.cart, u = me();
  if (!c.lines.length) return `<h3>Mi reserva</h3><p class="empty-s">Todavía no añadiste nada. Elige del catálogo; todo va en una sola reserva.</p>`;
  const lines = c.lines.map(l => { const it = item(l.itemId), errE = errors.esp?.[it.id];
    if (it.type === 'espacio') {
      return `<li class="${errE ? 'conflict' : ''}"><div class="l-h"><b>${esc(it.name)}</b><button class="x" data-act="rm" data-id="${it.id}" aria-label="Quitar ${esc(it.name)}">×</button></div>
        ${soloProf(it) ? '' : it.pcs ? `<p class="small">${l.pcs.length ? `${l.pcs.length === 1 ? 'Computadora' : 'Computadoras'} ${l.pcs.join(', ')}` : 'Falta elegir la computadora'} · <a href="#card-${esc(it.id)}" data-act="ir-pcs" data-id="${esc(it.id)}">${l.pcs.length ? 'Cambiar' : 'Elegir'}</a></p>` : `<p class="small">${hm(c.from)}–${hm(c.to)}</p>`}
        ${errE ? `<p class="err" role="alert">${esc(errE)}</p>` : ''}</li>`; }
    const free = freeCount(it, c.from, c.to), short = l.qty > free;
    return `<li class="${short ? 'conflict' : ''}"><div class="l-h"><b>${esc(it.name)}</b><button class="x" data-act="rm" data-id="${it.id}" aria-label="Quitar ${esc(it.name)}">×</button></div>
      <div class="l-q"><span class="stepper sm"><button name="dec-r-${esc(it.id)}" data-act="dec" data-id="${it.id}" aria-label="Uno menos de ${esc(it.name)}">−</button><b aria-label="${l.qty} en tu reserva">${l.qty}</b><button name="inc-r-${esc(it.id)}" data-act="inc" data-id="${it.id}" aria-label="Uno más de ${esc(it.name)}" ${l.qty >= free ? 'disabled' : ''}>+</button></span>
        <span class="small" title="Libres en tus fechas">${short ? '' : l.qty >= free ? (free === 1 ? 'la única libre' : `las ${free} libres`) : `de ${free} libres`}</span></div>
      ${short ? `<p class="err" role="alert">${free ? `Solo quedan ${free} para estas fechas.` : 'Mientras armabas tu reserva, otra persona apartó la última unidad para estas fechas.'} Baja la cantidad, quítala o cambia las fechas; lo demás sigue guardado.</p>` : ''}</li>`;
  }).join('');
  return `<h3 id="mi-reserva" tabindex="-1">Mi reserva <small>${c.lines.length} ${c.lines.length === 1 ? 'artículo' : 'artículos'}</small></h3><p class="small">Retiro ${when(c.from)} · devolución ${when(c.to)} <button type="button" class="link" data-act="fechas">Cambiar</button></p><div class="cart-cuerpo"><ul class="lines">${lines}</ul>
    <label>Motivo <small>opcional</small><input name="motivo" value="${esc(c.motivo)}" placeholder="Para qué la usas: clase, tesis, producción"></label>
    <label>Nota <small>opcional</small><textarea name="nota" rows="2" placeholder="Quién retira, para qué producción…">${esc(c.nota)}</textarea></label></div>
    <div class="cart-pie">${errors.envio ? `<p class="err" role="alert">${esc(errors.envio)}</p>` : ''}<button class="btn wide" data-act="send" ${busy ? 'disabled' : ''}>${busy ? 'Enviando…' : 'Enviar reserva'}</button>
    <p class="small">La bodega la revisa. Cancelas hasta 1 h antes del retiro.</p></div>`;
}

// Lo que impide unas fechas (o '' si sirven): lo usan validate() y el calendario de rango
const habil = d => d.getDay() !== 0 && d.getDay() !== 6 && !feriado(d);
const soloLab = (lines = S.cart.lines) => lines.length > 0 && lines.every(l => item(l.itemId).anyReturn);
function errorFechas(from, to, lines = S.cart.lines) {
  const now = Date.now(), d1 = new Date(from), d2 = new Date(to), lab = soloLab(lines);
  const enHorario = d => { const m = d.getHours() * 60 + d.getMinutes(); return m >= 8 * 60 + 30 && m <= 17 * 60 + 20; };
  if (from < now + 2 * 36e5) return 'El retiro debe ser al menos 2 horas después de enviar la reserva, para que la bodega la apruebe y la prepare.';
  if (from > now + 30 * 864e5) return 'Puedes reservar hasta 30 días antes del retiro.';
  if (to <= from) return 'La devolución debe ser después del retiro.';
  if (!habil(d1) || !enHorario(d1) || (!lab && (!habil(d2) || !enHorario(d2)))) return [d1, d2].map(feriado).find(Boolean) ? `Ese día es feriado (${[d1, d2].map(feriado).find(Boolean)}): la bodega no atiende. Elige otro día.` : 'La bodega atiende retiros y devoluciones de lunes a viernes, de 08:30 a 17:20.';
  const e = EV.cierreEn(from) || (!lab && EV.cierreEn(to));
  if (e) return `La bodega está cerrada ${day(e.desde)} de ${hm(e.desde)} a ${hm(e.hasta)} (${e.titulo}). Elige otra hora de retiro o devolución.`;
  if (dateIn(to) > finSemestre()) return `El préstamo puede durar como máximo hasta el último día del semestre, el ${dayLong(new Date(`${finSemestre()}T12:00`)).replace(/^\S+ /, '').replace(/ de \d{4}$/, '')}.`;
  return '';
}

// El motivo es opcional (decisión del cliente del 15 de diciembre). Todo lo que impide enviar se dice junto a su campo y,
// resumido, junto al botón de enviar: nunca un envío que no hace nada.
function validate() {
  const c = S.cart, u = me(); errors = { esp: {} };
  const fechas = errorFechas(c.from, c.to); if (fechas) errors.dates = fechas;
  for (const l of c.lines) { const it = item(l.itemId);
    if (soloProf(it)) { errors.esp[it.id] = `${it.name} lo reservan los profesores. Quítalo para enviar; si lo necesitas para una clase, pídeselo a tu profesor.`; continue; }
    if (it.type !== 'espacio') continue;
    if (it.pcs && !l.pcs.length) errors.esp[it.id] = topePcs(it, u) === 1 ? 'Elige la computadora que vas a usar: el espacio se reserva con la computadora exacta.' : 'Elige al menos una computadora: el espacio se reserva con la computadora exacta.';
    else if (it.pcs && l.pcs.length > topePcs(it, u)) errors.esp[it.id] = `Como estudiante reservas ${topePcsTxt(it).toLowerCase().replace(' por estudiante', '')} en ${it.name}. Deja ${topePcs(it, u) === 1 ? 'solo una' : `hasta ${topePcs(it, u)}`}.`; }
  const short = c.lines.find(l => item(l.itemId).type !== 'espacio' && l.qty > freeCount(item(l.itemId), c.from, c.to));
  const primero = errors.dates || Object.values(errors.esp)[0] || (short && `No quedan suficientes de ${item(short.itemId).name} para tus fechas.`);
  if (primero) errors.envio = `No se envió: ${primero}`;
  return !primero;
}

function send(checked) {
  if (!checked && !validate()) return;
  const c = S.cart, u = me(), id = 'r-' + Date.now();
  const r = { id, code: `${B.prefix}-${S.seq++}`, userId: u.id, state: 'revision', created: Date.now(), from: c.from, to: c.to,
    motivo: c.motivo.trim(), nota: c.nota.trim(), lines: c.lines.filter(l => item(l.itemId).type !== 'espacio').map(l => ({ itemId: l.itemId, qty: l.qty, units: [] })),
    spaces: c.lines.filter(l => item(l.itemId).type === 'espacio').map(l => ({ itemId: l.itemId, pcs: l.pcs || [] })), history: [{ t: Date.now(), text: 'Enviada' }] };
  if (N) {
    delete r.id; delete r.code; busy = true;
    return nube.enviar(r, item).then(n => { S.cart = { ...c, lines: [], motivo: '', nota: '' }; sent = n.id; enviada = n; scrollTo({ top: 0, behavior: 'instant' }); })
      .catch(e => toast(nube.mensaje(e))).finally(() => { busy = false; update('big'); });
  }
  S.res.unshift(r); S.cart = { ...c, lines: [], motivo: '', nota: '' }; S.rival = false; sent = id; A.avisos.nueva(r); save();
}

// ---------- fechas: el calendario de rango ----------
// Se abre desde la barra de fechas del catálogo. Primer toque: el día de retiro; segundo: el de devolución (el mismo día
// vale). Las horas van de 08:30 a 17:20 cada 10 minutos (la devolución, a cualquier hora si solo llevas computadoras de
// laboratorio). Con algo en «Mi reserva», cada día dice si todo está libre. Nada cambia hasta «Usar estas fechas».
let RG = null;
const medianoche = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
const conHora = (dia, h) => { const d = new Date(dia), [hh, mm] = h.split(':').map(Number); d.setHours(hh, mm, 0, 0); return +d; };
function abrirFechas() {
  const c = S.cart;
  RG = { a: medianoche(c.from), b: medianoche(c.to), ta: hm(c.from), tb: hm(c.to), paso: 'retiro', foco: medianoche(c.from) };
  RG.mes = new Date(new Date(RG.a).getFullYear(), new Date(RG.a).getMonth(), 1);
  let d = $('#fechas'); if (!d) { d = document.createElement('dialog'); d.id = 'fechas'; d.className = 'ventana'; d.setAttribute('aria-labelledby', 'fechas-t'); d.innerHTML = '<div class="modal-in rango"></div>'; document.body.append(d); }
  dibujarFechas(); BA.abrir(d); d.querySelector('.rg-d[tabindex="0"]')?.focus();
}
// Lo que se sabe de un día: si se puede elegir y, con algo en la reserva, si todo está libre
function diaRango(d) {
  const t = +d, hoy = medianoche(Date.now()), lab = soloLab(), fin = new Date(`${finSemestre()}T00:00`).getTime();
  const retiroOk = t >= hoy && habil(d) && conHora(t, '17:20') >= Date.now() + 2 * 36e5 && t <= Date.now() + 30 * 864e5 && t <= fin;
  const devOk = RG.paso === 'devolucion' && t >= RG.a && t <= fin && (lab || habil(d));
  if (!retiroOk && !devOk) return { ok: false, txt: t < hoy ? 'ya pasó' : feriado(d) ? `feriado: ${feriado(d)}` : !habil(d) ? 'la bodega no atiende' : t > fin ? 'después del fin del semestre' : 'fuera de plazo' };
  const lines = S.cart.lines; if (!lines.length) return { ok: true, txt: 'se puede elegir' };
  const f = conHora(t, '08:30'), h = conHora(t, '17:20');
  const falta = lines.some(l => { const it = item(l.itemId);
    if (it.type !== 'espacio') return freeCount(it, f, h) < l.qty;
    return it.pcs ? l.pcs.some(p => pcsTaken(it, f, h).has(p)) || pcsTaken(it, f, h).size >= it.pcs.length : spaceTaken(it, f, h); });
  return { ok: true, falta, txt: falta ? 'algo de tu reserva no está libre' : 'todo lo de tu reserva está libre' };
}
function dibujarFechas() {
  const d = $('#fechas'); if (!d || !RG) return;
  const desde = conHora(RG.a, RG.ta), hasta = conHora(RG.b, RG.tb), err = errorFechas(desde, hasta);
  const horasDev = soloLab() ? TODO_EL_DIA : TIMES;
  const sel = (name, lista, v, etiqueta) => `<label>${etiqueta}<select name="${name}">${lista.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
  // lo que no alcanza en esas fechas, para decirlo antes de usarlas
  const faltan = err ? [] : S.cart.lines.filter(l => item(l.itemId).type !== 'espacio' && freeCount(item(l.itemId), desde, hasta) < l.qty).map(l => `${item(l.itemId).name} (quedan ${freeCount(item(l.itemId), desde, hasta)})`);
  const hoyMes = new Date(); hoyMes.setDate(1); hoyMes.setHours(0, 0, 0, 0);
  // solo cambia el contenido: la ventana no vuelve a entrar con su movimiento en cada toque
  d.firstElementChild.innerHTML = `
    <header><h3 id="fechas-t">Fechas de tu reserva</h3><p class="small" aria-live="polite">${RG.paso === 'retiro' ? 'Toca el día de retiro.' : 'Ahora toca el día de devolución (o el mismo día).'}</p></header>
    <div class="rg-nav"><button type="button" class="icon-btn" data-rg="ant" aria-label="Mes anterior" ${+RG.mes <= +hoyMes ? 'disabled' : ''}><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12 4l-6 6 6 6" stroke="currentColor" stroke-width="2" fill="none"/></svg></button>
      <b>${MESES_L[RG.mes.getMonth()].replace(/^./, x => x.toUpperCase())} de ${RG.mes.getFullYear()}</b><button type="button" class="icon-btn" data-rg="sig" aria-label="Mes siguiente" ${new Date(RG.mes.getFullYear(), RG.mes.getMonth() + 1, 1) > new Date(`${finSemestre()}T23:59`) ? 'disabled title="Se reserva hasta el fin del semestre"' : ''}><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M8 4l6 6-6 6" stroke="currentColor" stroke-width="2" fill="none"/></svg></button></div>
    ${mesRango({ mes: RG.mes, desde: RG.a, hasta: RG.b, foco: RG.foco, dia: diaRango })}
    <p class="leyenda rg-ley"><span><i class="rg-i-sel"></i>tus fechas</span>${S.cart.lines.length ? '<span><i class="rg-i-falta"></i>algo de tu reserva no está libre</span>' : ''}<span>De lunes a viernes, hasta el ${new Date(`${finSemestre()}T12:00`).getDate()} de ${MESES_L[new Date(`${finSemestre()}T12:00`).getMonth()]}, fin del semestre</span></p>
    <div class="rg-horas">${sel('rg-ta', TIMES, RG.ta, `<span>Hora de retiro <small>${day(desde)}</small></span>`)}${sel('rg-tb', horasDev, RG.tb, `<span>Hora de devolución <small>${day(hasta)}</small></span>`)}</div>
    ${err ? `<p class="err" role="alert">${esc(err)}</p>` : faltan.length ? `<p class="warn" role="status">En esas fechas no alcanza: ${esc(faltan.join(', '))}. Puedes usarlas y bajar la cantidad.</p>` : `<p class="small" role="status">Retiro ${when(desde)} · devolución ${when(hasta)}</p>`}
    <div class="row grupo"><button type="button" class="btn" data-rg="ok" ${err ? 'disabled' : ''}>Usar estas fechas</button><button type="button" class="btn-3" data-rg="no">Cancelar</button></div>`;
}
function elegirDiaRango(t) {
  if (RG.paso === 'retiro' || t < RG.a) { RG.a = RG.b = t; RG.paso = 'devolucion'; }
  else { RG.b = t; RG.paso = 'retiro'; }
  RG.foco = t;
}
function moverFoco(dias, mes = 0) {
  const d = new Date(RG.foco); if (mes) d.setMonth(d.getMonth() + mes); else d.setDate(d.getDate() + dias);
  RG.foco = +d; RG.mes = new Date(d.getFullYear(), d.getMonth(), 1); dibujarFechas();
  $('#fechas .rg-d[tabindex="0"]')?.focus();
}
document.addEventListener('click', e => {
  const dlg = e.target.closest('#fechas'); if (!dlg || !RG) return;
  const dia = e.target.closest('[data-rg-dia]'), b = e.target.closest('[data-rg]');
  if (dia) { if (dia.getAttribute('aria-disabled') === 'true') return; const [y, m, dd] = dia.dataset.rgDia.split('-').map(Number);
    elegirDiaRango(+new Date(y, m - 1, dd)); dibujarFechas(); $(`#fechas [data-rg-dia="${dia.dataset.rgDia}"]`)?.focus(); return; }
  if (!b) return;
  const k = b.dataset.rg;
  if (k === 'ant' || k === 'sig') { RG.mes = new Date(RG.mes.getFullYear(), RG.mes.getMonth() + (k === 'sig' ? 1 : -1), 1);
    const enMes = [RG.a, RG.b].find(t => new Date(t).getMonth() === RG.mes.getMonth() && new Date(t).getFullYear() === RG.mes.getFullYear());
    RG.foco = enMes ?? +RG.mes; dibujarFechas(); $(`#fechas [data-rg="${k}"]`)?.focus(); return; }
  if (k === 'no') { BA.cerrar(dlg); RG = null; return; }
  if (k === 'ok') { const desde = conHora(RG.a, RG.ta), hasta = conHora(RG.b, RG.tb); if (errorFechas(desde, hasta)) return;
    S.cart.from = desde; S.cart.to = hasta; errors = {}; RG = null; BA.cerrar(dlg); save(); update();
    toast(`Tus fechas: retiro ${when(desde)}, devolución ${when(hasta)}. La disponibilidad ya está recalculada.`);
    requestAnimationFrame(() => $('.rango-b')?.focus()); }
});
document.addEventListener('keydown', e => {
  const dia = e.target.closest?.('#fechas [data-rg-dia]'); if (!dia || !RG) return;
  const [y, m, dd] = dia.dataset.rgDia.split('-').map(Number); RG.foco = +new Date(y, m - 1, dd);
  const mov = { ArrowLeft: [-1], ArrowRight: [1], ArrowUp: [-7], ArrowDown: [7], PageUp: [0, -1], PageDown: [0, 1],
    Home: [-((new Date(RG.foco).getDay() + 6) % 7)], End: [6 - ((new Date(RG.foco).getDay() + 6) % 7)] }[e.key];
  if (!mov) return; e.preventDefault(); moverFoco(...mov);
});
document.addEventListener('change', e => {
  if (!RG || !e.target.closest('#fechas')) return;
  if (e.target.name === 'rg-ta') RG.ta = e.target.value; else if (e.target.name === 'rg-tb') RG.tb = e.target.value; else return;
  const n = e.target.name; dibujarFechas(); $(`#fechas [name="${n}"]`)?.focus();
});
addEventListener('close', e => { if (e.target.id === 'fechas') RG = null; }, true);

// ---------- demo: bodega ----------
let open = null, rejecting = null, scanning = {};
function adminView() {
  switch (S.page) {
    case 'reservas': return PG.reservasView(); case 'reserva': return PG.reservaView(Rt.R.id); case 'calendario': return PG.calendarioView();
    case 'inventario': return GE.inventarioView(); case 'unidades': return GE.unidadesView(); case 'articulo': return GE.articuloView(Rt.R.id);
    case 'cuentas': return GE.cuentasView(); case 'cuenta': return GE.cuentaView(Rt.R.id); case 'avisos': return GE.avisosView(false); case 'reportes': return RP.reportesView(PG.cabeza);
    default: return P.panelView();
  }
}
function assign(r) {
  for (const l of r.lines) { const it = item(l.itemId); if (it.type === 'cantidad') continue;
    const busy = new Set(S.res.filter(x => x.id !== r.id && HOLDING.includes(x.state) && overlaps(x, r.from, r.to)).flatMap(x => x.lines.filter(y => y.itemId === it.id).flatMap(y => y.units)));
    l.units = it.units.filter(u => u.state === 'ok' && !busy.has(u.code)).slice(0, l.qty).map(u => u.code); }
}
function aprobarLote(ids) {
  const yo = me().name, antes = foto();
  if (N) return enNube(Promise.all(ids.map(id => nube.cambiar(id, r => ({ state: 'aprobada', approvedBy: yo, history: hist(r, 'Aprobada por ' + yo) }), { item, asignar: true }))), () => toast(`${ids.length} reservas aprobadas.`));
  for (const id of ids) { const r = S.res.find(x => x.id === id); if (!r || r.state !== 'revision') continue; assign(r); r.state = 'aprobada'; r.approvedBy = yo; r.history.push({ t: Date.now(), text: 'Aprobada por ' + yo }); A.avisos.aprobada(r); }
  save(); update(); toast(`${ids.length} ${ids.length === 1 ? 'reserva aprobada' : 'reservas aprobadas'}: cada persona recibe su comprobante.`, antes);
}
function arrive() {
  // la reserva simulada llega al panel de la bodega; si en esos segundos se cambió de cuenta, no aparece en otra pantalla
  if (S.view !== 'bodega') return;
  const t1 = workday(1), n = S.res.filter(r => r.userId === 'u-val' && r.motivo.startsWith('Rodaje')).length;
  const r = { id: 'r-' + Date.now(), code: `${B.prefix}-${S.seq++}`, userId: n % 2 ? 'u-and' : 'u-val', state: 'revision', created: Date.now(), from: at(t1, '11:00'), to: at(t1, '16:30'),
    motivo: 'Rodaje de práctica, Cine I', nota: '', lines: [{ itemId: CAT.cast.cam2, qty: 1, units: [] }, { itemId: CAT.cast.mic, qty: 2, units: [] }, { itemId: CAT.cast.lote, qty: 1, units: [] }], spaces: [], history: [{ t: Date.now(), text: 'Enviada' }] };
  S.res.unshift(r); A.avisos.nueva(r); save(); render(); flashRow(r.id); toast(`Nueva reserva ${r.code} de ${user(r.userId).name}. Llegó sola, sin recargar. Los administradores también reciben un correo.`);
}
// ---------- portal: entrar y la cuenta de cada perfil ----------
const DEMO = {
  estudiante: { id: 'u-cam', view: 'estudiante', page: 'catalogo', what: 'Reserva equipos y espacios, y sigue sus reservas.' },
  profesor: { id: 'u-and', view: 'profesor', page: 'catalogo', what: 'Además, los espacios solo para profesores.' },
  bodega: { id: 'u-adm1', view: 'bodega', page: 'panel', what: 'Aprueba, entrega por código y controla la bodega.' },
};
// Un mismo sitio, dos casas: en bodega-cocoa.web.app (la producción) se entra solo con cuentas reales (Firebase Auth,
// nube.js), sin cuentas demo ni datos inventados; el enlace temporal y el equipo local son la demostración.
// ?modo=real prueba la producción en el equipo local.
const CUENTAS_REALES = PRODUCCION;
let loginErr = '', forgotSent = false, activando = false, loginOk = '';
const PAGINAS_ADMIN = new Set(['panel', 'reservas', 'reserva', 'calendario', 'inventario', 'unidades', 'articulo', 'cuentas', 'cuenta', 'avisos', 'reportes', 'perfil']), PAGINAS_USUARIO = new Set(['catalogo', 'mis', 'reserva', 'avisos', 'perfil']), CON_ID = new Set(['reserva', 'articulo', 'cuenta']);
// La dirección manda: #/inventario?estado=mant abre el inventario ya filtrado. Si no sirve para esta cuenta, se va al inicio de la cuenta.
function aplicarRuta() {
  Rt.sync(); const ok = (S.view === 'bodega' ? PAGINAS_ADMIN : PAGINAS_USUARIO).has(Rt.R.page) && !(CON_ID.has(Rt.R.page) && !Rt.R.id);
  if (ok) S.page = Rt.R.page;
  else {
    // Una página de detalle sin su código (al volver a abrir el portal) no tiene qué mostrar: se va al inicio de la cuenta.
    if (CON_ID.has(S.page)) S.page = S.view === 'bodega' ? 'panel' : 'catalogo';
    history.replaceState(null, '', location.pathname + location.search + Rt.href(S.page)); Rt.sync();
  }
}
function signIn(kind, userId) {
  const d = DEMO[kind]; S.me = userId || d.id; S.view = d.view; S.page = d.page; sent = null; open = null; errors = {}; save(); aplicarRuta();
}
function navegar(page, id, params) { sent = null; errors = {}; const h = Rt.href(page, id, params); if (location.hash === h) update('small'); else Rt.ir(h); }
function alCambiarRuta() {
  const volvio = BA.alLlegar();
  const antes = `${Rt.R.page}/${Rt.R.id}`; Rt.sync(); if (!S.view) return;
  const era = S.page; aplicarRuta(); const igual = antes === `${Rt.R.page}/${Rt.R.id}` && era === S.page;
  // Atrás o un enlace a otra página cierran lo que estaba abierto encima (fechas, ficha, ventanas): no queda flotando
  if (!igual) { sent = null; errors = {}; rejecting = null; RG = null; document.querySelectorAll('dialog[open]').forEach(d => d.close()); }
  update(igual ? 'small' : 'big');
  // al volver, la página queda donde estaba (con sus filtros, que viven en la dirección); al ir a otra, arriba
  if (volvio) requestAnimationFrame(() => scrollTo({ top: BA.posicion(location.hash), behavior: 'instant' }));
  else if (!igual) scrollTo({ top: 0, behavior: 'instant' });
}
addEventListener('hashchange', alCambiarRuta);
document.addEventListener('change', e => { if (e.target.matches('[data-cat-libres]')) { Rt.poner({ libres: e.target.checked ? 1 : '', n: '' }); const dl = $('#filtros-panel'); if (dl?.open) BA.cerrar(dl); } });
// Desde la confirmación, la pestaña del catálogo o «Volver» vuelven al catálogo (la dirección no cambia: se quita la confirmación)
document.addEventListener('click', e => { const a = e.target.closest('a[href], .volver'); if (!sent || !a) return;
  if (a.classList.contains('volver') || a.getAttribute('href') === location.hash) { e.preventDefault(); sent = null; update('big'); } }, true);
document.addEventListener('click', e => { if (e.target.closest('[data-cerrar-filtros]')) { const dl = $('#filtros-panel'); if (dl?.open) BA.cerrar(dl); } });
function loginView() {
  // La foto del estudio de podcast a sangre, como la portada (revisión del autor del 16 de diciembre), con el bloque rojo de la frase
  const art = `<div class="login-art"><img src="img/podcast.jpg" alt="" width="960" height="720"><small class="login-credito">Foto: Myotus, CC BY 4.0, Wikimedia Commons</small><div class="login-quote"><p>Préstamo de equipos y espacios del COCOA.</p></div></div>`;
  return `<div class="login">${art}<div class="login-card">
    <div class="pg-top"><a class="volver" href="./">Volver</a></div>
    <h1>Entra a tu cuenta</h1><p class="small">${CUENTAS_REALES ? 'Las cuentas las crea la bodega, con el correo institucional de la USFQ.' : 'Es una demostración: elige una cuenta y entras con un clic.'}</p>
    ${PRODUCCION ? '' : `<div class="demo-accts"><p>Entra con una cuenta demo</p>
      ${Object.entries(DEMO).map(([k, d]) => { const u = user(d.id);
        return `<button class="acct-card" data-act="view" data-id="${k}"><b>${k === 'bodega' ? 'Administrador' : k[0].toUpperCase() + k.slice(1)}</b><span>${esc(u.name)}</span><small>${d.what}</small></button>`; }).join('')}</div>`}
    ${CUENTAS_REALES ? `${PRODUCCION ? '' : '<p class="or"><span>o con tu correo institucional</span></p>'}
    <form data-form="login" novalidate><label>Correo<input name="email" type="email" autocomplete="username" placeholder="nombre@estud.usfq.edu.ec"></label>
      <label>${activando ? 'Crea tu contraseña' : 'Contraseña'}<input name="pass" type="password" autocomplete="${activando ? 'new-password' : 'current-password'}"></label>
      ${activando ? '<label>Repite la contraseña<input name="pass2" type="password" autocomplete="new-password"></label>' : ''}
      ${loginErr ? `<p class="err" role="alert">${loginErr}</p>` : ''}${forgotSent ? `<p class="ok" role="status">Te enviamos un enlace a tu correo para crear una contraseña nueva.</p>` : ''}${loginOk ? `<p class="ok" role="status">${loginOk}</p>` : ''}
      <button class="btn wide" ${busy ? 'disabled' : ''}>${busy ? 'Un momento…' : activando ? 'Activar mi cuenta' : 'Entrar'}</button>
      ${PRODUCCION ? `<p class="small">Tu cuenta y su contraseña inicial te las da la bodega.</p><button type="button" class="link" data-completa="Recuperar la contraseña por correo" data-completa-d="Mientras tanto, escríbele a la bodega: el responsable técnico de la plataforma te asigna una contraseña nueva.">¿Olvidaste tu contraseña?</button>`
        : `${CAT.fuente === 'firebase' ? `<button type="button" class="link" data-act="activar">${activando ? 'Ya la activé: entrar' : 'Primera vez: activar mi cuenta'}</button>` : ''}
      ${activando ? '' : '<button type="button" class="link" data-act="forgot">¿Olvidaste tu contraseña?</button>'}`}</form>` : `<p class="or"><span>o con tu correo institucional</span></p>
    <form data-form="login-demo" class="login-real" novalidate><p class="small">En la plataforma de la bodega cada persona entra con su correo institucional y, si olvida la contraseña, la cambia sola desde aquí. Pruébalo con el correo de una cuenta de ejemplo, como camila.ortega@estud.usfq.edu.ec.</p>
      <label>Correo<input name="email" type="email" autocomplete="off" placeholder="nombre@estud.usfq.edu.ec"></label><label>Contraseña<input name="pass" type="password" autocomplete="off"></label>
      ${loginErr ? `<p class="err" role="alert">${loginErr}</p>` : ''}${loginOk ? `<p class="ok" role="status">${loginOk}</p>` : ''}
      <button class="btn wide">Entrar</button><button type="button" class="link" data-act="forgot-demo">¿Olvidaste tu contraseña?</button></form>`}
    ${PRODUCCION ? '' : '<button class="link" data-act="reset">Reiniciar la demostración</button>'}</div></div>`;
}
const myView = () => PG.misReservasView();
const paginasDe = (u, admin) => admin ? [['panel', 'Panel del día'], ['reservas', 'Reservas', S.res.filter(r => r.state === 'revision').length, 'por aprobar'], ['calendario', 'Calendario'], ['inventario', 'Inventario'], ['cuentas', 'Cuentas'], ['reportes', 'Reportes'], ['avisos', 'Avisos']]
  : [['catalogo', 'Catálogo'], ['mis', 'Mis reservas', ...(n => [n, n === 1 ? 'activa' : 'activas'])(S.res.filter(r => r.userId === u.id && HOLDING.includes(r.state)).length)], ['avisos', 'Mis avisos']];
const grupoDe = p => ({ reserva: S.view === 'bodega' ? 'reservas' : 'mis', articulo: 'inventario', unidades: 'inventario', cuenta: 'cuentas' }[p] || p);
function portalNav() {
  const u = me(), admin = S.view === 'bodega', pages = paginasDe(u, admin), grupo = grupoDe(S.page);
  return `<nav class="pnav" aria-label="Tu cuenta"><div class="wrap"><div class="tabs">${pages.map(([k, t, n, q]) => `<a href="${Rt.href(k)}" ${grupo === k ? 'aria-current="page"' : ''}>${t}${n ? ` <span class="count" title="${n} ${q}">${n}<span class="count-q"> ${q}</span></span>` : ''}</a>`).join('')}</div>
    <button class="buscar" data-paleta type="button" aria-label="Buscar en todo (Ctrl K)"><svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13 13l5 5" stroke="currentColor" stroke-width="1.8"/></svg><span>Buscar en todo</span><kbd>Ctrl K</kbd></button>
    <a class="who-me" href="${Rt.href('perfil')}" ${S.page === 'perfil' ? 'aria-current="page"' : ''}><b>${esc(u.name)}</b> ${admin ? 'administración' : u.role}</a>
    <button class="link salir" data-act="logout">Cambiar de cuenta</button></div></nav>`;
}

async function iniciar(c) {
  N = { cuenta: c, holds: new Map() };
  const admin = c.role === 'admin';
  S.inv ||= A.emptyInv(); S = { ...S, users: [c], res: [], me: c.id, view: admin ? 'bodega' : c.role, page: admin ? 'panel' : 'catalogo', cart: { ...S.cart, lines: [] } };
  sent = null; open = null; errors = {}; activando = false; loginErr = ''; loginOk = '';
  const off1 = await nube.escuchar(c, ({ users, res }) => { if (!N) return; S.users = users; S.res = res; update(); });
  const off2 = await nube.escucharDisponibilidad(m => { if (!N) return; N.holds = m; update(); });
  const off3 = await nube.escucharInventario(({ inv, v }) => { if (!N) return; N.invV = v; S.inv = inv || A.emptyInv(); N.invRemoto = JSON.stringify(S.inv); S.items = A.buildItems(CAT.items, S.inv); update(); });
  N.off = () => { off1(); off2(); off3(); };
  if (admin) nube.series().then(m => { if (N) { N.series = m; update(); } }).catch(() => {});
  scrollTo({ top: 0, behavior: 'instant' }); update('big');
}

// ---------- render, transiciones y eventos ----------
// Un cambio de pantalla ('big') entra con movimiento, igual en todos los navegadores; un cambio pequeño (añadir al carrito,
// cambiar una cantidad) solo redibuja. No se usa la captura de la página entera: en las tablas grandes era lo que trababa.
let entrando = false, entrandoResaltado = '';
function update(kind = 'small') { entrando = kind === 'big'; render(); }
// Las pestañas que no caben se desplazan de lado: la actual se ve siempre, y un degradado dice hacia dónde hay más
function ajustarPestanas() {
  const t = $('.pnav .tabs'); if (!t) return;
  const marca = () => { t.classList.toggle('mas-der', t.scrollLeft + t.clientWidth < t.scrollWidth - 4); t.classList.toggle('mas-izq', t.scrollLeft > 4); };
  const act = t.querySelector('[aria-current="page"]'); if (act && t.scrollWidth > t.clientWidth) t.scrollLeft = Math.max(0, act.offsetLeft - 16);
  if (!t.dataset.vigila) { t.dataset.vigila = 1; t.addEventListener('scroll', marca, { passive: true }); addEventListener('resize', marca); } marca();
}
let agendaVista = '';
// La barra de páginas nunca se parte ni se sale: si no cabe, cede en orden lo menos usado (cambiar de cuenta, quién
// soy, el texto de la búsqueda). Todo eso sigue en el menú ☰ y en Mi perfil.
// Cada agenda o mes (en el calendario y en el panel) se mide para caber entero en la pantalla, sin desplazarse por dentro
function ajustarCalendario() { document.querySelectorAll('.cv-fit').forEach(ajustarUno); }
function ajustarUno(c) {
  const g = c.querySelector('.ag, .mes'); if (!g) return;
  const filas = g.classList.contains('mes') ? Math.ceil((g.children.length - +getComputedStyle(g).getPropertyValue('--nc')) / +getComputedStyle(g).getPropertyValue('--nc')) : g.querySelectorAll('.ag-row').length;
  const cabeza = g.classList.contains('mes') ? 28 : (g.querySelector('.ag-heads')?.offsetHeight || 0) + (c.querySelector('.ag-vacio')?.offsetHeight || 0);
  // lo que va debajo de la agenda en su tarjeta (la leyenda) también tiene que caber
  let pie = 0; for (let n = c.nextElementSibling; n; n = n.nextElementSibling) pie += n.offsetHeight;
  const libre = innerHeight - (c.getBoundingClientRect().top + scrollY) - cabeza - pie - 12;
  const h = Math.max(g.classList.contains('mes') ? 64 : 30, Math.min(g.classList.contains('mes') ? 140 : 72, Math.floor(libre / filas)));
  const prop = g.classList.contains('mes') ? '--fila' : '--hora', minimo = g.classList.contains('mes') ? 64 : 30;
  c.style.setProperty(prop, `${h}px`);
  // las horas con dos o más bloques crecen: se vuelve a medir y se reparte lo que sobra entre las demás
  for (let i = 0, x = h; i < 4; i++) { const sobra = g.getBoundingClientRect().bottom + pie - (innerHeight - 8); if (sobra <= 0 || x <= minimo) break; x = Math.max(minimo, x - Math.ceil(sobra / filas)); c.style.setProperty(prop, `${x}px`); }
}
addEventListener('resize', () => { clearTimeout(ajustarCalendario.t); ajustarCalendario.t = setTimeout(ajustarCalendario, 80); });
addEventListener('bc-ajustes', () => requestAnimationFrame(ajustarCalendario));
const PLIEGUES = ['sin-salir', 'sin-quien', 'sin-texto'];
function ajustarNav() {
  const w = $('.pnav .wrap'); if (!w) return;
  w.classList.remove(...PLIEGUES);
  for (const c of PLIEGUES) { if (w.scrollWidth <= w.clientWidth + 1 && w.querySelector('.tabs').scrollWidth <= w.querySelector('.tabs').clientWidth + 1) break; w.classList.add(c); }
}
addEventListener('resize', () => { clearTimeout(ajustarNav.t); ajustarNav.t = setTimeout(ajustarNav, 80); });
addEventListener('bc-ajustes', () => requestAnimationFrame(ajustarNav));
function animarEntrada(root) {
  if (!entrando) return; entrando = false;
  if (BA.quieto()) return;
  root.classList.remove('entra'); void root.offsetWidth; root.classList.add('entra');
  clearTimeout(animarEntrada.t); animarEntrada.t = setTimeout(() => root.classList.remove('entra'), 450);
}
// La página madre de cada página: adonde lleva «Volver» cuando se llegó por un enlace directo
function madre() {
  const adm = S.view === 'bodega', p = S.page;
  const m = adm ? { reserva: 'reservas', articulo: 'inventario', unidades: 'inventario', cuenta: 'cuentas', reservas: 'panel', calendario: 'panel', inventario: 'panel', cuentas: 'panel', reportes: 'panel', avisos: 'panel', perfil: 'panel', ajustes: 'panel' }[p]
    : { reserva: 'mis', mis: 'catalogo', avisos: 'catalogo', perfil: 'catalogo' }[p];
  return m ? Rt.href(m) : './';
}
const NOMBRE = { inicio: 'la portada de la Bodega COCOA', panel: 'Panel del día', reservas: 'Reservas', reserva: 'la reserva', calendario: 'Calendario', inventario: 'Inventario', unidades: 'Unidades', articulo: 'el artículo', cuentas: 'Cuentas', cuenta: 'la cuenta', avisos: 'Avisos', catalogo: 'Catálogo', mis: 'Mis reservas', perfil: 'Mi perfil' };
// «Volver» en toda página: regresa a donde se estaba; si se llegó por un enlace directo, va a la página madre (las de
// arriba, Panel del día y Catálogo, tienen por madre la portada)
function volverBoton() {
  const m = madre();
  const a = m === './' ? 'inicio' : Rt.parse(m).page;
  return `<button type="button" class="volver" data-act="volver" title="${BA.hayAntes() ? 'Volver a donde estabas' : `Ir a ${NOMBRE[a] || 'la página anterior'}`}">Volver</button>`;
}
function render() {
  const root = $('#portal'); if (!root) return;
  // El foco sobrevive al redibujo: el mismo campo (por su nombre) o el mismo botón (por su acción y su artículo); si ese
  // botón ya no está (Añadir se vuelve un contador, × quita la línea), el primer control del mismo artículo
  const ae = document.activeElement, focus = ae && ae !== document.body ? { n: ae.name, s: ae.selectionStart, act: ae.dataset?.act || ae.dataset?.adm, id: ae.dataset?.id, item: ae.dataset?.item } : null;
  if (!S.view) { root.innerHTML = loginView(); document.body.classList.remove('adm'); animarEntrada(root); return; }
  const blocked = S.view !== 'bodega' && me().state !== 'activo', adm = S.view === 'bodega';
  const body = S.page === 'perfil' ? perfilView() : adm ? adminView() : S.page === 'mis' ? myView() : S.page === 'reserva' ? PG.reservaView(Rt.R.id) : S.page === 'avisos' ? GE.avisosView(true) : studentView();
  document.body.classList.toggle('adm', adm);
  root.innerHTML = portalNav() + `<div class="wrap pbody">${blocked ? `<p class="blocked" role="alert">${me().state === 'bloqueado'
      ? 'Tienes una devolución vencida. Puedes ver el catálogo, pero no hacer reservas nuevas hasta devolverla en la bodega.'
      : me().state === 'baja' ? 'Tu cuenta está archivada: puedes ver el catálogo, pero no hacer reservas. Si es un error, escribe a la bodega.'
      : esc(me().suspension || 'Tu cuenta está suspendida. Habla con la bodega para reactivarla.')}</p>` : ''}<div class="pg-top">${volverBoton()}</div>${body}</div>`;
  // las migas de la página van en la misma fila que «Volver»
  // sin migas, «Volver» entra en la fila del título: no agrega una fila (el panel del día cabe entero en la pantalla)
  const top = root.querySelector('.pg-top'), migas = root.querySelector('.pbody > .crumbs, .pbody > .dt-main > .crumbs'), titulo = root.querySelector('.pbody header.pg');
  // en el catálogo, «Volver» va en la fila de las fechas: los artículos se ven sin bajar
  const fechas = root.querySelector('.cat > .when');
  if (migas) top.append(migas); else if (titulo && top.firstElementChild) titulo.prepend(top.firstElementChild); else if (fechas && top.firstElementChild) fechas.prepend(top.firstElementChild);
  if (!top.children.length) top.remove();
  ajustarNav(); ajustarCalendario(); animarEntrada(root);
  const res = root.querySelector('.ev.resaltado'); if (res && entrandoResaltado !== location.hash) { entrandoResaltado = location.hash; requestAnimationFrame(() => res.scrollIntoView({ block: 'center' })); }
  if (blocked) root.querySelectorAll('[data-act=send]').forEach(b => { b.disabled = true; });
  if (focus && !root.contains(document.activeElement)) {
    const q = s => { try { return root.querySelector(s); } catch { return null; } }, id = focus.id || focus.item;
    const el = (focus.n && q(`[name="${focus.n}"]`)) || (focus.act && id && q(`[data-act="${focus.act}"][data-id="${id}"]:not(:disabled), [data-adm="${focus.act}"][data-id="${id}"]:not(:disabled)`))
      || (id && (q(`[data-act][data-id="${id}"]:not(:disabled)`) || q(`[data-item="${id}"]:is(button, input):not(:disabled)`) || q(`[data-id="${id}"]:is(button, a, input, select):not(:disabled)`))) || (focus.act === 'rm' && q('.cart [data-act]:not(:disabled)'));
    if (el) { el.focus({ preventScroll: true }); if (focus.n) try { el.setSelectionRange(focus.s, focus.s); } catch {} } }
  ajustarPestanas();
  // La agenda abre en lo que importa: la hora actual o, si no cae en el horario, la primera reserva. Solo al llegar a la
  // vista (no en cada redibujo), para no quitarle a nadie el lugar donde estaba mirando.
  const sc = root.querySelector('.ag-scroll:not(.cv-fit), .cv-scroll'), obj = sc && (sc.querySelector('.ag-row.now .ev, .ag-row.now') || sc.querySelector('.ev'));
  if (sc && location.hash !== agendaVista) { agendaVista = location.hash; if (obj) sc.scrollTop += (obj.closest('.ag-row') || obj).getBoundingClientRect().top - sc.getBoundingClientRect().top - 8; }
  if (!N && S.view === 'bodega' && !S.arrivedOnce) { S.arrivedOnce = true; save(); setTimeout(arrive, 7000); }
}

function modal(html) {
  const d = $('#modal'); d.innerHTML = `<div class="modal-in">${html}<div class="row grupo noprint"><button class="btn" data-act="print">Imprimir</button><button class="btn-3" data-act="close">Cerrar</button></div></div>`;
  BA.abrir(d);
}

const BIG = new Set(['view', 'page', 'logout', 'send', 'again', 'to-bodega', 'reset']);

// ---------- acciones con una cuenta real: escriben en Firestore; la vista se actualiza con lo que llega en vivo ----------
let busy = false;
function enNube(p, ok) {
  busy = true; update();
  p.then(x => ok && ok(x)).catch(e => toast(nube.mensaje(e))).finally(() => { busy = false; update(); });
}
const hist = (r, text) => [...(r.history || []), { t: Date.now(), text }];
function nubeAct(a, id, b) {
  const yo = me().name, opt = { item };
  switch (a) {
    case 'cancel': enNube(nube.cambiar(id, r => ({ state: 'cancelada', history: hist(r, 'Cancelada por ' + yo) }), opt),
      () => toast('Cancelada. Las unidades quedan libres para otra persona.')); return true;
    case 'approve': enNube(nube.cambiar(id, r => ({ state: 'aprobada', approvedBy: yo, history: hist(r, 'Aprobada por ' + yo) }), { ...opt, asignar: true }), r => {
      open = id; modal(`<h3>Aprobada. Este es el comprobante</h3><p class="small">${esc(user(r.userId).name)} lo recibe en Mis reservas${r.modified ? ', con los cambios que hiciste' : ''}. La bodega lo imprime, lo sella y ${esc(user(r.userId).name.split(' ')[0])} lo firma al retirar.</p>${receipt(r)}`); }); return true;
    case 'reject-ok': { const v = $('[name=rej]').value.trim(); if (!v) { errors.rej = 'Escribe el motivo: es lo que recibe la persona.'; update(); return true; }
      rejecting = null; open = null; errors = {};
      enNube(nube.cambiar(id, r => ({ state: 'rechazada', rejectReason: v, history: hist(r, 'Rechazada por ' + yo) }), opt),
        r => toast(`Rechazada. ${user(r.userId).name} ve el motivo en Mis reservas y sus unidades quedan libres.`)); return true; }
    case 'handover': { const r = S.res.find(x => x.id === id), all = r.lines.flatMap(l => l.units);
      if (!all.every(code => (scanning[id + code] || '').toUpperCase() === code)) { toast('Falta confirmar algún código, o uno no coincide con el asignado. Así se entrega siempre la unidad correcta.'); return true; }
      open = null; enNube(nube.cambiar(id, r => ({ state: 'curso', history: hist(r, 'Retirada: ' + entregado(r)) }), opt),
        () => toast(`Retiro registrado: ${entregado(r)}. La reserva está en curso.`)); return true; }
    case 'returned': A.devolver(id); return true;
    case 'logout': N.off?.(); N = null; nube.salir(); S = load(); S.view = null; S.me = null; loginErr = ''; history.replaceState(null, '', location.pathname + location.search); Rt.sync(); update('big'); return true;
    case 'arrive': case 'rival': case 'to-bodega': case 'reset': case 'view': return true; // solo en la demo
    default: return false;
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id, c = S.cart;
  // Con una modificación abierta, aprobar o rechazar actuaría sobre la reserva sin esos cambios: primero se guarda o descarta
  if (['approve', 'reject', 'reject-ok'].includes(a) && A.editing(id)) { document.getElementById('editar')?.scrollIntoView({ block: 'center' }); return toast('Tienes cambios sin guardar en esta reserva. Guárdalos o descártalos antes de aprobar o rechazar.'); }
  if (N && nubeAct(a, id, b)) return;
  const line = id && c.lines.find(l => l.itemId === id);
  switch (a) {
    case 'view': signIn(id); break;
    case 'page': navegar(id); return;
    case 'logout': S.view = null; S.me = null; loginErr = ''; forgotSent = false; history.replaceState(null, '', location.pathname + location.search); Rt.sync(); scrollTo({ top: 0, behavior: 'instant' }); break;
    case 'forgot-demo': { const email = String($('[name=email]')?.value || '').trim().toLowerCase(), u = S.users.find(x => x.email === email); loginOk = ''; loginErr = '';
      if (!email) loginErr = 'Escribe tu correo arriba y vuelve a pulsar «¿Olvidaste tu contraseña?».';
      else if (!u) loginErr = 'No hay ninguna cuenta con ese correo. Revísalo, o pide a la bodega que te cree una.';
      else { A.avisos.clave(u); save(); loginOk = `Te enviamos un enlace a ${esc(email)} para crear una contraseña nueva. En la demostración, el correo se ve en «Mis avisos» de esa cuenta.`; }
      break; }
    case 'forgot': { const email = nube.correo($('[name=email]')?.value), demoU = S.users.some(u => u.email === email);
      if (CAT.fuente !== 'firebase' || demoU) { forgotSent = true; loginErr = ''; break; }
      if (!email) { loginErr = 'Escribe tu correo arriba y vuelve a pulsar «¿Olvidaste tu contraseña?».'; break; }
      busy = true; nube.recuperar(email).then(() => { forgotSent = true; loginErr = ''; }).catch(e => { loginErr = nube.mensaje(e); })
        .finally(() => { busy = false; update(); }); break; }
    case 'activar': activando = !activando; loginErr = ''; loginOk = ''; forgotSent = false; break;
    case 'mas': { const f = filtrosCat(); Rt.poner({ n: f.n + POR_PAGINA }, { reemplazar: true }); render();
      // el foco pasa al primer artículo nuevo: con teclado o lector se sigue desde ahí
      requestAnimationFrame(() => { const h = document.querySelectorAll('.cat-lista .card h4')[f.n]; if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }); return; }
    case 'filtros': { let dl = $('#filtros-panel'); if (!dl) { dl = document.createElement('dialog'); dl.id = 'filtros-panel'; dl.className = 'cajon izq'; document.body.append(dl); }
      dl.innerHTML = `<div class="cajon-in"><header><b>Filtros</b><button class="icon-btn" type="button" data-cerrar-filtros aria-label="Cerrar los filtros"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" stroke-width="2"/></svg></button></header><div class="filtros en-cajon">${filtrosView(catalogoDatos())}</div></div>`;
      BA.abrir(dl); return; }
    case 'add': { const it = item(id); c.lines.push(it.type === 'espacio' ? { itemId: id, qty: 1, pcs: [] } : { itemId: id, qty: 1 }); break; }
    case 'inc': if (!line) return; line.qty = Math.min(line.qty + 1, Math.max(line.qty, freeCount(item(id), c.from, c.to))); delete errors.envio; break;
    case 'dec': if (!line) return; if (line.qty > 1) { line.qty--; delete errors.envio; break; } quitarLinea(line); return;
    case 'rm': if (!line) return; quitarLinea(line); return;
    case 'pc': { const lab = c.lines.find(l => l.itemId === b.dataset.sp), it = item(b.dataset.sp), tope = topePcs(it);
      errors.esp = { ...errors.esp, [it.id]: '' }; delete errors.envio;
      if (lab.pcs.includes(id)) lab.pcs = lab.pcs.filter(p => p !== id);
      else if (tope === 1) lab.pcs = [id]; // el estudiante cambia de computadora con un toque
      else if (lab.pcs.length >= tope) errors.esp[it.id] = `Como estudiante eliges hasta ${tope} computadoras en ${it.name}. Quita una para elegir otra.`;
      else lab.pcs = [...lab.pcs, id];
      break; }
    case 'pcs-todas': { const lab = c.lines.find(l => l.itemId === b.dataset.sp), it = item(b.dataset.sp), taken = pcsTaken(it, c.from, c.to);
      const libres = it.pcs.filter(p => !taken.has(p)); lab.pcs = libres.every(p => lab.pcs.includes(p)) ? [] : libres; errors.esp = { ...errors.esp, [it.id]: '' }; delete errors.envio; break; }
    case 'fechas': abrirFechas(); return;
    case 'ir-pcs': e.preventDefault(); { const k = $(`#card-${CSS.escape(id)}`); if (k) { k.scrollIntoView({ block: 'center', behavior: BA.quieto() ? 'instant' : 'smooth' }); k.querySelector('.pcs button:not([disabled])')?.focus({ preventScroll: true }); } else Rt.ir(Rt.href('catalogo', null, { vista: 'espacios' })); } return;
    case 'ver-reserva': e.preventDefault(); $('#mi-reserva')?.scrollIntoView({ block: 'start', behavior: BA.quieto() ? 'instant' : 'smooth' }); $('#mi-reserva')?.focus({ preventScroll: true }); return;
    case 'later': abrirFechas(); return;
    case 'rival': S.res.push({ id: 'r-rival', code: `${B.prefix}-${S.seq++}`, userId: 'u-val', state: 'revision', created: Date.now(), from: c.from, to: c.to, motivo: 'Entrevista urgente', nota: '',
        lines: [{ itemId: CAT.cast.audio, qty: 1, units: [] }], spaces: [], history: [] }); S.rival = true;
      toast(`Valentina acaba de reservar la última unidad de ${item(CAT.cast.audio).name} para las mismas fechas. Mira tu reserva: nadie se queda con la misma unidad.`); break;
    case 'send': if (!validate()) { update('small'); requestAnimationFrame(() => $('#portal .err:not(.cart-pie .err):not(.envio-barra .err)')?.scrollIntoView({ block: 'center', behavior: 'smooth' })); return; }
      send(true); scrollTo({ top: 0, behavior: 'instant' }); break;
    case 'again': sent = null; break;
    case 'to-bodega': { const r = sent; signIn('bodega'); history.replaceState(null, '', location.pathname + location.search + Rt.href('reserva', r)); aplicarRuta(); save(); update('big'); setTimeout(() => flashRow(r), 450); return; }
    case 'reset': BA.confirmar({ titulo: '¿Reiniciar la demostración?', detalle: '<p>Las reservas, cuentas, avisos y cambios del inventario vuelven a los de ejemplo. Lo que hiciste en esta demostración se borra de este navegador.</p>', si: 'Sí, reiniciar', no: 'No' })
        .then(ok => { if (!ok) return; localStorage.removeItem(KEY); S = fresh(); sent = null; open = null; errors = {}; save(); update('big'); toast('La demostración volvió a empezar.'); }); return;
    case 'cancel': { const r = S.res.find(x => x.id === id);
      BA.confirmar({ titulo: `¿Cancelar la reserva ${r.code}?`, detalle: `<p>${esc(listaRes(r))}</p><p>Las unidades quedan libres para otra persona. Si la necesitas de nuevo, tendrás que enviarla otra vez.</p>`, si: 'Sí, cancelar', no: 'No, mantenerla' }).then(ok => {
        if (!ok) return; const antes = foto(); r.state = 'cancelada'; r.history.push({ t: Date.now(), text: 'Cancelada por ' + me().name });
        save(); update(); toast(`Cancelaste ${r.code}. Las unidades quedan libres para otra persona.`, antes); });
      return; }
    case 'approve': { const r = S.res.find(x => x.id === id), antes = foto(); assign(r); r.state = 'aprobada'; r.approvedBy = me().name;
      r.history.push({ t: Date.now(), text: 'Aprobada por ' + me().name }); A.avisos.aprobada(r); open = id; save(); update();
      modal(`<h3>Aprobada. Este es el comprobante</h3><p class="small">${esc(user(r.userId).name)} lo recibe por correo${r.modified ? ', con los cambios que hiciste' : ''}. La bodega lo imprime, lo sella y ${esc(user(r.userId).name.split(' ')[0])} lo firma al retirar.</p>${receipt(r)}`);
      toast(`Aprobaste ${r.code} de ${user(r.userId).name}.`, antes); return; }
    case 'reject': rejecting = id; break;
    case 'reject-q': { const r = S.res.find(x => x.id === id), u = user(r.userId);
      BA.confirmar({ titulo: `¿Rechazar la reserva ${r.code} de ${esc(u.name)}?`, detalle: `<p>${esc(listaRes(r))}</p><p>${esc(u.name.split(' ')[0])} recibe el motivo por correo y sus unidades quedan libres.</p>`, si: 'Sí, rechazar',
        campo: { etiqueta: 'Motivo del rechazo <small>lo recibe por correo</small>', placeholder: 'Por qué no se puede prestar', obligatorio: 'Escribe el motivo: es lo que recibe por correo.' } })
        .then(m => { if (!m) return; const antes = foto(); r.state = 'rechazada'; r.rejectReason = m; r.history.push({ t: Date.now(), text: 'Rechazada por ' + me().name }); A.avisos.rechazada(r);
          save(); update(); toast(`Rechazaste ${r.code}. ${u.name} recibe el motivo por correo.`, antes); }); return; }
    case 'reject-no': rejecting = null; errors = {}; break;
    case 'reject-ok': { const v = $('[name=rej]').value.trim(); if (!v) { errors.rej = 'Escribe el motivo: es lo que recibe por correo.'; break; }
      const r = S.res.find(x => x.id === id), antes = foto(); r.state = 'rechazada'; r.rejectReason = v; r.history.push({ t: Date.now(), text: 'Rechazada por ' + me().name }); A.avisos.rechazada(r); rejecting = null; open = null; errors = {};
      if (Rt.R.q.get('accion')) Rt.poner({ accion: '' }, { reemplazar: true });
      save(); update(); toast(`Rechazaste ${r.code}. ${user(r.userId).name} recibe el motivo por correo y sus unidades quedan libres.`, antes); return; }
    case 'receipt': modal(receipt(S.res.find(x => x.id === id))); return;
    case 'handover': { const r = S.res.find(x => x.id === id); const all = r.lines.flatMap(l => l.units);
      const ok = all.every(code => (scanning[id + code] || '').toUpperCase() === code);
      if (!ok) { toast('Falta confirmar algún código, o uno no coincide con el asignado. Así se entrega siempre la unidad correcta.'); return; }
      const antes = foto(); r.state = 'curso'; r.history.push({ t: Date.now(), text: 'Retirada: ' + entregado(r) }); open = null;
      if (Rt.R.q.get('accion')) Rt.poner({ accion: '' }, { reemplazar: true });
      save(); update(); toast(`Retiro registrado: ${entregado(r)}. La reserva está en curso.`, antes); return; }
    case 'returned': A.devolver(id); return;
    case 'arrive': arrive(); return;
    case 'print': print(); return;
    case 'close': BA.cerrar($('#modal')); return;
    case 'volver': BA.volver(madre()); return;
    default: return;
  }
  save(); update(BIG.has(a) ? 'big' : 'small');
});
document.addEventListener('submit', e => {
  if (e.target.dataset.form === 'perfil-wa') { e.preventDefault(); const w0 = String(new FormData(e.target).get('wa') || '').trim(), w = BA.whatsapp(w0), u = me();
    if (u.role !== 'admin' && !w) return toast(w0 ? 'Ese WhatsApp no parece un celular: escríbelo como 099 123 4567 o con el código del país, +593 99 123 4567.' : 'Tu WhatsApp es obligatorio: la bodega te escribe ahí si falta algo de un préstamo.');
    const antes = foto(); u.wa = w || w0; save(); update(); return toast('Guardado. La bodega usará este número.', antes); }
  if (e.target.dataset.form === 'perfil-clave') { e.preventDefault(); const f = new FormData(e.target), p = String(f.get('pass') || '');
    if (p.length < 6) return toast('La contraseña debe tener al menos 6 caracteres.'); if (p !== String(f.get('pass2') || '')) return toast('Las dos contraseñas no coinciden.');
    return nube.cambiarClave(p).then(() => { e.target.reset(); toast('Listo: desde ahora entras con tu contraseña nueva.'); }).catch(er => toast(er.code === 'auth/requires-recent-login' ? 'Por seguridad, sal, vuelve a entrar y cámbiala enseguida.' : nube.mensaje(er))); }
  if (e.target.dataset.form === 'login-demo') { e.preventDefault(); loginOk = ''; loginErr = 'En la demostración se entra con las cuentas de arriba, con un clic. Con las cuentas de la bodega, aquí entras con tu correo y tu contraseña.'; return render(); }
  if (e.target.dataset.form !== 'login') return; e.preventDefault();
  const f = new FormData(e.target), email = String(f.get('email') || '').trim().toLowerCase(), pass = String(f.get('pass') || '');
  const u = S.users.find(x => x.email === email);
  if (!/@(estud\.)?usfq\.edu\.ec$/.test(email)) { loginErr = 'Usa tu correo institucional de la USFQ, el que termina en usfq.edu.ec.'; return update(); }
  loginOk = ''; forgotSent = false;
  if (activando) {
    if (pass.length < 6) { loginErr = 'La contraseña debe tener al menos 6 caracteres.'; return update(); }
    if (pass !== String(f.get('pass2') || '')) { loginErr = 'Las dos contraseñas no coinciden.'; return update(); }
    busy = true; loginErr = '';
    nube.activar(email, pass).then(() => { activando = false; loginOk = `Te enviamos un correo a ${esc(email)} para verificarlo. Ábrelo y después entra con tu contraseña.`; })
      .catch(e => { loginErr = nube.mensaje(e); }).finally(() => { busy = false; update(); });
    return update();
  }
  if (!pass) { loginErr = 'Escribe tu contraseña.'; return update(); }
  if (u && !PRODUCCION) { loginErr = ''; signIn(u.role === 'admin' ? 'bodega' : u.role, u.id); return update('big'); } // cuenta demo
  if (CAT.fuente !== 'firebase') { loginErr = 'No encontramos esa cuenta. Las cuentas las crea la bodega: escríbele si aún no tienes una.'; return update(); }
  busy = true; loginErr = '';
  nube.entrar(email, pass).then(iniciar).catch(e => { loginErr = nube.mensaje(e); }).finally(() => { busy = false; update(); });
  update();
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.name === 'motivo') { S.cart.motivo = t.value; save(); return; }
  if (t.name === 'nota') { S.cart.nota = t.value; save(); return; }
  if (t.name === 'q' && S.page === 'catalogo') { Rt.poner({ q: t.value, n: '' }, { reemplazar: true }); render(); return; }
  if (t.name === 'scan') { scanning[t.dataset.id + t.dataset.code] = t.value.trim(); clearTimeout(t._d); t._d = setTimeout(render, 450); return; }
});

// el menú ☰: en el portal, las páginas de la cuenta; en la portada, sus secciones y entrar (base.js lo dibuja)
BA.menuDe(() => {
  if (!$('#portal')) return { titulo: 'Bodega COCOA', nav: [{ t: 'Inicio', h: './' }, { t: 'Funciones de la plataforma', h: 'funcionalidades.html' }, { t: 'Entrar', h: 'app.html' }] };
  if (!S.view) return { titulo: 'Bodega COCOA', nav: [{ t: 'Inicio', h: './' }] };
  const u = me(), admin = S.view === 'bodega', g = grupoDe(S.page);
  return { titulo: esc(u.name), nav: paginasDe(u, admin).map(([k, t, n, q]) => ({ t, h: Rt.href(k), n, q, actual: g === k })),
    perfil: Rt.href('perfil'), cuenta: [{ t: 'Mi perfil', h: Rt.href('perfil'), actual: S.page === 'perfil' }, { t: 'Cambiar de cuenta', act: 'logout' }, { t: 'Inicio de la Bodega COCOA', h: './' }] };
});

// portal: ?cuenta=estudiante|profesor|bodega entra directo con esa cuenta demo
const q = new URLSearchParams(location.search).get('cuenta');
if ($('#portal') && q && DEMO[q] && !PRODUCCION) { Rt.sync(); signIn(q); history.replaceState(null, '', location.pathname + location.hash); }
// Si no se pudo guardar el inventario, se vuelve a lo último que hay en Firebase
const invRestaurar = () => { S.inv = N?.invRemoto ? JSON.parse(N.invRemoto) : A.emptyInv(); S.items = A.buildItems(CAT.items, S.inv); };
A.init({ EV, errorFechas, soloProf, foto, confirmar: BA.confirmar, S: () => S, isN: () => !!N, invV: () => N?.invV || 0, invRestaurar, enNube, CAT, render, esc, tag, stars, photo, squares, hm, day, dayLong, when, ago, user, item, usable, freeCount, overlaps, assign, wa, toast,
  update, save, nube, $, HOLDING, STATES, me, spaceTaken, pcsTaken });
const CX = { errorFechas, soloProf, A, EV, save, asignar: assign, prefijo: B.prefix, foto, confirmar: BA.confirmar, S: () => S, isN: () => !!N, CAT, esc, user, item, hm, day, dayLong, when, ago, tag, stars, photo, usable, freeCount, spaceTaken, pcsTaken, wa, HOLDING, STATES, me, receipt, toast, update, render,
  rejecting: () => rejecting, scanning: () => scanning, errors: () => errors, aprobarLote, qrAprobar, serieDe: (code, r) => N?.series?.get(code) || r.lines.map(l => item(l.itemId).units?.find(u => u.code === code)?.serial).find(Boolean) };
P.init(CX); PG.init(CX); GE.init(CX); T.init(CX); EV.init(CX); G.init(CX); RP.init(CX);
// Las reglas del reloj (18, 23 y 25, reloj.js) también corren en la demostración, como en el servidor: al abrir y cada
// minuto. Lo que vence mientras miras se ve vencer, con su correo y el bloqueo de la cuenta.
function relojDemo() {
  if (N || !S.res) return 0; const hechos = transiciones(S.res, Date.now());
  for (const t of hechos) { const r = S.res.find(x => x.id === t.id), u = user(r.userId);
    r.state = t.a; r.history = [...(r.history || []), { t: Date.now(), text: t.texto }];
    if (t.incidencia) u.incidents = [...(u.incidents || []), { d: 0, type: t.incidencia.type, text: `${t.incidencia.nombre} (${r.code})` }];
    if (t.bloquea && u.state === 'activo') Object.assign(u, { state: 'bloqueado', estadoPor: 'Bloqueo automático de la bodega', estadoCuando: Date.now(), estadoMotivo: `Su devolución ${r.code} venció: se desbloquea al devolver.` });
    if (t.a === 'vencida') A.avisos.vencida(r); }
  if (hechos.length) save(); return hechos.length;
}
if (!PRODUCCION) { relojDemo(); setInterval(() => { if (relojDemo() && S.view) update(); }, 60e3); }
Rt.sync(); if (S.view) aplicarRuta();
landing(); showcase(); render();
if ($('#portal') && CUENTAS_REALES && CAT.fuente === 'firebase' && !q) nube.sesionAbierta().then(c => c && iniciar(c));
// portada: los mosaicos aparecen al entrar en pantalla
if ($('#features') && !BA.quieto() && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('reveal');
  const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.tile, .roadmap li').forEach((el, i) => { el.style.setProperty('--d', `${(i % 3) * 70}ms`); io.observe(el); });
}
