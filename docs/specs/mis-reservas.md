# Spec · Mis reservas

**Historia:** H2.5 · **Regla:** 21 · **Código:** `myView()` y las acciones `cancel`, `receipt` en
`prototipo/js/app.js`

## Comportamiento

- **Arriba, un bloque oscuro «Lo próximo»** con la reserva que más urge (vencida, luego la que se devuelve antes, luego la
  que se retira antes, luego la que está en revisión): qué sigue, cuánto falta en grande (por ejemplo «2 h 56 min para
  devolver») y «Ver comprobante». Sin nada pendiente, invita al catálogo.
- **Cuatro tarjetas:** por responder, por retirar, en curso (en rojo si hay una vencida) e historial.
- **Abiertas** son tarjetas; el **historial** (devueltas, rechazadas, no retiradas, canceladas) es una lista compacta de una fila por reserva.
- La pestaña «Mis reservas» muestra un contador con las reservas activas (en revisión, aprobadas, en curso y vencidas).
- Cada reserva es una tarjeta con su estado (color y nombre), su código, los artículos con sus códigos de unidad si ya
  están asignados, las fechas y una línea de lo que falta:
  - *vencida:* «Vencida hace N min. Devuélvela hoy en la bodega.»
  - *en curso:* «Faltan N min para devolver.» si queda menos de una hora; si no, «Devuelves (día) a las (hora).»
  - *aprobada:* «Retiras (día) a las (hora).»
  - *en revisión:* «La bodega la está revisando. Te avisamos por correo.»
  - *rechazada:* el motivo que escribió la bodega.
- Orden: vencidas, en curso, aprobadas, en revisión, devueltas, rechazadas, no retiradas y canceladas; dentro de cada
  estado, primero la de retiro más tardío.
- **Cancelar** aparece en reservas en revisión o aprobadas si falta más de una hora para el retiro; después dice que se
  lo pida a la bodega. Cancelar libera las unidades.
- **Ver comprobante** aparece en reservas aprobadas y en curso.
- Sin reservas: «Todavía no tienes reservas» con un botón al catálogo.

## Verificación

- Camila Ortega empieza con una reserva en curso, una devuelta y una rechazada con su motivo.
- Enviar una reserva y cancelarla desde aquí la deja en *cancelada* y la disponibilidad del catálogo vuelve a subir.

## Revisión del autor del 16 de diciembre

- Al entrar se ven las **activas y pendientes** (por aprobar, aprobadas, en curso y vencidas). «Historial» y «Todas»,
  con su cifra, están a un toque (`?ver=historial`, `?ver=todas`); las cifras de arriba siguen filtrando por estado.
- En el menú, «Mis reservas» lleva solo la cifra de las activas; «activas» se lee en voz y en el título.
