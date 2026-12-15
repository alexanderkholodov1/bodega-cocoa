# Criterios de experiencia

Lo que toda pantalla del portal cumple, en todas las cuentas, tamaños y navegadores. Es la referencia de
[`AGENTS.md`](../../AGENTS.md) y de toda revisión: una pantalla nueva se construye cumpliéndolos y una falla se corrige
como clase de problema en todo el portal, no solo donde se señaló.

**Cómo crece esta lista.** Un criterio nuevo se agrega al final con el número siguiente y su origen, y vale de inmediato
para todo el portal. Los números no se reutilizan ni se reordenan: los registros, las specs y los commits los citan. Un
criterio que deja de valer se tacha con la fecha y el motivo; no se borra.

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

## Origen

| Criterios | De dónde salen |
| --- | --- |
| C1 a C15 | La revisión del autor del 15 de diciembre de 2026 ([`visitas/2026-12-15-observaciones-del-autor.md`](../visitas/2026-12-15-observaciones-del-autor.md)), que reúne lo que ya había pedido el 2 y el 13 de diciembre |
| C16 y C17 | Sus respuestas al plan, el mismo 15 de diciembre (decisiones A7 a A10 del mismo registro) |
