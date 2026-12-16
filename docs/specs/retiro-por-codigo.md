# Spec · Retiro por código

**Historia:** H3.4 · **Regla:** 22 · **Código:** `reqRow()` (modo retiro), el campo `scan` y la acción `handover` en
`prototipo/js/app.js`

## Comportamiento

- Al abrir una reserva de «Listas para retirar», cada unidad asignada tiene un campo para escanear o escribir su código.
- Mientras se escribe, el campo compara sin distinguir mayúsculas con el código asignado:
  - si coincide, se marca en verde;
  - si no, avisa «(código) no es la unidad asignada. Entrega (código asignado).» antes de entregar.
- «Registrar retiro» solo procede si todos los códigos coinciden; si falta uno o alguno no coincide, el sistema lo dice
  y no cambia nada. Si coinciden, la reserva pasa a *en curso* y se anuncian las unidades entregadas.

## Devolución y cámara (trabajo `reservas-entrega-y-devolucion`)

- Junto a cada campo de código, **«Escanear con la cámara»**: dice que llega en la versión completa y que, por ahora,
  se escribe el código o se usa un lector por USB, que escribe en el mismo campo.
- **«Registrar devolución»** abre una ventana (`devolver()` en `admin.js`) con cada unidad pendiente (casilla «vuelve» y
  su estado: Bien, Para mantenimiento, Con daño), la cantidad que vuelve de lo que se presta por cantidad, lo que trae
  cada kit y la **calificación de 1 a 5** con la sugerencia y sus cifras (retraso, faltantes, daños, promedio de la
  persona), que se recalcula al cambiar lo que vuelve; más una nota privada. Lo que no vuelve deja la reserva en curso
  («Devolución parcial…») y se puede devolver después; lo que vuelve mal se marca en el inventario. La calificación se
  guarda en la cuenta y su puntaje es el promedio (reemplaza la fórmula fija). Todo se puede deshacer.
- **Fechas al calendario:** el retiro y la devolución de una reserva viva (en la reserva, en la lista y en la cola del
  panel) llevan al calendario de ese día con su bloque resaltado (`ev=ID:ret|dev`).

## Verificación

- En la reserva de Lucía Mena, escribir FX3-02 donde se asignó FX3-01 muestra el aviso y no deja registrar.
- Escribir los códigos correctos y registrar pasa la reserva a *en curso*; en «Mis reservas» de Lucía aparece con sus
  códigos.
