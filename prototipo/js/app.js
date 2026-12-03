// Prototipo de la plataforma de reservas de la Bodega COCOA (identidad USFQ).
// Contiene: las secciones de la portada (lo que la plataforma propone, desde las decisiones del cliente) y una
// demostración que funciona: catálogo, carrito y envío como estudiante; panel del día y aprobación como bodega.
// El estado vive en localStorage; dos pestañas abiertas se actualizan solas entre sí (evento storage).
// El catálogo del portal sale de catalogo.js: el del curso, desde Firebase, o el inventado de la demo.
import { CATEGORIAS, FIN_SEMESTRE, seedItems, seedUsers, seedReservations, workday, at, iso, DEMO_CAST } from './data.js';
import { cargarCatalogo } from './catalogo.js';
import * as nube from './nube.js';

// N: la sesión de una cuenta real (Firebase). Sin N, el portal es la demo en localStorage.
let N = null;

// La portada siempre muestra la demo; el portal carga el catálogo del curso si hay emulador con datos.
const CAT = document.getElementById('portal') ? await cargarCatalogo() : { fuente: 'demo', categorias: CATEGORIAS, items: seedItems(), cast: DEMO_CAST };

const B = { name: 'Bodega COCOA', prefix: 'BC', receiptHead: 'USFQ · Bodega COCOA', receiptLogo: 'img/usfq-dark.svg' };
const KEY = `bodega-cocoa-prototipo-v3:${CAT.fuente}`; // cada catálogo guarda sus propias reservas
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HOLDING = ['revision', 'aprobada', 'curso', 'vencida'];
const STATES = {
  revision: ['En revisión', 'La bodega la está viendo'], aprobada: ['Aprobada', 'Lista para retirar'],
  curso: ['En curso', 'Los equipos están contigo'], vencida: ['Vencida', 'Pasó la hora de devolver'],
  devuelta: ['Devuelta', 'Todo de vuelta en su lugar'], rechazada: ['Rechazada', 'La bodega no pudo aprobarla'],
  cancelada: ['Cancelada', 'La cancelaste tú o la bodega'], noretiro: ['No retirada', 'Las unidades se liberaron'],
};

// ---------- estado ----------
function fresh() {
  const t1 = workday(1);
  return { items: CAT.items, users: seedUsers(), res: seedReservations(B.prefix, CAT.items, CAT.cast), seq: 2700,
    cart: { lines: [], from: at(t1, '09:00'), to: at(t1, '17:00'), motivo: '', nota: '' },
    view: null, me: null, page: 'catalogo', arrivedOnce: false, born: Date.now() };
}
let S = load();
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Date.now() - s.born < 6 * 36e5) return { ...s, items: CAT.items }; } catch {}
  return fresh();
}
// Los artículos no se guardan: vienen siempre del catálogo, así una importación nueva se ve al recargar.
function save() { if (N) return; localStorage.setItem(KEY, JSON.stringify({ ...S, items: undefined })); }
addEventListener('storage', e => { if (N || e.key !== KEY || !e.newValue) return;
  const before = new Set(S.res.map(r => r.id)); S = { ...JSON.parse(e.newValue), items: CAT.items };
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
const ago = t => { const m = Math.round((Date.now() - t) / 60e3); return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} días`; };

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
const photo = (it, cls = '') => it.img || it.src
  ? `<img class="ph ${cls}" src="${it.src ? esc(it.src) : `img/${it.img}`}" alt="${esc(it.alt)}" loading="lazy" width="960" height="720">`
  : `<div class="ph ph-none ${cls}" role="img" aria-label="${esc(it.name)}, sin foto todavía"><small>Foto de la bodega, pronto</small></div>`;
const wa = u => `https://wa.me/?text=${encodeURIComponent(`Hola ${u.name.split(' ')[0]}, te escribimos de la Bodega COCOA.`)}`;

let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 5200);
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
  { id: 'responsable', title: 'Cada préstamo <em>tiene responsable</em>', text: 'Cinco estrellas, bloqueo hasta devolver y WhatsApp a un toque.', show: 'puntaje' },
  { id: 'reglas', title: 'Las reglas de la bodega, <em>en el sistema</em>', text: '', show: 'reglas' },
];
const ROADMAP = [
  ['Entrar con la cuenta USFQ', 'Microsoft, coordinado con TI.'],
  ['Etiquetas QR', 'En cada unidad y en el comprobante: se escanea y listo.'],
  ['Comprobante sin papel', 'Llega directo a seguridad, sin imprimir.'],
  ['Calendario de Outlook', 'El retiro y la devolución, en tu calendario.'],
  ['Qué conviene comprar', 'Estadísticas de uso para invertir el presupuesto donde más se pide.'],
  ['Mantenimiento preventivo', 'Avisos por horas de uso y por fechas.'],
  ['Avisos por WhatsApp o Teams', 'Además del correo.'],
  ['En inglés', 'Los textos ya están reunidos para traducirlos.'],
];
function landing() {
  const host = $('#features'); if (!host) return;
  host.innerHTML = FEATURES.map((f, i) => `<article class="tile t-${f.id}" id="f-${f.id}">
    <div class="tile-t"><span class="num"><b class="code">${String(i + 1).padStart(2, '0')}</b></span><h3>${f.title}</h3>${f.text ? `<p>${f.text}</p>` : ''}</div>
    <div class="tile-v"><span class="tone" aria-hidden="true"></span><div class="proof" data-show="${f.show}"></div></div></article>`).join('');
  const rm = $('#roadmap'); if (rm) rm.innerHTML = ROADMAP.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('');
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
    return `<li><img src="img/${it.img}" alt="" width="64" height="48"><b>${it.name}</b><span class="stepper sm"><button data-x="cdec" data-id="${id}" aria-label="Uno menos de ${it.name}" ${LS.cart[id] <= 0 ? 'disabled' : ''}>−</button><b>${LS.cart[id]}</b><button data-x="cinc" data-id="${id}" aria-label="Uno más de ${it.name}" ${LS.cart[id] >= 4 ? 'disabled' : ''}>+</button></span></li>`; }).join('')}
    <li><img src="img/podcast.jpg" alt="" width="64" height="48"><b>Estudio Podcast</b><span class="code">10:00–12:00</span></li></ul>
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
      el.innerHTML = us.map(u => `<li><button class="urow" data-x="user" aria-expanded="false"><span><b>${esc(u.name)}</b><small>${u.incidents.length ? u.incidents.length + (u.incidents.length > 1 ? ' incidencias' : ' incidencia') : 'Sin incidencias'}${u.state !== 'activo' ? ` · <em class="ustate ${u.state}">${u.state}</em>` : ''}</small></span>${stars(u.stars)}</button>
        <div class="uinc" hidden>${u.incidents.length ? `<ul>${u.incidents.map(i => `<li>${esc(i.text)} <span class="code">${String(i.delta).replace('.', ',')}</span></li>`).join('')}</ul>` : '<p>Devuelve todo completo y a tiempo. Su puntaje sube con cada préstamo así.</p>'}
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
      <li><b class="code">15 min</b><span>Tolerancia de la devolución, que la bodega ajusta hasta 30.</span></li>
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

// ---------- comprobante ----------
function receipt(r, compact = false) {
  const u = user(r.userId);
  const rows = r.lines.map(l => { const it = item(l.itemId);
    return `<tr><td>${esc(it.name)}</td><td class="code">${l.units.length ? l.units.join(', ') : `${l.qty} u.`}</td></tr>`; }).join('')
    + r.spaces.map(s => { const it = item(s.itemId); return `<tr><td>${esc(it.name)}</td><td class="code">${s.pcs.length ? s.pcs.join(', ') : 'Espacio'}</td></tr>`; }).join('');
  return `<article class="receipt${compact ? ' compact' : ''}" aria-label="Comprobante ${r.code}">
    <header><span>${B.receiptLogo ? `<img class="rlogo" src="${B.receiptLogo}" alt="USFQ" width="76" height="24"> Bodega COCOA` : esc(B.receiptHead)}</span><b class="code rc">${r.code}</b></header>
    <dl><div><dt>Quién</dt><dd>${esc(u.name)}</dd></div><div><dt>Para qué</dt><dd>${esc(r.motivo)}</dd></div>
    <div><dt>Retiro</dt><dd>${dayLong(r.from)}, ${hm(r.from)}</dd></div><div><dt>Devolución</dt><dd>${dayLong(r.to)}, ${hm(r.to)}</dd></div></dl>
    <table><thead><tr><th>Artículo</th><th>Unidades</th></tr></thead><tbody>${rows}</tbody></table>
    <footer><div class="sign"><span>Sello de la bodega</span></div><div class="sign"><span>Firma de ${esc(u.name.split(' ')[0])}</span></div>
    <p>Aprobó ${esc(r.approvedBy || 'la bodega')}</p></footer><div class="colorbar" aria-hidden="true"></div></article>`;
}

// ---------- demo: estudiante ----------
const TIMES = (() => { const out = []; for (let m = 8 * 60 + 30; m <= 17 * 60 + 20; m += 10) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`); return out; })();
const dateIn = t => iso(new Date(t));
const timeSel = (name, t) => `<select name="${name}" aria-label="Hora">${TIMES.map(x => `<option ${x === hm(t) ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
// enviada: la reserva recién creada en Firebase, hasta que el listener la traiga a S.res
let cat = 'todo', query = '', sent = null, enviada = null, errors = {};

function studentView() {
  const c = S.cart, who = me();
  if (sent) { const r = S.res.find(x => x.id === sent) || enviada;
    return `<div class="done"><div class="done-in">${tag('revision')}<h3>Recibimos tu reserva <span class="code">${r.code}</span></h3>
      <p>Queda en revisión y sus unidades ya están apartadas: nadie más puede tomarlas. Te avisamos por correo cuando la bodega la apruebe, con tu comprobante.</p>
      <div class="row"><button class="btn" data-act="page" data-id="mis">Ver mis reservas</button>${N ? '' : '<button class="btn-2" data-act="to-bodega">Verla llegar a la bodega, como administrador</button>'}</div></div></div>`; }
  const list = S.items.filter(i => (cat === 'todo' || i.cat === cat) && (!query || (i.name + i.area).toLowerCase().includes(query.toLowerCase())));
  const inCart = id => c.lines.find(l => l.itemId === id);
  const cards = list.map(it => {
    const line = inCart(it.id);
    if (it.type === 'espacio') {
      const prof = it.who === 'profesores' && who.role !== 'profesor';
      const taken = !it.pcs && spaceTaken(it, c.from, c.to);
      const pcsT = it.pcs ? pcsTaken(it, c.from, c.to) : null;
      const freePcs = it.pcs ? it.pcs.length - pcsT.size : 0;
      return `<article class="card">${photo(it)}<div class="card-b"><h4>${esc(it.name)}</h4>
        <p class="who">${it.who === 'profesores' ? 'Solo profesores' : 'Estudiantes y profesores'}</p>
        <p class="avail">${it.pcs ? `${squares(freePcs, 16)}<span>${freePcs} de 16 computadoras libres</span>` : taken ? '<span>Ocupado en ese horario</span>' : '<span>Libre en ese horario</span>'}</p>
        ${prof ? `<p class="hint">Lo reservan los profesores. Si lo necesitas para una clase, pídeselo a tu profesor.</p>`
          : line ? `<button class="btn-2" data-act="rm" data-id="${it.id}">Quitar de mi reserva</button>`
          : taken ? `<button class="btn-2" data-act="later">Ver otras fechas</button>`
          : `<button class="btn" data-act="add" data-id="${it.id}">Añadir a mi reserva</button>`}</div></article>`;
    }
    const total = usable(it), free = freeCount(it, c.from, c.to);
    return `<article class="card">${photo(it)}<div class="card-b"><h4>${esc(it.name)}</h4><p class="who">${esc(it.area)}${it.type === 'kit' ? ' · kit' : ''}</p>
      <p class="avail">${free ? `${squares(free, total)}<span>${free} de ${total} libres</span>` : '<span>Sin unidades libres para estas fechas</span>'}</p>
      ${line ? `<div class="stepper"><button data-act="dec" data-id="${it.id}" aria-label="Uno menos">−</button><b>${line.qty}</b><button data-act="inc" data-id="${it.id}" aria-label="Uno más" ${line.qty >= free ? 'disabled' : ''}>+</button><span>en tu reserva</span></div>`
        : free ? `<button class="btn" data-act="add" data-id="${it.id}">Añadir a mi reserva</button>` : `<button class="btn-2" data-act="later">Ver otras fechas</button>`}
      ${!N && it.id === CAT.cast.audio && free === 1 && !S.rival ? `<button class="sim" data-act="rival">Simular: otra persona la reserva ahora</button>` : ''}</div></article>`;
  }).join('') || `<p class="empty">Nada coincide con «${esc(query)}». Prueba con otra palabra o mira todo el catálogo.</p>`;
  return `<div class="shop"><div class="cat">
    <div class="when"><label>Retiro<span><input type="date" name="fromD" value="${dateIn(c.from)}">${timeSel('fromT', c.from)}</span></label>
      <label>Devolución<span><input type="date" name="toD" value="${dateIn(c.to)}">${timeSel('toT', c.to)}</span></label>
      <label class="search">Buscar<input type="search" name="q" value="${esc(query)}" placeholder="Cámara, micrófono, estudio…"></label></div>
    <p class="small when-read">Retiro ${dayLong(c.from)}, ${hm(c.from)} · devolución ${dayLong(c.to)}, ${hm(c.to)}</p>
    ${errors.dates ? `<p class="err" role="alert">${errors.dates}</p>` : ''}
    <div class="chips" role="group" aria-label="Categorías">${[{ id: 'todo', name: 'Todo' }, ...CAT.categorias].map(k => `<button class="chip" aria-pressed="${cat === k.id}" data-act="cat" data-id="${k.id}">${k.name}</button>`).join('')}</div>
    ${CAT.fuente === 'firebase' ? `<p class="small source">Catálogo demo del curso: ${S.items.filter(i => i.type !== 'espacio').length} artículos, leídos de Firebase.</p>` : ''}
    <div class="grid">${cards}</div></div>
    <aside class="cart" aria-label="Mi reserva">${cartView()}</aside></div>`;
}

function cartView() {
  const c = S.cart;
  if (!c.lines.length) return `<h3>Mi reserva</h3><p class="empty-s">Todavía no añadiste nada. Elige del catálogo; todo va en una sola reserva.</p>`;
  const lines = c.lines.map(l => { const it = item(l.itemId);
    if (it.type === 'espacio') {
      const taken = it.pcs ? pcsTaken(it, c.from, c.to) : null;
      return `<li><div class="l-h"><b>${esc(it.name)}</b><button class="x" data-act="rm" data-id="${it.id}" aria-label="Quitar ${esc(it.name)}">×</button></div>
        ${it.pcs ? `<p class="small">Elige las computadoras exactas:</p><div class="pcs">${it.pcs.map(p => `<button class="code" data-act="pc" data-id="${p}" aria-pressed="${l.pcs.includes(p)}" ${taken.has(p) ? 'disabled title="Ocupada"' : ''}>${p.slice(3)}</button>`).join('')}</div>
        ${errors.pcs ? `<p class="err">${errors.pcs}</p>` : ''}` : `<p class="small">${hm(c.from)}–${hm(c.to)}</p>`}</li>`; }
    const free = freeCount(it, c.from, c.to), short = l.qty > free;
    return `<li class="${short ? 'conflict' : ''}"><div class="l-h"><b>${esc(it.name)}</b><span class="code">× ${l.qty}</span><button class="x" data-act="rm" data-id="${it.id}" aria-label="Quitar ${esc(it.name)}">×</button></div>
      ${short ? `<p class="err" role="alert">${free ? `Solo quedan ${free} para estas fechas.` : 'Mientras armabas tu reserva, otra persona apartó la última unidad para estas fechas.'} Quítala o cambia las fechas; lo demás sigue guardado.</p>` : ''}</li>`;
  }).join('');
  return `<h3>Mi reserva</h3><p class="small">Retiro ${when(c.from)} · devolución ${when(c.to)}</p><ul class="lines">${lines}</ul>
    <label>Motivo<input name="motivo" value="${esc(c.motivo)}" placeholder="Para qué la usas: clase, tesis, producción" ${errors.motivo ? 'aria-invalid="true"' : ''}></label>
    ${errors.motivo ? `<p class="err">${errors.motivo}</p>` : ''}
    <label>Nota <small>opcional</small><textarea name="nota" rows="2" placeholder="Quién retira, para qué producción…">${esc(c.nota)}</textarea></label>
    <button class="btn wide" data-act="send" ${busy ? 'disabled' : ''}>${busy ? 'Enviando…' : 'Enviar reserva'}</button>
    <p class="small">La bodega la revisa. Puedes cancelarla hasta una hora antes del retiro.</p>`;
}

function validate() {
  const c = S.cart; errors = {};
  const now = Date.now(), d1 = new Date(c.from), d2 = new Date(c.to);
  const wk = d => d.getDay() !== 0 && d.getDay() !== 6;
  const onlyLab = c.lines.length && c.lines.every(l => item(l.itemId).anyReturn);
  if (c.from < now + 2 * 36e5) errors.dates = 'El retiro debe ser al menos 2 horas después de enviar la reserva, para que la bodega la apruebe y la prepare.';
  else if (c.from > now + 30 * 864e5) errors.dates = 'Puedes reservar hasta 30 días antes del retiro.';
  else if (c.to <= c.from) errors.dates = 'La devolución debe ser después del retiro.';
  else if (!wk(d1) || (!wk(d2) && !onlyLab)) errors.dates = 'La bodega atiende retiros y devoluciones de lunes a viernes, de 08:30 a 17:20.';
  else if (dateIn(c.to) > FIN_SEMESTRE) errors.dates = 'El préstamo puede durar como máximo hasta el último día del semestre, el 18 de diciembre.';
  if (!c.motivo.trim()) errors.motivo = 'Cuéntale a la bodega para qué la usas; ayuda a aprobarla rápido.';
  const lab = c.lines.find(l => item(l.itemId).pcs);
  if (lab && !lab.pcs.length) errors.pcs = 'Elige al menos una computadora: el laboratorio se reserva con la computadora exacta.';
  const short = c.lines.some(l => item(l.itemId).type !== 'espacio' && l.qty > freeCount(item(l.itemId), c.from, c.to));
  return !Object.keys(errors).length && !short;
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
  S.res.unshift(r); S.cart = { ...c, lines: [], motivo: '', nota: '' }; S.rival = false; sent = id; save();
}

// ---------- demo: bodega ----------
let open = null, rejecting = null, scanning = {};
function adminView() {
  const adminName = me().name;
  const today = S.res.filter(r => (isToday(r.from) && ['aprobada', 'revision'].includes(r.state)) || (isToday(r.to) && r.state === 'curso'));
  const review = S.res.filter(r => r.state === 'revision').sort((a, b) => a.from - b.from);
  const overdue = S.res.filter(r => r.state === 'vencida');
  const pick = S.res.filter(r => r.state === 'aprobada').sort((a, b) => a.from - b.from);
  const count = (n, t) => `<div class="kpi"><b>${n}</b><span>${t}</span></div>`;
  const agenda = [...S.res.filter(r => ['aprobada', 'revision'].includes(r.state) && isToday(r.from)).map(r => ({ t: r.from, r, k: 'Retiro' })),
    ...S.res.filter(r => ['curso', 'vencida'].includes(r.state) && isToday(r.to)).map(r => ({ t: r.to, r, k: 'Devolución' }))].sort((a, b) => a.t - b.t);
  return `<div class="adm">
    <div class="kpis">${count(review.length, 'por revisar')}${count(agenda.filter(a => a.k === 'Retiro').length, 'retiros hoy')}${count(agenda.filter(a => a.k === 'Devolución').length, 'devoluciones hoy')}${count(overdue.length, overdue.length === 1 ? 'vencida' : 'vencidas')}</div>
    <div class="adm-cols"><section><h3>Solicitudes por revisar <span class="live"><i></i>en vivo</span></h3>
      ${review.length ? `<ul class="rlist">${review.map(r => reqRow(r)).join('')}</ul>` : `<p class="empty-s">Todo revisado. Las nuevas aparecen aquí solas.</p>`}
      ${N ? '' : '<button class="sim" data-act="arrive">Simular: llega una reserva nueva</button>'}
      <h3>Listas para retirar</h3><ul class="rlist">${pick.map(r => reqRow(r)).join('') || '<li class="empty-s">Nada por entregar.</li>'}</ul></section>
    <section><h3>Hoy</h3><ol class="agenda">${agenda.map(a => `<li data-res="${a.r.id}"><span class="code">${hm(a.t)}</span><span>${a.k} · <b>${esc(user(a.r.userId).name)}</b> <span class="code">${a.r.code}</span></span>${tag(a.r.state)}</li>`).join('') || '<li class="empty-s">Sin movimientos hoy.</li>'}</ol>
      <h3>Vencidas</h3>${overdue.map(r => { const u = user(r.userId);
        return `<div class="overdue" data-res="${r.id}">${tag('vencida')}<p><b>${esc(u.name)}</b> debía devolver ${r.lines.map(l => l.units.join(', ')).join(', ')} a las ${hm(r.to)}. Está bloqueado hasta que devuelva.</p>
        <div class="row"><a class="btn-2" href="${wa(u)}" target="_blank" rel="noopener">Escribir por WhatsApp</a><button class="btn-2" data-act="returned" data-id="${r.id}">Registrar devolución</button></div></div>`; }).join('') || '<p class="empty-s">Nada vencido.</p>'}
      <button class="btn-2 wide" data-act="export">Exportar reservas a Excel</button></section></div></div>`;
}

function reqRow(r) {
  const u = user(r.userId), isOpen = open === r.id;
  const items = [...r.lines.map(l => `${item(l.itemId).name} × ${l.qty}`), ...r.spaces.map(s => item(s.itemId).name + (s.pcs.length ? ` (${s.pcs.length} computadoras)` : ''))].join(' · ');
  let body = '';
  if (isOpen && r.state === 'revision') body = `<div class="req-b">
    <div class="who-card"><div><b>${esc(u.name)}</b><small>${u.role === 'profesor' ? 'Profesor' : 'Estudiante'} · ${esc(u.email)}</small></div>${stars(u.stars)}
      <a class="wa" href="${wa(u)}" target="_blank" rel="noopener">WhatsApp</a></div>
    ${u.incidents.length ? `<ul class="inc">${u.incidents.map(i => `<li>${esc(i.text)} <span class="code">${String(i.delta).replace('.', ',')}</span></li>`).join('')}</ul>` : ''}
    <p><b>Motivo.</b> ${esc(r.motivo)}</p>${r.nota ? `<p><b>Nota.</b> ${esc(r.nota)}</p>` : ''}
    <p class="small">Retiro ${when(r.from)} · devolución ${when(r.to)}</p>
    <ul class="mod">${r.lines.map(l => { const it = item(l.itemId), free = freeCount(it, r.from, r.to, r.id);
      return `<li><span>${esc(it.name)}</span><div class="stepper"><button data-act="mdec" data-id="${r.id}" data-item="${it.id}" aria-label="Uno menos">−</button><b>${l.qty}</b><button data-act="minc" data-id="${r.id}" data-item="${it.id}" ${l.qty >= free ? 'disabled' : ''} aria-label="Uno más">+</button></div><small>${free} libres</small></li>`; }).join('')}
      ${r.spaces.map(s => `<li><span>${esc(item(s.itemId).name)}</span><small class="code">${s.pcs.join(' ')}</small></li>`).join('')}</ul>
    ${rejecting === r.id ? `<label>Motivo del rechazo<textarea name="rej" rows="2" placeholder="Lo recibe ${esc(u.name.split(' ')[0])} por correo"></textarea></label>${errors.rej ? `<p class="err">${errors.rej}</p>` : ''}
      <div class="row"><button class="btn" data-act="reject-ok" data-id="${r.id}">Rechazar y avisar</button><button class="btn-2" data-act="reject-no">Volver</button></div>`
      : `<div class="row"><button class="btn" data-act="approve" data-id="${r.id}">Aprobar</button><button class="btn-2" data-act="reject" data-id="${r.id}">Rechazar</button></div>`}</div>`;
  if (isOpen && r.state === 'aprobada') {
    const all = r.lines.flatMap(l => l.units);
    body = `<div class="req-b"><p class="small">Escanea o escribe el código de cada unidad que entregas.</p>
      ${all.map(code => { const v = scanning[r.id + code] || ''; const bad = v && v.toUpperCase() !== code;
        const serial = N?.series?.get(code) || r.lines.map(l => item(l.itemId).units?.find(u => u.code === code)?.serial).find(Boolean);
        return `<label class="scanrow"><span>Asignada <b class="code">${code}</b>${serial ? ` <small>serie <span class="code">${esc(serial)}</span></small>` : ''}</span><input class="code" name="scan" data-id="${r.id}" data-code="${code}" value="${esc(v)}" placeholder="${code.replace(/\d+$/, '') || 'N.º de activo'}…" autocomplete="off">
          ${v ? bad ? `<em class="err" role="alert">${esc(v.toUpperCase())} no es la unidad asignada. Entrega ${code}.</em>` : '<em class="ok">Coincide</em>' : ''}</label>`; }).join('')}
      <div class="row"><button class="btn" data-act="handover" data-id="${r.id}">Registrar retiro</button><button class="btn-2" data-act="receipt" data-id="${r.id}">Ver comprobante</button></div></div>`;
  }
  return `<li class="req${isOpen ? ' open' : ''}" data-res="${r.id}"><button class="req-h" data-act="open" data-id="${r.id}" aria-expanded="${isOpen}">
    <span class="code">${r.code}</span><span><b>${esc(u.name)}</b><small>${esc(items)}</small></span><span class="small">${r.state === 'revision' ? ago(r.created) : 'retira ' + when(r.from)}</span></button>${body}</li>`;
}

function assign(r) {
  for (const l of r.lines) { const it = item(l.itemId); if (it.type === 'cantidad') continue;
    const busy = new Set(S.res.filter(x => x.id !== r.id && HOLDING.includes(x.state) && overlaps(x, r.from, r.to)).flatMap(x => x.lines.filter(y => y.itemId === it.id).flatMap(y => y.units)));
    l.units = it.units.filter(u => u.state === 'ok' && !busy.has(u.code)).slice(0, l.qty).map(u => u.code); }
}
function arrive() {
  const t1 = workday(1), n = S.res.filter(r => r.userId === 'u-val' && r.motivo.startsWith('Rodaje')).length;
  const r = { id: 'r-' + Date.now(), code: `${B.prefix}-${S.seq++}`, userId: n % 2 ? 'u-and' : 'u-val', state: 'revision', created: Date.now(), from: at(t1, '11:00'), to: at(t1, '16:30'),
    motivo: 'Rodaje de práctica, Cine I', nota: '', lines: [{ itemId: CAT.cast.cam2, qty: 1, units: [] }, { itemId: CAT.cast.mic, qty: 2, units: [] }, { itemId: CAT.cast.lote, qty: 1, units: [] }], spaces: [], history: [{ t: Date.now(), text: 'Enviada' }] };
  S.res.unshift(r); save(); render(); flashRow(r.id); toast(`Nueva reserva ${r.code} de ${user(r.userId).name}. Llegó sola, sin recargar. Los administradores también reciben un correo.`);
}
function exportCsv() {
  const rows = [['Código', 'Estado', 'Usuario', 'Correo', 'Retiro', 'Devolución', 'Artículos', 'Motivo']].concat(S.res.map(r => { const u = user(r.userId);
    return [r.code, STATES[r.state][0], u.name, u.email, `${dateIn(r.from)} ${hm(r.from)}`, `${dateIn(r.to)} ${hm(r.to)}`,
      [...r.lines.map(l => `${item(l.itemId).name} x${l.qty}${l.units.length ? ' (' + l.units.join(' ') + ')' : ''}`), ...r.spaces.map(s => item(s.itemId).name)].join('; '), r.motivo]; }));
  const csv = '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `reservas-${dateIn(Date.now())}.csv`; a.click();
  toast('Descargado: se abre en Excel con una columna por dato.');
}


// ---------- portal: entrar y la cuenta de cada perfil ----------
const DEMO = {
  estudiante: { id: 'u-cam', view: 'estudiante', page: 'catalogo', what: 'Reserva equipos y espacios, y sigue sus reservas.' },
  profesor: { id: 'u-and', view: 'profesor', page: 'catalogo', what: 'Además, los espacios solo para profesores.' },
  bodega: { id: 'u-adm1', view: 'bodega', page: 'panel', what: 'Aprueba, entrega por código y controla la bodega.' },
};
// Mientras el portal sea una demostración, solo se entra con las cuentas demo. Las cuentas reales (Firebase Auth,
// nube.js) quedan listas detrás de este interruptor: el dueño decide cuándo se encienden.
const CUENTAS_REALES = false;
let loginErr = '', forgotSent = false, activando = false, loginOk = '';
function signIn(kind, userId) {
  const d = DEMO[kind]; S.me = userId || d.id; S.view = d.view; S.page = d.page; sent = null; open = null; errors = {}; save();
}
function loginView() {
  const art = `<div class="login-art"><img src="img/podcast.jpg" alt="" width="960" height="720"><div class="login-quote"><p>Préstamo de equipos y espacios del COCOA.</p></div></div>`;
  return `<div class="login">${art}<div class="login-card">
    <h1>Entra a tu cuenta</h1><p class="small">${CUENTAS_REALES ? 'Las cuentas las crea la bodega, con el correo institucional de la USFQ.' : 'Es una demostración: elige una cuenta y entras con un clic.'}</p>
    <div class="demo-accts"><p>Entra con una cuenta demo</p>
      ${Object.entries(DEMO).map(([k, d]) => { const u = user(d.id);
        return `<button class="acct-card" data-act="view" data-id="${k}"><b>${k === 'bodega' ? 'Administrador' : k[0].toUpperCase() + k.slice(1)}</b><span>${esc(u.name)}</span><small>${d.what}</small></button>`; }).join('')}</div>
    ${CUENTAS_REALES ? `<p class="or"><span>o con tu correo institucional</span></p>
    <form data-form="login" novalidate><label>Correo<input name="email" type="email" autocomplete="username" placeholder="nombre@estud.usfq.edu.ec"></label>
      <label>${activando ? 'Crea tu contraseña' : 'Contraseña'}<input name="pass" type="password" autocomplete="${activando ? 'new-password' : 'current-password'}"></label>
      ${activando ? '<label>Repite la contraseña<input name="pass2" type="password" autocomplete="new-password"></label>' : ''}
      ${loginErr ? `<p class="err" role="alert">${loginErr}</p>` : ''}${forgotSent ? `<p class="ok" role="status">Te enviamos un enlace a tu correo para crear una contraseña nueva.</p>` : ''}${loginOk ? `<p class="ok" role="status">${loginOk}</p>` : ''}
      <button class="btn wide" ${busy ? 'disabled' : ''}>${busy ? 'Un momento…' : activando ? 'Activar mi cuenta' : 'Entrar'}</button>
      ${CAT.fuente === 'firebase' ? `<button type="button" class="link" data-act="activar">${activando ? 'Ya la activé: entrar' : 'Primera vez: activar mi cuenta'}</button>` : ''}
      ${activando ? '' : '<button type="button" class="link" data-act="forgot">¿Olvidaste tu contraseña?</button>'}</form>` : ''}
    <button class="link" data-act="reset">Reiniciar la demostración</button></div></div>`;
}
function myView() {
  const u = me(), mine = S.res.filter(r => r.userId === u.id);
  const order = ['vencida', 'curso', 'aprobada', 'revision', 'devuelta', 'rechazada', 'noretiro', 'cancelada'];
  mine.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || b.from - a.from);
  if (!mine.length) return `<div class="done"><div class="done-in"><h3>Todavía no tienes reservas</h3><p>Empieza por el catálogo: todo lo que necesitas va en una sola reserva.</p><button class="btn" data-act="page" data-id="catalogo">Ir al catálogo</button></div></div>`;
  const left = r => { const m = Math.round((r.to - Date.now()) / 60e3);
    if (r.state === 'vencida') return `Vencida hace ${Math.max(1, -m)} min. Devuélvela hoy en la bodega.`;
    if (r.state === 'curso') return m < 60 ? `Faltan ${m} min para devolver.` : `Devuelves ${day(r.to)} a las ${hm(r.to)}.`;
    if (r.state === 'aprobada') return `Retiras ${day(r.from)} a las ${hm(r.from)}.`;
    if (r.state === 'revision') return 'La bodega la está revisando. Te avisamos por correo.';
    if (r.state === 'rechazada') return `Motivo de la bodega: ${esc(r.rejectReason || '')}`;
    return STATES[r.state][1] + '.'; };
  return `<ul class="mine">${mine.map(r => { const canCancel = ['revision', 'aprobada'].includes(r.state), late = r.from - Date.now() < 36e5;
    const items = [...r.lines.map(l => `${item(l.itemId).name}${l.qty > 1 ? ' × ' + l.qty : ''}${l.units.length ? ` <span class="code">${l.units.join(' ')}</span>` : ''}`), ...r.spaces.map(s => item(s.itemId).name + (s.pcs.length ? ` <span class="code">${s.pcs.join(' ')}</span>` : ''))].join(' · ');
    return `<li class="my st-bg-${r.state}" data-res="${r.id}"><div class="my-h">${tag(r.state)}<span class="code">${r.code}</span></div>
      <p class="my-items">${items}</p><p class="small">Retiro ${when(r.from)} · devolución ${when(r.to)}</p><p class="my-left">${left(r)}</p>
      <div class="row">${['aprobada', 'curso'].includes(r.state) ? `<button class="btn-2" data-act="receipt" data-id="${r.id}">Ver comprobante</button>` : ''}
      ${canCancel ? late ? `<span class="small">Falta menos de una hora para el retiro: pide a la bodega que la cancele.</span>` : `<button class="btn-2" data-act="cancel" data-id="${r.id}">Cancelar</button>` : ''}</div></li>`; }).join('')}</ul>`;
}
function portalNav() {
  const u = me(), admin = S.view === 'bodega';
  const pages = admin ? [['panel', 'Panel del día'], ...(N ? [['cuentas', 'Cuentas']] : [])] : [['catalogo', 'Catálogo'], ['mis', `Mis reservas <span class="count">${S.res.filter(r => r.userId === u.id && HOLDING.includes(r.state)).length}</span>`]];
  return `<nav class="pnav" aria-label="Tu cuenta"><div class="wrap"><div class="tabs" role="tablist">${pages.map(([k, t]) => `<button role="tab" aria-selected="${S.page === k}" data-act="page" data-id="${k}">${t}</button>`).join('')}</div>
    <span class="who-me"><b>${esc(u.name)}</b> ${admin ? 'administradora' : u.role}</span>
    <button class="link" data-act="logout">Cambiar de cuenta</button></div></nav>`;
}

// ---------- cuentas reales: la bodega las da de alta; cada persona activa la suya ----------
const ROLES = { estudiante: 'Estudiante', profesor: 'Profesor', admin: 'Administrador' };
const ESTADOS = ['activo', 'bloqueado', 'suspendido', 'baja'];
function accountsView() {
  const us = [...S.users].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return `<div class="accts"><section><h3>Dar de alta una cuenta</h3>
    <form data-form="cuenta" novalidate><label>Correo institucional<input name="email" type="email" placeholder="nombre@estud.usfq.edu.ec" required></label>
      <label>Nombre<input name="name" required></label>
      <label>Rol<select name="role">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      <label>WhatsApp <small>opcional</small><input name="wa" type="tel" placeholder="+593 99 000 0000"></label>
      ${errors.acct ? `<p class="err" role="alert">${errors.acct}</p>` : ''}
      <button class="btn" ${busy ? 'disabled' : ''}>Crear cuenta</button></form>
    <p class="small">La persona entra con «Primera vez: activar mi cuenta»: crea su contraseña y verifica su correo. Dar de baja le cierra la entrada sin borrar su historial.</p></section>
    <section><h3>Cuentas <span class="count">${us.length}</span></h3>
    <table class="acct-list"><thead><tr><th>Nombre</th><th>Rol</th><th>Estado</th></tr></thead><tbody>${us.map(u => `<tr>
      <td><b>${esc(u.name)}</b><small>${esc(u.email)}</small></td><td>${ROLES[u.role] || esc(u.role)}</td>
      <td>${u.id === me().id ? '<span class="small">tu cuenta</span>' : `<select name="acct-state" data-id="${esc(u.id)}" aria-label="Estado de ${esc(u.name)}">${ESTADOS.map(x => `<option ${x === u.state ? 'selected' : ''}>${x}</option>`).join('')}</select>`}</td></tr>`).join('')}</tbody></table></section></div>`;
}
function altaCuenta(f) {
  const email = nube.correo(f.get('email')), name = String(f.get('name') || '').trim();
  errors.acct = !/@(estud\.)?usfq\.edu\.ec$/.test(email) ? 'Usa el correo institucional de la USFQ.' : !name ? 'Escribe el nombre.' : S.users.some(u => u.id === email) ? 'Esa cuenta ya existe.' : '';
  if (errors.acct) return update();
  enNube(nube.guardarCuenta({ email, name, role: f.get('role'), wa: String(f.get('wa') || '').trim(), state: 'activo' }),
    () => toast(`Cuenta creada. ${name} ya puede activarla con su correo.`));
}
async function iniciar(c) {
  N = { cuenta: c, holds: new Map() };
  const admin = c.role === 'admin';
  S = { ...S, users: [c], res: [], me: c.id, view: admin ? 'bodega' : c.role, page: admin ? 'panel' : 'catalogo', cart: { ...S.cart, lines: [] } };
  sent = null; open = null; errors = {}; activando = false; loginErr = ''; loginOk = '';
  const off1 = await nube.escuchar(c, ({ users, res }) => { if (!N) return; S.users = users; S.res = res; update(); });
  const off2 = await nube.escucharDisponibilidad(m => { if (!N) return; N.holds = m; update(); });
  N.off = () => { off1(); off2(); };
  if (admin) nube.series().then(m => { if (N) { N.series = m; update(); } }).catch(() => {});
  scrollTo({ top: 0, behavior: 'instant' }); update('big');
}

// ---------- render, transiciones y eventos ----------
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Cada cambio de pantalla pasa con una transición: la pantalla vieja sale, la nueva entra; en los cambios pequeños
// (añadir al carrito, cambiar una cantidad) solo se mueve lo que cambió.
function update(kind = 'small') {
  if (!document.startViewTransition || reduceMotion) return render();
  document.documentElement.dataset.vt = kind;
  const t = document.startViewTransition(render);
  t.finished.finally(() => delete document.documentElement.dataset.vt);
}
function render() {
  const root = $('#portal'); if (!root) return;
  const focus = document.activeElement && document.activeElement.name ? { n: document.activeElement.name, s: document.activeElement.selectionStart } : null;
  if (!S.view) { root.innerHTML = loginView(); return; }
  const blocked = S.view !== 'bodega' && me().state !== 'activo';
  const body = S.view === 'bodega' ? (N && S.page === 'cuentas' ? accountsView() : adminView()) : S.page === 'mis' ? myView() : studentView();
  root.innerHTML = portalNav() + `<div class="wrap pbody">${blocked ? `<p class="blocked" role="alert">${me().state === 'bloqueado'
      ? 'Tienes una devolución vencida. Puedes ver el catálogo, pero no hacer reservas nuevas hasta devolverla en la bodega.'
      : esc(me().suspension || 'Tu cuenta está suspendida. Habla con la bodega para reactivarla.')}</p>` : ''}${body}</div>`;
  if (blocked) root.querySelectorAll('[data-act=send]').forEach(b => { b.disabled = true; });
  if (focus) { const el = root.querySelector(`[name="${focus.n}"]`); if (el) { el.focus(); try { el.setSelectionRange(focus.s, focus.s); } catch {} } }
  if (!N && S.view === 'bodega' && !S.arrivedOnce) { S.arrivedOnce = true; save(); setTimeout(arrive, 7000); }
}

function modal(html) {
  const d = $('#modal'); d.innerHTML = `<div class="modal-in">${html}<div class="row noprint"><button class="btn" data-act="print">Imprimir</button><button class="btn-2" data-act="close">Cerrar</button></div></div>`;
  d.showModal();
}

const BIG = new Set(['view', 'page', 'logout', 'send', 'again', 'to-bodega', 'reset', 'cat']);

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
    case 'mdec': case 'minc': enNube(nube.cambiar(id, r => {
      const lines = r.lines.map(l => l.itemId === b.dataset.item ? { ...l, qty: l.qty + (a === 'minc' ? 1 : -1) } : l).filter(l => l.qty > 0);
      return { lines, modified: true }; }, opt)); return true;
    case 'approve': enNube(nube.cambiar(id, r => ({ state: 'aprobada', approvedBy: yo, history: hist(r, 'Aprobada por ' + yo) }), { ...opt, asignar: true }), r => {
      open = id; modal(`<h3>Aprobada. Este es el comprobante</h3><p class="small">${esc(user(r.userId).name)} lo recibe en Mis reservas${r.modified ? ', con los cambios que hiciste' : ''}. La bodega lo imprime, lo sella y ${esc(user(r.userId).name.split(' ')[0])} lo firma al retirar.</p>${receipt(r)}`); }); return true;
    case 'reject-ok': { const v = $('[name=rej]').value.trim(); if (!v) { errors.rej = 'Escribe el motivo: es lo que recibe la persona.'; update(); return true; }
      rejecting = null; open = null; errors = {};
      enNube(nube.cambiar(id, r => ({ state: 'rechazada', rejectReason: v, history: hist(r, 'Rechazada por ' + yo) }), opt),
        r => toast(`Rechazada. ${user(r.userId).name} ve el motivo en Mis reservas y sus unidades quedan libres.`)); return true; }
    case 'handover': { const r = S.res.find(x => x.id === id), all = r.lines.flatMap(l => l.units);
      if (!all.every(code => (scanning[id + code] || '').toUpperCase() === code)) { toast('Falta confirmar algún código, o uno no coincide con el asignado. Así se entrega siempre la unidad correcta.'); return true; }
      open = null; enNube(nube.cambiar(id, r => ({ state: 'curso', history: hist(r, 'Retirada: ' + all.join(', ')) }), opt),
        () => toast(`Retiro registrado: ${all.join(', ')}. La reserva está en curso.`)); return true; }
    case 'returned': enNube(nube.cambiar(id, r => ({ state: 'devuelta', history: hist(r, 'Devuelta') }), opt), async r => {
      const u = user(r.userId); if (u.state === 'bloqueado') await nube.guardarCuenta({ email: u.id, state: 'activo' });
      toast(`Devolución registrada.${u.state === 'bloqueado' ? ` ${u.name} queda desbloqueado.` : ''}`); }); return true;
    case 'logout': N.off?.(); N = null; nube.salir(); S = load(); S.view = null; S.me = null; loginErr = ''; update('big'); return true;
    case 'acct-state': return true; // lo maneja el evento change
    case 'arrive': case 'rival': case 'to-bodega': case 'reset': case 'view': return true; // solo en la demo
    default: return false;
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id, c = S.cart;
  if (N && nubeAct(a, id, b)) return;
  const line = id && c.lines.find(l => l.itemId === id);
  switch (a) {
    case 'view': signIn(id); break;
    case 'page': S.page = id; sent = null; errors = {}; scrollTo({ top: 0, behavior: 'instant' }); break;
    case 'logout': S.view = null; S.me = null; loginErr = ''; forgotSent = false; scrollTo({ top: 0, behavior: 'instant' }); break;
    case 'forgot': { const email = nube.correo($('[name=email]')?.value), demoU = S.users.some(u => u.email === email);
      if (CAT.fuente !== 'firebase' || demoU) { forgotSent = true; loginErr = ''; break; }
      if (!email) { loginErr = 'Escribe tu correo arriba y vuelve a pulsar «¿Olvidaste tu contraseña?».'; break; }
      busy = true; nube.recuperar(email).then(() => { forgotSent = true; loginErr = ''; }).catch(e => { loginErr = nube.mensaje(e); })
        .finally(() => { busy = false; update(); }); break; }
    case 'activar': activando = !activando; loginErr = ''; loginOk = ''; forgotSent = false; break;
    case 'cat': cat = id; break;
    case 'add': { const it = item(id); c.lines.push(it.type === 'espacio' ? { itemId: id, qty: 1, pcs: [] } : { itemId: id, qty: 1 }); break; }
    case 'inc': line.qty++; break;
    case 'dec': line.qty--; if (!line.qty) c.lines = c.lines.filter(l => l !== line); break;
    case 'rm': c.lines = c.lines.filter(l => l.itemId !== id); break;
    case 'pc': { const lab = c.lines.find(l => item(l.itemId).pcs); lab.pcs = lab.pcs.includes(id) ? lab.pcs.filter(p => p !== id) : [...lab.pcs, id]; errors.pcs = ''; break; }
    case 'later': toast('Cambia las fechas de retiro y devolución arriba: la disponibilidad se recalcula al instante.'); $('[name=fromD]')?.focus(); return;
    case 'rival': S.res.push({ id: 'r-rival', code: `${B.prefix}-${S.seq++}`, userId: 'u-val', state: 'revision', created: Date.now(), from: c.from, to: c.to, motivo: 'Entrevista urgente', nota: '',
        lines: [{ itemId: CAT.cast.audio, qty: 1, units: [] }], spaces: [], history: [] }); S.rival = true;
      toast(`Valentina acaba de reservar la última unidad de ${item(CAT.cast.audio).name} para las mismas fechas. Mira tu reserva: nadie se queda con la misma unidad.`); break;
    case 'send': if (!validate()) { update('small'); requestAnimationFrame(() => $('#portal .err')?.scrollIntoView({ block: 'center', behavior: 'smooth' })); return; }
      send(true); scrollTo({ top: 0, behavior: 'instant' }); break;
    case 'again': sent = null; break;
    case 'to-bodega': { const r = sent; signIn('bodega'); open = r; save(); update('big'); setTimeout(() => flashRow(r), 450); return; }
    case 'reset': if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Pulsa otra vez para reiniciar'; return; }
      localStorage.removeItem(KEY); S = fresh(); sent = null; open = null; errors = {}; break;
    case 'cancel': { const r = S.res.find(x => x.id === id); r.state = 'cancelada'; r.history.push({ t: Date.now(), text: 'Cancelada por ' + me().name });
      toast('Cancelada. Las unidades quedan libres para otra persona.'); break; }
    case 'open': open = open === id ? null : id; rejecting = null; errors = {}; break;
    case 'mdec': case 'minc': { const r = S.res.find(x => x.id === id), l = r.lines.find(x => x.itemId === b.dataset.item);
      l.qty += a === 'minc' ? 1 : -1; if (!l.qty) r.lines = r.lines.filter(x => x !== l); r.modified = true; break; }
    case 'approve': { const r = S.res.find(x => x.id === id); assign(r); r.state = 'aprobada'; r.approvedBy = me().name;
      r.history.push({ t: Date.now(), text: 'Aprobada por ' + me().name }); open = id; save(); update();
      modal(`<h3>Aprobada. Este es el comprobante</h3><p class="small">${esc(user(r.userId).name)} lo recibe por correo${r.modified ? ', con los cambios que hiciste' : ''}. La bodega lo imprime, lo sella y ${esc(user(r.userId).name.split(' ')[0])} lo firma al retirar.</p>${receipt(r)}`); return; }
    case 'reject': rejecting = id; break;
    case 'reject-no': rejecting = null; errors = {}; break;
    case 'reject-ok': { const v = $('[name=rej]').value.trim(); if (!v) { errors.rej = 'Escribe el motivo: es lo que recibe por correo.'; break; }
      const r = S.res.find(x => x.id === id); r.state = 'rechazada'; r.rejectReason = v; rejecting = null; open = null; errors = {};
      toast(`Rechazada. ${user(r.userId).name} recibe el motivo por correo y sus unidades quedan libres.`); break; }
    case 'receipt': modal(receipt(S.res.find(x => x.id === id))); return;
    case 'handover': { const r = S.res.find(x => x.id === id); const all = r.lines.flatMap(l => l.units);
      const ok = all.every(code => (scanning[id + code] || '').toUpperCase() === code);
      if (!ok) { toast('Falta confirmar algún código, o uno no coincide con el asignado. Así se entrega siempre la unidad correcta.'); return; }
      r.state = 'curso'; open = null; toast(`Retiro registrado: ${all.join(', ')}. La reserva está en curso.`); break; }
    case 'returned': { const r = S.res.find(x => x.id === id); r.state = 'devuelta'; const u = user(r.userId); if (u.state === 'bloqueado') u.state = 'activo';
      toast(`Devolución registrada. ${u.name} queda desbloqueado.`); break; }
    case 'arrive': arrive(); return;
    case 'export': exportCsv(); return;
    case 'print': print(); return;
    case 'close': { const d = $('#modal'); d.classList.add('closing'); setTimeout(() => { d.close(); d.classList.remove('closing'); }, reduceMotion ? 0 : 180); return; }
    default: return;
  }
  save(); update(BIG.has(a) ? 'big' : 'small');
});
document.addEventListener('submit', e => {
  if (e.target.dataset.form === 'cuenta') { e.preventDefault(); return altaCuenta(new FormData(e.target)); }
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
  if (u) { loginErr = ''; signIn(u.role === 'admin' ? 'bodega' : u.role, u.id); return update('big'); } // cuenta demo
  if (CAT.fuente !== 'firebase') { loginErr = 'No encontramos esa cuenta. Las cuentas las crea la bodega: escríbele si aún no tienes una.'; return update(); }
  busy = true; loginErr = '';
  nube.entrar(email, pass).then(iniciar).catch(e => { loginErr = nube.mensaje(e); }).finally(() => { busy = false; update(); });
  update();
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.name === 'motivo') { S.cart.motivo = t.value; save(); if (errors.motivo) { errors.motivo = ''; } return; }
  if (t.name === 'nota') { S.cart.nota = t.value; save(); return; }
  if (t.name === 'q') { query = t.value; render(); return; }
  if (t.name === 'scan') { scanning[t.dataset.id + t.dataset.code] = t.value.trim(); clearTimeout(t._d); t._d = setTimeout(render, 450); return; }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'acct-state' && N) { const u = user(t.dataset.id);
    return enNube(nube.guardarCuenta({ email: u.id, state: t.value }), () => toast(`${u.name}: ${t.value === 'baja' ? 'dada de baja; ya no puede entrar' : 'ahora está ' + t.value}.`)); }
  if (!['fromD', 'fromT', 'toD', 'toT'].includes(t.name)) return;
  const v = n => $(`[name=${n}]`).value;
  S.cart.from = new Date(`${v('fromD')}T${v('fromT')}`).getTime(); S.cart.to = new Date(`${v('toD')}T${v('toT')}`).getTime();
  validate(); errors.motivo = ''; errors.pcs = ''; save(); update();
});

// tema claro / oscuro
const th = $('#theme');
if (th) { const set = m => { document.documentElement.dataset.theme = m; th.setAttribute('aria-pressed', m === 'dark'); th.textContent = m === 'dark' ? 'Claro' : 'Oscuro'; };
  set(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  th.addEventListener('click', () => set(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')); }

// portal: ?cuenta=estudiante|profesor|bodega entra directo con esa cuenta demo
const q = new URLSearchParams(location.search).get('cuenta');
if ($('#portal') && q && DEMO[q]) { signIn(q); history.replaceState(null, '', location.pathname); }
landing(); showcase(); render();
if ($('#portal') && CUENTAS_REALES && CAT.fuente === 'firebase' && !q) nube.sesionAbierta().then(c => c && iniciar(c));
// portada: los mosaicos aparecen al entrar en pantalla
if ($('#features') && !reduceMotion && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('reveal');
  const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.tile, .roadmap li').forEach((el, i) => { el.style.setProperty('--d', `${(i % 3) * 70}ms`); io.observe(el); });
}
