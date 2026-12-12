# Spec · Panel del día

**Historias:** H3.1, H3.5, H5.1, H5.2, H5.5 · **Reglas:** 19, 24, 26, 30, 32 · **Código:** `prototipo/js/panel.js` (`panelView()`: el tablero);
`reqRow()`, `arrive()`, `exportCsv()` y las acciones `open`, `mdec`, `minc`, `returned`, `export` en `prototipo/js/app.js`

## Comportamiento

El panel es un tablero, no una lista: lo urgente en números, el día en una línea de tiempo, el estado y la carga en
gráficas y el trabajo en tres colas. Se lee de arriba abajo: primero qué atender, luego qué pasa hoy, luego cómo va todo.

- **Encabezado:** la fecha de hoy y una frase («Hay 3 cosas que atender ahora»); «Exportar a Excel» y, en la demo, «Simular».
- **Cuatro tarjetas** con un número grande y su razón: por revisar (la más antigua), retiros hoy (el siguiente),
  devoluciones hoy (la siguiente) y vencidas (quién y hace cuánto; la tarjeta se pone en rojo si hay alguna). Cada
  una lleva a su cola o a la línea del día. El color es el del estado, siempre con su nombre escrito.
- **Hoy, hora por hora:** una línea de tiempo de 08:30 a 17:20 con los retiros arriba y las devoluciones abajo, la
  hora actual marcada y cada reserva como una casilla con su hora y su nombre (se abre al tocarla). En el celular se
  vuelve una lista por hora.
- **Tres colas:** Por revisar, Listas para retirar, En curso y vencidas, cada una con su contador. Dentro de ellas
  siguen las filas que se abren para trabajar (más abajo).
- **Estado de las reservas:** el total de abiertas y una barra delgada con la lista de cada estado, con su cantidad y su porcentaje.
- **Próximos días:** columnas de los próximos 7 días hábiles con retiros y devoluciones apilados; hoy subrayado.
- **En la calle ahora:** por categoría, cuántas unidades están prestadas de cuántas hay; en rojo desde el 80 %.
- **Lo más pedido:** las cinco cosas más pedidas en las reservas que no se rechazaron ni cancelaron.
- **Control:** unidades fuera de servicio, cuentas bloqueadas o suspendidas, posibles egresos y avisos enviados hoy;
  cada una lleva a su pestaña.
- Las gráficas llevan su valor escrito (en la lista, en la columna o a la derecha de la barra) y un texto para lectores de pantalla.

### Las filas de trabajo
- **Solicitudes por revisar**, con la marca «en vivo»: cada fila muestra código, persona, artículos y hace cuánto llegó.
  Al abrirla (H3.1) muestra fechas, motivo, nota, las estrellas e incidencias de la persona, su WhatsApp, las cantidades
  con − / + para modificarlas (la reserva queda marcada como modificada) y los botones Aprobar y Rechazar.
- **Llega sola (H5.1):** la primera vez que se abre el panel, a los 7 segundos llega una reserva nueva, que aparece
  resaltada. «Simular: llega una reserva nueva» repite la llegada. Una reserva enviada desde otra pestaña del mismo
  navegador aparece sin recargar (evento `storage`).
- **Listas para retirar:** las aprobadas, con la hora de retiro; al abrirlas se registra el retiro por código
  (spec `retiro-por-codigo.md`).
- **Vencidas:** quién debía devolver qué y desde qué hora, que está bloqueado, «Escribir por WhatsApp» (H5.2) y
  «Registrar devolución» (H3.5), que la pasa a devuelta y desbloquea a la persona.
- **Exportar reservas a Excel (H5.5):** descarga `reservas-AAAA-MM-DD.csv`, separado por punto y coma y con marca UTF-8
  para que Excel abra bien las tildes: código, estado, usuario, correo, retiro, devolución, artículos y motivo.

## Verificación

- Entrar como Administrador: a los 7 segundos aparece una solicitud nueva arriba, resaltada.
- Con dos pestañas (estudiante y administrador), enviar una reserva en la primera la hace aparecer en la segunda.
- «Registrar devolución» en la vencida de Mateo Salazar lo desbloquea: ya puede enviar reservas como estudiante.
