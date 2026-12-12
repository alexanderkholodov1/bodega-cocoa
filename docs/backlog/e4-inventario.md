# E4 · Inventario

Aprobada de palabra en la presentación (D26). Desde el 12 de diciembre está en el panel del administrador, en la demo.

## H4.1 · Agregar un artículo que no está en el catálogo

**Como** administrador, **quiero** agregar un equipo, kit o espacio nuevo con sus unidades **para** que se pueda
reservar sin esperar una carga de Excel.

- Alcance §3.17 · Reglas 5, 6, 33 · Spec [`inventario.md`](../specs/inventario.md) · **Estado:** hecha en la demo (con cuentas reales falta guardarlo en Firebase, D-20)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | el formulario de artículo nuevo con nombre, categoría, tipo y foto | guardo | el artículo aparece en el catálogo y se puede reservar |
| 2 | un equipo con unidades | agrego tres códigos | el artículo muestra 3 unidades libres |
| 3 | un código que ya existe | intento guardarlo | el sistema lo advierte y no lo duplica |

## H4.2 · Marcar una unidad en mantenimiento o dañada

**Como** administrador, **quiero** sacar una unidad de circulación **para** que nadie la reserve mientras no sirve.

- Alcance §3.12 · Reglas 8, 9 · Spec [`inventario.md`](../specs/inventario.md) · **Estado:** hecha en la demo (D-20)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | una unidad libre | la marco en mantenimiento | deja de contar como libre hasta que la libero a mano |
| 2 | una unidad con reservas futuras | la marco dañada | el sistema me avisa de esas reservas para reasignarlas |

## H4.3 · Definir los accesorios de un kit

**Como** administrador, **quiero** la lista de pilas, cables y accesorios de cada kit **para** revisarla al recibirlo.

- Alcance §3.12 · Regla 5 · Specs [`inventario.md`](../specs/inventario.md) y [`cuentas.md`](../specs/cuentas.md) · **Estado:** hecha en la demo (D-20)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | un kit con su lista | registro su devolución | veo la lista para marcar lo que volvió |

## H4.4 · Cargar el inventario inicial

**Como** administrador, **quiero** cargar el inventario desde los archivos de Excel de la bodega **para** no
escribirlo a mano.

- Alcance §3.16 · Spec [`catalogo-del-curso.md`](../specs/catalogo-del-curso.md) · **Estado:** parcial (el catálogo
  demo del curso se carga en Firestore con un script; falta hacerlo desde el panel del administrador y con el
  inventario completo, D-13)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | los archivos del catálogo | ejecuto la carga | cada artículo aparece con sus unidades, sus kits y hasta dos fotos |
| 2 | el catálogo demo del curso (C) y la llave de administrador | ejecuto `npm run importar` con su carpeta | se cargan sus 7 tablas y el portal muestra sus 30 productos, sus kits y sus 34 fotos |
| 3 | una unidad con precio, fecha de compra, tarifa y proveedor | se carga | esos cuatro datos no se cargan: ninguna pantalla los necesita y un estudiante no debe leerlos |
| 4 | vuelvo a ejecutar la carga | termina | el catálogo queda como el original, sin duplicados (restaurar es volver a cargar) |
