# E2 · Catálogo y reserva

## H2.1 · Encontrar un equipo y ver si está libre

**Como** estudiante, **quiero** buscar por nombre o categoría y ver cuántas unidades quedan para mis fechas **para**
saber al instante si puedo reservarlo.

- Alcance §3.3 · Reglas 5, 6, 10 · Spec [`catalogo.md`](../specs/catalogo.md) · **Estado:** hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | el catálogo abierto | escribo «micrófono» en el buscador | solo veo los artículos cuyo nombre o área (Cine, Audio…) lo contienen |
| 2 | el catálogo abierto | elijo la categoría «Audio» | solo veo los artículos de audio |
| 3 | 17 Meta Quest 2, uno en mantenimiento y uno dañado | miro su tarjeta | veo un solo artículo con «15 de 17 libres» (menos las apartadas en mis fechas) |
| 4 | cambio la fecha de retiro o de devolución | suelto el control | la disponibilidad de todas las tarjetas se recalcula al instante |
| 5 | soy profesor y busco un estudio | abro la pestaña «Espacios» | veo solo los espacios, con los de profesores marcados |
| 6 | el catálogo de la bodega, con más de 500 artículos | lo abro | veo 24, las categorías con cuántos tiene cada una, y «Ver 24 más» |
| 7 | una búsqueda y una categoría sin resultados | miro la lista | dice qué filtré y me ofrece ver todo |
| 8 | un artículo sin foto | miro su tarjeta | veo el dibujo de lo que es (cámara, luz, cable…), no un recuadro vacío |

## H2.2 · Reservar varios artículos en una sola reserva

**Como** estudiante, **quiero** añadir varios equipos y espacios con sus cantidades a una sola reserva **para** no
hacer una reserva por cada cosa.

- Alcance §3.5 · Reglas 7, 16 · Spec [`reserva.md`](../specs/reserva.md) · **Estado:** hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | un artículo con unidades libres | pulso «Añadir a mi reserva» | aparece en «Mi reserva» con cantidad 1 y la tarjeta muestra − / + |
| 2 | un artículo en mi reserva | pulso + hasta las unidades libres | el + se desactiva al llegar al máximo libre |
| 3 | el Laboratorio MS-204 en mi reserva | elijo computadoras | veo cuáles elegí; las ocupadas no se pueden elegir |
| 4 | soy estudiante | miro el Estudio de TV | dice «Solo profesores» y que se lo pida a mi profesor, sin botón para añadirlo |

## H2.3 · Enviar la reserva con fechas válidas

**Como** estudiante, **quiero** que el sistema me diga antes de enviar si algo no se puede **para** no enterarme cuando
la bodega la rechace.

- Alcance §3.5, §3.6 · Reglas 12 a 17 · Spec [`reserva.md`](../specs/reserva.md) · **Estado:** hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | un retiro a menos de 2 horas | pulso «Enviar reserva» | veo que el retiro debe ser al menos 2 horas después |
| 2 | un retiro o una devolución en sábado o domingo | pulso «Enviar reserva» | veo el horario de la bodega, de lunes a viernes de 08:30 a 17:20 |
| 3 | una devolución después del 18 de diciembre | pulso «Enviar reserva» | veo que el préstamo dura como máximo hasta el fin del semestre |
| 4 | el motivo vacío (es opcional desde el 15 de diciembre, D27) | pulso «Enviar reserva» | se envía igual |
| 5 | todo válido | pulso «Enviar reserva» | veo «Recibimos tu reserva BC-…», en revisión, y que me avisarán por correo al aprobarla |

## H2.4 · Nunca dos personas con la misma última unidad

**Como** estudiante, **quiero** saber si otra persona se llevó la última unidad antes de que yo enviara **para** elegir
otra fecha u otro equipo.

- Alcance §3.6 · Regla 10 · Spec [`reserva.md`](../specs/reserva.md) · **Estado:** hecha con cuentas reales (transacción de
  Firestore, reglas probadas con `npm run probar-reglas`; las reglas aún no cruzan lo apartado con las reservas, D-19); en la demo se comprueba en el navegador (D-15)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | tengo en mi reserva sin enviar la última unidad libre de un equipo | otra persona envía una reserva con ella para mis fechas | mi reserva marca que no quedan unidades y no me deja enviar |
| 2 | dos pestañas abiertas | envío una reserva en una | la otra muestra la disponibilidad nueva sin recargar |

## H2.5 · Ver mis reservas y cancelar a tiempo

**Como** estudiante, **quiero** ver mis reservas con lo que me falta y cancelar si ya no las necesito **para** liberar
el equipo.

- Alcance §3.7 · Regla 21 · Spec [`mis-reservas.md`](../specs/mis-reservas.md) · **Estado:** hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | tengo reservas | abro «Mis reservas» | las veo ordenadas: vencidas, en curso, aprobadas, en revisión y después el historial |
| 2 | una reserva en curso | la miro | veo a qué hora devuelvo, o cuántos minutos faltan si queda menos de una hora |
| 3 | una reserva aprobada a más de una hora del retiro | pulso «Cancelar» | pasa a cancelada y sus unidades quedan libres |
| 4 | falta menos de una hora para el retiro | la miro | no hay botón de cancelar; dice que se lo pida a la bodega |
| 5 | una reserva aprobada o en curso | pulso «Ver comprobante» | veo el comprobante listo para imprimir |

## H2.6 · Ver la ficha con el calendario de un artículo

**Como** estudiante, **quiero** ver las fotos, lo que incluye y un calendario de disponibilidad **para** elegir fechas
en las que esté libre.

- Alcance §3.4 · Spec [`ficha.md`](../specs/ficha.md) · **Estado:** hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | una tarjeta del catálogo | la abro | veo sus fotos, lo que incluye y un calendario con los días libres y ocupados |

## H2.7 · Reservar sobre el catálogo real de la bodega

**Como** estudiante, **quiero** ver en el catálogo los equipos reales de la bodega, con sus fotos y sus unidades, **para**
reservar lo que de verdad hay y no una lista de ejemplo.

- Alcance §3.3, §3.16 · Reglas 5, 6, 8 · Fuente C · Spec [`catalogo-del-curso.md`](../specs/catalogo-del-curso.md) ·
  **Estado:** hecha (con el catálogo completo del curso, desde el 15 de diciembre)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | el catálogo del curso cargado en Firestore | abro el portal | veo sus 30 productos, sus 3 kits y los espacios, con las categorías del catálogo, y una línea que dice de dónde salen |
| 2 | un producto con unidades con serie (`assets`) | miro su tarjeta | es un artículo por unidades: «7 de 8 libres» |
| 3 | un producto sin serie (`stock_items`) | miro su tarjeta | es un artículo por cantidad, con su cantidad total |
| 4 | dos filas «KIT GODOX foto estudio #1» y «#2» | miro los kits | veo un solo kit con 2 unidades y la cantidad de componentes |
| 5 | un producto sin foto | miro su tarjeta | dice «Foto de la bodega, pronto», sin imagen rota |
| 6 | una reserva aprobada | la bodega entrega | cada unidad asignada se identifica por su número de activo de EZRentOut y muestra su serie para comprobar |
| 7 | Firestore sin respuesta o vacío | abro el portal | funciona como siempre con el catálogo inventado de la demo |

## H2.8 · Reservar como estudiante, sin tropiezos

**Como** estudiante, **quiero** elegir las fechas en un calendario, cambiar cantidades y enviar sin bajar hasta el final
**para** armar mi reserva rápido y sin dudas. Sale de la reunión del 15 de diciembre de 2026
([`visitas/2026-12-15-reunion-2-con-el-cliente.md`](../visitas/2026-12-15-reunion-2-con-el-cliente.md)).

- Alcance §3.5 · Reglas 6, 7, 12, 16 · Decisiones D27 a D29 · Spec [`reserva.md`](../specs/reserva.md),
  [`catalogo.md`](../specs/catalogo.md) · **Estado:** hecha (falta en Mis reservas el QR y quitar «desde que la
  enviaste»: viven en `paginas.js`, de la vista de reservas)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | algo en mi reserva y el motivo vacío | pulso «Enviar reserva» | se envía; el motivo es opcional |
| 2 | algo que impide enviar | pulso «Enviar reserva» | veo el error junto a su campo y, resumido, junto al botón: nunca un envío que no hace nada |
| 3 | un artículo en «Mi reserva» | pulso + | sube la cantidad; al llegar a lo libre el + se desactiva y dice cuántas hay |
| 4 | un artículo con cantidad 1 en «Mi reserva» | pulso − | sale de mi reserva y el aviso ofrece «Deshacer», que lo devuelve |
| 5 | una reserva con varios artículos y el laboratorio, a 1463 × 746 o a 390 × 844 | recorro el catálogo | «Enviar reserva» sigue a la vista; a 1463 × 746 «Mi reserva» se queda quieta y su lista se recorre por dentro (revisión del autor del 16 de diciembre) |
| 6 | el catálogo abierto | pulso «Retiro y devolución» y toco dos días | quedan marcados como retiro y devolución, con los días entre ambos, y elijo las horas de 08:30 a 17:20 cada 10 minutos |
| 7 | el calendario de rango y algo en mi reserva | miro un día en que algo no está libre | lo marca y lo dice; un sábado o un día pasado no se puede elegir y dice por qué |
| 8 | el calendario de rango | uso las flechas, Inicio, Fin, RePág y AvPág, y Enter | elijo las fechas sin el mouse |
| 9 | soy estudiante y tengo el laboratorio en mi reserva | toco una computadora y después otra | queda elegida solo la última: una por estudiante |
| 10 | soy profesor y tengo el laboratorio en mi reserva | pulso «Todo el espacio» | quedan elegidas todas las computadoras libres |
| 11 | soy estudiante | miro el Sala de cine H104 | dice «Lo reservan los profesores», sin botón para añadirlo |
| 12 | envié mi reserva | miro «Recibimos tu reserva» | dice que queda por aprobar y que llega un correo al aprobarla, sin cuánto tiempo pasó, y muestra el QR para aprobar en persona con el candado rojo |
