// Los periodos académicos con el nombre que usa la USFQ en sus calendarios oficiales: «Primer semestre 2026-2027»
// (agosto a diciembre, código 202610), «Segundo semestre 2026-2027» (enero a mayo, 202620) y «Verano 2026-2027» (junio y
// julio, 202630). Los límites van por meses completos; las fechas exactas de cada calendario cambian por pocos días.
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function periodoDe(fecha = new Date()) {
  const d = new Date(fecha), y = d.getFullYear(), m = d.getMonth();
  const [tipo, inicio, desde, meses] = m >= 7 ? ['Primer semestre', y, new Date(y, 7, 1), 5] : m <= 4 ? ['Segundo semestre', y - 1, new Date(y, 0, 1), 5] : ['Verano', y - 1, new Date(y, 5, 1), 2];
  const hasta = new Date(desde.getFullYear(), desde.getMonth() + meses, 1);
  return { nombre: `${tipo} ${inicio}-${inicio + 1}`, tipo, anio: `${inicio}-${inicio + 1}`, codigo: `${inicio}${tipo === 'Primer semestre' ? 10 : tipo === 'Segundo semestre' ? 20 : 30}`,
    desde, hasta, meses, rango: `${MESES[desde.getMonth()]} a ${MESES[hasta.getMonth() === 0 ? 11 : hasta.getMonth() - 1]}` };
}
// El periodo n pasos antes (n < 0) o después (n > 0)
export function periodoMas(p, n) {
  let x = p; for (let i = 0; i < Math.abs(n); i++) x = periodoDe(n > 0 ? x.hasta : new Date(x.desde.getTime() - 864e5));
  return x;
}
// Los últimos n periodos, del más reciente al más antiguo (para elegir el de ingreso o un reporte)
export function ultimos(n, desde = new Date()) { const out = [periodoDe(desde)]; while (out.length < n) out.push(periodoMas(out[out.length - 1], -1)); return out; }

// Feriados nacionales de Ecuador en que la bodega no atiende: los de fecha fija, Carnaval (lunes y martes) y Viernes
// Santo, que dependen de la Pascua. Los traslados que decreta el gobierno cada año se agregan como cierres en el calendario.
const pascua = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
  h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1); };
const FIJOS = { '1-1': 'Año Nuevo', '5-1': 'Día del Trabajo', '5-24': 'Batalla de Pichincha', '8-10': 'Primer Grito de Independencia', '10-9': 'Independencia de Guayaquil', '11-2': 'Día de Difuntos', '11-3': 'Independencia de Cuenca', '12-25': 'Navidad' };
export function feriado(fecha) {
  const d = new Date(fecha), fijo = FIJOS[`${d.getMonth() + 1}-${d.getDate()}`]; if (fijo) return fijo;
  const p = pascua(d.getFullYear()), dias = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - p) / 864e5);
  return dias === -48 || dias === -47 ? 'Carnaval' : dias === -2 ? 'Viernes Santo' : '';
}
