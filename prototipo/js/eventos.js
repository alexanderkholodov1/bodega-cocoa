// El registro común de eventos de la bodega: lo que no es una reserva pero ocupa el tiempo o un equipo (mantenimiento,
// cierre de la bodega, una clase, una nota). Lo leen el calendario, la agenda del panel y la cola de trabajo, y el
// catálogo no deja pedir un día en que la bodega está cerrada. Desde un hueco del calendario se crea un evento o una
// reserva a nombre de alguien (nueva-reserva.js). Vive en el estado (S.eventos) y se deshace como lo demás.
import { href } from './ruta.js';
import * as BA from './base.js';
import * as NR from './nueva-reserva.js';

let X;
export const init = ctx => { X = ctx; NR.init(ctx); };
export const TIPOS = { mantenimiento: 'Mantenimiento', cierre: 'Cierre de la bodega', clase: 'Clase', nota: 'Nota' };
const cruza = (e, a, b) => e.desde < b && e.hasta > a;
const lista = () => X.S().eventos || [];

// Eventos de la demostración, con fechas relativas a hoy
export function sembrar({ at, workday, items, cast }) {
  const t1 = workday(1), t2 = workday(2), t3 = workday(3), tv = items.find(i => i.type === 'espacio' && /tv/i.test(i.name)), lab = items.find(i => i.pcs);
  return [
    { id: 'ev-1', tipo: 'mantenimiento', titulo: 'Calibración de la cámara de estudio', itemId: tv?.id || '', desde: at(t1, '13:00'), hasta: at(t1, '15:00'), nota: 'Viene el técnico de Sony.', por: 'Paula Andrade', creado: Date.now() - 2 * 864e5 },
    { id: 'ev-2', tipo: 'clase', titulo: 'Edición I, práctica en el laboratorio', itemId: lab?.id || '', desde: at(t2, '10:00'), hasta: at(t2, '12:00'), nota: '', por: 'Paula Andrade', creado: Date.now() - 864e5 },
    { id: 'ev-3', tipo: 'cierre', titulo: 'Inventario de fin de semestre', itemId: '', desde: at(t3, '14:00'), hasta: at(t3, '17:20'), nota: 'No se entregan ni reciben equipos.', por: 'Paula Andrade', creado: Date.now() - 3 * 864e5 },
  ];
}

export const delDia = d => lista().filter(e => { const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); return cruza(e, a, a + 864e5); });
export const cierreEn = t => lista().find(e => e.tipo === 'cierre' && e.desde <= t && e.hasta > t);
// Lo que choca con una reserva: un cierre en su retiro o su devolución, o un evento sobre uno de sus artículos o espacios
export function choques(r) {
  const ids = new Set([...r.lines.map(l => l.itemId), ...r.spaces.map(s => s.itemId)]), out = [];
  for (const t of [r.from, r.to]) { const c = cierreEn(t); if (c && !out.includes(c)) out.push(c); }
  for (const e of lista()) if (e.itemId && ids.has(e.itemId) && cruza(e, r.from, r.to) && !out.includes(e)) out.push(e);
  return out;
}
export const textoChoque = e => `${e.tipo === 'cierre' ? 'Cae en un cierre de la bodega' : `${TIPOS[e.tipo]} de ${X.item(e.itemId)?.name || 'un artículo'}`}: ${e.titulo}, ${X.day(e.desde)} ${X.hm(e.desde)}–${X.hm(e.hasta)}`;

// ---------- en la agenda: un bloque por evento, a la hora en que empieza ----------
export const bloque = (e, compacto) => `<button type="button" class="ev ev-man ev-${e.tipo}" data-ev="${e.id}" title="${X.esc(`${TIPOS[e.tipo]}: ${e.titulo}, ${X.hm(e.desde)}–${X.hm(e.hasta)}`)}">
  <span class="ev-t">${X.hm(e.desde)}</span><em>${TIPOS[e.tipo]}</em><b>${X.esc(compacto ? e.titulo.split(/[,:]/)[0] : e.titulo)}</b>${compacto ? '' : `<small>hasta ${X.hm(e.hasta)}${e.itemId ? ` · ${X.esc(X.item(e.itemId)?.name || '')}` : ''}</small>`}</button>`;

// ---------- ventana: qué poner en un hueco ----------
const isoLocal = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
function ventana(html) { let d = document.getElementById('ev-ventana'); if (!d) { d = document.createElement('dialog'); d.id = 'ev-ventana'; d.className = 'ventana'; document.body.append(d); } d.innerHTML = `<div class="modal-in">${html}</div>`; BA.abrir(d); return d; }
export function nuevo(desde) {
  const { esc, S } = X, hasta = desde + 2 * 36e5;
  const cosas = S().items.filter(i => !i.hidden).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const opcion = (v, t, s) => `<label><input type="radio" name="que" value="${v}" ${v === 'mantenimiento' ? 'checked' : ''}><span><b>${t}</b><small>${s}</small></span></label>`;
  ventana(`<form class="ev-form" data-ev-form novalidate><h3>Agregar el ${esc(X.dayLong(desde))}, ${X.hm(desde)}</h3>
    <div class="ev-reserva">${desde > Date.now() - 6e5 ? `<button type="button" class="btn" data-nueva-reserva="${desde}" data-ev-cerrar>Nueva reserva a esta hora</button><small>A nombre de alguien, con varios artículos; queda aprobada.</small>` : `<button type="button" class="btn-2" data-nueva-reserva data-ev-cerrar>Nueva reserva</button><small>Esa hora ya pasó: la reserva empieza en el próximo horario de la bodega.</small>`}</div>
    <fieldset class="ev-que"><legend>O un evento en el calendario</legend>${opcion('mantenimiento', 'Mantenimiento', 'De un equipo o espacio')}${opcion('cierre', 'Cierre de la bodega', 'Nadie retira ni devuelve')}${opcion('clase', 'Clase', 'Ocupa un espacio')}${opcion('nota', 'Nota', 'Un recordatorio en el calendario')}</fieldset>
    <div class="ev-campos"><label>Desde<input type="datetime-local" name="desde" value="${isoLocal(desde)}" step="600" required></label><label>Hasta<input type="datetime-local" name="hasta" value="${isoLocal(hasta)}" step="600" required></label>
      <label class="solo-mant solo-clase">Artículo o espacio <small class="solo-mant solo-clase">opcional</small><input name="cosa" list="ev-cosas" autocomplete="off" placeholder="Escribe para buscar"><datalist id="ev-cosas">${cosas.map(i => `<option value="${esc(i.name)}"></option>`).join('')}</datalist></label>
      <label class="ancho">Título<input name="titulo" placeholder="Qué pasa, en pocas palabras"></label>
      <label class="ancho">Nota <small>opcional</small><input name="nota" placeholder="Algo que conviene saber"></label></div>
    <p class="err" data-ev-err role="alert" hidden></p>
    <div class="row grupo"><button class="btn">Guardar</button><button type="button" class="btn-3" data-ev-cerrar>Cancelar</button></div></form>`);
}

export function ver(id) {
  const e = lista().find(x => x.id === id); if (!e) return;
  const { esc } = X, afect = X.S().res.filter(r => X.HOLDING.includes(r.state) && choques(r).includes(e));
  ventana(`<h3>${esc(e.titulo)}</h3><p class="small">${TIPOS[e.tipo]} · ${esc(X.dayLong(e.desde))}, ${X.hm(e.desde)} a ${X.hm(e.hasta)}${e.itemId ? ` · <a href="${href('articulo', e.itemId)}">${esc(X.item(e.itemId)?.name || '')}</a>` : ''}</p>
    ${e.nota ? `<p>${esc(e.nota)}</p>` : ''}<p class="small">Lo agregó ${esc(e.por)}, ${esc(X.ago(e.creado))}.</p>
    ${afect.length ? `<div class="aviso-choque"><b>${afect.length === 1 ? 'Choca con una reserva' : `Choca con ${afect.length} reservas`}</b><ul>${afect.map(r => `<li><a href="${href('reserva', r.id)}">${r.code}</a> · ${esc(X.user(r.userId).name)}</li>`).join('')}</ul></div>` : ''}
    <div class="row grupo"><button class="btn-2" data-ev-borrar="${esc(e.id)}">Borrar</button><button class="btn-3" data-ev-cerrar>Cerrar</button></div>`);
}

function guardar(f) {
  const { S, item, user, me } = X, s = S(), v = Object.fromEntries(new FormData(f)), err = m => { const p = f.querySelector('[data-ev-err]'); p.textContent = m; p.hidden = false; };
  const desde = new Date(v.desde).getTime(), hasta = new Date(v.hasta).getTime();
  if (!desde || !hasta) return err('Elige desde y hasta cuándo.');
  if (hasta <= desde) return err('«Hasta» tiene que ser después de «Desde».');
  const cosa = v.cosa ? s.items.find(i => i.name.toLowerCase() === v.cosa.trim().toLowerCase()) : null;
  if (v.cosa && !cosa) return err(`No hay un artículo ni espacio llamado «${v.cosa}». Elígelo de la lista que aparece al escribir.`);
  const antes = X.foto();
  if (!v.titulo.trim()) return err('Escribe un título: es lo que se ve en el calendario.');
  if (v.que === 'mantenimiento' && !cosa) return err('Elige el equipo o espacio que entra a mantenimiento.');
  const e = { id: 'ev-' + Date.now(), tipo: v.que, titulo: v.titulo.trim(), itemId: cosa?.id || '', desde, hasta, nota: v.nota.trim(), por: me().name, creado: Date.now() };
  (s.eventos ||= []).push(e); X.save(); BA.cerrar(f.closest('dialog')); X.update();
  const cs = s.res.filter(r => X.HOLDING.includes(r.state) && choques(r).includes(e)).map(r => r.code);
  X.toast(`${TIPOS[e.tipo]} agregado al calendario.${cs.length ? ` Choca con ${cs.length === 1 ? 'la reserva' : 'las reservas'} ${cs.join(', ')}: quedan marcadas en Reservas para que las cambies o avises. Si no querías, deshazlo.` : ''}`, antes);
}

document.addEventListener('submit', e => { const f = e.target.closest('[data-ev-form]'); if (f && X) { e.preventDefault(); guardar(f); } });
document.addEventListener('click', e => {
  if (!X) return;
  const t = e.target;
  if (t.closest('[data-hueco]')) { const [d, h] = t.closest('[data-hueco]').dataset.hueco.split('|'); const [y, m, dd] = d.split('-').map(Number); return nuevo(new Date(y, m - 1, dd, +h, 0).getTime()); }
  if (t.closest('[data-ev]')) return ver(t.closest('[data-ev]').dataset.ev);
  if (t.closest('[data-ev-cerrar]')) return BA.cerrar(t.closest('dialog'));
  const b = t.closest('[data-ev-borrar]');
  if (b) { const id = b.dataset.evBorrar, ev = lista().find(x => x.id === id);
    BA.confirmar({ titulo: `¿Borrar «${X.esc(ev.titulo)}» del calendario?`, si: 'Sí, borrar' }).then(ok => { if (!ok) return; const antes = X.foto();
      X.S().eventos = lista().filter(x => x.id !== id); X.save(); BA.cerrar(document.getElementById('ev-ventana')); X.update(); X.toast('Borrado del calendario.', antes); }); }
});
