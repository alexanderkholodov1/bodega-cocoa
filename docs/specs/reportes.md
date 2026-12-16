# Spec · Reportes por periodo

**Historias:** H5.8 · **Trabajo:** [`reportes-por-periodo`](../trabajo/reportes-por-periodo.md) · **Código:**
`prototipo/js/reportes.js` (`periodo()`, `calcular()`, `reportesView()`); los periodos de la USFQ en
`prototipo/js/periodos.js`

## Comportamiento

- **Periodo:** los últimos seis periodos de la USFQ (primer semestre agosto a diciembre, segundo semestre enero a mayo,
  verano junio y julio), los últimos 7, 14 o 30 días, un intervalo propio o todo. Va en la dirección de la página
  (`?periodo=`), así un reporte se comparte con su enlace. Un intervalo con «hasta» antes de «desde» se lee al revés.
- **Qué cuenta:** las reservas aprobadas cuyo retiro cae en el periodo (aprobada, en curso, vencida, devuelta y no
  retirada); lo que espera aprobación no entra.
- **Cifras:** préstamos que salieron, piezas prestadas, personas, devoluciones tarde (más de 15 minutos) y piezas
  dañadas o a mantenimiento.
- **Tablas (las 10 primeras; la descarga trae todas):** quién más rentó (préstamos, piezas, tarde, dañadas, no
  retiró); qué más salió (veces, piezas, rotación por unidad, con su explicación); qué volvió tarde; qué se dañó o fue
  a mantenimiento (unidad, artículo, cómo volvió, reserva); qué faltó al devolver un kit.
- **Descargas:** Excel, CSV y PDF de cada tabla, con el periodo en el nombre del archivo.

## Verificación

- Con el periodo «Últimos 30 días», «Préstamos que salieron» coincide con las reservas en curso, vencidas y devueltas
  de esas fechas en «Reservas».
- `#/reportes?periodo=propio&de=2026-12-10&a=2026-12-01`: el encabezado dice «Del 1/12/2026 al 10/12/2026».
- «PDF» de «Qué más salió» descarga `reporte-cosas-<periodo>.pdf`.
