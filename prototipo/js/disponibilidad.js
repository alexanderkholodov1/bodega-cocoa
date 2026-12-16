// Disponibilidad de un artículo o espacio como calendario de verdad: semanas de lunes a viernes (la bodega no abre el fin
// de semana), hoy marcado, los días pasados apagados y el mes escrito donde cambia. Lo usan la ficha del catálogo (tocar
// un día lo elige para la reserva) y la página del artículo (tocar un día abre ese día del calendario).
//   calendario(it, X, { semanas, celda: (d, info) => ({ etiqueta: 'a' | 'button', attrs }) }) → html
const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie'], DIAS_L = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const a = (d, h, m) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();

// Cuánto queda libre un día, en el horario de la bodega (08:30 a 17:20)
export function estadoDia(it, d, X) {
  const f = a(d, 8, 30), t = a(d, 17, 20);
  if (it.type === 'espacio' && !it.pcs) { const lleno = X.spaceTaken(it, f, t); return { libre: !lleno, lleno, txt: lleno ? 'Ocupado' : 'Libre', n: lleno ? 0 : 1 }; }
  if (it.type === 'espacio') { const n = it.pcs.length - X.pcsTaken(it, f, t).size; return { libre: n === it.pcs.length, lleno: n === 0, txt: `${n} de ${it.pcs.length}`, n }; }
  const tot = X.usable(it), n = X.freeCount(it, f, t);
  return { libre: n === tot, lleno: n === 0, txt: n ? `${n} de ${tot}` : 'Sin cupo', n };
}

export function calendario(it, X, { semanas = 4, celda, nombre = it.name } = {}) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const lunes = new Date(hoy); lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
  if (hoy.getDay() === 6 || hoy.getDay() === 0) lunes.setDate(lunes.getDate() + 7); // en fin de semana, empieza la semana que viene
  let mesAnterior = -1;
  const filas = Array.from({ length: semanas }, (_, s) => `<tr>${DIAS.map((_, i) => {
    const d = new Date(lunes); d.setDate(lunes.getDate() + s * 7 + i);
    const pasado = d < hoy, esHoy = +d === +hoy, info = { ...estadoDia(it, d, X), pasado, hoy: esHoy };
    const mes = d.getMonth() !== mesAnterior ? MESES[d.getMonth()].slice(0, 3) : ''; mesAnterior = d.getMonth();
    const clase = pasado ? 'pasado' : info.lleno ? 'full' : info.libre ? 'free' : 'some';
    const etiqueta = `${DIAS_L[i]} ${d.getDate()} de ${MESES[d.getMonth()]}${esHoy ? ' (hoy)' : ''}: ${pasado ? 'ya pasó' : info.txt}`;
    const c = !pasado && celda ? celda(d, info) : null;
    const dentro = `<span class="cd-n">${d.getDate()}${mes ? ` <small>${mes}</small>` : ''}</span><span class="cd-t">${pasado ? '' : info.txt}</span>`;
    return `<td class="${clase}${esHoy ? ' hoy' : ''}">${c ? `<${c.etiqueta} class="cd" ${c.attrs} aria-label="${etiqueta}">${dentro}</${c.etiqueta}>` : `<span class="cd" aria-label="${etiqueta}">${dentro}</span>`}</td>`;
  }).join('')}</tr>`).join('');
  return `<table class="calendario"><caption class="sr">Disponibilidad de ${nombre}, de lunes a viernes</caption>
    <thead><tr>${DIAS.map((d, i) => `<th scope="col"><abbr title="${DIAS_L[i]}">${d}</abbr></th>`).join('')}</tr></thead><tbody>${filas}</tbody></table>
    <p class="leyenda"><span><i class="c-free"></i>todo libre</span><span><i class="c-some"></i>quedan algunas</span><span><i class="c-full"></i>sin cupo</span><span><i class="c-hoy"></i>hoy</span></p>`;
}

// El mes del calendario de rango de «Mi reserva» (app.js): de lunes a domingo, un botón por día. El primer toque elige el
// retiro y el segundo la devolución; los días entre ambos se marcan. Los días que no se pueden elegir quedan con
// aria-disabled (no disabled), para que las flechas del teclado los recorran igual.
//   mesRango({ mes, desde, hasta, foco, dia: d => ({ ok, falta, txt }) }) → html
//   mes: el primer día del mes · desde/hasta y foco: días a medianoche (números) · dia: lo que se sabe de cada día
const DIAS7 = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'], DIAS7_L = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export const isoDia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function mesRango({ mes, desde, hasta, foco, dia }) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const vacios = (mes.getDay() + 6) % 7, n = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  const celdas = [...Array(vacios).fill(null), ...Array.from({ length: n }, (_, i) => new Date(mes.getFullYear(), mes.getMonth(), i + 1))];
  while (celdas.length % 7) celdas.push(null);
  const filas = [];
  for (let i = 0; i < celdas.length; i += 7) filas.push(`<tr>${celdas.slice(i, i + 7).map(d => {
    if (!d) return '<td></td>';
    const t = +d, info = dia(d), ini = t === desde, fin = t === hasta, dentro = desde != null && hasta != null && t > desde && t < hasta;
    const papel = ini && fin ? 'retiro y devolución' : ini ? 'día de retiro' : fin ? 'día de devolución' : dentro ? 'dentro de tu reserva' : '';
    const cls = ['rg-d', ini && 'ini', fin && 'fin', dentro && 'dentro', info.falta && 'falta', t === +hoy && 'hoy'].filter(Boolean).join(' ');
    const etiqueta = `${DIAS7_L[(d.getDay() + 6) % 7]} ${d.getDate()} de ${MESES[d.getMonth()]}${t === +hoy ? ' (hoy)' : ''}${papel ? `, ${papel}` : ''}: ${info.txt}`;
    return `<td><button type="button" class="${cls}" data-rg-dia="${isoDia(d)}" tabindex="${t === foco ? 0 : -1}" ${info.ok ? '' : 'aria-disabled="true"'} ${ini || fin ? 'aria-pressed="true"' : ''} aria-label="${etiqueta}" title="${info.txt}">${d.getDate()}</button></td>`;
  }).join('')}</tr>`);
  return `<table class="rg-mes" role="grid"><caption class="sr">${MESES[mes.getMonth()]} de ${mes.getFullYear()}</caption>
    <thead><tr>${DIAS7.map((d, i) => `<th scope="col"><abbr title="${DIAS7_L[i]}">${d}</abbr></th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table>`;
}
