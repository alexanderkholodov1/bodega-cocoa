// Reportes de la bodega para cualquier periodo: un periodo académico de la USFQ, los últimos días, uno propio o todo.
// Quién más rentó, qué más salió (y su rotación: cuántas veces salió cada unidad), qué volvió tarde y qué se dañó o fue
// a mantenimiento. Cada reporte se descarga en Excel o CSV con lo que muestra.
import { R, href, poner } from './ruta.js';
import * as E from './exportar.js';
import { periodoDe, ultimos } from './periodos.js';
import * as BA from './base.js';

let X;
export const init = ctx => { X = ctx; };
const SALIERON = ['curso', 'vencida', 'devuelta'], PEDIDAS = ['aprobada', 'curso', 'vencida', 'devuelta', 'noretiro'];
const DANO = { danada: 'Con daño', mant: 'A mantenimiento' };
const dia = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const deIso = s => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00`) : null);
const n = v => v.toLocaleString('es-EC');

// El periodo elegido en la dirección (#/reportes?periodo=202610 | d30 | propio&de=…&a=… | todo)
function periodo() {
  const p = R.q.get('periodo') || periodoDe().codigo, hoy = dia(Date.now()), man = new Date(hoy.getTime() + 864e5);
  const usfq = ultimos(6).find(x => x.codigo === p);
  if (usfq) return { k: p, desde: usfq.desde, hasta: usfq.hasta, nombre: `${usfq.nombre} (${usfq.rango})` };
  if (/^d\d+$/.test(p)) { const dd = +p.slice(1); return { k: p, desde: new Date(man.getTime() - dd * 864e5), hasta: man, nombre: `Últimos ${dd} días` }; }
  if (p === 'propio') { let de = deIso(R.q.get('de')) || new Date(hoy.getTime() - 30 * 864e5), a = deIso(R.q.get('a')) || hoy;
    if (a < de) [de, a] = [a, de]; // «hasta» antes de «desde»: se entiende al revés, y el encabezado lo muestra ya ordenado
    return { k: p, desde: de, hasta: new Date(a.getTime() + 864e5), nombre: `Del ${de.toLocaleDateString('es-EC')} al ${a.toLocaleDateString('es-EC')}` }; }
  return { k: 'todo', desde: new Date(0), hasta: new Date(8.64e15), nombre: 'Todo el tiempo' };
}

function calcular(pe) {
  const { S, item, user } = X, s = S(), dentro = r => r.from >= pe.desde.getTime() && r.from < pe.hasta.getTime();
  // «Reservas» cuenta lo que la bodega aprobó (salió o no se retiró); lo que todavía espera aprobación no cuenta
  const res = s.res.filter(r => dentro(r) && PEDIDAS.includes(r.state)), salieron = res.filter(r => SALIERON.includes(r.state));
  const personas = new Map(), cosas = new Map(), tarde = [], danos = [], faltas = [];
  const cosa = id => cosas.get(id) || (cosas.set(id, { it: item(id), veces: 0, piezas: 0, danos: 0 }), cosas.get(id));
  for (const r of res) {
    const p = personas.get(r.userId) || { u: user(r.userId), prestamos: 0, noRetiro: 0, piezas: 0, tarde: 0, danos: 0 }; personas.set(r.userId, p);
    if (r.state === 'noretiro') { p.noRetiro++; continue; }
    if (!SALIERON.includes(r.state)) continue;
    p.prestamos++;
    for (const l of r.lines) { p.piezas += l.qty; const c = cosa(l.itemId); c.veces++; c.piezas += l.qty; }
    for (const sp of r.spaces) { p.piezas++; const c = cosa(sp.itemId); c.veces++; c.piezas++; }
    const fin = r.devueltaEn || (r.state === 'vencida' ? Date.now() : null), min = fin ? Math.round((fin - r.to) / 60e3) : 0;
    if (min > 15) { p.tarde++; tarde.push({ r, min }); }
    // Lo dañado: cada unidad que la devolución marcó, con su artículo y si fue daño o mantenimiento
    const marcadas = r.danadas?.length ? r.danadas : (p.u.incidents || []).filter(i => i.type === 'dano' && i.text.includes(`(${r.code})`)).flatMap(i => i.text.replace(/^Volvió /, '').replace(/ \(.*\)$/, '').split(', ').map(x => x.split(' ')[0]));
    for (const code of marcadas) { const l = r.lines.find(x => (x.units || []).includes(code)); p.danos++; if (l) cosa(l.itemId).danos++;
      danos.push({ r, code, it: l ? item(l.itemId) : null, tipo: DANO[r.danos?.[code]] || 'Con daño o a mantenimiento' }); }
    for (const f of r.faltantes || (p.u.incidents || []).filter(i => i.type === 'faltante' && i.text.includes(`(${r.code})`)).map(i => i.text.replace(/^Faltó: /, '').replace(/ \(.*\)$/, ''))) faltas.push({ r, que: f });
  }
  for (const c of cosas.values()) { const tot = c.it?.units?.length || c.it?.qty || 1; c.rotacion = c.piezas / tot; }
  return { res, salieron, personas: [...personas.values()].filter(p => p.prestamos || p.noRetiro).sort((a, b) => b.prestamos - a.prestamos || b.piezas - a.piezas), cosas: [...cosas.values()].sort((a, b) => b.veces - a.veces || b.piezas - a.piezas), tarde: tarde.sort((a, b) => b.min - a.min), danos, faltas };
}

const tabla = (id, titulo, cols, filas, vacio, nota = '') => `<section class="dc rep"><header><h2>${titulo}</h2><span class="grupo">${['xlsx', 'csv', 'pdf'].map(f => `<button class="btn-3 sm" data-rep="${id}" data-f="${f}" ${filas.length ? '' : 'disabled'}>${{ xlsx: 'Excel', csv: 'CSV', pdf: 'PDF' }[f]}</button>`).join('')}</span></header><div class="dc-b">
  ${filas.length ? `<table class="rep-t"><thead><tr>${cols.map(c => `<th${c.num ? ' class="num"' : ''}${c.title ? ` title="${c.title}"` : ''}>${c.t}</th>`).join('')}</tr></thead><tbody>${filas.slice(0, 10).map(f => `<tr>${cols.map(c => `<td${c.num ? ' class="num"' : ''}>${c.v(f)}</td>`).join('')}</tr>`).join('')}</tbody></table>${filas.length > 10 ? `<p class="small">Los 10 primeros de ${n(filas.length)}; la descarga trae todos.</p>` : ''}${nota ? `<p class="small">${nota}</p>` : ''}` : `<p class="small">${vacio}</p>`}</div></section>`;

let ultimo = null;
export function reportesView(cabeza) {
  const { esc } = X, pe = periodo(), d = calcular(pe); ultimo = { pe, d };
  const min = m => BA.duracion(m * 60e3);
  // El periodo con botones a la vista, nunca una lista desplegable (revisión del autor del 16 de diciembre): los tres
  // últimos periodos de la USFQ, los últimos días, todo y un intervalo propio con sus dos fechas
  const boton = (v, t) => `<a href="${href('reportes', null, { periodo: v })}" ${pe.k === v ? 'aria-current="true"' : ''}>${t}</a>`;
  const elegir = `<div class="rep-p"><div class="rep-fila"><span class="rep-et">Periodo</span><span class="seg2">${ultimos(3).map(p => boton(p.codigo, p.nombre)).join('')}</span></div>
    <div class="rep-fila"><span class="rep-et" aria-hidden="true"></span><span class="seg2">${boton('d7', 'Últimos 7 días')}${boton('d30', 'Últimos 30 días')}${boton('todo', 'Todo el tiempo')}${boton('propio', 'Elegir fechas')}</span></div>
    ${pe.k === 'propio' ? `<form class="rep-fila rep-fechas" onsubmit="return false"><span class="rep-et" aria-hidden="true"></span><label>Desde<input type="date" data-rep-p="de" value="${iso(pe.desde)}"></label><label>Hasta<input type="date" data-rep-p="a" value="${iso(new Date(pe.hasta.getTime() - 864e5))}"></label></form>` : ''}
    <div class="rep-fila rep-todo"><span class="rep-et">Reporte completo</span><span class="grupo"><button class="btn" data-rep="todo" data-f="xlsx">Descargar en Excel</button><button class="btn-2" data-rep="todo" data-f="pdf">Descargar en PDF</button></span><small>Las cifras y las cinco tablas de ${esc(pe.nombre)}, completas. Cada tabla de abajo se descarga también sola.</small></div></div>`;
  const piezasDan = d.danos.length;
  const kp = `<div class="mini-kpis"><span class="mk"><b>${n(d.salieron.length)}</b><span>Préstamos que salieron</span></span><span class="mk"><b>${n(d.salieron.reduce((a, r) => a + r.lines.reduce((x, l) => x + l.qty, 0) + r.spaces.length, 0))}</b><span>Piezas prestadas</span></span><span class="mk"><b>${n(d.personas.length)}</b><span>Personas</span></span><span class="mk ${d.tarde.length ? 'alert' : ''}"><b>${n(d.tarde.length)}</b><span>Devoluciones tarde</span></span><span class="mk ${piezasDan ? 'alert' : ''}"><b>${n(piezasDan)}</b><span>Piezas dañadas o a mantenimiento</span></span></div>`;
  return cabeza('Reportes', `${esc(pe.nombre)}. Cuenta las reservas aprobadas cuyo retiro cae en el periodo; lo que espera aprobación no entra.`, '') + `<div class="dt-main">${elegir}${kp}<div class="rep-g">
    ${tabla('personas', 'Quién más rentó', [{ t: 'Persona', v: p => `<a href="${href('cuenta', p.u.id)}">${esc(p.u.name)}</a> <small>${p.u.role === 'profesor' ? 'profesor' : 'estudiante'}</small>` }, { t: 'Préstamos', num: true, v: p => p.prestamos }, { t: 'Piezas', num: true, v: p => p.piezas }, { t: 'Tarde', num: true, v: p => p.tarde }, { t: 'Dañadas', num: true, v: p => p.danos }, { t: 'No retiró', num: true, v: p => p.noRetiro }], d.personas, 'Nadie se llevó nada en este periodo.')}
    ${tabla('cosas', 'Qué más salió', [{ t: 'Artículo', v: c => `<a href="${href('articulo', c.it.id)}">${esc(c.it.name)}</a>` }, { t: 'Veces', num: true, v: c => c.veces }, { t: 'Piezas', num: true, v: c => c.piezas }, { t: 'Rotación', num: true, title: 'Piezas que salieron dividido para las unidades del artículo', v: c => c.rotacion.toFixed(1).replace('.', ',') }, { t: 'Dañadas', num: true, v: c => c.danos }], d.cosas, 'Nada salió de la bodega en este periodo.', 'Rotación: cuántas veces salió, en promedio, cada unidad del artículo en el periodo. Alta, conviene comprar más; cerca de 0, casi no se usa.')}
    ${tabla('tarde', 'Qué volvió tarde', [{ t: 'Reserva', v: x => `<a class="mono" href="${href('reserva', x.r.id)}">${x.r.code}</a>` }, { t: 'Persona', v: x => esc(X.user(x.r.userId).name) }, { t: 'Retraso', num: true, v: x => min(x.min) }, { t: 'Estado', v: x => X.tag(x.r.state) }], d.tarde, 'Todo volvió a tiempo en este periodo.')}
    ${tabla('danos', 'Qué se dañó o fue a mantenimiento', [{ t: 'Unidad', v: x => `<span class="mono">${esc(x.code)}</span>` }, { t: 'Artículo', v: x => x.it ? `<a href="${href('articulo', x.it.id)}">${esc(x.it.name)}</a>` : '—' }, { t: 'Cómo volvió', v: x => esc(x.tipo) }, { t: 'Reserva', v: x => `<a class="mono" href="${href('reserva', x.r.id)}">${x.r.code}</a> <small>${esc(X.user(x.r.userId).name)}</small>` }], d.danos, 'Nada volvió dañado en este periodo.')}
    ${tabla('faltas', 'Qué faltó al devolver', [{ t: 'Reserva', v: x => `<a class="mono" href="${href('reserva', x.r.id)}">${x.r.code}</a>` }, { t: 'Persona', v: x => esc(X.user(x.r.userId).name) }, { t: 'Qué faltó', v: x => esc(x.que) }], d.faltas, 'A ningún kit le faltó nada en este periodo.')}</div></div>`;
}

function filas(id) {
  const { d } = ultimo, { user } = X;
  if (id === 'personas') return [['Persona', 'Correo', 'Rol', 'Préstamos', 'Piezas', 'Devoluciones tarde', 'Piezas dañadas', 'No retiró'], d.personas.map(p => [p.u.name, p.u.email, p.u.role, p.prestamos, p.piezas, p.tarde, p.danos, p.noRetiro])];
  if (id === 'cosas') return [['Artículo', 'Veces que salió', 'Piezas', 'Rotación por unidad', 'Dañadas'], d.cosas.map(c => [c.it.name, c.veces, c.piezas, +c.rotacion.toFixed(2), c.danos])];
  if (id === 'tarde') return [['Reserva', 'Persona', 'Minutos de retraso', 'Estado'], d.tarde.map(x => [x.r.code, user(x.r.userId).name, x.min, X.STATES[x.r.state][0]])];
  if (id === 'faltas') return [['Reserva', 'Persona', 'Qué faltó'], d.faltas.map(x => [x.r.code, user(x.r.userId).name, x.que])];
  return [['Unidad', 'Artículo', 'Cómo volvió', 'Reserva', 'Persona'], d.danos.map(x => [x.code, x.it?.name || '', x.tipo, x.r.code, user(x.r.userId).name])];
}
const ORDEN_REP = ['personas', 'cosas', 'tarde', 'danos', 'faltas'];
// Excel corta el nombre de una hoja a 31 letras
const HOJA = { personas: 'Quién más rentó', cosas: 'Qué más salió', tarde: 'Volvió tarde', danos: 'Daños y mantenimiento', faltas: 'Faltó al devolver' };
const VACIO = { personas: 'Nadie se llevó nada en este periodo.', cosas: 'Nada salió de la bodega en este periodo.', tarde: 'Todo volvió a tiempo en este periodo.', danos: 'Nada volvió dañado en este periodo.', faltas: 'A ningún kit le faltó nada en este periodo.' };
// Las cifras de arriba, como la primera hoja del reporte completo
function resumen() {
  const { pe, d } = ultimo;
  return [['Cifra', 'Valor'], [['Periodo', pe.nombre], ['Préstamos que salieron', d.salieron.length], ['Piezas prestadas', d.salieron.reduce((a, r) => a + r.lines.reduce((x, l) => x + l.qty, 0) + r.spaces.length, 0)], ['Personas', d.personas.length], ['Devoluciones tarde', d.tarde.length], ['Piezas dañadas o a mantenimiento', d.danos.length], ['Reservas aprobadas en el periodo', d.res.length], ['Exportado el', E.fechaArchivo()]]];
}
const TITULO = { personas: 'Quién más rentó', cosas: 'Qué más salió', tarde: 'Qué volvió tarde', danos: 'Qué se dañó o fue a mantenimiento', faltas: 'Qué faltó al devolver' };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rep]'); if (!b || !X || !ultimo) return;
  if (b.dataset.rep === 'todo') { // todo el periodo en un archivo: una hoja (o una sección del PDF) por tabla
    const nom = `reporte-completo-${E.nombreSeguro(ultimo.pe.nombre)}.${b.dataset.f}`, [rc, rf] = resumen();
    const partes = ORDEN_REP.map(id => { const [cols, fs] = filas(id); return { hoja: HOJA[id], titulo: TITULO[id], cols, filas: fs, vacio: VACIO[id] }; });
    E.bajar(nom, b.dataset.f === 'pdf' ? E.pdfLibro([{ titulo: 'Resumen', cols: rc, filas: rf }, ...partes], { titulo: 'Reporte de la bodega', subtitulo: ultimo.pe.nombre }) : E.xlsxLibro([{ hoja: 'Resumen', cols: rc, filas: rf }, ...partes]));
    X.toast(`Descargado: ${nom}, con el resumen y las cinco tablas.`); return;
  }
  const [cols, fs] = filas(b.dataset.rep), base = `reporte-${b.dataset.rep}-${E.nombreSeguro(ultimo.pe.nombre)}`, nom = `${base}.${b.dataset.f}`;
  E.bajar(nom, b.dataset.f === 'csv' ? E.csv(cols, fs) : b.dataset.f === 'pdf' ? E.pdfTabla(cols, fs, { titulo: TITULO[b.dataset.rep], subtitulo: ultimo.pe.nombre }) : E.xlsx(cols, fs, 'Reporte')); X.toast(`Descargado: ${nom}.`);
});
document.addEventListener('change', e => { const k = e.target.dataset?.repP; if (!k || !X) return; poner({ [k]: e.target.value, ...(k === 'periodo' && e.target.value !== 'propio' ? { de: '', a: '' } : {}) }); });
