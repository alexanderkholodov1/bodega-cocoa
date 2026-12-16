# Spec · Nueva reserva desde la bodega

**Historias:** H3.6 · **Trabajo:** [`reservas-del-administrador`](../trabajo/reservas-del-administrador.md) ·
**Código:** `prototipo/js/nueva-reserva.js`; se abre desde «Reservas», el panel del día o una hora del calendario

## Comportamiento

- **A nombre de:** se busca a la persona escribiendo su nombre o correo. Las cuentas bloqueadas, suspendidas o
  archivadas aparecen desactivadas y dicen por qué.
- **Fechas:** el retiro propuesto es la próxima hora de atención (o la hora tocada en el calendario); la devolución,
  dos horas después sin pasar de las 17:20, o el día hábil siguiente si no alcanza. Rigen los días hábiles, los
  feriados de Ecuador, los cierres de la bodega y el fin del semestre.
- **Qué se presta:** se busca escribiendo; cada artículo dice cuántos quedan libres en esas fechas. Los espacios y las
  computadoras del laboratorio, como en la reserva del estudiante.
- **Crear y aprobar:** la reserva nace aprobada, con sus unidades asignadas, y la persona recibe el comprobante por
  correo (se ve en «Avisos»). El motivo es opcional.

## Verificación

- A las 16:30, la devolución propuesta es las 17:20 del mismo día.
- Elegir el 25 de diciembre: no deja crearla, porque es feriado.
