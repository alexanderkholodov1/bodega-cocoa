// El Panel del día: todo lo del día de la bodega en una sola pantalla. Cuatro cifras arriba (cada una lleva a su lista),
// la agenda del día como un calendario, la cola de trabajo con sus acciones a un clic y, a la derecha, el estado de
// las reservas, lo más pedido y la carga de la semana. Solo dibuja: lo que se hace lo siguen manejando app.js y admin.js.
// Todo número o nombre es un enlace a su página (ruta.js), así nadie tiene que acordarse de dónde está cada cosa.
import { R, href, poner } from './ruta.js';
import { sugerencia } from './admin.js';
import * as G from './graficas.js';
import * as BA from './base.js';

let X;
export const init = ctx => { X = ctx; };

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], DIA3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const OPEN = 8 * 60 + 30, CLOSE = 17 * 60 + 20, G0 = 8 * 60, G1 = 18 * 60;   // horario de la bodega y rango que dibuja la agenda
const mins = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
const sameDay = (t, d) => new Date(t).toDateString() === d.toDateString();
const isoDia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const deIso = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const lista = (r, item) => [...r.lines.map(l => `${item(l.itemId).name}${l.qty > 1 ? ' × ' + l.qty : ''}`), ...r.spaces.map(s => item(s.itemId).name)];
const resumen = (r, item) => { const l = lista(r, item); return l.length > 2 ? `${l[0]} y ${l.length - 1} más` : l.join(' · '); };

// ---------- agenda tipo calendario: una franja por hora, a todo el ancho; dentro, lo que pasa en esa hora, uno bajo otro ----------
// Retiros y devoluciones son momentos, no duraciones: cada uno va en la franja de su hora, ordenado por minuto. Así nada se
// pone lado a lado ni se recorta. dias: lista de fechas (1 en el panel, varios en la semana). La usa también la página Calendario.
// crear: cada hora libre lleva un «+» para agregar ahí una reserva o un evento (en el calendario)
// La leyenda de los colores de la agenda y el calendario: cada color va con su nombre (y en el bloque, con su texto)
export const leyenda = () => `<span class="cal-ley"><span><i class="k ret"></i>Retiro</span><span><i class="k dev"></i>Devolución</span><span><i class="k pend"></i>Por aprobar</span><span><i class="k late"></i>Vencida</span><span><i class="k man"></i>Evento</span></span>`;
export function agenda(dias, { px = 44, compacto = false, destacar, crear = false } = {}) {
  const { S, esc, user, item, hm, HOLDING } = X, res = S().res.filter(r => HOLDING.includes(r.state)), ahora = Date.now(), hAhora = new Date(ahora).getHours();
  const horas = Array.from({ length: (G1 - G0) / 60 }, (_, i) => G0 / 60 + i);
  const eventos = d => { const evs = [];
    for (const r of res) { if (sameDay(r.from, d)) evs.push({ r, t: r.from, k: 'ret' }); if (sameDay(r.to, d)) evs.push({ r, t: r.to, k: 'dev' }); }
    for (const e of X.EV.delDia(d)) evs.push({ man: e, t: Math.max(e.desde, new Date(d.getFullYear(), d.getMonth(), d.getDate(), G0 / 60).getTime()), k: 'man' });
    return evs.sort((a, b) => mins(a.t) - mins(b.t) || a.k.localeCompare(b.k)); };
  const porDia = dias.map(d => ({ d, evs: eventos(d), hoy: sameDay(ahora, d) }));
  const ev = e => { if (e.man) return X.EV.bloque(e.man, compacto); const r = e.r, u = user(r.userId), late = r.state === 'vencida' && e.k === 'dev', pend = r.state === 'revision';
    const ya = e.k === 'ret' && ['curso', 'vencida', 'devuelta'].includes(r.state);
    const que = e.k === 'ret' ? (pend ? 'Retiro por aprobar' : ya ? 'Retirada' : 'Retira') : late ? 'Vencida' : pend ? 'Devolución por aprobar' : 'Devuelve';
    return `<a class="ev ev-${e.k}${late ? ' late' : ''}${pend ? ' pend' : ''}${ya ? ' ya' : ''}${R.q.get('ev') === `${r.id}:${e.k}` ? ' resaltado' : ''}" href="${href('reserva', r.id)}" title="${esc(`${e.k === 'ret' ? 'Retiro' : 'Devolución'} ${hm(e.t)} · ${u.name} · ${lista(r, item).join(', ')}`)}">
      <span class="ev-t">${hm(e.t)}</span><em>${compacto ? que.replace(' por aprobar', '').replace('Devolución', 'Devuelve').replace('Retiro', 'Retira') : que}</em><b>${esc(compacto ? u.name.split(' ')[0] : u.name)}</b>${compacto ? '' : `<small>${esc(resumen(r, item))}</small>`}</a>`; };
  const fila = h => {
    const fuera = (h + 1) * 60 <= OPEN || h * 60 >= CLOSE, ya = porDia.some(x => x.hoy) && h === hAhora;
    return `<div class="ag-row${fuera ? ' off' : ''}${ya ? ' now' : ''}" style="min-height:var(--hora, ${px}px)"><span class="ag-hr">${String(h).padStart(2, '0')}:00${ya ? `<b>ahora</b>` : ''}</span>
      ${porDia.map(x => `<div class="ag-cell${x.hoy ? ' hoy' : ''}${destacar && sameDay(destacar, x.d) ? ' pick' : ''}" data-dia="${isoDia(x.d)}">${x.evs.filter(e => new Date(e.t).getHours() === h).map(ev).join('')}${crear && !fuera ? `<button type="button" class="ag-mas" data-hueco="${isoDia(x.d)}|${h}" aria-label="Agregar el ${DIA3[x.d.getDay()]} ${x.d.getDate()} a las ${String(h).padStart(2, '0')}:00">+</button>` : ''}</div>`).join('')}</div>`; };
  // lo que cae antes de abrir la agenda o después de cerrarla también se ve, en su propia franja
  const extra = (t, f) => porDia.some(x => x.evs.some(f)) ? `<div class="ag-row off"><span class="ag-hr">${t}</span>${porDia.map(x => `<div class="ag-cell">${x.evs.filter(f).map(ev).join('')}</div>`).join('')}</div>` : '';
  const nada = porDia.every(x => !x.evs.length) ? `<p class="ag-vacio" role="note"><b>${dias.length === 1 ? 'Sin retiros, devoluciones ni eventos este día' : 'Sin retiros, devoluciones ni eventos en estos días'}</b><span>${crear ? 'Toca una hora para agregar una reserva o un evento.' : 'Cuando se apruebe una reserva con esa fecha, aparece aquí.'}</span></p>` : '';
  return `${nada}<div class="ag${compacto ? ' compacto' : ''}" style="--cols:${dias.length}">
    ${compacto ? `<div class="ag-heads"><span></span>${dias.map(d => `<a class="ag-h${sameDay(ahora, d) ? ' hoy' : ''}" href="${href('calendario', null, { vista: 'dia', fecha: isoDia(d) })}"><small>${DIA3[d.getDay()]}</small><b>${d.getDate()}</b></a>`).join('')}</div>` : ''}
    ${extra('Antes', e => mins(e.t) < G0)}${horas.map(fila).join('')}${extra('Después', e => mins(e.t) >= G1)}</div>`;
}

// ---------- gráficas pequeñas, en SVG (así se pueden exportar como imagen) ----------
export function dona(partes, { total, etiqueta = 'reservas', id = 'dona' } = {}) {
  const R0 = 40, C = 2 * Math.PI * R0, suma = partes.reduce((a, p) => a + p.n, 0) || 1; let off = 0;
  const arcos = partes.filter(p => p.n).map(p => { const l = p.n / suma * C, g = partes.filter(q => q.n).length > 1 ? 1.5 : 0, el = `<circle r="${R0}" cx="60" cy="60" fill="none" stroke="${p.color}" stroke-width="16" stroke-dasharray="${Math.max(0, l - g)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"><title>${p.t}: ${p.n}</title></circle>`; off += l; return el; }).join('');
  return `<svg id="${id}" class="dona" viewBox="0 0 120 120" role="img" aria-label="${partes.map(p => `${p.t}: ${p.n}`).join('; ')}"><circle r="${R0}" cx="60" cy="60" fill="none" stroke="var(--scale-0)" stroke-width="16"/>${arcos}
    <text x="60" y="62" text-anchor="middle" font-family="BC Titulares, Arial Black, sans-serif" font-weight="900" font-size="26" fill="var(--ink)">${total ?? suma}</text>
    <text x="60" y="78" text-anchor="middle" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="9" fill="var(--ink-soft)">${etiqueta}</text></svg>`;
}
export function columnas(dias, { id = 'carga', ver = ['a', 'b'] } = {}) { // dias: [{ d, a: retiros, b: devoluciones, sem? }]
  const W = 320, H = 104, base = 78, paso = W / dias.length, bw = Math.min(26, paso * .72), largo = dias.length > 14;
  dias = dias.map(x => ({ ...x, a: ver.includes('a') ? x.a : 0, b: ver.includes('b') ? x.b : 0 }));
  const max = Math.max(1, ...dias.map(x => x.a + x.b)), h = n => n / max * 52, cada = Math.ceil(dias.length / 6);
  return `<svg id="${id}" class="c7" viewBox="0 0 ${W} ${H}" role="img" aria-label="Retiros y devoluciones por día">
    <line x1="0" y1="${base}" x2="${W}" y2="${base}" stroke="var(--rule-strong)"/>
    ${dias.map((x, i) => { const cx = paso * i + paso / 2, ha = h(x.a), hb = h(x.b), t = x.a + x.b;
      return `<a href="${href('calendario', null, { vista: x.sem ? 'semana' : 'dia', fecha: isoDia(x.d) })}"><title>${x.sem ? `Semana del ${x.d.getDate()} de ${MESES[x.d.getMonth()]}` : `${DIAS[x.d.getDay()]} ${x.d.getDate()}`}: ${plural(x.a, 'retiro', 'retiros')}, ${plural(x.b, 'devolución', 'devoluciones')}</title>
        <rect x="${cx - paso / 2 + 2}" y="0" width="${paso - 4}" height="${H}" fill="transparent"/>
        ${x.b ? `<rect x="${cx - bw / 2}" y="${base - ha - hb}" width="${bw}" height="${hb}" fill="var(--scale-1)"/>` : ''}${x.a ? `<rect x="${cx - bw / 2}" y="${base - ha}" width="${bw}" height="${ha}" fill="var(--scale-3)"/>` : ''}
        <text x="${cx}" y="${base - ha - hb - 4}" text-anchor="middle" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="${largo ? 8.5 : 10}" font-weight="700" fill="var(--ink)">${t || ''}</text>
        ${largo ? (i % cada ? '' : `<text x="${i ? cx : 1}" y="${base + 13}" text-anchor="${i ? 'middle' : 'start'}" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="9" fill="var(--ink-soft)">${x.d.getDate()}/${x.d.getMonth() + 1}</text>`)
          : `<text x="${cx}" y="${base + 13}" text-anchor="middle" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="9.5" fill="${sameDay(Date.now(), x.d) ? 'var(--red-text)' : 'var(--ink-soft)'}" font-weight="${sameDay(Date.now(), x.d) ? 700 : 400}">${sameDay(Date.now(), x.d) ? 'hoy' : DIA3[x.d.getDay()]}</text>
        <text x="${cx}" y="${base + 25}" text-anchor="middle" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="9.5" fill="var(--ink-soft)">${x.d.getDate()}</text>`}</a>`; }).join('')}</svg>`;
}

export function barras(filas, { id = 'barras' } = {}) { // [[nombre, n]]
  const W = 520, fila = 22, H = Math.max(1, filas.length) * fila + 8, max = Math.max(1, ...filas.map(f => f[1])), x0 = 230;
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<svg id="${id}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lo más pedido">${filas.map(([t, n], i) => `<text x="${x0 - 8}" y="${i * fila + 18}" text-anchor="end" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="11" fill="var(--ink)">${esc(t.length > 38 ? t.slice(0, 37) + '…' : t)}</text>
    <rect x="${x0}" y="${i * fila + 7}" width="${(W - x0 - 40) * n / max}" height="14" fill="var(--scale-3)"/><text x="${x0 + (W - x0 - 40) * n / max + 6}" y="${i * fila + 18}" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="11" font-weight="700" fill="var(--ink)">${n}</text>`).join('')}</svg>`;
}

// ---------- el panel ----------
export function panelView() {
  const { S, esc, user, item, hm, tag, usable, wa, HOLDING, STATES, ago, isN } = X, now = Date.now(), hoy = new Date();
  const res = S().res, items = S().items.filter(i => !i.hidden);
  const por = est => res.filter(r => est.includes(r.state));
  const review = por(['revision']).sort((a, b) => a.from - b.from), pick = por(['aprobada']).sort((a, b) => a.from - b.from);
  const curso = por(['curso']).sort((a, b) => a.to - b.to), overdue = por(['vencida']).sort((a, b) => a.to - b.to);
  const retiros = res.filter(r => ['aprobada', 'revision'].includes(r.state) && sameDay(r.from, hoy)).sort((a, b) => a.from - b.from);
  const devs = res.filter(r => ['curso', 'vencida'].includes(r.state) && sameDay(r.to, hoy)).sort((a, b) => a.to - b.to);

  // --- cuatro cifras, cada una enlaza a su lista ---
  const kpi = (n, lbl, sub, h, cls = '') => `<a class="kpi ${cls}" href="${h}"><span class="lbl">${lbl}</span><b class="fig">${n}</b><small>${sub}</small><i class="go" aria-hidden="true">→</i></a>`;
  const kpis = `<div class="db-kpis">
    ${kpi(review.length, 'Por aprobar', review[0] ? (v => `La que llegó primero: ${esc(user(v.userId).name.split(' ')[0])}, ${ago(v.created)}`)([...review].sort((a, b) => a.created - b.created)[0]) : 'Nada por aprobar', href('reservas', null, { estado: 'revision' }), 'band')}
    ${kpi(retiros.length, 'Retiros de hoy', (x => x ? `Siguiente ${hm(x.from)} · ${esc(user(x.userId).name.split(' ')[0])}` : retiros.length ? 'Ya pasaron todos' : 'Ninguno para hoy')(retiros.find(r => r.from >= now - 30 * 60e3)), href('reservas', null, { estado: 'aprobada,revision', retiro: 'hoy' }))}
    ${kpi(devs.length, 'Devoluciones de hoy', (x => x ? `Siguiente ${hm(x.to)} · ${esc(user(x.userId).name.split(' ')[0])}` : devs.length ? 'Ya pasó la hora de todas' : 'Ninguna para hoy')(devs.find(r => r.to >= now - 15 * 60e3)), href('reservas', null, { estado: 'curso,vencida', devolucion: 'hoy' }))}
    ${kpi(overdue.length, overdue.length === 1 ? 'Vencida' : 'Vencidas', overdue[0] ? `${esc(user(overdue[0].userId).name.split(' ')[0])}, hace ${BA.duracion(now - overdue[0].to)}` : 'Nada vencido', href('reservas', null, { estado: 'vencida' }), overdue.length ? 'alert' : '')}</div>`;

  // --- agenda del día (con navegación entre días) ---
  const fecha = deIso(R.q.get('fecha')) || new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()), dia = fecha, esHoy = sameDay(now, dia);
  const mv = n => href('panel', null, { fecha: isoDia(new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + n)) });
  const ag = `<section class="d-card ag-card" aria-label="Agenda del día"><header class="d-h"><h2>Agenda · ${esHoy ? 'hoy' : DIA3[dia.getDay()]}, ${dia.getDate()} de ${MESES[dia.getMonth()]}</h2>
      <span class="d-nav"><a class="icon" href="${mv(-1)}" aria-label="Día anterior">‹</a><a class="icon txt${esHoy ? ' on' : ''}" href="${href('panel')}">Hoy</a><a class="icon" href="${mv(1)}" aria-label="Día siguiente">›</a></span></header>
    <div class="d-b ag-scroll cv-fit">${agenda([dia])}</div>
    <footer class="d-f">${leyenda()}<a href="${href('calendario', null, { vista: 'semana', fecha: isoDia(dia) })}">Ver la semana →</a></footer></section>`;

  // --- cola de trabajo, con la acción principal a un clic ---
  const colas = [['revision', 'Por aprobar', review], ['retiro', 'Para retirar', pick], ['curso', 'En curso', curso], ['vencida', 'Vencidas', overdue]];
  const pedida = R.q.get('cola'), actual = colas.find(c => c[0] === pedida) || colas.find(c => c[2].length) || colas[0];
  const acc = r => { const ver = `<a class="btn-3 sm" href="${href('reserva', r.id)}">Ver</a>`;
    if (r.state === 'revision') return `<button class="btn sm" data-act="approve" data-id="${r.id}">Aprobar</button><button class="btn-2 sm" data-act="reject-q" data-id="${r.id}">Rechazar</button>`;
    if (r.state === 'aprobada') return `<a class="btn sm" href="${href('reserva', r.id, { accion: 'entregar' })}">Entregar</a>${ver}`;
    if (r.state === 'curso') return `<button class="btn sm" data-act="returned" data-id="${r.id}">Devolver</button>${ver}`;
    return `<button class="btn sm" data-act="returned" data-id="${r.id}">Devolver</button><a class="btn-2 sm" href="${wa(user(r.userId))}" target="_blank" rel="noopener">WhatsApp</a>`; };
  const cuando = r => r.state === 'revision' ? [ago(r.created), 'llegó'] : r.state === 'aprobada' ? [hm(r.from), X.day(r.from)] : r.state === 'curso' ? [hm(r.to), `devuelve ${X.day(r.to)}`] : [BA.duracion(now - r.to), 'de retraso'];
  const fila = r => { const u = user(r.userId), [a, b] = cuando(r);
    return `<li class="q-r st-${r.state}" data-res="${r.id}"><a class="q-main" href="${href('reserva', r.id)}"><b>${esc(u.name)}</b><small><span class="code">${r.code}</span> · ${esc(resumen(r, item))}</small>${X.EV.choques(r).map(e => `<small class="choque">${esc(X.EV.textoChoque(e))}</small>`).join('')}</a>
      ${r.state === 'revision' ? `<span class="q-when"><b>${esc(a)}</b><small>${esc(b)}</small></span>` : `<a class="q-when" href="${href('calendario', null, { vista: 'dia', fecha: isoDia(new Date(r.state === 'aprobada' ? r.from : r.to)), ev: `${r.id}:${r.state === 'aprobada' ? 'ret' : 'dev'}` })}" title="Verlo en el calendario"><b>${esc(a)}</b><small>${esc(b)}</small></a>`}<span class="q-acts">${acc(r)}</span></li>`; };
  const q = `<section class="d-card qu-card" aria-label="Trabajo pendiente"><header class="d-h"><h2>Trabajo de la bodega</h2><a class="d-all" href="${href('reservas')}">Todas las reservas →</a></header>
    <div class="d-tabs" role="tablist">${colas.map(([k, t, l]) => `<a role="tab" class="${k === actual[0] ? 'on' : ''}${k === 'vencida' && l.length ? ' warn' : ''}" aria-selected="${k === actual[0]}" href="${href('panel', null, { cola: k, fecha: R.q.get('fecha') })}">${t}<b>${l.length}</b></a>`).join('')}</div>
    ${actual[0] === 'revision' ? `<p class="q-scan"><span>¿Vienen en persona? Su comprobante trae un QR.</span><button type="button" class="btn-3 sm" data-completa="Aprobar escaneando el QR de la reserva" data-completa-d="Al escanear con la cámara el QR que la persona muestra en su teléfono, se abre su reserva con el botón Aprobar, sin buscarla en la lista.">Escanear el QR de la reserva</button></p>` : ''}
    <ul class="d-b q-list">${actual[2].map(fila).join('') || `<li class="q-empty"><b>Nada en «${actual[1]}»</b><small>${actual[0] === 'revision' ? 'Cuando llegue una reserva nueva aparece aquí, sola.' : 'No hay reservas en este estado.'}</small></li>`}</ul></section>`;

  // --- derecha: estado, lo más pedido, carga de la semana ---
  const ivE = G.intervalo('estado', { por: 'todo' }), resE = res.filter(r => G.dentro(r.created ?? r.from, ivE));
  const PARTES = [['revision', 'Por aprobar', 'var(--scale-1)', ['revision']], ['aprobada', 'Aprobadas', 'var(--scale-2)', ['aprobada']], ['curso', 'En curso', 'var(--scale-3)', ['curso']], ['vencida', 'Vencidas', 'var(--red)', ['vencida']], ['cerrada', 'Cerradas', 'var(--scale-0)', ['devuelta', 'rechazada', 'cancelada', 'noretiro']]];
  const verE = G.incluidas('estado', PARTES.map(p => p[0]));
  const partes = PARTES.filter(p => verE.includes(p[0])).map(([k, t, color, ests]) => ({ t, color, est: ests.join(','), n: resE.filter(r => ests.includes(r.state)).length }));
  const totE = partes.reduce((a, p) => a + p.n, 0);
  G.registrar('estado', { titulo: `Estado de las reservas · ${ivE.v === 'todo' ? 'todas' : `enviadas: ${ivE.texto.toLowerCase()}`}`, svg: 'dona', cols: ['Estado', 'Reservas', 'Porcentaje'], filas: partes.map(p => [p.t, p.n, totE ? Math.round(p.n / totE * 1000) / 10 : 0]) });
  const estado = `<section class="d-card" aria-label="Estado de las reservas"><header class="d-h"><h2>Estado de las reservas</h2>${G.menu('estado', { iv: ivE, incluir: PARTES.map(p => [p[0], p[1]]) })}</header>
    <p class="d-sub">${ivE.v === 'todo' ? 'Todas las reservas' : `Enviadas · ${ivE.texto}`}</p>
    <div class="d-b dn">${partes.length ? dona(partes, { total: totE }) : '<p class="vacio"><b>Nada elegido en «Qué se incluye»</b></p>'}<ul class="lg">${partes.map(p => `<li><a href="${href('reservas', null, { estado: p.est })}"><i style="background:${p.color}"></i><span>${p.t}</span><b>${p.n}</b></a></li>`).join('')}</ul></div></section>`;
  const ivP = G.intervalo('pedido', { por: 'todo' }), verP = G.incluidas('pedido', ['equipos', 'espacios']), cuantosP = +(R.q.get('g_pedido_n') || 3);
  const cuentas = new Map(); for (const r of res.filter(x => !['rechazada', 'cancelada'].includes(x.state) && G.dentro(x.created ?? x.from, ivP))) for (const l of [...(verP.includes('equipos') ? r.lines : []), ...(verP.includes('espacios') ? r.spaces.map(s => ({ itemId: s.itemId, qty: 1 })) : [])]) cuentas.set(l.itemId, (cuentas.get(l.itemId) || 0) + l.qty);
  const todoP = [...cuentas].sort((a, b) => b[1] - a[1]), top = todoP.slice(0, cuantosP), tm = top[0]?.[1] || 1;
  G.registrar('pedido', { titulo: `Lo más pedido · ${ivP.v === 'todo' ? 'todo el tiempo' : ivP.texto.toLowerCase()}`, cols: ['Puesto', 'Artículo', 'Veces pedido'], filas: todoP.map(([id, n], i) => [i + 1, item(id).name, n]),
    svg: () => barras(todoP.slice(0, Math.max(10, cuantosP)).map(([id, n]) => [item(id).name, n])) });
  const calle = items.reduce((n, i) => n + (i.units || []).filter(u => res.some(r => ['curso', 'vencida'].includes(r.state) && r.lines.some(l => l.units.includes(u.code)))).length, 0);
  const pedido = `<section class="d-card" aria-label="Lo más pedido"><header class="d-h"><h2>Lo más pedido</h2>${G.menu('pedido', { iv: ivP, incluir: [['equipos', 'Equipos'], ['espacios', 'Espacios']] })}</header>
    <p class="d-sub">${ivP.v === 'todo' ? 'Todo el tiempo' : ivP.texto} · <span class="grupo-n">${[3, 10].map(n => n === cuantosP ? `<b>${n} primeros</b>` : `<a href="${href('panel', null, { ...Object.fromEntries(R.q), g_pedido_n: n })}">${n} primeros</a>`).join(' · ')}</span></p>
    <ul class="d-b rk">${top.map(([id, n]) => `<li><a href="${href('articulo', id)}"><span>${esc(item(id).name)}</span><i style="--w:${n / tm * 100}%"></i><b>${n}</b></a></li>`).join('') || '<li class="q-empty"><small>Aún no hay pedidos.</small></li>'}</ul></section>`;
  const ivC = G.intervalo('carga', { por: '7', sentido: 'adelante' }), verC = G.incluidas('carga', ['a', 'b']);
  const vivas = res.filter(r => HOLDING.includes(r.state) || ['devuelta', 'noretiro'].includes(r.state));
  const d0 = ivC.a || new Date(Math.min(...vivas.map(r => r.from), +hoy)), d1 = ivC.b || new Date(Math.max(...vivas.map(r => r.to), +hoy));
  const nDias = Math.max(1, Math.round((new Date(d1.getFullYear(), d1.getMonth(), d1.getDate()) - new Date(d0.getFullYear(), d0.getMonth(), d0.getDate())) / 864e5) + 1), porSemana = nDias > 31;
  const paso = porSemana ? 7 : 1, dias = Array.from({ length: Math.ceil(nDias / paso) }, (_, i) => { const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i * paso), fin = +d + paso * 864e5;
    const en = t => t >= +d && t < fin; return { d, sem: porSemana, a: vivas.filter(r => en(r.from)).length, b: vivas.filter(r => en(r.to)).length }; });
  const tituloC = ivC.v === 'todo' ? 'Todo el tiempo' : ivC.texto;
  G.registrar('carga', { titulo: `Retiros y devoluciones · ${tituloC.toLowerCase()}`, svg: 'carga', cols: [porSemana ? 'Semana del' : 'Día', ...(verC.includes('a') ? ['Retiros'] : []), ...(verC.includes('b') ? ['Devoluciones'] : []), 'Total'],
    filas: dias.map(x => [isoDia(x.d), ...(verC.includes('a') ? [x.a] : []), ...(verC.includes('b') ? [x.b] : []), (verC.includes('a') ? x.a : 0) + (verC.includes('b') ? x.b : 0)]) });
  const carga = `<section class="d-card" aria-label="Retiros y devoluciones"><header class="d-h"><h2>Retiros y devoluciones</h2>${G.menu('carga', { iv: ivC, sentido: 'adelante', incluir: [['a', 'Retiros'], ['b', 'Devoluciones']] })}</header>
    <p class="d-sub">${tituloC}${porSemana ? ' · por semana' : ''}</p>
    <div class="d-b">${dias.some(x => (verC.includes('a') ? x.a : 0) + (verC.includes('b') ? x.b : 0)) ? `<div class="c7-caja">${columnas(dias, { ver: verC })}</div>` : `<p class="vacio"><b>Sin ${verC.length === 1 ? (verC[0] === 'a' ? 'retiros' : 'devoluciones') : 'retiros ni devoluciones'}: ${tituloC.toLowerCase()}</b></p>`}
    <p class="d-key">${verC.includes('a') ? '<span><i style="background:var(--scale-3)"></i>Retiros</span>' : ''}${verC.includes('b') ? '<span><i style="background:var(--scale-1)"></i>Devoluciones</span>' : ''}</p></div></section>`;
  const sug = S().users.filter(u => sugerencia(u)).length;
  const lateral = `<div class="db-side">${estado}${pedido}${carga}</div>`;
  const cabeza = `<header class="pg compact"><h1>Panel del día</h1><p>${DIAS[hoy.getDay()]} ${hoy.getDate()} de ${MESES[hoy.getMonth()]} · ${plural(items.length, 'artículo', 'artículos')}, <a href="${href('unidades', null, { estado: 'prestada' })}">${plural(calle, 'unidad prestada', 'unidades prestadas')} ahora</a>${sug ? ` · <a href="${href('cuentas', null, { egreso: 'si' })}">${plural(sug, 'cuenta', 'cuentas')} con posible egreso</a>` : ''}</p>
    <span class="pg-act"><button class="btn sm" data-nueva-reserva>Nueva reserva</button>${!isN() ? `<button class="btn-3 sm" data-act="arrive">Simular: llega una reserva</button>` : ''}</span></header>`;
  // Ajustes avanzados: las reglas de la bodega, con sus valores; «Cambiar» lleva el candado de lo que viene (base.js)
  const regla = (t, v, ayuda) => `<div class="av-r"><div><b>${t}</b><small>${ayuda}</small></div><span class="av-v">${v}</span><button class="btn-3 sm" data-completa="Cambiar las reglas de la bodega" data-completa-d="El administrador ajusta plazos, minutos de margen, horarios, límites por rol y cierres, sin tocar código. Esta demostración trabaja con los valores que ves.">Cambiar</button></div>`;
  const avanzados = `<details class="avanzados"><summary>Ajustes avanzados de la bodega</summary><div class="av-b">
    ${regla('Bloquear la cuenta cuando una devolución vence', 'Sí', 'La persona puede entrar y ver el catálogo, pero no reservar, hasta que devuelve. Si se apaga, solo se avisa por correo.')}
    ${regla('Margen antes de marcar una devolución vencida', '15 minutos', 'Desde la hora de devolución. Se puede ajustar hasta 30.')}
    ${regla('Liberar una reserva que no se retira', 'A los 30 minutos', 'Desde la hora de retiro: sus unidades vuelven a quedar libres.')}
    ${regla('Aviso mínimo para reservar', '2 horas', 'Entre el envío de la reserva y la hora de retiro.')}</div></details>`;
  return `<div class="db">${cabeza}${kpis}<div class="db-grid">${ag}${q}${lateral}</div>${avanzados}</div>`;
}
