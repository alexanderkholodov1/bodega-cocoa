# Spec · Armar y enviar una reserva

**Historias:** H2.2, H2.3, H2.4, H5.3 · **Reglas:** 7, 10, 12 a 17, 30, 31 · **Código:** `cartView()`, `validate()`,
`send()` y las acciones `add`, `inc`, `dec`, `rm`, `pc`, `rival`, `send` en `prototipo/js/app.js`

## Comportamiento

- **Añadir:** «Añadir a mi reserva» agrega el artículo con cantidad 1; la tarjeta cambia a − / + con la cantidad. El
  + se desactiva al llegar a las unidades libres; bajar a 0 lo quita. Un espacio se añade sin cantidad.
- **Laboratorio:** al añadirlo, el panel «Mi reserva» muestra sus 16 computadoras; las ocupadas en ese horario están
  desactivadas. Hay que elegir al menos una.
- **Panel «Mi reserva»** (fijo a la derecha en escritorio, debajo en el celular): fechas, artículos con cantidad,
  **motivo** obligatorio, **nota** opcional y «Enviar reserva».
- **`validate()`** comprueba, en este orden, y muestra el primer error junto a su campo:
  1. el retiro es al menos 2 horas después de ahora (regla 14);
  2. el retiro es como mucho 30 días después (regla 14);
  3. la devolución es después del retiro;
  4. retiro y devolución caen de lunes a viernes; la devolución puede caer en fin de semana si la reserva solo tiene
     computadoras de laboratorio (regla 12);
  5. la devolución no pasa del último día del semestre, el 18 de diciembre (regla 15);
  6. hay motivo (regla 16);
  7. el laboratorio tiene al menos una computadora (regla 7);
  8. ninguna cantidad supera lo libre para esas fechas (regla 10).
- **Enviar:** crea la reserva `BC-####` en estado *en revisión*, con su historial, vacía el carrito y muestra
  «Recibimos tu reserva BC-####» con «Ver mis reservas» y «Verla llegar a la bodega, como administrador». Las unidades
  quedan apartadas desde ese momento (regla 10).
- **La última unidad:** en la tarjeta de la Zoom H6, «Simular: otra persona la reserva ahora» crea una reserva de
  Valentina para las mismas fechas; la reserva en armado muestra al instante que no quedan unidades y no deja enviar.
- **Bloqueo y suspensión:** si la persona está bloqueada o suspendida, un aviso explica por qué y «Enviar reserva» queda
  desactivado (reglas 30 y 31).

## Verificación

- Retiro mañana 09:00, devolución mañana 17:00, Sony FX3 × 1 y motivo «Corto de Cine II»: se envía y aparece en
  «Mis reservas» en revisión.
- Retiro dentro de una hora: aparece el error 1 y no se envía.
- Mateo Salazar (bloqueado) ve el aviso y no puede enviar.
