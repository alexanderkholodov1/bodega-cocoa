# Specs

Una spec por cada funcionalidad implementada en la aplicación. Cada una dice de qué historias sale, cómo se comporta,
qué datos usa, en qué parte del código vive y cómo se verifica.

| Spec | Historias | Pantalla |
| --- | --- | --- |
| [entrar.md](entrar.md) | H1.1, H1.2, H1.3 | `app.html`, sin sesión |
| [catalogo.md](catalogo.md) | H2.1 | Catálogo |
| [reserva.md](reserva.md) | H2.2, H2.3, H2.4, H5.3 | Catálogo, panel «Mi reserva» y pantalla de envío |
| [mis-reservas.md](mis-reservas.md) | H2.5 | Mis reservas |
| [panel-del-dia.md](panel-del-dia.md) | H3.1, H3.5, H5.1, H5.2, H5.5 | Panel del día |
| [administracion.md](administracion.md) | H5.7 | Panel, tablas, detalle y exportar del administrador |
| [aprobacion-y-comprobante.md](aprobacion-y-comprobante.md) | H3.2, H3.3 | Panel del día y comprobante |
| [retiro-por-codigo.md](retiro-por-codigo.md) | H3.4 | Panel del día, «Listas para retirar» |
| [catalogo-del-curso.md](catalogo-del-curso.md) | H2.7, H4.4 | Catálogo, con los datos del curso desde Firebase |
| [inventario.md](inventario.md) | H4.1, H4.2, H4.3 | Panel del administrador, «Inventario» |
| [cuentas.md](cuentas.md) | H1.4, H5.4, H5.6, H3.5 | Panel del administrador, «Cuentas» y devolución |
| [avisos.md](avisos.md) | reglas 26 a 29 | «Avisos» y «Mis avisos» |
| [modificar-reserva.md](modificar-reserva.md) | H3.1 (regla 19) | Panel del día, una solicitud abierta |
| [ficha.md](ficha.md) | §3.4 | Catálogo, «Ver ficha y fechas» |
| [portada.md](portada.md) | (la portada pública y las funciones) | `index.html`, `funcionalidades.html` |
| [calendario.md](calendario.md) | «Agregar desde el calendario» | Calendario del administrador y eventos de la bodega |
| [reportes.md](reportes.md) | H5.8 | Panel del administrador, «Reportes» |
| [etiquetas.md](etiquetas.md) | H4.5 | «Inventario», «Etiquetas QR» |
| [nueva-reserva.md](nueva-reserva.md) | H3.6 | «Nueva reserva» del administrador |
| [base-comun.md](base-comun.md) | «Mi perfil y mis ajustes», «Confirmar y deshacer» | Todas: menú ☰, ajustes, Volver, botones, confirmar y deshacer |

**Datos comunes a todas:** el catálogo sale de `prototipo/js/catalogo.js`: el catálogo completo del curso desde Firestore
([catalogo-del-curso.md](catalogo-del-curso.md)); si no responde, el portal lo dice y no inventa artículos. Lo demás (usuarios, reservas y
la reserva en armado) vive en `localStorage`, con la clave `bodega-cocoa-prototipo-v7:<fuente>`. Se siembra al primer
uso desde `prototipo/js/data.js`, con fechas relativas al día de hoy, y se reinicia con «Reiniciar la demostración». Dos pestañas
del mismo navegador se actualizan entre sí con el evento `storage`. Las personas y las reservas son inventadas; los
artículos, sus números de activo y sus series son los del catálogo del curso cuando sale de Firebase.

**Artículos en los pasos de verificación.** Los pasos que nombran artículos de la demo (Sony FX3, Zoom H6, Ronin) se
recorren con `app.html?catalogo=demo`. Con el catálogo de la bodega, cada papel de las reservas de ejemplo lo cumple el
artículo real que elige `elenco()` en `catalogo.js` (por ejemplo, «la grabadora» es la que tiene menos unidades).
