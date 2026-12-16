// Lo que hace el administrador además del panel del día: inventario, cuentas, avisos por correo, modificar una reserva
// entera, la ficha de un artículo con su calendario y la revisión de los kits al devolver.
// app.js le pasa lo que necesita con init(ctx) y le deja sus eventos (data-adm, data-adm-form, data-adm-change,
// data-adm-input). Funciona igual con la demo (localStorage) y con cuentas reales (nube.js): lo que se escribe pasa
// por applyRes, patchUser y persistirInv, que eligen el destino.
import { buscador } from './buscador.js';
import { ultimos, periodoDe, feriado } from './periodos.js';
import { at, iso } from './data.js';
import { redactar, redactarCuenta } from './correos.js';
import { href, ir } from './ruta.js';
import { calendario } from './disponibilidad.js';
import * as BA from './base.js';

let X, esc, tag, stars, photo, squares, hm, day, dayLong, when, ago, user, item, usable, freeCount, overlaps, assignFn, wa, toast, update, save, nube, $, HOLDING, STATES, me;
const st = () => X.S();
// La foto del estado justo antes de la acción en curso: el aviso de lo hecho ofrece «Deshacer» y vuelve a ella
let antes = null;
const hecho = msg => toast(msg, antes);
const pregunta = o => X.confirmar(o);
const lista = xs => `<ul>${xs.slice(0, 8).map(x => `<li>${esc(x)}</li>`).join('')}${xs.length > 8 ? `<li>y ${xs.length - 8} más</li>` : ''}</ul>`;
export function init(ctx) {
  X = ctx;
  ({ esc, tag, stars, photo, squares, hm, day, dayLong, when, ago, user, item, usable, freeCount, overlaps, assign: assignFn, wa, toast, update, save, nube, $, HOLDING, STATES, me } = ctx);
}

const TIPOS = { unidades: 'Equipo con unidades', kit: 'Kit', cantidad: 'Consumible o por cantidad', espacio: 'Espacio' };
const TIPOS_C = { unidades: 'Equipo', cantidad: 'Consumible', kit: 'Kit', espacio: 'Espacio' };
const ESTADO_UNIDAD = { ok: 'En servicio', mant: 'En mantenimiento', danada: 'Dañada' };
const ESTADO_CUENTA = { activo: 'Activa', bloqueado: 'Bloqueada', suspendido: 'Suspendida', baja: 'Archivada' };
const ROLES = { estudiante: 'Estudiante', profesor: 'Profesor', admin: 'Administrador' };
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const pad = n => String(n).padStart(2, '0');
const r1 = n => Math.round(n * 10) / 10;
const coma = n => String(n).replace('.', ',');

// El estado de pantalla de esta parte del panel (qué está abierto, qué filtro hay); no se guarda
export const ui = { invCat: 'todo', invQ: '', invOpen: null, invForm: false, invErr: '', reasign: null,
  acctF: 'todas', acctQ: '', acctOpen: null, acctForm: false, acctErr: '', mailOpen: null, mailMine: false, edit: null };

// ---------- inventario: lo que se agrega, se edita o se saca se guarda aparte del catálogo de origen ----------
export const emptyInv = () => ({ extra: [], ustate: {}, added: {}, qty: {}, edits: {}, hidden: [] });
export function buildItems(base, inv) {
  inv ||= emptyInv();
  const hidden = new Set(inv.hidden || []);
  return [...base, ...(inv.extra || [])].map(it => {
    const o = { ...it, ...(inv.edits?.[it.id] || {}), hidden: hidden.has(it.id) };
    if (it.units) o.units = [...it.units, ...(inv.added?.[it.id] || [])].map(u => ({ ...u, state: inv.ustate?.[u.code] || u.state }));
    if (it.type === 'cantidad' && inv.qty?.[it.id] != null) o.qty = inv.qty[it.id];
    return o;
  });
}
// Después de cada cambio del inventario: se reconstruyen los artículos y se guarda (en la demo, local; con cuentas reales, Firebase)
function persistirInv(ok) {
  const s = st(); s.inv ||= emptyInv();
  s.items = buildItems(X.CAT.items, s.inv);
  if (X.isN()) return X.enNube(nube.guardarInventario(s.inv, { v: X.invV(), por: me().name }).catch(e => { X.invRestaurar(); throw e; }), () => ok && toast(ok));
  save(); update(); if (ok) hecho(ok);
}
const todosLosCodigos = () => new Set(st().items.flatMap(i => [...(i.units || []).map(u => u.code), ...(i.pcs || [])]).map(c => String(c).toUpperCase()));

export function articleForm() {
  const cats = X.CAT.categorias.filter(c => c.id !== 'espacios');
  const f = ui.invDraft || {};
  return `<form class="card-form" data-adm-form="inv-new" novalidate aria-label="Agregar un artículo">
    <h3>Artículo nuevo</h3>
    <label>Nombre<input name="name" value="${esc(f.name || '')}" required placeholder="Sony FX6"></label>
    <label>Tipo<select name="type" data-adm-change="newtype">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${f.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label data-for="unidades kit cantidad">Categoría<select name="cat">${cats.map(c => `<option value="${esc(c.id)}" ${(f.cat || (f.type === 'kit' ? 'kits' : '')) === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label>Área <small>cine, audio, fotografía…</small><input name="area" value="${esc(f.area || '')}" placeholder="Cine"></label>
    <label class="wide-f">Descripción <small>opcional</small><textarea name="desc" rows="2">${esc(f.desc || '')}</textarea></label>
    <label class="wide-f" data-for="unidades kit">Códigos de las unidades <small>uno por línea, o un prefijo y cuántas: «FX6 ×3» crea FX6-01, FX6-02 y FX6-03</small><textarea name="codes" rows="3" placeholder="FX6 ×3">${esc(f.codes || '')}</textarea></label>
    <p class="cod-sug wide-f" data-for="unidades kit" aria-live="polite"></p>
    <div class="qr-reg wide-f candado-box" data-for="unidades kit"><img class="qr-futuro" src="img/qr-autor.svg" alt="" width="64" height="64"><div><b>Registro con etiqueta QR</b><small>Cada unidad recibe su etiqueta al guardarse; al retirar y devolver se lee la etiqueta, así el trípode FX6 nunca se confunde con la cámara FX6.</small></div><button type="button" class="btn-3 sm" data-completa="Registrar unidades con su etiqueta QR" data-completa-d="Cada unidad nueva recibe su etiqueta QR al guardarse. Al retirar y devolver, la cámara del celular la lee y la plataforma sabe exactamente qué pieza es, aunque dos equipos se llamen igual.">Imprimir sus etiquetas</button></div>
    <div class="kit-arma wide-f" data-for="kit"><b>Qué trae el kit</b><small>Busca cada equipo y pon cuántos van; se revisa al devolver.</small>${buscador({ nombre: 'inv-kit', etiqueta: 'Añadir al kit', placeholder: 'Escribe el nombre del equipo…', opciones: st().items.filter(i => !i.hidden && i.type !== 'espacio' && i.type !== 'kit').map(i => ({ v: i.id, t: i.name, d: i.area })) })}<ul class="kit-lista">${(f.kit || []).filter(k => item(k.id)).map(k => filaKit(item(k.id), k.n)).join('')}</ul></div>
    <label data-for="cantidad">Cantidad<input name="qty" type="number" min="1" value="${esc(f.qty || '5')}"></label>
    <label class="wide-f" data-for="unidades">Lista de accesorios <small>una línea cada uno; se revisa al devolver</small><textarea name="includes" rows="3">${esc(f.includes || '')}</textarea></label>
    <label data-for="espacio">Quién lo reserva<select name="who"><option value="todos">Estudiantes y profesores</option><option value="profesores" ${f.who === 'profesores' ? 'selected' : ''}>Solo profesores</option></select></label>
    <label class="wide-f archivo">Foto <small>opcional; se reduce sola</small><input name="foto" type="file" accept="image/*"><span class="archivo-b"><span class="btn-3 sm">Elegir una foto</span><span class="archivo-n">Ninguna elegida</span></span></label>
    ${ui.invErr ? `<p class="err wide-f" role="alert">${ui.invErr}</p>` : ''}
    <div class="row wide-f"><button class="btn">Guardar y publicar</button><a class="btn-3" href="#/inventario">Cancelar</a></div>
    <p class="small wide-f">Queda disponible para reservar en cuanto lo guardas.</p></form>`;
}

// Reservas futuras que usaban una unidad que salió de servicio (regla 9): la bodega decide si reasignar
export function reasignView(re) {
  return `<div class="aviso warnbar" role="alert"><p><b>${esc(re.code)} salió de servicio</b> y estaba en ${re.res.length} ${re.res.length === 1 ? 'reserva' : 'reservas'}:</p>
    <ul>${re.res.map(x => `<li><span class="code">${esc(x.rcode)}</span> · ${esc(x.who)} · ${esc(x.state)}${x.nota ? ` · <em>${esc(x.nota)}</em>` : ''}</li>`).join('')}</ul>
    <div class="row">${re.res.some(x => x.puede) ? `<button class="btn" data-adm="reasignar">Reasignar a otra unidad libre</button>` : ''}<button class="btn-3" data-adm="reasign-no">Entendido</button></div></div>`;
}

function afectadas(code) {
  return st().res.filter(r => HOLDING.includes(r.state) && r.to > Date.now() && r.lines.some(l => l.units.includes(code)));
}
function unidadLibre(r, l, evitar) {
  const it = item(l.itemId);
  const busy = new Set(st().res.filter(x => x.id !== r.id && HOLDING.includes(x.state) && overlaps(x, r.from, r.to)).flatMap(x => x.lines.filter(y => y.itemId === it.id).flatMap(y => y.units)));
  return it.units.find(u => u.state === 'ok' && !busy.has(u.code) && !l.units.includes(u.code) && u.code !== evitar)?.code || null;
}

// ---------- cuentas ----------
export const ingreso = u => u.since || iso(new Date(u.created || Date.now()));
export function tiempo(u) {
  const d = new Date(`${ingreso(u)}T12:00`), n = new Date();
  const meses = Math.max(0, (n.getFullYear() - d.getFullYear()) * 12 + n.getMonth() - d.getMonth());
  const a = Math.floor(meses / 12), m = meses % 12;
  return { meses, sem: Math.max(1, Math.ceil(meses / 6)), texto: [a ? `${a} ${a === 1 ? 'año' : 'años'}` : '', m ? `${m} ${m === 1 ? 'mes' : 'meses'}` : ''].filter(Boolean).join(' y ') || 'menos de un mes', desde: periodoDe(d).nombre };
}
// Regla 34: solo un consejo. Nunca da de baja, archiva ni bloquea a nadie
export function sugerencia(u) {
  if (u.role !== 'estudiante' || u.state === 'baja') return null;
  if (u.keepEgreso && Date.now() - new Date(`${u.keepEgreso}T12:00`).getTime() < 182 * 864e5) return null; // «Sigue estudiando»: se calla un semestre
  const t = tiempo(u);
  return t.sem > 8 ? `Lleva ${t.sem} semestres en el sistema (ingresó en el ${t.desde.charAt(0).toLowerCase() + t.desde.slice(1)}) y una carrera dura 8. Puede haberse graduado; si sigue estudiando, mantén su cuenta.` : null;
}
const admins = () => st().users.filter(u => u.role === 'admin' && u.state === 'activo');
const semestres = () => ultimos(12).filter(p => p.tipo !== 'Verano').map(p => [iso(p.desde), p.nombre]);

function patchUser(u, patch, ok) {
  if (X.isN()) return X.enNube(nube.guardarCuenta({ email: u.id, ...patch }), () => ok && toast(ok));
  Object.assign(u, patch); save(); update(); if (ok) hecho(ok);
}

export function accountForm() {
  const f = ui.acctDraft || {};
  return `<form class="card-form" data-adm-form="acct-new" novalidate aria-label="Dar de alta una cuenta"><h3>Cuenta nueva</h3>
    <label>Correo institucional<input name="email" type="email" required value="${esc(f.email || '')}" placeholder="nombre@estud.usfq.edu.ec"></label>
    <label>Nombre<input name="name" required value="${esc(f.name || '')}" autocomplete="off"></label>
    <p class="acct-ya wide-f" aria-live="polite"></p>
    <label>Rol<select name="role">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${f.role === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>WhatsApp <small>obligatorio para estudiantes y profesores</small><input name="wa" type="tel" value="${esc(f.wa || '')}" placeholder="+593 99 000 0000"></label>
    ${X.isN() ? '<label>Contraseña inicial <small>al menos 6 caracteres; dásela a la persona en mano</small><input name="clave" type="text" autocomplete="off" minlength="6"></label>' : ''}
    <label>Semestre de ingreso<select name="since">${semestres().map(([v, t], i) => `<option value="${v}" ${(f.since ? f.since === v : i === 0) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    ${ui.acctErr ? `<p class="err wide-f" role="alert">${ui.acctErr}</p>` : ''}
    <div class="row wide-f"><button class="btn">Crear cuenta</button><a class="btn-3" href="#/cuentas">Cancelar</a></div>
    <p class="small wide-f">${X.isN() ? 'La persona entra con su correo y esta contraseña. <span class="candado-i" aria-hidden="true"></span> El correo de confirmación y el de crear la contraseña no entran en esta versión.' : 'En la demo la cuenta se crea aquí mismo. Con cuentas reales, la persona la activa con su correo y su contraseña.'}</p></form>`;
}

function puedeQuitarAdmin(u) {
  if (u.role === 'admin' && u.state === 'activo' && admins().length <= 2) { ui.acctErr = 'Siempre debe haber al menos dos administradores activos: no se puede desactivar a otro.'; update(); return false; }
  return true;
}

// ---------- avisos por correo (reglas 26 a 29): en la demo se ven aquí, tal como los recibiría cada persona ----------
const ADMINS = 'Administradores de la bodega';
const quien = u => `${u.name} <${u.email}>`;
// El texto lo redacta correos.js: es el mismo que enviaría un servidor, así que aquí se ve exactamente lo que se mandaría.
// Los avisos que la demostración trae al empezar: los que la bodega ya habría enviado por las reservas sembradas, con su
// hora real, para que «Avisos» y «Mis avisos» muestren desde el primer momento cómo se ve cada tipo
export function sembrarAvisos(res, users, items) {
  const u = id => users.find(x => x.id === id), nombre = id => items.find(i => i.id === id)?.name || id, base = basePortal(), out = [];
  const pon = (tipo, r, t, extra = {}) => { const p = u(r.userId); if (!p) return; const m = redactar(tipo, r, p, { nombre, base, ...extra });
    out.push({ id: `m-s${out.length}`, t, tipo: m.tipo, para: m.destino === 'admins' ? [ADMINS] : m.destino === 'ambos' ? [quien(p), ADMINS] : [quien(p)], asunto: m.asunto, cuerpo: m.cuerpo }); };
  const h = (r, re) => (r.history || []).find(x => re.test(x.text))?.t;
  for (const r of res.filter(x => !x.id.startsWith('h-'))) {
    const enviada = h(r, /^Enviada/) || r.created; if (enviada <= Date.now()) { pon('nueva', r, enviada); pon('recibida', r, enviada); }
    const ap = h(r, /^Aprobada/); if (ap && ap <= Date.now()) pon('aprobada', r, ap);
    const re = h(r, /^Rechazada/); if (re && re <= Date.now()) pon('rechazada', r, re);
    if (r.state === 'vencida') pon('vencida', r, h(r, /^Vencida/) || r.to + 15 * 60e3);
    if (r.state === 'aprobada' && r.from - Date.now() < 30 * 36e5) pon('recordatorioRetiro', r, Math.min(Date.now() - 30 * 60e3, r.from - 864e5 + 8 * 36e5));
  }
  for (const p of users.filter(x => x.clave?.estado === 'pendiente')) { const m = redactarCuenta('bienvenida', p, { base });
    out.push({ id: `m-s${out.length}`, t: p.clave.enviada, tipo: 'bienvenida', para: [quien(p)], asunto: m.asunto, cuerpo: m.cuerpo }); }
  return out.filter(m => m.t <= Date.now()).sort((a, b) => b.t - a.t);
}
export function mail(tipo, para, asunto, cuerpo) {
  const s = st(); s.outbox ||= [];
  s.outbox.unshift({ id: `m${Date.now()}${Math.floor(Math.random() * 1e3)}`, t: Date.now(), tipo, para: [].concat(para), asunto, cuerpo });
  if (s.outbox.length > 80) s.outbox.length = 80;
}
// La dirección del portal para los enlaces de cada correo (la que tendría el correo real)
const basePortal = () => (typeof location === 'undefined' ? '' : `${location.origin}${location.pathname}`);
const redacta = (tipo, r, extra) => {
  const u = user(r.userId), m = redactar(tipo, r, u, { nombre: id => item(id).name, base: basePortal(), ...extra });
  mail(m.tipo, m.destino === 'admins' ? ADMINS : m.destino === 'ambos' ? [quien(u), ADMINS] : quien(u), m.asunto, m.cuerpo);
};
export const avisos = {
  nueva: r => { redacta('nueva', r); redacta('recibida', r); }, aprobada: r => redacta('aprobada', r), rechazada: r => redacta('rechazada', r),
  modificada: (r, cambios) => redacta('modificada', r, { cambios }), vencida: r => redacta('vencida', r),
  recordatorioRetiro: r => redacta('recordatorioRetiro', r), recordatorioDevolucion: r => redacta('recordatorioDevolucion', r),
  faltante: (r, faltantes) => redacta('faltante', r, { faltantes }),
  bienvenida: u => { const m = redactarCuenta('bienvenida', u, { base: basePortal() }); mail(m.tipo, quien(u), m.asunto, m.cuerpo); },
  clave: u => { const m = redactarCuenta('clave', u, { base: basePortal() }); mail(m.tipo, quien(u), m.asunto, m.cuerpo); },
};
// Si la persona ya cambió la contraseña que le llegó al crear su cuenta. Las cuentas sin registro son anteriores a este
// paso y ya entraron: cuentan como cambiadas.
export const clave = u => u.clave || { estado: 'cambiada' };
const TIPO_MAIL = { bienvenida: 'Bienvenida', clave: 'Contraseña', nueva: 'Nueva reserva', recibida: 'Recibida', aprobada: 'Aprobada', rechazada: 'Rechazada', modificada: 'Modificada', vencida: 'Vencida', recordatorio: 'Recordatorio', faltante: 'Faltante' };

function simRecordar() {
  const s = st(), n = [];
  for (const r of s.res) {
    if (r.state === 'aprobada' && day(r.from) === 'mañana' && !r.recRet) { avisos.recordatorioRetiro(r); r.recRet = true; n.push(r); }
    if (r.state === 'curso' && !r.recDev && r.to - Date.now() < 8 * 36e5 && r.to > Date.now()) { avisos.recordatorioDevolucion(r); r.recDev = true; n.push(r); }
  }
  save(); update(); n.length ? hecho(`${n.length} ${n.length === 1 ? 'recordatorio enviado' : 'recordatorios enviados'}: ${n.length === 1 ? 'míralo' : 'míralos'} arriba.`) : toast('No hay nada que recordar ahora: ya se enviaron o no hay retiros mañana ni devoluciones hoy.');
}
function simVence() {
  const s = st(), r = s.res.find(x => x.state === 'curso');
  if (!r) return toast('No hay ninguna reserva en curso que pueda vencer.');
  const u = user(r.userId);
  r.state = 'vencida'; r.history = [...(r.history || []), { t: Date.now(), text: 'Vencida: no volvió en los 15 minutos de margen' }];
  u.incidents = [...(u.incidents || []), { d: 0, type: 'vencida', text: `Devolución vencida (${r.code})` }];
  if (u.state === 'activo') Object.assign(u, { state: 'bloqueado', estadoPor: 'Bloqueo automático de la bodega', estadoCuando: Date.now(), estadoMotivo: `Su devolución ${r.code} venció: se desbloquea al devolver.` });
  avisos.vencida(r); save(); update(); hecho(`${r.code} venció: la cuenta de ${u.name} queda bloqueada hasta que devuelva, y ${u.name.split(' ')[0]} y los administradores reciben un correo.`);
}

// ---------- modificar una reserva entera (regla 19) ----------
const TIMES = (() => { const o = []; for (let m = 8 * 60 + 30; m <= 17 * 60 + 20; m += 10) o.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`); return o; })();
const sel = (name, t) => `<select name="${name}" aria-label="Hora">${TIMES.map(x => `<option ${x === hm(t) ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
export const editing = id => ui.edit?.id === id;
export function editStart(r) {
  ui.edit = { id: r.id, from: r.from, to: r.to, lines: r.lines.map(l => ({ ...l, units: [...l.units] })), spaces: r.spaces.map(sp => ({ ...sp, pcs: [...(sp.pcs || [])] })), err: '' };
  update();
}
function busyUnits(r, from, to) {
  return new Set(st().res.filter(x => x.id !== r.id && HOLDING.includes(x.state) && overlaps(x, from, to)).flatMap(x => x.lines.flatMap(y => y.units)));
}
function libresPara(r, l, e) {
  const it = item(l.itemId), busy = busyUnits(r, e.from, e.to), mias = new Set(e.lines.flatMap(y => y.units));
  return it.units.filter(u => u.state === 'ok' && !busy.has(u.code) && (!mias.has(u.code) || l.units.includes(u.code)));
}
function ajustarUnidades(r, l, e) {
  if (r.state !== 'aprobada') return;
  const it = item(l.itemId); if (!it.units) return;
  l.units = l.units.slice(0, l.qty);
  while (l.units.length < l.qty) { const c = libresPara(r, l, e).find(u => !l.units.includes(u.code)); if (!c) break; l.units.push(c.code); }
}
export function editView(r) {
  const e = ui.edit; if (!e || e.id !== r.id) return '';
  const aprobada = r.state === 'aprobada';
  const dentro = new Set(e.lines.map(l => l.itemId));
  const otros = st().items.filter(i => !i.hidden && i.type !== 'espacio' && !dentro.has(i.id));
  return `<div class="edit-box" role="group" aria-label="Modificar la reserva ${esc(r.code)}">
    <h4>Modificar la reserva</h4>
    <div class="when"><label>Retiro<span><input type="date" name="e-fromD" value="${iso(new Date(e.from))}">${sel('e-fromT', e.from)}</span></label>
      <label>Devolución<span><input type="date" name="e-toD" value="${iso(new Date(e.to))}">${sel('e-toT', e.to)}</span></label></div>
    <ul class="mod edit-lines">${e.lines.map((l, i) => { const it = item(l.itemId), free = freeCount(it, e.from, e.to, r.id);
      return `<li><span>${esc(it.name)}</span><div class="stepper"><button data-adm="e-dec" data-i="${i}" aria-label="Uno menos de ${esc(it.name)}">−</button><b>${l.qty}</b><button data-adm="e-inc" data-i="${i}" ${l.qty >= free ? 'disabled' : ''} aria-label="Uno más de ${esc(it.name)}">+</button></div>
        <small>${free} ${free === 1 ? "libre" : "libres"} en esas fechas</small><button class="x" data-adm="e-rm" data-i="${i}" aria-label="Quitar ${esc(it.name)}">×</button>
        ${aprobada && it.units ? `<div class="unit-pick">${l.units.map((c, j) => `<label>Unidad ${j + 1}<select name="e-unit" data-i="${i}" data-j="${j}">${[c, ...libresPara(r, l, e).map(u => u.code).filter(x => x !== c)].map(x => `<option ${x === c ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`).join('')}</div>` : ''}</li>`; }).join('')}
      ${e.spaces.map((sp, i) => `<li><span>${esc(item(sp.itemId).name)}${sp.pcs?.length ? ` <small>${sp.pcs.join(' ')}</small>` : ''}</span><span></span><small>espacio</small><button class="x" data-adm="e-rms" data-i="${i}" aria-label="Quitar ${esc(item(sp.itemId).name)}">×</button></li>`).join('')}</ul>
    ${otros.length ? `<div class="edit-add">${buscador({ nombre: 'e-add', etiqueta: 'Añadir un artículo', placeholder: 'Escribe el nombre, la marca o el código…', opciones: otros.map(i => { const f = freeCount(i, e.from, e.to, r.id); return { v: i.id, t: i.name, d: f ? `${f} ${f === 1 ? 'libre' : 'libres'} en esas fechas` : 'Sin unidades libres en esas fechas', off: !f }; }) })}</div>` : ''}
    ${e.err ? `<p class="err" role="alert">${e.err}</p>` : ''}
    <div class="row"><button class="btn" data-adm="e-save">Guardar cambios</button><button class="btn-3" data-adm="e-cancel">Descartar</button></div>
    <p class="small">${esc(user(r.userId).name.split(' ')[0])} recibe un correo con lo que cambió.</p></div>`;
}
function editChange(t) {
  const e = ui.edit; if (!e) return;
  const r = st().res.find(x => x.id === e.id); if (!r) return;
  const v = n => $(`[name=${n}]`)?.value;
  if (t.name.startsWith('e-from') || t.name.startsWith('e-to')) {
    e.from = new Date(`${v('e-fromD')}T${v('e-fromT')}`).getTime(); e.to = new Date(`${v('e-toD')}T${v('e-toT')}`).getTime();
    e.lines.forEach(l => ajustarUnidades(r, l, e)); e.err = '';
  } else if (t.name === 'e-unit') { e.lines[+t.dataset.i].units[+t.dataset.j] = t.value; e.err = ''; }
  update();
}
function editSave(r) {
  const e = ui.edit, s = st();
  // Las mismas reglas que una reserva nueva, para lo que cambió: día hábil y horario, no en el pasado, no en un cierre
  const wk = d => { const x = new Date(d), g = x.getDay(), m = x.getHours() * 60 + x.getMinutes(); return g !== 0 && g !== 6 && !feriado(x) && m >= 510 && m <= 1040; };
  const cambiaRet = e.from !== r.from, cambiaDev = e.to !== r.to, cierre = (cambiaRet && X.EV.cierreEn(e.from)) || (cambiaDev && X.EV.cierreEn(e.to));
  if (e.to <= e.from) e.err = 'La devolución debe ser después del retiro.';
  else if (cambiaRet && r.state !== 'aprobada' && r.state !== 'revision') e.err = 'Esta reserva ya se retiró: solo puede cambiar la devolución.';
  else if ((cambiaRet && e.from < Date.now()) || (cambiaDev && e.to < Date.now())) e.err = 'Esa hora ya pasó. Elige una hora desde ahora.';
  else if ((cambiaRet && !wk(e.from)) || (cambiaDev && !wk(e.to) && !e.lines.every(l => item(l.itemId).anyReturn))) e.err = [e.from, e.to].map(t => feriado(new Date(t))).find(Boolean) ? 'Ese día es feriado: la bodega no atiende.' : 'La bodega atiende retiros y devoluciones de lunes a viernes, de 08:30 a 17:20.';
  else if (cierre) e.err = `La bodega está cerrada ${day(cierre.desde)} de ${hm(cierre.desde)} a ${hm(cierre.hasta)} (${cierre.titulo}).`;
  else if ((cambiaRet || cambiaDev) && e.spaces.length && iso(new Date(e.from)) !== iso(new Date(r.from))) e.err = 'Esta reserva tiene un espacio con su horario: para moverla a otro día, quita el espacio y resérvalo de nuevo para ese día.';
  else if (!e.lines.length && !e.spaces.length) e.err = 'Una reserva necesita al menos un artículo. Si no va a haber préstamo, recházala.';
  else for (const l of e.lines) { const it = item(l.itemId), free = freeCount(it, e.from, e.to, r.id);
    if (l.qty > free) { e.err = `Solo quedan ${free} de ${it.name} para esas fechas.`; break; }
    if (r.state === 'aprobada' && it.units) {
      if (l.units.length !== l.qty || new Set(l.units).size !== l.units.length) { e.err = `Faltan unidades para ${it.name}: no hay libres suficientes.`; break; }
      const busy = busyUnits(r, e.from, e.to), mal = l.units.find(c => busy.has(c) || it.units.find(u => u.code === c)?.state !== 'ok');
      if (mal) { e.err = `${mal} no está libre para esas fechas. Elige otra unidad.`; break; } } }
  if (e.err) return update();
  const cambios = [];
  if (e.from !== r.from || e.to !== r.to) cambios.push(`Fechas: retiro ${when(e.from)}, devolución ${when(e.to)}`);
  for (const l of e.lines) { const antes = r.lines.find(x => x.itemId === l.itemId); const n = item(l.itemId).name;
    if (!antes) cambios.push(`Se añadió ${n}${l.qty > 1 ? ` × ${l.qty}` : ''}`);
    else if (antes.qty !== l.qty) cambios.push(`${n}: de ${antes.qty} a ${l.qty}`);
    else if (antes.units.join() !== l.units.join()) cambios.push(`${n}: unidades ${l.units.join(', ')}`); }
  for (const l of r.lines) if (!e.lines.some(x => x.itemId === l.itemId)) cambios.push(`Se quitó ${item(l.itemId).name}`);
  for (const sp of r.spaces) if (!e.spaces.some(x => x.itemId === sp.itemId)) cambios.push(`Se quitó ${item(sp.itemId).name}`);
  if (!cambios.length) { ui.edit = null; update(); return toast('No cambiaste nada: la reserva sigue igual y no se envió ningún correo.'); }
  const patch = { from: e.from, to: e.to, lines: e.lines.map(l => ({ itemId: l.itemId, qty: l.qty, units: l.units })), spaces: e.spaces, modified: true };
  ui.edit = null;
  const nota = `Modificada por ${me().name}`;
  if (X.isN()) return X.enNube(applyRes(r, patch, nota, 'modificada'), () => toast('Guardado. La persona ve los cambios en Mis reservas.'));
  applyRes(r, patch, nota); avisos.modificada(r, cambios); save(); update();
  hecho(`Guardado. ${user(r.userId).name.split(' ')[0]} recibe un correo con lo que cambió (míralo en Avisos).`);
}
function applyRes(r, patch, text, avisar = '') {
  const history = [...(r.history || []), { t: Date.now(), text }];
  if (X.isN()) return nube.cambiar(r.id, () => ({ ...patch, history }), { item, avisar });
  Object.assign(r, patch, { history }); return Promise.resolve(r);
}

// ---------- devolver: qué vuelve, en qué estado, y la calificación a mano ----------
// La ventana lista cada unidad (o la cantidad, en lo que se presta por cantidad) y lo que trae cada kit. Lo que no vuelve
// deja la reserva en curso; lo que vuelve dañado o para mantenimiento se marca en el inventario. La calificación (1 a 5)
// la pone la persona que recibe, con una sugerencia que explica sus cifras; el puntaje de la cuenta es el promedio.
const ESTADO_VUELVE = { ok: 'Bien', mant: 'Para mantenimiento', danada: 'Con daño' };
export function promedio(u) { const c = (u.calificaciones || []).map(x => x.n); return c.length ? r1(c.reduce((a, b) => a + b, 0) / c.length) : u.stars ?? null; }
export function consejo(r, faltan = 0, danos = 0) {
  const u = user(r.userId), tarde = Math.max(0, Math.round((Date.now() - r.to) / 60e3)), prev = promedio(u), cifras = [];
  let n = 5;
  if (tarde > 15) { n -= tarde > 24 * 60 ? 2 : 1; cifras.push(`Devuelve ${BA.duracion(tarde * 60e3)} tarde`); } else cifras.push('Devuelve a tiempo');
  if (faltan) { n -= Math.min(2, faltan); cifras.push(`Falta${faltan === 1 ? '' : 'n'} ${faltan} ${faltan === 1 ? 'cosa' : 'cosas'}`); }
  if (danos) { n -= Math.min(2, danos); cifras.push(`${danos} ${danos === 1 ? 'unidad vuelve' : 'unidades vuelven'} con daño o para mantenimiento`); }
  if (prev != null) cifras.push(`Su promedio hasta hoy: ${String(prev).replace('.', ',')} (${(n => n ? `${n} ${n === 1 ? 'calificación' : 'calificaciones'}` : 'sin calificaciones')((u.calificaciones || []).length)})`);
  return { n: Math.max(1, Math.min(5, n)), cifras };
}
export function devolver(id) {
  const r = st().res.find(x => x.id === id); if (!r) return;
  antes = X.foto();
  const ya = new Set(r.devueltas || []), u = user(r.userId), c = consejo(r);
  const filas = r.lines.map(l => { const it = item(l.itemId);
    if (l.units.length) return `<fieldset class="dv-it"><legend>${esc(it.name)}</legend>${l.units.filter(code => !ya.has(code)).map(code => `<div class="dv-u"><label class="chk"><input type="checkbox" name="vuelve" value="${esc(code)}" checked><span class="mono"><b>${esc(code)}</b></span></label>
      <label class="dv-e">Estado<select name="estado:${esc(code)}">${Object.entries(ESTADO_VUELVE).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
      <label class="dv-d">Qué le pasó <small>queda en su ficha y en la cuenta</small><input name="dano:${esc(code)}" placeholder="Por ejemplo: rayón en el lente, no enciende"></label></div>`).join('')}
      ${it.type === 'kit' && it.includes?.length ? `<div class="dv-kit"><small>Lo que trae el kit (desmarca lo que falte)</small>${it.includes.map(x => `<label class="chk"><input type="checkbox" name="chk" value="${esc(`${it.name}: ${x}`)}" checked><span>${esc(x)}</span></label>`).join('')}</div>` : ''}</fieldset>`;
    const pend = l.qty - (r.devCant?.[l.itemId] || 0);
    return `<fieldset class="dv-it"><legend>${esc(it.name)}</legend><label class="dv-cant">Vuelven <input type="number" name="cant:${esc(l.itemId)}" value="${pend}" min="0" max="${pend}"> de ${pend}</label></fieldset>`; }).join('')
    + r.spaces.map(sp => `<fieldset class="dv-it"><legend>${esc(item(sp.itemId).name)}</legend><p class="small">Espacio: se libera al registrar.</p></fieldset>`).join('');
  dlg(`<form class="dv" data-adm-form="devolucion" data-id="${esc(r.id)}"><h3>Registrar la devolución · <span class="code">${esc(r.code)}</span></h3>
    <p class="small">${esc(u.name)} · devolución prevista ${esc(when(r.to))}. Desmarca lo que no vuelve: la reserva sigue en curso con eso pendiente.</p>
    ${filas}
    <fieldset class="dv-cal"><legend>Calificación de esta devolución</legend>
      <div class="estrellas" role="radiogroup" aria-label="Calificación de 1 a 5">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="nota" value="${n}" ${n === c.n ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
      <div class="dv-consejo"><b>Sugerimos ${c.n}</b><ul data-consejo>${c.cifras.map(x => `<li>${esc(x)}</li>`).join('')}</ul><small>La pones tú: cuenta para el promedio de ${esc(u.name.split(' ')[0])}, que solo ven los administradores.</small></div>
      <label>Nota privada <small>opcional, solo la ven los administradores</small><input name="comentario" placeholder="Qué pasó en esta devolución"></label></fieldset>
    <div class="row grupo"><button class="btn">Registrar devolución</button><button type="button" class="btn-3" data-act="close">Cancelar</button></div></form>`);
}
// Al cambiar lo que vuelve, la sugerencia se recalcula (faltantes y daños)
function reconsejar(f) {
  const r = st().res.find(x => x.id === f.dataset.id); if (!r) return;
  const falt = [...f.querySelectorAll('input[name=vuelve]:not(:checked), input[name=chk]:not(:checked)')].length + [...f.querySelectorAll('input[name^="cant:"]')].reduce((a, i) => a + (+i.max - (+i.value || 0)), 0);
  const danos = [...f.querySelectorAll('select[name^="estado:"]')].filter(x => x.value !== 'ok').length, c = consejo(r, falt, danos);
  f.querySelector('.dv-consejo b').textContent = `Sugerimos ${c.n}`; f.querySelector('[data-consejo]').innerHTML = c.cifras.map(x => `<li>${esc(x)}</li>`).join('');
  if (!f.dataset.tocada) f.querySelector(`input[name=nota][value="${c.n}"]`).checked = true;
}
document.addEventListener('change', e => { const f = e.target.closest('form.dv'); if (!f || !X) return; if (e.target.name === 'nota') f.dataset.tocada = 1; else reconsejar(f); });
function registrarDevolucion(r, fd) {
  const s = st(), u = user(r.userId), yo = me().name;
  const vuelven = new Set(fd.getAll('vuelve')), marcados = new Set(fd.getAll('chk'));
  const todos = r.lines.flatMap(l => l.units).filter(c => !(r.devueltas || []).includes(c));
  const faltanU = todos.filter(c => !vuelven.has(c)), faltanKit = [...$('#modal').querySelectorAll('input[name=chk]')].map(c => c.value).filter(v => !marcados.has(v));
  const devCant = { ...(r.devCant || {}) }, faltanC = [];
  for (const l of r.lines.filter(l => !l.units.length)) { const pend = l.qty - (devCant[l.itemId] || 0), n = Math.min(pend, Math.max(0, +fd.get(`cant:${l.itemId}`) || 0)); devCant[l.itemId] = (devCant[l.itemId] || 0) + n; if (n < pend) faltanC.push(`${item(l.itemId).name} × ${pend - n}`); }
  // las unidades que vuelven mal se marcan en el inventario
  const ustate = {}, marcadas = [];
  for (const c of vuelven) { const v = fd.get(`estado:${c}`), q = String(fd.get(`dano:${c}`) || '').trim(); if (v && v !== 'ok') { ustate[c] = v; marcadas.push(`${c} (${ESTADO_VUELVE[v].toLowerCase()}${q ? `: ${q}` : ''})`); } }
  const pendiente = faltanU.length || faltanC.length;
  const nota = +fd.get('nota'), comentario = String(fd.get('comentario') || '').trim();
  const calificaciones = [...(u.calificaciones || []), { id: 'c-' + Date.now(), t: Date.now(), n: nota, por: yo, res: r.code, nota: comentario, cifras: consejo(r, faltanU.length + faltanKit.length + faltanC.length, marcadas.length).cifras }];
  const patchU = { calificaciones, stars: promedio({ calificaciones }) };
  if (faltanKit.length) patchU.incidents = [...(u.incidents || []), { d: 0, type: 'faltante', text: `Faltó: ${faltanKit.join('; ')} (${r.code})` }];
  if (marcadas.length) patchU.incidents = [...(patchU.incidents || u.incidents || []), { d: 0, type: 'dano', text: `Volvió ${marcadas.join(', ')} (${r.code})` }];
  const otra = s.res.some(x => x.userId === u.id && x.id !== r.id && x.state === 'vencida'), desbloquea = !pendiente && u.state === 'bloqueado' && !otra;
  if (desbloquea) Object.assign(patchU, { state: 'activo', estadoPor: yo, estadoCuando: Date.now(), estadoMotivo: `Devolvió ${r.code}` });
  const texto = [pendiente ? 'Devolución parcial' : 'Devuelta', vuelven.size ? `vuelve ${[...vuelven].join(', ')}` : '', faltanU.length || faltanC.length ? `falta ${[...faltanU, ...faltanC].join(', ')}` : '', marcadas.length ? `marcadas: ${marcadas.join(', ')}` : '', faltanKit.length ? `faltó del kit: ${faltanKit.join('; ')}` : '', `calificación ${nota} de 5, por ${yo}`].filter(Boolean).join(' · ');
  const patchR = { devueltas: [...(r.devueltas || []), ...vuelven], devCant, danadas: [...(r.danadas || []), ...Object.keys(ustate)], danos: { ...(r.danos || {}), ...ustate }, ...(faltanKit.length ? { faltantes: [...(r.faltantes || []), ...faltanKit] } : {}), ...(pendiente ? {} : { state: 'devuelta', devueltaEn: Date.now() }) };
  const msg = `${pendiente ? `Devolución parcial: ${r.code} sigue en curso; falta devolver ${[...faltanU, ...faltanC].join(', ')}.` : `Devolución de ${r.code} registrada.`}${marcadas.length ? ` Marcadas en el inventario: ${marcadas.join(', ')}.` : ''}${desbloquea ? ` La cuenta de ${u.name} queda desbloqueada.` : ''} Calificación: ${nota} de 5.`;
  if (faltanKit.length) avisos.faltante(r, faltanKit);
  BA_cerrar();
  s.inv ||= emptyInv(); if (marcadas.length) s.inv.ustate = { ...s.inv.ustate, ...ustate };
  if (X.isN()) { if (marcadas.length) persistirInv(); return X.enNube(Promise.all([applyRes(r, patchR, texto), nube.guardarCuenta({ email: u.id, ...patchU })]), () => toast(msg)); }
  applyRes(r, patchR, texto); Object.assign(u, patchU); persistirInv(msg);
}
const BA_cerrar = () => { const d = $('#modal'); if (d?.open) d.close(); };

// ---------- ficha del artículo con calendario de disponibilidad (§3.4) ----------
function dlg(html) { const d = $('#modal'); d.innerHTML = `<div class="modal-in">${html}</div>`; d.classList.remove('cerrando'); if (!d.open) d.showModal(); }
export function ficha(id) {
  const it = item(id), esEsp = it.type === 'espacio', total = esEsp ? null : usable(it);
  // Tocar un día lo elige para la reserva; un día sin cupo no se puede elegir
  const cal = calendario(it, { spaceTaken: X.spaceTaken, pcsTaken: X.pcsTaken, freeCount, usable }, { semanas: 4,
    celda: (d, info) => {
      // las mismas reglas que el selector de fechas (errorFechas): aviso de 2 horas, días hábiles, feriados, cierres y
      // fin del semestre; el día se reserva de su primera hora posible a las 17:00
      const [f, t] = diaFicha(d), err = X.errorFechas(f, t, [{ itemId: id }]);
      return { etiqueta: 'button', attrs: `type="button" data-adm="cal-day" data-id="${esc(id)}" data-dia="${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}" ${info.lleno || err ? 'disabled' : ''}${err && !info.lleno ? ` title="${esc(err)}"` : ''}` }; } });
  dlg(`<div class="ficha"><div class="ficha-top">${photo(it)}<div><h3>${esc(it.name)}</h3><p class="small">${esEsp ? 'Espacio' : `${esc(it.area)} · ${TIPOS[it.type] || ''}`}${esEsp ? ` · ${it.who === 'profesores' ? 'solo profesores' : 'estudiantes y profesores'}` : ''}</p>
      ${it.desc ? `<p>${esc(it.desc)}</p>` : ''}${it.includes?.length ? `<p class="small"><b>Incluye:</b> ${it.includes.map(esc).join(' · ')}</p>` : ''}
      ${!esEsp ? `<p class="avail">${squares(freeCount(it, X.S().cart.from, X.S().cart.to), total)}<span>${freeCount(it, X.S().cart.from, X.S().cart.to)} de ${total} libres para las fechas de tu reserva</span></p>` : ''}</div></div>
    <h4>Disponibilidad de las próximas cuatro semanas</h4><p class="small">Cada día cuenta el horario de la bodega, de 08:30 a 17:20. Toca un día para reservarlo ese día, o añádelo con las fechas que ya elegiste.</p>
    ${cal}
    <div class="row noprint">${!X.S().view || X.S().view === 'bodega' || X.soloProf(it) || X.S().cart.lines.some(l => l.itemId === id) ? '' : `<button class="btn" data-adm="ficha-add" data-id="${esc(id)}">Añadir a mi reserva</button>`}<button class="btn-3" data-act="close">Cerrar</button></div></div>`);
}
// Un día de la ficha: de las 09:00 (o, si es hoy, de la primera hora con 2 horas de aviso) a las 17:00
function diaFicha(d) {
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 17).getTime(); let f = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9).getTime();
  const min = Math.ceil((Date.now() + 2 * 36e5) / 6e5) * 6e5; if (f < min && min < t - 36e5) f = min; return [f, t];
}
function elegirDia(id, dia) {
  if (X.soloProf(item(id))) return toast(`${item(id).name} lo reservan los profesores. Si lo necesitas para una clase, pídeselo a tu profesor.`);
  const [y, m, dd] = dia.split('-').map(Number), s = st(), c = s.cart; [c.from, c.to] = diaFicha(new Date(y, m - 1, dd));
  if (!c.lines.some(l => l.itemId === id)) { const it = item(id); c.lines.push(it.type === 'espacio' ? { itemId: id, qty: 1, pcs: [] } : { itemId: id, qty: 1 }); }
  s.page = 'catalogo'; const d = $('#modal'); d.open && d.close();
  save(); update('big'); toast(`Elegiste ${day(c.from)}, de ${X.hm(c.from)} a 17:00, con ${item(id).name} en tu reserva. Cambia las horas arriba si hace falta.`);
}

// ---------- eventos ----------
function act(a, id, b) {
  const s = st();
  switch (a) {
    // inventario
    case 'inv-form': ui.invForm = !ui.invForm; ui.invErr = ''; ui.invDraft = null; return update();
    case 'inv-cat': ui.invCat = id; return update();
    case 'inv-open': ui.invOpen = ui.invOpen === id ? null : id; ui.invErr = ''; return update();
    case 'inv-hide': return pregunta({ titulo: `¿Retirar ${esc(item(id).name)} del catálogo?`, detalle: '<p>Nadie podrá reservarlo desde ahora. Las reservas que ya lo tienen siguen igual y su historial se conserva; puedes publicarlo de nuevo cuando quieras.</p>', si: 'Sí, retirar' })
      .then(ok => { if (!ok) return; s.inv.hidden = [...new Set([...(s.inv.hidden || []), id])]; ui.invOpen = null; persistirInv(`${item(id).name} salió del catálogo. Su historial se conserva y puedes publicarlo de nuevo.`); });
    case 'inv-show': { s.inv.hidden = (s.inv.hidden || []).filter(x => x !== id); return persistirInv(`${item(id).name} se publicó de nuevo.`); }
    case 'qty': { const q = Math.max(0, item(id).qty + (+b.dataset.d)); s.inv.qty = { ...s.inv.qty, [id]: q }; return persistirInv(); }
    case 'reasign-no': ui.reasign = null; return update();
    case 'reasignar': return reasignar();
    // cuentas
    case 'acct-form': ui.acctForm = !ui.acctForm; ui.acctErr = ''; ui.acctDraft = null; return update();
    case 'acct-f': ui.acctF = id; return update();
    case 'acct-open': ui.acctOpen = ui.acctOpen === id ? null : id; ui.acctErr = ''; ui.confirmar = null; return update();
    case 'cal-editar': ui.calEdit = b.dataset.c; return update();
    case 'cal-cancelar': ui.calEdit = null; ui.calErr = ''; return update();
    case 'cal-borrar': { const u = user(id), cid = b.dataset.c, c = (u.calificaciones || []).find(x => x.id === cid); if (!c) return;
      return pregunta({ titulo: `¿Borrar la calificación de ${c.n} de 5?`, detalle: `<p>${esc(c.por)}, ${new Date(c.t).toLocaleDateString('es-EC')}${c.res ? ` · ${esc(c.res)}` : ''}${c.nota ? `: ${esc(c.nota)}` : ''}</p><p>El promedio se recalcula sin ella.</p>`, si: 'Sí, borrar' })
        .then(ok => { if (!ok) return; const cs = u.calificaciones.filter(x => x.id !== cid); patchUser(u, { calificaciones: cs, stars: cs.length ? promedio({ calificaciones: cs }) : 5 }, `Calificación borrada. Promedio de ${u.name.split(' ')[0]}: ${coma(cs.length ? promedio({ calificaciones: cs }) : 5)}.`); }); }
    case 'acct-keep': ui.acctErr = ''; return patchUser(user(id), { keepEgreso: iso(new Date()) }, `La cuenta de ${user(id).name} sigue activa: no se le vuelve a sugerir hasta el próximo semestre.`);
    case 'acct-archive': { const u = user(id); ui.acctErr = ''; if (!puedeQuitarAdmin(u)) return;
      const abiertas = s.res.filter(r => r.userId === u.id && HOLDING.includes(r.state)).length;
      return pregunta({ titulo: `¿Archivar la cuenta de ${esc(u.name)}?`, detalle: `<p>Ya no podrá entrar ni reservar. Su historial y su calificación se conservan, y la cuenta se restaura cuando quieras.</p>${abiertas ? `<p><b>Tiene ${abiertas} ${abiertas === 1 ? 'reserva abierta' : 'reservas abiertas'}</b>: siguen su curso.</p>` : ''}`, si: 'Sí, archivar' })
        .then(ok => ok && patchUser(u, { state: 'baja', estadoPor: me().name, estadoCuando: Date.now(), estadoMotivo: 'Archivada' }, `La cuenta de ${u.name} quedó archivada: ya no puede entrar y su historial se conserva. Puedes restaurarla.`)); }
    case 'acct-restore': { const u = user(id); return patchUser(u, { state: 'activo', keepEgreso: iso(new Date()), estadoPor: me().name, estadoCuando: Date.now(), estadoMotivo: 'Restaurada' }, `La cuenta de ${u.name} volvió a estar activa.`); }
    case 'desconectar': return conectar(id, b.dataset.otro, false);
    case 'kit-otro': { const it = item(id), c = siguienteDe((it.units || []).map(u => u.code)) || sugerirCodigo(it.name, it.type)[0]; if (!c) return; const s = st(); s.inv ||= emptyInv(); s.inv.added[id] = [...(s.inv.added[id] || []), { code: c, state: 'ok' }]; return persistirInv(`Otro ${it.name} agregado con el código ${c}.`); }
    case 'acct-reenviar': { const u = user(id); u.clave = { estado: 'pendiente', enviada: Date.now() }; avisos.bienvenida(u); save(); update(); return toast(`Correo reenviado a ${u.name.split(' ')[0]}.`); }
    case 'acct-clave-sim': { const u = user(id); u.clave = { ...clave(u), estado: 'cambiada', cambiada: Date.now() }; save(); update(); return toast(`${u.name.split(' ')[0]} cambió su contraseña.`); }
    case 'acct-react': { const u = user(id); return patchUser(u, { state: 'activo', suspension: '', estadoPor: me().name, estadoCuando: Date.now(), estadoMotivo: 'Reactivada' }, `La cuenta de ${u.name} está activa otra vez.`); }
    case 'acct-block': { const u = user(id); ui.acctErr = ''; if (!puedeQuitarAdmin(u)) return;
      return pregunta({ titulo: `¿Bloquear la cuenta de ${esc(u.name)}?`, detalle: '<p>Podrá entrar y ver el catálogo, pero no hacer reservas nuevas hasta que la reactives. La persona ve el motivo al entrar.</p>', si: 'Sí, bloquear', campo: { etiqueta: 'Motivo <small>lo ve la persona</small>', placeholder: 'Por qué se bloquea', obligatorio: 'Escribe el motivo: es lo que ve la persona al entrar.' } })
        .then(m => m && patchUser(u, { state: 'bloqueado', suspension: m, estadoPor: me().name, estadoCuando: Date.now(), estadoMotivo: m }, `La cuenta de ${u.name} está bloqueada: no puede reservar hasta que la reactives.`)); }
    // avisos
    case 'mail-open': ui.mailOpen = ui.mailOpen === id ? null : id; return update();
    case 'sim-recordar': return simRecordar();
    case 'sim-vence': return simVence();
    // reserva
    case 'edit': return editStart(s.res.find(r => r.id === id));
    case 'e-cancel': ui.edit = null; return update();
    case 'e-save': return editSave(s.res.find(r => r.id === ui.edit.id));
    case 'e-inc': case 'e-dec': { const e = ui.edit, l = e.lines[+b.dataset.i], r = s.res.find(x => x.id === e.id); l.qty = Math.max(1, l.qty + (a === 'e-inc' ? 1 : -1)); ajustarUnidades(r, l, e); e.err = ''; return update(); }
    case 'e-rm': ui.edit.lines.splice(+b.dataset.i, 1); ui.edit.err = ''; return update();
    case 'e-rms': ui.edit.spaces.splice(+b.dataset.i, 1); ui.edit.err = ''; return update();
    case 'e-add': { const v = id; if (!v || !ui.edit) return; const e = ui.edit, r = s.res.find(x => x.id === e.id), l = { itemId: v, qty: 1, units: [] }; ajustarUnidades(r, l, e); e.lines.push(l); e.err = ''; return update(); }
    // ficha
    case 'ficha': return ficha(id);
    case 'cal-day': return elegirDia(id, b.dataset.dia);
    case 'ficha-add': { const c = st().cart, it = item(id); if (X.soloProf(it)) return toast(`${it.name} lo reservan los profesores.`);
      if (!c.lines.some(l => l.itemId === id)) c.lines.push(it.type === 'espacio' ? { itemId: id, qty: 1, pcs: [] } : { itemId: id, qty: 1 });
      BA_cerrar(); save(); update(); return toast(`${it.name} está en tu reserva, para las fechas que ya tenías.`); }
  }
}

// Cambios en bloque que piden las tablas (varias unidades, artículos o cuentas a la vez)
export function marcarUnidades(codes, v) {
  antes = X.foto();
  if (v === 'ok') return marcarYa(codes, v);
  const con = codes.filter(c => afectadas(c).length);
  return pregunta({ titulo: `¿Marcar ${codes.length === 1 ? codes[0] : `${codes.length} unidades`} como ${ESTADO_UNIDAD[v].toLowerCase()}?`, detalle: `${lista(codes)}<p>${v === 'danada' ? 'Salen del catálogo hasta que la bodega las marque en servicio.' : 'Nadie puede reservarlas hasta que la bodega las marque en servicio.'}</p>${con.length ? `<p><b>${con.length} ${con.length === 1 ? 'está' : 'están'} en reservas futuras</b>: después podrás reasignarlas a otra unidad libre.</p>` : ''}`, si: 'Sí, marcar' })
    .then(ok => ok && marcarYa(codes, v));
}
function marcarYa(codes, v) {
  const s = st(); s.inv ||= emptyInv(); const antesRes = new Map(codes.map(c => [c, afectadas(c)]));
  s.inv.ustate = { ...s.inv.ustate, ...Object.fromEntries(codes.map(c => [c, v])) };
  persistirInv(`${codes.length} ${codes.length === 1 ? 'unidad' : 'unidades'}: ${ESTADO_UNIDAD[v].toLowerCase()}.`);
  const conRes = codes.filter(c => v !== 'ok' && antesRes.get(c).length);
  if (conRes.length) { const c = conRes[0]; ui.reasign = { code: c, res: antesRes.get(c).map(r => ({ id: r.id, rcode: r.code, who: user(r.userId).name, state: STATES[r.state][0], puede: r.state !== 'curso' && !!unidadLibre(r, r.lines.find(l => l.units.includes(c)), c), nota: r.state === 'curso' ? 'ya está en poder de la persona' : '' })) }; update(); }
}
export function ocultarArticulos(ids, ocultar) {
  antes = X.foto();
  if (!ocultar) return ocultarYa(ids, ocultar);
  return pregunta({ titulo: `¿Retirar ${ids.length === 1 ? esc(item(ids[0]).name) : `${ids.length} artículos`} del catálogo?`, detalle: `${lista(ids.map(i => item(i).name))}<p>Nadie podrá reservarlos desde ahora. Las reservas que ya los tienen siguen igual y su historial se conserva.</p>`, si: 'Sí, retirar' })
    .then(ok => ok && ocultarYa(ids, ocultar));
}
function ocultarYa(ids, ocultar) {
  const s = st(); s.inv ||= emptyInv(); const h = new Set(s.inv.hidden || []);
  for (const id of ids) ocultar ? h.add(id) : h.delete(id);
  s.inv.hidden = [...h]; persistirInv(`${ids.length} ${ids.length === 1 ? 'artículo' : 'artículos'} ${ocultar ? 'salieron del catálogo: su historial se conserva' : 'se publicaron de nuevo'}.`);
}
export function archivarCuentas(ids) {
  antes = X.foto();
  const us = ids.map(user).filter(u => u.state !== 'baja' && u.id !== me().id && !(u.role === 'admin' && admins().length <= 2));
  if (!us.length) return toast('No se archivó ninguna: tu propia cuenta y los dos últimos administradores no se pueden archivar.');
  return pregunta({ titulo: `¿Archivar ${us.length === 1 ? `la cuenta de ${esc(us[0].name)}` : `${us.length} cuentas`}?`, detalle: `${lista(us.map(u => u.name))}<p>Ya no podrán entrar ni reservar. Su historial se conserva y se restauran cuando quieras.</p>`, si: 'Sí, archivar' })
    .then(ok => ok && archivarYa(us));
}
function archivarYa(us) {
  if (X.isN()) return X.enNube(Promise.all(us.map(u => nube.guardarCuenta({ email: u.id, state: 'baja' }))), () => toast(`${us.length} cuentas archivadas. Se restauran cuando quieras.`));
  us.forEach(u => { Object.assign(u, { state: 'baja', estadoPor: me().name, estadoCuando: Date.now(), estadoMotivo: 'Archivada' }); }); save(); update(); hecho(`${us.length} ${us.length === 1 ? 'cuenta archivada' : 'cuentas archivadas'}: ya no pueden entrar y su historial se conserva. Se restauran cuando quieras.`);
}
export function restaurarCuentas(ids) {
  antes = X.foto();
  const us = ids.map(user).filter(u => u.state === 'baja');
  if (!us.length) return toast('Ninguna de las seleccionadas está archivada.');
  if (X.isN()) return X.enNube(Promise.all(us.map(u => nube.guardarCuenta({ email: u.id, state: 'activo', keepEgreso: iso(new Date()) }))), () => toast(`${us.length} cuentas restauradas.`));
  us.forEach(u => { u.state = 'activo'; u.keepEgreso = iso(new Date()); }); save(); update(); hecho(`${us.length} ${us.length === 1 ? 'cuenta restaurada' : 'cuentas restauradas'}.`);
}

function reasignar() {
  const re = ui.reasign; if (!re) return;
  const hechos = [];
  for (const x of re.res) { if (!x.puede) continue;
    const r = st().res.find(y => y.id === x.id), l = r.lines.find(y => y.units.includes(re.code)), nueva = unidadLibre(r, l, re.code);
    if (!nueva) { hechos.push(`${x.rcode}: no hay otra unidad libre`); continue; }
    const lines = r.lines.map(y => y === l ? { ...y, units: y.units.map(c => c === re.code ? nueva : c) } : y);
    applyRes(r, { lines }, `Unidad cambiada: ${re.code} por ${nueva}`);
    mail('modificada', quien(user(r.userId)), `La bodega cambió una unidad de tu reserva ${r.code}`, `Hola ${user(r.userId).name.split(' ')[0]}: ${re.code} salió de servicio, así que te asignamos ${nueva}. El resto de tu reserva sigue igual.`);
    hechos.push(`${x.rcode}: ${re.code} → ${nueva}`);
  }
  ui.reasign = null; save(); update(); hecho(`Reasignado. ${hechos.join(' · ')}`);
}

function setUnit(id, code, v) {
  if (v !== 'ok') return marcarUnidades([code], v);
  const s = st(); s.inv ||= emptyInv(); s.inv.ustate = { ...s.inv.ustate, [code]: v };
  const afect = afectadas(code);
  persistirInv(`${code}: en servicio otra vez.`);
  if (v !== 'ok' && afect.length) {
    ui.reasign = { code, res: afect.map(r => ({ id: r.id, rcode: r.code, who: user(r.userId).name, state: STATES[r.state][0],
      puede: r.state !== 'curso' && !!unidadLibre(r, r.lines.find(l => l.units.includes(code)), code), nota: r.state === 'curso' ? 'ya está en poder de la persona' : !unidadLibre(r, r.lines.find(l => l.units.includes(code)), code) ? 'no hay otra unidad libre' : '' })) };
    update();
  } else if (v === 'ok') ui.reasign = null;
}

function form(kind, id, f, el) {
  const s = st(); s.inv ||= emptyInv();
  switch (kind) {
    case 'inv-edit': { const name = String(f.get('name') || '').trim(); if (!name) return;
      const e = { name, area: String(f.get('area') || '').trim() || item(id).area, desc: String(f.get('desc') || '').trim() };
      if (f.has('cat')) { e.cat = f.get('cat'); }
      if (f.has('who')) e.who = f.get('who');
      if (f.has('maxPcsEstudiante')) e.maxPcsEstudiante = Math.max(1, Math.round(+f.get('maxPcsEstudiante') || 1));
      if (f.has('includes')) e.includes = String(f.get('includes')).split('\n').map(x => x.trim()).filter(Boolean);
      s.inv.edits = { ...s.inv.edits, [id]: { ...(s.inv.edits[id] || {}), ...e } };
      return persistirInv('Guardado. El catálogo ya muestra los cambios.'); }
    case 'unit-add': { const code = String(f.get('code') || '').trim().toUpperCase(); ui.invErr = '';
      if (!code) { ui.invErr = 'Escribe el código de la unidad.'; return update(); }
      if (todosLosCodigos().has(code)) { ui.invErr = `El código ${esc(code)} ya existe. Cada unidad tiene el suyo.`; return update(); }
      const it = s.inv.extra.find(x => x.id === id); const u = { code, state: 'ok' };
      if (it) it.units = [...it.units, u]; else s.inv.added = { ...s.inv.added, [id]: [...(s.inv.added[id] || []), u] };
      return persistirInv(`${code} agregada: ya cuenta como libre.`); }
    case 'inv-new': return articuloNuevo(f);
    case 'acct-new': return cuentaNueva(f);
    case 'cal-add': case 'cal-edit': { const u = user(id), n = +f.get('nota'), cid = f.get('cid');
      if (!(n >= 1 && n <= 5)) { ui.calErr = 'Elige una calificación de 1 a 5.'; return update(); } ui.calErr = ''; ui.calEdit = null;
      const datos = { n, res: String(f.get('res') || '').trim().toUpperCase(), nota: String(f.get('comentario') || '').trim() };
      const cs = cid ? (u.calificaciones || []).map(c => c.id === cid ? { ...c, ...datos, editada: Date.now(), editadaPor: me().name } : c)
        : [...(u.calificaciones || []), { id: 'c-' + Date.now(), t: Date.now(), por: me().name, ...datos }];
      const prom = promedio({ calificaciones: cs });
      return patchUser(u, { calificaciones: cs, stars: prom }, `${cid ? 'Calificación cambiada' : 'Calificación guardada'}: ${n} de 5. Promedio de ${u.name.split(' ')[0]}: ${coma(prom)}.`); }
    case 'acct-susp': { const u = user(id), motivo = String(f.get('motivo') || '').trim(); ui.acctErr = '';
      if (!puedeQuitarAdmin(u)) return;
      if (!motivo) { ui.acctErr = 'Escribe el motivo: la persona lo ve al entrar.'; ui.acctOpen = id; return update(); }
      const foto = antes;
      return pregunta({ titulo: `¿Suspender la cuenta de ${esc(u.name)}?`, detalle: `<p>No podrá reservar hasta que un administrador la reactive. Verá este motivo al entrar:</p><p><b>${esc(motivo)}</b></p>`, si: 'Sí, suspender' })
        .then(ok => { if (!ok) return; antes = foto; patchUser(u, { state: 'suspendido', suspension: motivo, estadoPor: me().name, estadoCuando: Date.now(), estadoMotivo: motivo }, `La cuenta de ${u.name} quedó suspendida hasta que la reactives.`); }); }
    case 'devolucion': { const r = st().res.find(x => x.id === id); if (!r) return;
      if (!f.getAll('vuelve').length && ![...f.keys()].some(k => k.startsWith('cant:') && +f.get(k) > 0) && r.lines.length) return toast('No marcaste nada que vuelva. Si no devolvió nada, cierra esta ventana.');
      return registrarDevolucion(r, f); }
  }
}

function codigos(texto, nombre) {
  const t = texto.trim(); if (!t) return [];
  const m = t.match(/^([A-Za-z0-9\-]+)\s*[×x*]\s*(\d{1,3})$/);
  if (m) return Array.from({ length: +m[2] }, (_, i) => `${m[1].toUpperCase().replace(/-$/, '')}-${pad(i + 1)}`);
  return t.split(/[\n,;]+/).map(x => x.trim().toUpperCase()).filter(Boolean);
}
async function reducirFoto(file) {
  if (!file || !file.size) return null;
  const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
  const k = Math.min(1, 960 / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  let q = 0.72, out = c.toDataURL('image/jpeg', q);
  while (out.length > 600000 && q > 0.3) { q -= 0.1; out = c.toDataURL('image/jpeg', q); } // cada foto va en un documento de Firebase de 1 MiB
  return out;
}
// El código que se aconseja para un artículo nuevo: el modelo (la palabra con números) o las iniciales, y el siguiente
// número libre. Es un consejo: la bodega escribe el que quiera, y el registro principal será la etiqueta QR.
// El código que sigue a los de un artículo, con su mismo patrón: tras KZ-01 y KZ-02 viene KZ-03; tras K7, K8.
function siguienteDe(codigos) {
  const ya = todosLosCodigos(), m = codigos.map(c => /^(.*?)(\d+)$/.exec(c)).filter(Boolean);
  if (!m.length) return '';
  const [, pre, num] = m.reduce((a, b) => (+b[2] > +a[2] ? b : a)), ancho = num.length;
  for (let i = +num + 1; i < +num + 999; i++) { const c = `${pre}${String(i).padStart(ancho, '0')}`; if (!ya.has(c)) return c; }
  return '';
}
export function sugerirCodigo(nombre, tipo = 'unidades', n = 1) {
  const pal = String(nombre || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^A-Z0-9]+/).filter(Boolean);
  // Qué es (la primera palabra con sentido) y de qué modelo (la que mezcla letras y números): «Cámara Sony FX6» da
  // CAM-FX6 y «Trípode para FX6» da TRI-FX6, así dos cosas del mismo modelo nunca comparten el código.
  const vacias = ['DE', 'DEL', 'LA', 'EL', 'LOS', 'LAS', 'Y', 'CON', 'PARA', 'KIT', 'SET', 'UN', 'UNA'];
  const modelo = pal.find(w => /\d/.test(w) && /[A-Z]/.test(w)), clase = pal.find(w => w !== modelo && !vacias.includes(w) && /^[A-Z]{3,}$/.test(w));
  let pre = modelo ? (clase ? `${clase.slice(0, 3)}-${modelo}` : modelo) : pal.filter(w => !vacias.includes(w)).slice(0, 2).map(w => w.slice(0, 3)).join('');
  if (!pre) return [];
  if (tipo === 'kit') pre = `KIT-${pre}`;
  const ya = todosLosCodigos(), out = [];
  for (let i = 1; out.length < n && i < 999; i++) { const c = `${pre}-${pad(i)}`; if (!ya.has(c)) out.push(c); }
  return out;
}
document.addEventListener('input', e => {
  const f = e.target.closest('form[data-adm-form="inv-new"]'); if (!f || !X || !['name', 'codes'].includes(e.target.name)) return;
  const out = f.querySelector('.cod-sug'), tipo = f.querySelector('[name=type]').value, cs = sugerirCodigo(f.querySelector('[name=name]').value, tipo);
  out.innerHTML = cs.length && !f.querySelector('[name=codes]').value.trim() ? `Código aconsejado: <b class="mono">${cs[0]}</b> <button type="button" class="btn-3 sm" data-usar-codigo="${cs[0]}">Usar este código</button>` : '';
});
document.addEventListener('click', e => { const b = e.target.closest('[data-usar-codigo]'); if (!b) return; const f = b.closest('form'); f.querySelector('[name=codes]').value = b.dataset.usarCodigo; b.closest('.cod-sug').innerHTML = ''; });
const filaKit = (it, n) => `<li><input type="hidden" name="kit-item" value="${esc(it.id)}"><span>${esc(it.name)}</span><label class="kit-n">Cuántos<input type="number" name="kit-qty" value="${n}" min="1" max="50"></label><button type="button" class="x" data-kit-quitar aria-label="Quitar ${esc(it.name)}">×</button></li>`;
// Lo que trae un kit nuevo: cada equipo elegido en el buscador entra como una fila con su cantidad, sin redibujar el formulario
document.addEventListener('bc-elegir', e => {
  if (e.detail.nombre !== 'inv-kit' || !X) return;
  const ul = document.querySelector('form[data-adm-form="inv-new"] .kit-lista'); if (!ul || ul.querySelector(`[value="${CSS.escape(e.detail.valor)}"]`)) return;
  ul.insertAdjacentHTML('beforeend', filaKit(item(e.detail.valor), 1));
});
document.addEventListener('click', e => { const b = e.target.closest('[data-kit-quitar]'); if (b) b.closest('li').remove(); });

async function articuloNuevo(f) {
  const s = st(), name = String(f.get('name') || '').trim(), type = f.get('type'), cat = type === 'espacio' ? 'espacios' : f.get('cat');
  ui.invDraft = { name, type, cat: f.get('cat'), who: f.get('who'), area: f.get('area'), desc: f.get('desc'), codes: f.get('codes'), qty: f.get('qty'), includes: f.get('includes'),
    kit: f.getAll('kit-item').map((id, i) => ({ id, n: Math.max(1, +f.getAll('kit-qty')[i] || 1) })) };
  if (!name) { ui.invErr = 'Escribe el nombre del artículo.'; return update(); }
  if (s.items.some(i => i.name.toLowerCase() === name.toLowerCase())) { ui.invErr = `Ya hay un artículo llamado «${esc(name)}». Si es otro modelo, cambia el nombre.`; return update(); }
  const nuevo = { id: `x-${Date.now().toString(36)}`, name, cat, area: String(f.get('area') || '').trim() || (type === 'espacio' ? 'Espacio' : 'General'), type: type === 'unidades' ? 'unidades' : type,
    desc: String(f.get('desc') || '').trim(), alt: name, custom: true, includes: String(f.get('includes') || '').split('\n').map(x => x.trim()).filter(Boolean) };
  if (type === 'kit') { const ids = f.getAll('kit-item'), ns = f.getAll('kit-qty');
    if (!ids.length) { ui.invErr = 'Añade lo que trae el kit: busca cada equipo arriba.'; return update(); }
    nuevo.includes = ids.map((id, i) => `${Math.max(1, +ns[i] || 1)} × ${item(id)?.name || id}`); nuevo.kitItems = ids.map((id, i) => ({ itemId: id, qty: Math.max(1, +ns[i] || 1) })); }
  if (type === 'unidades' || type === 'kit') {
    const cs = codigos(String(f.get('codes') || ''), name);
    if (!cs.length) { ui.invErr = 'Escribe al menos un código de unidad (o un prefijo y cuántas: «FX6 ×3»).'; return update(); }
    const ya = todosLosCodigos(), dup = cs.find(c => ya.has(c)), rep = cs.find((c, i) => cs.indexOf(c) !== i);
    if (dup) { ui.invErr = `El código ${esc(dup)} ya existe en el inventario. Cada unidad tiene el suyo: elige otro.`; return update(); }
    if (rep) { ui.invErr = `El código ${esc(rep)} está repetido en la lista. Cada unidad tiene el suyo.`; return update(); }
    nuevo.units = cs.map(code => ({ code, state: 'ok' }));
  } else if (type === 'cantidad') { nuevo.qty = Math.max(1, parseInt(f.get('qty'), 10) || 1); nuevo.units = undefined; }
  else if (type === 'espacio') nuevo.who = f.get('who');
  try { const foto = await reducirFoto(f.get('foto')); if (foto) nuevo.src = foto; } catch { /* sin foto */ }
  s.inv.extra = [...s.inv.extra, nuevo]; ui.invForm = false; ui.invDraft = null; ui.invErr = '';
  ir(href('articulo', nuevo.id)); persistirInv(`${name} quedó publicado: ya se puede reservar.`);
}
// ---------- equipos conectados: un accesorio que se usa con otros (el trípode con la cámara) ----------
// La conexión vale en los dos sentidos; se guarda en el artículo que la crea y se lee desde ambos.
export const conectados = it => { const ids = new Set(it.conectados || []); for (const o of st().items) if ((o.conectados || []).includes(it.id)) ids.add(o.id); ids.delete(it.id); return [...ids].map(item).filter(Boolean); };
export function conectadosView(it) {
  if (it.type === 'espacio') return '';
  const cs = conectados(it), ya = new Set([it.id, ...cs.map(c => c.id)]);
  return `<section class="dc"><header><h2>Se usa con</h2></header><div class="dc-b">
    <p class="small">Accesorios y equipos que van juntos: al reservar uno, se sugiere el otro.</p>
    ${cs.length ? `<ul class="conect">${cs.map(c => `<li><a href="${href('articulo', c.id)}">${esc(c.name)}</a><button class="x" data-adm="desconectar" data-id="${esc(it.id)}" data-otro="${esc(c.id)}" aria-label="Quitar la conexión con ${esc(c.name)}">×</button></li>`).join('')}</ul>` : ''}
    ${buscador({ nombre: `conectar:${it.id}`, etiqueta: 'Conectar con', placeholder: 'Escribe otro equipo o accesorio…', opciones: st().items.filter(o => !o.hidden && !ya.has(o.id) && o.type !== 'espacio').map(o => ({ v: o.id, t: o.name, d: o.area })) })}</div></section>`;
}
function conectar(id, otro, si) {
  const s = st(); s.inv ||= emptyInv(); s.inv.edits ||= {};
  const quita = (a, b) => { const e = s.inv.edits[a] ||= {}; e.conectados = (e.conectados ?? item(a).conectados ?? []).filter(x => x !== b); };
  if (si) { const e = s.inv.edits[id] ||= {}; e.conectados = [...new Set([...(e.conectados ?? item(id).conectados ?? []), otro])]; }
  else { quita(id, otro); quita(otro, id); }
  persistirInv(si ? `${item(id).name} queda conectado con ${item(otro).name}.` : 'Conexión quitada.');
}
document.addEventListener('bc-elegir', e => { if (X && e.detail.nombre.startsWith('conectar:')) { antes = X.foto(); conectar(e.detail.nombre.slice(9), e.detail.valor, true); } });

function cuentaNueva(f) {
  const email = nube.correo(f.get('email')), name = String(f.get('name') || '').trim(), role = f.get('role'), w0 = String(f.get('wa') || '').trim(), w = BA.whatsapp(w0) || w0;
  const clave = String(f.get('clave') || '');
  ui.acctErr = !/@(estud\.)?usfq\.edu\.ec$/.test(email) ? 'Usa el correo institucional de la USFQ.' : !name ? 'Escribe el nombre.' : X.isN() && clave.length < 6 ? 'Escribe una contraseña inicial de al menos 6 caracteres.'
    : st().users.some(u => u.id === email || u.email === email) ? 'Esa cuenta ya existe.' : role !== 'admin' && !BA.whatsapp(w0) ? (w0 ? 'Ese WhatsApp no parece un celular: escríbelo como 099 123 4567 o con el código del país, +593 99 123 4567.' : 'El WhatsApp es obligatorio para estudiantes y profesores: la bodega escribe ahí si falta algo de un préstamo.') : '';
  if (ui.acctErr) { ui.acctDraft = { email: String(f.get('email') || ''), name, role, wa: w, since: f.get('since') }; return update(); }
  ui.acctDraft = null;
  const c = { email, name, role, wa: w, state: 'activo', since: f.get('since'), stars: role === 'admin' ? null : 5, incidents: [], created: Date.now(), clave: { estado: 'pendiente', enviada: Date.now() } };
  ui.acctForm = false; ir(href('cuenta', email));
  if (X.isN()) { delete c.clave; return X.enNube(nube.crearAcceso(email, clave).then(() => nube.guardarCuenta(c)), () => toast(`Cuenta creada. ${name} ya entra con ${email} y la contraseña inicial que le diste.`)); }
  const nu = { id: email, ...c, demo: true }; st().users.push(nu); avisos.bienvenida(nu); save(); update(); toast(`Cuenta creada. ${name.split(' ')[0]} recibe un correo para crear su contraseña (míralo en Avisos); aquí verás cuando la cambie.`);
}

// Al escribir el correo o el nombre de una cuenta nueva, se buscan las que ya existen: no hace falta recorrer la lista
const normal = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
document.addEventListener('input', e => {
  const f = e.target.closest('form[data-adm-form="acct-new"]'); if (!f || !X || !['email', 'name'].includes(e.target.name)) return;
  const q = normal(e.target.value), out = f.querySelector('.acct-ya'); if (!out) return;
  if (q.length < 3) { out.innerHTML = ''; return; }
  // Cada parte de lo escrito (sin tildes, en cualquier orden; en un correo, las partes separadas por punto o @) basta
  // con que esté en el nombre o el correo: «ortega camila» y «camila.ortega@» encuentran a Camila Ortega
  const partes = q.split(/[\s.@_-]+/).filter(x => x.length >= 2 && !['usfq', 'edu', 'ec', 'estud'].includes(x));
  const ya = partes.length ? st().users.filter(u => { const t = normal(`${u.name} ${u.email}`); return partes.every(x => t.includes(x)); }).slice(0, 4) : [];
  out.innerHTML = ya.length ? `Ya ${ya.length === 1 ? 'existe una cuenta parecida' : 'existen cuentas parecidas'}: ${ya.map(u => `<a href="${href('cuenta', u.id)}">${esc(u.name)}</a> <small>${esc(u.email)}</small>`).join(' · ')}` : '';
});
// Lo elegido en un buscador del panel (buscador.js) entra como una acción más
document.addEventListener('bc-elegir', e => { if (X && e.detail.nombre === 'e-add') { antes = X.foto(); act('e-add', e.detail.valor, null); } });
// El campo de archivo habla español: el botón y el nombre del archivo elegido son nuestros
document.addEventListener('change', e => { if (e.target.matches('.archivo input[type=file]')) e.target.closest('.archivo').querySelector('.archivo-n').textContent = e.target.files?.[0]?.name || 'Ninguna elegida'; });
document.addEventListener('click', e => { const b = e.target.closest('[data-adm]'); if (b && X) { if (b.matches('a[href="#"]')) e.preventDefault(); antes = X.foto(); act(b.dataset.adm, b.dataset.id, b); } });
document.addEventListener('submit', e => { const f = e.target.closest('[data-adm-form]'); if (f && X) { e.preventDefault(); antes = X.foto(); form(f.dataset.admForm, f.dataset.id, new FormData(f), f); } });
document.addEventListener('change', e => {
  const t = e.target; if (!X) return;
  if (t.dataset?.admChange === 'ustate') { antes = X.foto(); return setUnit(t.dataset.id, t.dataset.code, t.value); }
  if (t.dataset?.admChange === 'newtype') { const f = t.closest('form'); f.querySelectorAll('[data-for]').forEach(l => { l.hidden = !l.dataset.for.split(' ').includes(t.value); });
    const c = f.querySelector('[name=cat]'); if (t.value === 'kit' && c?.querySelector('option[value=kits]')) c.value = 'kits'; return; }
  if (t.name?.startsWith('e-') && t.name !== 'e-add') editChange(t);
});
// Al abrir el formulario del artículo, solo se ven los campos que su tipo necesita
new MutationObserver(() => document.querySelectorAll('form[data-adm-form="inv-new"] select[name=type]').forEach(s => {
  s.closest('form').querySelectorAll('[data-for]').forEach(l => { l.hidden = !l.dataset.for.split(' ').includes(s.value); });
})).observe(document.documentElement, { childList: true, subtree: true });
