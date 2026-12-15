# Spec · Aprobación, rechazo y comprobante

**Historias:** H3.2, H3.3 · **Reglas:** 19, 20 · **Código:** `assign()`, `receipt()`, `modal()` y las acciones
`approve`, `reject`, `reject-ok`, `print` en `prototipo/js/app.js`

## Comportamiento

- **Aprobar:** `assign()` da a cada equipo con unidades sus códigos exactos: las primeras unidades en buen estado que no
  están tomadas por otra reserva que se cruza en fechas. Los ítems por cantidad no llevan código. La reserva pasa a
  *aprobada*, guarda quién la aprobó y se abre el comprobante en una ventana.
- **Comprobante** (regla 20): imagotipo de la USFQ y «Bodega COCOA», número de reserva en rojo, quién y para qué, retiro
  y devolución en palabras y en 24 horas, artículos con sus códigos de unidad, espacios, recuadros para el sello de la
  bodega y la firma de la persona, y quién la aprobó. «Imprimir» imprime solo el comprobante.
- **Rechazar:** pide el motivo en el mismo lugar; sin motivo, «Escribe el motivo: es lo que recibe por correo.» Con
  motivo, la reserva pasa a *rechazada*, sus unidades quedan libres y la persona lo ve en «Mis reservas».

## Desde la lista (trabajo `reservas-entrega-y-devolucion`)

- En la lista de reservas y en la cola, «Aprobar» y «Rechazar» actúan ahí mismo. Rechazar pide el motivo en una
  ventana; los dos ofrecen «Deshacer».

## Verificación

- Aprobar la solicitud de Valentina Ruiz (Sony FX3 × 1, Ronin × 1, Trípode × 2) asigna un código FX3 y uno RON; el
  trípode, por cantidad, no lleva código.
- Rechazar sin motivo no cambia nada; con motivo, la reserva desaparece de «Solicitudes por revisar».
