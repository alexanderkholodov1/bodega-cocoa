// Reportes de la bodega para cualquier periodo: un periodo académico de la USFQ, los últimos días, uno propio o todo.
// Quién más rentó, qué más salió (y su rotación: cuántas veces salió cada unidad), qué volvió tarde y qué se dañó o fue
// a mantenimiento. Cada reporte se descarga en Excel o CSV con lo que muestra.
import { R, href, poner } from './ruta.js';
import * as E from './exportar.js';
import { periodoDe, ultimos } from './periodos.js';

let X;
export const init = ctx => { X = ctx; };
const SALIERON = ['curso', 'vencida', 'devuelta'], PEDIDAS = ['revision', 'aprobada', 'curso', 'vencida', 'devuelta', 'noretiro'];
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
  if (p === 'propio') { const de = deIso(R.q.get('de')) || new Date(hoy.getTime() - 30 * 864e5), a = deIso(R.q.get('a')) || hoy;
    return { k: p, desde: de, hasta: new Date(a.getTime() + 864e5), nombre: `Del ${de.toLocaleDateString('es-EC')} al ${a.toLocaleDateString('es-EC')}` }; }
  return { k: 'todo', desde: new Date(0), hasta: new Date(8.64e15), nombre: 'Todo el tiempo' };
}

function calcular(pe) {
  const { S, item, user } = X, s = S(), dentro = r => r.from >= pe.desde.getTime() && r.from < pe.hasta.getTime();
  const res = s.res.filter(r => dentro(r) && PEDIDAS.includes(r.state)), salieron = res.filter(r => SALIERON.includes(r.state));
  const personas = new Map(), cosas = new Map(), tarde = [], danos = [];
  for (const r of res) {
    const p = personas.get(r.userId) || { u: user(r.userId), reservas: 0, piezas: 0, tarde: 0, danos: 0 }; p.reservas++;
    for (const l of r.lines) { p.piezas += l.qty; if (SALIERON.includes(r.state)) { const c = cosas.get(l.itemId) || { it: item(l.itemId), veces: 0, piezas: 0, danos: 0 }; c.veces++; c.piezas += l.qty; cosas.set(l.itemId, c); } }
    for (const sp of r.spaces) { p.piezas++; if (SALIERON.includes(r.state)) { const c = cosas.get(sp.itemId) || { it: item(sp.itemId), veces: 0, piezas: 0, danos: 0 }; c.veces++; c.piezas++; cosas.set(sp.itemId, c); } }
    const fin = r.devueltaEn || (r.state === 'vencida' ? Date.now() : null), min = fin ? Math.round((fin - r.to) / 60e3) : 0;
    if (min > 15) { p.tarde++; tarde.push({ r, min }); }
    // Lo dañado: lo que marcó la devolución y, en reservas anteriores a ese registro, la incidencia de la persona
    const marcadas = r.danadas?.length ? r.danadas : (p.u.incidents || []).filter(i => i.type === 'dano' && i.text.includes(`(${r.code})`)).map(i => i.text.replace(/^Volvió /, '').replace(/ \(.*\)$/, ''));
    if (marcadas.length) { p.danos += marcadas.length; danos.push({ r, marcadas }); for (const l of r.lines) { const c = cosas.get(l.itemId); if (c && l.units.some(u => marcadas.some(m => String(m).startsWith(u)))) c.danos++; } }
    personas.set(r.userId, p);
  }
  for (const c of cosas.values()) { const tot = c.it?.units?.length || c.it?.qty || 1; c.rotacion = c.piezas / tot; }
  return { res, salieron, personas: [...personas.values()].sort((a, b) => b.reservas - a.reservas || b.piezas - a.piezas), cosas: [...cosas.values()].sort((a, b) => b.piezas - a.piezas), tarde: tarde.sort((a, b) => b.min - a.min), danos };
}

const tabla = (id, titulo, cols, filas, vacio) => `<section class="dc rep"><header><h2>${titulo}</h2><span class="grupo"><button class="btn-3 sm" data-rep="${id}" data-f="xlsx">Excel</button><button class="btn-3 sm" data-rep="${id}" data-f="csv">CSV</button></span></header><div class="dc-b">
  ${filas.length ? `<table class="rep-t"><thead><tr>${cols.map(c => `<th${c.num ? ' class="num"' : ''}>${c.t}</th>`).join('')}</tr></thead><tbody>${filas.slice(0, 10).map(f => `<tr>${cols.map(c => `<td${c.num ? ' class="num"' : ''}>${c.v(f)}</td>`).join('')}</tr>`).join('')}</tbody></table>${filas.length > 10 ? `<p class="small">Los 10 primeros de ${n(filas.length)}; la descarga trae todos.</p>` : ''}` : `<p class="small">${vacio}</p>`}</div></section>`;

let ultimo = null;
export function reportesView(cabeza) {
  const { esc } = X, pe = periodo(), d = calcular(pe); ultimo = { pe, d };
  const min = m => (m >= 1440 ? `${Math.round(m / 1440)} d` : m >= 120 ? `${Math.round(m / 60)} h` : `${m} min`);
  const opcion = (v, t) => `<option value="${v}" ${pe.k === v ? 'selected' : ''}>${t}</option>`;
  const elegir = `<form class="rep-p" onsubmit="return false"><label>Periodo<select data-rep-p="periodo">${ultimos(6).map(p => opcion(p.codigo, p.nombre)).join('')}${opcion('d7', 'Últimos 7 días')}${opcion('d14', 'Últimos 14 días')}${opcion('d30', 'Últimos 30 días')}${opcion('propio', 'Un intervalo propio…')}${opcion('todo', 'Todo el tiempo')}</select></label>
    ${pe.k === 'propio' ? `<label>Desde<input type="date" data-rep-p="de" value="${iso(pe.desde)}"></label><label>Hasta<input type="date" data-rep-p="a" value="${iso(new Date(pe.hasta.getTime() - 864e5))}"></label>` : ''}</form>`;
  const kp = `<div class="mini-kpis"><span class="mk"><b>${n(d.res.length)}</b><span>Reservas</span></span><span class="mk"><b>${n(d.salieron.length)}</b><span>Salieron de la bodega</span></span><span class="mk"><b>${n(d.personas.length)}</b><span>Personas</span></span><span class="mk ${d.tarde.length ? 'alert' : ''}"><b>${n(d.tarde.length)}</b><span>Volvieron tarde</span></span><span class="mk ${d.danos.length ? 'alert' : ''}"><b>${n(d.danos.reduce((a, x) => a + x.marcadas.length, 0))}</b><span>Piezas dañadas o a mantenimiento</span></span></div>`;
  return cabeza('Reportes', `${esc(pe.nombre)}. Quién más rentó, qué más salió, qué volvió tarde y qué se dañó.`, '') + `<div class="dt-main">${elegir}${kp}<div class="rep-g">
    ${tabla('personas', 'Quién más rentó', [{ t: 'Persona', v: p => `<a href="${href('cuenta', p.u.id)}">${esc(p.u.name)}</a> <small>${p.u.role === 'profesor' ? 'profesor' : 'estudiante'}</small>` }, { t: 'Reservas', num: true, v: p => p.reservas }, { t: 'Piezas', num: true, v: p => p.piezas }, { t: 'Tarde', num: true, v: p => p.tarde }, { t: 'Dañadas', num: true, v: p => p.danos }], d.personas, 'Nadie reservó en este periodo.')}
    ${tabla('cosas', 'Qué más salió', [{ t: 'Artículo', v: c => `<a href="${href('articulo', c.it.id)}">${esc(c.it.name)}</a>` }, { t: 'Veces', num: true, v: c => c.veces }, { t: 'Piezas', num: true, v: c => c.piezas }, { t: 'Rotación', num: true, v: c => `${c.rotacion.toFixed(1).replace('.', ',')} <small>por unidad</small>` }, { t: 'Dañadas', num: true, v: c => c.danos }], d.cosas, 'Nada salió de la bodega en este periodo.')}
    ${tabla('tarde', 'Qué volvió tarde', [{ t: 'Reserva', v: x => `<a class="mono" href="${href('reserva', x.r.id)}">${x.r.code}</a>` }, { t: 'Persona', v: x => esc(X.user(x.r.userId).name) }, { t: 'Retraso', num: true, v: x => min(x.min) }, { t: 'Estado', v: x => X.tag(x.r.state) }], d.tarde, 'Todo volvió a tiempo en este periodo.')}
    ${tabla('danos', 'Qué se dañó o fue a mantenimiento', [{ t: 'Reserva', v: x => `<a class="mono" href="${href('reserva', x.r.id)}">${x.r.code}</a>` }, { t: 'Persona', v: x => esc(X.user(x.r.userId).name) }, { t: 'Qué', v: x => esc(x.marcadas.join(', ')) }], d.danos, 'Nada volvió dañado en este periodo.')}</div></div>`;
}

function filas(id) {
  const { d } = ultimo, { user } = X;
  if (id === 'personas') return [['Persona', 'Correo', 'Rol', 'Reservas', 'Piezas', 'Devoluciones tarde', 'Piezas dañadas'], d.personas.map(p => [p.u.name, p.u.email, p.u.role, p.reservas, p.piezas, p.tarde, p.danos])];
  if (id === 'cosas') return [['Artículo', 'Veces que salió', 'Piezas', 'Rotación por unidad', 'Dañadas'], d.cosas.map(c => [c.it.name, c.veces, c.piezas, +c.rotacion.toFixed(2), c.danos])];
  if (id === 'tarde') return [['Reserva', 'Persona', 'Minutos de retraso', 'Estado'], d.tarde.map(x => [x.r.code, user(x.r.userId).name, x.min, X.STATES[x.r.state][0]])];
  return [['Reserva', 'Persona', 'Qué'], d.danos.map(x => [x.r.code, user(x.r.userId).name, x.marcadas.join(', ')])];
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rep]'); if (!b || !X || !ultimo) return;
  const [cols, fs] = filas(b.dataset.rep), base = `reporte-${b.dataset.rep}-${E.nombreSeguro(ultimo.pe.nombre)}`, nom = `${base}.${b.dataset.f}`;
  E.bajar(nom, b.dataset.f === 'csv' ? E.csv(cols, fs) : E.xlsx(cols, fs, 'Reporte')); X.toast(`Descargado: ${nom}.`);
});
document.addEventListener('change', e => { const k = e.target.dataset?.repP; if (!k || !X) return; poner({ [k]: e.target.value, ...(k === 'periodo' && e.target.value !== 'propio' ? { de: '', a: '' } : {}) }); });
