// Nueva reserva hecha por la bodega, a nombre de alguien: para quien llega en persona, llama o escribe. Se abre desde
// Reservas, el panel del día y un hueco del calendario (con esa hora ya puesta). La persona y los artículos se eligen con
// el buscador común (buscador.js); varios artículos y espacios en una sola reserva, con sus cantidades. Queda aprobada,
// con sus unidades asignadas, y la persona recibe el comprobante por correo. Se deshace como lo demás.
import * as BA from './base.js';
import { buscador } from './buscador.js';
import { feriado } from './periodos.js';
import { href, ir } from './ruta.js';

let X, d, dlg;
export const init = ctx => { X = ctx; };

const isoLocal = t => { const x = new Date(t), p = n => String(n).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`; };
const enHorario = t => { const x = new Date(t), m = x.getHours() * 60 + x.getMinutes(), g = x.getDay(); return g !== 0 && g !== 6 && !feriado(x) && m >= 510 && m <= 1040; };
// La próxima hora hábil redonda (08:30–17:20, lunes a viernes)
function proximaHora() {
  const x = new Date(); x.setMinutes(Math.ceil(x.getMinutes() / 10) * 10, 0, 0);
  for (let i = 0; i < 24 * 6 * 7 && !enHorario(x.getTime()); i++) x.setMinutes(x.getMinutes() + 10);
  return x.getTime();
}

export function abrir(desde) {
  const from = desde && desde > Date.now() - 6e5 && enHorario(desde) ? desde : proximaHora();
  // la devolución propuesta: 2 horas después, sin pasar del cierre de las 17:20; si no alcanza, al día hábil siguiente
  const cierre = new Date(from); cierre.setHours(17, 20, 0, 0); let to = Math.min(from + 2 * 36e5, cierre.getTime());
  if (to - from < 30 * 60e3) { const x = new Date(from); do { x.setDate(x.getDate() + 1); } while (!enHorario(new Date(x).setHours(10, 0, 0, 0))); x.setHours(10, 0, 0, 0); to = x.getTime(); }
  d = { persona: '', from, to, lines: [], spaces: [], motivo: '', err: '' };
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'nr-ventana'; dlg.className = 'ventana'; document.body.append(dlg); }
  dibujar(); BA.abrir(dlg); dlg.querySelector('.busca input')?.focus();
}

const libres = it => it.type === 'espacio' ? (it.pcs ? it.pcs.length - X.pcsTaken(it, d.from, d.to).size : X.spaceTaken(it, d.from, d.to) ? 0 : 1) : X.freeCount(it, d.from, d.to);
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

function dibujar(foco) {
  const { esc, S, item, user } = X, u = d.persona && user(d.persona);
  const personas = S().users.filter(p => p.role !== 'admin' && !p.archivada).sort((a, b) => a.name.localeCompare(b.name, 'es'))
    .map(p => ({ v: p.id, t: p.name, d: `${p.role === 'profesor' ? 'Profesor' : 'Estudiante'} · ${p.email || p.id}${p.state !== 'activo' ? ` · cuenta ${p.state === 'bloqueado' ? 'bloqueada: desbloquéala en Cuentas para reservar a su nombre' : p.state === 'suspendido' ? 'suspendida' : 'inactiva'}` : ''}`, off: p.state !== 'activo' }));
  const dentro = new Set([...d.lines.map(l => l.itemId), ...d.spaces.map(s => s.itemId)]);
  const cosas = S().items.filter(i => !i.hidden && !dentro.has(i.id)).sort((a, b) => a.name.localeCompare(b.name, 'es')).map(i => {
    const n = libres(i), esp = i.type === 'espacio';
    return { v: i.id, t: i.name, d: esp ? (n ? (i.pcs ? `Espacio · ${plural(n, 'computadora libre', 'computadoras libres')}` : 'Espacio libre en ese horario') : 'Espacio ocupado en ese horario') : n ? `${plural(n, 'libre', 'libres')} en ese horario` : 'Sin unidades libres en ese horario', off: !n };
  });
  const filas = [...d.lines.map((l, i) => { const it = item(l.itemId), n = libres(it);
    return `<li><span class="nm"><b>${esc(it.name)}</b><small>${plural(n, 'libre', 'libres')} en ese horario</small></span><span class="stepper"><button type="button" data-nr="dec" data-i="${i}" aria-label="Uno menos de ${esc(it.name)}">−</button><b>${l.qty}</b><button type="button" data-nr="inc" data-i="${i}" ${l.qty >= n ? 'disabled' : ''} aria-label="Uno más de ${esc(it.name)}">+</button></span><button type="button" class="x" data-nr="rm" data-i="${i}" aria-label="Quitar ${esc(it.name)}">×</button></li>`; }),
    ...d.spaces.map((s, i) => { const it = item(s.itemId), ocup = it.pcs ? X.pcsTaken(it, d.from, d.to) : null;
      return `<li><span class="nm"><b>${esc(it.name)}</b><small>${it.pcs ? (s.pcs.length ? `Computadoras ${s.pcs.join(', ')}` : 'Espacio completo (todas las computadoras libres)') : 'Espacio completo'}</small>
        ${it.pcs ? `<span class="nr-pcs" role="group" aria-label="Computadoras de ${esc(it.name)}">${it.pcs.map(p => `<button type="button" class="chip" data-nr="pc" data-i="${i}" data-pc="${esc(p)}" aria-pressed="${s.pcs.includes(p)}" ${ocup.has(p) ? 'disabled title="Ocupada en ese horario"' : ''}>${esc(p)}</button>`).join('')}</span>` : ''}</span><span></span><button type="button" class="x" data-nr="rms" data-i="${i}" aria-label="Quitar ${esc(it.name)}">×</button></li>`; })];
  dlg.innerHTML = `<form class="modal-in nr" data-nr-form novalidate><h3>Nueva reserva</h3>
    <p class="small">Para quien llega en persona, llama o escribe. Queda aprobada y la persona recibe su comprobante por correo.</p>
    <div class="nr-persona">${u ? `<p class="nr-elegida"><span><b>${esc(u.name)}</b><small>${u.role === 'profesor' ? 'Profesor' : 'Estudiante'} · ${esc(u.email || u.id)}</small></span><button type="button" class="btn-3 sm" data-nr="persona-otra">Cambiar</button></p>`
      : buscador({ nombre: 'nr-persona', opciones: personas, etiqueta: 'A nombre de', placeholder: 'Escribe el nombre o el correo…' })}</div>
    <div class="nr-fechas"><label>Retiro<input type="datetime-local" name="from" value="${isoLocal(d.from)}" step="600"></label><label>Devolución<input type="datetime-local" name="to" value="${isoLocal(d.to)}" step="600"></label></div>
    ${buscador({ nombre: 'nr-item', opciones: cosas, etiqueta: d.lines.length || d.spaces.length ? 'Añadir otro artículo o espacio' : 'Qué se presta', placeholder: 'Escribe el nombre, la marca o el código…' })}
    ${filas.length ? `<ul class="mod edit-lines nr-lineas">${filas.join('')}</ul>` : '<p class="small nr-vacio">Todavía no hay nada en esta reserva.</p>'}
    <label>Motivo <small>opcional</small><input name="motivo" value="${esc(d.motivo)}" placeholder="Para qué es"></label>
    ${d.err ? `<p class="err" role="alert">${d.err}</p>` : ''}
    <div class="row grupo"><button class="btn">Crear y aprobar</button><button type="button" class="btn-3" data-nr="cerrar">Cancelar</button></div></form>`;
  if (foco) dlg.querySelector(foco)?.focus();
}

function guardar() {
  const { S, item, user, me } = X, s = S();
  const fallo = m => { d.err = m; dibujar(); };
  if (!d.persona) return fallo('Elige a nombre de quién va la reserva.');
  if (d.from < Date.now() - 6e5) return fallo('El retiro ya pasó. Elige una hora desde ahora.');
  if (!(d.to > d.from)) return fallo('La devolución tiene que ser después del retiro.');
  if (!enHorario(d.from)) return fallo('La bodega entrega de lunes a viernes, de 08:30 a 17:20. Elige un retiro en ese horario.');
  if (!enHorario(d.to) && ![...d.lines, ...d.spaces].every(l => X.item(l.itemId).anyReturn)) return fallo('La bodega recibe de lunes a viernes, de 08:30 a 17:20. Elige una devolución en ese horario.');
  if (!d.lines.length && !d.spaces.length) return fallo('Añade al menos un artículo o espacio.');
  const c = X.EV.cierreEn(d.from) || X.EV.cierreEn(d.to); if (c) return fallo(`Ese horario cae en un cierre de la bodega (${X.esc(c.titulo)}).`);
  for (const l of d.lines) { const it = item(l.itemId), n = libres(it); if (l.qty > n) return fallo(`Solo quedan ${n} de ${X.esc(it.name)} en ese horario.`); }
  for (const sp of d.spaces) { const it = item(sp.itemId); if (!libres(it)) return fallo(`${X.esc(it.name)} está ocupado en ese horario.`); }
  const antes = X.foto();
  const r = { id: 'r-' + Date.now(), code: `${X.prefijo}-${s.seq++}`, userId: d.persona, state: 'aprobada', created: Date.now(), from: d.from, to: d.to, motivo: d.motivo.trim(), nota: '',
    lines: d.lines.map(l => ({ itemId: l.itemId, qty: l.qty, units: [] })),
    spaces: d.spaces.map(sp => { const it = item(sp.itemId); return { itemId: sp.itemId, pcs: it.pcs ? (sp.pcs.length ? [...sp.pcs] : it.pcs.filter(p => !X.pcsTaken(it, d.from, d.to).has(p))) : [] }; }),
    approvedBy: me().name, history: [{ t: Date.now(), text: `Creada y aprobada por ${me().name}` }] };
  X.asignar(r); s.res.push(r); X.A.avisos.aprobada(r); X.save();
  BA.cerrar(dlg); ir(href('reserva', r.id)); X.update();
  X.toast(`Reserva ${r.code} para ${user(d.persona).name}: aprobada, con su comprobante por correo.`, antes);
}

document.addEventListener('bc-elegir', e => {
  if (!d || !dlg?.open) return;
  const { nombre, valor } = e.detail;
  if (nombre === 'nr-persona') { d.persona = valor; d.err = ''; return dibujar('[data-buscador="nr-item"] input'); }
  if (nombre === 'nr-item') { const it = X.item(valor); if (!it) return;
    if (it.type === 'espacio') d.spaces.push({ itemId: it.id, pcs: [] }); else d.lines.push({ itemId: it.id, qty: 1 });
    d.err = ''; dibujar('[data-buscador="nr-item"] input'); }
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-nueva-reserva]'); if (t && X) { e.preventDefault(); return abrir(+t.dataset.nuevaReserva || 0); }
  const b = e.target.closest('[data-nr]'); if (!b || !d) return;
  const i = +b.dataset.i;
  switch (b.dataset.nr) {
    case 'cerrar': return BA.cerrar(dlg);
    case 'persona-otra': d.persona = ''; return dibujar('[data-buscador="nr-persona"] input');
    case 'inc': d.lines[i].qty++; break;
    case 'dec': if (--d.lines[i].qty < 1) d.lines.splice(i, 1); break;
    case 'rm': d.lines.splice(i, 1); break;
    case 'rms': d.spaces.splice(i, 1); break;
    case 'pc': { const s = d.spaces[i], p = b.dataset.pc; s.pcs = s.pcs.includes(p) ? s.pcs.filter(x => x !== p) : [...s.pcs, p]; break; }
  }
  d.err = ''; dibujar();
});
document.addEventListener('change', e => {
  if (!d || !e.target.closest('[data-nr-form]')) return;
  const { name, value } = e.target;
  if (name === 'from' || name === 'to') { const t = new Date(value).getTime(); if (t) { const dur = d.to - d.from; d[name] = t; if (name === 'from' && !(d.to > t)) d.to = t + Math.max(dur, 36e5); } d.err = ''; dibujar(`[name=${name}]`); }
});
document.addEventListener('input', e => { if (d && e.target.closest('[data-nr-form]') && e.target.name === 'motivo') d.motivo = e.target.value; });
document.addEventListener('submit', e => { if (e.target.closest('[data-nr-form]')) { e.preventDefault(); guardar(); } });
