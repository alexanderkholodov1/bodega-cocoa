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
