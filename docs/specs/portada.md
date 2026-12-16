# Spec · Portada y funciones

**Para qué:** la portada pública (`index.html`) es lo que ve cualquiera que llega: qué es, para quién y cómo se usa,
con «Entrar» siempre a la vista. Las **funciones de la plataforma** (`funcionalidades.html`, la portada del avance
anterior) muestran cada pedido del cliente con una pieza que se toca, y la compatibilidad. Ninguna de las dos hace
el trabajo: eso vive en `app.html`. · **Código:** `prototipo/index.html` y `js/portada.js`;
`prototipo/funcionalidades.html` con `landing()`, `showcase()` y el manejador `data-x` de `js/app.js`.
*Revisión del autor del 15 de diciembre (F14, F28).*

## Portada pública (`index.html`)

*Revisión del autor del 16 de diciembre (G1–G3): con fotos, más completa y sin enlazar a las funciones.*

- Cabecera fija con la marca, las secciones (Qué hay, Cómo se reserva, Funciones, Horario), **Entrar** (a la vista
  al bajar, también en el teléfono) y el menú ☰ con su botón Ajustes.
- Inicio: «Préstamo de equipos y espacios», «Reserva con certeza.», qué hay y cómo se usa en una línea, «Entrar», «Ver
  qué hay» y las tres cuentas de demostración (solo en la demostración: en la producción no salen, `.solo-demo`); a la derecha, la foto del estudio de televisión a sangre.
- Bloque rojo: **todo tu rodaje en una sola reserva**.
- **Qué hay en la bodega:** nueve grupos, cada uno con su foto y su nombre en una franja negra; «Ver el catálogo
  completo». En el teléfono las columnas se miden en rem (dos a 100 %, una a 200 %) y el nombre va bajo la foto.
- **Para quién:** estudiantes, profesores (además, los espacios) y la bodega, cada uno con su foto.
- **Cómo se reserva, en tres pasos:** elige, envía, retira y devuelve.
- **Lo que la plataforma hace:** seis funciones numeradas, tomadas de las funciones de la plataforma: lo que ves libre
  está libre, la unidad exacta, el calendario que explica, espacios con su computadora, avisos por correo y el
  comprobante. Después, **la bodega en vivo** con la captura del panel del día (personas de ejemplo).
- **Compatibilidad:** navegadores, pantallas, teclado, lectores de pantalla, ajustes de cada persona y sin perder nada.
- **Horario:** retiros y devoluciones de lunes a viernes de 08:30 a 17:20; reservar con 2 horas de aviso; cancelar
  hasta una hora antes; 15 minutos de margen al devolver.
- **Preguntas frecuentes:** quién reserva, anticipación, cuándo está confirmada, computadoras del laboratorio, no
  retirar a tiempo y atrasarse al devolver; cada respuesta sale de una regla del PRD (1, 7, 14, 15, 18, 23, 25, 30).
- Cierre en bloque rojo con «Entrar» y «Probar como estudiante».
- **Fotos:** de Wikimedia Commons, con autor y licencia en el pie. Nunca fotos del catálogo de la bodega.
- No carga el catálogo ni las cuentas: abre al instante.

## Entrada (`app.html`)

- A la izquierda, la foto del estudio de podcast a sangre con su crédito arriba y el bloque rojo de la frase; a la
  derecha, las cuentas.

## Funciones de la plataforma (`funcionalidades.html`)

*Dejada a un lado por el autor el 16 de diciembre (G3): la portada ya no la enlaza; se conserva sin cambios.*

- **Inicio:** «Préstamo de equipos y espacios», «Reserva con certeza.», una línea de qué resuelve y los tres botones de
  cuenta demo, con los dibujos de lo que se presta (nunca se cambió a fotos: la dejó a un lado el autor).
- **«Lo que la bodega pidió»:** un mosaico de diez bloques numerados, uno por pedido del cliente, cada uno con una
  pieza que se puede tocar:
  1. una reserva con varios artículos, con − / + que cambian las cantidades y el total;
  2. dos personas y la última Zoom H6;
  3. un artículo con 17 visores: cada código es un botón que dice dónde está esa unidad;
  4. el código que se escanea: escribir FX3-02 lo pone en verde, otro código avisa;
  5. el panel en vivo, con un botón que hace llegar reservas;
  6. los ocho estados de una reserva;
  7. el laboratorio con sus computadoras, que se eligen y se quitan;
  8. el comprobante;
  9. el responsable de cada préstamo: al tocar a una persona se ven sus calificaciones y su WhatsApp;
  10. las reglas de la bodega.
- **Compatibilidad:** navegadores (se prueba en los motores de Chrome y Edge, de Firefox y de Safari), pantallas desde 360 px, teclado,
  lectores de pantalla, ajustes de cada persona y sin instalar nada. También está en la presentación.
- **«Lo que viene»:** ocho mejoras posibles después del MVP.
- Los bloques aparecen al entrar en pantalla, salvo que el sistema pida reducir el movimiento.

## Verificación

- Tocar QST-09 dice que está en mantenimiento y por qué; QST-14, que está dañada.
- Ningún texto queda ilegible en claro ni en oscuro: cada par de colores de texto supera 4,5:1 (DESIGN.md §4).
