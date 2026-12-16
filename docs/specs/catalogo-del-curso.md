# Spec · Catálogo del curso desde Firebase

**Historias:** H2.7, H4.4 · **Reglas:** 5, 6, 8 · **Fuente:** C (el catálogo completo del 14 de diciembre) · **Código:** `prototipo/js/catalogo.js` (lectura y
conversión), `scripts/importar-catalogo.mjs` (carga), `firestore.rules`, `scripts/preparar-publicacion.mjs` y
`scripts/servir.mjs` (fotos), `firebase.json`

## Comportamiento

- Al abrir el portal (`app.html`), `cargarCatalogo()` lee un solo documento de Firestore, `catalogo/actual`: las
  tablas del catálogo compiladas por `npm run importar`, sin las series (una lectura por visita: el plan gratuito
  permite 50 000 al día). Las tablas completas, con las series, solo las lee la bodega. Si tiene productos, sobre las tarjetas una línea dice «Catálogo de la bodega: N artículos, leídos
  de Firebase». Si Firestore no responde en 8 segundos, falla o está vacío, el portal **no inventa artículos**: dice
  qué pasó («No pudimos leer el catálogo de la bodega…» o «El catálogo de la bodega todavía no está cargado») y ofrece
  «Reintentar». Solo `?catalogo=demo` muestra a propósito los artículos inventados; `?firebase=emulador` usa los
  emuladores locales.
- Las funciones (`funcionalidades.html`) siempre usan la demo: sus piezas cuentan historias de artículos concretos (los 17 visores).
- Las fichas de categoría son las categorías del catálogo que tienen productos, en orden alfabético, más «Sin
  categoría» (los 289 productos que no estaban publicados en la tienda web), «Kits» y «Espacios».
- **Productos:** uno por fila de `products`. Si tiene unidades en `assets`, es un artículo por unidades (sin las que
  están de baja; las de mantenimiento cuentan como no disponibles). Si no, es por cantidad, con la suma de sus
  `stock_items`. Su foto es la principal de `product_images`; sin foto, «Foto de la bodega, pronto». Si un producto
  tiene unidades con serie **y** stock (7 en el catálogo completo, D-22), se cuenta solo por sus unidades y su
  descripción lo avisa, para no contar dos veces.
- **Kits:** las filas de `kits` con el mismo nombre salvo el «#n» final son un solo artículo, con una unidad por kit
  (código `K` + su número de EZRentOut) y su contenido de `kit_items`. Si un kit no tiene filas en `kit_items`, su
  tarjeta dice «Contenido en la descripción» y la ficha muestra esa descripción (D-22).
- **Código de cada unidad:** el número de activo de EZRentOut (`legacy_id`), que tienen todas las unidades y que la bodega
  ya usa; muchas no tienen serie. En «Listas para retirar», cada unidad asignada muestra su serie
  debajo del código para comprobar; con una cuenta real, la serie viene de `assets`, que solo lee la bodega.
- **Espacios:** no están en el catálogo del curso; son los 5 del inventario de la bodega (PRD S12), definidos en
  `data.js`. Con cuentas reales, el administrador los crea desde «Inventario».
- **Reservas de ejemplo:** las mismas historias de la demo (una vencida, una por revisar, una lista para retirar…), con
  artículos reales: `elenco()` elige para cada papel un producto con unidades suficientes.
- Cada fuente guarda sus reservas aparte (`bodega-cocoa-prototipo-v5:firebase` y `…:demo`; la v5 (16 dic 2026) trajo las calificaciones a mano y 58 cuentas; la v4 empezó con el catálogo completo), y los artículos no se
  guardan en `localStorage`: una carga nueva del catálogo se ve al recargar.

## Datos

- **Tablas:** las del profesor, con sus mismos nombres y campos: `categories`, `products`, `assets`, `stock_items`,
  `product_images`, `kits`, `kit_items`. Un documento por fila, con el `id` de la fila como identificador. Así un
  adaptador de Supabase leería lo mismo sin cambiar `app.js`.
- **Lo que no se carga:** de cada unidad, `cost_price`, `purchased_on`, `daily_rate` y `vendor`; de los kits, los
  descuentos, las cuentas de carritos y los totales históricos (D-16).
- **Fotos:** `url` e `image_url` se calculan al cargar. En el proyecto real apuntan a `fotos-catalogo/<archivo>`, que
  `npm run servir` sirve desde la carpeta del catálogo y que la publicación copia junto al sitio (D-17); en los
  emuladores van a su Storage, en `catalogo/`, como en el bucket del profesor.
- **Reglas:** el catálogo se lee sin cuenta, como en el catálogo del curso (D-14), y nadie lo escribe desde la app:
  solo el script, con la llave de administrador. Una escritura sin llave responde 403.
- **Proyectos:** `bodega-cocoa` (Firestore en `nam5`, multirregión de EE. UU.) y, para probar sin tocar los datos
  reales, `demo-bodega-cocoa` en los emuladores (los proyectos `demo-*` no existen en la nube).
- El catálogo trae datos reales de la bodega y nunca entra al repositorio: vive fuera, en `Proyecto final/catalogo_completo/` (antes `Avance 3/catalogo_demo/`), y
  `npm run verificar` falla si alguno de sus archivos aparece en el árbol.

## Cómo se verifica

```sh
npm run importar -- "<carpeta>/catalogo_completo" --llave "<carpeta>/private/<llave>.json"   # 2 556 documentos
CATALOGO="<carpeta>/catalogo_completo" npm run servir                                   # http://127.0.0.1:5190/app.html
npm run vista-previa                                       # o en la URL temporal de vista previa, con las fotos
```

1. Entrar como Estudiante: la línea «Catálogo de la bodega: 552 artículos, leídos de Firebase», 17 categorías más
   «Sin categoría», «Kits» y «Espacios».
2. Ninguna foto rota: los productos sin foto dicen «Foto de la bodega, pronto».
3. Buscar «MDR-7506»: cuenta sus 16 unidades con código y su descripción avisa del stock sin serie.
4. «Kits»: los kits sin contenido en `kit_items` dicen «Contenido en la descripción».
5. Añadir dos artículos, enviar, «Verla llegar a la bodega», aprobar: el comprobante muestra cada unidad por su número
   de activo.
6. «Listas para retirar» › Lucía Mena: escribir el número de activo de cada unidad dice «Coincide».
7. Sin red (o con Firestore vacío), el portal muestra el error y «Reintentar», nunca artículos inventados.
8. En celular (390 px), las categorías se deslizan en una fila y la página no se mueve de lado.

Recorrido hecho el 2 de diciembre de 2026 con capturas en claro, en oscuro y a 390 px: en local con los emuladores,
en local con el proyecto real y en la vista previa publicada.

Catálogo completo verificado el 15 de diciembre de 2026 en local contra el proyecto real (pasos 1 a 5 y 7, y el panel del
administrador con sus 557 artículos).
