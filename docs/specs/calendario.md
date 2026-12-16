# Spec · Calendario y eventos de la bodega

**Historias:** «Agregar desde el calendario» (E5) · **Trabajo:** [`calendario`](../trabajo/calendario.md) · **Código:**
`calendarioView()` en `prototipo/js/paginas.js`, `agenda()` en `prototipo/js/panel.js`, `ajustarCalendario()` en
`prototipo/js/app.js`, el registro de eventos en `prototipo/js/eventos.js`

## Comportamiento

- Vistas día, semana, mes y semestre; filtros Todo, Retiros, Devoluciones; «‹ Hoy ›» para moverse. La dirección guarda
  la vista y la fecha (`#/calendario?vista=semana&fecha=2026-12-16`).
- **Cabe en la pantalla:** la altura de cada hora (o de cada fila del mes) se calcula con el espacio que queda debajo
  de la barra, entre 30 y 72 px por hora; si una hora tiene varios bloques y crece, las demás se achican. Sin barra de
  desplazamiento interna. El resumen (movimientos, retiros, devoluciones, vencidas) y la lista van debajo.
- **Tocar una hora libre** (el «+» que aparece al pasar o, en pantallas táctiles, siempre tenue) abre «Agregar…» con
  la fecha y la hora ya puestas:
  - **Una reserva a nombre de alguien:** persona, artículo o espacio, cantidad, desde, hasta y motivo. Queda aprobada,
    con sus unidades asignadas (el laboratorio, con las computadoras libres), y la persona recibe el comprobante. No se
    crea si no hay cupo o si cae en un cierre, y lo dice.
  - **Un evento:** mantenimiento (de un equipo o espacio, obligatorio), cierre de la bodega, clase o nota, con título,
    desde, hasta y nota.
  Todo se puede deshacer desde el aviso.
- **Registro común de eventos** (`S.eventos`): se dibujan rayados en la agenda del calendario y del panel; tocar uno
  muestra quién lo agregó, cuándo, con qué reservas choca, y permite borrarlo (pregunta y se puede deshacer).
- **Lo leen los demás:** la cola del panel marca en rojo las reservas que caen en un cierre o sobre un equipo en
  mantenimiento o clase; el catálogo no deja pedir un retiro o una devolución dentro de un cierre y dice por qué.
- La demostración trae tres eventos: una calibración del Estudio de TV, una clase en el laboratorio y un cierre por
  inventario.

## Verificación (Chromium, 1463×746)

- La semana y el mes terminan dentro de la pantalla.
- Tocar el «+» de una hora, elegir persona y artículo y guardar: «Reserva BC-… para …: aprobada».
- Agregar un cierre «Corte de luz»: aparece en la agenda y, al tocarlo, su detalle.
