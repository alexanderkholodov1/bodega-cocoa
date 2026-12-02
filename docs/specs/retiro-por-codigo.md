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

## Verificación

- En la reserva de Lucía Mena, escribir FX3-02 donde se asignó FX3-01 muestra el aviso y no deja registrar.
- Escribir los códigos correctos y registrar pasa la reserva a *en curso*; en «Mis reservas» de Lucía aparece con sus
  códigos.
