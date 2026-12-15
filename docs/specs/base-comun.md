# Spec · Base común

**Historias:** «Mi perfil y mis ajustes» (E1), «Confirmar y deshacer» (E5) · **Trabajo:** [`base-comun`](../trabajo/base-comun.md)
· **Criterios:** [`lo-elegido-se-ve`](../experiencia/lo-elegido-se-ve.md), [`siempre-se-puede-volver`](../experiencia/siempre-se-puede-volver.md),
[`lo-vacio-lo-dice`](../experiencia/lo-vacio-lo-dice.md), [`confirmar-y-deshacer`](../experiencia/confirmar-y-deshacer.md),
[`botones-como-familia`](../experiencia/botones-como-familia.md), [`movimiento-que-acompana`](../experiencia/movimiento-que-acompana.md),
[`ajustable-y-accesible`](../experiencia/ajustable-y-accesible.md) · **Código:** `prototipo/js/base.js`,
`prototipo/js/ajustes-inicio.js`, `prototipo/css/fuentes.css`, y su uso en `app.js`, `admin.js`, `gestion.js`,
`paginas.js`, `tabla.js`, `ruta.js`

Lo que comparten todas las páginas: la portada, la entrada y cada página del portal.

## Comportamiento

- **Cabecera.** La marca y el botón ☰ («Menú y ajustes»). Ni «Prototipo» ni «Oscuro», tampoco en el título de la
  pestaña.
- **Menú ☰.** Un cajón que entra desde la derecha. Arriba, las páginas de la cuenta (las mismas de la barra, con la
  actual marcada) o, sin sesión, Inicio, Funciones de la plataforma y Entrar. Luego el botón **Ajustes**, que cierra
  el menú y abre la ventana de ajustes. Al final, la cuenta: Mi perfil, Cambiar de cuenta, Inicio. Se cierra con
  Escape, la ×, un clic fuera o al elegir una página. *Revisión del autor del 15 de diciembre: los ajustes no van
  regados en el menú, tienen su propia ventana.*
- **Ventana de ajustes** (`#ajustes-v`, `abrirAjustes()` en `base.js`; también desde Mi perfil): apariencia (del
  sistema, claro, oscuro, alto contraste); **tamaño de la letra** libre, de 80 % a 200 % de 5 en 5, con deslizador,
  A− / A+, el porcentaje escrito a mano (Enter lo aplica), una muestra y «Volver al 100 %»; movimiento (del sistema,
  con movimiento, reducido); lectura y accesibilidad (subrayar los enlaces, más espacio entre letras y líneas, marcar
  más fuerte el foco del teclado); idioma (Español; **English abre la ventana «Versión completa»** y el idioma sigue
  en español); tu perfil (enlace a Mi perfil); «Listo» y «Volver a lo predeterminado». Cada cambio se aplica al
  instante, sin redibujar la ventana, así el foco del teclado no se pierde. Si no cabe (letra grande), la ventana se
  recorre por dentro; nunca se sale de la pantalla.
- **Ventana «Versión completa»** (`#completa`, `versionCompleta()` en `base.js`): una sola ventana para todo lo que
  esta versión no trae. Todo control con `data-completa="Qué es"` la abre (con `data-completa-d`, una línea de qué
  hacer mientras tanto). Hoy: English, Escanear con la cámara y Cambiar las reglas de la bodega. Nunca un texto fijo
  en la página que lo diga.
- **Ajustes guardados** en el navegador (`localStorage`, clave `bc-ajustes`; la letra es un número, y los nombres de
  antes, normal/grande/muy grande, se convierten a 100/112,5/125). `ajustes-inicio.js` los aplica antes de
  dibujar: la página no destella con el tema equivocado.
- **Mi perfil** (`#/perfil`, para toda cuenta): nombre, correo, rol, desde cuándo, estado de la cuenta (con el motivo
  si está bloqueada o suspendida), WhatsApp editable con Deshacer, cifras de sus reservas que llevan a Mis reservas
  filtradas, un botón que abre los ajustes y, para un administrador, su cuenta en Cuentas.
- **Volver**, en toda página, junto a las migas (o en la fila del título si no hay migas). Regresa al lugar exacto:
  la misma dirección, con sus filtros (viven en la dirección) y la posición de la página. Si se llegó por un enlace
  directo, va a la página madre: reserva → Reservas (o Mis reservas), artículo y unidades → Inventario, cuenta →
  Cuentas, las páginas del administrador → Panel del día, Mis reservas, Mis avisos y Mi perfil del estudiante →
  Catálogo; Panel del día y Catálogo → la portada. La entrada vuelve a la portada.
- **Botones como familia.** `.btn` rojo (la acción principal), `.btn-2` negro (la alternativa: Rechazar, Modificar),
  `.btn-3` gris (ver, cerrar, cancelar, descargar). Mismo alto (48 px; 36 px en el panel), ancho mínimo, texto blanco,
  sin íconos cuando llevan texto.
- **Lo elegido se ve.** Una cifra que filtra (`.mk`) se marca con franja negra y filete rojo cuando es lo que se está
  viendo (`activo()` en `ruta.js` compara la página y sus filtros, sin contar página de la tabla, orden ni búsqueda).
  Una cifra urgente lleva barra y número rojos, sin rellenar la tarjeta.
- **Confirmar y deshacer.** Lo que no se puede ver antes de hacerlo pregunta en una ventana (`confirmar()`): cancelar
  una reserva, aprobar varias, reiniciar la demostración, archivar, bloquear (con motivo) o suspender cuentas, retirar
  artículos del catálogo, marcar unidades en mantenimiento o dañadas. Lo hecho se anuncia abajo con **Deshacer** (9 s,
  o Ctrl+Z mientras se ve): aprobar, rechazar, cancelar, registrar un retiro o una devolución, archivar, restaurar,
  marcar, retirar, reasignar, enviar recordatorios. Deshacer vuelve todo a la foto tomada antes de la acción.
- **Movimiento.** Cada cambio de pantalla entra con un deslizamiento corto; las ventanas y el menú abren y cierran con
  movimiento; las listas desplegables bajan. Es CSS propio, igual en Chromium, Firefox y WebKit, y no captura la
  página entera. Con movimiento reducido (del sistema o elegido) nada se anima.
- **Barra de páginas** en una sola fila a cualquier tamaño de letra: si no cabe, cede en orden «Cambiar de cuenta»,
  quién soy y el texto de la búsqueda (`ajustarNav()`), que siguen en el menú. En el teléfono las pestañas se
  desplazan de lado, sin partirse.
- **Tablas como tarjetas** en pantallas de hasta 640 px: cada fila es una tarjeta con la etiqueta de cada dato.
- **Lo vacío lo dice.** Una tabla vacía por los filtros nombra los filtros activos y ofrece quitarlos; la agenda y la
  semana sin movimientos lo dicen.
- **Tipografía de títulos.** Un archivo por peso (600 a 900), servido desde el sitio, para que WebKit dibuje el mismo
  grosor que los otros motores.

## Verificación

Recorrida con Playwright en Chromium, Firefox y WebKit, a 1463×746 y 390×844:

- El menú abre, cambia a oscuro y a letra grande (18 px), se cierra con Escape y el tema sigue al recargar.
- En Reservas, elegir «Por revisar» y luego «Para retirar» marca cada una; abrir una reserva y pulsar Volver regresa
  a la misma dirección. `#/cuenta/u-cam` abierta directo: Volver lleva a Cuentas.
- Aprobar desde el panel ofrece Deshacer, y Deshacer la devuelve a «Por revisar».
- Archivar una cuenta pregunta; Cancelar no cambia nada.
- En el teléfono no hay desplazamiento lateral, las tablas son tarjetas y las pestañas ocupan una línea.
- Flujo completo: el estudiante reserva un Oculus, la bodega aprueba, escribe el código de la unidad asignada y el
  retiro queda en curso, con Deshacer.
