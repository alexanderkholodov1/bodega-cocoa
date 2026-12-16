// El menú de las gráficas del panel: el mismo que el de las tablas (tabla.js), para una gráfica. Elige el intervalo
// (7, 14 o 30 días, uno a mano o todo el tiempo), qué se incluye (las series que se dibujan) y descarga lo que se ve
// en PNG, SVG, CSV o Excel. La gráfica en pantalla muestra siempre lo mismo que se descarga: el intervalo y lo
// incluido viven en la dirección (g_<gráfica>=…), así un enlace o una recarga guardan la vista.
import { R, poner } from './ruta.js';
import * as E from './exportar.js';

let X, abierto = null;
export const init = ctx => { X = ctx; };
const DATOS = {}; // lo que cada gráfica dibujó en la última vista: { titulo, svg, cols, filas }

const INTERVALOS = [['7', '7 días'], ['14', '14 días'], ['30', '30 días'], ['todo', 'Todo el tiempo'], ['pers', 'Elegir fechas']];
const DIA = 864e5, hoy0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const isoDia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const deIso = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const fechaCorta = d => d.toLocaleDateString('es-EC', { day: 'numeric', month: 'short' });

// El intervalo elegido para una gráfica. «adelante» cuenta desde hoy (la carga que viene); «atras», hasta hoy.
export function intervalo(k, { por = '7', sentido = 'atras' } = {}) {
  const v = R.q.get(`g_${k}`) || por, h = hoy0();
  if (v === 'todo') return { v, a: null, b: null, texto: 'Todo el tiempo' };
  if (v === 'pers') { const a = deIso(R.q.get(`g_${k}_a`)) || h, b = deIso(R.q.get(`g_${k}_b`)) || new Date(+h + 6 * DIA);
    const [x, y] = a <= b ? [a, b] : [b, a]; return { v, a: x, b: new Date(+y + DIA - 1), texto: `Del ${fechaCorta(x)} al ${fechaCorta(y)}` }; }
  const n = +v || 7;
  return sentido === 'adelante' ? { v, n, a: h, b: new Date(+h + n * DIA - 1), texto: `Próximos ${n} días` } : { v, n, a: new Date(+h - (n - 1) * DIA), b: new Date(+h + DIA - 1), texto: `Últimos ${n} días` };
}
export const dentro = (t, iv) => (iv.a == null || t >= +iv.a) && (iv.b == null || t <= +iv.b);
// Lo que se incluye: una lista de claves en la dirección; sin parámetro, todas
export function incluidas(k, todas) { const v = R.q.get(`g_${k}_inc`); if (v == null) return todas; const s = new Set(v.split(',').filter(Boolean)); return todas.filter(x => s.has(x)); }

// El botón «Descargar» y su menú, en la cabecera de la tarjeta de una gráfica
export function menu(k, { iv, incluir = [], sentido = 'atras' }) {
  const ab = abierto === k, inc = new Set(incluidas(k, incluir.map(x => x[0])));
  const etiquetaN = v => sentido === 'adelante' ? `Próximos ${v} días` : `Últimos ${v} días`;
  const panel = ab ? `<div class="t-panel t-e g-panel" role="dialog" aria-label="Descargar la gráfica">
    <p class="t-h">Intervalo</p>
    ${INTERVALOS.map(([v, t]) => `<label class="t-opt"><input type="radio" name="g-int-${k}" data-g="int" data-k="${k}" value="${v}" ${iv.v === v ? 'checked' : ''}><span>${/^\d+$/.test(v) ? etiquetaN(v) : t}</span></label>`).join('')}
    ${iv.v === 'pers' ? `<div class="t-dates"><label>Desde<input type="date" data-g="fecha" data-k="${k}" data-lado="a" value="${isoDia(iv.a)}"></label><label>Hasta<input type="date" data-g="fecha" data-k="${k}" data-lado="b" value="${isoDia(new Date(+iv.b - DIA + 1))}"></label></div>` : ''}
    ${incluir.length ? `<p class="t-h">Qué se incluye</p>${incluir.map(([v, t]) => `<label class="t-opt"><input type="checkbox" data-g="inc" data-k="${k}" value="${v}" ${inc.has(v) ? 'checked' : ''}><span>${t}</span></label>`).join('')}` : ''}
    <p class="t-h">En qué formato · lo que ves en la gráfica</p>
    <div class="t-fmts">${[['png', 'PNG', 'imagen, para un documento o una presentación'], ['svg', 'SVG', 'imagen que se agranda sin perder nitidez'], ['xlsx', 'Excel', '.xlsx, las cifras de la gráfica'], ['csv', 'CSV', 'punto y coma: se abre directo en Excel']]
      .map(([f, t, s]) => `<button type="button" class="t-fmt" data-g="fmt" data-k="${k}" data-fmt="${f}"><b>${t}</b><small>${s}</small></button>`).join('')}</div></div>` : '';
  return `<div class="t-pop g-pop${ab ? ' open' : ''}"><button type="button" class="btn-3 sm" data-g="abrir" data-k="${k}" aria-expanded="${ab}">Descargar</button>${panel}</div>`;
}
// Cada gráfica deja aquí lo que dibujó, para descargar exactamente eso
export const registrar = (k, d) => { DATOS[k] = d; };

function descargar(k, fmt) {
  const d = DATOS[k]; if (!d) return;
  const nombre = `${E.nombreSeguro(d.titulo)}-${E.fechaArchivo()}`, listo = n => X.toast(`Descargado: ${n}.`);
  const svg = typeof d.svg === 'function' ? d.svg() : document.getElementById(d.svg);
  if (fmt === 'png') { if (!svg) return X.toast('No hay nada que dibujar con lo elegido.'); const host = fuera(svg); return E.imagen(host, { titulo: d.titulo, mime: 'image/png' }).then(b => { host.remove?.(); E.bajar(`${nombre}.png`, b); listo(`${nombre}.png`); }); }
  if (fmt === 'svg') { if (!svg) return X.toast('No hay nada que dibujar con lo elegido.'); const host = fuera(svg); const b = E.svgArchivo(host, { titulo: d.titulo }); host.remove?.(); E.bajar(`${nombre}.svg`, b); return listo(`${nombre}.svg`); }
  if (fmt === 'xlsx') { E.bajar(`${nombre}.xlsx`, E.xlsx(d.cols, d.filas, d.titulo)); return listo(`${nombre}.xlsx`); }
  E.bajar(`${nombre}.csv`, E.csv(d.cols, d.filas)); listo(`${nombre}.csv`);
}
// Un SVG hecho como texto se pone fuera de la vista para medirlo y dibujarlo; uno que ya está en la página se usa tal cual
function fuera(svg) {
  if (typeof svg !== 'string') return svg;
  const caja = document.createElement('div'); caja.style.cssText = 'position:fixed;left:-9999px;top:0;width:640px'; caja.innerHTML = svg; document.body.append(caja);
  const el = caja.firstElementChild; el.remove = () => caja.remove(); return el;
}

const cambiar = (k, cambios) => { poner(Object.fromEntries(Object.entries(cambios).map(([p, v]) => [`g_${k}${p}`, v])), { reemplazar: true }); X.render(); };
document.addEventListener('click', e => {
  if (!X) return;
  const b = e.target.closest('[data-g]');
  if (!b) { if (abierto && !e.target.closest('.g-panel')) { abierto = null; X.update(); } return; }
  const k = b.dataset.k;
  if (b.dataset.g === 'abrir') { abierto = abierto === k ? null : k; return X.update(); }
  if (b.dataset.g === 'fmt') return descargar(k, b.dataset.fmt);
});
document.addEventListener('change', e => {
  const b = e.target.closest('[data-g]'); if (!b || !X) return; const k = b.dataset.k;
  if (b.dataset.g === 'int') cambiar(k, { '': b.value });
  if (b.dataset.g === 'fecha' && b.value) cambiar(k, { [`_${b.dataset.lado}`]: b.value });
  if (b.dataset.g === 'inc') { const v = [...document.querySelectorAll(`[data-g="inc"][data-k="${k}"]:checked`)].map(x => x.value); cambiar(k, { _inc: v.join(',') }); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && abierto && X) { const k = abierto; abierto = null; X.update(); document.querySelector(`[data-g="abrir"][data-k="${k}"]`)?.focus(); } });
