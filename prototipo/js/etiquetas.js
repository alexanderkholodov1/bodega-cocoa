// Etiquetas QR para pegar en cada pieza del inventario: todo, por tandas (categoría, tipo, solo lo que falta) o una unidad,
// y cuáles ya se imprimieron (marcarlas funciona ya). Imprimir lleva el candado de lo que viene
// (base.js). Por ahora cada QR de la vista previa lleva al contacto del autor (autor.js).
import { R, href, poner } from './ruta.js';
import { AUTOR } from './autor.js';
import { buscador } from './buscador.js';

let X;
export const init = ctx => { X = ctx; };
const HOJAS = { carta30: 'Hoja carta · 30 etiquetas de 2,5 × 6,7 cm', carta80: 'Hoja carta · 80 etiquetas pequeñas de 1,3 × 4,4 cm', rollo: 'Rollo térmico · 1 etiqueta de 2,5 × 5 cm por pieza' };

// Cada pieza con su código: las unidades con serie, y una etiqueta por lote en lo que se presta por cantidad
function piezas(items) {
  const out = [];
  for (const it of items) {
    if (it.hidden || it.type === 'espacio') continue;
    if (it.units?.length) for (const u of it.units) out.push({ code: u.code, it });
    else if (it.type === 'cantidad') out.push({ code: `LOTE-${String(it.id).toUpperCase()}`, it, lote: true });
  }
  return out;
}
// Lo que ya se imprimió (código → fecha). La demostración trae algunas tandas impresas para que se vea el seguimiento.
function impresas(todas) {
  const s = X.S(); s.inv ||= {};
  if (!s.inv.impresas) { s.inv.impresas = {}; const hace = Date.now() - 12 * 864e5; todas.filter((p, i) => p.it.cat && i % 3 === 0).slice(0, 120).forEach(p => { s.inv.impresas[p.code] = hace; }); }
  return s.inv.impresas;
}

export function etiquetasView() {
  const { S, esc, CAT } = X, items = S().items, todas = piezas(items), hechas = impresas(todas);
  const q = R.q, alc = ['todo', 'tanda', 'unidad'].includes(q.get('e_alc')) ? q.get('e_alc') : 'tanda';
  const cat = q.get('e_cat') || '', tipo = q.get('e_tipo') || '', falta = q.get('e_falta') !== '0', uno = q.get('e_u') || '', hoja = HOJAS[q.get('e_hoja')] ? q.get('e_hoja') : 'carta30';
  const sel = alc === 'todo' ? todas : alc === 'unidad' ? todas.filter(p => p.code === uno)
    : todas.filter(p => (!cat || p.it.cat === cat) && (!tipo || p.it.type === tipo) && (!falta || !hechas[p.code]));
  const ya = sel.filter(p => hechas[p.code]).length, nTot = todas.length, nYa = todas.filter(p => hechas[p.code]).length;
  const seg = (v, t) => `<a href="${href('inventario', null, { etiquetas: 1, e_alc: v, e_cat: cat, e_tipo: tipo, e_falta: falta ? '' : '0', e_u: uno, e_hoja: hoja })}" ${alc === v ? 'aria-current="true"' : ''}>${t}</a>`;
  const filtros = alc === 'tanda' ? `<div class="et-f">
      <label>Categoría<select data-et="e_cat"><option value="">Todas</option>${CAT.categorias.filter(c => c.id !== 'espacios').map(c => `<option value="${esc(c.id)}" ${cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label>Tipo<select data-et="e_tipo"><option value="">Todos</option><option value="unidades" ${tipo === 'unidades' ? 'selected' : ''}>Equipos con unidades</option><option value="kit" ${tipo === 'kit' ? 'selected' : ''}>Kits</option><option value="cantidad" ${tipo === 'cantidad' ? 'selected' : ''}>Consumibles (una por lote)</option></select></label>
      <label class="f-ck"><input type="checkbox" data-et="e_falta" ${falta ? 'checked' : ''}><span>Solo las que faltan imprimir</span></label></div>`
    : alc === 'unidad' ? `<div class="et-f">${buscador({ nombre: 'et-unidad', etiqueta: 'La unidad', placeholder: 'Escribe el código o el nombre…', opciones: todas.map(p => ({ v: p.code, t: `${p.code} · ${p.it.name}`, d: hechas[p.code] ? `Impresa ${X.ago(hechas[p.code])}` : 'Sin imprimir' })) })}</div>` : '';
  const vista = sel.slice(0, 18).map(p => `<figure class="et"><img src="${AUTOR.qr}" alt="" width="72" height="72"><figcaption><b class="mono">${esc(p.code)}</b><span>${esc(p.it.name)}</span><small>USFQ · Bodega COCOA</small></figcaption>${hechas[p.code] ? '<em>Impresa</em>' : ''}</figure>`).join('');
  return `<section class="dc etiq" aria-label="Etiquetas QR"><header><h2>Etiquetas QR para el inventario</h2><a class="d-all" href="${href('inventario')}">Cerrar</a></header><div class="dc-b">
    <p class="small">Una etiqueta pegable por pieza: al retirar y devolver se lee con la cámara y se entrega exactamente la unidad asignada. Llevas <b>${nYa.toLocaleString('es-EC')} de ${nTot.toLocaleString('es-EC')}</b> impresas.</p>
    <div class="et-bar"><span class="seg2">${seg('todo', 'Todo el inventario')}${seg('tanda', 'Por tandas')}${seg('unidad', 'Una unidad')}</span>
      <label>Formato<select data-et="e_hoja">${Object.entries(HOJAS).map(([k, t]) => `<option value="${k}" ${hoja === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
    ${filtros}
    <p class="et-n"><b>${sel.length.toLocaleString('es-EC')}</b> ${sel.length === 1 ? 'etiqueta' : 'etiquetas'}${ya ? ` · ${ya} ya ${ya === 1 ? 'impresa' : 'impresas'} antes` : ''}${alc === 'unidad' && !uno ? ' · elige la unidad' : ''}</p>
    ${!sel.length && alc === 'tanda' ? `<p class="vacio">${falta ? 'Ya imprimiste todas las de esta tanda. Desmarca «Solo las que faltan imprimir» para verlas o reimprimir una.' : 'No hay piezas con esa categoría y ese tipo.'}</p>` : ''}
    ${sel.length ? `<div class="et-grid candado">${vista}</div>${sel.length > 18 ? `<p class="small">Y ${(sel.length - 18).toLocaleString('es-EC')} más en la impresión.</p>` : ''}` : ''}
    <div class="row grupo"><button class="btn" data-completa="Imprimir las etiquetas QR" data-completa-d="Arma las hojas en el formato elegido, con un QR único por pieza, listas para imprimir y pegar. La vista previa muestra cómo quedan." ${sel.length ? '' : 'disabled'}>Imprimir ${sel.length.toLocaleString('es-EC')} ${sel.length === 1 ? 'etiqueta' : 'etiquetas'}</button>${sel.length ? (ya === sel.length ? `<button class="btn-3" data-et-marcar="0">Marcar como sin imprimir</button>` : `<button class="btn-3" data-et-marcar="1">Marcar ${sel.length - ya === 1 ? 'la' : `las ${(sel.length - ya).toLocaleString('es-EC')}`} como ${sel.length - ya === 1 ? 'impresa' : 'impresas'}</button>`) : ''}</div></div></section>`;
}

document.addEventListener('change', e => { const k = e.target.dataset?.et; if (!k || !X) return; poner({ [k]: e.target.type === 'checkbox' ? (e.target.checked ? '' : '0') : e.target.value }); });
document.addEventListener('bc-elegir', e => { if (X && e.detail.nombre === 'et-unidad') poner({ e_u: e.detail.valor }); });
// Marcar (o desmarcar, para reimprimir una dañada) lo que está en pantalla: queda la fecha, y se puede deshacer
document.addEventListener('click', e => { const b = e.target.closest('[data-et-marcar]'); if (!b || !X) return;
  const antes = X.foto(), s = X.S(), todas = piezas(s.items), hechas = impresas(todas), q = R.q, alc = q.get('e_alc') || 'tanda', cat = q.get('e_cat') || '', tipo = q.get('e_tipo') || '', falta = q.get('e_falta') !== '0', uno = q.get('e_u') || '';
  const sel = alc === 'todo' ? todas : alc === 'unidad' ? todas.filter(p => p.code === uno) : todas.filter(p => (!cat || p.it.cat === cat) && (!tipo || p.it.type === tipo) && (!falta || !hechas[p.code]));
  const marcar = b.dataset.etMarcar === '1', n = sel.filter(p => !!hechas[p.code] !== marcar).length;
  for (const p of sel) { if (marcar) hechas[p.code] ||= Date.now(); else delete hechas[p.code]; }
  X.save(); X.update(); X.toast(marcar ? `${n.toLocaleString('es-EC')} ${n === 1 ? 'etiqueta marcada como impresa' : 'etiquetas marcadas como impresas'} hoy.` : `${n === 1 ? 'Quedó' : 'Quedaron'} sin imprimir: ${n === 1 ? 'aparece' : 'aparecen'} en «Solo las que faltan».`, antes);
});
