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

## Revisión del autor del 16 de diciembre

- **El periodo se elige con botones a la vista**, nunca con una lista desplegable: los tres últimos periodos de la
  USFQ, los últimos 7 y 30 días, todo el tiempo y «Elegir fechas» (desde y hasta).
- **Reporte completo del periodo:** «Descargar en Excel» (una hoja de resumen con las cifras y una hoja por tabla) y
  «Descargar en PDF» (el resumen y cada tabla desde una hoja nueva). `xlsxLibro` y `pdfLibro` en `js/exportar.js`.
  Cada tabla se sigue descargando sola en Excel, CSV o PDF.
- En el teléfono cada tabla se recorre a lo ancho dentro de su recuadro; los nombres no se parten letra por letra.
