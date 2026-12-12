// El Panel del día de la bodega, como tablero: lo urgente en números, el día en una línea de tiempo, el estado y la
// carga en gráficas, y el trabajo en tres colas. Solo dibuja; lo que se hace (aprobar, entregar, devolver) lo siguen
// manejando app.js y admin.js. Los colores salen de tokens.css: el de cada estado es el de la etiqueta de estado.
import { sugerencia } from './admin.js';

let X;
export const init = ctx => { X = ctx; };

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], DIA3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const OPEN = 8 * 60 + 30, CLOSE = 17 * 60 + 20;               // el horario de la bodega
const mins = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
const pct = m => Math.max(0, Math.min(100, (m - OPEN) / (CLOSE - OPEN) * 100));
const sameDay = (t, d) => new Date(t).toDateString() === d.toDateString();
const firstName = n => String(n).split(' ')[0];
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

export function panelView(queues) {
  const { S, esc, user, item, hm, tag, usable, freeCount, wa, HOLDING, STATES } = X, now = Date.now(), hoy = new Date();
  const res = S().res, items = S().items.filter(i => !i.hidden);
  const review = res.filter(r => r.state === 'revision').sort((a, b) => a.from - b.from);
  const pick = res.filter(r => r.state === 'aprobada').sort((a, b) => a.from - b.from);
  const curso = res.filter(r => r.state === 'curso').sort((a, b) => a.to - b.to);
  const overdue = res.filter(r => r.state === 'vencida');
  const retiros = res.filter(r => ['aprobada', 'revision'].includes(r.state) && sameDay(r.from, hoy)).sort((a, b) => a.from - b.from);
  const devs = res.filter(r => ['curso', 'vencida'].includes(r.state) && sameDay(r.to, hoy)).sort((a, b) => a.to - b.to);
  const atender = review.length + overdue.length;

  // ----- las cuatro tarjetas de arriba: el número, y la razón para mirarlo -----
  const sub = {
    review: review[0] ? `La más antigua: ${esc(user(review[0].userId).name)}, ${X.ago(review[0].created)}` : 'Todo revisado',
    ret: retiros[0] ? `Siguiente: ${hm(retiros[0].from)} · ${esc(user(retiros[0].userId).name)}` : 'Ninguno para hoy',
    dev: devs[0] ? `Siguiente: ${hm(devs[0].to)} · ${esc(user(devs[0].userId).name)}` : 'Ninguna para hoy',
    ven: overdue[0] ? `${esc(user(overdue[0].userId).name)}, hace ${Math.max(1, Math.round((now - overdue[0].to) / 60e3))} min` : 'Nada vencido',
  };
  const tile = (n, lbl, s, color, href, alerta) => `<a class="stat${alerta ? ' alert' : ''}" href="#${href}" style="--tc:var(--${color})"><b class="num">${n}</b><span class="lbl">${lbl}</span><small>${s}</small></a>`;
  const tiles = `<div class="db-tiles">${tile(review.length, 'Por revisar', sub.review, 'st-review', 'cola-revision')}
    ${tile(retiros.length, 'Retiros hoy', sub.ret, 'st-approved', 'linea')}${tile(devs.length, 'Devoluciones hoy', sub.dev, 'st-active', 'linea')}
    ${tile(overdue.length, overdue.length === 1 ? 'Vencida' : 'Vencidas', sub.ven, 'st-overdue', 'cola-curso', overdue.length > 0)}</div>`;

  // ----- cuatro avisos de control: lo que no es una reserva pero la bodega debe ver -----
  const fuera = items.flatMap(i => (i.units || []).filter(u => u.state !== 'ok'));
  const restringidas = S().users.filter(u => ['bloqueado', 'suspendido'].includes(u.state)).length;
  const egresos = S().users.filter(u => sugerencia(u)).length;
  const avisosHoy = (S().outbox || []).filter(m => sameDay(m.t, hoy)).length;
  const ctl = (n, t, s, page) => `<button class="ctl" data-act="page" data-id="${page}"><b>${n}</b><span><b>${t}</b><small>${s}</small></span><i aria-hidden="true">↗</i></button>`;
  const control = `<div class="db-ctl">${ctl(fuera.length, 'Fuera de servicio', fuera.length ? `Unidades: ${fuera.filter(u => u.state === 'mant').length} en mantenimiento, ${fuera.filter(u => u.state === 'danada').length} dañadas` : 'Unidades, todo en servicio', 'inventario')}
    ${ctl(restringidas, 'Restringidas', 'Cuentas bloqueadas o suspendidas', 'cuentas')}${ctl(egresos, 'Posibles egresos', 'Solo un consejo: decide la bodega', 'cuentas')}
    ${ctl(avisosHoy, 'Avisos hoy', 'Correos enviados por el sistema', 'avisos')}</div>`;

  // ----- línea del día -----
  const evs = [...retiros.map(r => ({ r, t: r.from, k: 'ret' })), ...devs.map(r => ({ r, t: r.to, k: 'dev' }))];
  const lane = k => { const list = evs.filter(e => e.k === k), ends = [];
    const out = list.map(e => { const x = pct(mins(e.t)); let row = ends.findIndex(end => x - end >= 15); if (row < 0) { row = ends.length; ends.push(x); } else ends[row] = x;
      return { ...e, x, row }; });
    return { out, rows: Math.max(1, ends.length) }; };
  const ret = lane('ret'), dev = lane('dev');
  const mark = e => `<button class="tl-ev${e.x > 86 ? ' fin' : ''}" data-act="open" data-id="${e.r.id}" style="left:${e.x}%;top:${e.row * 46}px;--tc:var(--st-${e.r.state === 'revision' ? 'review' : e.r.state === 'aprobada' ? 'approved' : e.r.state === 'curso' ? 'active' : 'overdue'})" title="${esc(user(e.r.userId).name)} · ${e.r.code} · ${STATES[e.r.state][0]}"><b class="code">${hm(e.t)}</b><span>${esc(firstName(user(e.r.userId).name))}</span></button>`;
  const ticks = []; for (let h = 9; h <= 17; h++) ticks.push(h);
  const ahora = mins(now) >= OPEN && mins(now) <= CLOSE ? pct(mins(now)) : null;
  const linea = `<section class="db-card" id="linea"><h3>Hoy, hora por hora <small>La bodega atiende de 08:30 a 17:20</small></h3>
    ${evs.length ? `<div class="tl-scroll"><div class="tl"><div class="tl-plot">
      <div class="tl-lane" style="height:${ret.rows * 46}px"><span class="tl-name">Retiros</span>${ret.out.map(mark).join('')}</div>
      <div class="tl-axis">${ticks.map(h => `<span style="left:${pct(h * 60)}%">${String(h).padStart(2, '0')}:00</span>`).join('')}</div>
      <div class="tl-lane" style="height:${dev.rows * 46}px"><span class="tl-name">Devoluciones</span>${dev.out.map(mark).join('')}</div>
      ${ahora != null ? `<div class="tl-now" style="left:${ahora}%"><span>ahora ${hm(now)}</span></div>` : ''}</div></div></div>
      <ol class="tl-list">${[...evs].sort((a, b) => a.t - b.t).map(e => `<li><button data-act="open" data-id="${e.r.id}"><b class="code">${hm(e.t)}</b><span>${e.k === 'ret' ? 'Retiro' : 'Devolución'} · <b>${esc(user(e.r.userId).name)}</b></span>${tag(e.r.state)}</button></li>`).join('')}</ol>` : '<p class="empty-s">Hoy no hay retiros ni devoluciones.</p>'}</section>`;

  // ----- estado de todas las reservas: una barra delgada con su lista -----
  const grupos = [['revision', 'En revisión', 'review'], ['aprobada', 'Aprobada', 'approved'], ['curso', 'En curso', 'active'], ['vencida', 'Vencida', 'overdue']];
  const cerradas = res.filter(r => !HOLDING.includes(r.state)).length;
  const filas = [...grupos.map(([k, n, c]) => ({ n, c: `var(--st-${c})`, v: res.filter(r => r.state === k).length })), { n: 'Cerradas', c: 'var(--field-border)', v: cerradas }];
  const total = filas.reduce((a, f) => a + f.v, 0) || 1;
  const estado = `<section class="db-card"><h3>Estado de las reservas</h3>
    <p class="big"><b>${res.filter(r => HOLDING.includes(r.state)).length}</b> abiertas <small>de ${res.length} en total</small></p>
    <div class="seg" role="img" aria-label="${filas.map(f => `${f.n}: ${f.v}`).join(', ')}">${filas.filter(f => f.v).map(f => `<i style="flex:${f.v};background:${f.c}" title="${f.n}: ${f.v}"></i>`).join('')}</div>
    <ul class="lg">${filas.map(f => `<li><i style="background:${f.c}"></i><span>${f.n}</span><b>${f.v}</b><small>${Math.round(f.v / total * 100)}%</small></li>`).join('')}</ul></section>`;

  // ----- próximos días: cuántos retiros y devoluciones trae cada uno -----
  const dias = []; for (let k = 0, d = new Date(hoy); dias.length < 7 && k < 14; k++, d = new Date(d.getTime() + 864e5)) { if (k && [0, 6].includes(d.getDay())) continue; dias.push(new Date(d)); }
  const cuenta = dias.map(d => ({ d, r: res.filter(x => HOLDING.includes(x.state) && sameDay(x.from, d)).length, v: res.filter(x => HOLDING.includes(x.state) && sameDay(x.to, d)).length }));
  const tope = Math.max(4, ...cuenta.map(c => c.r + c.v));
  const proximos = `<section class="db-card"><h3>Próximos días <small>Retiros y devoluciones</small></h3>
    <div class="c7s" role="img" aria-label="${cuenta.map(c => `${DIA3[c.d.getDay()]} ${c.d.getDate()}: ${c.r} retiros, ${c.v} devoluciones`).join('; ')}">${cuenta.map((c, i) => `<div class="c7${i === 0 ? ' hoy' : ''}"><div class="c7-col">${c.r + c.v ? `<span class="c7-n">${c.r + c.v}</span>` : ''}
      <div class="c7-stack" style="height:${Math.max(4, (c.r + c.v) / tope * 130)}px" title="${c.r} retiros, ${c.v} devoluciones">${c.v ? `<i class="d" style="flex:${c.v}"></i>` : ''}${c.r ? `<i class="r" style="flex:${c.r}"></i>` : ''}</div></div>
      <span class="c7-d">${DIA3[c.d.getDay()]} ${c.d.getDate()}</span></div>`).join('')}</div>
    <p class="key"><i class="r"></i>Retiros <i class="d"></i>Devoluciones</p></section>`;

  // ----- cuánto del inventario está en la calle ahora -----
  const porCat = X.CAT.categorias.filter(c => c.id !== 'espacios').map(c => { let tot = 0, uso = 0;
    for (const it of items.filter(i => i.cat === c.id && i.type !== 'espacio')) { const t = usable(it); tot += t; uso += Math.max(0, t - freeCount(it, now, now + 36e5)); }
    return { n: c.name, tot, uso }; }).filter(c => c.tot);
  const ocupacion = `<section class="db-card"><h3>En la calle ahora <small>Unidades prestadas por categoría</small></h3>
    <ul class="mt">${porCat.map(c => { const p = c.uso / c.tot; return `<li><span>${esc(c.n)}</span><div class="mt-bar" role="img" aria-label="${c.uso} de ${c.tot}"><i style="width:${Math.max(p * 100, c.uso ? 3 : 0)}%"${p >= .8 ? ' class="hot"' : ''}></i></div><b>${c.uso}<small> / ${c.tot}</small></b></li>`; }).join('') || '<li class="empty-s">Sin equipo en el catálogo.</li>'}</ul></section>`;

  // ----- lo que más se pide -----
  const pedidos = new Map();
  for (const r of res.filter(x => !['rechazada', 'cancelada'].includes(x.state))) { for (const l of r.lines) pedidos.set(l.itemId, (pedidos.get(l.itemId) || 0) + l.qty); for (const s of r.spaces) pedidos.set(s.itemId, (pedidos.get(s.itemId) || 0) + 1); }
  const top = [...pedidos].sort((a, b) => b[1] - a[1]).slice(0, 5), maxP = top[0]?.[1] || 1;
  const masPedido = `<section class="db-card"><h3>Lo más pedido <small>Unidades en las reservas, sin las rechazadas</small></h3>
    <ul class="mt">${top.map(([id, n], i) => `<li><span>${esc(item(id).name)}</span><div class="mt-bar"><i style="width:${n / maxP * 100}%"${i ? ' class="soft"' : ''}></i></div><b>${n}</b></li>`).join('') || '<li class="empty-s">Todavía no hay reservas.</li>'}</ul></section>`;

  // ----- las tres colas de trabajo -----
  const enCurso = r => `<li class="req" data-res="${r.id}"><div class="req-h static"><span class="code">${r.code}</span><span><b>${esc(user(r.userId).name)}</b><small>${esc([...r.lines.map(l => `${item(l.itemId).name}${l.qty > 1 ? ' × ' + l.qty : ''}`), ...r.spaces.map(s => item(s.itemId).name)].join(' · '))}</small></span><span class="small">devuelve ${X.when(r.to)}</span></div>
    <div class="req-b"><button class="btn-2" data-act="returned" data-id="${r.id}">Registrar devolución</button></div></li>`;
  const venc = r => { const u = user(r.userId);
    return `<div class="overdue" data-res="${r.id}">${tag('vencida')}<p><b>${esc(u.name)}</b> debía devolver ${r.lines.map(l => l.units.join(', ')).join(', ')} a las ${hm(r.to)}. Está bloqueado hasta que devuelva.</p>
      <div class="row"><a class="btn-2" href="${wa(u)}" target="_blank" rel="noopener">WhatsApp</a><button class="btn-2" data-act="returned" data-id="${r.id}">Registrar devolución</button></div></div>`; };
  const col = (id, t, n, color, body) => `<section class="kcol" id="${id}" style="--tc:var(--${color})"><h3>${t} <span class="count">${n}</span></h3>${body}</section>`;
  const kanban = `<div class="db-kan">
    ${col('cola-revision', 'Por revisar', review.length, 'st-review', `<ul class="rlist">${review.map(queues.reqRow).join('') || '<li class="empty-s">Todo revisado. Las nuevas aparecen aquí solas.</li>'}</ul>`)}
    ${col('cola-retiro', 'Listas para retirar', pick.length, 'st-approved', `<ul class="rlist">${pick.map(queues.reqRow).join('') || '<li class="empty-s">Nada por entregar.</li>'}</ul>`)}
    ${col('cola-curso', 'En curso y vencidas', curso.length + overdue.length, 'st-active', `${overdue.map(venc).join('')}<ul class="rlist">${curso.map(enCurso).join('') || (overdue.length ? '' : '<li class="empty-s">Nada en la calle.</li>')}</ul>`)}</div>`;

  const fecha = `${DIAS[hoy.getDay()]} ${hoy.getDate()} de ${MESES[hoy.getMonth()]}`;
  return `<div class="db">
    <header class="db-head"><div><h2>${fecha}</h2><p>${atender ? `Hay <b>${plural(atender, 'cosa', 'cosas')}</b> que atender ahora: ${[review.length && plural(review.length, 'solicitud por revisar', 'solicitudes por revisar'), overdue.length && plural(overdue.length, 'devolución vencida', 'devoluciones vencidas')].filter(Boolean).join(' y ')}.` : 'Nada urgente: todo al día.'} <span class="live"><i></i>en vivo</span></p></div>
      <div class="row">${X.isN() ? '' : '<button class="sim" data-act="arrive">Simular: llega una reserva nueva</button>'}<button class="btn-2" data-act="export">Exportar a Excel</button></div></header>
    ${tiles}${linea}${kanban}<div class="db-grid">${estado}${proximos}${ocupacion}${masPedido}</div>${control}</div>`;
}
