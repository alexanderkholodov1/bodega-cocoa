# Spec · Avisos por correo

**Reglas:** 26, 27, 28, 29 · **Código:** `mail()`, `avisos.*`, `avisosView()`, `simRecordar()`, `simVence()` en
`prototipo/js/admin.js`; pestañas «Avisos» (administrador) y «Mis avisos» (estudiante y profesor)

## Comportamiento

- Cada hecho escribe el correo que recibiría cada persona: reserva nueva (a los administradores), aprobada (con el
  comprobante), rechazada (con el motivo), modificada (con lo que cambió), vencida (a la persona y a los administradores),
  recordatorio del día anterior al retiro y recordatorio 2 horas antes de la devolución, y accesorio faltante.
- **En la demo los correos no salen:** quedan en la pestaña Avisos, con destinatario, asunto y cuerpo. La persona ve solo los suyos en «Mis avisos».
- «Simular: recordatorios del día» y «Simular: una devolución vence» producen los correos de las reglas 28 y 29 sin esperar al reloj.
- Los últimos 80 avisos se guardan con el estado de la demo (`S.outbox`).

## Lo que falta

Enviarlos de verdad exige código en el servidor (Cloud Functions, plan Blaze de pago) o un servicio de correo (D-6, D-18, D-21).

## Verificación

- Aprobar una reserva: aparece «Tu reserva BC-… fue aprobada» para la persona; rechazarla con un motivo, «no fue aprobada» con ese motivo.
- «Simular: una devolución vence»: la reserva pasa a vencida, la cuenta se bloquea y salen dos destinatarios.
