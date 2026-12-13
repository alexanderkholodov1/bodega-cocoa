# Spec · Ficha del artículo con calendario

**Alcance:** §3.4 · **Código:** `ficha()`, `elegirDia()` en `prototipo/js/admin.js`; el botón «Ver ficha y fechas» de cada tarjeta del catálogo

## Comportamiento

- Muestra la foto, el área, el tipo, la descripción, lo que incluye y cuántas unidades están libres para las fechas de
  la reserva en armado.
- **Calendario de los próximos 20 días hábiles:** cada día cuenta el horario de la bodega (08:30 a 17:20) y dice
  cuántas unidades quedan («3 de 4»), o si un espacio está libre u ocupado; las computadoras de un laboratorio se
  cuentan una a una. Negro todo libre, gris quedan algunas, rojo sin cupo (siempre con el número escrito).
- Tocar un día elige ese día de 09:00 a 17:00, añade el artículo a la reserva y vuelve al catálogo. Los días que ya
  no se pueden pedir (menos de 2 horas de aviso) o sin cupo están desactivados.

## Verificación

- Abrir la ficha de la grabadora Zoom H6 y tocar «lun 14 dic»: el carrito queda con la grabadora y esas fechas.
