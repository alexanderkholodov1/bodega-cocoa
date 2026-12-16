# PRD · Bodega COCOA

- **Versión:** 1.3 · 16 de diciembre de 2026: la producción con cuentas reales (D34, D35). v1.2 del 15 de diciembre, para la entrega final: alcance priorizado con su estado (§3), catálogo
  completo del curso y decisiones del autor (§6). v1.1 del 2 de diciembre, con las decisiones de la presentación del
  prototipo; v1.0 aprobada el 25 de noviembre
- **Autor:** Alexander Kholodov
- **Equipo:** proyecto individual
- **Cliente:** Bodega COCOA (Colegio de Comunicación y Artes Contemporáneas, USFQ): Santiago, que administra la bodega,
  y su jefe Luis Daniel, que revisan, prueban y aprueban
- **Fuentes y cómo se citan:**
  - **A**: mis apuntes de la visita del cliente en clase, el 11 de noviembre de 2026. Pesan más que los resúmenes: si
    se contradicen, gana A.
  - **R1 a R5**: los cinco resúmenes automáticos de la entrevista por Zoom.
  - **I**: el inventario que entregó el cliente (activos únicos, ítems por cantidad, kits y catálogo de fotos).
  - **S1, S2…**: supuestos declarados en la sección 7, con la pregunta que los confirma.
  - **V**: lo que dijo el cliente en la presentación del prototipo, el 2 de diciembre de 2026 (`docs/visitas/2026-12-02.md`).
  - **C**: el catálogo que entregó el profesor, con las tablas de la base del cliente: el demo del 2 de diciembre de
    2026 (30 productos, 100 unidades, 10 lotes por cantidad y 5 kits) y el **completo del 14 de diciembre** (508
    productos, 965 unidades con serie, 179 lotes por cantidad, 81 kits y 246 fotos), que es el que usa la aplicación.
  - **Propuesta**: una decisión que el cliente dejó abierta y que este proyecto propone; también está en la sección 7.
  - **Autor**: una decisión técnica o de entrega que tomé yo, fechada en §6; nunca cambia lo que pidió el cliente.

## 1. Problema y objetivo

La bodega COCOA presta equipos de cine, periodismo, comunicación, fotografía, audio y realidad virtual, y espacios como
el estudio de TV y los laboratorios. Hoy usa EZRentOut, que cuesta unos 3.000 dólares al año (R1) y falla justo en lo
esencial:

- **El carrito se borra**, así que no se puede reservar más de un artículo a la vez (R1–R5, A).
- **Dos personas pueden ver la misma última unidad como disponible** (A).
- **Los modelos iguales aparecen repetidos:** hay 10 artículos sueltos de Oculus en vez de uno (A).
- **Entrar y recuperar la contraseña cuesta**, y no llega ninguna confirmación (R1, R4).
- **Una cuenta compartida oculta quién reservó** (A).

El resultado: Santiago atiende a mano hasta 10 estudiantes por hora (R1, R3), refresca la página para ver lo que llega
(A) y controla en papel qué unidad física entregó.

**Objetivo:** que el estudiante o el profesor reserve solo, en pocos pasos y desde el celular, varios artículos en una
sola reserva, con la certeza de que lo que ve disponible lo está. Y que el administrador apruebe, entregue la unidad
correcta y reciba lo devuelto desde una sola pantalla que se actualiza sola. El indicador del cliente es que nadie
necesite su ayuda para completar una reserva (R4, R5).

## 2. Usuarios

| Perfil | Quién es | Qué necesita hacer |
| --- | --- | --- |
| Estudiante | Estudiante de COCOA con cuenta creada por la bodega; reserva sobre todo desde el celular, muchas veces entre clases | Encontrar lo que necesita, ver si está libre, reservar varios artículos juntos, saber a qué hora retirar y devolver, y ver lo que tiene pendiente |
| Profesor | Docente de COCOA; reserva para clases, tesis o producciones | Lo mismo que el estudiante, más los espacios que solo pueden reservar profesores (A) |
| Administrador | Personal de la bodega: Santiago y Luis Daniel; debe haber al menos dos (A) | Aprobar, rechazar y modificar reservas; entregar y recibir por código; llevar el inventario; crear cuentas; bloquear usuarios; ver el día de un vistazo |

El guardia revisa el comprobante impreso a la salida (A), pero no usa el sistema en esta versión.

## 3. Alcance del MVP

1. **Iniciar sesión** con el correo institucional y una contraseña, y recuperarla por correo sin ayuda (R1–R5).
2. **Crear y dar de baja cuentas** (solo el administrador), con su perfil: estudiante, profesor o administrador (A, R1).
3. **Ver el catálogo** de equipos, kits y espacios por categoría y con buscador, con fotos y disponibilidad. Los modelos
   iguales aparecen como un solo artículo con las unidades que quedan (A, I).
4. **Ver la ficha de un artículo**, con sus fotos, lo que incluye y un calendario de disponibilidad (A, R1).
5. **Armar una reserva con varios artículos** y cantidades, con fecha y hora de retiro y de devolución, el motivo y una
   nota (A).
6. **Enviar la reserva**, que queda en revisión y aparta las unidades mientras se decide (A, propuesta).
7. **Ver mis reservas:** en revisión, aprobadas, en curso con el tiempo restante e historial. Cancelar hasta una hora
   antes del retiro (A).
8. **Revisar las solicitudes** (administrador): aprobar, rechazar con un motivo o modificar cualquier parte de la
   reserva, incluido su contenido (A, R1).
9. **Generar el comprobante** al aprobar la reserva, listo para imprimir, sellar y firmar (A).
10. **Registrar el retiro** comprobando el código de cada unidad entregada, y **registrar la devolución** revisando
    los accesorios y el estado de cada unidad (A).
11. **Ver el panel del día** (administrador): retiros y devoluciones de hoy con su hora, solicitudes por revisar y
    reservas vencidas, actualizado sin recargar (A).
12. **Gestionar el inventario:** crear y editar artículos, sus unidades con código, los kits y sus accesorios, y el
    horario de retiro y devolución de cada uno. Marcar una unidad en mantenimiento o dañada (A, R1, I).
13. **Controlar a los usuarios:** bloquear, suspender y reactivar; ver el puntaje y las incidencias de cada uno, y
    escribirle por WhatsApp con un toque (A).
14. **Enviar avisos por correo** en cada paso de la reserva (sección 4, reglas 26 a 29) (A, R1–R5).
15. **Exportar a Excel** las reservas de un rango de fechas (R2, R4, R5).
16. **Cargar el inventario inicial** desde los archivos de Excel de la bodega, con hasta dos fotos por artículo (R1–R5, I).
17. **Agregar al catálogo artículos que no están** (administrador): un artículo, kit o espacio nuevo, con sus unidades,
    sin depender de la carga inicial (V).
18. **Ver cuánto tiempo lleva cada persona en el sistema** y recibir una **sugerencia de egreso** cuando ya debería
    haberse graduado; el administrador decide si la cuenta sigue, se archiva o se da de baja (V).

### Priorización y estado para la entrega final

**Debe:** el flujo principal (buscar, reservar, aprobar o rechazar, retirar y devolver) y lo que el cliente pidió o
aprobó el 2 de diciembre (D23, D26); sin ello la bodega no puede dejar EZRentOut. **Debería:** lo que el cliente pidió y
mejora el uso diario, pero cuya falta no detiene una reserva. El estado detallado de cada historia está en
`docs/backlog/` y lo pendiente, con su motivo, en `docs/deuda-tecnica.md`.

| § | Funcionalidad | Prioridad | Estado al 15 de diciembre |
| --- | --- | --- | --- |
| 3.1 | Iniciar sesión y recuperar la contraseña | Debe | Hecha y probada en el proyecto real; apagada en la demo hasta que el cliente apruebe (D-15) |
| 3.2 | Crear y dar de baja cuentas | Debe | Hecha en la demo; con cuentas reales, alta desde «Cuentas» |
| 3.3 | Catálogo | Debe | Hecha, con el catálogo completo (C) |
| 3.4 | Ficha con calendario | Debería | Hecha |
| 3.5 | Armar una reserva con varios artículos | Debe | Hecha |
| 3.6 | Enviar la reserva y apartar las unidades | Debe | Hecha; con cuentas reales, en una transacción de Firestore (falta validarlo en las reglas, D-19) |
| 3.7 | Mis reservas y cancelar | Debe | Hecha |
| 3.8 | Revisar, aprobar, rechazar y modificar | Debe | Hecha, incluida la reserva entera (regla 19) |
| 3.9 | Comprobante | Debe | Hecha |
| 3.10 | Retiro por código y devolución con accesorios | Debe | Hecha |
| 3.11 | Panel del día sin recargar | Debe | Hecha; en la demo, entre pestañas del mismo navegador |
| 3.12 | Inventario, mantenimiento y dañada | Debe | Hecha en la demo; con cuentas reales se guarda en Firestore |
| 3.13 | Bloquear, suspender, puntaje, WhatsApp | Debe | Hecha; el WhatsApp lleva el número con cuentas reales (D-12) |
| 3.14 | Avisos por correo | Debería | Redactados y su servidor probado; no se envían hasta encender las cuentas reales (D-21) |
| 3.15 | Exportar a Excel | Debería | Hecha: cada tabla, filtrada por fechas o completa, en Excel, CSV o PDF |
| 3.16 | Cargar el inventario inicial | Debería | Parcial: el catálogo completo se carga con un script, no desde el panel (D-13) |
| 3.17 | Agregar artículos nuevos | Debe | Hecha en la demo |
| 3.18 | Tiempo en el sistema y sugerencia de egreso | Debería | Hecha en la demo |

## 4. Reglas de negocio

### Cuentas y acceso

| # | Regla | Fuente |
| --- | --- | --- |
| 1 | No hay registro abierto: solo un administrador crea cuentas, y solo con correo institucional de la USFQ. | A, R1–R5 |
| 2 | Cada cuenta tiene un perfil: estudiante, profesor o administrador. Siempre hay al menos dos administradores activos; el sistema no deja desactivar al penúltimo. | A |
| 3 | Cada cuenta registra un número de WhatsApp, obligatorio para estudiantes y profesores. | A |
| 4 | Una cuenta dada de baja no puede entrar, pero su historial se conserva. | R1, S1 |

### Artículos y disponibilidad

| # | Regla | Fuente |
| --- | --- | --- |
| 5 | Hay tres tipos de artículo: **equipo con unidades** (cada unidad tiene su código; por ejemplo, 17 Oculus Quest 2 son un artículo con 17 unidades), **ítem por cantidad** (cables, apple box: se reserva una cantidad, sin códigos) y **kit** (un conjunto fijo con su lista de accesorios). | A, I |
| 6 | Un **espacio** es un artículo con un solo cupo por franja horaria. Cada espacio dice quién puede reservarlo: estudiantes, profesores o ambos; el administrador lo configura (el H104 es solo para profesores). | A, D29 |
| 7 | Un laboratorio se reserva junto con la computadora exacta que se va a usar; no se reserva el laboratorio sin elegirla. Un estudiante reserva una sola computadora por espacio (el administrador puede cambiar ese tope en cada espacio); un profesor elige varias o el espacio completo. | A, D28 |
| 8 | Una unidad en estado **en mantenimiento** o **dañada** no se puede reservar. Mantenimiento se quita a mano; dañada saca la unidad del catálogo. | A |
| 9 | Si una unidad pasa a mantenimiento o dañada y tenía reservas futuras, el sistema avisa al administrador para reasignarlas. | S2 |
| 10 | La disponibilidad que ve el usuario descuenta las unidades de las reservas en revisión, aprobadas y en curso. Dos personas nunca pueden quedarse con la misma última unidad. | A, propuesta |

### Fechas y horarios

| # | Regla | Fuente |
| --- | --- | --- |
| 11 | Se puede hacer una reserva a cualquier hora del día. | A |
| 12 | El retiro y la devolución ocurren dentro del horario de la bodega, de 08:30 a 17:20, de lunes a viernes. Cada artículo puede tener un horario propio; las computadoras de los laboratorios se pueden devolver a cualquier hora. | A, R3, S3 |
| 13 | El usuario elige la fecha y la hora exactas de retiro y de devolución. Las horas se muestran siempre en formato de 24 horas, para evitar la confusión entre AM y PM. | A, R1 |
| 14 | **Anticipación:** el retiro puede programarse desde 2 horas después de enviar la reserva y hasta 30 días después. | Propuesta |
| 15 | **Duración:** la define el usuario con el motivo de su reserva, como máximo hasta el último día del semestre en curso. El administrador la acepta o la modifica al aprobar. | A |

### El recorrido de una reserva

| # | Regla | Fuente |
| --- | --- | --- |
| 16 | Una reserva reúne varios artículos y cantidades. Lleva un **motivo** opcional (para qué se usa) y una **nota** opcional (por ejemplo, quién retira o para qué producción). | A, D27 |
| 17 | Al enviarla queda **en revisión**. El usuario ve en pantalla que fue recibida y que debe ser aprobada; todavía no recibe un correo de confirmación. | A |
| 18 | Una reserva en revisión que llega a su hora de retiro sin respuesta se cancela sola y libera sus unidades. | Propuesta |
| 19 | El administrador puede aprobar, rechazar o modificar cualquier parte de la reserva (artículos, cantidades, unidades, fechas). Rechazar exige un motivo, que el usuario recibe. Si la modifica, el usuario recibe el cambio en el aviso. | A, R1 |
| 20 | Al aprobarse, el sistema asigna a cada artículo sus unidades exactas por código y genera el **comprobante**: número de reserva, usuario, artículos con sus códigos, fechas y horas, y espacios para el sello de la bodega y la firma del usuario. | A |
| 21 | El usuario puede cancelar su reserva en revisión o aprobada hasta una hora antes del retiro. Después, solo un administrador puede cancelarla. | A |
| 22 | **Retiro:** el administrador confirma el código de cada unidad entregada. Si un código no coincide con el asignado, el sistema lo advierte antes de entregar. El usuario firma el comprobante en persona y la reserva pasa a **en curso**. | A |
| 23 | Si el usuario no retira dentro de los 30 minutos siguientes a la hora de retiro, la reserva pasa a **no retirada** y libera sus unidades. | S4 |
| 24 | **Devolución:** el administrador revisa cada unidad y cada accesorio del kit. La reserva pasa a **devuelta**; si falta algo o llega dañado, queda registrado como incidencia. | A |
| 25 | **Tolerancia:** si la devolución no se registra dentro de los 15 minutos siguientes a la hora acordada, la reserva pasa a **vencida**. El administrador puede ajustar la tolerancia hasta 30 minutos. Bloquear la cuenta al vencer es un **ajuste avanzado** de la bodega, encendido por omisión (decisión del autor del 15 de diciembre); la demostración muestra los valores y cambiarlos llega en la versión completa. | A |

**Estados de una reserva:** en revisión → aprobada → en curso → devuelta. Rechazada, cancelada y no retirada son
finales. Una reserva **vencida** sigue esperando la devolución y pasa a devuelta cuando se registra.

### Avisos

| # | Regla | Fuente |
| --- | --- | --- |
| 26 | Los administradores reciben un correo por cada reserva nueva, y la ven aparecer en el panel sin recargar. | A, R1–R5 |
| 27 | El usuario recibe un correo cuando su reserva se aprueba (con el comprobante), se rechaza (con el motivo) o se modifica. | A, R1 |
| 28 | El usuario recibe un recordatorio el día anterior al retiro y otro 2 horas antes del fin del plazo de devolución. | A, S5 |
| 29 | Cuando una reserva pasa a vencida, el usuario y los administradores reciben un correo. | A, S5 |

### Control de usuarios

| # | Regla | Fuente |
| --- | --- | --- |
| 30 | Un usuario con una reserva vencida queda **bloqueado**: no puede hacer reservas nuevas hasta que devuelva. El bloqueo se quita solo al registrar la devolución. | A |
| 31 | El administrador puede **suspender** a un usuario por devolver algo dañado o por otro motivo que anota; la suspensión dura hasta que un administrador la quite. | A |
| 32 | Cada usuario tiene un **puntaje de 1 a 5**, visible solo para los administradores: el **promedio de sus calificaciones**. Cada calificación la pone a mano un administrador, al registrar una devolución (con una sugerencia que muestra sus cifras: retraso, faltantes, daños y el promedio de la persona) o desde la cuenta; guarda quién, cuándo, qué reserva y una nota privada, y se puede cambiar o borrar, con «Deshacer». Sin calificaciones, el puntaje es 5. Las incidencias quedan anotadas para decidir, sin cambiar el puntaje solas. *Decisión del autor del 15 de diciembre de 2026: reemplaza la fórmula fija (−0,5, −1, −1,5 y +0,1).* | A, S6, revisión del autor del 15 dic |
| 33 | El administrador agrega en cualquier momento un artículo, kit o espacio que no está en el catálogo, con sus unidades y sus códigos. Queda disponible para reservar en cuanto lo guarda. | V |
| 34 | Cada cuenta guarda su fecha de ingreso y su semestre de ingreso. El sistema calcula cuánto tiempo lleva y, cuando un estudiante pasa de 8 semestres (4 años), muestra al administrador una **sugerencia de egreso** con su razón. La sugerencia es solo un consejo: nunca da de baja, archiva ni bloquea a nadie por sí sola. | V |
| 35 | Dar de baja o archivar una cuenta es siempre una acción del administrador, que se puede deshacer. Archivar conserva el historial (regla 4). Un estudiante que se demora más semestres sigue activo mientras el administrador no decida otra cosa. | V |

## 5. Fuera de alcance

| Lo que se mencionó | Por qué no entra |
| --- | --- |
| Chatbot en la página o bot de WhatsApp para preguntas | El cliente lo planteó como opcional y separado de la plataforma (A, R4, R5) |
| Envío automático del comprobante al equipo de seguridad, sin papel | El cliente lo dejó para después del prototipo de diciembre (A); por ahora el comprobante se imprime |
| Mensajes con el usuario dentro del sistema | El cliente pidió el número de WhatsApp para escribir fuera del sistema (A); la plataforma solo ofrece el enlace |
| La interfaz en inglés | El cliente la pidió como opcional (A). En el MVP todo está en español, con los textos reunidos en un solo lugar para traducirlos después |
| Cobro por el préstamo | Nadie lo mencionó; aunque 13 equipos tienen una tarifa diaria en el inventario (I), no se cobra nada en el MVP (S7) |

## 6. Decisiones del cliente

D1 a D20 son de la visita del cliente en clase, el 11 de noviembre de 2026 (A). D21 a D26 son de la presentación del
prototipo, el 2 de diciembre de 2026 (V). D27 a D33 son de la segunda reunión con el cliente, el 15 de diciembre de 2026.

| # | Fecha | Decisión | Cambió o confirmó |
| --- | --- | --- | --- |
| D1 | 11 nov 2026 | Una sola reserva para varios artículos a la vez | Confirma el problema central de R1–R5 |
| D2 | 11 nov 2026 | Hay varios tipos de usuario, no solo estudiantes; algunos espacios son solo para profesores | Cambia R1–R5, que hablaban de estudiante y administrador |
| D3 | 11 nov 2026 | Las cuentas se crean a mano; no hay registro abierto | Confirma R1–R5 |
| D4 | 11 nov 2026 | Se reserva a cualquier hora, pero el retiro y la devolución van de 08:30 a 17:20 según el artículo; las computadoras de laboratorio se devuelven a cualquier hora | Precisa R3–R5, que hablaban de *usar* algunos equipos hasta la madrugada |
| D5 | 11 nov 2026 | Entre 15 y 30 minutos de espera después de la hora de devolución; después se considera no devuelto | Nuevo |
| D6 | 11 nov 2026 | Duración máxima de un semestre, según el caso y el motivo | Nuevo |
| D7 | 11 nov 2026 | Se cancela hasta una hora antes | Nuevo |
| D8 | 11 nov 2026 | Los modelos iguales se agrupan en un artículo, pero cada unidad se maneja por código para entregar la correcta | Nuevo |
| D9 | 11 nov 2026 | Bloquear al usuario hasta que devuelva, y poder suspenderlo si devuelve algo dañado | Nuevo |
| D10 | 11 nov 2026 | Mantenimiento (se quita a mano) y dañado (saca el artículo del sistema) | Nuevo |
| D11 | 11 nov 2026 | El laboratorio se reserva con la computadora exacta; hay 7 espacios reservables | Nuevo |
| D12 | 11 nov 2026 | La orden queda en proceso hasta su aprobación; el correo y el comprobante llegan al aprobarse | Precisa R1, que decía que el estudiante recibe un correo al aprobar o rechazar |
| D13 | 11 nov 2026 | El comprobante se genera en la página, se imprime, se sella y el guardia lo revisa | Nuevo |
| D14 | 11 nov 2026 | Puntaje de «5 estrellas», visible para el administrador | Nuevo |
| D15 | 11 nov 2026 | El administrador puede modificar cualquier reserva, incluido su contenido | Nuevo |
| D16 | 11 nov 2026 | Al menos dos administradores | Precisa R4 y R5 |
| D17 | 11 nov 2026 | Colores de la USFQ y diseño de COCOA | Nuevo |
| D18 | 11 nov 2026 | Español por defecto, inglés opcional | Nuevo |
| D19 | 11 nov 2026 | El chatbot o bot de WhatsApp es opcional | Confirma R4 y R5 |
| D20 | 11 nov 2026 | Registro de los accesorios de cada kit, como pilas y cables HDMI, bajo control del administrador | Nuevo |
| D21 | 2 dic 2026 | El cliente aprobó el prototipo: catálogo, reserva con varios artículos, disponibilidad real, mis reservas, panel del día, aprobación con comprobante y retiro por código | Confirma §3.3 a §3.11 |
| D22 | 2 dic 2026 | Se elige la identidad USFQ (Bodega COCOA) y debe aplicarse a todo, también a las piezas que aún no existen (tarjetas, estrellas y demás). La USFQ entregará su manual de identidad actualizado | Cambia el sistema de diseño de la v1.0 («En registro») |
| D23 | 2 dic 2026 | El administrador debe poder agregar artículos que no están en el catálogo | Precisa §3.12; nueva regla 33 |
| D24 | 2 dic 2026 | Cada semestre entran unos 45 usuarios nuevos, que permanecen unos 4 años (unas 360 cuentas activas) | Nuevo; dimensiona el sistema |
| D25 | 2 dic 2026 | Hay que ver cuánto tiempo lleva cada persona; al graduarse sale del sistema, pero como muchos se demoran más semestres, la automatización solo aconseja: la decisión es siempre del administrador | Nuevo; reglas 34 y 35 |
| D26 | 2 dic 2026 | Aprobó también lo explicado de palabra y aún no implementado en el panel del administrador: inventario, unidades en mantenimiento, cuentas, bloqueos y puntaje | Confirma §3.2, §3.12 y §3.13 |
| D27 | 15 dic 2026 | El motivo de la reserva es opcional | Cambia la regla 16 |
| D28 | 15 dic 2026 | El estudiante reserva una sola computadora por espacio; solo los profesores eligen varias o el espacio completo | Precisa la regla 7 |
| D29 | 15 dic 2026 | Hay espacios solo para profesores, como el H104, y el administrador decide cuáles | Precisa la regla 6 |
| D30 | 15 dic 2026 | En el calendario, los retiros, las devoluciones, lo que espera aprobación y lo vencido tienen cada uno su color; fuera del calendario rige el manual de marca | Pedido del cliente |
| D31 | 15 dic 2026 | Los periodos son los de la USFQ: primer semestre (agosto a diciembre), segundo semestre (enero a mayo) y verano | Calendario académico oficial de la USFQ |
| D32 | 15 dic 2026 | «Por revisar» pasa a llamarse «Por aprobar», y una reserva se edita solo con «Guardar cambios», que avisa a la persona | Pedido del cliente |
| D33 | 15 dic 2026 | Lo que no entra en esta versión aparece completo con un candado rojo, que invita a seguir trabajando con el autor; nunca «no funciona» ni «en construcción» | Decisión del autor |
| D34 | 16 dic 2026 | La producción (`bodega-cocoa.web.app`) se publica con cuentas reales, sin cuentas demo ni datos de ejemplo; la demostración sigue a la vez en el enlace temporal | Decisión del autor |
| D35 | 16 dic 2026 | Los correos de cuenta (confirmar el correo, recuperar la contraseña) quedan con candado: Outlook de la USFQ filtra los de Firebase. La bodega da de alta con una contraseña inicial que entrega en mano | Decisión del autor |

### Decisiones del autor

Decisiones técnicas o de entrega, tomadas por mí; no cambian lo que pidió el cliente.

| # | Fecha | Decisión | Por qué |
| --- | --- | --- | --- |
| A1 | 2 dic 2026 | Firebase en el proyecto `bodega-cocoa` es la plataforma (§9) | No detener el desarrollo; el modelo copia las tablas del curso para poder pasar a Supabase |
| A2 | 12 dic 2026 | El cliente ve primero la demo con cuentas de un clic; las cuentas reales se encienden con su aprobación y su correo | Que el cliente apruebe antes de usar su correo y sus datos reales |
| A3 | 13 dic 2026 | Plan gratuito (Spark), sin Blaze y sin pedir nada a TI de la USFQ: los avisos los envía un servidor de Apps Script | Costo cero (S14) y ninguna dependencia de terceros para operar |
| A4 | 13 dic 2026 | El panel del administrador es una herramienta de todos los días: cada cifra enlaza a su detalle, tablas que escalan, exportar donde se trabaja (H5.7) | El administrador vive en el panel; la lista del avance 3 no escalaba |
| A5 | 13 dic 2026 | Excel, PDF e imágenes se generan con código propio, sin librerías de terceros | Sin dependencias que mantener ni que carguen de otro sitio |
| A6 | 15 dic 2026 | El portal usa el catálogo completo (C) y, si Firebase falla, muestra el error en vez de artículos inventados | El curso pide datos reales, sin datos inventados |

## 7. Supuestos y preguntas abiertas

| # | Pregunta abierta | Supuesto mientras tanto |
| --- | --- | --- |
| S1 | ¿Qué pasa con las reservas futuras de alguien que se da de baja? | Se cancelan y se avisa a los administradores |
| S2 | ¿Qué se hace con las reservas de una unidad que pasa a mantenimiento? | El sistema avisa y el administrador reasigna otra unidad o cancela |
| S3 | ¿La bodega atiende retiros y devoluciones los sábados o en feriados? | No: solo de lunes a viernes laborables |
| S4 | ¿Cuánto se espera a quien no llega a retirar? | 30 minutos, igual que el máximo de tolerancia de la devolución |
| S5 | ¿Qué avisos quiere recibir el cliente además de los de aprobación? Los apuntes dicen «inicios de reserva, finalización del plazo y más» | Recordatorio el día antes del retiro, 2 horas antes del fin del plazo y al vencer |
| S6 | ¿Cómo se calcula el puntaje de 5 estrellas? | Es el promedio de las calificaciones que pone a mano el administrador (regla 32, desde el 15 de diciembre) |
| S7 | ¿Se cobra por algún préstamo? | No; la tarifa diaria del inventario no se usa |
| S8 | ¿Con cuánta anticipación se puede reservar? El cliente no respondió | Propuesta de la regla 14: desde 2 horas y hasta 30 días antes del retiro. Las 2 horas dan tiempo de aprobar y preparar; 30 días permiten planificar una producción sin bloquear equipo meses antes |
| S9 | ¿Una reserva en revisión aparta las unidades? | Sí (regla 10): es la única forma de que dos personas no vean disponible la misma última unidad |
| S10 | ¿Con qué criterio aprueba o rechaza el administrador? | Lo decide él caso por caso; el sistema le muestra el motivo, el puntaje y las incidencias del usuario |
| S11 | ¿Se puede entrar con la cuenta Microsoft de la USFQ? El cliente dijo que depende de si es técnicamente posible | Correo institucional y contraseña en el MVP; la cuenta Microsoft se evalúa con TI de la USFQ |
| S12 | ¿Cuáles son los 7 espacios? El inventario muestra 5: Estudio de TV, Estudio Podcast, H104, Laboratorio MS-204 y Sala de sonido | Se cargan esos 5 y el administrador agrega los demás |
| S13 | ¿Hay otros perfiles además de estudiante, profesor y administrador? | No |
| S14 | ¿Cuánto puede costar mantener la plataforma al mes? R1, R3, R4 y R5 dicen 150 dólares; R2 dice 1,50; los apuntes, «un presupuesto básico» | Servicios gratuitos o de bajo costo, por debajo de lo que hoy cuesta EZRentOut |
| S15 | ¿Qué reportes necesita el cliente? R2, R4 y R5 hablan de reportes en Excel; los apuntes no los mencionan | Una exportación a Excel de las reservas por rango de fechas |

## 8. Épicas del MVP

| Épica | Qué cubre | Alcance |
| --- | --- | --- |
| E1 · Cuentas y acceso | Inicio de sesión, recuperación de contraseña, perfiles y creación de cuentas | §3.1, §3.2 |
| E2 · Catálogo y reserva | Catálogo, ficha con calendario, reserva con varios artículos, mis reservas y cancelación | §3.3 a §3.7 |
| E3 · Aprobación, retiro y devolución | Revisión de solicitudes, comprobante, retiro por código y devolución con revisión de accesorios | §3.8 a §3.10 |
| E4 · Inventario | Artículos, unidades, kits, espacios, horarios, mantenimiento, carga inicial y artículos nuevos | §3.12, §3.16, §3.17 |
| E5 · Seguimiento y control | Panel del día en vivo, avisos por correo, puntaje, bloqueos, exportación y tiempo de cada cuenta | §3.11, §3.13 a §3.15, §3.18 |

## 9. Criterios de éxito y restricciones

**Criterios de éxito:**

- Un estudiante arma y envía desde el celular una reserva de tres artículos en menos de 3 minutos y sin ayuda.
- Ninguna unidad queda reservada dos veces para el mismo horario, aunque dos personas reserven al mismo tiempo.
- En cada retiro de prueba, el sistema detecta una unidad entregada con un código distinto del asignado.
- El administrador ve una reserva nueva en su panel sin recargar la página.
- Santiago y Luis Daniel completan el recorrido entero, de la reserva a la devolución, sin ayuda.

**Restricciones:**

- Avance funcional para el cliente el 2 de diciembre de 2026; presentación final a Santiago y Luis Daniel, que eligen
  la plataforma que se publicará (R5).
- Desarrollo de una sola persona, apoyada por IA.
- El inventario inicial viene de los archivos de Excel de la bodega: 954 equipos con código, 180 ítems por cantidad y
  80 kits (I). El catálogo completo del curso (C), con las mismas fuentes, trae 965 unidades, 179 lotes y 81 kits. Las fotos están en EZRentOut y deben descargarse antes de que se cierre esa cuenta.
- Costo de operación bajo (S14).
- **Plataforma técnica (decisión del autor, 2 de diciembre de 2026):** Firebase (Authentication, Firestore y
  Hosting en el proyecto `bodega-cocoa`; Storage pide el plan Blaze, así que las fotos se publican junto al sitio) es la plataforma predeterminada, para no detener el desarrollo. El catálogo
  demo del curso llega armado para Supabase; el modelo de datos copia sus tablas y nombres (`products`, `assets`,
  `stock_items`, `kits`, `kit_items`, `categories`, `product_images`), de modo que pasar a Supabase sea cambiar el
  adaptador y no el modelo, si el profesor lo pide y una vez creado el proyecto. Lo que está en avance se publica en una
  URL temporal de vista previa (la demostración); el dominio oficial `bodega-cocoa.web.app` es la producción, publicada el
  16 de diciembre (D34).
- **El catálogo del curso (C)** trae datos reales de la bodega: números de serie, precios y fechas de compra. Nunca
  entra al repositorio público y los precios, fechas de compra y proveedores no se cargan donde los lea un estudiante.

## Uso de IA

**Entrega final (16 de diciembre):** Webber (Claude, en Claude Code) construyó el panel del administrador, el
inventario, las cuentas, la edición de reservas, la ficha con calendario, los avisos y su servidor de Apps Script, y
cargó el catálogo completo; escribió cada historia y su spec antes del código, probó las reglas de Firestore y el
servidor de avisos con pruebas automáticas y recorrió las pantallas en el navegador. Yo decidí lo que está en §6
(«Decisiones del autor»), revisé cada pantalla como herramienta de uso diario y pedí las correcciones.

**Avance 3 (2 de diciembre):** Webber construyó el prototipo desde este PRD y el DESIGN.md: escribió las historias y las
specs de `docs/`, implementó cada pantalla, la recorrió en el navegador con capturas en claro, oscuro y celular, y
midió el contraste de cada texto. Yo revisé cada pantalla, pedí las correcciones de diseño y presenté al cliente.

**Avance 2:**

Usé a Webber, un agente de diseño y desarrollo web sobre Claude (Opus 5.5, en Claude Code). Leyó todas las fuentes
(mis apuntes, los cinco resúmenes y el inventario) y las ordenó en un solo lugar. Encontró las contradicciones de la
sección 7, contó el inventario por tipo y redactó este documento citando la fuente de cada regla. Las decisiones son
mías: revisé cada regla contra mis apuntes y elegí las propuestas de las reglas 14 y 18.
