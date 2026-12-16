# Cambios

## v1.0.0 · 16 de diciembre de 2026 · Entrega final: el catálogo completo, el panel del administrador y la identidad 2026

### Novedades
- **Producción con cuentas reales:** `bodega-cocoa.web.app` entra solo con cuentas reales, sin cuentas demo ni datos inventados; el enlace temporal sigue siendo la demostración. Al dar de alta una cuenta, la persona recibe un correo para crear su contraseña.
- **Revisión del 16 de diciembre:** reportes con el periodo en botones y el reporte completo en Excel y PDF; «Mi reserva» quieta con «Enviar» siempre a la vista; la computadora del laboratorio se elige en su tarjeta; el estudiante no ve los espacios solo para profesores; «Mis reservas» abre en las activas; el QR del comprobante, grande, también en la reserva aprobada; el menú solo con cifras y «Por aprobar» en rojo; la agenda del panel alineada en pantallas medianas.
- **La portada, con fotos y más completa** (revisión del autor del 16 de diciembre): fotos libres de Wikimedia Commons en lugar de los dibujos, «Qué hay» en fotos, lo que la plataforma hace, el panel de la bodega, compatibilidad y preguntas frecuentes. La entrada vuelve a la foto del estudio de podcast.
- **El catálogo completo de la bodega** (508 productos, 965 unidades, 179 lotes, 81 kits, 246 fotos), el que entregó el profesor el 14 de diciembre, en lugar del demo de 30 productos. Los productos sin categoría aparecen en «Sin categoría»; los equipos registrados a la vez con serie y como stock se cuentan solo por sus unidades y lo avisan; los kits sin contenido dicen «Contenido en la descripción».
- **Sin datos inventados en el portal:** si Firebase no responde, el portal lo dice y ofrece «Reintentar» en vez de mostrar los artículos de la demo.
- **Documentos para la entrega final:** el PRD 1.2 con la priorización y el estado de cada funcionalidad y las decisiones del autor; cómo se resolvió cada pedido del 2 de diciembre; backlog, deuda técnica, README y AGENTS.md al día; la cuenta de revisión del docente en `docs/activacion.md`.
- **La presentación final** suma «Cómo se construyó» (una historia de su criterio a su spec y su código) y «Qué queda pendiente», según el PRD y la deuda técnica.
- **El panel del administrador, rehecho como herramienta de todos los días:** páginas con dirección propia (reservas, calendario, inventario, unidades, cuentas, avisos y una página por reserva, artículo y persona), cada cifra enlaza a su detalle, tablas con filtros, columnas y orden que guardan su estado en la dirección, búsqueda global con Ctrl K, y «Nueva cuenta» a la vista.
- **Exportar en cada tabla:** lo que se ve o todo, en Excel, CSV o PDF; comprobantes de reservas para seguridad; calendario `.ics`; gráficas en PNG.
- **Servidor de avisos gratuito (Apps Script):** manda los correos y aplica las reglas del reloj sin plan Blaze ni TI; probado contra el emulador. Los correos traen enlaces para aprobar (con confirmación), ver y rechazar.
- **Inventario en el panel:** agregar artículos que no están en el catálogo (equipo con unidades, por cantidad, kit o
  espacio), con sus códigos, su lista de accesorios y su foto; marcar cada unidad en servicio, en mantenimiento o
  dañada; y retirar un artículo del catálogo sin perder su historial. Si una unidad con reservas sale de servicio, el
  panel avisa y ofrece reasignarlas.
- **Cuentas en el panel:** dar de alta, ver cuánto tiempo lleva cada persona, bloquear, suspender con motivo,
  archivar y restaurar. A los estudiantes con más de 8 semestres les aparece «Posible egreso» con su razón: es solo un
  consejo, nada cambia hasta que el administrador decide. Siempre quedan dos administradores activos.
- **Puntaje e incidencias:** el administrador registra incidencias y el puntaje baja según la regla; cada devolución a
  tiempo y completa suma 0,1.
- **Devolver un kit revisa su lista:** lo que no vuelve queda como faltante, con incidencia y aviso a la persona.
- **Modificar una reserva entera:** fechas, cantidades, artículos y unidades, con la disponibilidad recalculada y un
  correo a la persona con lo que cambió.
- **Avisos por correo:** reserva nueva, aprobada, rechazada, modificada, vencida y los dos recordatorios, visibles en
  «Avisos» (administrador) y «Mis avisos» (estudiante y profesor). En la demo no salen de verdad.
- **Ficha del artículo con calendario:** disponibilidad de los próximos 20 días hábiles; tocar un día arma la reserva con esas fechas.

### Mejoras
- La agenda del panel y del calendario va en una franja por hora, a todo el ancho, con cada retiro o devolución en una línea; abre en la hora actual o en la primera reserva.
- «En la calle» pasa a «Prestadas ahora»; en la cola, «hace 28 min» ya no se parte en dos líneas.
- El servidor de avisos se construye sin la sintaxis que Apps Script rechaza (`||=`), y el build falla si vuelve a aparecer.
- Al volver a abrir el portal después de ver una reserva, entra al inicio de la cuenta en vez de «Reserva no encontrada».
- `presentacion.html`: la presentación final (lo que entra, la demo y lo que puede venir después), junto al portal.
- **El Panel del día es un tablero:** tarjetas con lo urgente, la línea del día hora por hora, el estado de las reservas, los próximos días, lo que está en la calle y lo más pedido, y el trabajo en tres colas. Antes era una lista de texto.
- La identidad sigue el manual «We Want More» 2026 de la USFQ: negro y rojo del manual, titulares en Zalando Sans
  Expanded Black y textos en Helvetica Neue.
- El panel del día lista las reservas en curso, cada una con su «Registrar devolución».

### Pendiente
- Con cuentas reales, el inventario ya se guarda en Firebase (reglas probadas en el emulador; falta desplegarlas) y los correos no salen solos (D-21).
- Falta el logo del COCOA, que entrega Comunicación.

## v0.2.1 · El catálogo real del curso

### Novedades
- **El catálogo muestra los equipos reales de la bodega:** los 30 productos del catálogo demo del curso, con sus fotos,
  sus unidades y sus kits, leídos de Firebase. Si no hay conexión, el portal sigue con el catálogo de la demo.
- **Retiro por número de activo:** cada unidad se identifica por el número que la bodega ya usa, y el administrador ve
  su serie para comprobar lo que entrega.
- **Entrar es un clic:** la pantalla de inicio ofrece las tres cuentas demo (Estudiante, Profesor y Administrador).

### Mejoras
- La vista previa del prototipo se publica en una dirección temporal de Firebase.
- Las categorías se desplazan de lado en el teléfono, sin ensanchar la página.
- La plataforma ya puede guardar cuentas y reservas reales en Firebase; se encenderán cuando la bodega lo decida.

## v0.2.0 · Prototipo funcional (avance 3)

El primer prototipo de la plataforma de reservas de la Bodega COCOA, presentado al cliente el 2 de diciembre de 2026.

### Novedades
- **Portada** que explica lo que la plataforma propone, desde las decisiones del cliente.
- **Entrar** con el correo institucional o con una de las tres cuentas demo: Estudiante, Profesor y Administrador.
- **Catálogo** de equipos y espacios con disponibilidad, filtros y búsqueda.
- **Una sola reserva con varios artículos**, con fechas, motivo y un resumen antes de enviar.
- **Mis reservas**, con el estado de cada una siempre escrito.
- **Panel del día** para el administrador: aprobar o rechazar, asignar la unidad exacta por su código y ver el
  comprobante.
- **Retiro por código:** se escriben los códigos de las unidades para registrar lo que se entrega.
- **Identidad USFQ** en todo el sitio, en modo claro y oscuro, con el contraste de texto que pide la accesibilidad.

### Documentos
- El PRD con las decisiones del cliente del 11 de noviembre y del 2 de diciembre, las historias de usuario, una spec por
  funcionalidad, el sistema de diseño, la deuda técnica y el registro de la visita.

## v0.1.0 · Fundamentos (avances 1 y 2)

Las bases del proyecto, antes de escribir la primera pantalla.

- **El PRD** construido desde las fuentes del cliente, con sus decisiones de la visita del 11 de noviembre.
- **El sistema de diseño** (`DESIGN.md`) y el brand board de la primera identidad.
