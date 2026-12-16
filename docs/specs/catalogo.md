# Spec · Catálogo

**Historia:** H2.1 · **Reglas:** 5, 6, 8, 10 · **Trabajo:** [`catalogo`](../trabajo/catalogo.md) · **Código:**
`studentView()`, `catalogoDatos()`, `filtrosView()`, `filtrosCat()`, `freeCount()`, `usable()`, `squares()` en
`prototipo/js/app.js`; los íconos en `prototipo/js/iconos.js`; los artículos de la demo en `seedItems()` de
`prototipo/js/data.js`

## Comportamiento

- Arriba, «Volver», un solo control **«Retiro y devolución»** que muestra las dos fechas con su hora («mañana · 09:00 |
  jue 17 dic · 17:00») y el buscador. El control abre el **calendario de rango** (`abrirFechas()` y `mesRango()` en
  `disponibilidad.js`): un mes de lunes a domingo; el primer toque elige el día de retiro y el segundo el de devolución
  (el mismo día vale; un día anterior al retiro empieza de nuevo), y los días entre ambos se marcan. Solo se pueden
  elegir los días de lunes a viernes desde 2 horas después de ahora, hasta 30 días y hasta el fin del semestre; los
  demás quedan apagados y dicen por qué. Con algo en «Mi reserva», un día en que algo no está libre lleva una barra roja
  (y lo dice su etiqueta). Las horas se eligen de 08:30 a 17:20 cada 10 minutos (la devolución, a cualquier hora si la
  reserva solo lleva computadoras de laboratorio). La ventana dice el error de las fechas, o lo que no alcanza en ellas,
  antes de «Usar estas fechas»; nada cambia hasta pulsarlo. Con el teclado: flechas, Inicio, Fin, RePág y AvPág.
- **Dos pestañas: Equipos y Espacios**, cada una con su total. Los espacios ya no son una categoría más.
- **Filtros a la izquierda**, con el número de artículos de cada opción según la búsqueda y la casilla de abajo:
  - en Equipos, las categorías del catálogo de la bodega («Todas» primero; la categoría interna «Default» se muestra
    como «Otros»; «Sin categoría» y «Kits» al final);
  - en Espacios, «Quién lo reserva»: Todos, Solo profesores, Estudiantes y profesores;
  - la casilla **«Solo lo libre en tus fechas»**, con cuántos quedarían.
  En pantallas de hasta 860 px la lista se esconde y el botón «Filtros» (con cuántos hay activos) la abre en un cajón
  desde la izquierda; elegir una opción lo cierra.
- **El buscador** filtra por nombre, área, marca y código de unidad, sin distinguir mayúsculas ni tildes, y todas sus
  palabras deben aparecer.
- **24 artículos a la vez.** Abajo, «Mostrando 24 de 552» y «Ver 24 más»; el foco pasa al primer artículo nuevo.
- Todo vive en la dirección (`#/catalogo?vista=espacios&cat=grip&q=lente&libres=1&n=48`): se puede enlazar y «Volver»
  regresa al mismo punto.
- Cada tarjeta muestra la foto de la bodega o, si no tiene, el **ícono dibujado** de lo que es (cámara, lente, luz,
  soporte, micrófono, batería, cable…: por su nombre y, si no, por su categoría), nombre, área y disponibilidad para
  las fechas elegidas:
  - **Equipo con unidades o ítem por cantidad:** `freeCount()` = unidades utilizables (sin las que están en
    mantenimiento o dañadas) menos las apartadas por reservas en revisión, aprobadas, en curso o vencidas que se
    cruzan con las fechas. Hasta 10 unidades se dibujan como cuadros; más de 10, como una barra.
  - **Espacio:** «Libre en ese horario» u «Ocupado en ese horario»; el laboratorio cuenta sus 16 computadoras.
  - **Solo profesores:** la etiqueta roja «Solo profesores» y un filete rojo arriba de la tarjeta; para un estudiante,
    el aviso «Lo reservan los profesores…» en lugar del botón.
- **Nada coincide:** la lista dice qué filtró («Ningún equipo con «lente», Grip, solo lo libre en tus fechas») y ofrece
  mirar todo.
- Cambiar una fecha recalcula todas las tarjetas al instante y vuelve a validar la reserva en armado.
- La entrada usa una foto libre de Wikimedia Commons, no los dibujos: es imagen de la plataforma, no un artículo (revisión del autor del 16 de diciembre, G1).

## Verificación

Recorrida con Playwright en Chromium, Firefox y WebKit, a 1463×746 y 390×844 (catálogo de la bodega):

- Se ven 24 tarjetas; «Ver 24 más» muestra 48 y la dirección dice `n=48`.
- Elegir «Grip» deja 24 de sus 40 y la marca; en el teléfono, desde el cajón de Filtros, que se cierra al elegir.
- Buscar «zzzqqq» en Grip dice «Ningún equipo con «zzzqqq», Grip»; «mira todo el catálogo» vuelve a las 24 primeras.
- Espacios muestra los 5, con los de profesores marcados.
- Ninguna página del portal pide una foto de stock (`img/*.jpg`).
- Con `?catalogo=demo`: Meta Quest 2 tiene 17 unidades, una en mantenimiento (QST-09) y una dañada (QST-14), y nunca
  muestra más de 15 libres; buscar «zoom» deja solo la Grabadora Zoom H6; con la cuenta de estudiante, el Estudio de
  TV y la Sala de sonido no tienen botón de añadir, y con la de profesor, sí.

## Revisión del autor del 16 de diciembre

- **Espacios «Solo profesores»:** el estudiante no los ve (ni en la lista, ni en la cifra de la pestaña Espacios, ni en «Buscar en todo») y su
  filtro «Quién lo reserva» desaparece; el profesor los sigue viendo con su etiqueta.
- **Las computadoras se eligen en la tarjeta del espacio:** «Elegir mi computadora» lo añade a la reserva y abre en la
  misma tarjeta la grilla de computadoras, libres y ocupadas en tus fechas (`elegirPcs` en `js/app.js`). «Mi reserva»
  muestra solo las elegidas, o «Falta elegir la computadora», con un enlace que lleva a la tarjeta.
- **«Mi reserva» se queda quieta** al recorrer el catálogo: mide lo que queda de pantalla; el título y las fechas
  arriba, la lista en medio (se recorre dentro si es larga) y «Enviar reserva» siempre abajo (`css/reserva.css`).
  Cada línea es compacta: − / + con cuántas quedan libres en la misma fila. En el teléfono no cambia.
- **Verificación:** con diez artículos y el laboratorio, a 1463 × 746, «Enviar reserva» no se mueve al bajar por el
  catálogo; como estudiante, Espacios muestra 2 espacios y el profesor 5.
