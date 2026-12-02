# Spec · Portada

**Para qué:** presentar al cliente lo que la plataforma propone, desde sus propias decisiones, antes de entrar al
portal. La portada solo presenta; todo lo que funciona vive en `app.html`. · **Código:** `prototipo/index.html`,
`landing()`, `showcase()` y el manejador de clics `data-x` en `prototipo/js/app.js`

## Comportamiento

- **Portada:** «Préstamo de equipos y espacios», «Reserva con certeza.», una línea de qué resuelve y los tres botones de
  cuenta demo, con la foto del estudio de TV a sangre.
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
  9. el responsable de cada préstamo: al tocar a una persona se ven sus incidencias y su WhatsApp;
  10. las reglas de la bodega.
- **«Lo que viene»:** ocho mejoras posibles después del MVP.
- Los bloques aparecen al entrar en pantalla, salvo que el sistema pida reducir el movimiento.

## Verificación

- Tocar QST-09 dice que está en mantenimiento y por qué; QST-14, que está dañada.
- Ningún texto queda ilegible en claro ni en oscuro: cada par de colores de texto supera 4,5:1 (DESIGN.md §4).
