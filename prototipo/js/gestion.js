// Páginas de gestión del administrador: inventario (artículos y unidades), cuentas y avisos. Cada lista es una tabla con
// búsqueda, filtros, orden, columnas y exportación (tabla.js); cada fila abre su propia página, y toda cifra de arriba
// lleva a la lista que la explica. Lo que cambia datos (guardar, archivar, marcar una unidad) lo hace admin.js.
import { R, href, ir, activo } from './ruta.js';
import { tabla } from './tabla.js';
import * as E from './exportar.js';
import * as ET from './etiquetas.js';
import { cabeza, accionesRapidas, bucket } from './paginas.js';
import * as AD from './admin.js';
import { calendario } from './disponibilidad.js';

let X;
export const init = ctx => { X = ctx; ET.init(ctx); };
const plural = (n, a, b) => `${n.toLocaleString('es-EC')} ${n === 1 ? a : b}`;
const MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const isoDia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Una cifra que filtra: lleva a su lista y, si es lo que se está viendo, se marca como elegida
const mk = (t, n, h, c = '') => `<${h ? 'a' : 'span'} class="mk ${c}" ${h ? `href="${h}"${activo(h) ? ' aria-current="true"' : ''}` : ''}><b>${n.toLocaleString('es-EC')}</b><span>${t}</span></${h ? 'a' : 'span'}>`;
const miga = (...p) => p.map((x, i) => (i < p.length - 1 ? `${x}<span>›</span>` : `<b>${x}</b>`)).join('');
const tipoT = { unidades: 'Equipo con unidades', kit: 'Kit', cantidad: 'Consumible o por cantidad', espacio: 'Espacio' };
const ESTADO_U = { ok: 'En servicio', mant: 'En mantenimiento', danada: 'Dañada' };

// qué unidades están afuera ahora y quién las tiene: se calcula una vez por dibujo
function ocupacion() {
  const { S, HOLDING } = X, m = new Map();
  for (const r of S().res) if (HOLDING.includes(r.state)) for (const l of r.lines) for (const c of l.units) { const antes = m.get(c); if (!antes || ['curso', 'vencida'].includes(r.state)) m.set(c, r); }
  return m;
}
function cifras(it, ocu) {
  const us = it.units || [], mant = us.filter(u => u.state === 'mant').length, dan = us.filter(u => u.state === 'danada').length;
  const total = it.type === 'cantidad' ? it.qty : it.type === 'espacio' ? (it.pcs ? it.pcs.length : 1) : us.length;
  const calle = us.filter(u => { const r = ocu.get(u.code); return r && ['curso', 'vencida'].includes(r.state); }).length;
  const libres = it.type === 'espacio' ? null : X.freeCount(it, Date.now(), Date.now() + 36e5);
  return { total, mant, dan, calle, libres, ok: it.type === 'cantidad' ? it.qty : us.filter(u => u.state === 'ok').length };
}
const pedidos = (res, id) => res.reduce((n, r) => n + r.lines.filter(l => l.itemId === id).reduce((a, l) => a + l.qty, 0) + r.spaces.filter(s => s.itemId === id).length, 0);
const thumb = it => X.photo(it, 'th');

// ================= inventario: artículos =================
export function inventarioView() {
  const { S, esc, CAT } = X, s = S(), items = s.items, res = s.res, ocu = ocupacion();
  const info = new Map(items.map(it => [it.id, cifras(it, ocu)])), ped = new Map(); for (const r of res) { for (const l of r.lines) ped.set(l.itemId, (ped.get(l.itemId) || 0) + l.qty); for (const sp of r.spaces) ped.set(sp.itemId, (ped.get(sp.itemId) || 0) + 1); }
  const cats = new Map(CAT.categorias.map(c => [c.id, c.name]));
  const d = {
    id: 'inventario', titulo: 'Inventario', archivo: 'inventario', filas: items, clave: i => i.id, href: i => href('articulo', i.id), seleccionable: true, tam: 25, orden: 'nombre',
    placeholder: 'Buscar por nombre, área o código de unidad', vacio: 'Todavía no hay artículos. Agrega el primero con «Nuevo artículo».',
    buscar: i => `${i.name} ${i.area} ${cats.get(i.cat) || ''} ${(i.units || []).map(u => u.code).join(' ')}`,
    cols: [
      { k: 'nombre', t: 'Artículo', fija: true, v: i => `<span class="nm thumbed">${thumb(i)}<span><a href="${href('articulo', i.id)}">${esc(i.name)}</a><small>${esc(cats.get(i.cat) || '')}${i.custom ? ' · agregado por la bodega' : ''}</small></span></span>`, s: i => i.name },
      { k: 'tipo', t: 'Tipo', v: i => tipoT[i.type] || i.type, s: i => tipoT[i.type] },
      { k: 'cat', t: 'Categoría', hide: true, v: i => esc(cats.get(i.cat) || ''), s: i => cats.get(i.cat) || '' },
      { k: 'area', t: 'Área', v: i => esc(i.area), s: i => i.area },
      { k: 'total', t: 'Unidades', num: true, v: i => { const c = info.get(i.id); return i.type === 'espacio' ? (i.pcs ? `${c.total} PC` : '1 cupo') : c.total.toLocaleString('es-EC'); }, s: i => info.get(i.id).total },
      { k: 'libres', t: 'Libres ahora', num: true, v: i => { const c = info.get(i.id); return c.libres == null ? '—' : `<span class="minibar"><i style="width:${c.total ? c.libres / c.total * 100 : 0}%"></i></span>${c.libres}`; }, s: i => info.get(i.id).libres ?? -1 },
      { k: 'calle', t: 'Prestadas ahora', num: true, v: i => { const c = info.get(i.id).calle; return c ? `<a href="${href('unidades', null, { articulo: i.id, estado: 'prestada' })}">${c}</a>` : '0'; }, s: i => info.get(i.id).calle },
      { k: 'fuera', t: 'Fuera de servicio', num: true, v: i => { const c = info.get(i.id), n = c.mant + c.dan; return n ? `<a href="${href('unidades', null, { articulo: i.id, estado: 'mant,danada' })}"><span class="pill warn">${n}</span></a>` : '0'; }, s: i => info.get(i.id).mant + info.get(i.id).dan },
      { k: 'pedidos', t: 'Pedidos', num: true, v: i => (ped.get(i.id) || 0).toLocaleString('es-EC'), s: i => ped.get(i.id) || 0 },
      { k: 'estado', t: 'Estado', v: i => i.hidden ? '<span class="pill mute">Retirado del catálogo</span>' : '<span class="pill ok">Publicado</span>', s: i => (i.hidden ? 1 : 0), x: i => (i.hidden ? 'Retirado' : 'Publicado') },
      { k: 'desc', t: 'Descripción', solo: true, x: i => i.desc || '' }, { k: 'inc', t: 'Incluye', solo: true, x: i => (i.includes || []).join('; ') }, { k: 'codigos', t: 'Códigos de unidad', solo: true, x: i => (i.units || []).map(u => u.code).join(' ') },
      { k: 'id', t: 'Identificador', solo: true, x: i => i.id },
    ],
    facets: [
      { k: 'cat', t: 'Categoría', f: i => i.cat, opts: () => CAT.categorias.map(c => ({ v: c.id, t: c.name })) },
      { k: 'tipo', t: 'Tipo', f: i => i.type, opts: () => Object.entries(tipoT).map(([v, t]) => ({ v, t })) },
      { k: 'area', t: 'Área', f: i => i.area, opts: () => [...new Set(items.map(i => i.area))].sort((a, b) => a.localeCompare(b, 'es')).map(v => ({ v, t: v })) },
      { k: 'estado', t: 'Estado', f: i => { const c = info.get(i.id), o = [i.hidden ? 'retirado' : 'publicado']; if (c.mant) o.push('mant'); if (c.dan) o.push('danada'); if (c.libres === 0) o.push('sinlibres'); if (c.calle) o.push('calle'); return o; },
        opts: () => [{ v: 'publicado', t: 'Publicado' }, { v: 'retirado', t: 'Retirado del catálogo' }, { v: 'mant', t: 'Con unidades en mantenimiento' }, { v: 'danada', t: 'Con unidades dañadas' }, { v: 'sinlibres', t: 'Sin unidades libres ahora' }, { v: 'calle', t: 'Con unidades en la calle' }] },
      { k: 'foto', t: 'Foto', f: i => (i.img || i.src ? 'si' : 'no'), opts: () => [{ v: 'si', t: 'Con foto' }, { v: 'no', t: 'Sin foto' }] },
    ],
    bulk: [{ t: 'Retirar del catálogo', peligro: true, fn: (rs, limpiar) => { AD.ocultarArticulos(rs.map(r => r.id), true); limpiar(); } }, { t: 'Publicar de nuevo', fn: (rs, limpiar) => { AD.ocultarArticulos(rs.map(r => r.id), false); limpiar(); } }],
    exportes: [{ t: 'Fichas (PDF)', s: 'una hoja por artículo, con sus unidades', fn: rs => { const n = `fichas-inventario-${E.fechaArchivo()}.pdf`; E.bajar(n, pdfFichas(rs, ocu)); X.toast(`Descargado: ${n} (${plural(rs.length, 'ficha', 'fichas')}).`); } },
      { t: 'Unidades (Excel)', s: 'una fila por unidad con su estado y quién la tiene', fn: rs => { const { cols, filas } = filasUnidades(rs, ocu); const n = `unidades-${E.fechaArchivo()}.xlsx`; E.bajar(n, E.xlsx(cols, filas, 'Unidades')); X.toast(`Descargado: ${n} (${plural(filas.length, 'unidad', 'unidades')}).`); } }],
  };
  const vis = items.filter(i => !i.hidden), cs = [...info.values()], sum = k => cs.reduce((a, c) => a + c[k], 0);
  const kp = `<div class="mini-kpis">${mk('Artículos', vis.length, href('inventario'))}${mk('Unidades en servicio', sum('ok'), href('unidades', null, { estado: 'ok' }))}${mk('Prestadas ahora', sum('calle'), href('unidades', null, { estado: 'prestada' }))}${mk('En mantenimiento', sum('mant'), href('unidades', null, { estado: 'mant' }), sum('mant') ? 'alert' : '')}${mk('Dañadas', sum('dan'), href('unidades', null, { estado: 'danada' }))}${mk('Retirados', items.length - vis.length, href('inventario', null, { estado: 'retirado' }))}</div>`;
  // Pestañas por tipo: unidad suelta, kit, consumible o espacio se distinguen de un vistazo (el filtro «Tipo» de la tabla)
  const tq = R.q.get('tipo') || '', nT = t => items.filter(i => !i.hidden && (!t || i.type === t)).length;
  const pestanas = `<nav class="cat-tabs inv-tabs" aria-label="Tipo de artículo">${[['', 'Todo'], ['unidades', 'Equipos con unidades'], ['kit', 'Kits'], ['cantidad', 'Consumibles'], ['espacio', 'Espacios']].map(([v, t]) => `<a href="${href('inventario', null, { tipo: v })}" ${tq === v ? 'aria-current="page"' : ''}>${t} <span>${nT(v).toLocaleString('es-EC')}</span></a>`).join('')}</nav>`;
  const re = AD.ui.reasign;
  const nuevo = R.q.get('nuevo') ? `<section class="dc"><header><h2>Artículo nuevo</h2></header><div class="dc-b">${AD.articleForm()}</div></section>` : '';
  return cabeza('Inventario', `${plural(vis.length, 'artículo', 'artículos')} publicados. Toca una cifra para ver exactamente qué la forma.`,
      `<button type="button" class="btn-3" data-completa="Traer los datos del sistema anterior en un paso" data-completa-d="El inventario, las cuentas y el historial del sistema que usa hoy la bodega pasan a la plataforma de una sola vez, sin copiar nada a mano.">Traer del sistema anterior</button><a class="btn-3" href="${href('unidades')}">Ver unidades</a><a class="btn-2" href="${href('inventario', null, { etiquetas: 1 })}">Etiquetas QR</a><a class="btn" href="${href('inventario', null, { nuevo: 1 })}">Nuevo artículo</a>`) +
    `<div class="dt-main">${kp}${re ? AD.reasignView(re) : ''}${nuevo}${R.q.get('etiquetas') ? ET.etiquetasView() : ''}${pestanas}${tabla(d)}</div>`;
}
function filasUnidades(items, ocu) {
  const { user } = X;
  return { cols: ['Código', 'Artículo', 'Categoría', 'Área', 'Estado', 'Quién la tiene', 'Reserva', 'Devuelve', 'N.º de serie'],
    filas: items.flatMap(it => (it.units || []).map(u => { const r = ocu.get(u.code); return [u.code, it.name, X.CAT.categorias.find(c => c.id === it.cat)?.name || '', it.area, ESTADO_U[u.state] || u.state, r ? user(r.userId).name : '', r?.code || '', r ? `${isoDia(new Date(r.to))} ${X.hm(r.to)}` : '', u.serial || '']; })) };
}
// Ficha de cada artículo, en PDF
function pdfFichas(items, ocu) {
  const d = E.pdfDoc({ ancho: 210, alto: 297, titulo: 'Fichas de inventario · Bodega COCOA' });
  for (const it of items) {
    const p = d.pagina(), mx = 16; p.caja(0, 0, 210, 8, { relleno: '#E11B22' }); p.texto(mx, 22, 'USFQ · BODEGA COCOA · INVENTARIO', { size: 10, neg: true }); p.texto(mx, 34, it.name, { size: 20, neg: true, max: 178 });
    p.texto(mx, 42, `${tipoT[it.type] || ''} · ${it.area} · ${X.CAT.categorias.find(c => c.id === it.cat)?.name || ''}`, { size: 10, color: '#4F555B' });
    let y = 54; if (it.desc) { p.texto(mx, y, it.desc, { size: 10, max: 178 }); y += 10; }
    if (it.includes?.length) { p.texto(mx, y, 'INCLUYE', { size: 8, neg: true, color: '#4F555B' }); y += 5; for (const l of it.includes.slice(0, 12)) { p.texto(mx + 3, y, '· ' + l, { size: 10, max: 170 }); y += 5.5; } y += 4; }
    const us = it.units || [];
    if (us.length) { p.caja(mx, y - 5, 178, 8, { relleno: '#000000' }); ['CÓDIGO', 'ESTADO', 'QUIÉN LA TIENE'].forEach((t, i) => p.texto(mx + 2 + [0, 40, 90][i], y, t, { size: 8, neg: true, color: '#FFFFFF' }));
      for (const [i, u] of us.slice(0, 40).entries()) { y += 7; if (y > 270) break; if (i % 2) p.caja(mx, y - 4.5, 178, 7, { relleno: '#F0F0F0' }); const r = ocu.get(u.code); p.texto(mx + 2, y, u.code, { size: 9.5, neg: true }); p.texto(mx + 42, y, ESTADO_U[u.state] || u.state, { size: 9.5 }); p.texto(mx + 92, y, r ? `${X.user(r.userId).name} · ${r.code}` : '—', { size: 9.5, max: 84 }); } }
    else p.texto(mx, y, it.type === 'cantidad' ? `Cantidad total: ${it.qty}` : it.pcs ? `${it.pcs.length} computadoras` : 'Espacio: un cupo por franja', { size: 11, neg: true });
    p.linea(mx, 280, 194, 280, { color: '#A9ADB1' }); p.texto(mx, 285, `Generado el ${E.fechaArchivo()}`, { size: 7.5, color: '#4F555B' });
  }
  return d.blob();
}

// ================= inventario: unidades (una fila por unidad física) =================
export function unidadesView() {
  const { S, esc, CAT } = X, items = S().items, ocu = ocupacion(), cats = new Map(CAT.categorias.map(c => [c.id, c.name]));
  const filas = items.filter(i => i.units).flatMap(it => it.units.map(u => ({ u, it, r: ocu.get(u.code) })));
  const enCalle = f => f.r && ['curso', 'vencida'].includes(f.r.state);
  const d = {
    id: 'unidades', titulo: 'Unidades', archivo: 'unidades', filas, clave: f => f.u.code, href: f => href('articulo', f.it.id), seleccionable: true, tam: 50, orden: 'codigo',
    placeholder: 'Buscar por código, serie, equipo o persona', vacio: 'No hay unidades con esos filtros.',
    buscar: f => `${f.u.code} ${f.u.serial || ''} ${f.it.name} ${f.it.area} ${f.r ? X.user(f.r.userId).name + ' ' + f.r.code : ''}`,
    cols: [
      { k: 'codigo', t: 'Código', fija: true, v: f => `<a class="mono" href="${href('articulo', f.it.id)}">${esc(f.u.code)}</a>`, s: f => f.u.code },
      { k: 'articulo', t: 'Artículo', v: f => `<a href="${href('articulo', f.it.id)}">${esc(f.it.name)}</a>`, s: f => f.it.name },
      { k: 'estado', t: 'Estado', v: f => `<span class="pill ${f.u.state === 'ok' ? 'mute' : 'warn'}">${ESTADO_U[f.u.state]}</span>`, s: f => f.u.state, x: f => ESTADO_U[f.u.state] },
      { k: 'ubic', t: 'Dónde está', v: f => f.r ? `<span class="nm"><a href="${href('reserva', f.r.id)}">${enCalle(f) ? 'Prestada a ' : 'Apartada para '}${esc(X.user(f.r.userId).name)}</a><small>${f.r.code} · vuelve ${X.when(f.r.to)}</small></span>` : 'En la bodega', s: f => (f.r ? X.user(f.r.userId).name : ''), x: f => (f.r ? `${enCalle(f) ? 'Prestada a' : 'Apartada para'} ${X.user(f.r.userId).name} (${f.r.code})` : 'En la bodega') },
      { k: 'serie', t: 'N.º de serie', v: f => (f.u.serial ? `<span class="mono">${esc(f.u.serial)}</span>` : '<small>—</small>'), s: f => f.u.serial || '', x: f => f.u.serial || '' },
      { k: 'cat', t: 'Categoría', hide: true, v: f => esc(cats.get(f.it.cat) || ''), s: f => cats.get(f.it.cat) || '' }, { k: 'area', t: 'Área', hide: true, v: f => esc(f.it.area), s: f => f.it.area },
    ],
    facets: [
      { k: 'estado', t: 'Estado', f: f => [f.u.state, enCalle(f) ? 'prestada' : f.r ? 'apartada' : 'bodega'], opts: () => [{ v: 'ok', t: 'En servicio' }, { v: 'mant', t: 'En mantenimiento' }, { v: 'danada', t: 'Dañada' }, { v: 'prestada', t: 'En la calle (prestada)' }, { v: 'apartada', t: 'Apartada para una reserva' }, { v: 'bodega', t: 'En la bodega, libre' }] },
      { k: 'articulo', t: 'Artículo', f: f => f.it.id, opts: () => items.filter(i => i.units).map(i => ({ v: i.id, t: i.name })).sort((a, b) => a.t.localeCompare(b.t, 'es')) },
      { k: 'cat', t: 'Categoría', f: f => f.it.cat, opts: () => CAT.categorias.map(c => ({ v: c.id, t: c.name })) },
      { k: 'area', t: 'Área', f: f => f.it.area, opts: () => [...new Set(items.map(i => i.area))].sort((a, b) => a.localeCompare(b, 'es')).map(v => ({ v, t: v })) },
    ],
    bulk: [{ t: 'Marcar en servicio', fn: (fs, l) => { AD.marcarUnidades(fs.map(f => f.u.code), 'ok'); l(); } }, { t: 'Marcar en mantenimiento', fn: (fs, l) => { AD.marcarUnidades(fs.map(f => f.u.code), 'mant'); l(); } }, { t: 'Marcar dañada', peligro: true, fn: (fs, l) => { AD.marcarUnidades(fs.map(f => f.u.code), 'danada'); l(); } }],
  };
  const n = k => filas.filter(f => (k === 'calle' ? enCalle(f) : f.u.state === k)).length;
  const kp = `<div class="mini-kpis">${mk('Unidades', filas.length, href('unidades'))}${mk('En servicio', n('ok'), href('unidades', null, { estado: 'ok' }))}${mk('Prestadas ahora', n('calle'), href('unidades', null, { estado: 'prestada' }))}${mk('En mantenimiento', n('mant'), href('unidades', null, { estado: 'mant' }), n('mant') ? 'alert' : '')}${mk('Dañadas', n('danada'), href('unidades', null, { estado: 'danada' }))}</div>`;
  const art = R.q.get('articulo');
  return cabeza('Unidades', art ? `Solo las de <a href="${href('articulo', art)}">${esc(X.item(art)?.name || art)}</a>. <a href="${href('unidades')}">Ver todas</a>` : 'Cada equipo físico, con su código, su estado y quién lo tiene. Marca varias a la vez para cambiar su estado.', `<a class="btn-3" href="${href('inventario')}">Ver artículos</a>`,
    miga(`<a href="${href('inventario')}">Inventario</a>`, 'Unidades')) + `<div class="dt-main">${kp}${tabla(d)}</div>`;
}

// ================= un artículo =================
export function articuloView(id) {
  const { S, esc, photo, CAT, item } = X, it = item(id), s = S(), ocu = ocupacion();
  if (!it) return cabeza('Artículo no encontrado', `No existe «${esc(id)}» en el inventario.`, `<a class="btn" href="${href('inventario')}">Volver al inventario</a>`);
  const c = cifras(it, ocu), cat = CAT.categorias.find(k => k.id === it.cat);
  const mias = s.res.filter(r => r.lines.some(l => l.itemId === id) || r.spaces.some(sp => sp.itemId === id));
  // Tocar un día abre ese día en el calendario de la bodega
  const disp = calendario(it, X, { semanas: 4, celda: d => ({ etiqueta: 'a', attrs: `href="${href('calendario', null, { vista: 'dia', fecha: isoDia(d) })}"` }) });
  const unidades = (it.units || []);
  const AHORA = { libre: 'En la bodega', prestada: 'Prestada', mant: 'En mantenimiento', danada: 'Dañada' };
  const ahoraDe = u => u.state !== 'ok' ? u.state : ocu.get(u.code) && ['curso', 'vencida'].includes(ocu.get(u.code).state) ? 'prestada' : 'libre';
  const aqui = v => unidades.length ? href('articulo', id, v ? { u_ahora: v } : {}) : '';
  const dU = { id: 'art-unidades', pref: 'u_', titulo: `Unidades de ${it.name}`, archivo: `unidades-${id}`, filas: unidades, clave: u => u.code, tam: 10, orden: 'codigo', placeholder: 'Buscar una unidad', buscar: u => `${u.code} ${u.serial || ''}`,
    cols: [{ k: 'codigo', t: 'Código', fija: true, v: u => `<span class="mono"><b>${esc(u.code)}</b></span>`, s: u => u.code },
      { k: 'estado', t: 'Estado', v: u => `<select data-adm-change="ustate" data-id="${esc(it.id)}" data-code="${esc(u.code)}" aria-label="Estado de ${esc(u.code)}">${Object.entries(ESTADO_U).map(([k, v]) => `<option value="${k}" ${u.state === k ? 'selected' : ''}>${v}</option>`).join('')}</select>`, s: u => u.state, x: u => ESTADO_U[u.state] },
      { k: 'donde', t: 'Dónde está', v: u => { const r = ocu.get(u.code); return r ? `<a href="${href('reserva', r.id)}">${esc(X.user(r.userId).name)}</a> <small>${r.code} · vuelve ${X.when(r.to)}</small>` : 'En la bodega'; }, s: u => (ocu.get(u.code) ? 1 : 0), x: u => { const r = ocu.get(u.code); return r ? `${X.user(r.userId).name} (${r.code})` : 'En la bodega'; } },
      { k: 'serie', t: 'N.º de serie', v: u => (u.serial ? `<span class="mono">${esc(u.serial)}</span>` : '—'), s: u => u.serial || '' }],
    // «Ahora» une el estado de la unidad y dónde está: las cifras de arriba filtran esta tabla aquí mismo (u_ahora=…)
    facets: [{ k: 'ahora', t: 'Ahora', f: ahoraDe, opts: () => Object.entries(AHORA).map(([v, t]) => ({ v, t })) }, { k: 'estado', t: 'Estado', f: u => u.state, opts: () => Object.entries(ESTADO_U).map(([v, t]) => ({ v, t })) }],
    vacioFiltro: 'Ninguna unidad así', vacio: 'Este artículo no tiene unidades con código.' };
  const dR = { id: 'art-reservas', pref: 'r_', titulo: `Reservas de ${it.name}`, archivo: `reservas-${id}`, filas: mias, clave: r => r.id, href: r => href('reserva', r.id), tam: 8, orden: '-retiro', placeholder: 'Buscar una reserva', vacio: 'Nadie lo ha reservado todavía.', buscar: r => `${r.code} ${X.user(r.userId).name}`,
    cols: [{ k: 'codigo', t: 'Reserva', fija: true, v: r => `<a class="mono" href="${href('reserva', r.id)}">${r.code}</a>`, s: r => r.code }, { k: 'estado', t: 'Estado', v: r => X.tag(r.state), s: r => r.state, x: r => X.STATES[r.state][0] },
      { k: 'persona', t: 'Persona', v: r => `<a href="${href('cuenta', r.userId)}">${esc(X.user(r.userId).name)}</a>`, s: r => X.user(r.userId).name }, { k: 'retiro', t: 'Retiro', v: r => X.when(r.from), s: r => r.from, x: r => `${isoDia(new Date(r.from))} ${X.hm(r.from)}` },
      { k: 'devolucion', t: 'Devolución', v: r => X.when(r.to), s: r => r.to, x: r => `${isoDia(new Date(r.to))} ${X.hm(r.to)}` }, { k: 'cant', t: 'Cantidad', num: true, v: r => (r.lines.find(l => l.itemId === id)?.qty || 1), s: r => r.lines.find(l => l.itemId === id)?.qty || 1 }],
    facets: [{ k: 'estado', t: 'Estado', f: r => r.state, opts: () => Object.entries(X.STATES).map(([v, t]) => ({ v, t: t[0] })) }] };
  // Cada cifra filtra la tabla de unidades de esta misma página; «Reservas» lleva a sus reservas
  const total = c.total, kp = `<div class="mini-kpis">${mk(it.type === 'espacio' ? 'Cupos' : 'Unidades', total, aqui(''))}${it.type === 'espacio' ? '' : mk('En la bodega', unidades.length ? unidades.filter(u => ahoraDe(u) === 'libre').length : c.libres ?? 0, aqui('libre'))}${mk('Prestadas ahora', c.calle, aqui('prestada'))}${mk('En mantenimiento', c.mant, aqui('mant'), c.mant ? 'alert' : '')}${mk('Dañadas', c.dan, aqui('danada'))}${mk('Reservas', mias.length, href('reservas', null, { articulo: id }))}</div>`;
  const cats = CAT.categorias, estaEdit = true;
  const qty = it.type === 'cantidad' ? `<div class="stepper"><button data-adm="qty" data-id="${esc(it.id)}" data-d="-1" aria-label="Uno menos" ${it.qty <= 0 ? 'disabled' : ''}>−</button><b>${it.qty}</b><button data-adm="qty" data-id="${esc(it.id)}" data-d="1" aria-label="Uno más">+</button><span>en total</span></div>` : '';
  const form = `<form class="fm" data-adm-form="inv-edit" data-id="${esc(it.id)}"><label>Nombre<input name="name" value="${esc(it.name)}" required></label><label>Área<input name="area" value="${esc(it.area)}"></label>
      ${it.type !== 'espacio' ? `<label>Categoría<select name="cat">${cats.filter(k => k.id !== 'espacios').map(k => `<option value="${esc(k.id)}" ${it.cat === k.id ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select></label>` : `<label>Quién lo reserva<select name="who"><option value="todos" ${it.who !== 'profesores' ? 'selected' : ''}>Estudiantes y profesores</option><option value="profesores" ${it.who === 'profesores' ? 'selected' : ''}>Solo profesores</option></select></label>${it.pcs?.length ? `<label>Computadoras por estudiante <small>los profesores eligen las que quieran o todo el espacio</small><input name="maxPcsEstudiante" type="number" min="1" max="${it.pcs.length}" value="${it.maxPcsEstudiante || 1}"></label>` : ''}`}
      <label class="wide-f">Descripción<textarea name="desc" rows="2">${esc(it.desc || '')}</textarea></label>
      ${it.type === 'kit' || it.type === 'unidades' ? `<label class="wide-f">${it.type === 'kit' ? 'Lista del kit' : 'Qué incluye'} <small>una línea por accesorio; se revisa al devolver</small><textarea name="includes" rows="3">${esc((it.includes || []).join('\n'))}</textarea></label>` : ''}
      <div class="row"><button class="btn">Guardar cambios</button></div></form>`;
  const agregar = unidades.length || it.type === 'unidades' || it.type === 'kit' ? `<form class="row-form" data-adm-form="unit-add" data-id="${esc(it.id)}"><label>Agregar una unidad<input name="code" placeholder="Código, por ejemplo ${esc(unidades.at(-1)?.code || 'FX3-05')}" autocomplete="off"></label><button class="btn-2">Agregar unidad</button>${it.type === 'kit' ? `<button type="button" class="btn-2" data-adm="kit-otro" data-id="${esc(it.id)}">Agregar otro kit igual</button>` : ''}</form>${AD.ui.invErr ? `<p class="err" role="alert">${AD.ui.invErr}</p>` : ''}` : '';
  return `<nav class="crumbs">${miga(`<a href="${href('inventario')}">Inventario</a>`, esc(it.name))}</nav>
    <header class="big pg"><h1>${esc(it.name)}</h1>${it.hidden ? '<span class="pill mute">Retirado del catálogo</span>' : '<span class="pill ok">Publicado</span>'}<p>${esc(cat?.name || '')} · ${esc(it.area)} · ${tipoT[it.type] || ''}</p>
      <span class="pg-act">${it.hidden ? `<button class="btn" data-adm="inv-show" data-id="${esc(it.id)}">Publicar de nuevo</button>` : `<button class="btn-2" data-adm="inv-hide" data-id="${esc(it.id)}">Retirar del catálogo</button>`}<button class="btn-3" data-art-pdf="${esc(it.id)}">Ficha (PDF)</button></span></header>
    ${AD.ui.reasign ? AD.reasignView(AD.ui.reasign) : ''}<div class="dt-main">${kp}
    <div class="dt"><div class="dt-main"><section class="dc"><header><h2>Disponibilidad de las próximas cuatro semanas</h2><a class="d-all" href="${href('calendario')}">Calendario →</a></header><div class="dc-b"><p class="small">Toca un día para verlo en el calendario.</p>${disp}</div></section>
      ${unidades.length ? tabla(dU) : ''}${tabla(dR)}</div>
      <aside class="dt-side"><section class="dc"><div class="dc-b art-top2">${photo(it)}${it.desc ? `<p>${esc(it.desc)}</p>` : ''}${it.includes?.length ? `<p class="small"><b>Incluye:</b> ${it.includes.map(esc).join(' · ')}</p>` : ''}${qty}</div></section>
        ${AD.conectadosView(it)}
        <section class="dc"><header><h2>Editar</h2></header><div class="dc-b">${form}${agregar}</div></section></aside></div></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-art-pdf]'); if (!b || !X) return; const it = X.item(b.dataset.artPdf), n = `ficha-${E.nombreSeguro(it.name)}.pdf`; E.bajar(n, pdfFichas([it], ocupacion())); X.toast(`Descargado: ${n}.`); });

// ================= cuentas =================
const egresoPrev = u => { const d = new Date(`${AD.ingreso(u)}T12:00`); return new Date(d.getFullYear() + 4, d.getMonth(), d.getDate()); };
const ROL = { estudiante: 'Estudiante', profesor: 'Profesor', admin: 'Administrador' }, EST = { activo: 'Activa', bloqueado: 'Bloqueada', suspendido: 'Suspendida', baja: 'Archivada' };
export function cuentasView() {
  const { S, esc, stars, HOLDING } = X, s = S(), us = s.users, res = s.res;
  const abiertas = u => res.filter(r => r.userId === u.id && HOLDING.includes(r.state)).length;
  const d = {
    id: 'cuentas', titulo: 'Cuentas', archivo: 'cuentas', filas: us, clave: u => u.id, href: u => href('cuenta', u.id), seleccionable: true, tam: 25, orden: 'nombre',
    placeholder: 'Buscar por nombre o correo', vacio: 'Todavía no hay cuentas. Crea la primera con «Nueva cuenta».', buscar: u => `${u.name} ${u.email} ${ROL[u.role] || ''}`,
    cols: [
      { k: 'nombre', t: 'Nombre', fija: true, v: u => `<span class="nm"><a href="${href('cuenta', u.id)}">${esc(u.name)}</a><small>${esc(u.email)}</small></span>`, s: u => u.name, x: u => u.name },
      { k: 'rol', t: 'Rol', v: u => ROL[u.role] || u.role, s: u => ROL[u.role] },
      { k: 'estado', t: 'Estado', v: u => `<span class="pill ${u.state === 'activo' ? 'mute' : 'warn'}">${EST[u.state] || u.state}</span>${AD.sugerencia(u) ? ' <span class="pill pend">Posible egreso</span>' : ''}`, s: u => u.state, x: u => EST[u.state] || u.state },
      { k: 'clave', t: 'Contraseña', v: u => AD.clave(u).estado === 'pendiente' ? `<span class="pill warn">Sin cambiar</span><small class="blk">correo ${X.ago(AD.clave(u).enviada)}</small>` : '<span class="pill mute">Ya la cambió</span>', s: u => AD.clave(u).estado, x: u => AD.clave(u).estado === 'pendiente' ? 'Sin cambiar' : 'Cambiada' },
      { k: 'puntaje', t: 'Puntaje', num: true, v: u => (u.stars == null ? '—' : stars(u.stars)), s: u => u.stars ?? -1, x: u => u.stars ?? '' },
      { k: 'ingreso', t: 'Ingreso', v: u => { const d = new Date(`${AD.ingreso(u)}T12:00`); return `${MES3[d.getMonth()]} ${d.getFullYear()}`; }, s: u => AD.ingreso(u), x: u => AD.ingreso(u) },
      { k: 'sem', t: 'Semestre', num: true, v: u => (u.role === 'admin' ? '—' : `${AD.tiempo(u).sem}.º`), s: u => AD.tiempo(u).sem, x: u => AD.tiempo(u).sem },
      { k: 'egreso', t: 'Egreso previsto', v: u => { const d = egresoPrev(u); return u.role === 'estudiante' ? `${MES3[d.getMonth()]} ${d.getFullYear()}` : '—'; }, s: u => (u.role === 'estudiante' ? isoDia(egresoPrev(u)) : '9999'), x: u => (u.role === 'estudiante' ? isoDia(egresoPrev(u)) : '') },
      { k: 'abiertas', t: 'Reservas abiertas', num: true, v: u => { const n = abiertas(u); return n ? `<a href="${href('reservas', null, { persona: u.id })}">${n}</a>` : '0'; }, s: u => abiertas(u) },
      { k: 'inc', t: 'Incidencias', num: true, hide: true, v: u => (u.incidents || []).length, s: u => (u.incidents || []).length },
      { k: 'wa', t: 'WhatsApp', hide: true, v: u => (u.wa ? `<a href="${X.wa(u)}" target="_blank" rel="noopener">${esc(u.wa)}</a>` : '—'), s: u => u.wa || '' },
      { k: 'correo', t: 'Correo', solo: true, x: u => u.email }, { k: 'dias', t: 'Tiempo en el sistema', solo: true, x: u => AD.tiempo(u).texto },
    ],
    facets: [
      { k: 'rol', t: 'Rol', f: u => u.role, opts: () => Object.entries(ROL).map(([v, t]) => ({ v, t })) },
      { k: 'estado', t: 'Estado', f: u => u.state, opts: () => Object.entries(EST).map(([v, t]) => ({ v, t })) },
      { k: 'clave', t: 'Contraseña', f: u => AD.clave(u).estado, opts: () => [{ v: 'pendiente', t: 'Todavía no la cambian' }, { v: 'cambiada', t: 'Ya la cambiaron' }] },
      { k: 'egreso', t: 'Sugerencia de egreso', f: u => (AD.sugerencia(u) ? 'si' : 'no'), opts: () => [{ v: 'si', t: 'Con posible egreso' }, { v: 'no', t: 'Sin sugerencia' }] },
      { k: 'ingreso', t: 'Año de ingreso', f: u => AD.ingreso(u).slice(0, 4), opts: () => [...new Set(us.map(u => AD.ingreso(u).slice(0, 4)))].sort().reverse().map(v => ({ v, t: v })) },
      { k: 'sale', t: 'Egreso previsto (año)', f: u => (u.role === 'estudiante' ? String(egresoPrev(u).getFullYear()) : ''), opts: () => [...new Set(us.filter(u => u.role === 'estudiante').map(u => String(egresoPrev(u).getFullYear())))].sort().map(v => ({ v, t: v })) },
      { k: 'abiertas', t: 'Reservas', f: u => (abiertas(u) ? 'con' : 'sin'), opts: () => [{ v: 'con', t: 'Con reservas abiertas' }, { v: 'sin', t: 'Sin reservas abiertas' }] },
    ],
    bulk: [{ t: 'Archivar', peligro: true, fn: (rs, l) => { AD.archivarCuentas(rs.map(u => u.id)); l(); } }, { t: 'Restaurar', fn: (rs, l) => { AD.restaurarCuentas(rs.map(u => u.id)); l(); } }],
  };
  const act = us.filter(u => u.state === 'activo').length, sug = us.filter(u => AD.sugerencia(u)).length, restr = us.filter(u => ['bloqueado', 'suspendido'].includes(u.state)).length, arch = us.filter(u => u.state === 'baja').length;
  const kp = `<div class="mini-kpis">${mk('Cuentas', us.length, href('cuentas'))}${mk('Activas', act, href('cuentas', null, { estado: 'activo' }))}${mk('Con posible egreso', sug, href('cuentas', null, { egreso: 'si' }), sug ? 'alert' : '')}${mk('Bloqueadas o suspendidas', restr, href('cuentas', null, { estado: 'bloqueado,suspendido' }))}${mk('Archivadas', arch, href('cuentas', null, { estado: 'baja' }))}</div>`;
  const nuevo = R.q.get('nuevo') ? `<section class="dc"><header><h2>Cuenta nueva</h2></header><div class="dc-b">${AD.accountForm()}</div></section>` : '';
  return cabeza('Cuentas', 'Estudiantes, profesores y administradores. Ordena por egreso previsto para ver quién se gradúa primero.', `<button type="button" class="btn-3" data-completa="Traer los datos del sistema anterior en un paso" data-completa-d="El inventario, las cuentas y el historial del sistema que usa hoy la bodega pasan a la plataforma de una sola vez, sin copiar nada a mano.">Traer del sistema anterior</button><a class="btn" href="${href('cuentas', null, { nuevo: 1 })}">Nueva cuenta</a>`) +
    `<div class="dt-main">${kp}${nuevo}${tabla(d)}<p class="small">Cada semestre entran unos 45 estudiantes y se quedan unos 4 años. El sistema solo aconseja: archivar es siempre decisión tuya y se deshace con «Restaurar»; archivar conserva el historial.</p></div>`;
}

// ================= una cuenta =================
export function cuentaView(id) {
  const { S, esc, stars, HOLDING, wa } = X, s = S(), u = s.users.find(x => x.id === id);
  if (!u) return cabeza('Cuenta no encontrada', `No existe la cuenta ${esc(id)}.`, `<a class="btn" href="${href('cuentas')}">Volver a las cuentas</a>`);
  const t = AD.tiempo(u), sg = AD.sugerencia(u), yo = u.id === X.me().id, mias = s.res.filter(r => r.userId === u.id), bad = u.state !== 'activo';
  const dR = { id: 'cta-reservas', pref: 'r_', titulo: `Reservas de ${u.name}`, archivo: `reservas-${E.nombreSeguro(u.name)}`, filas: mias, clave: r => r.id, href: r => href('reserva', r.id), tam: 8, orden: '-retiro', placeholder: 'Buscar una reserva', vacio: `${u.name.split(' ')[0]} todavía no ha reservado nada.`, buscar: r => `${r.code} ${r.lines.map(l => X.item(l.itemId).name).join(' ')}`,
    cols: [{ k: 'codigo', t: 'Reserva', fija: true, v: r => `<a class="mono" href="${href('reserva', r.id)}">${r.code}</a>`, s: r => r.code }, { k: 'estado', t: 'Estado', v: r => X.tag(r.state), s: r => r.state, x: r => X.STATES[r.state][0] },
      { k: 'que', t: 'Qué se presta', v: r => esc(r.lines.map(l => `${X.item(l.itemId).name}${l.qty > 1 ? ' × ' + l.qty : ''}`).concat(r.spaces.map(sp => X.item(sp.itemId).name)).join(' · ')), s: r => r.lines.length }, { k: 'retiro', t: 'Retiro', v: r => X.when(r.from), s: r => r.from, x: r => `${isoDia(new Date(r.from))} ${X.hm(r.from)}` }, { k: 'devolucion', t: 'Devolución', v: r => X.when(r.to), s: r => r.to, x: r => `${isoDia(new Date(r.to))} ${X.hm(r.to)}` }],
    facets: [{ k: 'estado', t: 'Estado', f: r => r.state, opts: () => Object.entries(X.STATES).map(([v, t]) => ({ v, t: t[0] })) }] };
  const incs = u.incidents || [], cs = [...(u.calificaciones || [])].sort((a, b) => b.t - a.t), prom = AD.promedio(u);
  const coma = n => String(n).replace('.', ','), fecha = t => new Date(t).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' });
  const resDe = code => s.res.find(r => r.code === code);
  // Formulario para calificar o cambiar una calificación: 1 a 5, la reserva (opcional) y una nota privada
  const formCal = (c = {}) => `<form class="fm cal-f" data-adm-form="${c.id ? 'cal-edit' : 'cal-add'}" data-id="${esc(u.id)}">${c.id ? `<input type="hidden" name="cid" value="${esc(c.id)}">` : ''}
    <div class="estrellas" role="radiogroup" aria-label="Calificación de 1 a 5">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="nota" value="${n}" ${c.n === n ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
    <label>Reserva <small>opcional</small><input name="res" value="${esc(c.res || '')}" placeholder="BC-0000" list="cal-reservas"></label>
    <label>Nota privada <small>opcional</small><input name="comentario" value="${esc(c.nota || '')}" placeholder="Qué pasó"></label>
    ${AD.ui.calErr && (AD.ui.calEdit || '') === (c.id || '') ? `<p class="err" role="alert">${AD.ui.calErr}</p>` : ''}
    <div class="row grupo"><button class="btn${c.id ? '' : '-2'}">${c.id ? 'Guardar el cambio' : 'Calificar'}</button>${c.id ? `<button type="button" class="btn-3" data-adm="cal-cancelar" data-id="${esc(u.id)}">Cancelar</button>` : ''}</div></form>`;
  const calificaciones = u.role === 'admin' ? '' : `<section class="dc" id="calificaciones"><header><h2>Calificaciones</h2></header><div class="dc-b">
    <p class="small">${cs.length ? `Promedio <b>${coma(prom.toFixed(1))}</b> · ${cs.length} ${cs.length === 1 ? 'calificación' : 'calificaciones'}.` : 'Sin calificaciones todavía: empieza en 5.'} Las pone a mano quien recibe una devolución o desde aquí; solo las ven los administradores.</p>
    ${cs.length ? `<ol class="cal-h">${cs.map(c => AD.ui.calEdit === c.id ? `<li>${formCal(c)}</li>` : `<li><b class="cal-n" aria-label="${c.n} de 5">${c.n}</b><div><span>${esc(c.por)} · ${fecha(c.t)}${c.res ? ` · ${resDe(c.res) ? `<a class="mono" href="${href('reserva', resDe(c.res).id)}">${esc(c.res)}</a>` : `<span class="mono">${esc(c.res)}</span>`}` : ''}</span>${c.nota ? `<small>${esc(c.nota)}</small>` : ''}${c.cifras?.length ? `<small class="cal-cif">Sugerencia de entonces: ${esc(c.cifras.join(' · '))}</small>` : ''}${c.editada ? `<small>Cambiada por ${esc(c.editadaPor)}, ${fecha(c.editada)}</small>` : ''}</div>
      <span class="grupo">${yo ? '' : `<button class="btn-3 sm" data-adm="cal-editar" data-id="${esc(u.id)}" data-c="${esc(c.id)}">Cambiar</button><button class="btn-3 sm" data-adm="cal-borrar" data-id="${esc(u.id)}" data-c="${esc(c.id)}">Borrar</button>`}</span></li>`).join('')}</ol>` : ''}
    ${!yo && u.state !== 'baja' && !AD.ui.calEdit ? `<h3 class="cal-t">Calificar</h3>${formCal()}<datalist id="cal-reservas">${mias.map(r => `<option value="${r.code}">`).join('')}</datalist>` : ''}</div></section>`;
  // quién cambió el estado de la cuenta, cuándo y por qué
  const porQue = bad && u.state !== 'baja' ? `${u.estadoPor ? `${esc(u.estadoPor)}, ${X.ago(u.estadoCuando)}` : 'Sin registro de quién'}${u.estadoMotivo || u.suspension ? `: ${esc(u.estadoMotivo || u.suspension)}` : ''}` : '';
  const acciones = yo ? '<p class="small">Es tu cuenta: otro administrador puede cambiarle el estado.</p>' : `
    <div class="acts">${u.state === 'baja' ? `<button class="btn" data-adm="acct-restore" data-id="${esc(u.id)}">Restaurar la cuenta</button>` : `${bad ? `<button class="btn" data-adm="acct-react" data-id="${esc(u.id)}">Reactivar</button>` : ''}${u.state !== 'bloqueado' ? `<button class="btn-2" data-adm="acct-block" data-id="${esc(u.id)}">Bloquear</button>` : ''}<button class="btn-2" data-adm="acct-archive" data-id="${esc(u.id)}">${AD.ui.confirmar === u.id ? 'Confirmar: dar de baja' : 'Dar de baja (archivar)'}</button>`}</div>
    ${u.state !== 'baja' && u.state !== 'suspendido' ? `<form class="fm" data-adm-form="acct-susp" data-id="${esc(u.id)}"><label class="wide-f">Suspender hasta que un administrador la quite<input name="motivo" placeholder="Motivo: lo ve la persona al entrar"></label><div class="row"><button class="btn-2">Suspender</button></div></form>` : ''}${AD.ui.acctErr ? `<p class="err" role="alert">${AD.ui.acctErr}</p>` : ''}`;
  const kp = `<div class="mini-kpis">${u.stars != null ? `<span class="mk"><b>${coma((prom ?? u.stars).toFixed(1))}</b><span>Promedio · ${cs.length} ${cs.length === 1 ? 'calificación' : 'calificaciones'}</span></span>` : ''}${mk('Reservas', mias.length, href('reservas', null, { persona: u.id }))}${mk('Abiertas', mias.filter(r => HOLDING.includes(r.state)).length, href('reservas', null, { persona: u.id }))}${mk('Incidencias', incs.length, '', incs.length ? 'alert' : '')}${u.role === 'admin' ? '' : mk('Semestre', t.sem, '')}</div>`;
  return `<nav class="crumbs">${miga(`<a href="${href('cuentas')}">Cuentas</a>`, esc(u.name))}</nav>
    <header class="big pg"><h1>${esc(u.name)}</h1><span class="pill ${u.state === 'activo' ? 'ok' : 'warn'}">${EST[u.state] || u.state}</span><p>${ROL[u.role] || u.role} · ${esc(u.email)}</p><span class="pg-act">${u.wa ? `<a class="btn-2" href="${wa(u)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<a class="btn-3" href="${href('reservas', null, { persona: u.id })}">Sus reservas</a></span></header>
    <div class="dt-main">${kp}${sg ? `<section class="accion"><h3>Posible egreso</h3><p>${esc(sg)}</p><p class="small">Es solo un consejo: nada cambia hasta que tú decidas.</p><div class="acts"><button class="btn" data-adm="acct-archive" data-id="${esc(u.id)}">${AD.ui.confirmar === u.id ? 'Confirmar: archivar la cuenta' : 'Archivar la cuenta'}</button><button class="btn-2" data-adm="acct-keep" data-id="${esc(u.id)}">Sigue estudiando</button></div></section>` : ''}
    <div class="dt"><div class="dt-main">${tabla(dR)}${calificaciones}</div><aside class="dt-side">
      <section class="dc"><header><h2>Ficha</h2></header><div class="dc-b"><dl class="kv"><div><dt>Ingreso</dt><dd>${t.desde}</dd></div><div><dt>Tiempo en el sistema</dt><dd>${t.texto}${u.role === 'admin' ? '' : ` · ${t.sem}.º semestre`}</dd></div>${u.role === 'estudiante' ? `<div><dt>Egreso previsto</dt><dd>${MES3[egresoPrev(u).getMonth()]} ${egresoPrev(u).getFullYear()}</dd></div>` : ''}<div><dt>Estado</dt><dd>${EST[u.state] || u.state}${porQue ? `<br><small>${porQue}</small>` : ''}</dd></div>${u.role === 'admin' && !u.clave ? '' : `<div><dt>Contraseña</dt><dd>${AD.clave(u).estado === 'pendiente' ? `Todavía no la cambia<br><small>Correo de bienvenida ${X.ago(AD.clave(u).enviada)}</small><span class="grupo"><button class="btn-3 sm" data-adm="acct-reenviar" data-id="${esc(u.id)}">Reenviar el correo</button>${X.isN() ? '' : `<button class="btn-3 sm" data-adm="acct-clave-sim" data-id="${esc(u.id)}">Simular: la cambia</button>`}</span>` : `Ya la cambió${AD.clave(u).cambiada ? `<br><small>${X.ago(AD.clave(u).cambiada)}</small>` : ''}`}</dd></div>`}${u.wa ? `<div><dt>WhatsApp</dt><dd><a href="${wa(u)}" target="_blank" rel="noopener">${esc(u.wa)}</a></dd></div>` : ''}</dl>${u.stars != null ? `<div>${stars(prom ?? u.stars)}<br><small>Promedio de sus calificaciones. Solo lo ven los administradores.</small></div>` : ''}</div></section>
      <section class="dc"><header><h2>Incidencias</h2></header><div class="dc-b">${incs.length ? `<ul class="inc">${incs.map(i => `<li>${esc(i.text)}</li>`).join('')}</ul><small>Lo que pasó, para decidir la calificación: no cambian el promedio solas.</small>` : '<small>Sin incidencias.</small>'}</div></section>
      <section class="dc"><header><h2>Acciones</h2></header><div class="dc-b">${acciones}</div></section></aside></div></div>`;
}

// ================= avisos =================
const TIPO_MAIL = { bienvenida: 'Bienvenida', clave: 'Contraseña', nueva: 'Nueva reserva', recibida: 'Recibida', aprobada: 'Aprobada', rechazada: 'Rechazada', modificada: 'Modificada', vencida: 'Vencida', recordatorio: 'Recordatorio', faltante: 'Faltante' };
export function avisosView(propios) {
  const { S, esc, ago, user } = X, s = S(), yo = X.me(), box = (s.outbox || []).filter(m => !propios || m.para.some(p => p.includes(`<${yo.email}>`)));
  const sel = box.find(m => m.id === R.q.get('m'));
  const d = {
    id: 'avisos', titulo: propios ? 'Mis avisos' : 'Avisos', archivo: 'avisos', filas: box, clave: m => m.id, href: m => href('avisos', null, { m: m.id }), tam: 10, orden: '-t', placeholder: 'Buscar en los avisos', vacio: propios ? 'Todavía no tienes avisos. Te llegan aquí y a tu correo cuando la bodega aprueba, cambia o rechaza tu reserva, y para recordarte cuándo retirar y devolver.' : 'Todavía no se envió ningún aviso. Aparecen aquí cuando llega una reserva o la bodega decide algo.',
    buscar: m => `${m.asunto} ${m.para.join(' ')} ${TIPO_MAIL[m.tipo] || ''}`,
    cols: [{ k: 't', t: 'Cuándo', fija: true, v: m => `<span class="nm"><b>${ago(m.t)}</b></span>`, s: m => m.t, x: m => new Date(m.t).toISOString().slice(0, 16).replace('T', ' ') }, { k: 'tipo', t: 'Tipo', v: m => `<span class="pill">${TIPO_MAIL[m.tipo] || m.tipo}</span>`, s: m => m.tipo, x: m => TIPO_MAIL[m.tipo] || m.tipo },
      { k: 'asunto', t: 'Asunto', v: m => `<a href="${href('avisos', null, { m: m.id })}">${esc(m.asunto)}</a>`, s: m => m.asunto }, { k: 'para', t: 'Para', v: m => esc(m.para.map(p => p.replace(/<.*>/, '').trim()).join(', ')), s: m => m.para.join(), x: m => m.para.join('; ') }, { k: 'cuerpo', t: 'Texto', solo: true, x: m => m.cuerpo }],
    facets: [{ k: 'tipo', t: 'Tipo', f: m => m.tipo, opts: () => Object.entries(TIPO_MAIL).map(([v, t]) => ({ v, t })) }, { k: 'para', t: 'Para', f: m => (m.para.some(p => p.startsWith('Administradores')) ? 'admins' : 'persona'), opts: () => [{ v: 'admins', t: 'Administradores' }, { v: 'persona', t: 'Una persona' }] }],
  };
  const gente = m => m.para.map(p => s.users.find(u => p.includes(`<${u.email}>`))).filter(u => u && u.role !== 'admin' && /\d{9,}/.test((u.wa || '').replace(/\D/g, '')));
  const rid = m => (m.cuerpo.match(/#\/reserva\/([\w-]+)/) || [])[1];
  const vista = sel ? `<aside class="dc"><header><h2>${TIPO_MAIL[sel.tipo] || sel.tipo}</h2><a class="d-all" href="${href('avisos')}">Cerrar</a></header><div class="dc-b"><div class="nm"><b>${esc(sel.asunto)}</b><small>Para: ${esc(sel.para.join(', '))} · ${ago(sel.t)}</small></div><pre class="mail-body">${esc(sel.cuerpo).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>')}</pre>
      <div class="acts">${rid(sel) ? `<a class="btn" href="${href('reserva', rid(sel))}">Abrir la reserva</a>` : ''}${propios ? '' : gente(sel).map(u => `<a class="btn-2" target="_blank" rel="noopener" href="https://wa.me/${u.wa.replace(/\D/g, '')}?text=${encodeURIComponent(`${sel.asunto}\n\n${sel.cuerpo}`)}">Enviar a ${esc(u.name.split(' ')[0])} por WhatsApp</a>`).join('')}</div></div></aside>` : '';
  const nota = propios ? 'Lo que la bodega te envió por correo, en un solo lugar: aprobaciones, cambios, recordatorios y avisos de tu cuenta.' : X.isN() ? 'Con cuentas reales estos avisos todavía no salen solos: aquí ves lo que cada persona recibiría y puedes mandarlo por WhatsApp con un clic.' : 'Es una demostración: los correos no salen de verdad. Aquí ves exactamente lo que recibiría cada persona, y puedes mandarlo por WhatsApp con un clic.';
  return cabeza(propios ? 'Mis avisos' : 'Avisos', nota, !propios && !X.isN() ? `<button class="btn-2" data-adm="sim-recordar">Simular: recordatorios del día</button><button class="btn-2" data-adm="sim-vence">Simular: una devolución vence</button>` : '') + `<div class="${sel ? 'mail-pv' : ''}"><div class="dt-main">${tabla(d)}</div>${vista}</div>`;
}

// Una cifra del artículo filtra su tabla de unidades, más abajo: se lleva la tabla a la vista
document.addEventListener('click', e => { const a = e.target.closest('.mk[href*="u_ahora"], .mk[href^="#/articulo/"]'); if (!a) return;
  setTimeout(() => document.querySelector('[data-tabla="art-unidades"], #art-unidades')?.scrollIntoView({ block: 'start', behavior: document.documentElement.dataset.motion === 'reducir' ? 'auto' : 'smooth' }), 60); });
