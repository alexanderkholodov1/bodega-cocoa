# E5 · Seguimiento y control

## H5.1 · Ver el día de un vistazo, sin recargar

**Como** administrador, **quiero** ver cuántas solicitudes, retiros, devoluciones y vencidas tengo hoy, y que lo nuevo
llegue solo **para** no refrescar la página.

- Alcance §3.11 · Regla 26 · Spec [`panel-del-dia.md`](../specs/panel-del-dia.md) · **Estado:** hecha con cuentas reales
  (el panel escucha Firestore); en la demo llega sola entre pestañas del mismo navegador (D-15)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | abro el panel | lo miro | veo los totales de hoy, las solicitudes por revisar, las listas para retirar, la agenda de hoy por hora y las vencidas |
| 2 | el panel abierto | un estudiante envía una reserva | aparece arriba de «Solicitudes por revisar», resaltada, sin recargar |

## H5.2 · Escribirle a quien no devolvió

**Como** administrador, **quiero** escribirle por WhatsApp con un toque **para** recuperar lo que falta.

- Alcance §3.13 · Regla 3 · Spec [`panel-del-dia.md`](../specs/panel-del-dia.md) · **Estado:** parcial (abre WhatsApp con
  el mensaje; el número de cada persona llega con las cuentas reales)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | una reserva vencida | pulso «Escribir por WhatsApp» | se abre WhatsApp con un saludo de la bodega para esa persona, dirigido a su número |

## H5.3 · Bloqueo hasta devolver

**Como** administrador, **quiero** que quien tiene algo vencido no pueda reservar **para** que devuelva primero.

- Alcance §3.13 · Regla 30 · Spec [`reserva.md`](../specs/reserva.md) · **Estado:** hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | una persona bloqueada | entra al catálogo | puede verlo, ve por qué está bloqueada y no puede enviar reservas |
| 2 | una persona suspendida | entra al catálogo | ve el motivo de la suspensión y no puede enviar reservas |

## H5.4 · Puntaje e incidencias

**Como** administrador, **quiero** ver las estrellas y las incidencias de cada persona **para** decidir con su
historia.

- Alcance §3.13 · Regla 32 · Spec [`cuentas.md`](../specs/cuentas.md) · **Estado:** hecha en la demo (la pantalla de cuentas, las incidencias con su resta y +0,1 por devolución a tiempo)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | una solicitud de alguien con incidencias | la abro | veo sus estrellas y cada incidencia con lo que restó |
| 2 | soy estudiante | uso mi cuenta | nunca veo mi puntaje |

## H5.5 · Exportar a Excel

**Como** administrador, **quiero** descargar las reservas **para** mis reportes.

- Alcance §3.15 · Specs [`panel-del-dia.md`](../specs/panel-del-dia.md) y [`administracion.md`](../specs/administracion.md) · **Estado:** hecha (cada tabla filtra
  por «Desde» y «Hasta» y exporta lo filtrado o todo, en Excel, CSV o PDF)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | el panel | pulso «Exportar reservas a Excel» | descargo un CSV con código, persona, estado, fechas y artículos, que Excel abre con tildes |

## H5.6 · Tiempo en el sistema y sugerencia de egreso

**Como** administrador, **quiero** ver cuánto lleva cada persona y que el sistema me sugiera quién podría haber
egresado **para** mantener las cuentas al día sin perder el control de la decisión.

- Alcance §3.18 · Reglas 34, 35 · Spec [`cuentas.md`](../specs/cuentas.md) · **Estado:** hecha en la demo (pedido del cliente, D24 y D25)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | la lista de cuentas | la abro | veo de cada persona su semestre de ingreso y cuántos semestres lleva |
| 2 | un estudiante con más de 8 semestres | abro la lista | veo «Posible egreso» con su razón, y nada cambia en su cuenta |
| 3 | una sugerencia de egreso | pulso «Archivar» y confirmo | la cuenta queda archivada con su historial, y puedo reactivarla |
| 4 | una sugerencia de egreso | pulso «Sigue estudiando» | la sugerencia desaparece hasta el próximo semestre |
| 5 | cualquier momento | pasa un semestre | ninguna cuenta se archiva, se bloquea ni se da de baja sola |

## H5.7 · El panel como herramienta de todos los días

**Como** administrador, **quiero** un panel claro, con cada cifra enlazada a su detalle y con tablas que escalen a miles de
artículos, **para** trabajar en él a diario sin buscar dónde está cada cosa.

- Alcance §3.12 · Spec [`administracion.md`](../specs/administracion.md) · **Estado:** hecha en la demo (pedido del autor del 13 de diciembre, no del cliente)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | cualquier cifra del panel | la toco | llego a la lista exacta que representa, ya filtrada, y el botón «atrás» me devuelve |
| 2 | cualquier tabla | cambio filtros, orden, página o búsqueda | la dirección de la página lo guarda: puedo copiarla, volver con «atrás» o abrirla desde un correo |
| 3 | una tabla con filtros | pulso «Exportar» | elijo si exporto lo que veo (con los filtros) o todo, y el formato (Excel, CSV, PDF); el botón dice cuántas filas y columnas salen |
| 4 | las reservas aprobadas | pulso «Comprobantes (PDF)» | descargo una hoja por reserva para la planta de seguridad |
| 5 | el calendario | elijo día, semana, mes o semestre | veo lo mismo con su lista del periodo y puedo exportarlo a `.ics` |
| 6 | el panel | lo miro en una pantalla de 1463×746 | veo lo urgente, la agenda del día, la cola de trabajo y el panorama, sin desplazarme |
| 7 | cualquier pantalla | pulso Ctrl K | busco reservas, personas y artículos a la vez |
| 8 | la lista de cuentas | busco cómo crear una | veo «Nueva cuenta» en el encabezado de la página |
| 9 | un correo de reserva nueva | pulso «Aprobar» | llego a la reserva con una confirmación de un clic; el enlace no aprueba por sí solo |
| 10 | el inventario con 5 000 artículos | filtro, ordeno o busco | responde en menos de 0,4 s |

## Confirmar y deshacer

**Como** administrador, **quiero** que lo que cambia algo para otra persona me pregunte antes, y que lo hecho se pueda
deshacer **para** no equivocarme sin remedio con un clic.

- Origen: revisión del autor del 15 de diciembre (`docs/visitas/2026-12-15-observaciones-del-autor.md`) · Spec
  [`base-comun.md`](../specs/base-comun.md) · **Estado:** hecha en la demo; con cuentas reales, deshacer escribe de
  nuevo en Firebase lo de antes (llega con la versión completa)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | una cuenta activa | pulso «Archivar» o «Bloquear» | una ventana me dice qué pasará y pide confirmar; bloquear pide el motivo |
| 2 | varias reservas seleccionadas | elijo «Aprobar» | veo cuáles se aprueban y cuáles no cambian antes de confirmar |
| 3 | acabo de aprobar, rechazar, entregar o devolver | pulso «Deshacer» (o Ctrl+Z) mientras se ve el aviso | todo vuelve a como estaba |
| 4 | la ventana de confirmar abierta | pulso «Cancelar», Escape o fuera | no cambia nada |

## Agregar desde el calendario

**Como** administrador, **quiero** tocar una hora del calendario y poner ahí una reserva a nombre de alguien o un
evento de la bodega (mantenimiento, cierre, clase, nota) **para** organizar el trabajo donde lo estoy viendo.

- Origen: revisión del autor del 15 de diciembre (F6, F7) · Spec [`calendario.md`](../specs/calendario.md) ·
  **Estado:** hecha en la demo

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | el calendario en una pantalla de 1463×746 | lo abro | veo la semana entera sin barra de desplazamiento interna |
| 2 | una hora libre | la toco y elijo persona y artículo | queda una reserva aprobada, con sus unidades, que puedo deshacer |
| 3 | una hora libre | agrego un cierre de la bodega | aparece en la agenda, el catálogo no deja pedir en ese horario y la cola marca lo que choca |
| 4 | un evento en la agenda | lo toco | veo quién lo agregó, con qué choca, y puedo borrarlo |

## Calificar a mano

**Como** administrador, **quiero** calificar de 1 a 5 a quien devuelve, con una sugerencia que explique sus cifras, y
ver, cambiar o borrar las calificaciones de cada cuenta **para** que el puntaje refleje lo que yo juzgo y no una fórmula.

- Origen: revisión del autor del 15 de diciembre (F11, F12, F27) · Spec [`cuentas.md`](../specs/cuentas.md) · PRD regla 32 ·
  **Estado:** hecha en la demo

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | una reserva en curso | registro su devolución | elijo la calificación; la sugerencia muestra retraso, faltantes, daños y el promedio |
| 2 | una cuenta con calificaciones | la abro | veo cada una con quién, cuándo, qué reserva y la nota; el puntaje es su promedio |
| 3 | una calificación | la cambio o la borro | el promedio se recalcula y puedo deshacerlo |
| 4 | una cuenta bloqueada o suspendida | la abro | veo quién lo hizo, cuándo y por qué |
| 5 | los ajustes avanzados del panel | toco «Cambiar» | me dice que llega en la versión completa |

## H5.8 · Reportes de cualquier periodo

**Como** administrador, **quiero** ver quién más rentó, qué más salió, qué volvió tarde, qué se dañó y qué faltó en
un periodo que yo elija **para** analizar la rotación y decidir compras (pedido de la reunión del 15 de diciembre).

- Alcance D31 · Spec [`reportes.md`](../specs/reportes.md) · **Estado:** hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | abro «Reportes» | elijo un periodo de la USFQ, los últimos 7, 14 o 30 días, un intervalo propio o todo | las cifras y las cinco tablas cuentan solo las reservas aprobadas cuyo retiro cae en ese periodo |
| 2 | un intervalo propio | pongo «hasta» antes de «desde» | se entiende al revés y el encabezado lo muestra ordenado |
| 3 | una tabla con filas | pulso Excel, CSV o PDF | se descarga con todas las filas, no solo las 10 que se ven |
| 4 | una unidad volvió dañada | miro «Qué se dañó» | veo la unidad, su artículo, si fue daño o mantenimiento y la reserva |
