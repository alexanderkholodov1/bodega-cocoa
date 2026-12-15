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
| C8 | **Botones como familia.** Los botones de un grupo tienen el mismo tamaño, la misma altura y están alineados; se distinguen por color de relleno (todos con texto blanco), no por ser uno relleno y otro de contorno. | Un solo componente de botón y de grupo de botones. |
| C9 | **Todo se descarga, a elección.** Cada lista y cada gráfica se descarga en varios formatos (Excel, CSV, PDF, imagen), con el intervalo y lo que se incluye. | Ninguna descarga de un solo formato. |
| C10 | **Movimiento que acompaña.** Cambiar de pantalla, abrir y cerrar una ventana o un menú se anima con suavidad, en todos los navegadores (y se apaga con «reducir movimiento»). | Probado en Chromium, Firefox y WebKit. |
| C11 | **Filtros que escalan.** Ninguna lista de opciones como muro de etiquetas: filtros agrupados que funcionan igual con 5 que con 500 opciones. | Catálogo con el inventario completo. |
| C12 | **Una sola clase de imagen.** O fotos reales o íconos dibujados por categoría; nunca fotos de stock mezcladas con las reales, nunca un recuadro gris. | Ningún `.ph-none` gris en el portal. |
| C13 | **El administrador decide.** El sistema aconseja; nunca suspende, archiva ni bloquea por su cuenta, y cuando algo cambia se ve quién lo hizo y por qué. | Cada estado de cuenta muestra su autor y su motivo. |
| C14 | **Ajustable y accesible.** Menú con ajustes: tema, tamaño de letra, contraste, movimiento, idioma (el inglés llega en la versión completa) y perfil. | Probado con letra grande y alto contraste. |
| C15 | **Cualquier pantalla, cualquier navegador.** Teléfono, tableta, portátil y pantallas grandes, en Chromium, Firefox y WebKit. | Capturas en cada tamaño y motor. |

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

## Pregunta abierta para el autor

- **Bloqueo por devolución vencida (regla 30, decisión D9 del cliente).** Hoy el sistema bloquea solo a quien no
  devuelve a tiempo, y lo desbloquea al devolver. Es lo que pidió el cliente el 11 de noviembre, pero choca con «el
  sistema nunca decide». Queda como está, escrito como «Bloqueo automático por la regla 30» y con «Desbloquear» a mano,
  hasta que el autor decida.
