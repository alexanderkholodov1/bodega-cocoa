# DESIGN.md · Bodega COCOA

El sistema de diseño de la plataforma de reservas de la Bodega COCOA, para el equipo y para el agente que la construye.
Las mismas decisiones están en el brand board ([`docs/diseno/brand-board.html`](docs/diseno/brand-board.html)) y, como
variables, en [`prototipo/css/tokens.css`](prototipo/css/tokens.css). Si cambian aquí, cambian allá. Los criterios de experiencia que cumple toda pantalla (volver, confirmar y deshacer, lo elegido marcado…) están en [`docs/diseno/experiencia.md`](docs/diseno/experiencia.md). Las reglas del
producto están en el PRD ([`docs/prd/prd.md`](docs/prd/prd.md)).

## 1. Concepto

**La identidad USFQ, aplicada a todo.** El cliente la eligió el 2 de diciembre de 2026 (PRD, D22) entre las dos
direcciones del prototipo, y pidió que **todo** siga el mismo estilo, también las piezas que todavía no existen
(tarjetas, estrellas y demás). La plataforma tiene que sentirse parte de la universidad: la bodega es un servicio de la
USFQ, y el estudiante la reconoce como tal.

**Palabras clave:** institucional · directo · exacto.

**Cómo se ve.** Gris claro de fondo, bloques blancos y cuadrados, tinta casi negra, el rojo USFQ solo donde se actúa o
se destaca, y una barra superior oscura con el imagotipo. Los títulos van en una tipografía ancha y pesada; el resto,
en una sans legible. Sin sombras ni esquinas redondeadas: la separación la dan el borde, el contraste y las barras de
color.

**Fuente de la identidad.** El manual «We Want More», Visual Toolkit 2026 de la USFQ (el autor lo guarda en `private/`,
fuera de git, porque pesa 54 MB). Dice tres cosas que se aplican aquí: la paleta madre no cambia (rojo `#E11B22`, negro
y blanco); los titulares van en **Zalando Sans Expanded** (Bold, Extra Bold, Black) y los textos en **Helvetica
Neue**; y en comunicación interna cada pieza cierra solo con el isotipo de la universidad, sin el nombre (la
plataforma es comunicación interna). El logo del COCOA está pendiente de Comunicación.

## 2. Usuarios y contexto de uso

| Perfil | Dónde y con qué | Qué necesita del diseño |
|---|---|---|
| **Estudiante** | Celular, entre clases, a veces con prisa | Ver en un vistazo qué está libre, reservar en pocos pasos, saber en qué estado está su reserva |
| **Profesor** | Computador o celular, planificando una clase | Reservar espacios y equipos para su curso, sin ambigüedad de fechas |
| **Administrador (bodega)** | Computador en el mostrador, varias pestañas, gente esperando | Aprobar rápido, entregar la unidad exacta por su código, ver lo vencido sin buscarlo |
| **Guardia** | Recibe el comprobante en papel | Un número grande y legible, y quién lo aprobó |

## 3. Principios

1. **Toda pieza nueva sale de estas reglas.** Antes de crear un componente, se busca el más parecido aquí y se sigue su
   forma: cuadrado, borde de 1 px, barra de color para el estado, rojo solo para la acción.
2. **El rojo es para actuar o destacar**, nunca de adorno: el botón principal, lo elegido, el número del comprobante, la
   barra superior de un bloque. Un error usa el rojo oscuro de su estado, con texto que dice qué hacer.
3. **El estado nunca depende solo del color:** siempre lleva su nombre escrito.
4. **Fechas y horas en palabras y en 24 horas** («jueves 3 de diciembre, 09:00»).
5. **Lo que se puede tocar parece tocable:** botones con borde, códigos de unidad como casillas, filas que responden al
   pasar el mouse.

## 4. Color

Los valores exactos están en `prototipo/css/tokens.css`. Contraste medido el 2 de diciembre de 2026.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--paper` | `#F4F4F4` | `#141414` | Fondo de página |
| `--sheet` | `#FFFFFF` | `#1E1E1E` | Bloques, tarjetas, campos |
| `--ink` | `#000000` | `#F4F4F4` | Texto (el negro del manual; 19,1:1 sobre `--paper` en claro, 16,7:1 en oscuro) |
| `--ink-soft` | `#4F555B` | `#C2C2C2` | Texto secundario (7,5:1 y 9,4:1) |
| `--red` | `#E11B22` | `#E11B22` | Rojo USFQ: botón principal, selección, barras (blanco encima: 4,8:1) |
| `--red-text` / `--accent-text` | `#C41B1E` | `#FF6B70` | Rojo para texto y enlaces (6,0:1 en ambos) |
| `--dark` | `#000000` | `#000000` | Barra superior y bloques oscuros: el negro del manual (blanco encima: 21:1) |
| `--rule` / `--rule-strong` | `#DCDCDC` / `#A9ADB1` | `#333333` / `#5A5A5A` | Bordes |
| `--field-border` | `#8A8F94` | `#7A7A7A` | Borde de campos y estrellas vacías (3,3:1, suficiente para no-texto) |

**Estados de una reserva.** El manual 2026 (p. 8) fija la paleta en rojo, negro y blanco y dice «no buscamos sumar nuevos colores»: los estados **no usan otros tonos** (el 13 de diciembre se retiraron el ámbar, el verde y el azul). Se distinguen por **forma y texto**, con una escala de grises para lo que ya terminó. Todos superan 4,5:1.

| Estado | Marca (junto al nombre) | Claro | Oscuro | Contraste claro / oscuro |
|---|---|---|---|---|
| En revisión | cuadro con borde discontinuo | `#4F555B` sobre `#FFFFFF` | `#C2C2C2` sobre `#1E1E1E` | 7,5 / 9,4 |
| Aprobada | cuadro vacío | `#000000` sobre `#FFFFFF` | `#F4F4F4` sobre `#1E1E1E` | 21 / 15,2 |
| En curso | cuadro lleno | `#000000` sobre `#ECECEC` | `#F4F4F4` sobre `#2E2E2E` | 17,8 / 12,3 |
| Vencida | rombo rojo | `#C41B1E` sobre `#FDEBEC` | `#FF6B70` sobre `#3A1A1C` | 5,2 / 5,6 |
| Devuelta, rechazada, cancelada, no retirada | cuadro gris (rechazada y cancelada, tachado) | `#4F555B` sobre `#ECECEC` | `#C2C2C2` sobre `#2A2A2A` | 6,4 / 8,1 |

El rojo queda para lo urgente (vencida, la acción principal); las cifras principales van en una **franja negra**; las gráficas usan
la escala de grises `--scale-0…3`. En las tarjetas y avisos, el estado va en una **barra a la izquierda** sobre fondo blanco.

## 5. Tipografía

| Rol | Familia | Uso |
|---|---|---|
| Títulos | **Zalando Sans Expanded**, 700, 800 y 900 | Títulos (h1 y h2 en mayúsculas, en Black), números grandes, nombres de bloque; letra ancha y pesada, como pide el manual |
| Texto | **Helvetica Neue**, 400 y 700 (si el equipo no la tiene: Helvetica, Arial) | Todo lo demás. Los códigos (BC-2603, FX3-01, QST-09) van en negrita con cifras tabulares |
| Botones | Helvetica Neue 700, MAYÚSCULAS, espaciado 0,06em | Todos los botones y pestañas |

Tamaños: título de página `clamp(1.8rem, 3.6vw, 3rem)`, sección 1.5rem, texto 1.125rem, pequeño 0.95rem.

## 6. Forma

- **Radio 0** en todo: bloques, tarjetas, botones, campos (2 px), casillas, etiquetas, fotos.
- **Sin sombras.** La separación la dan el borde de 1 px (`--rule`) y el contraste entre `--paper` y `--sheet`.
- **Barras de color:** 5 px arriba en los bloques de la portada (rojo); 4–6 px a la izquierda en tarjetas de estado,
  avisos y casillas de unidad en mantenimiento o dañadas; 3–4 px abajo como respuesta al pasar el mouse.

## 7. Componentes

Toda pieza nueva se arma con estas. Cada una existe en el prototipo.

| Componente | Forma | Estados |
|---|---|---|
| **Botón principal** | Fondo rojo, texto blanco en mayúsculas | Hover `#C41B1E`; desactivado con 45% de opacidad |
| **Botón secundario** | Borde, fondo blanco | Hover: borde y texto rojos |
| **Pestaña** | Como botón secundario | Activa: fondo oscuro, texto blanco y filete rojo abajo |
| **Bloque o tarjeta** | Blanco, borde 1 px, cuadrado | Hover en tarjetas de catálogo: sube 3 px con filete rojo abajo |
| **Tarjeta de cuenta** | Barra gris de 5 px a la izquierda, perfil en Zalando mayúsculas | Hover: barra roja y se desplaza 4 px |
| **Etiqueta de estado** | Cuadrado de color + nombre del estado | Ver §4 |
| **Casilla de unidad** (QST-01…) | Botón cuadrado, borde 1 px, negrita | Hover: filete rojo abajo · Elegida: fondo rojo · Mantenimiento: rayado gris · Dañada: barra roja y tachada |
| **Computadora de laboratorio** | Igual que la casilla de unidad | Ocupada: desactivada |
| **Disponibilidad** | Hasta 10 unidades, cuadrados llenos o vacíos; más de 10, una barra | — |
| **Estrellas** | ★ en rojo (`--star`), vacías en `--field-border`; valor con una coma decimal | Solo las ve el administrador |
| **Aviso** | Fondo blanco, borde, barra de 5 px a la izquierda | Neutro: tinta · Error: rojo · Éxito: verde |
| **Campo** | Borde `--field-border`, radio 2 px | Foco: contorno de 3 px; error: borde y texto rojos debajo |
| **Comprobante** | Hoja blanca con el imagotipo USFQ, número en rojo, tabla de artículos y códigos, recuadros de sello y firma, barra roja al pie | Se imprime solo |
| **Barra superior** | Fondo `--dark`, imagotipo blanco, filete, «Bodega COCOA» y el colegio | En el celular se ocultan el colegio y «Entrar» |
| **Bloque rojo** | Fondo rojo a todo el ancho, título blanco, flecha ↘ | Para abrir secciones |

## 8. Movimiento

- Duraciones: 150 ms (respuesta), 300 ms (cambio), 600 ms (entrada); curva `cubic-bezier(.16, 1, .3, 1)`.
- Cambios de pantalla con View Transitions: la pantalla sale y entra; en los cambios pequeños solo se mueve lo que
  cambió. Lo nuevo que llega al panel se resalta una vez.
- Con `prefers-reduced-motion: reduce` no hay transiciones ni apariciones.

## 9. Accesibilidad

- Contraste: texto 4,5:1 como mínimo, en claro y en oscuro (§4); bordes y elementos gráficos, 3:1.
- Foco visible en todo lo que se toca; todo se usa con teclado (las casillas son `<button>` con `aria-pressed`).
- Los avisos que aparecen solos se anuncian (`role="status"` o `aria-live`).
- Botones y pestañas miden 44 a 48 px de alto. Las casillas de unidad y de computadora son más pequeñas (unos 32 px):
  pendiente de agrandarlas en el celular.
- El estado siempre por texto, nunca solo por color.

## 10. Variables CSS

La fuente de verdad es [`prototipo/css/tokens.css`](prototipo/css/tokens.css): colores en claro y en oscuro,
tipografías, tamaños, radios, sombra (ninguna) y tiempos. Los componentes de §7 están en
[`prototipo/css/estilos.css`](prototipo/css/estilos.css) y solo usan esas variables.
