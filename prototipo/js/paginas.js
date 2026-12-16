// Páginas del portal que giran alrededor de las reservas: la lista de reservas (tabla con filtros y exportación), la
// página de una reserva, el calendario (día, semana, mes y semestre) y la búsqueda de todo (Ctrl K). Cada nombre, código
// y cifra enlaza a su propia página; nada obliga a recordar dónde vive cada cosa.
import { TOLERANCIA_DEVOLUCION } from './reloj.js';
import { R, href, poner, ir, activo } from './ruta.js';
import { tabla } from './tabla.js';
import * as E from './exportar.js';
import { agenda, deIso, leyenda } from './panel.js';
import { sugerencia } from './admin.js';
import { periodoDe, periodoMas } from './periodos.js';
import * as BA from './base.js';

let X, A;
export const init = ctx => { X = ctx; A = ctx.A; };
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], DIA3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const isoDia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dia0 = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const sameDay = (a, b) => dia0(a).getTime() === dia0(b).getTime();
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const ORDEN = ['vencida', 'curso', 'revision', 'aprobada', 'devuelta', 'rechazada', 'noretiro', 'cancelada'];
const numCodigo = r => parseInt(String(r.code).split('-')[1], 10) || 0;
// Una cifra que filtra: lleva a su lista y, si es lo que se está viendo, se marca como elegida
export const mk = (t, num, h, c = '') => h ? `<a class="mk ${c}" href="${h}"${activo(h) ? ' aria-current="true"' : ''}><b>${num}</b><span>${t}</span></a>` : `<span class="mk ${c}"><b>${num}</b><span>${t}</span></span>`;
export const cabeza = (titulo, sub, acciones = '', migas = '') => `${migas ? `<nav class="crumbs" aria-label="Dónde estás">${migas}</nav>` : ''}<header class="pg"><h1>${titulo}</h1>${sub ? `<p>${sub}</p>` : ''}<span class="pg-act">${acciones}</span></header>`;

// ---------- qué se presta, en texto ----------
const lineasTxt = r => [...r.lines.map(l => `${X.item(l.itemId).name}${l.qty > 1 ? ' × ' + l.qty : ''}`), ...r.spaces.map(s => X.item(s.itemId).name + (s.pcs.length ? ` (${s.pcs.length} computadoras)` : ''))];
const lineasLargo = r => [...r.lines.map(l => `${X.item(l.itemId).name} × ${l.qty}${l.units.length ? ' (' + l.units.join(' ') + ')' : ''}`), ...r.spaces.map(s => X.item(s.itemId).name + (s.pcs.length ? ' (' + s.pcs.join(' ') + ')' : ''))];
const fechaHora = t => `${X.dayLong(t)}, ${X.hm(t)}`;
export const bucket = (t, hoy = Date.now()) => { const h0 = dia0(hoy).getTime(), s = [];
  if (t >= h0 && t < h0 + 864e5) s.push('hoy'); if (t >= h0 + 864e5 && t < h0 + 2 * 864e5) s.push('manana'); if (t >= h0 && t < h0 + 7 * 864e5) s.push('sem'); if (t < h0) s.push('antes'); if (t >= h0 + 7 * 864e5) s.push('despues'); return s; };
const BUCKETS = [{ v: 'hoy', t: 'Hoy' }, { v: 'manana', t: 'Mañana' }, { v: 'sem', t: 'Próximos 7 días' }, { v: 'despues', t: 'Más adelante' }, { v: 'antes', t: 'Ya pasó' }];

// ---------- comprobantes en PDF (una hoja por reserva), para la planta de seguridad ----------
// Cómo hablar con la bodega, para estudiantes y profesores: su horario y el correo de sus administradores (de las cuentas
// de la plataforma, nunca escrito a mano). Para cancelar una reserva aprobada, pedir un cambio o avisar de algo.
export function contactoBodega(r) {
  const { S, esc } = X, ad = S().users.filter(u => u.role === 'admin' && u.state === 'activo');
  const asunto = encodeURIComponent(r ? `Mi reserva ${r.code}` : 'Bodega COCOA'), para = ad.map(u => u.email).join(',');
  return `<section class="dc bodega-c"><header><h2>La bodega</h2></header><div class="dc-b"><p class="small">Atiende de lunes a viernes, de 08:30 a 17:20, salvo feriados. Escríbele para cancelar una reserva aprobada, pedir un cambio o avisar de algo.</p>
    ${ad.length ? `<p class="small">${ad.map(u => esc(u.name)).join(' y ')}</p><div class="grupo"><a class="btn-2" href="mailto:${esc(para)}?subject=${asunto}">Escribir a la bodega</a></div>` : ''}</div></section>`;
}
// El orden por defecto de las reservas: primero lo que pide atención (vencidas, por aprobar, por retirar, en curso), de
// lo más próximo a lo más lejano; después el historial, de lo más reciente a lo más antiguo
const RANGO = { vencida: 0, revision: 1, aprobada: 2, curso: 3 };
const cuandoImporta = r => (r.state === 'curso' || r.state === 'vencida' ? r.to : r.from);
export const porImportancia = (a, b) => { const x = RANGO[a.state] ?? 9, y = RANGO[b.state] ?? 9;
  return x !== y ? x - y : x === 9 ? b.from - a.from : cuandoImporta(a) - cuandoImporta(b); };
export function pdfComprobantes(rs) {
  const d = E.pdfDoc({ ancho: 210, alto: 297, titulo: 'Comprobantes de préstamo · Bodega COCOA' });
  for (const r of rs) {
    const u = X.user(r.userId), p = d.pagina(), mx = 16, W = 210;
    p.caja(0, 0, W, 8, { relleno: '#E11B22' }); p.texto(mx, 22, 'USFQ · BODEGA COCOA', { size: 11, neg: true }); p.texto(mx, 32, 'Comprobante de préstamo', { size: 20, neg: true });
    p.texto(W - mx, 32, r.code, { size: 22, neg: true, color: '#C41B1E', alinear: 'r' });
    p.linea(mx, 37, W - mx, 37, { grosor: .6 });
    const campos = [['Quién', u.name], ['Correo', u.email], ['Para qué', r.motivo || '—'], ['Retiro', fechaHora(r.from)], ['Devolución', fechaHora(r.to)], ['Aprobó', r.approvedBy || '—']];
    campos.forEach(([k, v], i) => { const x = mx + (i % 2) * 92, y = 47 + Math.floor(i / 2) * 14; p.texto(x, y, k.toUpperCase(), { size: 7, neg: true, color: '#4F555B' }); p.texto(x, y + 5.5, v, { size: 10, max: 86 }); });
    let y = 98; p.caja(mx, y - 5, W - 2 * mx, 8, { relleno: '#000000' }); p.texto(mx + 2, y, 'ARTÍCULO', { size: 8, neg: true, color: '#FFFFFF' }); p.texto(mx + 100, y, 'UNIDADES (CÓDIGO)', { size: 8, neg: true, color: '#FFFFFF' });
    const filas = [...r.lines.map(l => [X.item(l.itemId).name + (l.qty > 1 ? ` × ${l.qty}` : ''), l.units.length ? l.units.join(', ') : `${l.qty} u.`]), ...r.spaces.map(s => [X.item(s.itemId).name, s.pcs.length ? s.pcs.join(', ') : 'Espacio'])];
    filas.forEach(([a, b], i) => { y += 9; if (i % 2) p.caja(mx, y - 5.5, W - 2 * mx, 9, { relleno: '#F0F0F0' }); p.texto(mx + 2, y, a, { size: 10, max: 94 }); p.texto(mx + 100, y, b, { size: 10, neg: true, max: 80 }); });
    y = Math.max(y + 30, 200);
    for (const [i, t] of ['Sello de la bodega', `Firma de ${u.name.split(' ')[0]}`].entries()) { const x = mx + i * 96; p.caja(x, y, 84, 30, { borde: '#A9ADB1' }); p.texto(x + 2, y + 34, t, { size: 8, color: '#4F555B' }); }
    p.texto(mx, 262, 'Presentar este comprobante en la planta de seguridad al retirar y al devolver el equipo.', { size: 9, color: '#4F555B' });
    p.linea(mx, 280, W - mx, 280, { color: '#A9ADB1' }); p.texto(mx, 285, `Generado el ${E.fechaArchivo()} · ${X.STATES[r.state][0]}`, { size: 7.5, color: '#4F555B' });
    p.caja(0, 289, W / 3, 8, { relleno: '#E11B22' }); p.caja(W / 3, 289, W / 3, 8, { relleno: '#000000' });
  }
  return d.blob();
}
const eventosDe = (rs, filtro) => rs.flatMap(r => [{ id: `${r.id}-r`, desde: r.from, titulo: `Retiro ${r.code} · ${X.user(r.userId).name}`, detalle: lineasLargo(r).join('\n'), lugar: 'Bodega COCOA' }, { id: `${r.id}-d`, desde: r.to, titulo: `Devolución ${r.code} · ${X.user(r.userId).name}`, detalle: lineasLargo(r).join('\n'), lugar: 'Bodega COCOA' }].filter(filtro || (() => true)));

// ---------- lista de reservas ----------
export function reservasView() {
  const { S, esc, user, item, tag, STATES, ago, day, hm } = X, res = S().res, items = S().items;
  const filas = res.map(r => r);
  const cols = [
    { k: 'codigo', t: 'Reserva', fija: true, v: r => `<a href="${href('reserva', r.id)}" class="mono">${r.code}</a>`, s: numCodigo, x: r => r.code },
    { k: 'estado', t: 'Estado', v: r => tag(r.state), s: r => ORDEN.indexOf(r.state), x: r => STATES[r.state][0] },
    { k: 'persona', t: 'Persona', v: r => { const u = user(r.userId); return `<span class="nm"><a href="${href('cuenta', u.id)}">${esc(u.name)}</a><small>${u.role === 'profesor' ? 'Profesor' : u.role === 'admin' ? 'Administrador' : 'Estudiante'}</small></span>`; }, s: r => user(r.userId).name, x: r => user(r.userId).name },
    { k: 'articulos', t: 'Qué se presta', v: r => { const l = lineasTxt(r); return `<span class="nm">${esc(l[0] || '—')}<small>${l.length > 1 ? `y ${plural(l.length - 1, 'artículo más', 'artículos más')}` : ''}</small></span>`; }, s: r => lineasTxt(r).length, x: r => lineasLargo(r).join('; ') },
    { k: 'retiro', t: 'Retiro', v: r => fechaEnlace(r, 'ret'), s: r => r.from, x: r => `${isoDia(new Date(r.from))} ${hm(r.from)}` },
    { k: 'devolucion', t: 'Devolución', v: r => fechaEnlace(r, 'dev'), s: r => r.to, x: r => `${isoDia(new Date(r.to))} ${hm(r.to)}` },
    { k: 'motivo', t: 'Motivo', hide: true, v: r => esc(r.motivo), s: r => r.motivo },
    { k: 'creada', t: 'Enviada', hide: true, v: r => ago(r.created), s: r => r.created, x: r => new Date(r.created).toISOString().slice(0, 16).replace('T', ' ') },
    { k: 'correo', t: 'Correo', solo: true, x: r => user(r.userId).email }, { k: 'wa', t: 'WhatsApp', solo: true, x: r => user(r.userId).wa || '' },
    { k: 'nota', t: 'Nota', solo: true, x: r => r.nota || '' }, { k: 'aprobo', t: 'Aprobó', solo: true, x: r => r.approvedBy || '' },
  ];
  const quedan = r => !['rechazada', 'cancelada', 'noretiro'].includes(r.state);
  const hoy = dia0(Date.now());
  const d = {
    id: 'reservas', titulo: 'Reservas', archivo: 'reservas', filas, cols, clave: r => r.id, href: r => href('reserva', r.id), seleccionable: true, tam: 25, orden: porImportancia,
    placeholder: 'Buscar por código, persona, equipo o motivo', vacio: 'Todavía no hay reservas.',
    buscar: r => `${r.code} ${user(r.userId).name} ${user(r.userId).email} ${lineasLargo(r).join(' ')} ${r.motivo} ${STATES[r.state][0]}`,
    facets: [
      { k: 'estado', t: 'Estado', f: r => r.state, opts: () => ORDEN.map(v => ({ v, t: STATES[v][0] })) },
      { k: 'retiro', t: 'Retiro', f: r => bucket(r.from), opts: () => BUCKETS }, { k: 'devolucion', t: 'Devolución', f: r => bucket(r.to), opts: () => BUCKETS },
      { k: 'fecha', t: 'Retiro entre fechas', tipo: 'fechas', f: r => r.from },
      { k: 'rol', t: 'Quién', f: r => user(r.userId).role, opts: () => [{ v: 'estudiante', t: 'Estudiantes' }, { v: 'profesor', t: 'Profesores' }, { v: 'admin', t: 'Administradores' }] },
      { k: 'articulo', t: 'Artículo', f: r => [...r.lines.map(l => l.itemId), ...r.spaces.map(s => s.itemId)], opts: () => items.map(i => ({ v: i.id, t: i.name })).sort((a, b) => a.t.localeCompare(b.t, 'es')) },
      { k: 'persona', t: 'Persona', f: r => r.userId, opts: () => S().users.filter(u => res.some(r => r.userId === u.id)).map(u => ({ v: u.id, t: u.name })).sort((a, b) => a.t.localeCompare(b.t, 'es')) },
    ],
    acciones: r => accionesRapidas(r),
    bulk: [{ t: 'Aprobar las seleccionadas', fn: (rs, limpiar) => { const rev = rs.filter(r => r.state === 'revision'); if (!rev.length) return X.toast('Ninguna de las seleccionadas está en revisión.');
      X.confirmar({ titulo: `¿Aprobar ${rev.length === 1 ? `la reserva ${rev[0].code}` : `${rev.length} reservas`}?`, detalle: `<ul>${rev.slice(0, 8).map(r => `<li>${r.code} · ${esc(user(r.userId).name)}</li>`).join('')}${rev.length > 8 ? `<li>y ${rev.length - 8} más</li>` : ''}</ul><p>Se asignan las unidades libres y cada persona recibe su comprobante por correo.${rs.length > rev.length ? ` Las otras ${rs.length - rev.length} seleccionadas no están en revisión y no cambian.` : ''}</p>`, si: 'Sí, aprobar' })
        .then(ok => { if (ok) { X.aprobarLote(rev.map(r => r.id)); limpiar(); } }); } }],
    exportes: [{ t: 'Comprobantes (PDF)', s: 'una hoja por reserva aprobada, para seguridad', fn: rs => { const v = rs.filter(r => ['aprobada', 'curso', 'devuelta', 'vencida'].includes(r.state)); if (!v.length) return X.toast('Ninguna de esas reservas está aprobada: el comprobante sale al aprobar.'); const n = `comprobantes-${E.fechaArchivo()}.pdf`; E.bajar(n, pdfComprobantes(v)); X.toast(`Descargado: ${n} (${plural(v.length, 'comprobante', 'comprobantes')}).`); } },
      { t: 'Calendario (.ics)', s: 'retiros y devoluciones para Outlook o Google', fn: rs => { const n = `reservas-${E.fechaArchivo()}.ics`; E.bajar(n, E.ics(eventosDe(rs.filter(quedan)), 'Bodega COCOA · reservas')); X.toast(`Descargado: ${n}.`); } }],
  };
  const n = (e) => res.filter(r => e.includes(r.state)).length;
  const kp = `<div class="mini-kpis">${mk('Reservas en total', res.length, href('reservas'))}${mk('Por aprobar', n(['revision']), href('reservas', null, { estado: 'revision' }), n(['revision']) ? 'urge' : '')}${mk('Para retirar', n(['aprobada']), href('reservas', null, { estado: 'aprobada' }))}${mk('En curso', n(['curso']), href('reservas', null, { estado: 'curso' }))}${mk('Vencidas', n(['vencida']), href('reservas', null, { estado: 'vencida' }), n(['vencida']) ? 'alert' : '')}${mk('Cerradas', n(['devuelta', 'rechazada', 'cancelada', 'noretiro']), href('reservas', null, { estado: 'devuelta,rechazada,cancelada,noretiro' }))}</div>`;
  return cabeza('Reservas', 'Todo lo que se pidió, se aprobó y se devolvió. Filtra, ordena y exporta lo que estás viendo.', `<button class="btn" data-nueva-reserva>Nueva reserva</button><a class="btn-3" href="${href('calendario')}">Ver en el calendario</a>`) + `<div class="dt-main">${kp}${tabla(d)}</div>`;
}
// Las acciones de una reserva a un clic, según su estado. La usan el panel y la lista.
// Un retiro o una devolución lleva al calendario de ese día, con su bloque resaltado
export const alCalendario = (r, k) => href('calendario', null, { vista: 'dia', fecha: isoDia(new Date(k === 'ret' ? r.from : r.to)), ev: `${r.id}:${k}` });
// solo las reservas vivas están en el calendario: las cerradas muestran la fecha sin enlace
const enCalendario = r => X.HOLDING.includes(r.state);
const fechaEnlace = (r, k) => { const t = k === 'ret' ? r.from : r.to, c = `${X.hm(t)}<small>${X.day(t)}</small>`;
  return enCalendario(r) ? `<a class="nm cal-lnk" href="${alCalendario(r, k)}" title="Verlo en el calendario">${c}</a>` : `<span class="nm">${c}</span>`; };
export function accionesRapidas(r) {
  const { user, wa } = X, ver = `<a class="btn-3 sm" href="${href('reserva', r.id)}">Ver</a>`;
  if (r.state === 'revision') return `<button class="btn sm" data-act="approve" data-id="${r.id}">Aprobar</button><button class="btn-2 sm" data-act="reject-q" data-id="${r.id}">Rechazar</button>`;
  if (r.state === 'aprobada') return `<a class="btn sm" href="${href('reserva', r.id, { accion: 'entregar' })}">Entregar</a>${ver}`;
  if (r.state === 'curso') return `<button class="btn sm" data-act="returned" data-id="${r.id}">Devolver</button>${ver}`;
  if (r.state === 'vencida') return `<button class="btn sm" data-act="returned" data-id="${r.id}">Devolver</button><a class="btn-2 sm" href="${wa(user(r.userId))}" target="_blank" rel="noopener">WhatsApp</a>`;
  return ver;
}

// ---------- una reserva ----------
export function reservaView(id) {
  const { S, esc, user, item, tag, stars, photo, STATES, wa, ago, when, freeCount, isN, receipt } = X, r = S().res.find(x => x.id === id), admin = S().view === 'bodega';
  if (!r) return cabeza('Reserva no encontrada', `No existe una reserva con el código ${esc(id)}. Puede haberse borrado o el enlace está incompleto.`, `<a class="btn" href="${href(admin ? 'reservas' : 'mis')}">${admin ? 'Ver todas las reservas' : 'Ver mis reservas'}</a>`);
  const u = user(r.userId), accion = R.q.get('accion'), rej = X.rejecting() === r.id || accion === 'rechazar';
  const yo = S().me === r.userId; if (!admin && !yo) return cabeza('Esta reserva no es tuya', 'Solo la persona que la hizo y la bodega pueden verla.', `<a class="btn" href="${href('mis')}">Ver mis reservas</a>`);
  const tiene = A.editing(r.id), sc = X.scanning();
  const lineas = `<ul class="lineas">${r.lines.map(l => { const it = item(l.itemId), free = freeCount(it, r.from, r.to, r.id);
      return `<li>${photo(it)}<span class="nm">${admin ? `<a href="${href('articulo', it.id)}">${esc(it.name)}</a>` : `<button type="button" class="link" data-adm="ficha" data-id="${esc(it.id)}">${esc(it.name)}</button>`}<small>${l.units.length ? `Unidades <span class="mono">${l.units.map(esc).join(' ')}</span>` : esc(it.area)}${r.state === 'revision' ? ` · ${free} ${free === 1 ? "libre" : "libres"} para esas fechas` : ''}</small></span>
        <b class="mono">× ${l.qty}</b></li>`; }).join('')}
    ${r.spaces.map(s => { const it = item(s.itemId); return `<li>${photo(it)}<span class="nm">${admin ? `<a href="${href('articulo', it.id)}">${esc(it.name)}</a>` : `<button type="button" class="link" data-adm="ficha" data-id="${esc(it.id)}">${esc(it.name)}</button>`}<small>${s.pcs.length ? `Computadoras <span class="mono">${s.pcs.join(' ')}</span>` : 'Espacio completo'}</small></span><b class="mono">${s.pcs.length || 1}</b></li>`; }).join('')}</ul>`;
  const dur = (() => { const m = Math.round((r.to - r.from) / 60e3), d = Math.floor(m / 1440), h = Math.round((m % 1440) / 60); return d ? `${d} ${d === 1 ? 'día' : 'días'}${h ? ` y ${h} h` : ''}` : `${Math.floor(m / 60)} h ${m % 60 ? m % 60 + ' min' : ''}`.trim(); })();
  const cuando = `<dl class="kv"><div><dt>Retiro</dt><dd>${admin && enCalendario(r) ? `<a href="${alCalendario(r, 'ret')}" title="Verlo en el calendario">${esc(fechaHora(r.from))}</a>` : esc(fechaHora(r.from))}</dd></div><div><dt>Devolución</dt><dd>${admin && enCalendario(r) ? `<a href="${alCalendario(r, 'dev')}" title="Verlo en el calendario">${esc(fechaHora(r.to))}</a>` : esc(fechaHora(r.to))}</dd></div><div><dt>Duración</dt><dd>${dur}</dd></div><div><dt>Enviada</dt><dd>${admin ? ago(r.created) : esc(when(r.created))}</dd></div></dl>`;
  const entrega = r.state === 'aprobada' && admin ? `<section class="dc${accion === 'entregar' ? ' alert' : ''}" id="entrega"><header><h2>Entrega: escanea cada unidad</h2></header><div class="dc-b"><p class="small">Escribe o escanea el código de cada unidad que entregas. Si no coincide con la asignada, se avisa antes de entregar.</p>
      ${r.lines.flatMap(l => l.units).map(code => { const v = sc[r.id + code] || '', bad = v && v.toUpperCase() !== code, serial = X.serieDe(code, r);
        return `<label class="scanrow"><span>Asignada <b class="mono">${code}</b>${serial ? ` <small>serie <span class="mono">${esc(serial)}</span></small>` : ''}</span><span class="scan-in"><input class="code" name="scan" data-id="${r.id}" data-code="${code}" value="${esc(v)}" placeholder="${code.replace(/\d+$/, '') || 'Código de la unidad'}…" autocomplete="off" inputmode="text"><button type="button" class="btn-3 sm" data-completa="Escanear con la cámara" data-completa-d="La cámara del celular o de la computadora lee la etiqueta QR de cada pieza. Mientras tanto, escribe el código o usa un lector de códigos por USB en este mismo campo.">Escanear con la cámara</button></span>${v ? bad ? `<em class="err" role="alert">${esc(v.toUpperCase())} no es la unidad asignada. Entrega ${code}.</em>` : '<em class="ok">Coincide</em>' : ''}</label>`; }).join('')}
      <div class="acts"><button class="btn" data-act="handover" data-id="${r.id}">Registrar retiro</button>${tiene ? '' : `<button class="btn-2" data-adm="edit" data-id="${r.id}">Cambiar algo antes de entregar</button>`}</div></div></section>` : '';
  const aviso = admin && r.state === 'revision' && accion === 'aprobar' ? `<section class="accion"><h3>¿Aprobar la reserva ${r.code} de ${esc(u.name)}?</h3><p class="small">Se asignan las unidades libres, ${esc(u.name.split(' ')[0])} recibe el comprobante y las unidades quedan apartadas.</p><div class="acts"><button class="btn" data-act="approve" data-id="${r.id}">Sí, aprobar</button><a class="btn-2" href="${href('reserva', r.id, { accion: 'rechazar' })}">Rechazar</a><a class="btn-3" href="${href('reserva', r.id)}">Solo mirar</a></div></section>` : '';
  const rechazo = rej && admin && r.state === 'revision' ? `<section class="accion"><h3>Rechazar la reserva</h3><label>Motivo del rechazo <small>lo recibe ${esc(u.name.split(' ')[0])}</small><textarea name="rej" rows="2" placeholder="Por qué no se puede aprobar"></textarea></label>${X.errors().rej ? `<p class="err">${X.errors().rej}</p>` : ''}<div class="acts"><button class="btn" data-act="reject-ok" data-id="${r.id}">Rechazar y avisar</button><button class="btn-3" data-act="reject-no" data-id="${r.id}">Cancelar</button></div></section>` : '';
  const persona = admin ? `<section class="dc"><header><h2>Persona</h2></header><div class="dc-b"><div class="nm"><a class="lnk" href="${href('cuenta', u.id)}"><b>${esc(u.name)}</b></a><small>${u.role === 'profesor' ? 'Profesor' : 'Estudiante'} · ${esc(u.email)}</small></div>${stars(u.stars)}
      ${u.incidents?.length ? `<ul class="inc">${u.incidents.slice(-3).map(i => `<li>${esc(i.text)}</li>`).join('')}</ul><a class="lnk" href="${href('cuenta', u.id)}">Ver su historial →</a>` : '<small>Sin incidencias.</small>'}
      <div class="acts"><a class="btn-2 sm" href="${wa(u)}" target="_blank" rel="noopener">WhatsApp</a><a class="btn-3 sm" href="${href('reservas', null, { persona: u.id })}">Sus reservas</a></div></div></section>` : '';
  const acts = `<section class="dc"><header><h2>Acciones</h2></header><div class="dc-b"><div class="acts">
      ${admin && r.state === 'revision' && !rej ? `<button class="btn" data-act="approve" data-id="${r.id}">Aprobar</button><button class="btn-2" data-act="reject" data-id="${r.id}">Rechazar</button>` : ''}
      ${admin && ['curso', 'vencida'].includes(r.state) ? `<button class="btn" data-act="returned" data-id="${r.id}">Registrar devolución</button>` : ''}
      ${admin && ['revision', 'aprobada'].includes(r.state) && !tiene ? `<button class="btn-2" data-adm="edit" data-id="${r.id}">Modificar la reserva</button>` : ''}
      ${!admin && ['revision', 'aprobada'].includes(r.state) ? (r.from - Date.now() < 36e5 ? '<small>Falta menos de una hora para el retiro: pide a la bodega que la cancele.</small>' : `<button class="btn-2" data-act="cancel" data-id="${r.id}">Cancelar</button>`) : ''}
      ${['aprobada', 'curso', 'devuelta', 'vencida'].includes(r.state) ? `<button class="btn-3" data-act="receipt" data-id="${r.id}">Ver comprobante</button><button class="btn-3" data-res-dl="pdf" data-id="${r.id}">Comprobante (PDF)</button>` : ''}
      ${['revision', 'aprobada', 'curso', 'vencida'].includes(r.state) ? `<button class="btn-3" data-res-dl="ics" data-id="${r.id}">Al calendario (.ics)</button>` : ''}</div></div></section>`;
  const hist = `<section class="dc"><header><h2>Historia</h2></header><div class="dc-b"><ol class="tl">${[...(r.history || [])].reverse().map(h => `<li>${esc(h.text)}<small>${esc(when(h.t))}${admin ? ` · ${esc(ago(h.t))}` : ''}</small></li>`).join('') || '<li>Sin movimientos todavía.</li>'}</ol></div></section>`;
  const motivo = `<section class="dc"><header><h2>Motivo</h2></header><div class="dc-b"><p>${r.motivo ? esc(r.motivo) : '<span class="small">Sin motivo</span>'}</p>${r.nota ? `<p class="small"><b>Nota.</b> ${esc(r.nota)}</p>` : ''}${r.state === 'rechazada' ? `<p class="err">Motivo del rechazo: ${esc(r.rejectReason || '')}</p>` : ''}</div></section>`;
  const migas = `<a href="${href(admin ? 'panel' : 'mis')}">${admin ? 'Panel del día' : 'Mis reservas'}</a><span>›</span>${admin ? `<a href="${href('reservas')}">Reservas</a><span>›</span>` : ''}<b>${r.code}</b>`;
  return `<nav class="crumbs">${migas}</nav><header class="big pg"><h1>Reserva <span class="mono">${r.code}</span></h1>${tag(r.state)}${r.modified ? '<span class="pill pend">Modificada por la bodega</span>' : ''}<p>${admin ? `<a href="${href('cuenta', u.id)}">${esc(u.name)}</a> · ` : ''}${lineasTxt(r).length} ${lineasTxt(r).length === 1 ? 'artículo' : 'artículos'}</p></header>
    ${aviso}${rechazo}<div class="dt"><div class="dt-main"><section class="dc"><header><h2>Qué se presta</h2></header><div class="dc-b">${lineas}</div></section>${A.editing(r.id) ? `<section class="dc"><div class="dc-b">${A.editView(r)}</div></section>` : ''}${entrega}
      <section class="dc"><header><h2>Cuándo</h2></header><div class="dc-b">${cuando}</div></section></div>
    <aside class="dt-side">${!admin && ['revision', 'aprobada'].includes(r.state) ? X.qrAprobar(r) : ''}${acts}${persona}${motivo}${hist}${admin ? '' : contactoBodega(r)}</aside></div>`;
}

// ---------- calendario ----------
const lunes = d => { const x = dia0(d), g = (x.getDay() + 6) % 7; return new Date(x.getFullYear(), x.getMonth(), x.getDate() - g); };
const sumar = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const finde = d => d.getDay() === 0 || d.getDay() === 6;
// La bodega atiende de lunes a viernes; un sábado o domingo solo aparece si ese día tiene algo (por ejemplo una devolución en fin de semana)
const diasDe = (d0, n, hay) => { const out = []; for (let i = 0; i < n; i++) { const d = sumar(d0, i); if (!finde(d) || hay(d)) out.push(d); } return out; };
export function calendarioView() {
  const { S, esc, user, item, hm, HOLDING, STATES } = X, hoy = dia0(Date.now()), f = deIso(R.q.get('fecha')) || hoy;
  const vista = ['dia', 'semana', 'mes', 'semestre'].includes(R.q.get('vista')) ? R.q.get('vista') : 'semana', tipo = R.q.get('tipo') || '';
  const res = S().res.filter(r => HOLDING.includes(r.state));
  const evs = []; for (const r of res) { if (tipo !== 'dev') evs.push({ r, k: 'ret', t: r.from }); if (tipo !== 'ret') evs.push({ r, k: 'dev', t: r.to }); }
  let desde, hasta, titulo, ant, sig, cuerpo;
  const nav = (n, unidad) => { const x = unidad === 'mes' ? new Date(f.getFullYear(), f.getMonth() + n, 1) : unidad === 'sem' ? sumar(f, 7 * n) : unidad === 'semestre' ? periodoMas(periodoDe(f), n).desde : sumar(f, n); return href('calendario', null, { vista, fecha: isoDia(x), tipo }); };
  if (vista === 'dia') { desde = f; hasta = sumar(f, 1); titulo = `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]}`; ant = nav(-1); sig = nav(1); cuerpo = `<div class="cv-fit">${agenda([f], { px: 56, crear: true })}</div>`; }
  else if (vista === 'semana') { const l = lunes(f), dias = diasDe(l, 7, d => evs.some(e => sameDay(e.t, d))); desde = l; hasta = sumar(l, 7); titulo = `Semana del ${l.getDate()} de ${MESES[l.getMonth()]}`; ant = nav(-1, 'sem'); sig = nav(1, 'sem'); cuerpo = `<div class="cv-fit">${agenda(dias, { px: 52, compacto: true, destacar: f, crear: true })}</div>`; }
  else if (vista === 'mes') {
    const p = new Date(f.getFullYear(), f.getMonth(), 1), u = new Date(f.getFullYear(), f.getMonth() + 1, 0); desde = p; hasta = sumar(u, 1); titulo = `${MESES[f.getMonth()]} de ${f.getFullYear()}`; ant = nav(-1, 'mes'); sig = nav(1, 'mes');
    const hayFin = evs.some(e => finde(new Date(e.t)) && e.t >= p.getTime() && e.t < u.getTime() + 864e5), dias = []; for (let d = lunes(p); d <= u || d.getDay() !== 1; d = sumar(d, 1)) { if (!finde(d) || hayFin) dias.push(d); if (dias.length > 50) break; }
    const nc = hayFin ? 7 : 5;
    cuerpo = `<div class="cv-fit"><div class="mes" style="--nc:${nc}">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].slice(0, nc).map(x => `<div class="mes-h">${x}</div>`).join('')}${dias.map(d => { const del = evs.filter(e => sameDay(e.t, d)).sort((a, b) => a.t - b.t), fuera = d.getMonth() !== f.getMonth();
      return `<a class="dia${fuera ? ' fuera' : ''}${sameDay(d, hoy) ? ' hoy' : ''}" href="${href('calendario', null, { vista: 'dia', fecha: isoDia(d), tipo })}"><b>${d.getDate()}</b>${X.EV.delDia(d).slice(0, 1).map(e => `<span class="chip2 man ev-${e.tipo}"><b class="mono">${hm(e.desde)}</b>${esc(e.titulo.split(/[,:]/)[0])}</span>`).join('')}${del.slice(0, 3).map(e => `<span class="chip2 ${e.k}${e.r.state === 'vencida' && e.k === 'dev' ? ' late' : ''}${e.r.state === 'revision' ? ' pend' : ''}"><b class="mono">${hm(e.t)}</b>${esc(user(e.r.userId).name.split(' ')[0])}</span>`).join('')}${del.length > 3 ? `<small>+${del.length - 3} más</small>` : ''}</a>`; }).join('')}</div></div>`;
  } else {
    const pe = periodoDe(f), ini = pe.desde;
    desde = ini; hasta = pe.hasta; titulo = `${pe.nombre} (${pe.rango})`; ant = nav(-1, 'semestre'); sig = nav(1, 'semestre');
    const por = new Map(); for (const e of evs) { const k = isoDia(dia0(e.t)); por.set(k, (por.get(k) || 0) + 1); }
    const mes = i => { const p = new Date(ini.getFullYear(), ini.getMonth() + i, 1), n = new Date(p.getFullYear(), p.getMonth() + 1, 0).getDate(), lead = (p.getDay() + 6) % 7;
      return `<div class="sem-m"><h3>${MESES[p.getMonth()]}</h3><div class="sem-g">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}${'<i></i>'.repeat(lead)}${Array.from({ length: n }, (_, j) => { const d = new Date(p.getFullYear(), p.getMonth(), j + 1), c = por.get(isoDia(d)) || 0, cl = c >= 6 ? 'n3' : c >= 3 ? 'n2' : c >= 1 ? 'n1' : '';
        return `<a class="${cl}${sameDay(d, hoy) ? ' hoy' : ''}" href="${href('calendario', null, { vista: 'dia', fecha: isoDia(d), tipo })}" title="${DIAS[d.getDay()]} ${j + 1}: ${plural(c, 'movimiento', 'movimientos')}">${j + 1}</a>`; }).join('')}</div></div>`; };
    cuerpo = `<div class="sem">${Array.from({ length: pe.meses }, (_, i) => mes(i)).join('')}</div><div class="d-f"><span class="escala">Menos <i style="background:var(--scale-0)"></i><i style="background:var(--scale-1)"></i><i style="background:var(--scale-2)"></i><i style="background:var(--scale-3)"></i> Más movimiento (retiros y devoluciones por día)</span></div>`;
  }
  const dentro = evs.filter(e => e.t >= desde.getTime() && e.t < hasta.getTime());
  const filas = dentro.map(e => ({ ...e, id: `${e.r.id}:${e.k}` }));
  const seg = `<span class="seg2">${[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'], ['semestre', 'Periodo']].map(([k, t]) => `<a href="${href('calendario', null, { vista: k, fecha: isoDia(f), tipo })}" ${k === vista ? 'aria-current="true"' : ''}>${t}</a>`).join('')}</span>`;
  const tipos = `<span class="seg2">${[['', 'Todo'], ['ret', 'Retiros'], ['dev', 'Devoluciones']].map(([k, t]) => `<a href="${href('calendario', null, { vista, fecha: isoDia(f), tipo: k })}" ${k === tipo ? 'aria-current="true"' : ''}>${t}</a>`).join('')}</span>`;
  const barra = `<div class="cv-bar"><span class="d-nav"><a class="icon" href="${ant}" aria-label="Anterior">‹</a><a class="icon txt" href="${href('calendario', null, { vista, tipo })}">Hoy</a><a class="icon" href="${sig}" aria-label="Siguiente">›</a></span><h2>${esc(titulo)}</h2>${tipos}${seg}${vista === 'semestre' ? '' : leyenda()}</div>`;
  const dtab = {
    id: 'calendario', pref: 'e_', titulo: `Calendario: ${titulo}`, archivo: `calendario-${isoDia(desde)}`, filas, clave: e => e.id, href: e => href('reserva', e.r.id), tam: 10, orden: 't', placeholder: 'Buscar en este periodo',
    vacio: 'No hay retiros ni devoluciones en este periodo.', buscar: e => `${e.r.code} ${user(e.r.userId).name} ${lineasLargo(e.r).join(' ')}`,
    cols: [{ k: 't', t: 'Cuándo', fija: true, v: e => `<span class="nm"><b>${hm(e.t)}</b><small>${X.day(e.t)}</small></span>`, s: e => e.t, x: e => `${isoDia(new Date(e.t))} ${hm(e.t)}` },
      { k: 'tipo', t: 'Qué', v: e => `<span class="pill${e.k === 'ret' ? ' ok' : ''}">${e.k === 'ret' ? 'Retiro' : 'Devolución'}</span>`, s: e => e.k, x: e => (e.k === 'ret' ? 'Retiro' : 'Devolución') },
      { k: 'res', t: 'Reserva', v: e => `<a class="mono" href="${href('reserva', e.r.id)}">${e.r.code}</a>`, s: e => numCodigo(e.r), x: e => e.r.code },
      { k: 'persona', t: 'Persona', v: e => `<a href="${href('cuenta', e.r.userId)}">${esc(user(e.r.userId).name)}</a>`, s: e => user(e.r.userId).name, x: e => user(e.r.userId).name },
      { k: 'que', t: 'Qué se presta', v: e => esc(lineasTxt(e.r).join(' · ')), s: e => lineasTxt(e.r).join(' '), x: e => lineasLargo(e.r).join('; ') },
      { k: 'estado', t: 'Estado', v: e => X.tag(e.r.state), s: e => ORDEN.indexOf(e.r.state), x: e => STATES[e.r.state][0] }],
    facets: [{ k: 'tipo', t: 'Qué', f: e => e.k, opts: () => [{ v: 'ret', t: 'Retiros' }, { v: 'dev', t: 'Devoluciones' }] }, { k: 'estado', t: 'Estado', f: e => e.r.state, opts: () => ORDEN.filter(v => HOLDING.includes(v)).map(v => ({ v, t: STATES[v][0] })) }],
    exportes: [{ t: 'Calendario (.ics)', s: `${plural(filas.length, 'evento', 'eventos')} para Outlook o Google`, fn: es => { const n = `calendario-${isoDia(desde)}.ics`; E.bajar(n, E.ics(es.map(e => ({ id: e.id, desde: e.t, titulo: `${e.k === 'ret' ? 'Retiro' : 'Devolución'} ${e.r.code} · ${user(e.r.userId).name}`, detalle: lineasLargo(e.r).join('\n'), lugar: 'Bodega COCOA' })), 'Bodega COCOA')); X.toast(`Descargado: ${n}.`); } }],
  };
  const resumen = `<div class="mini-kpis">${mk('Movimientos', filas.length)}${mk('Retiros', filas.filter(e => e.k === 'ret').length)}${mk('Devoluciones', filas.filter(e => e.k === 'dev').length)}${mk('Vencidas', filas.filter(e => e.r.state === 'vencida').length, '', filas.some(e => e.r.state === 'vencida') ? 'alert' : '')}</div>`;
  return cabeza('Calendario', 'Retiros, devoluciones y eventos de la bodega. Toca un bloque para abrirlo, o una hora libre para agregar una reserva o un evento.', `<a class="btn-3" href="${href('reservas')}">Ver como lista</a>`) +
    `<div class="dt-main"><section class="t-box cv-box">${barra}${cuerpo}</section>${resumen}${tabla(dtab)}</div>`;
}

// ---------- buscar en todo (Ctrl K) ----------
let pal;
const quitaAcentos = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function abrirPaleta() {
  if (!pal) { pal = document.createElement('dialog'); pal.id = 'paleta'; pal.setAttribute('aria-label', 'Buscar en todo'); document.body.append(pal);
    pal.addEventListener('click', e => { if (e.target === pal || e.target.closest('a.pal-r')) pal.close(); });
    pal.addEventListener('input', e => { if (e.target.classList.contains('pal-in')) pintar(e.target.value); });
    pal.addEventListener('keydown', e => { if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return; const l = [...pal.querySelectorAll('a.pal-r')]; if (!l.length) return; let i = l.findIndex(a => a.classList.contains('on'));
      if (e.key === 'Enter') { e.preventDefault(); (l[Math.max(0, i)]).click(); return; } e.preventDefault(); l[i]?.classList.remove('on'); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; l[i].classList.add('on'); l[i].scrollIntoView({ block: 'nearest' }); }); }
  pal.innerHTML = `<input class="pal-in" type="text" placeholder="Busca una reserva, persona, equipo o página…" aria-label="Buscar en todo" autocomplete="off"><div class="pal-l" role="listbox"></div><div class="pal-f"><span>↑ ↓ para moverte</span><span>Enter para abrir</span><span>Esc para cerrar</span></div>`;
  pintar(''); pal.showModal(); pal.querySelector('.pal-in').focus();
}
function pintar(q) {
  const { S, esc, user, item, STATES } = X, admin = S().view === 'bodega', t = quitaAcentos(q).split(/\s+/).filter(Boolean), pasa = s => t.every(x => quitaAcentos(s).includes(x));
  const grupos = [];
  // Las cosas para estudiantes y profesores: lo que se presta, abre su ficha
  if (!admin) { const vis = S().items.filter(i => !i.hidden && t.length && !X.soloProf(i)), porNombre = vis.filter(i => pasa(`${i.name} ${i.area} ${i.brand || ''}`));
    const ar = [...porNombre, ...vis.filter(i => !porNombre.includes(i) && pasa(i.desc || ''))].slice(0, 8);
    if (ar.length) grupos.push(['Para reservar', ar.map(i => ({ h: '#', d: `data-adm="ficha" data-id="${esc(i.id)}"`, a: i.name, b: i.type === 'espacio' ? 'Espacio' : i.area, c: '' }))]); }
  const paginas = (admin ? [['Panel del día', 'panel'], ['Reservas', 'reservas'], ['Calendario', 'calendario'], ['Inventario', 'inventario'], ['Etiquetas QR', 'inventario', { etiquetas: 1 }], ['Unidades', 'unidades'], ['Cuentas', 'cuentas'], ['Reportes', 'reportes'], ['Avisos', 'avisos'], ['Mi perfil', 'perfil']]
    : [['Catálogo', 'catalogo'], ['Espacios', 'catalogo', { vista: 'espacios' }], ['Mis reservas', 'mis'], ['Mis avisos', 'avisos'], ['Mi perfil', 'perfil']]).filter(([n]) => pasa(n));
  const acciones = [['Ajustes: tema, letra, movimiento', 'data-abrir-ajustes'], ['Soporte técnico', 'data-abrir-soporte']].filter(([n]) => pasa(`${n} ayuda contraste letra tamaño oscuro`));
  if (paginas.length || acciones.length) grupos.push(['Páginas', [...paginas.map(([n, p, q]) => ({ h: href(p, null, q), a: n, b: '' })), ...acciones.map(([n, d]) => ({ h: '#', d, a: n, b: '' }))]]);
  const rs = S().res.filter(r => (admin || r.userId === S().me) && pasa(`${r.code} ${user(r.userId).name} ${lineasLargo(r).join(' ')} ${r.motivo}`)).slice(0, 6);
  if (rs.length && (t.length || true)) grupos.push(['Reservas', rs.map(r => ({ h: href('reserva', r.id), a: `${r.code} · ${user(r.userId).name}`, b: STATES[r.state][0], c: lineasTxt(r).join(' · ') }))]);
  if (admin) {
    const ar = S().items.filter(i => t.length && pasa(`${i.name} ${i.area} ${(i.units || []).map(u => u.code).join(' ')}`)).slice(0, 6);
    if (ar.length) grupos.push(['Inventario', ar.map(i => ({ h: href('articulo', i.id), a: i.name, b: i.area, c: (i.units || []).length ? `${i.units.length} unidades` : '' }))]);
    const us = S().users.filter(u => t.length && pasa(`${u.name} ${u.email}`)).slice(0, 6);
    if (us.length) grupos.push(['Cuentas', us.map(u => ({ h: href('cuenta', u.id), a: u.name, b: u.role, c: u.email }))]);
  }
  pal.querySelector('.pal-l').innerHTML = grupos.map(([g, l]) => `<div class="pal-g">${g}</div>${l.map(x => `<a class="pal-r" role="option" href="${x.h}" ${x.d || ''}><span><b>${esc(x.a)}</b>${x.c ? `<br><small>${esc(x.c)}</small>` : ''}</span><em>${esc(x.b || '')}</em></a>`).join('')}`).join('') || `<p class="pal-g">Nada coincide con «${esc(q)}»</p>`;
  pal.querySelector('a.pal-r')?.classList.add('on');
}
addEventListener('keydown', e => { if (X && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && X.S().view) { e.preventDefault(); abrirPaleta(); } });
document.addEventListener('click', e => {
  if (!X) return;
  if (e.target.closest('[data-paleta]')) return abrirPaleta();
  const dl = e.target.closest('[data-res-dl]');
  if (dl) { const r = X.S().res.find(x => x.id === dl.dataset.id); if (!r) return;
    if (dl.dataset.resDl === 'pdf') { const n = `comprobante-${r.code}.pdf`; E.bajar(n, pdfComprobantes([r])); X.toast(`Descargado: ${n}.`); }
    else { const n = `${r.code}.ics`; E.bajar(n, E.ics(eventosDe([r]), `Bodega COCOA · ${r.code}`)); X.toast(`Descargado: ${n}. Ábrelo para añadirlo a tu calendario.`); } }
  const im = e.target.closest('[data-exp-img]');
  if (im) { const svg = document.getElementById(im.dataset.expImg); if (!svg) return;
    E.imagen(svg, { titulo: im.dataset.nombre.replace(/-/g, ' '), mime: 'image/png' }).then(b => { const n = `${im.dataset.nombre}-${E.fechaArchivo()}.png`; E.bajar(n, b); X.toast(`Descargado: ${n}.`); }); }
});

// ---------- mis reservas (cuenta de estudiante o profesor) ----------
export function misReservasView() {
  const { S, esc, item, tag, STATES, HOLDING, day, hm, when, ago, user } = X, u = X.me(), mine = S().res.filter(r => r.userId === u.id);
  if (!mine.length) return `<div class="done"><div class="done-in"><h3>Todavía no tienes reservas</h3><p>Empieza por el catálogo: todo lo que necesitas va en una sola reserva.</p><a class="btn" href="${href('catalogo')}">Ir al catálogo</a></div></div>`;
  const left = r => { const m = Math.round((r.to - Date.now()) / 60e3);
    if (r.state === 'vencida') return `Vencida hace ${BA.duracion(m * 60e3)}: devuélvela ${new Date().getHours() * 60 + new Date().getMinutes() > 1040 ? 'mañana a primera hora' : 'hoy'}`;
    if (r.state === 'curso') return m <= 0 ? (-m < TOLERANCIA_DEVOLUCION / 60e3 ? `Ya es hora de devolver: tienes ${Math.max(1, Math.round(TOLERANCIA_DEVOLUCION / 60e3) + m)} min de margen` : `Debías devolverla hace ${lapso(-m * 60e3)}: devuélvela hoy`) : m < 60 ? `Faltan ${m} min para devolver` : `Devuelves ${day(r.to)} a las ${hm(r.to)}`;
    if (r.state === 'aprobada') return `Retiras ${day(r.from)} a las ${hm(r.from)}`;
    if (r.state === 'revision') return 'Por aprobar: te llega un correo cuando la bodega la apruebe';
    if (r.state === 'rechazada') return `Motivo: ${r.rejectReason || ''}`;
    return STATES[r.state][1]; };
  const lapso = BA.duracion;
  const foco = mine.find(r => r.state === 'vencida') || mine.filter(r => r.state === 'curso').sort((a, b) => a.to - b.to)[0] || mine.filter(r => r.state === 'aprobada').sort((a, b) => a.from - b.from)[0] || mine.find(r => r.state === 'revision');
  const cuenta = k => mine.filter(r => k.includes(r.state)).length;
  const hero = !foco ? `<section class="dc band"><div class="dc-b"><span class="lbl">Lo próximo</span><h2 class="big-h">No tienes nada pendiente</h2><small>Cuando reserves algo, aquí ves qué sigue y cuánto falta.</small><div class="acts"><a class="btn" href="${href('catalogo')}">Ir al catálogo</a></div></div></section>`
    : `<section class="dc ${foco.state === 'vencida' ? 'alert' : 'band'} foco"><div class="dc-b"><span class="lbl">Lo próximo · ${STATES[foco.state][0]}</span><h2 class="big-h">${esc(left(foco))}</h2><p>${esc(lineasTxt(foco).join(' · '))}</p>
      ${foco.state === 'revision' ? X.qrAprobar(foco) : `<div class="foco-n"><b class="fig">${foco.state === 'vencida' ? lapso(Date.now() - foco.to) : foco.state === 'curso' ? (foco.to > Date.now() ? lapso(foco.to - Date.now()) : 'Ya') : lapso(foco.from - Date.now())}</b><span>${foco.state === 'vencida' ? 'de retraso' : foco.state === 'curso' ? (foco.to > Date.now() ? 'para devolver' : 'es hora de devolver') : 'para retirar'}</span></div>`}
      <div class="acts"><a class="btn" href="${href('reserva', foco.id)}">Ver la reserva</a>${['aprobada', 'curso'].includes(foco.state) ? `<button class="btn-3" data-act="receipt" data-id="${foco.id}">Ver comprobante</button>` : ''}</div></div></section>`;
  const kp = `<div class="mini-kpis">${mk('Por aprobar', cuenta(['revision']), href('mis', null, { estado: 'revision' }))}${mk('Por retirar', cuenta(['aprobada']), href('mis', null, { estado: 'aprobada' }))}${mk('En curso', cuenta(['curso']), href('mis', null, { estado: 'curso' }))}${mk('Vencidas', cuenta(['vencida']), href('mis', null, { estado: 'vencida' }), cuenta(['vencida']) ? 'alert' : '')}${mk('Historial', cuenta(['devuelta', 'rechazada', 'cancelada', 'noretiro']), href('mis', null, { estado: 'devuelta,rechazada,cancelada,noretiro' }))}</div>`;
  // Al entrar se ven las activas y pendientes; el historial y todas, con su botón (revisión del autor del 16 de diciembre)
  const ACTIVAS = ['revision', 'aprobada', 'curso', 'vencida'], HIST = ['devuelta', 'rechazada', 'cancelada', 'noretiro'];
  const ver = R.q.get('estado') ? 'todas' : ['historial', 'todas'].includes(R.q.get('ver')) ? R.q.get('ver') : 'activas';
  const filasVer = ver === 'activas' ? mine.filter(r => ACTIVAS.includes(r.state)) : ver === 'historial' ? mine.filter(r => HIST.includes(r.state)) : mine;
  const verSeg = `<div class="mis-ver"><span class="seg2" role="group" aria-label="Qué reservas ver">${[['activas', 'Activas y pendientes', cuenta(ACTIVAS)], ['historial', 'Historial', cuenta(HIST)], ['todas', 'Todas', mine.length]].map(([k, t, c]) => `<a href="${href('mis', null, k === 'activas' ? {} : { ver: k })}" ${ver === k ? 'aria-current="true"' : ''}>${t} <small>${c}</small></a>`).join('')}</span></div>`;
  const d = { id: 'mis', titulo: 'Mis reservas', archivo: 'mis-reservas', filas: filasVer, clave: r => r.id, href: r => href('reserva', r.id), tam: 10, orden: porImportancia, placeholder: 'Buscar en mis reservas', vacio: ver === 'activas' ? 'No tienes reservas activas ni pendientes. Mira el historial, o reserva en el catálogo.' : 'Nada con esos filtros.',
    buscar: r => `${r.code} ${lineasLargo(r).join(' ')} ${r.motivo}`,
    cols: [{ k: 'codigo', t: 'Reserva', fija: true, v: r => `<a class="mono" href="${href('reserva', r.id)}">${r.code}</a>`, s: numCodigo, x: r => r.code }, { k: 'estado', t: 'Estado', v: r => tag(r.state), s: r => ORDEN.indexOf(r.state), x: r => STATES[r.state][0] },
      { k: 'que', t: 'Qué pediste', v: r => esc(lineasTxt(r).join(' · ')), s: r => lineasTxt(r)[0] || '', x: r => lineasLargo(r).join('; ') },
      { k: 'retiro', t: 'Retiro', v: r => `<span class="nm">${hm(r.from)}<small>${day(r.from)}</small></span>`, s: r => r.from, x: r => `${isoDia(new Date(r.from))} ${hm(r.from)}` }, { k: 'devolucion', t: 'Devolución', v: r => `<span class="nm">${hm(r.to)}<small>${day(r.to)}</small></span>`, s: r => r.to, x: r => `${isoDia(new Date(r.to))} ${hm(r.to)}` },
      { k: 'sig', t: 'Qué sigue', v: r => esc(left(r)), s: r => left(r), x: r => left(r) }, { k: 'motivo', t: 'Motivo', hide: true, v: r => esc(r.motivo), s: r => r.motivo }],
    facets: [{ k: 'estado', t: 'Estado', f: r => r.state, opts: () => ORDEN.map(v => ({ v, t: STATES[v][0] })) }],
    acciones: r => { const late = r.from - Date.now() < 36e5; return `${['aprobada', 'curso'].includes(r.state) ? `<button class="btn-3 sm" data-act="receipt" data-id="${r.id}">Comprobante</button>` : ''}${['revision', 'aprobada'].includes(r.state) && !late ? `<button class="btn-2 sm" data-act="cancel" data-id="${r.id}">Cancelar</button>` : ''}`; },
    exportes: [{ t: 'Calendario (.ics)', s: 'mis retiros y devoluciones', fn: rs => { const n = `mis-reservas-${E.fechaArchivo()}.ics`; E.bajar(n, E.ics(eventosDe(rs.filter(r => HOLDING.includes(r.state))), 'Mis reservas · Bodega COCOA')); X.toast(`Descargado: ${n}.`); } }] };
  return cabeza('Mis reservas', `Hola, ${esc(u.name.split(' ')[0])}. Aquí ves qué sigue y todo lo que has reservado.`, `<a class="btn" href="${href('catalogo')}">Nueva reserva</a>`) + `<div class="dt-main">${hero}${kp}${verSeg}${tabla(d)}${contactoBodega()}</div>`;
}
