// El Panel del día de la bodega, como tablero: lo urgente en números, el día en una línea de tiempo, el estado y la
// carga en gráficas, y el trabajo en tres colas. Solo dibuja; lo que se hace (aprobar, entregar, devolver) lo siguen
// manejando app.js y admin.js. Los colores salen de tokens.css: el de cada estado es el de la etiqueta de estado.
import { sugerencia } from './admin.js';

let X;
// Lo que solo vive en pantalla: la cola abierta y el día que muestra la agenda (0 = hoy)
const ui = { cola: null, dia: 0 };
export const init = ctx => {
  X = ctx;
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-cola]'), d = e.target.closest('[data-dia]');
    if (c) { ui.cola = c.dataset.cola; if (!c.matches('[data-act]')) X.update(); }
    if (d) { ui.dia = d.dataset.dia === '0' ? 0 : ui.dia + +d.dataset.dia; X.update(); }
  });
};

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], DIA3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const OPEN = 8 * 60 + 30, CLOSE = 17 * 60 + 20;               // el horario de la bodega
const G0 = 8 * 60, G1 = 18 * 60, HORA = 60, EV = 58;            // la agenda dibuja de 08:00 a 18:00, 60 px por hora
const mins = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
const yOf = m => (Math.max(G0, Math.min(G1, m)) - G0) / 60 * HORA;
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
  const lista = r => [...r.lines.map(l => `${item(l.itemId).name}${l.qty > 1 ? ' × ' + l.qty : ''}`), ...r.spaces.map(s => item(s.itemId).name)].join(' · ');

  // ----- las cuatro tarjetas de arriba: el número y la razón para mirarlo -----
  const sub = {
    review: review[0] ? `La más antigua: ${esc(user(review[0].userId).name)}, ${X.ago(review[0].created)}` : 'Todo revisado',
    ret: retiros[0] ? `Siguiente: ${hm(retiros[0].from)} · ${esc(user(retiros[0].userId).name)}` : 'Ninguno para hoy',
    dev: devs[0] ? `Siguiente: ${hm(devs[0].to)} · ${esc(user(devs[0].userId).name)}` : 'Ninguna para hoy',
    ven: overdue[0] ? `${esc(user(overdue[0].userId).name)}, hace ${Math.max(1, Math.round((now - overdue[0].to) / 60e3))} min` : 'Nada vencido',
  };
  const stat = (n, lbl, s, color, cola, alerta) => `<button class="stat${alerta ? ' alert' : ''}" data-cola="${cola}" style="--tc:var(--${color})"><b class="num">${n}</b><span class="lbl">${lbl}</span><small>${s}</small></button>`;
  const tiles = `<div class="db-tiles">${stat(review.length, 'Por revisar', sub.review, 'st-review', 'revision')}
    ${stat(retiros.length, 'Retiros hoy', sub.ret, 'st-approved', 'retiro')}${stat(devs.length, 'Devoluciones hoy', sub.dev, 'st-active', 'curso')}
    ${stat(overdue.length, overdue.length === 1 ? 'Vencida' : 'Vencidas', sub.ven, 'st-overdue', 'vencida', overdue.length > 0)}</div>`;

  // ----- agenda del día, como la de un calendario: las horas a la izquierda y cada retiro o devolución en su hora -----
  const dia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + ui.dia), esHoy = ui.dia === 0;
  const evs = [];
  for (const r of res.filter(x => HOLDING.includes(x.state))) {
    if (sameDay(r.from, dia)) evs.push({ r, t: r.from, k: 'ret', txt: ['curso', 'vencida'].includes(r.state) ? 'Retirada' : 'Retiro' });
    if (sameDay(r.to, dia)) evs.push({ r, t: r.to, k: 'dev', txt: 'Devolución' });
  }
  evs.sort((a, b) => a.t - b.t || a.k.localeCompare(b.k));
  const laid = []; let cl = [], clEnd = -1;
  const flush = () => { const n = Math.max(1, ...cl.map(e => e.col + 1)); cl.forEach(e => { e.n = n; laid.push(e); }); cl = []; };
  for (const e of evs) { e.y = Math.min(yOf(mins(e.t)), (G1 - G0) / 60 * HORA - EV);
    if (cl.length && e.y >= clEnd) flush();
    const used = cl.filter(c => c.y + EV > e.y).map(c => c.col); let col = 0; while (used.includes(col)) col++;
    e.col = col; cl.push(e); clEnd = Math.max(clEnd, e.y + EV); }
  flush();
  const color = s => `st-${s === 'revision' ? 'review' : s === 'aprobada' ? 'approved' : s === 'curso' ? 'active' : 'overdue'}`;
  const cola = s => s === 'revision' ? 'revision' : s === 'aprobada' ? 'retiro' : s === 'curso' ? 'curso' : 'vencida';
  const horas = []; for (let h = G0 / 60; h < G1 / 60; h++) horas.push(h);
  const ahoraY = esHoy && mins(now) >= G0 && mins(now) <= G1 ? yOf(mins(now)) : null;
  const dlabel = esHoy ? 'Hoy' : ui.dia === 1 ? 'Mañana' : ui.dia === -1 ? 'Ayer' : DIAS[dia.getDay()];
  const agenda = `<section class="db-card ag"><h3>Agenda <span class="ag-nav"><button data-dia="-1" aria-label="Día anterior">‹</button><button data-dia="0"${esHoy ? ' disabled' : ''}>Hoy</button><button data-dia="1" aria-label="Día siguiente">›</button></span></h3>
    <p class="ag-day"><b>${dlabel}</b> · ${DIA3[dia.getDay()]} ${dia.getDate()} de ${MESES[dia.getMonth()]} <small>${evs.length ? plural(evs.length, 'movimiento', 'movimientos') : 'sin movimientos'}</small></p>
    <div class="ag-grid" style="height:${(G1 - G0) / 60 * HORA}px">
      <div class="ag-off" style="top:0;height:${yOf(OPEN)}px"></div><div class="ag-off" style="top:${yOf(CLOSE)}px;bottom:0"></div>
      ${horas.map(h => `<div class="ag-h" style="top:${(h * 60 - G0) / 60 * HORA}px"><span>${String(h).padStart(2, '0')}:00</span></div>`).join('')}
      <div class="ag-plot">${laid.map(e => `<button class="ag-ev ${e.k}" data-act="open" data-id="${e.r.id}" data-cola="${cola(e.r.state)}" style="top:${e.y}px;height:${EV}px;left:${e.col / e.n * 100}%;width:calc(${100 / e.n}% - 4px);--tc:var(--${color(e.r.state)})" title="${esc(user(e.r.userId).name)} · ${e.r.code} · ${STATES[e.r.state][0]}">
        <b>${hm(e.t)} <em>${e.txt}</em></b><span>${esc(user(e.r.userId).name)}</span>${e.n < 2 ? `<small>${esc(lista(e.r))}</small>` : ''}</button>`).join('')}
        ${ahoraY != null ? `<div class="ag-now" style="top:${ahoraY}px"><span>${hm(now)}</span></div>` : ''}
        ${evs.length ? '' : '<p class="ag-empty">Nada que retirar ni devolver este día.</p>'}</div></div></section>`;

  // ----- colas de trabajo: una sola a la vez, con su contador siempre a la vista -----
  const enCurso = r => `<li class="req" data-res="${r.id}"><div class="req-h static"><span class="code">${r.code}</span><span><b>${esc(user(r.userId).name)}</b><small>${esc(lista(r))}</small></span><span class="small">devuelve ${X.when(r.to)}</span></div>
    <div class="req-b"><button class="btn-2" data-act="returned" data-id="${r.id}">Registrar devolución</button></div></li>`;
  const venc = r => { const u = user(r.userId);
    return `<li class="overdue" data-res="${r.id}">${tag('vencida')}<p><b>${esc(u.name)}</b> debía devolver ${r.lines.map(l => l.units.join(', ')).join(', ')} a las ${hm(r.to)}. Está bloqueado hasta que devuelva.</p>
      <div class="row"><a class="btn-2" href="${wa(u)}" target="_blank" rel="noopener">WhatsApp</a><button class="btn-2" data-act="returned" data-id="${r.id}">Registrar devolución</button></div></li>`; };
  const colas = [['revision', 'Por revisar', review, queues.reqRow, 'st-review', 'Todo revisado. Las nuevas aparecen aquí solas.'],
    ['retiro', 'Para retirar', pick, queues.reqRow, 'st-approved', 'Nada por entregar.'],
    ['curso', 'En curso', curso, enCurso, 'st-active', 'Nada en la calle.'],
    ['vencida', 'Vencidas', overdue, venc, 'st-overdue', 'Nada vencido.']];
  if (!colas.some(c => c[0] === ui.cola)) ui.cola = (colas.find(c => c[2].length) || colas[0])[0];
  const act = colas.find(c => c[0] === ui.cola);
  const queue = `<section class="db-card qcard"><div class="qtabs" role="tablist">${colas.map(c => `<button role="tab" class="qtab${c[0] === 'vencida' && c[2].length ? ' hot' : ''}" aria-selected="${c[0] === ui.cola}" data-cola="${c[0]}" style="--tc:var(--${c[4]})">${c[1]} <span class="count">${c[2].length}</span></button>`).join('')}</div>
    <ul class="rlist qlist">${act[2].map(act[3]).join('') || `<li class="empty-s">${act[5]}</li>`}</ul></section>`;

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
      <div class="c7-stack" style="height:${Math.max(4, (c.r + c.v) / tope * 110)}px" title="${c.r} retiros, ${c.v} devoluciones">${c.v ? `<i class="d" style="flex:${c.v}"></i>` : ''}${c.r ? `<i class="r" style="flex:${c.r}"></i>` : ''}</div></div>
      <span class="c7-d">${DIA3[c.d.getDay()]} ${c.d.getDate()}</span></div>`).join('')}</div>
    <p class="key"><i class="r"></i>Retiros <i class="d"></i>Devoluciones</p></section>`;

  // ----- cuánto del inventario está en la calle ahora -----
  const porCat = X.CAT.categorias.filter(c => c.id !== 'espacios').map(c => { let tot = 0, uso = 0;
    for (const it of items.filter(i => i.cat === c.id && i.type !== 'espacio')) { const t = usable(it); tot += t; uso += Math.max(0, t - freeCount(it, now, now + 36e5)); }
    return { n: c.name, tot, uso }; }).filter(c => c.tot);
  const ocupacion = `<section class="db-card"><h3>En la calle ahora <small>Unidades prestadas</small></h3>
    <ul class="mt">${porCat.map(c => { const p = c.uso / c.tot; return `<li><span>${esc(c.n)}</span><div class="mt-bar" role="img" aria-label="${c.uso} de ${c.tot}"><i style="width:${Math.max(p * 100, c.uso ? 3 : 0)}%"${p >= .8 ? ' class="hot"' : ''}></i></div><b>${c.uso}<small> / ${c.tot}</small></b></li>`; }).join('') || '<li class="empty-s">Sin equipo en el catálogo.</li>'}</ul></section>`;

  // ----- lo que más se pide -----
  const pedidos = new Map();
  for (const r of res.filter(x => !['rechazada', 'cancelada'].includes(x.state))) { for (const l of r.lines) pedidos.set(l.itemId, (pedidos.get(l.itemId) || 0) + l.qty); for (const s of r.spaces) pedidos.set(s.itemId, (pedidos.get(s.itemId) || 0) + 1); }
  const top = [...pedidos].sort((a, b) => b[1] - a[1]).slice(0, 5), maxP = top[0]?.[1] || 1;
  const masPedido = `<section class="db-card"><h3>Lo más pedido <small>Sin rechazadas</small></h3>
    <ul class="mt">${top.map(([id, n], i) => `<li><span>${esc(item(id).name)}</span><div class="mt-bar"><i style="width:${n / maxP * 100}%"${i ? ' class="soft"' : ''}></i></div><b>${n}</b></li>`).join('') || '<li class="empty-s">Todavía no hay reservas.</li>'}</ul></section>`;

  // ----- control: lo que no es una reserva pero la bodega debe ver -----
  const fuera = items.flatMap(i => (i.units || []).filter(u => u.state !== 'ok'));
  const restringidas = S().users.filter(u => ['bloqueado', 'suspendido'].includes(u.state)).length;
  const egresos = S().users.filter(u => sugerencia(u)).length;
  const avisosHoy = (S().outbox || []).filter(m => sameDay(m.t, hoy)).length;
  const ctl = (n, t, s, page) => `<button class="ctl" data-act="page" data-id="${page}"><b>${n}</b><span><b>${t}</b><small>${s}</small></span></button>`;
  const control = `<div class="db-ctl">${ctl(fuera.length, 'Fuera de servicio', fuera.length ? `${fuera.filter(u => u.state === 'mant').length} en mantenimiento, ${fuera.filter(u => u.state === 'danada').length} dañadas` : 'Todo en servicio', 'inventario')}
    ${ctl(restringidas, 'Restringidas', 'Bloqueadas o suspendidas', 'cuentas')}${ctl(egresos, 'Posibles egresos', 'Decide la bodega', 'cuentas')}${ctl(avisosHoy, 'Avisos hoy', 'Correos del sistema', 'avisos')}</div>`;

  const fecha = `${DIAS[hoy.getDay()]} ${hoy.getDate()} de ${MESES[hoy.getMonth()]}`;
  return `<div class="db">
    <header class="db-head"><div><h2>${fecha}</h2><p>${atender ? `Hay <b>${plural(atender, 'cosa', 'cosas')}</b> que atender ahora: ${[review.length && plural(review.length, 'solicitud por revisar', 'solicitudes por revisar'), overdue.length && plural(overdue.length, 'devolución vencida', 'devoluciones vencidas')].filter(Boolean).join(' y ')}.` : 'Nada urgente: todo al día.'} <span class="live"><i></i>en vivo</span></p></div>
      <div class="row">${X.isN() ? '' : '<button class="sim" data-act="arrive">Simular: llega una reserva nueva</button>'}<button class="btn-2" data-act="export">Exportar a Excel</button></div></header>
    ${tiles}
    <div class="db-main"><div class="db-col">${agenda}</div><div class="db-col">${queue}${estado}${proximos}</div><div class="db-col">${ocupacion}${masPedido}${control}</div></div></div>`;
}
