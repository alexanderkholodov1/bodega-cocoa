// Lo que hace el administrador además del panel del día: inventario, cuentas, avisos por correo, modificar una reserva
// entera, la ficha de un artículo con su calendario y la revisión de los kits al devolver.
// app.js le pasa lo que necesita con init(ctx) y le deja sus eventos (data-adm, data-adm-form, data-adm-change,
// data-adm-input). Funciona igual con la demo (localStorage) y con cuentas reales (nube.js): lo que se escribe pasa
// por applyRes, patchUser y persistirInv, que eligen el destino.
import { at, iso } from './data.js';

let X, esc, tag, stars, photo, squares, hm, day, dayLong, when, ago, user, item, usable, freeCount, overlaps, assignFn, wa, toast, update, save, nube, $, HOLDING, STATES, me;
const st = () => X.S();
export function init(ctx) {
  X = ctx;
  ({ esc, tag, stars, photo, squares, hm, day, dayLong, when, ago, user, item, usable, freeCount, overlaps, assign: assignFn, wa, toast, update, save, nube, $, HOLDING, STATES, me } = ctx);
}

const TIPOS = { unidades: 'Equipo con unidades', cantidad: 'Por cantidad', kit: 'Kit', espacio: 'Espacio' };
const TIPOS_C = { unidades: 'Equipo', cantidad: 'Cantidad', kit: 'Kit', espacio: 'Espacio' };
const ESTADO_UNIDAD = { ok: 'En servicio', mant: 'En mantenimiento', danada: 'Dañada' };
const INCIDENCIAS = { noretiro: ['No retirada', -0.5], vencida: ['Devolución vencida', -0.5], faltante: ['Accesorio faltante', -1], dano: ['Daño', -1.5] };
const ESTADO_CUENTA = { activo: 'Activa', bloqueado: 'Bloqueada', suspendido: 'Suspendida', baja: 'Archivada' };
const ROLES = { estudiante: 'Estudiante', profesor: 'Profesor', admin: 'Administrador' };
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const pad = n => String(n).padStart(2, '0');
const r1 = n => Math.round(n * 10) / 10;
const clamp = n => Math.max(1, Math.min(5, r1(n)));
const coma = n => String(n).replace('.', ',');

// El estado de pantalla de esta parte del panel (qué está abierto, qué filtro hay); no se guarda
const ui = { invCat: 'todo', invQ: '', invOpen: null, invForm: false, invErr: '', reasign: null,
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
  if (X.isN()) return X.enNube(nube.guardarInventario(s.inv), () => ok && toast(ok));
  save(); update(); if (ok) toast(ok);
}
const todosLosCodigos = () => new Set(st().items.flatMap(i => [...(i.units || []).map(u => u.code), ...(i.pcs || [])]).map(c => String(c).toUpperCase()));

export function inventoryView() {
  const s = st(), items = s.items, vis = items.filter(i => !i.hidden), hid = items.filter(i => i.hidden);
  const us = vis.flatMap(i => i.units || []);
  const kp = (n, t) => `<div class="kpi"><b>${n}</b><span>${t}</span></div>`;
  const cats = [{ id: 'todo', name: 'Todo' }, ...X.CAT.categorias];
  const list = vis.filter(i => (ui.invCat === 'todo' || i.cat === ui.invCat) && (!ui.invQ || `${i.name} ${i.area}`.toLowerCase().includes(ui.invQ.toLowerCase())));
  const re = ui.reasign;
  return `<div class="inv">
    <div class="kpis">${kp(vis.length, 'artículos')}${kp(us.filter(u => u.state === 'ok').length, 'unidades en servicio')}${kp(us.filter(u => u.state === 'mant').length, 'en mantenimiento')}${kp(us.filter(u => u.state === 'danada').length, 'dañadas')}</div>
    ${re ? reasignView(re) : ''}
    <div class="inv-bar"><label class="search">Buscar<input name="inv-q" data-adm-input="inv-q" value="${esc(ui.invQ)}" placeholder="Nombre o área" autocomplete="off"></label>
      <button class="btn" data-adm="inv-form" aria-expanded="${ui.invForm}">${ui.invForm ? 'Cerrar el formulario' : 'Agregar artículo'}</button></div>
    ${ui.invForm ? articleForm() : ''}
    <div class="chips" role="group" aria-label="Categorías">${cats.map(k => `<button class="chip" aria-pressed="${ui.invCat === k.id}" data-adm="inv-cat" data-id="${esc(k.id)}">${esc(k.name)}</button>`).join('')}</div>
    <ul class="rlist inv-list">${list.map(invRow).join('') || '<li class="empty-s">Nada coincide con esa búsqueda.</li>'}</ul>
    ${hid.length ? `<h3>Retirados del catálogo <span class="count">${hid.length}</span></h3><p class="small">No se pueden reservar, pero su historial se conserva. Publícalos de nuevo cuando quieras.</p>
      <ul class="rlist inv-list">${hid.map(i => `<li class="req"><div class="req-h static"><span class="code">${TIPOS_C[i.type]}</span><span><b>${esc(i.name)}</b><small>${esc(i.area)}</small></span><button class="btn-2 sm" data-adm="inv-show" data-id="${esc(i.id)}">Publicar de nuevo</button></div></li>`).join('')}</ul>` : ''}</div>`;
}

function invRow(it) {
  const open = ui.invOpen === it.id, us = it.units || [], bad = us.filter(u => u.state !== 'ok').length;
  const cnt = it.type === 'espacio' ? (it.pcs ? `${it.pcs.length} computadoras` : 'Un cupo por franja') : it.type === 'cantidad' ? `${it.qty} en total` : `${us.length - bad} en servicio de ${us.length}`;
  return `<li class="req inv-item${open ? ' open' : ''}"><button class="req-h" data-adm="inv-open" data-id="${esc(it.id)}" aria-expanded="${open}">
    <span class="code">${TIPOS_C[it.type] || it.type}</span><span><b>${esc(it.name)}</b><small>${esc(it.area)}${it.custom ? ' · agregado por la bodega' : ''}</small></span>
    <span class="small">${cnt}${bad ? ` · <b class="ustate">${bad} fuera de servicio</b>` : ''}</span></button>${open ? invBody(it) : ''}</li>`;
}

function invBody(it) {
  const us = it.units || [], cats = X.CAT.categorias;
  const dets = us.length ? `<div class="uedit-grid" role="group" aria-label="Unidades de ${esc(it.name)}">${us.map(u => `<label class="uedit u-${u.state}"><b class="code">${esc(u.code)}</b>
      <select data-adm-change="ustate" data-id="${esc(it.id)}" data-code="${esc(u.code)}" aria-label="Estado de ${esc(u.code)}">${Object.entries(ESTADO_UNIDAD).map(([k, v]) => `<option value="${k}" ${u.state === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`).join('')}</div>
    <form class="row-form" data-adm-form="unit-add" data-id="${esc(it.id)}"><label>Agregar una unidad<input name="code" placeholder="Código, por ejemplo ${esc(us.at(-1)?.code || 'FX3-05')}" autocomplete="off"></label><button class="btn-2">Agregar unidad</button></form>
    ${ui.invErr ? `<p class="err" role="alert">${ui.invErr}</p>` : ''}
    <p class="small">Una unidad en mantenimiento o dañada deja de contar como libre y nadie puede reservarla. Mantenimiento se quita a mano; si la marcas dañada o en mantenimiento y tenía reservas, te aviso para reasignarlas.</p>` : '';
  const qty = it.type === 'cantidad' ? `<div class="stepper"><button data-adm="qty" data-id="${esc(it.id)}" data-d="-1" aria-label="Uno menos" ${it.qty <= 0 ? 'disabled' : ''}>−</button><b>${it.qty}</b><button data-adm="qty" data-id="${esc(it.id)}" data-d="1" aria-label="Uno más">+</button><span>en total</span></div>` : '';
  return `<div class="req-b inv-b">
    <form class="inv-edit" data-adm-form="inv-edit" data-id="${esc(it.id)}">
      <label>Nombre<input name="name" value="${esc(it.name)}" required></label>
      <label>Área<input name="area" value="${esc(it.area)}"></label>
      ${it.type !== 'espacio' ? `<label>Categoría<select name="cat">${cats.filter(c => c.id !== 'espacios').map(c => `<option value="${esc(c.id)}" ${it.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>` : `<label>Quién lo reserva<select name="who"><option value="todos" ${it.who !== 'profesores' ? 'selected' : ''}>Estudiantes y profesores</option><option value="profesores" ${it.who === 'profesores' ? 'selected' : ''}>Solo profesores</option></select></label>`}
      <label class="wide-f">Descripción<textarea name="desc" rows="2">${esc(it.desc || '')}</textarea></label>
      ${it.type === 'kit' || it.type === 'unidades' ? `<label class="wide-f">${it.type === 'kit' ? 'Lista del kit' : 'Qué incluye'} <small>una línea por accesorio; se revisa al devolver</small><textarea name="includes" rows="3">${esc((it.includes || []).join('\n'))}</textarea></label>` : ''}
      <div class="row wide-f"><button class="btn">Guardar cambios</button><button type="button" class="btn-2" data-adm="inv-hide" data-id="${esc(it.id)}">Retirar del catálogo</button></div></form>
    ${qty}${dets}</div>`;
}

function articleForm() {
  const cats = X.CAT.categorias.filter(c => c.id !== 'espacios');
  const f = ui.invDraft || {};
  return `<form class="card-form" data-adm-form="inv-new" novalidate aria-label="Agregar un artículo">
    <h3>Artículo nuevo</h3>
    <label>Nombre<input name="name" value="${esc(f.name || '')}" required placeholder="Sony FX6"></label>
    <label>Tipo<select name="type" data-adm-change="newtype">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${f.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>Categoría<select name="cat">${cats.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
    <label>Área <small>cine, audio, fotografía…</small><input name="area" value="${esc(f.area || '')}" placeholder="Cine"></label>
    <label class="wide-f">Descripción <small>opcional</small><textarea name="desc" rows="2">${esc(f.desc || '')}</textarea></label>
    <label class="wide-f" data-for="unidades kit">Códigos de las unidades <small>uno por línea, o un prefijo y cuántas: «FX6 ×3» crea FX6-01, FX6-02 y FX6-03</small><textarea name="codes" rows="3" placeholder="FX6 ×3">${esc(f.codes || '')}</textarea></label>
    <label data-for="cantidad">Cantidad<input name="qty" type="number" min="1" value="${esc(f.qty || '5')}"></label>
    <label class="wide-f" data-for="kit unidades">Lista de accesorios <small>una línea cada uno; se revisa al devolver</small><textarea name="includes" rows="3">${esc(f.includes || '')}</textarea></label>
    <label data-for="espacio">Quién lo reserva<select name="who"><option value="todos">Estudiantes y profesores</option><option value="profesores">Solo profesores</option></select></label>
    <label class="wide-f">Foto <small>opcional; se reduce sola</small><input name="foto" type="file" accept="image/*"></label>
    ${ui.invErr ? `<p class="err wide-f" role="alert">${ui.invErr}</p>` : ''}
    <div class="row wide-f"><button class="btn">Guardar y publicar</button><button type="button" class="btn-2" data-adm="inv-form">Cancelar</button></div>
    <p class="small wide-f">Queda disponible para reservar en cuanto lo guardas.</p></form>`;
}

// Reservas futuras que usaban una unidad que salió de servicio (regla 9): la bodega decide si reasignar
function reasignView(re) {
  return `<div class="aviso warnbar" role="alert"><p><b>${esc(re.code)} salió de servicio</b> y estaba en ${re.res.length} ${re.res.length === 1 ? 'reserva' : 'reservas'}:</p>
    <ul>${re.res.map(x => `<li><span class="code">${esc(x.rcode)}</span> · ${esc(x.who)} · ${esc(x.state)}${x.nota ? ` · <em>${esc(x.nota)}</em>` : ''}</li>`).join('')}</ul>
    <div class="row">${re.res.some(x => x.puede) ? `<button class="btn" data-adm="reasignar">Reasignar a otra unidad libre</button>` : ''}<button class="btn-2" data-adm="reasign-no">Entendido</button></div></div>`;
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
  return { meses, sem: Math.max(1, Math.ceil(meses / 6)), texto: [a ? `${a} ${a === 1 ? 'año' : 'años'}` : '', m ? `${m} ${m === 1 ? 'mes' : 'meses'}` : ''].filter(Boolean).join(' y ') || 'menos de un mes', desde: `${MESES[d.getMonth()]} de ${d.getFullYear()}` };
}
// Regla 34: solo un consejo. Nunca da de baja, archiva ni bloquea a nadie
export function sugerencia(u) {
  if (u.role !== 'estudiante' || u.state === 'baja') return null;
  if (u.keepEgreso && Date.now() - new Date(`${u.keepEgreso}T12:00`).getTime() < 182 * 864e5) return null; // «Sigue estudiando»: se calla un semestre
  const t = tiempo(u);
  return t.sem > 8 ? `Lleva ${t.sem} semestres en el sistema (ingresó en ${t.desde}) y una carrera dura 8. Puede haberse graduado; si sigue estudiando, mantén su cuenta.` : null;
}
const admins = () => st().users.filter(u => u.role === 'admin' && u.state === 'activo');
const semestres = () => { const n = new Date(), out = []; for (let y = n.getFullYear(); out.length < 12; y--) for (const [mes, nombre] of [[8, 'agosto'], [1, 'enero']]) { const d = new Date(y, mes - 1, 15); if (d <= n) out.push([iso(d), `${y}-${mes === 1 ? 1 : 2} · ${nombre} de ${y}`]); } return out; };

function patchUser(u, patch, ok) {
  if (X.isN()) return X.enNube(nube.guardarCuenta({ email: u.id, ...patch }), () => ok && toast(ok));
  Object.assign(u, patch); save(); update(); if (ok) toast(ok);
}

export function accountsView() {
  const s = st(), us = [...s.users].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const sug = us.filter(u => sugerencia(u)), restr = us.filter(u => ['bloqueado', 'suspendido'].includes(u.state)), arch = us.filter(u => u.state === 'baja');
  const kp = (n, t) => `<div class="kpi"><b>${n}</b><span>${t}</span></div>`;
  const filtros = [['todas', 'Todas', us.length], ['sugerencias', 'Sugerencia de egreso', sug.length], ['restringidas', 'Bloqueadas o suspendidas', restr.length], ['archivadas', 'Archivadas', arch.length]];
  const vis = us.filter(u => (ui.acctF === 'todas' ? u.state !== 'baja' : ui.acctF === 'sugerencias' ? sugerencia(u) : ui.acctF === 'restringidas' ? ['bloqueado', 'suspendido'].includes(u.state) : u.state === 'baja')
    && (!ui.acctQ || `${u.name} ${u.email}`.toLowerCase().includes(ui.acctQ.toLowerCase())));
  return `<div class="accts2">
    <div class="kpis">${kp(us.filter(u => u.state === 'activo').length, 'cuentas activas')}${kp(sug.length, 'con sugerencia de egreso')}${kp(restr.length, 'bloqueadas o suspendidas')}${kp(arch.length, 'archivadas')}</div>
    <div class="inv-bar"><label class="search">Buscar<input name="acct-q" data-adm-input="acct-q" value="${esc(ui.acctQ)}" placeholder="Nombre o correo" autocomplete="off"></label>
      <button class="btn" data-adm="acct-form" aria-expanded="${ui.acctForm}">${ui.acctForm ? 'Cerrar el formulario' : 'Dar de alta una cuenta'}</button></div>
    ${ui.acctForm ? accountForm() : ''}
    <div class="chips" role="group" aria-label="Filtrar cuentas">${filtros.map(([k, t, n]) => `<button class="chip" aria-pressed="${ui.acctF === k}" data-adm="acct-f" data-id="${k}">${t} <span class="code">${n}</span></button>`).join('')}</div>
    <ul class="rlist inv-list">${vis.map(acctRow).join('') || '<li class="empty-s">Ninguna cuenta en este filtro.</li>'}</ul>
    <p class="small">Cada semestre entran unos 45 estudiantes y se quedan unos 4 años. El sistema solo aconseja: dar de baja o archivar es siempre una decisión tuya, y se deshace con «Restaurar». Archivar conserva el historial.</p></div>`;
}

function accountForm() {
  const f = ui.acctDraft || {};
  return `<form class="card-form" data-adm-form="acct-new" novalidate aria-label="Dar de alta una cuenta"><h3>Cuenta nueva</h3>
    <label>Correo institucional<input name="email" type="email" required value="${esc(f.email || '')}" placeholder="nombre@estud.usfq.edu.ec"></label>
    <label>Nombre<input name="name" required value="${esc(f.name || '')}"></label>
    <label>Rol<select name="role">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${f.role === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>WhatsApp <small>obligatorio para estudiantes y profesores</small><input name="wa" type="tel" value="${esc(f.wa || '')}" placeholder="+593 99 000 0000"></label>
    <label>Semestre de ingreso<select name="since">${semestres().map(([v, t], i) => `<option value="${v}" ${(f.since ? f.since === v : i === 0) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    ${ui.acctErr ? `<p class="err wide-f" role="alert">${ui.acctErr}</p>` : ''}
    <div class="row wide-f"><button class="btn">Crear cuenta</button><button type="button" class="btn-2" data-adm="acct-form">Cancelar</button></div>
    <p class="small wide-f">${X.isN() ? 'La persona entra con «Primera vez: activar mi cuenta»: crea su contraseña y verifica su correo.' : 'En la demo la cuenta se crea aquí mismo. Con cuentas reales, la persona la activa con su correo y su contraseña.'}</p></form>`;
}

function acctRow(u) {
  const open = ui.acctOpen === u.id, t = tiempo(u), sg = sugerencia(u), yo = u.id === me().id;
  return `<li class="req acct-item${open ? ' open' : ''}"><button class="req-h" data-adm="acct-open" data-id="${esc(u.id)}" aria-expanded="${open}">
    <span class="code">${ROLES[u.role] || esc(u.role)}</span><span><b>${esc(u.name)}</b><small>${esc(u.email)} · lleva ${t.texto}</small></span>
    <span class="small acct-r">${u.state !== 'activo' ? `<b class="ustate ${u.state}">${ESTADO_CUENTA[u.state] || u.state}</b>` : ''}${sg ? ' <b class="egreso">Posible egreso</b>' : ''}${u.stars != null ? ' ' + stars(u.stars) : ''}</span></button>
    ${open ? acctBody(u, t, sg, yo) : ''}</li>`;
}
function acctBody(u, t, sg, yo) {
  const incs = u.incidents || [], bad = u.state !== 'activo';
  return `<div class="req-b">
    ${sg ? `<div class="aviso egreso-box" role="note"><p><b>Posible egreso.</b> ${esc(sg)}</p><p class="small">Es solo un consejo: nada cambia hasta que tú decidas.</p>
      <div class="row"><button class="btn" data-adm="acct-archive" data-id="${esc(u.id)}">${ui.confirmar === u.id ? 'Confirmar: archivar la cuenta' : 'Archivar la cuenta'}</button><button class="btn-2" data-adm="acct-keep" data-id="${esc(u.id)}">Sigue estudiando</button></div></div>` : ''}
    <dl class="acct-dl"><div><dt>Ingreso</dt><dd>${t.desde}</dd></div><div><dt>Tiempo en el sistema</dt><dd>${t.texto} · ${t.sem}.º semestre</dd></div>
      <div><dt>Estado</dt><dd>${ESTADO_CUENTA[u.state] || u.state}${u.state === 'suspendido' && u.suspension ? `: ${esc(u.suspension)}` : ''}</dd></div>
      ${u.wa ? `<div><dt>WhatsApp</dt><dd><a class="wa" href="${wa(u)}" target="_blank" rel="noopener">${esc(u.wa)}</a></dd></div>` : ''}</dl>
    ${u.stars != null ? `<div class="who-card"><div><b>Puntaje</b><small>Solo lo ven los administradores. Empieza en 5.</small></div>${stars(u.stars)}</div>` : ''}
    ${incs.length ? `<ul class="inc">${incs.map(i => `<li>${esc(i.text)} <span class="code">${coma(i.delta)}</span></li>`).join('')}</ul>` : '<p class="small">Sin incidencias.</p>'}
    ${yo ? '<p class="small">Es tu cuenta: otro administrador puede cambiarle el estado.</p>' : `
    ${u.role !== 'admin' && u.state !== 'baja' ? `<form class="row-form" data-adm-form="inc-add" data-id="${esc(u.id)}"><label>Registrar una incidencia<select name="type">${Object.entries(INCIDENCIAS).map(([k, [n, d]]) => `<option value="${k}">${n} (${coma(d)})</option>`).join('')}</select></label>
      <label>Detalle <small>opcional</small><input name="text" placeholder="Qué pasó"></label><button class="btn-2">Registrar</button></form>` : ''}
    ${u.state === 'baja' ? `<div class="row"><button class="btn" data-adm="acct-restore" data-id="${esc(u.id)}">Restaurar la cuenta</button></div>` : `
    <div class="row">${bad ? `<button class="btn" data-adm="acct-react" data-id="${esc(u.id)}">Reactivar</button>` : ''}
      ${u.state !== 'bloqueado' ? `<button class="btn-2" data-adm="acct-block" data-id="${esc(u.id)}">Bloquear</button>` : ''}
      <button class="btn-2" data-adm="acct-archive" data-id="${esc(u.id)}">${ui.confirmar === u.id ? 'Confirmar: dar de baja' : 'Dar de baja (archivar)'}</button></div>
    ${u.state !== 'suspendido' ? `<form class="row-form" data-adm-form="acct-susp" data-id="${esc(u.id)}"><label>Suspender hasta que un administrador la quite<input name="motivo" placeholder="Motivo: lo ve la persona al entrar"></label><button class="btn-2">Suspender</button></form>` : ''}`}`}
    ${ui.acctErr && ui.acctOpen === u.id ? `<p class="err" role="alert">${ui.acctErr}</p>` : ''}</div>`;
}

function puedeQuitarAdmin(u) {
  if (u.role === 'admin' && u.state === 'activo' && admins().length <= 2) { ui.acctErr = 'Siempre debe haber al menos dos administradores activos: no se puede desactivar a otro.'; update(); return false; }
  return true;
}

// ---------- avisos por correo (reglas 26 a 29): en la demo se ven aquí, tal como los recibiría cada persona ----------
const ADMINS = 'Administradores de la bodega';
const quien = u => `${u.name} <${u.email}>`;
export function mail(tipo, para, asunto, cuerpo) {
  const s = st(); s.outbox ||= [];
  s.outbox.unshift({ id: `m${Date.now()}${Math.floor(Math.random() * 1e3)}`, t: Date.now(), tipo, para: [].concat(para), asunto, cuerpo });
  if (s.outbox.length > 80) s.outbox.length = 80;
}
const items = r => [...r.lines.map(l => `${item(l.itemId).name}${l.qty > 1 ? ` × ${l.qty}` : ''}`), ...r.spaces.map(sp => item(sp.itemId).name)].join(', ');
export const avisos = {
  nueva(r) { const u = user(r.userId); mail('nueva', ADMINS, `Nueva reserva ${r.code} de ${u.name}`, `${u.name} pidió ${items(r)}.\nRetiro ${when(r.from)} · devolución ${when(r.to)}.\nMotivo: ${r.motivo}\n\nEntra al panel del día para aprobarla o rechazarla.`); },
  aprobada(r) { const u = user(r.userId); mail('aprobada', quien(u), `Tu reserva ${r.code} fue aprobada`, `Hola ${u.name.split(' ')[0]}: la bodega aprobó tu reserva.\nRetiras ${when(r.from)} y devuelves ${when(r.to)}.\n${r.lines.filter(l => l.units.length).map(l => `${item(l.itemId).name}: ${l.units.join(', ')}`).join('\n')}\n\nTu comprobante va adjunto: preséntalo al retirar. Aprobó ${r.approvedBy || 'la bodega'}.`); },
  rechazada(r) { const u = user(r.userId); mail('rechazada', quien(u), `Tu reserva ${r.code} no fue aprobada`, `Hola ${u.name.split(' ')[0]}: la bodega no pudo aprobar tu reserva.\nMotivo: ${r.rejectReason || ''}\n\nPuedes pedir otra con otras fechas o con otro equipo.`); },
  modificada(r, cambios) { const u = user(r.userId); mail('modificada', quien(u), `La bodega modificó tu reserva ${r.code}`, `Hola ${u.name.split(' ')[0]}: la bodega cambió tu reserva.\n${cambios.map(c => `· ${c}`).join('\n')}\n\nAhora: ${items(r)}. Retiras ${when(r.from)} y devuelves ${when(r.to)}.`); },
  vencida(r) { const u = user(r.userId); mail('vencida', [quien(u), ADMINS], `La reserva ${r.code} está vencida`, `${u.name} no devolvió ${items(r)} a las ${hm(r.to)}.\nSu cuenta queda bloqueada hasta que devuelva; no puede hacer reservas nuevas.`); },
  recordatorioRetiro(r) { const u = user(r.userId); mail('recordatorio', quien(u), `Mañana retiras tu reserva ${r.code}`, `Hola ${u.name.split(' ')[0]}: mañana ${hm(r.from)} retiras ${items(r)}.\nLa bodega atiende de 08:30 a 17:20. Trae tu comprobante.`); },
  recordatorioDevolucion(r) { const u = user(r.userId); mail('recordatorio', quien(u), `En 2 horas vence la devolución de ${r.code}`, `Hola ${u.name.split(' ')[0]}: devuelves ${items(r)} hoy a las ${hm(r.to)}. Pasada la tolerancia de 15 minutos, la reserva se marca vencida y tu cuenta se bloquea.`); },
};
const TIPO_MAIL = { nueva: 'Nueva reserva', aprobada: 'Aprobada', rechazada: 'Rechazada', modificada: 'Modificada', vencida: 'Vencida', recordatorio: 'Recordatorio', faltante: 'Faltante' };

export function avisosView(propios) {
  const s = st(), yo = me(), box = (s.outbox || []).filter(m => !propios || m.para.some(p => p.includes(`<${yo.email}>`)));
  return `<div class="mails">
    <p class="aviso">${X.isN() ? 'Con cuentas reales, estos avisos todavía no salen solos: enviarlos desde el servidor necesita un plan de Firebase de pago. Aquí ves lo que cada persona recibiría.'
      : 'Es una demostración: los correos no salen de verdad. Aquí ves exactamente lo que recibiría cada persona cuando pase algo.'}</p>
    ${!propios && !X.isN() ? `<div class="row"><button class="btn-2" data-adm="sim-recordar">Simular: recordatorios del día</button><button class="btn-2" data-adm="sim-vence">Simular: una devolución vence</button></div>` : ''}
    <ul class="rlist">${box.map(m => { const op = ui.mailOpen === m.id;
      return `<li class="req mail${op ? ' open' : ''}"><button class="req-h" data-adm="mail-open" data-id="${m.id}" aria-expanded="${op}"><span class="code">${TIPO_MAIL[m.tipo] || m.tipo}</span><span><b>${esc(m.asunto)}</b><small>Para: ${esc(m.para.join(', '))}</small></span><span class="small">${ago(m.t)}</span></button>
        ${op ? `<div class="req-b"><pre class="mail-body">${esc(m.cuerpo)}</pre></div>` : ''}</li>`; }).join('') || '<li class="empty-s">Todavía no se envió ningún aviso. Aparecen aquí cuando llega una reserva o la bodega decide algo.</li>'}</ul></div>`;
}
function simRecordar() {
  const s = st(), n = [];
  for (const r of s.res) {
    if (r.state === 'aprobada' && day(r.from) === 'mañana' && !r.recRet) { avisos.recordatorioRetiro(r); r.recRet = true; n.push(r); }
    if (r.state === 'curso' && !r.recDev && r.to - Date.now() < 8 * 36e5 && r.to > Date.now()) { avisos.recordatorioDevolucion(r); r.recDev = true; n.push(r); }
  }
  save(); update(); toast(n.length ? `${n.length} ${n.length === 1 ? 'recordatorio enviado' : 'recordatorios enviados'}: míralos arriba.` : 'No hay nada que recordar ahora: ya se enviaron o no hay retiros mañana ni devoluciones hoy.');
}
function simVence() {
  const s = st(), r = s.res.find(x => x.state === 'curso');
  if (!r) return toast('No hay ninguna reserva en curso que pueda vencer.');
  const u = user(r.userId);
  r.state = 'vencida'; r.history = [...(r.history || []), { t: Date.now(), text: 'Vencida: pasó la tolerancia de 15 min' }];
  u.incidents = [...(u.incidents || []), { d: 0, type: 'vencida', text: `Devolución vencida (${r.code})`, delta: -0.5 }];
  if (u.stars != null) u.stars = clamp(u.stars - 0.5);
  if (u.state === 'activo') u.state = 'bloqueado';
  avisos.vencida(r); save(); update(); toast(`${r.code} venció: la cuenta de ${u.name} queda bloqueada hasta que devuelva, y ${u.name.split(' ')[0]} y los administradores reciben un correo.`);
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
        <small>${free} libres en esas fechas</small><button class="x" data-adm="e-rm" data-i="${i}" aria-label="Quitar ${esc(it.name)}">×</button>
        ${aprobada && it.units ? `<div class="unit-pick">${l.units.map((c, j) => `<label>Unidad ${j + 1}<select name="e-unit" data-i="${i}" data-j="${j}">${[c, ...libresPara(r, l, e).map(u => u.code).filter(x => x !== c)].map(x => `<option ${x === c ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`).join('')}</div>` : ''}</li>`; }).join('')}
      ${e.spaces.map((sp, i) => `<li><span>${esc(item(sp.itemId).name)}${sp.pcs?.length ? ` <small>${sp.pcs.join(' ')}</small>` : ''}</span><span></span><small>espacio</small><button class="x" data-adm="e-rms" data-i="${i}" aria-label="Quitar ${esc(item(sp.itemId).name)}">×</button></li>`).join('')}</ul>
    ${otros.length ? `<div class="row-form"><label>Añadir un artículo<select name="e-add"><option value="">Elige…</option>${otros.map(i => `<option value="${esc(i.id)}">${esc(i.name)}</option>`).join('')}</select></label><button class="btn-2" data-adm="e-add">Añadir</button></div>` : ''}
    ${e.err ? `<p class="err" role="alert">${e.err}</p>` : ''}
    <div class="row"><button class="btn" data-adm="e-save">Guardar cambios</button><button class="btn-2" data-adm="e-cancel">Descartar</button></div>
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
  const wk = d => { const g = new Date(d).getDay(); return g !== 0 && g !== 6; };
  if (e.to <= e.from) e.err = 'La devolución debe ser después del retiro.';
  else if ((e.from !== r.from && !wk(e.from)) || (e.to !== r.to && !wk(e.to) && !e.lines.every(l => item(l.itemId).anyReturn))) e.err = 'La bodega atiende retiros y devoluciones de lunes a viernes, de 08:30 a 17:20.';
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
  const patch = { from: e.from, to: e.to, lines: e.lines.map(l => ({ itemId: l.itemId, qty: l.qty, units: l.units })), spaces: e.spaces, modified: true };
  ui.edit = null;
  const nota = `Modificada por ${me().name}`;
  if (X.isN()) return X.enNube(applyRes(r, patch, nota), () => toast('Guardado. La persona ve los cambios en Mis reservas.'));
  applyRes(r, patch, nota); avisos.modificada(r, cambios.length ? cambios : ['Se revisó la reserva']); save(); update();
  toast(`Guardado. ${user(r.userId).name.split(' ')[0]} recibe un correo con lo que cambió (míralo en Avisos).`);
}
function applyRes(r, patch, text) {
  const history = [...(r.history || []), { t: Date.now(), text }];
  if (X.isN()) return nube.cambiar(r.id, () => ({ ...patch, history }), { item });
  Object.assign(r, patch, { history }); return Promise.resolve(r);
}

// ---------- devolver: la lista del kit se revisa antes de cerrar (H4.3) y el puntaje se actualiza (regla 32) ----------
export function devolver(id) {
  const r = st().res.find(x => x.id === id); if (!r) return;
  const kits = r.lines.map(l => ({ l, it: item(l.itemId) })).filter(k => k.it.type === 'kit' && k.it.includes?.length);
  if (!kits.length) return cerrarDevolucion(r, []);
  dlg(`<h3>Revisa lo que vuelve · <span class="code">${esc(r.code)}</span></h3><p class="small">Marca lo que la persona devolvió. Lo que quede sin marcar se anota como faltante: baja 1 estrella su puntaje.</p>
    <form data-adm-form="checklist" data-id="${esc(r.id)}">${kits.map(({ l, it }) => `<fieldset><legend>${esc(it.name)}${l.units.length ? ` · <span class="code">${esc(l.units.join(', '))}</span>` : ''}</legend>
      ${it.includes.map((x, j) => `<label class="chk"><input type="checkbox" name="chk" value="${esc(`${it.name}: ${x}`)}" checked><span>${esc(x)}</span></label>`).join('')}</fieldset>`).join('')}
      <div class="row"><button class="btn">Registrar devolución</button><button type="button" class="btn-2" data-act="close">Cancelar</button></div></form>`);
}
function cerrarDevolucion(r, falt) {
  const u = user(r.userId), eraVencida = r.state === 'vencida';
  let puntaje = u.stars; const incs = [...(u.incidents || [])], patchU = {};
  if (falt.length) { incs.push({ d: 0, type: 'faltante', text: `Faltó: ${falt.join('; ')} (${r.code})`, delta: -1 }); if (puntaje != null) puntaje = clamp(puntaje - 1); }
  else if (!eraVencida && puntaje != null) puntaje = clamp(Math.min(5, puntaje + 0.1));
  if (puntaje != null) patchU.stars = puntaje; patchU.incidents = incs;
  const otra = st().res.some(x => x.userId === u.id && x.id !== r.id && x.state === 'vencida');
  const desbloquea = u.state === 'bloqueado' && !otra; if (desbloquea) patchU.state = 'activo';
  const texto = `Devuelta${falt.length ? ` con faltantes: ${falt.join('; ')}` : ''}`;
  const msg = `Devolución registrada.${desbloquea ? ` La cuenta de ${u.name} queda desbloqueada.` : ''}${falt.length ? ` Se anotó el faltante: baja 1 estrella.` : ''}`;
  if (falt.length) mail('faltante', quien(u), `Faltó algo al devolver ${r.code}`, `Hola ${u.name.split(' ')[0]}: al revisar lo que devolviste faltó:\n${falt.map(f => `· ${f}`).join('\n')}\nHabla con la bodega para resolverlo.`);
  const d = $('#modal'); if (d?.open) d.close();
  if (X.isN()) return X.enNube(Promise.all([applyRes(r, { state: 'devuelta' }, texto), nube.guardarCuenta({ email: u.id, ...patchU })]), () => toast(msg));
  applyRes(r, { state: 'devuelta' }, texto); Object.assign(u, patchU); save(); update(); toast(msg);
}

// ---------- ficha del artículo con calendario de disponibilidad (§3.4) ----------
function dlg(html) { const d = $('#modal'); d.innerHTML = `<div class="modal-in">${html}</div>`; d.showModal(); }
export function ficha(id) {
  const it = item(id), now = Date.now(), esEsp = it.type === 'espacio';
  const total = esEsp ? null : usable(it), dias = [];
  for (let off = 0; dias.length < 20 && off < 40; off++) { const d = new Date(at(off, '12:00')); if (d.getDay() !== 0 && d.getDay() !== 6) dias.push({ off, d }); }
  const celdas = dias.map(({ off, d }) => {
    const from = at(off, '08:30'), to = at(off, '17:20'), pasada = from < now + 2 * 36e5;
    let libre, lleno, txt;
    if (esEsp && !it.pcs) { lleno = X.spaceTaken(it, from, to); libre = !lleno; txt = lleno ? 'Ocupado' : 'Libre'; }
    else if (esEsp) { const ocup = X.pcsTaken(it, from, to).size, n = it.pcs.length - ocup; libre = n === it.pcs.length; lleno = n === 0; txt = `${n} de ${it.pcs.length}`; }
    else { const f = freeCount(it, from, to); libre = f === total; lleno = f === 0; txt = lleno ? 'Sin unidades' : `${f} de ${total}`; }
    return `<button class="cal-day ${lleno ? 'full' : libre ? 'free' : 'some'}" data-adm="cal-day" data-id="${esc(id)}" data-off="${off}" ${pasada || lleno ? 'disabled' : ''} aria-label="${day(from)} ${d.getDate()}: ${txt}">
      <small>${['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}</small><b>${txt}</b></button>`;
  });
  const lead = (dias[0].d.getDay() + 6) % 7; // lunes = 0
  dlg(`<div class="ficha"><div class="ficha-top">${photo(it)}<div><h3>${esc(it.name)}</h3><p class="small">${esc(it.area)} · ${TIPOS[it.type] || ''}${esEsp ? ` · ${it.who === 'profesores' ? 'solo profesores' : 'estudiantes y profesores'}` : ''}</p>
      ${it.desc ? `<p>${esc(it.desc)}</p>` : ''}${it.includes?.length ? `<p class="small"><b>Incluye:</b> ${it.includes.map(esc).join(' · ')}</p>` : ''}
      ${!esEsp ? `<p class="avail">${squares(freeCount(it, X.S().cart.from, X.S().cart.to), total)}<span>${freeCount(it, X.S().cart.from, X.S().cart.to)} de ${total} libres para las fechas de tu reserva</span></p>` : ''}</div></div>
    <h4>Disponibilidad de los próximos días</h4><p class="small">Cada día cuenta el horario de la bodega, de 08:30 a 17:20. Toca un día para reservar ese día.</p>
    <div class="cal" role="group" aria-label="Calendario de ${esc(it.name)}">${'<span></span>'.repeat(lead)}${celdas.join('')}</div>
    <small class="legend"><i class="c-free"></i>todo libre <i class="c-some"></i>quedan algunas <i class="c-full"></i>sin cupo</small>
    <div class="row noprint"><button class="btn-2" data-act="close">Cerrar</button></div></div>`);
}
function elegirDia(id, off) {
  const s = st(), c = s.cart; c.from = at(+off, '09:00'); c.to = at(+off, '17:00');
  if (!c.lines.some(l => l.itemId === id)) { const it = item(id); c.lines.push(it.type === 'espacio' ? { itemId: id, qty: 1, pcs: [] } : { itemId: id, qty: 1 }); }
  s.page = 'catalogo'; const d = $('#modal'); d.open && d.close();
  save(); update('big'); toast(`Elegiste ${day(c.from)}, de 09:00 a 17:00, con ${item(id).name} en tu reserva. Cambia las horas arriba si hace falta.`);
}

// ---------- eventos ----------
function act(a, id, b) {
  const s = st();
  switch (a) {
    // inventario
    case 'inv-form': ui.invForm = !ui.invForm; ui.invErr = ''; ui.invDraft = null; return update();
    case 'inv-cat': ui.invCat = id; return update();
    case 'inv-open': ui.invOpen = ui.invOpen === id ? null : id; ui.invErr = ''; return update();
    case 'inv-hide': { s.inv.hidden = [...new Set([...(s.inv.hidden || []), id])]; ui.invOpen = null; return persistirInv(`${item(id).name} salió del catálogo. Su historial se conserva y puedes publicarlo de nuevo.`); }
    case 'inv-show': { s.inv.hidden = (s.inv.hidden || []).filter(x => x !== id); return persistirInv(`${item(id).name} se publicó de nuevo.`); }
    case 'qty': { const q = Math.max(0, item(id).qty + (+b.dataset.d)); s.inv.qty = { ...s.inv.qty, [id]: q }; return persistirInv(); }
    case 'reasign-no': ui.reasign = null; return update();
    case 'reasignar': return reasignar();
    // cuentas
    case 'acct-form': ui.acctForm = !ui.acctForm; ui.acctErr = ''; ui.acctDraft = null; return update();
    case 'acct-f': ui.acctF = id; return update();
    case 'acct-open': ui.acctOpen = ui.acctOpen === id ? null : id; ui.acctErr = ''; ui.confirmar = null; return update();
    case 'acct-keep': ui.acctErr = ''; return patchUser(user(id), { keepEgreso: iso(new Date()) }, `La cuenta de ${user(id).name} sigue activa: no se le vuelve a sugerir hasta el próximo semestre.`);
    case 'acct-archive': { const u = user(id); ui.acctErr = ''; if (!puedeQuitarAdmin(u)) return;
      if (ui.confirmar !== id) { ui.confirmar = id; return update(); } ui.confirmar = null; return patchUser(u, { state: 'baja' }, `La cuenta de ${u.name} quedó archivada: ya no puede entrar y su historial se conserva. Puedes restaurarla.`); }
    case 'acct-restore': { const u = user(id); return patchUser(u, { state: 'activo', keepEgreso: iso(new Date()) }, `La cuenta de ${u.name} volvió a estar activa.`); }
    case 'acct-react': { const u = user(id); return patchUser(u, { state: 'activo', suspension: '' }, `La cuenta de ${u.name} está activa otra vez.`); }
    case 'acct-block': { const u = user(id); ui.acctErr = ''; if (!puedeQuitarAdmin(u)) return; return patchUser(u, { state: 'bloqueado' }, `La cuenta de ${u.name} está bloqueada: no puede reservar hasta que la reactives.`); }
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
    case 'e-add': { const v = $('[name=e-add]')?.value; if (!v) return; const e = ui.edit, r = s.res.find(x => x.id === e.id), l = { itemId: v, qty: 1, units: [] }; ajustarUnidades(r, l, e); e.lines.push(l); e.err = ''; return update(); }
    // ficha
    case 'ficha': return ficha(id);
    case 'cal-day': return elegirDia(id, b.dataset.off);
  }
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
  ui.reasign = null; save(); update(); toast(`Reasignado. ${hechos.join(' · ')}`);
}

function setUnit(id, code, v) {
  const s = st(); s.inv ||= emptyInv(); s.inv.ustate = { ...s.inv.ustate, [code]: v };
  const antes = afectadas(code);
  persistirInv();
  if (v !== 'ok' && antes.length) {
    ui.reasign = { code, res: antes.map(r => ({ id: r.id, rcode: r.code, who: user(r.userId).name, state: STATES[r.state][0],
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
    case 'inc-add': { const u = user(id), [nombre, delta] = INCIDENCIAS[f.get('type')], texto = String(f.get('text') || '').trim();
      const patch = { incidents: [...(u.incidents || []), { d: 0, type: f.get('type'), text: texto ? `${nombre}: ${texto}` : nombre, delta }] };
      if (u.stars != null) patch.stars = clamp(u.stars + delta);
      return patchUser(u, patch, `Incidencia registrada: ${nombre} (${coma(delta)}). Puntaje de ${u.name.split(' ')[0]}: ${coma(patch.stars)}.`); }
    case 'acct-susp': { const u = user(id), motivo = String(f.get('motivo') || '').trim(); ui.acctErr = '';
      if (!puedeQuitarAdmin(u)) return;
      if (!motivo) { ui.acctErr = 'Escribe el motivo: la persona lo ve al entrar.'; ui.acctOpen = id; return update(); }
      return patchUser(u, { state: 'suspendido', suspension: motivo }, `La cuenta de ${u.name} quedó suspendida hasta que la reactives.`); }
    case 'checklist': { const r = st().res.find(x => x.id === id), marcados = new Set(f.getAll('chk'));
      const todos = $('#modal').querySelectorAll('input[name=chk]'); const falt = [...todos].filter(c => !marcados.has(c.value)).map(c => c.value);
      return cerrarDevolucion(r, falt); }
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
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.72);
}
async function articuloNuevo(f) {
  const s = st(), name = String(f.get('name') || '').trim(), type = f.get('type'), cat = type === 'espacio' ? 'espacios' : f.get('cat');
  ui.invDraft = { name, type, area: f.get('area'), desc: f.get('desc'), codes: f.get('codes'), qty: f.get('qty'), includes: f.get('includes') };
  if (!name) { ui.invErr = 'Escribe el nombre del artículo.'; return update(); }
  if (s.items.some(i => i.name.toLowerCase() === name.toLowerCase())) { ui.invErr = `Ya hay un artículo llamado «${esc(name)}». Si es otro modelo, cambia el nombre.`; return update(); }
  const nuevo = { id: `x-${Date.now().toString(36)}`, name, cat, area: String(f.get('area') || '').trim() || (type === 'espacio' ? 'Espacio' : 'General'), type: type === 'unidades' ? 'unidades' : type,
    desc: String(f.get('desc') || '').trim(), alt: name, custom: true, includes: String(f.get('includes') || '').split('\n').map(x => x.trim()).filter(Boolean) };
  if (type === 'unidades' || type === 'kit') {
    const cs = codigos(String(f.get('codes') || ''), name);
    if (!cs.length) { ui.invErr = 'Escribe al menos un código de unidad (o un prefijo y cuántas: «FX6 ×3»).'; return update(); }
    const ya = todosLosCodigos(), dup = cs.find(c => ya.has(c)) || cs.find((c, i) => cs.indexOf(c) !== i);
    if (dup) { ui.invErr = `El código ${esc(dup)} ya existe. Cada unidad tiene el suyo: no se duplica.`; return update(); }
    nuevo.units = cs.map(code => ({ code, state: 'ok' }));
  } else if (type === 'cantidad') { nuevo.qty = Math.max(1, parseInt(f.get('qty'), 10) || 1); nuevo.units = undefined; }
  else if (type === 'espacio') nuevo.who = f.get('who');
  try { const foto = await reducirFoto(f.get('foto')); if (foto) nuevo.src = foto; } catch { /* sin foto */ }
  s.inv.extra = [...s.inv.extra, nuevo]; ui.invForm = false; ui.invDraft = null; ui.invErr = ''; ui.invOpen = nuevo.id; ui.invCat = 'todo';
  persistirInv(`${name} quedó publicado: ya se puede reservar.`);
}
function cuentaNueva(f) {
  const email = nube.correo(f.get('email')), name = String(f.get('name') || '').trim(), role = f.get('role'), w = String(f.get('wa') || '').trim();
  ui.acctErr = !/@(estud\.)?usfq\.edu\.ec$/.test(email) ? 'Usa el correo institucional de la USFQ.' : !name ? 'Escribe el nombre.'
    : st().users.some(u => u.id === email || u.email === email) ? 'Esa cuenta ya existe.' : role !== 'admin' && !/^\+?[\d ]{9,}$/.test(w) ? 'El WhatsApp es obligatorio para estudiantes y profesores (con código de país, por ejemplo +593 99 000 0000).' : '';
  if (ui.acctErr) { ui.acctDraft = { email: String(f.get('email') || ''), name, role, wa: w, since: f.get('since') }; return update(); }
  ui.acctDraft = null;
  const c = { email, name, role, wa: w, state: 'activo', since: f.get('since'), stars: role === 'admin' ? null : 5, incidents: [], created: Date.now() };
  ui.acctForm = false;
  if (X.isN()) return X.enNube(nube.guardarCuenta(c), () => toast(`Cuenta creada. ${name} ya puede activarla con su correo.`));
  st().users.push({ id: email, ...c, demo: true }); save(); update(); toast(`Cuenta creada (demo). Con cuentas reales, ${name.split(' ')[0]} la activa con su correo.`);
}

document.addEventListener('click', e => { const b = e.target.closest('[data-adm]'); if (b && X) act(b.dataset.adm, b.dataset.id, b); });
document.addEventListener('submit', e => { const f = e.target.closest('[data-adm-form]'); if (f && X) { e.preventDefault(); form(f.dataset.admForm, f.dataset.id, new FormData(f), f); } });
document.addEventListener('change', e => {
  const t = e.target; if (!X) return;
  if (t.dataset?.admChange === 'ustate') return setUnit(t.dataset.id, t.dataset.code, t.value);
  if (t.dataset?.admChange === 'newtype') { const f = t.closest('form'); f.querySelectorAll('[data-for]').forEach(l => { l.hidden = !l.dataset.for.split(' ').includes(t.value); }); return; }
  if (t.name?.startsWith('e-') && t.name !== 'e-add') editChange(t);
});
document.addEventListener('input', e => {
  const t = e.target; if (!X || !t.dataset?.admInput) return;
  if (t.dataset.admInput === 'inv-q') { ui.invQ = t.value; X.render(); }
  if (t.dataset.admInput === 'acct-q') { ui.acctQ = t.value; X.render(); }
});
// Al abrir el formulario del artículo, solo se ven los campos que su tipo necesita
new MutationObserver(() => document.querySelectorAll('form[data-adm-form="inv-new"] select[name=type]').forEach(s => {
  s.closest('form').querySelectorAll('[data-for]').forEach(l => { l.hidden = !l.dataset.for.split(' ').includes(s.value); });
})).observe(document.documentElement, { childList: true, subtree: true });
