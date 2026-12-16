# Cómo se resolvió cada pedido de la reunión 2 (15 de diciembre de 2026)

Lo que pidieron Santiago y Luis Daniel en la reunión 2
([`2026-12-15-reunion-2-con-el-cliente.md`](2026-12-15-reunion-2-con-el-cliente.md)), con su estado y dónde se ve.
Lo que lleva el candado rojo de «Trabajo a futuro» (PRD D33) se ve completo en la página y queda para la siguiente
etapa.

## Vista del administrador

| Pedido | Estado | Dónde se ve |
| --- | --- | --- |
| Buscar el artículo al modificar una reserva | Hecho | [`modificar-reserva.md`](../specs/modificar-reserva.md) |
| Los cambios se juntan y se guardan con «Guardar cambios», con un solo correo | Hecho (PRD D32): sin cambios no se envía nada; rigen las mismas reglas que al reservar | [`modificar-reserva.md`](../specs/modificar-reserva.md) |
| Modificar también en el momento de la entrega | Hecho; lo ya retirado no cambia de unidad | [`reservas-entrega-y-devolucion`](../trabajo/reservas-entrega-y-devolucion.md) |
| «12 total» no dice de qué | Hecho: cada cifra dice qué cuenta | [`reservas-del-administrador`](../trabajo/reservas-del-administrador.md) |
| Botón para que la bodega cree una reserva | Hecho: «Nueva reserva» en Reservas, el panel y el calendario | H3.6 · [`nueva-reserva.md`](../specs/nueva-reserva.md) |
| «Por revisar» pasa a «Por aprobar» | Hecho (PRD D32) | En todo el portal |
| Calendario por colores | Hecho (PRD D30), con su leyenda | [`calendario.md`](../specs/calendario.md) |
| Etiquetas QR por tandas o por unidad, y cuáles ya se imprimieron | Hecha la preparación y el registro de impresas; **imprimir, con candado** | H4.5 · [`etiquetas.md`](../specs/etiquetas.md) |
| Aconsejar el código al crear un artículo; el registro principal es el QR | Hecho: el código sugerido distingue el trípode FX6 (TRI-FX6) de la cámara (CAM-FX6); **el registro con QR, con candado** | [`inventario.md`](../specs/inventario.md) |
| Un accesorio conectado a otros equipos | Hecho | [`inventario-y-articulo`](../trabajo/inventario-y-articulo.md) |
| Reportes del semestre y de cualquier periodo | Hecho (PRD D31): quién más rentó, qué más salió con su rotación, qué volvió tarde, qué se dañó y qué faltó; en Excel, CSV y PDF | H5.8 · [`reportes.md`](../specs/reportes.md) |
| Semestres en el formato de la USFQ | Hecho (PRD D31) | Reportes y Cuentas |
| Buscar cuentas escribiendo | Hecho, también al crear una cuenta (avisa si ya existe una parecida) | [`cuentas.md`](../specs/cuentas.md) |
| Quien olvidó la contraseña la cambia solo; el correo al crear la cuenta; ver si ya la cambió | Hecho en el código; sale con las cuentas reales (D-15) | [`cuentas-y-contrasenas`](../trabajo/cuentas-y-contrasenas.md) |
| Distinguir unidad suelta, kit y consumible | Hecho | [`inventario.md`](../specs/inventario.md) |
| Agregar un kit cómodo, sin tantas listas | Hecho: se busca cada equipo y se pone cuántos van | H4.3 · [`inventario.md`](../specs/inventario.md) |

## Vista del estudiante

| Pedido | Estado | Dónde se ve |
| --- | --- | --- |
| El motivo es opcional | Hecho | [`reserva.md`](../specs/reserva.md) |
| «+» para aumentar unidades | Hecho | [`reserva.md`](../specs/reserva.md) |
| Enviar sin bajar hasta el final | Hecho: el botón queda a la vista | [`reservar-como-estudiante`](../trabajo/reservar-como-estudiante.md) |
| QR del comprobante para aprobar en persona | Hecho: la reserva por aprobar le muestra su QR al estudiante; **escanearlo desde el panel, con candado** | [`aprobacion-y-comprobante.md`](../specs/aprobacion-y-comprobante.md) |
| Quitar «1 min desde que enviaste» | Hecho | [`mis-reservas.md`](../specs/mis-reservas.md) |
| Elegir fechas de forma interactiva | Hecho: calendario en la reserva y en la ficha de cada artículo | [`ficha.md`](../specs/ficha.md) |
| Una computadora por estudiante; los profesores eligen varias o el espacio | Hecho | [`reserva.md`](../specs/reserva.md) |
| Espacios solo para profesores, como el H104 | Hecho | [`ficha.md`](../specs/ficha.md) |

## Observaciones del autor

| Observación | Estado |
| --- | --- |
| Lo que no entra, completo y con candado rojo («Trabajo a futuro») | Hecho (PRD D33) |
| Contacto del autor en la portada y como soporte técnico | Hecho: correo, LinkedIn y portafolio |
| La presentación final | Hecha: `prototipo/presentacion-nueva.html` |
| Producción con cuentas reales | Publicada el 16 de diciembre con la cuenta de administrador de la bodega (D-15 y D-23 saldadas) |
