# Observaciones del autor · 15 de diciembre de 2026

Alexander recorrió el portal desplegado (vista previa) como estudiante y como administrador, la víspera de la entrega
final. Repitió pedidos que ya había hecho (el 2 y el 13 de diciembre) y pidió que cada falla se entienda como una clase
de problema y se corrija en **toda** la página, no solo donde la señaló. Este archivo registra los criterios que salen de
sus observaciones, cada falla concreta, su causa y su estado.

## Criterios para toda la página

Cada criterio vale para todas las pantallas, de todas las cuentas, en todos los tamaños.

| # | Criterio | Cómo se comprueba |
| --- | --- | --- |
| C1 | **Lo elegido siempre se ve elegido.** Pestañas, filtros, cifras que filtran y vistas marcan cuál está activa. | Toda fila de opciones (`.mini-kpis`, `.seg2`, `.d-tabs`, menú, filtros) pinta la activa con `aria-current` o `aria-pressed`. |
| C2 | **Siempre se puede volver.** Toda página tiene «Volver», que regresa al lugar exacto de antes (con sus filtros), y si no hay un antes, a la página madre. | La cabecera de cada página lleva el botón; probado entrando por enlace directo y por navegación. |
| C3 | **Todo se interconecta.** Toda cifra, fecha, hora, persona, artículo o reserva lleva a su detalle; en un detalle, la cifra filtra ahí mismo. | Ninguna cifra sin enlace; ninguna fecha sin camino al calendario. |
| C4 | **Desde todas partes se hace todo.** Si una pantalla muestra algo, deja actuar sobre ello ahí (crear en el calendario, calificar en la reserva y en el perfil). | Cada vista con sus acciones propias. |
| C5 | **Lo vacío lo dice.** Una lista sin filas dice qué está vacío y qué se puede hacer. | Ningún contenedor vacío sin texto. |
| C6 | **Equivocarse no cuesta.** Toda acción con consecuencias pregunta antes, con el detalle de lo que va a pasar, y después ofrece «Deshacer». | Devolver, rechazar, aprobar en lote, archivar, suspender, bloquear, retirar del catálogo y marcar unidades. |
| C7 | **El 80 % se ve al llegar.** Cada página cabe en la pantalla completa a la primera; desplazarse es para ver más detalle. Nunca una caja con su propia barra de desplazamiento dentro de la página. | Medido a 1463 × 746 y a 390 × 844. |
| C8 | **Botones como familia.** Los botones de un grupo tienen el mismo tamaño, la misma altura y están alineados; se distinguen por color de relleno (todos con texto blanco), no por ser uno relleno y otro de contorno. Un botón que ya tiene texto no lleva ícono; el ícono es solo para los botones sin texto. | Un solo componente de botón y de grupo de botones. |
| C9 | **Todo se descarga, a elección.** Cada lista y cada gráfica se descarga en varios formatos (Excel, CSV, PDF, imagen), con el intervalo (7, 14 o 30 días, personalizado o todo el tiempo) y lo que se incluye. | Ninguna descarga de un solo formato ni de un solo intervalo. |
| C10 | **Movimiento que acompaña.** Cambiar de pantalla, abrir y cerrar una ventana o un menú se anima con suavidad, en todos los navegadores (y se apaga con «reducir movimiento»). | Probado en Chromium, Firefox y WebKit. |
| C11 | **Filtros que escalan.** Ninguna lista de opciones como muro de etiquetas: filtros agrupados que funcionan igual con 5 que con 500 opciones. | Catálogo con el inventario completo. |
| C12 | **Una sola clase de imagen.** O fotos reales o íconos dibujados por categoría; nunca fotos de stock mezcladas con las reales, nunca un recuadro gris. | Ningún `.ph-none` gris en el portal. |
| C13 | **El administrador decide.** El sistema aconseja; nunca suspende, archiva ni bloquea por su cuenta, y cuando algo cambia se ve quién lo hizo y por qué. | Cada estado de cuenta muestra su autor y su motivo. |
| C14 | **Ajustable y accesible.** Menú con ajustes: tema, tamaño de letra, contraste, movimiento, idioma (el inglés llega en la versión completa) y perfil. | Probado con letra grande y alto contraste. |
| C15 | **Cualquier pantalla, cualquier navegador.** Teléfono, tableta, portátil y pantallas grandes, en Chromium, Firefox y WebKit. También se vende como beneficio en la portada de funciones y en la presentación. | Capturas en cada tamaño y motor. |
| C16 | **La pantalla habla como la bodega.** Nunca muestra jerga interna: ni números de regla, ni nombres del código, ni «automático por la regla N». Dice lo que pasa y qué puede hacer la persona. | Buscar «regla», «automátic» y nombres internos en los textos del portal. |
| C17 | **Todo se configura.** Lo que el sistema hace por su cuenta (bloquear por vencido y después de cuánto tiempo, tolerancias, avisos) es un ajuste del administrador en los ajustes avanzados del panel. En la demo muestra sus valores predeterminados; poder cambiarlos, y muchos más controles de ese tipo, llega en la versión completa. | Cada comportamiento automático tiene su ajuste visible. |

## Fallas concretas

| # | Dónde | Lo que vio | Causa | Estado |
| --- | --- | --- | --- | --- |
| F1 | Catálogo | Un muro de 21 etiquetas de categoría que no escala y tapa los artículos; tardó en encontrar «Espacios» | Chips planos con todas las categorías | Pendiente |
| F2 | Catálogo | Los espacios mezclados con los objetos; los profesores necesitan su apartado | Los espacios eran una categoría más | Pendiente |
| F3 | Catálogo | Fotos grises vacías; había pedido íconos por categoría | El recuadro neutro de `photo()` | Pendiente |
| F4 | Catálogo | Fotos de stock mezcladas con las reales | Los espacios y el acceso usan fotos de Wikimedia | Pendiente |
| F5 | Unidades | Al desplazar, los números pasan por encima de la tabla | La columna fija del encabezado hereda un fondo transparente | Pendiente |
| F6 | Calendario | No cabe: barra de desplazamiento interna y hay que bajar para ver el resto | Alto fijo con `.cv-scroll` | Pendiente |
| F7 | Calendario | No se pueden agregar eventos ni registrar un retiro desde ahí | No existía | Pendiente |
| F8 | Artículo | «Libres ahora» no hace nada; «Prestadas ahora» saca a otra página sin forma de volver | Cifra sin enlace; enlace a la lista global | Pendiente |
| F9 | Artículo y unidades | Mantenimiento o prestadas vacías no dicen nada | Sin texto de lista vacía | Pendiente |
| F10 | Artículo y ficha | La disponibilidad es una cuadrícula irregular que no se lee como fechas | Celdas `auto-fill` | Pendiente |
| F11 | Cuentas | Parece que se suspende sola a la gente por egresar | Los dos únicos estudiantes con posible egreso de la demo eran también la suspendida y el bloqueado, sin autor ni motivo a la vista | Pendiente |
| F12 | Cuentas y reservas | No se puede calificar a nadie: ni por reserva ni en el perfil, ni ver qué compone el puntaje | El puntaje solo bajaba con incidencias | Pendiente |
| F13 | Reserva | «Registrar devolución» actúa sin preguntar y no se puede deshacer | Sin confirmación ni deshacer | Pendiente |
| F14 | Portada | La portada pública sigue siendo la presentación de funciones del avance anterior | `index.html` era esa presentación | Pendiente |
| F15 | Cabecera | Dice «Prototipo», tiene «Oscuro» y no hay menú ni ajustes | Cabecera del avance 3 | Pendiente |
| F16 | Todo | Saltos sin animación entre pantallas | Las transiciones solo existen en Chromium | Pendiente |
| F17 | Inventario | Se traba al entrar | Por medir | Pendiente |
| F18 | Panel | «Próximos 7 días» roto y la descarga es solo PNG | Leyenda que se envuelve; un solo formato | Pendiente |
| F19 | Todo | No hay «Volver» | No existía | Pendiente |
| F20 | Reservas por revisar | Botones asimétricos, uno blanco y otro negro, no alineados | `.btn` y `.btn-2` de distinta forma | Pendiente |
| F21 | Panel | Tocar un retiro o una devolución no lleva a ese día y hora del calendario | Enlazaba solo a la reserva | Pendiente |
| F22 | Reservas | Las pestañas Por revisar, Para retirar y En curso no se marcan al elegirlas | «Por revisar» marcada fija | Pendiente |
| F23 | Entrega | No hay botón para escanear con el teléfono | No existía | Pendiente |
| F24 | Todo, en WebKit (Safari) | Los títulos pierden su peso y se ven finos | La fuente de títulos no carga su grosor en ese motor | Encontrada por el agente |
| F25 | Todo, en el teléfono | Las pestañas se parten en tres líneas; las tablas cortan columnas | Pestañas de ancho fijo; tablas sin vista de tarjetas | Encontrada por el agente |
| F26 | Catálogo | Dibuja los 557 artículos de una vez: la página es interminable y pesada | Sin paginación | Encontrada por el agente |
| F27 | Cuentas | La demo tiene 8 cuentas; no muestra cómo se ve con 360 | Datos de ejemplo mínimos | Encontrada por el agente |
| F28 | Presentación y funciones | La compatibilidad con cualquier dispositivo y navegador no se vende como beneficio | No estaba | Pedido del autor |

## Decisiones del autor (15 de diciembre)

| # | Tema | Decisión |
| --- | --- | --- |
| A7 | Bloqueo por devolución vencida | Se queda: el sistema bloquea a quien no devuelve a tiempo, como pidió el cliente (D9). Es un ajuste del administrador en los ajustes avanzados del panel, que dice si se bloquea y después de cuánto tiempo; en la demo se ve con su valor predeterminado y cambiarlo llega en la versión completa (C17). La pantalla nunca lo explica con jerga como «automático por la regla 30» (C16). |
| A8 | Calificación | La pone el administrador, a mano, cuando le entregan todo y la reserva termina (y en el perfil cuando quiera). El sistema solo aconseja: muestra las cifras de esa reserva (cuánto se atrasó, qué faltó, qué volvió dañado) y su historial. El puntaje es el promedio de las calificaciones, con historial y notas privadas, editables. Reemplaza la fórmula fija de la regla 32 del PRD. |
| A9 | Íconos en botones | Solo en los botones sin texto (C8). |
| A10 | Intervalos de descarga | 7, 14 y 30 días, personalizado y todo el tiempo (C9). |
| A11 | Reglas para los agentes | Aprobó la línea de «Experiencia» de `AGENTS.md` (C1 a C15). |
| — | Lo demás | Aprobó el plan de abajo tal como está. |

## Plan por partes

Aprobado el 15 de diciembre. Cada parte se cierra con su commit (y su spec, si toca una funcionalidad), se marca aquí
como hecha y se prueba según la parte 9. El orden es el del recorrido de la demo; la parte 1 va primero porque las
demás la usan.

| Parte | Qué | Fallas y criterios | Estado |
| --- | --- | --- | --- |
| 1 | **Base común.** Cabecera sin «Prototipo» ni «Oscuro» (tampoco en `<title>`), menú ☰ con la navegación y Ajustes (tema claro, oscuro, alto contraste o del sistema; tamaño de letra; reducir movimiento; subrayar enlaces; idioma, el inglés dice «Llega en la versión completa»; mi perfil), guardados en el navegador. «Volver» en toda página (regresa al lugar exacto, con filtros y posición; si no hay antes, a la página madre). Botones como familia (rojo la acción principal, negro la alternativa, gris «Ver»; mismo tamaño, alineados, texto blanco). Lo elegido marcado en toda fila de opciones. Animaciones de pantalla, ventana y menú en todos los motores, sin capturar la página entera (lo que traba el inventario). Confirmar y «Deshacer» como pieza común. Listas vacías con texto. Tablas como tarjetas en el teléfono y pestañas que no se parten. Peso de los títulos en WebKit. | F5, F15, F16, F17, F19, F20, F22, F24, F25 · C1, C2, C5, C6, C8, C10, C14, C16 | Pendiente |
| 2 | **Portada.** La portada actual pasa intacta a `funcionalidades.html` (Funciones de la plataforma), completada con lo que falta, la compatibilidad incluida; portada pública nueva (qué es, para quién, cómo se reserva en tres pasos, qué hay en la bodega, horarios, «Entrar» siempre a la vista). La compatibilidad también entra a la presentación. Revisar enlaces a `index.html#features` en la presentación y el README. | F14, F28 · C15 | Pendiente |
| 3 | **Catálogo.** Pestaña propia de Espacios (lo «solo profesores» destacado); filtros por categoría en lista lateral con conteos (panel desplegable en el teléfono); 24 artículos a la vez con «Ver más»; fotos reales donde existen y, donde no, ícono dibujado por categoría con la identidad USFQ (sin categoría: según el nombre: cable, batería, lente, micrófono, luz…); fuera las fotos de stock del portal (espacios, pantalla de entrada). Disponibilidad como calendario real de lunes a viernes, componente compartido con la página del artículo. | F1, F2, F3, F4, F10, F26 · C3, C7, C11, C12 | Pendiente |
| 4 | **Reservas, entrega y devolución.** «Registrar devolución» abre una ventana con cada artículo y unidad (todo, o parte y cuántas), en qué estado vuelve, la calificación de 1 a 5 con las cifras que aconsejan (A8) y una nota; si vuelve una parte, la reserva sigue en curso; después, «Deshacer». Aprobar y rechazar desde la lista con «Deshacer». «Escanear con la cámara» junto al código (dice que llega en la versión completa), usable en el teléfono. Todo retiro, devolución, fecha y hora lleva al calendario en ese día y hora, con el evento resaltado. | F13, F20, F21, F23 · C3, C4, C6 | Pendiente |
| 5 | **Calendario.** Cabe en la pantalla (la altura de cada hora se calcula con el espacio disponible; nada de `.cv-scroll`). Tocar un hueco crea una reserva a nombre de alguien o un evento manual (mantenimiento, cierre, clase, nota) en un registro común de eventos que leen la agenda del panel y la cola. | F6, F7 · C4, C7 | Pendiente |
| 6 | **Inventario y artículo.** En el artículo, cada cifra (libres, prestadas, mantenimiento, dañadas) filtra ahí mismo su tabla de unidades (parámetro `u_estado`); arreglo del encabezado transparente de la columna fija (`.t th.fija`), que afecta a todas las tablas. | F5, F8, F9 · C3, C5 | Pendiente |
| 7 | **Cuentas y calificaciones.** Calificar a mano (A8) en la devolución y en el perfil, con historial (quién, cuándo, qué reserva), notas privadas, editar, borrar y deshacer; el puntaje es el promedio. Ajustes avanzados del panel con el bloqueo por vencido y su tiempo (A7, C17). Datos de la demo: estudiantes con posible egreso que siguen activos, solo con la sugerencia; las cuentas suspendidas o bloqueadas dicen quién, cuándo y por qué; unas 60 cuentas de ejemplo. PRD (A7, A8, regla 32), spec `cuentas.md` y backlog en el mismo commit. | F11, F12, F27 · C4, C13, C16, C17 | Pendiente |
| 8 | **Descargas.** Las gráficas del panel con el mismo menú que las tablas (PNG, SVG, CSV, Excel), intervalo (A10) y qué se incluye; arreglo de «Próximos 7 días». | F18 · C9 | Pendiente |
| 9 | **Cierre.** Pruebas en Chromium, Firefox y WebKit; teléfono, teléfono de lado, tableta, portátil bajo (1463 × 746), Full HD, 2560 × 1440 y 4K; claro, oscuro y alto contraste; letra grande (se dice qué fue emulado). Spec, backlog, PRD, deuda técnica, este registro con su estado, capturas de `img/presentacion/` y la diapositiva de compatibilidad. `npm run verificar` antes de cada subida; vista previa publicada con `export CATALOGO=…`; limpieza de servidores, navegadores y temporales. | C7, C15 | Pendiente |

## Para quien retome

- **Rama** `v0.2.1/toward-v0.3.0` (sin PR, por decisión del autor; nunca a `main`). Trabaja en tu propio worktree.
- **Hechos medidos el 15 de diciembre:** dibujar cada página del panel tarda 60 a 200 ms; lo que traba es la transición
  de pantalla. En local no hay fotos del catálogo (`prototipo/fotos-catalogo/` solo se copia al publicar, con
  `CATALOGO` apuntando a `Proyecto final/catalogo_completo/`); en la vista previa hay 246 reales y 307 artículos sin foto.
- **Probar en tres motores:** los navegadores de Playwright instalados en esta máquina (chromium 1248, firefox 1555,
  webkit 2370) corresponden a `playwright-core@1.64.0`; se instala fuera del repositorio (no es dependencia del proyecto).
- **Las cuentas reales siguen apagadas** (`CUENTAS_REALES = false`) y el dominio oficial no se publica: decisiones del
  autor.
