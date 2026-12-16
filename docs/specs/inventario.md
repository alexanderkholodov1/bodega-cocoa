# Spec · Inventario

**Historias:** H4.1, H4.2, H4.3 · **Reglas:** 5, 6, 8, 9, 33 · **Código:** `inventoryView()`, `articleForm()`, `setUnit()`,
`articuloNuevo()`, `reasignar()` y `buildItems()` en `prototipo/js/admin.js`; pestaña «Inventario» del administrador

## Comportamiento

- **Lo que se cambia no toca el catálogo de origen.** Los artículos nuevos, los estados de las unidades, las unidades
  agregadas, las cantidades, las ediciones y los artículos retirados viven en `S.inv`. `buildItems(catálogo, S.inv)`
  los junta cada vez: una importación nueva del catálogo del curso no pisa lo que hizo la bodega.
- **Totales:** artículos, unidades en servicio, en mantenimiento y dañadas. Búsqueda por nombre o área y filtro por categoría.
- **Agregar un artículo (H4.1):** nombre, tipo (equipo con unidades, por cantidad, kit o espacio), categoría, área,
  descripción, foto opcional (se reduce a 960 px en el navegador), códigos y lista de accesorios. Los códigos se
  escriben uno por línea o como prefijo y cantidad («FX6 ×3» crea FX6-01, FX6-02 y FX6-03). Un código que ya existe, o
  un nombre repetido, se advierte y no se guarda. Al guardar, el artículo ya se puede reservar.
- **Estado de cada unidad (H4.2):** en servicio, en mantenimiento o dañada. Fuera de servicio deja de contar como libre.
  Si la unidad tenía reservas, aparece un aviso con cada reserva y su persona; «Reasignar a otra unidad libre» cambia el
  código en las reservas aprobadas y avisa por correo a la persona. Una reserva ya en curso no se reasigna: la unidad
  está en manos de la persona y el aviso lo dice.
- **Lista del kit (H4.3):** se edita en el artículo (una línea por accesorio) y se revisa al devolver
  ([cuentas.md](cuentas.md) y `devolver()`).
- **Retirar del catálogo:** el artículo sale de lo que ve el estudiante y conserva su historial; se publica de nuevo con un clic.

## Datos

`S.inv = { extra: [], ustate: {código: estado}, added: {id: [unidades]}, qty: {id: n}, edits: {id: campos}, hidden: [ids] }`.
En la demo se guarda con el resto del estado en `localStorage`. Con cuentas reales vive en Firestore:

- `inventario/actual`: `{ v, inv (texto JSON de lo anterior, sin fotos), por, t }`. Sin datos de personas: lo lee cualquiera, como el catálogo; solo la bodega lo escribe, siempre con `v` + 1.
- `inventario-fotos/{id del artículo}`: `{ src }`, una foto por documento (límite de Firestore: 1 MiB; el portal la reduce hasta que quepa y la regla pone tope en 700 000 caracteres).
- `nube.guardarInventario(inv, { v })` va en una transacción: si otra persona de la bodega guardó antes, avisa («ya ves lo último: repite tu cambio») y vuelve a lo que hay en Firebase. Las fotos ya subidas no se reescriben.
- Reglas probadas con `npm run probar-reglas` (33 casos); falta desplegarlas al proyecto real.

- **Página de un artículo** (`#/articulo/ID`): arriba, las cifras Unidades, En la bodega, Prestadas ahora, En
  mantenimiento, Dañadas y Reservas. Las cinco primeras filtran ahí mismo la tabla de unidades (`u_ahora=libre|prestada|mant|danada`),
  se marcan al elegirlas y llevan la tabla a la vista; «Reservas» abre la lista de sus reservas. La tabla tiene el
  filtro «Ahora» (el estado de la unidad y dónde está). Si no queda ninguna, dice «Ninguna unidad así» y qué se filtró.
  Debajo, la disponibilidad de cuatro semanas (el calendario compartido con la ficha del catálogo).
- **Columna fija de las tablas:** su encabezado es opaco y queda encima al desplazar, en todas las tablas.

## Verificación

- En un Oculus, tocar «Prestadas ahora» deja la dirección con `u_ahora=prestada`, marca la cifra y filtra la tabla;
  «Dañadas» sin unidades dañadas dice «Ninguna unidad así · Ahora: Dañada».

- Abrir «Sony FX3», marcar FX3-01 en mantenimiento: aparece el aviso con BC-2603 y «Reasignar» la pasa a FX3-02.
- Agregar una unidad con un código que ya existe: el error lo dice y no se duplica.
- Agregar «Sony FX6» con «FX6 ×3»: aparece con 3 unidades y el estudiante la ve en el catálogo.
