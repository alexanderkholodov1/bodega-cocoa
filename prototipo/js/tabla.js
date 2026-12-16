// La tabla de datos de todo el portal: búsqueda, filtros por categorías (con conteo), orden, columnas a elegir,
// selección, paginación y exportación de lo que se ve. Sirve igual con 40 filas que con 100 000: nunca dibuja más que
// una página, y todo su estado (qué filtros, qué orden, qué página) vive en la dirección, así se puede enlazar.
//   tabla({ id, filas, cols, facets, buscar, clave, href, ... }) → html
import { R, poner } from './ruta.js';
import * as E from './exportar.js';

let X; const REG = {}, SEL = {}, AMBITO = {}; let abierto = null;
export const init = ctx => { X = ctx; };
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const plural = (n, a, b) => `${n.toLocaleString('es-EC')} ${n === 1 ? a : b}`;

const ocultas = d => new Set(lsGet(`bc-cols:${d.id}`) ?? d.cols.filter(c => c.hide).map(c => c.k));
const visibles = d => d.cols.filter(c => !c.solo && !ocultas(d).has(c.k));
const P = d => d.pref || '';
const valores = (d, f) => { const v = R.q.get(P(d) + f.k); return v ? v.split(',') : []; };

function calcular(d) {
  const q = R.q, pre = P(d);
  const tokens = norm(q.get(pre + 'q') || '').split(/\s+/).filter(Boolean);
  const pasaBusqueda = r => !tokens.length || tokens.every(t => norm(d.buscar(r)).includes(t));
  const cumple = (f, r, vals) => {
    if (f.tipo === 'fechas') { const [a, b] = vals[0].split('..'), t = f.f(r); if (t == null) return false;
      return (!a || t >= new Date(`${a}T00:00`).getTime()) && (!b || t <= new Date(`${b}T23:59:59`).getTime()); }
    const x = [].concat(f.f(r)); return x.some(v => vals.includes(String(v)));
  };
  const act = (d.facets || []).map(f => ({ f, vals: valores(d, f) })).filter(a => a.vals.length);
  const base = d.filas.filter(pasaBusqueda);
  const filas = base.filter(r => act.every(a => cumple(a.f, r, a.vals)));
  // conteo de cada opción: cuántas filas quedarían si se eligiera, con los demás filtros aplicados
  const cuentas = {};
  for (const f of d.facets || []) { if (f.tipo === 'fechas') continue;
    const otros = act.filter(a => a.f !== f), c = new Map(); for (const r of base) if (otros.every(a => cumple(a.f, r, a.vals))) for (const v of [].concat(f.f(r))) c.set(String(v), (c.get(String(v)) || 0) + 1);
    cuentas[f.k] = c; }
  // d.orden puede ser una columna («retiro», «-retiro») o una función: el orden útil por defecto, que se usa mientras la
  // persona no elige otro (por ejemplo, lo que pide atención primero y luego lo más reciente)
  if (typeof d.orden === 'function' && !q.get(pre + 'o')) { filas.sort(d.orden); return { filas, base, act, cuentas, ord: '', desc: false, tokens }; }
  let ord = q.get(pre + 'o') || (typeof d.orden === 'string' ? d.orden : '') || '', desc = ord.startsWith('-'); ord = ord.replace(/^-/, '');
  const col = d.cols.find(c => c.k === ord && (c.s || c.x));
  if (col) { const g = col.s || col.x, m = desc ? -1 : 1;
    filas.sort((a, b) => { const x = g(a), y = g(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true, sensitivity: 'base' })) * m; }); }
  return { filas, base, act, cuentas, ord, desc, tokens };
}

const tamPag = d => { const n = +R.q.get(P(d) + 'n'); return [10, 25, 50, 100, 250].includes(n) ? n : (d.tam || 25); };

export function tabla(d) {
  const { esc } = X, c = calcular(d), n = tamPag(d), tot = c.filas.length, pags = Math.max(1, Math.ceil(tot / n));
  const pag = Math.min(pags, Math.max(1, +R.q.get(P(d) + 'p') || 1)), pagina = c.filas.slice((pag - 1) * n, pag * n);
  REG[d.id] = { d, c, todas: d.filas };
  const sel = SEL[d.id] ||= new Set(), vis = visibles(d), nAct = c.act.length + (R.q.get(P(d) + 'q') ? 1 : 0);
  const pop = (k, etiqueta, cuerpo, extra = '') => `<div class="t-pop${abierto === `${k}:${d.id}` ? ' open' : ''}"><button type="button" class="t-btn" data-t="abrir" data-k="${k}" data-id="${d.id}" aria-expanded="${abierto === `${k}:${d.id}`}">${etiqueta}</button>${abierto === `${k}:${d.id}` ? `<div class="t-panel t-${k}" role="dialog">${cuerpo}</div>` : ''}</div>`;

  // filtros
  const grupo = f => { const vals = valores(d, f);
    if (f.tipo === 'fechas') { const [a = '', b = ''] = (vals[0] || '').split('..');
      return `<fieldset class="t-fs"><legend>${esc(f.t)}</legend><div class="t-dates"><label>Desde<input type="date" data-t="fecha" data-id="${d.id}" data-k="${f.k}" data-lado="a" value="${a}"></label><label>Hasta<input type="date" data-t="fecha" data-id="${d.id}" data-k="${f.k}" data-lado="b" value="${b}"></label></div></fieldset>`; }
    const cu = c.cuentas[f.k] || new Map(), ops = (f.opts ? f.opts(d.filas) : [...cu.keys()].sort().map(v => ({ v, t: v })));
    const largo = ops.length > 8;
    return `<fieldset class="t-fs"><legend>${esc(f.t)}${vals.length ? ` <b>${vals.length}</b>` : ''}</legend>${largo ? `<input class="t-fsearch" type="search" data-t="fbuscar" placeholder="Buscar en ${esc(f.t.toLowerCase())}" aria-label="Buscar en ${esc(f.t)}">` : ''}
      <div class="t-opts${largo ? ' scroll' : ''}">${ops.map(o => `<label class="t-opt" data-txt="${esc(norm(o.t))}"><input type="checkbox" data-t="fv" data-id="${d.id}" data-k="${f.k}" value="${esc(o.v)}" ${vals.includes(String(o.v)) ? 'checked' : ''}><span>${esc(o.t)}</span><em>${(cu.get(String(o.v)) || 0).toLocaleString('es-EC')}</em></label>`).join('') || '<small>Sin opciones</small>'}</div></fieldset>`; };
  const filtros = (d.facets || []).length ? pop('f', `Filtros${nAct ? ` <b class="n">${nAct}</b>` : ''}`, `<div class="t-fgrid">${d.facets.map(grupo).join('')}</div><div class="t-pfoot"><button type="button" class="t-lnk" data-t="limpiar" data-id="${d.id}">Quitar todos los filtros</button><button type="button" class="t-btn solid" data-t="cerrar">Ver ${plural(tot, 'resultado', 'resultados')}</button></div>`) : '';

  // columnas
  const colsMenu = pop('c', 'Columnas', `<p class="t-h">Qué columnas ver</p>${d.cols.filter(x => !x.solo).map(x => `<label class="t-opt"><input type="checkbox" data-t="col" data-id="${d.id}" data-k="${x.k}" ${vis.includes(x) ? 'checked' : ''} ${x.fija ? 'disabled' : ''}><span>${esc(x.t)}</span></label>`).join('')}<div class="t-pfoot"><button type="button" class="t-lnk" data-t="colreset" data-id="${d.id}">Restablecer</button></div>`);

  // exportación: cada botón dice qué descarga y en qué formato
  const amb = AMBITO[d.id] === 'todo' ? 'todo' : AMBITO[d.id] === 'sel' && sel.size ? 'sel' : 'vis';
  const nEx = amb === 'todo' ? d.filas.length : amb === 'sel' ? sel.size : tot;
  const fm = (f, t, s) => `<button type="button" class="t-fmt" data-t="exp" data-id="${d.id}" data-fmt="${f}"><b>${t}</b><small>${s}</small></button>`;
  const exporta = pop('e', 'Exportar', `<p class="t-h">Qué exportar</p>
    <label class="t-opt"><input type="radio" name="amb-${d.id}" data-t="amb" data-id="${d.id}" value="vis" ${amb === 'vis' ? 'checked' : ''}><span>Lo que veo, con los filtros</span><em>${tot.toLocaleString('es-EC')}</em></label>
    <label class="t-opt"><input type="radio" name="amb-${d.id}" data-t="amb" data-id="${d.id}" value="todo" ${amb === 'todo' ? 'checked' : ''}><span>Todo, sin filtros</span><em>${d.filas.length.toLocaleString('es-EC')}</em></label>
    ${sel.size ? `<label class="t-opt"><input type="radio" name="amb-${d.id}" data-t="amb" data-id="${d.id}" value="sel" ${amb === 'sel' ? 'checked' : ''}><span>Solo lo seleccionado</span><em>${sel.size}</em></label>` : ''}
    <p class="t-h">En qué formato · ${plural(nEx, 'fila', 'filas')}, ${vis.length + d.cols.filter(x => x.solo).length} columnas</p>
    <div class="t-fmts">${fm('xlsx', 'Excel', '.xlsx, con filtros y encabezado fijo')}${fm('csv', 'CSV', 'punto y coma: se abre directo en Excel')}${fm('csvc', 'CSV con comas', 'para otros programas')}${fm('pdf', 'PDF', 'tabla lista para imprimir')}
    ${(d.exportes || []).map((e, i) => `<button type="button" class="t-fmt" data-t="exp" data-id="${d.id}" data-fmt="ex:${i}"><b>${esc(e.t)}</b><small>${esc(e.s || '')}</small></button>`).join('')}</div>`);

  // chips de lo que está filtrado
  const chips = [];
  const q = R.q.get(P(d) + 'q'); if (q) chips.push(`<button class="t-chip" data-t="quitar" data-id="${d.id}" data-k="q">Texto: «${esc(q)}» <i aria-hidden="true">×</i><span class="sr">quitar</span></button>`);
  for (const a of c.act) { if (a.f.tipo === 'fechas') { const [x, y] = a.vals[0].split('..'); chips.push(`<button class="t-chip" data-t="quitar" data-id="${d.id}" data-k="${a.f.k}">${esc(a.f.t)}: ${x || '…'} a ${y || '…'} <i aria-hidden="true">×</i><span class="sr">quitar</span></button>`); continue; }
    const ops = a.f.opts ? a.f.opts(d.filas) : [];
    for (const v of a.vals) chips.push(`<button class="t-chip" data-t="quitar" data-id="${d.id}" data-k="${a.f.k}" data-v="${esc(v)}">${esc(a.f.t)}: ${esc(ops.find(o => String(o.v) === v)?.t || v)} <i aria-hidden="true">×</i><span class="sr">quitar</span></button>`); }

  // encabezado y filas
  const th = (x) => { const o = c.ord === x.k, ord = o ? (c.desc ? 'descending' : 'ascending') : 'none', ordenable = !!(x.s || x.x);
    return `<th scope="col" class="${x.num ? 'nu' : ''}${x.fija ? ' fija' : ''}" ${ordenable ? `aria-sort="${ord}"` : ''} ${x.w ? `style="width:${x.w}"` : ''}>${ordenable ? `<button class="t-sort" data-t="orden" data-id="${d.id}" data-k="${x.k}">${esc(x.t)}<i aria-hidden="true">${o ? (c.desc ? '↓' : '↑') : ''}</i></button>` : esc(x.t)}</th>`; };
  const todosPag = pagina.length && pagina.every(r => sel.has(d.clave(r)));
  const fila = r => { const k = d.clave(r), h = d.href?.(r);
    return `<tr${h ? ` data-href="${esc(h)}"` : ''} data-key="${esc(k)}"${sel.has(k) ? ' class="sel"' : ''}>${d.seleccionable ? `<td class="t-ck"><input type="checkbox" data-t="sel" data-id="${d.id}" data-key="${esc(k)}" ${sel.has(k) ? 'checked' : ''} aria-label="Seleccionar ${esc(k)}"></td>` : ''}${vis.map(x => `<td class="${x.num ? 'nu' : ''}${x.fija ? ' fija' : ''}" data-l="${esc(x.t)}">${x.v(r)}</td>`).join('')}${d.acciones ? `<td class="t-acc">${d.acciones(r)}</td>` : ''}</tr>`; };

  // paginación: primera, vecinas y última, para que escale a miles de páginas
  const nums = []; for (let i = 1; i <= pags; i++) if (i === 1 || i === pags || Math.abs(i - pag) <= 1) nums.push(i);
  const pgs = nums.flatMap((i, j) => (j && i - nums[j - 1] > 1 ? ['…'] : []).concat(i));
  const pie = `<div class="t-foot"><span>${tot ? `Mostrando ${((pag - 1) * n + 1).toLocaleString('es-EC')}–${Math.min(tot, pag * n).toLocaleString('es-EC')} de ${tot.toLocaleString('es-EC')}` : 'Sin resultados'}${tot !== d.filas.length ? ` · ${d.filas.length.toLocaleString('es-EC')} en total` : ''}</span>
    <nav class="t-pages" aria-label="Páginas"><button class="t-pg" data-t="pag" data-id="${d.id}" data-p="${pag - 1}" ${pag <= 1 ? 'disabled' : ''} aria-label="Página anterior">‹</button>${pgs.map(i => i === '…' ? '<span>…</span>' : `<button class="t-pg" data-t="pag" data-id="${d.id}" data-p="${i}" ${i === pag ? 'aria-current="page"' : ''}>${i}</button>`).join('')}<button class="t-pg" data-t="pag" data-id="${d.id}" data-p="${pag + 1}" ${pag >= pags ? 'disabled' : ''} aria-label="Página siguiente">›</button></nav>
    <label class="t-size">Filas por página<select data-t="tam" data-id="${d.id}">${[10, 25, 50, 100, 250].map(v => `<option ${v === n ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>`;

  const bulk = sel.size ? `<div class="t-bulk" role="status"><b>${plural(sel.size, 'seleccionada', 'seleccionadas')}</b>${(d.bulk || []).map((b, i) => `<button class="t-btn${b.peligro ? ' danger' : ''}" data-t="bulk" data-id="${d.id}" data-i="${i}">${esc(b.t)}</button>`).join('')}<button class="t-lnk" data-t="selclear" data-id="${d.id}">Quitar la selección</button></div>` : '';
  return `<section class="t-box" data-tabla="${d.id}" aria-label="${esc(d.titulo)}">
    <div class="t-bar"><label class="t-search"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13 13l5 5" stroke="currentColor" stroke-width="1.8"/></svg><input type="search" name="tq-${d.id}" data-t="q" data-id="${d.id}" value="${esc(q || '')}" placeholder="${esc(d.placeholder || 'Buscar')}" autocomplete="off" aria-label="${esc(d.placeholder || 'Buscar')}"></label>
      ${filtros}${colsMenu}${exporta}<span class="t-grow"></span>${d.extra || ''}${d.primaria || ''}</div>
    ${chips.length ? `<div class="t-chips" aria-label="Filtros activos">${chips.join('')}<button class="t-lnk" data-t="limpiar" data-id="${d.id}">Quitar todos</button></div>` : ''}${bulk}
    <div class="t-wrap"><table class="t"><thead><tr>${d.seleccionable ? `<th class="t-ck"><input type="checkbox" data-t="selpag" data-id="${d.id}" ${todosPag ? 'checked' : ''} aria-label="Seleccionar esta página"></th>` : ''}${vis.map(th).join('')}${d.acciones ? '<th class="t-acc"><span class="sr">Acciones</span></th>' : ''}</tr></thead>
      <tbody>${pagina.map(fila).join('') || `<tr><td class="t-empty" colspan="${vis.length + (d.seleccionable ? 1 : 0) + (d.acciones ? 1 : 0)}">${nAct ? `<span class="vacio"><b>${esc(d.vacioFiltro || 'Nada con estos filtros')}</b><span>${esc(legible(d, c))}</span><button class="t-lnk" data-t="limpiar" data-id="${d.id}">Quitar todos los filtros</button></span>` : `<span class="vacio"><b>${esc(d.vacio || 'Todavía no hay nada aquí.')}</b></span>`}</td></tr>`}</tbody></table></div>${pie}</section>`;
}

// Los filtros activos, en palabras: «Estado: En mantenimiento · texto «FX3»»
function legible(d, c) {
  const q = R.q.get(P(d) + 'q');
  return [q ? `Texto «${q}»` : '', ...c.act.map(a => { if (a.f.tipo === 'fechas') { const [x, y] = a.vals[0].split('..'); return `${a.f.t}: ${x || '…'} a ${y || '…'}`; }
    const ops = a.f.opts ? a.f.opts(d.filas) : []; return `${a.f.t}: ${a.vals.map(v => ops.find(o => String(o.v) === v)?.t || v).join(', ')}`; })].filter(Boolean).join(' · ');
}

// ---------- exportar ----------
export function datosExport(d, filas) {
  const cs = d.cols.filter(c => c.solo || !ocultas(d).has(c.k));
  return { cols: cs.map(c => c.t), filas: filas.map(r => cs.map(c => { const v = c.x ? c.x(r) : c.s ? c.s(r) : E.sinHtml(c.v(r)); return v ?? ''; })) };
}
const descripcion = (d, c) => [R.q.get(P(d) + 'q') ? `texto «${R.q.get(P(d) + 'q')}»` : '', ...c.act.map(a => `${a.f.t}: ${a.vals.join(', ')}`)].filter(Boolean).join(' · ') || 'sin filtros';
function exportar(id, fmt) {
  const { d, c } = REG[id], sel = SEL[id] || new Set(), amb = AMBITO[id] === 'todo' ? 'todo' : AMBITO[id] === 'sel' && sel.size ? 'sel' : 'vis';
  const filas = amb === 'todo' ? d.filas : amb === 'sel' ? d.filas.filter(r => sel.has(d.clave(r))) : c.filas;
  if (fmt.startsWith('ex:')) return d.exportes[+fmt.slice(3)].fn(filas, { descripcion: descripcion(d, c) });
  const { cols, filas: rows } = datosExport(d, filas);
  const nombre = `${d.archivo || E.nombreSeguro(d.titulo)}-${E.fechaArchivo()}${amb === 'vis' && c.act.length + (c.tokens.length ? 1 : 0) ? '-filtrado' : amb === 'sel' ? '-seleccion' : ''}`;
  const sub = `${plural(rows.length, 'fila', 'filas')} · ${amb === 'todo' ? 'sin filtros' : amb === 'sel' ? 'selección' : descripcion(d, c)}`;
  let blob, ext;
  if (fmt === 'xlsx') { blob = E.xlsx(cols, rows, d.titulo); ext = 'xlsx'; }
  else if (fmt === 'csv') { blob = E.csv(cols, rows, ';'); ext = 'csv'; }
  else if (fmt === 'csvc') { blob = E.csv(cols, rows, ','); ext = 'csv'; }
  else { blob = E.pdfTabla(cols, rows, { titulo: d.pdf?.titulo || d.titulo, subtitulo: sub }); ext = 'pdf'; }
  E.bajar(`${nombre}.${ext}`, blob);
  X.toast(`Descargado: ${nombre}.${ext} (${plural(rows.length, 'fila', 'filas')}).`);
}

// ---------- eventos ----------
const cerrar = () => { if (abierto) { abierto = null; X.render(); } };
const cambiarFacet = (d, k, vals) => poner({ [P(d) + k]: vals, [P(d) + 'p']: '' });
document.addEventListener('click', e => {
  if (!X) return;
  const b = e.target.closest('[data-t]');
  if (!b) {
    if (abierto && !e.target.closest('.t-panel')) cerrar();
    const tr = e.target.closest('tr[data-href]');
    if (tr && !e.target.closest('a,button,input,select,label,textarea')) location.hash = tr.dataset.href;
    return;
  }
  const t = b.dataset.t, id = b.dataset.id, reg = REG[id], d = reg?.d, k = b.dataset.k;
  if (t === 'abrir') { const clave = `${k}:${id}`; abierto = abierto === clave ? null : clave; return X.render(); }
  if (t === 'cerrar') return cerrar();
  if (!d && !['fv', 'fecha', 'fbuscar', 'col', 'sel', 'selpag', 'amb', 'tam', 'q'].includes(t)) return;
  if (t === 'orden') { const cur = reg.c.ord === k, o = cur ? (reg.c.desc ? '' : `-${k}`) : k; return void poner({ [P(d) + 'o']: o, [P(d) + 'p']: '' }); }
  if (t === 'pag') return void poner({ [P(d) + 'p']: +b.dataset.p > 1 ? b.dataset.p : '' });
  if (t === 'quitar') { if (k === 'q') return void poner({ [P(d) + 'q']: '', [P(d) + 'p']: '' }); const f = d.facets.find(x => x.k === k), vals = valores(d, f).filter(v => v !== b.dataset.v); return void cambiarFacet(d, k, f.tipo === 'fechas' ? '' : vals); }
  if (t === 'limpiar') { abierto = null; const o = {}; for (const f of d.facets || []) o[P(d) + f.k] = ''; return void poner({ ...o, [P(d) + 'q']: '', [P(d) + 'p']: '' }); }
  if (t === 'exp') { abierto = null; X.render(); return exportar(id, b.dataset.fmt); }
  if (t === 'colreset') { localStorage.removeItem(`bc-cols:${id}`); return X.render(); }
  if (t === 'selclear') { SEL[id]?.clear(); return X.render(); }
  if (t === 'bulk') { const s = SEL[id], filas = d.filas.filter(r => s.has(d.clave(r))); return d.bulk[+b.dataset.i].fn(filas, () => { s.clear(); }); }
});
document.addEventListener('change', e => {
  if (!X) return;
  const el = e.target, t = el.dataset?.t; if (!t) return;
  const id = el.dataset.id, d = REG[id]?.d;
  if (t === 'fv') { const f = d.facets.find(x => x.k === el.dataset.k), vals = [...el.closest('fieldset').querySelectorAll('input[data-t=fv]:checked')].map(i => i.value);
    return void cambiarFacet(d, f.k, vals); }
  if (t === 'fecha') { const box = el.closest('fieldset'), a = box.querySelector('[data-lado=a]').value, b = box.querySelector('[data-lado=b]').value;
    return void cambiarFacet(d, el.dataset.k, a || b ? `${a}..${b}` : ''); }
  if (t === 'col') { const s = ocultas(d); el.checked ? s.delete(el.dataset.k) : s.add(el.dataset.k); localStorage.setItem(`bc-cols:${id}`, JSON.stringify([...s])); return X.render(); }
  if (t === 'amb') { AMBITO[id] = el.value; return X.render(); }
  if (t === 'tam') return void poner({ [P(d) + 'n']: el.value, [P(d) + 'p']: '' });
  if (t === 'sel') { const s = SEL[id] ||= new Set(); el.checked ? s.add(el.dataset.key) : s.delete(el.dataset.key); return X.render(); }
  if (t === 'selpag') { const s = SEL[id] ||= new Set(), n = tamPag(d), pag = Math.max(1, +R.q.get(P(d) + 'p') || 1);
    for (const r of REG[id].c.filas.slice((pag - 1) * n, pag * n)) el.checked ? s.add(d.clave(r)) : s.delete(d.clave(r)); return X.render(); }
});
document.addEventListener('input', e => {
  if (!X) return;
  const el = e.target, t = el.dataset?.t;
  if (t === 'q') { const d = REG[el.dataset.id].d; poner({ [P(d) + 'q']: el.value, [P(d) + 'p']: '' }, { reemplazar: true }); X.render(); }
  if (t === 'fbuscar') { const v = norm(el.value); el.closest('fieldset').querySelectorAll('.t-opt').forEach(l => { l.hidden = !!v && !l.dataset.txt.includes(v); }); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && abierto) cerrar(); });
