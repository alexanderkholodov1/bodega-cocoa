# Reunión 2 con el cliente · notas entregadas el 15 de diciembre de 2026

Alexander dejó estas notas el 15 de diciembre en `apuntes_reunion_2.txt` (fuera del repositorio): lo que Santiago y Luis
Daniel, de la Bodega COCOA, observaron del portal, y sus propias observaciones como autor. Este registro las ordena por
lugar y dice con qué criterio de [`docs/experiencia/`](../experiencia/) choca cada una; el plan vive en
[`docs/trabajo/`](../trabajo/), una pieza por archivo. Se escribe una vez y no se edita.

## Vista del administrador

| Dónde | Lo que pidió el cliente | Criterio |
| --- | --- | --- |
| Modificar reserva | Buscar el artículo, no solo elegir de una lista | `filtros-que-escalan` |
| Modificar reserva | Al quitar algo de «Qué se presta» se guardaba sin aviso al estudiante; los cambios se juntan y se guardan con «Guardar cambios», con un solo correo | `confirmar-y-deshacer` |
| Modificar reserva | Se puede modificar también en el momento de la entrega | `se-actua-donde-se-ve` |
| Reservas | «12 total» no dice de qué | `sin-jerga-interna` |
| Reservas | Falta el botón para que el administrador cree una reserva | `se-actua-donde-se-ve` |
| Estados | «Por revisar» pasa a «Por aprobar» | `sin-jerga-interna` |
| Calendario | Colores por tipo: retiros en rojo, por aprobar, etc., para leerlo de un vistazo | `lo-elegido-se-ve` |
| Inventario | Etiquetas QR impresas y pegables para cada pieza; imprimir todo el inventario, por tandas o por unidad, y ver cuáles ya se imprimieron | `el-administrador-decide` |
| Nuevo artículo | Aconsejar el código; el registro principal es el QR, para no confundir el trípode FX-6 con la cámara FX-6 | `el-administrador-decide` |
| Accesorios | Un accesorio puede estar conectado a otros equipos (el trípode con la cámara) | `todo-enlaza-a-su-detalle` |
| Reportes | Del semestre y de cualquier periodo: quién más rentó, qué más salió, qué se dañó (rotación) | `todo-se-descarga-a-eleccion` |
| Semestres | El formato no es el de la universidad | `sin-jerga-interna` |
| Cuentas | Escribir y buscar en lugar de una lista larguísima | `filtros-que-escalan` |
| Cuentas | Quien olvidó la contraseña la cambia solo | `el-administrador-decide` |
| Cuentas | Al crear una cuenta llega un correo para cambiar la contraseña, y el administrador ve si ya la cambió | `lo-elegido-se-ve` |
| Inventario | Distinguir unidad suelta, kit y consumible | `lo-elegido-se-ve` |
| Inventario | Agregar un kit nuevo de forma cómoda, sin tantas listas | `filtros-que-escalan` |

## Vista del estudiante

| Dónde | Lo que pidió el cliente | Criterio |
| --- | --- | --- |
| Reserva | El motivo es opcional; hoy se exige sin decir por qué no se envía | `confirmar-y-deshacer` |
| Reserva | Aumentar unidades con un «+» una vez agregadas | `se-actua-donde-se-ve` |
| Reserva | No cabe: hay que bajar hasta el final para enviar | `cabe-al-llegar` |
| Comprobante | Un QR con el que Santiago apruebe directo si el estudiante llega en persona | `se-actua-donde-se-ve` |
| Mis reservas | Quitar «1 min desde que enviaste», que invita a reclamar | `sin-jerga-interna` |
| Fechas | Elegir fechas es manual, tedioso y poco interactivo | `se-actua-donde-se-ve` |
| Espacios | El estudiante reserva una sola computadora; solo los profesores eligen varias o el espacio completo | `el-administrador-decide` |
| Espacios | Hay espacios solo para profesores, como el H104 | `todo-se-configura` |

Datos del cliente: la universidad pone códigos de barras de activo a algunos equipos, no a todos, y los números de
unidad están escritos en cinta de papel (masking).

## Observaciones del autor

- Todo lo que no entra en esta versión está en la página, tal como se vería, marcado con un candado rojo que dice que
  se desbloquea si se sigue trabajando con el autor; nunca «no funciona» ni «en construcción». Los QR se ven como en la
  versión completa y por ahora llevan al LinkedIn del autor.
- La portada lleva el contacto del autor de la página, y el portal lo muestra como soporte técnico (por ejemplo, para
  pedir la migración de los datos del sistema anterior).
- La presentación se corrige al final, cuando él lo confirme: lo importante de lo que viene (QR, impresión, bot de
  WhatsApp, panel avanzado configurable), lo que ya hay (accesibilidad, base de datos con cuentas y archivos, desplegado
  y usable ya), la migración del sistema anterior en un paso, y las pruebas con usuarios de COCOA si se sigue
  trabajando.
- Producción (con la cuenta de administrador de Santiago) se publica después; ahora el trabajo es la versión de
  demostración, con datos sintéticos de avisos y reservas.
