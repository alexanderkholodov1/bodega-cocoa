# Spec · Armar y enviar una reserva

**Historias:** H2.2, H2.3, H2.4, H2.8, H5.3 · **Reglas:** 6, 7, 10, 12 a 17, 30, 31 · **Código:** `cartView()`, `validate()`,
`send()`, `errorFechas()`, `ajustarCarrito()`, `qrAprobar()` y las acciones `add`, `inc`, `dec`, `rm`, `pc`, `pcs-todas`, `fechas`, `rival`, `send` en `prototipo/js/app.js`

## Comportamiento

- **Añadir:** «Añadir a mi reserva» agrega el artículo con cantidad 1; la tarjeta cambia a − / + con la cantidad. Un
  espacio se añade sin cantidad.
- **Cantidades en «Mi reserva»:** cada artículo tiene − / + y dice cuántos hay libres en las fechas elegidas («de 3
  libres en tus fechas»). El + se desactiva al llegar a lo libre («Son las 3 libres en tus fechas»). Bajar a 0 o pulsar ×
  lo quita, y el aviso de abajo ofrece «Deshacer» (vuelve a su lugar con su cantidad).
- **Espacios con computadoras** (laboratorio): al añadirlo, «Mi reserva» muestra sus computadoras; las ocupadas en ese
  horario están desactivadas. Un **estudiante** elige hasta `maxPcsEstudiante` (1 si el espacio no lo dice): con 1,
  tocar otra computadora cambia la elegida. Un **profesor** elige las que quiera, o «Todo el espacio» (todas las
  libres). Hay que elegir al menos una.
- **Espacios solo para profesores** (`who: 'profesores'`, como el Estudio de TV, la Sala de sonido y el Sala de cine H104): el
  estudiante ve «Lo reservan los profesores» sin botón para añadirlo. Si llega a su reserva de otro modo (desde un día de
  la ficha), la línea lo dice y no deja enviar hasta quitarlo.
- **Panel «Mi reserva»** (a la derecha en escritorio): fechas con «Cambiar» (abre el calendario de rango, ver
  [`catalogo.md`](catalogo.md)), artículos, **motivo opcional**, **nota opcional** y el pie con «Enviar reserva».
- **«Enviar reserva» siempre a la vista, sin cajas con barra propia:** en escritorio el panel se queda fijo mientras se
  recorre el catálogo; si es más alto que la pantalla (`ajustarCarrito()` lo mide), se recorre con la página y su pie con
  «Enviar reserva» se queda abajo. En el celular (hasta 960 px), donde el panel va después del catálogo, una barra al pie
  de la lista con «Mi reserva · N artículos» (lleva al panel) y «Enviar reserva» se queda abajo mientras se recorre.
- **`validate()`** comprueba y muestra cada error junto a su campo, y el primero, resumido («No se envió: …»), junto a
  cada botón de enviar; nunca un envío que no hace nada:
  1. el retiro es al menos 2 horas después de ahora y como mucho 30 días después (regla 14);
  2. la devolución es después del retiro;
  3. retiro y devolución caen de lunes a viernes, de 08:30 a 17:20; la devolución puede caer fuera de ese horario si la
     reserva solo tiene computadoras de laboratorio (regla 12); ninguna cae en un cierre de la bodega;
  4. la devolución no pasa del último día del semestre, el 18 de diciembre (regla 15);
  5. ningún espacio es solo para profesores si quien reserva es estudiante (regla 6);
  6. cada espacio con computadoras tiene al menos una, y el estudiante no pasa de su tope (regla 7);
  7. ninguna cantidad supera lo libre para esas fechas (regla 10).
  El motivo ya no se exige (decisión D27): con cuentas reales tampoco lo exigen `nube.enviar` ni `firestore.rules`.
- **Enviar:** crea la reserva `BC-####` por aprobar, con su historial, vacía el carrito y muestra «Recibimos tu reserva
  BC-####»: que queda por aprobar y llega un correo cuando la bodega la apruebe, sin decir cuánto tiempo pasó. Al lado
  (debajo en el celular), el **QR para aprobar en persona** con el candado rojo de la versión completa (`qrAprobar(r)`,
  imagen `img/qr-autor.svg`) y «Cómo se usa», que abre la ventana del candado. Las unidades quedan apartadas desde ese
  momento (regla 10). El comprobante omite «Para qué» si no hay motivo.
- **La última unidad:** en la tarjeta de la Zoom H6, «Simular: otra persona la reserva ahora» crea una reserva de
  Valentina para las mismas fechas; la reserva en armado muestra al instante que no quedan unidades y no deja enviar.
- **Bloqueo y suspensión:** si la persona está bloqueada o suspendida, un aviso explica por qué y «Enviar reserva» queda
  desactivado (reglas 30 y 31).

**Datos de cada espacio** (`data.js`, los edita el administrador): `who` (`'todos'` o `'profesores'`), `pcs` (las
computadoras) y `maxPcsEstudiante` (cuántas elige un estudiante; 1 si falta). Estilos: `prototipo/css/reserva.css`.

## Verificación

- Retiro y devolución elegidos en el calendario de rango, Sony FX3 × 1, sin motivo: se envía y aparece en «Mis
  reservas» por aprobar, con el QR con candado en la pantalla de recibida.
- A 1463 × 746 y a 390 × 844, con el laboratorio y tres artículos: «Enviar reserva» está a la vista arriba y al bajar.
- Estudiante: el laboratorio deja una sola computadora; el H104 dice «Lo reservan los profesores». Profesor: varias
  computadoras y «Todo el espacio».
- Retiro dentro de una hora: aparece el error 1 y no se envía.
- Mateo Salazar (bloqueado) ve el aviso y no puede enviar.

## Revisión del autor del 16 de diciembre

- El **QR del comprobante** (con el candado de lo que viene) sale en la página de la reserva del estudiante mientras
  está por aprobar y también aprobada («Para retirar»), y al enviarla. Es grande (220 px), centrado en su recuadro y con
  su texto debajo. En la confirmación, retiro y devolución van en una fila y «Qué» debajo, a todo el ancho.
