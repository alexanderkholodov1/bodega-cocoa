# Spec · Etiquetas QR del inventario

**Historias:** H4.5 · **Trabajo:** [`inventario-kits-y-etiquetas`](../trabajo/inventario-kits-y-etiquetas.md) ·
**Código:** `prototipo/js/etiquetas.js`; se abre desde «Inventario» (`#/inventario?etiquetas=1`)

## Comportamiento

- Una etiqueta por pieza: cada unidad con su código, y una por lote en lo que se presta por cantidad. Los espacios no
  llevan.
- **Alcance:** todo el inventario, por tandas (categoría, tipo y «solo las que faltan imprimir») o una unidad,
  buscada por su código o su nombre. El formato de hoja (carta de 30 u 80, o rollo térmico) se elige aparte.
- Dice cuántas etiquetas son, cuántas ya se imprimieron antes y muestra la vista previa de las 18 primeras. Una tanda
  vacía explica por qué (ya se imprimieron todas, o no hay piezas con ese filtro).
- **«Marcar como impresas»** guarda la fecha de hoy para las de la pantalla, con «Deshacer». Si todas ya estaban
  impresas, el botón es «Marcar como sin imprimir», para reimprimir una dañada.
- **«Imprimir»** lleva el candado de lo que viene (D33): abre la ventana de trabajo a futuro. Los QR de la vista
  previa llevan por ahora al contacto del autor.

## Verificación

- Tanda «Trípodes», solo las que faltan: «Marcar las N como impresas» deja 0 y el texto de tanda vacía; «Deshacer» las
  devuelve.
- Una unidad impresa, elegida sola: el botón dice «Marcar como sin imprimir».
