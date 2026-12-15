# Spec · Portada y funciones

**Para qué:** la portada pública (`index.html`) es lo que ve cualquiera que llega: qué es, para quién y cómo se usa,
con «Entrar» siempre a la vista. Las **funciones de la plataforma** (`funcionalidades.html`, la portada del avance
anterior) muestran cada pedido del cliente con una pieza que se toca, y la compatibilidad. Ninguna de las dos hace
el trabajo: eso vive en `app.html`. · **Código:** `prototipo/index.html` y `js/portada.js`;
`prototipo/funcionalidades.html` con `landing()`, `showcase()` y el manejador `data-x` de `js/app.js`.
*Revisión del autor del 15 de diciembre (F14, F28).*

## Portada pública (`index.html`)

- Cabecera fija con la marca, las secciones (Para quién, Cómo se reserva, Qué hay, Horario), **Entrar** (a la vista
  al bajar, también en el teléfono) y el menú ☰ con su botón Ajustes.
- Inicio: «Préstamo de equipos y espacios», qué hay y cómo se usa en una línea, «Entrar», «Ver las funciones» y las
  tres cuentas de demostración; a la derecha, los dibujos de lo que se presta (sin fotos de stock).
- **Para quién:** estudiantes, profesores (además, los espacios) y la bodega.
- **Cómo se reserva, en tres pasos:** elige, envía, retira y devuelve.
- **Qué hay en la bodega:** nueve grupos con su dibujo y «Ver el catálogo completo».
- **Horario:** retiros y devoluciones de lunes a viernes de 08:30 a 17:20; reservar con 2 horas de aviso; cancelar
  hasta una hora antes; 15 minutos de margen al devolver.
- No carga el catálogo ni las cuentas: abre al instante.

## Funciones de la plataforma (`funcionalidades.html`)

- **Inicio:** «Préstamo de equipos y espacios», «Reserva con certeza.», una línea de qué resuelve y los tres botones de
  cuenta demo, con los dibujos de lo que se presta (sin fotos de stock: las del avance anterior salieron del repositorio).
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
