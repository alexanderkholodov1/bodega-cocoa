# Spec · Panel del día

**Historias:** H3.1, H3.5, H5.1, H5.2, H5.5 · **Reglas:** 19, 24, 26, 30, 32 · **Código:** `adminView()`, `reqRow()`,
`arrive()`, `exportCsv()` y las acciones `open`, `mdec`, `minc`, `returned`, `export` en `prototipo/js/app.js`

## Comportamiento

- **Totales de hoy:** por revisar, retiros hoy, devoluciones hoy y vencidas.
- **Solicitudes por revisar**, con la marca «en vivo»: cada fila muestra código, persona, artículos y hace cuánto llegó.
  Al abrirla (H3.1) muestra fechas, motivo, nota, las estrellas e incidencias de la persona, su WhatsApp, las cantidades
  con − / + para modificarlas (la reserva queda marcada como modificada) y los botones Aprobar y Rechazar.
- **Llega sola (H5.1):** la primera vez que se abre el panel, a los 7 segundos llega una reserva nueva, que aparece
  resaltada. «Simular: llega una reserva nueva» repite la llegada. Una reserva enviada desde otra pestaña del mismo
  navegador aparece sin recargar (evento `storage`).
- **Listas para retirar:** las aprobadas, con la hora de retiro; al abrirlas se registra el retiro por código
  (spec `retiro-por-codigo.md`).
- **Hoy:** la agenda de retiros y devoluciones del día, ordenada por hora, con el estado de cada reserva.
- **Vencidas:** quién debía devolver qué y desde qué hora, que está bloqueado, «Escribir por WhatsApp» (H5.2) y
  «Registrar devolución» (H3.5), que la pasa a devuelta y desbloquea a la persona.
- **Exportar reservas a Excel (H5.5):** descarga `reservas-AAAA-MM-DD.csv`, separado por punto y coma y con marca UTF-8
  para que Excel abra bien las tildes: código, estado, usuario, correo, retiro, devolución, artículos y motivo.

## Verificación

- Entrar como Administrador: a los 7 segundos aparece una solicitud nueva arriba, resaltada.
- Con dos pestañas (estudiante y administrador), enviar una reserva en la primera la hace aparecer en la segunda.
- «Registrar devolución» en la vencida de Mateo Salazar lo desbloquea: ya puede enviar reservas como estudiante.
