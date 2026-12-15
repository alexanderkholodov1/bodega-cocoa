# Spec · Panel del día

> El 13 de diciembre se rehízo el panel y todo el panel del administrador: ver [`administracion.md`](administracion.md). Lo de abajo describe el tablero original; lo vigente es: cuatro tarjetas enlazadas, agenda del día, cola de trabajo con acciones, estado, lo más pedido y los próximos 7 días, todo en una pantalla.

**Historias:** H3.1, H3.5, H5.1, H5.2, H5.5 · **Reglas:** 19, 24, 26, 30, 32 · **Código:** `prototipo/js/panel.js` (`panelView()`: el tablero);
`reqRow()`, `arrive()`, `exportCsv()` y las acciones `open`, `mdec`, `minc`, `returned`, `export` en `prototipo/js/app.js`

## Comportamiento

El panel es una pantalla ancha de tres columnas que aprovecha todo el ancho (hasta 1840 px; en pantallas menores se
reparte en dos y en el celular, en una). Se lee de izquierda a derecha: el día, el trabajo, el panorama.

- **Encabezado y cuatro tarjetas** en una fila: la fecha de hoy («Hay 3 cosas que atender ahora»); por revisar, retiros
  hoy, devoluciones hoy y vencidas, cada una con su número y su razón (la más antigua, el siguiente…). La de vencidas se
  pone roja si hay alguna. Tocar una tarjeta abre su cola.
- **Columna izquierda · Agenda del día**: una franja por hora, de 08:00 a 18:00, a todo el ancho. Dentro de cada franja,
  los retiros y devoluciones de esa hora, uno debajo de otro y ordenados por minuto, cada uno en una sola línea: la hora,
  qué pasa (retira, devuelve, vencida, por aprobar), la persona y los artículos. Nunca se ponen lado a lado (decisión del
  autor, 14 de diciembre: la agenda se leía mal con carriles). La franja de la hora actual lleva «ahora» en rojo, y al
  abrir el panel la agenda se desplaza a esa hora o a la primera reserva del día. Lo que cae antes o después de ese rango
  va en una franja «Antes» o «Después». Las flechas y «Hoy» cambian de día. Tocar una línea abre la reserva.
- **Columna central · Colas de trabajo** en pestañas con su contador: Por revisar, Para retirar, En curso y Vencidas
  (con el contador rojo si hay alguna). Se ve una cola a la vez, con las filas que se abren para trabajar (más abajo).
  Debajo, **Estado de las reservas** (abiertas, barra y lista con cantidad y porcentaje) y **Próximos días** (7 días
  hábiles, retiros y devoluciones apilados, hoy subrayado).
- **Columna derecha:** **Prestadas ahora** (unidades fuera de la bodega por categoría, en rojo desde el 80 %), **Lo más pedido**
  (las cinco cosas más pedidas sin rechazadas ni canceladas) y **Control** (unidades fuera de servicio, cuentas
  restringidas, posibles egresos y avisos del día, cada uno lleva a su pestaña).
- Las gráficas llevan su valor escrito y un texto para lectores de pantalla.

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
