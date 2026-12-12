# Spec · Modificar una reserva entera

**Historia:** H3.1 y regla 19 · **Código:** `editView()`, `editSave()`, `applyRes()` en `prototipo/js/admin.js`; `nube.cambiar()` en `nube.js`

## Comportamiento

- «Modificar la reserva» aparece al abrir una solicitud en revisión o una aprobada. Abre un editor con las fechas de
  retiro y devolución, la cantidad de cada artículo (− / +), quitar un artículo, añadir otro y, en las aprobadas, elegir
  la unidad exacta de cada artículo entre las libres para esas fechas.
- Al cambiar fechas o cantidades, la disponibilidad se recalcula con `freeCount(…, r.id)`, que no cuenta lo que la
  misma reserva ya aparta. Guardar valida: devolución después del retiro, día hábil si la fecha cambió, cantidades
  disponibles, unidades libres y distintas, y al menos un artículo.
- Guardar marca la reserva como modificada, anota la historia («Modificada por …») y manda a la persona un correo con lo
  que cambió (fechas, cantidades, unidades, artículos).
- Los espacios y las computadoras de un laboratorio solo se pueden quitar; para cambiarlos, se rechaza y la persona pide otra.
- Con cuentas reales, `nube.cambiar` recalcula lo apartado con las fechas y los artículos nuevos, en una transacción.

## Verificación

- En la solicitud de Valentina (BC-2602), añadir un micrófono, subir los trípodes y guardar: el aviso «La bodega modificó tu reserva» lista los cambios.
- Pedir más unidades de las libres: el error dice cuántas quedan.
