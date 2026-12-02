# Spec · Catálogo del curso desde Firebase

**Historias:** H2.7, H4.4 · **Reglas:** 5, 6, 8 · **Fuente:** C · **Código:** `prototipo/js/catalogo.js` (lectura y
conversión), `scripts/importar-catalogo.mjs` (carga), `firestore.rules` y `storage.rules`, `firebase.json` (emuladores)

## Comportamiento

- Al abrir el portal (`app.html`) en esta máquina, `cargarCatalogo()` busca el emulador de Firestore en `127.0.0.1:8080`.
  Si responde y tiene productos, el catálogo sale de ahí y, sobre las tarjetas, una línea dice «Catálogo demo del
  curso: N artículos, leídos de Firebase». Si no responde, está vacío o falla, el portal usa el catálogo inventado de
  la demo, sin errores a la vista. `?catalogo=demo` fuerza la demo. Fuera de esta máquina usa siempre la demo hasta
  que haya permiso para publicar (D-13).
- La portada (`index.html`) siempre usa la demo: sus piezas cuentan historias de artículos concretos (los 17 visores).
- Las fichas de categoría son las categorías del catálogo que tienen productos, en orden alfabético, más «Kits» y
  «Espacios».
- **Productos:** uno por fila de `products`. Si tiene unidades en `assets`, es un artículo por unidades (sin las que
  están de baja; las de mantenimiento cuentan como no disponibles). Si no, es por cantidad, con la suma de sus
  `stock_items`. Su foto es la principal de `product_images`; sin foto, «Foto de la bodega, pronto».
- **Kits:** las filas de `kits` con el mismo nombre salvo el «#n» final son un solo artículo, con una unidad por kit
  (código `K` + su número de EZRentOut) y su contenido de `kit_items`.
- **Código de cada unidad:** el número de activo de EZRentOut (`legacy_id`), que tienen las 100 unidades y que la bodega
  ya usa; la serie falta en 19 y llega a 35 caracteres. En «Listas para retirar», cada unidad asignada muestra su serie
  debajo del código para comprobar.
- **Espacios:** no están en el catálogo del curso; son los de la demo (D-15).
- **Reservas de ejemplo:** las mismas historias de la demo (una vencida, una por revisar, una lista para retirar…), con
  artículos reales: `elenco()` elige para cada papel un producto con unidades suficientes.
- Cada fuente guarda sus reservas aparte (`bodega-cocoa-prototipo-v3:firebase` y `…:demo`), y los artículos no se
  guardan en `localStorage`: una carga nueva del catálogo se ve al recargar.

## Datos

- **Tablas:** las del profesor, con sus mismos nombres y campos: `categories`, `products`, `assets`, `stock_items`,
  `product_images`, `kits`, `kit_items`. Un documento por fila, con el `id` de la fila como identificador. Así un
  adaptador de Supabase leería lo mismo sin cambiar `app.js`.
- **Lo que no se carga:** de cada unidad, `cost_price`, `purchased_on`, `daily_rate` y `vendor`; de los kits, los
  descuentos, las cuentas de carritos y los totales históricos (D-16).
- **Fotos:** en Storage, sueltas en `catalogo/`, como en el bucket del profesor; `url` e `image_url` se calculan al
  cargar.
- **Reglas:** Firestore solo deja leer el catálogo a una cuenta que entró y nadie escribe desde la app; el portal entra
  como anónimo en el emulador (D-14). Storage deja leer `catalogo/` sin cuenta, para que las fotos se vean en `<img>`.
- **Proyecto:** `demo-bodega-cocoa`. Los proyectos `demo-*` solo existen en los emuladores: ni el script ni el portal
  pueden escribir en el proyecto real `bodega-cocoa`.
- El catálogo trae datos reales de la bodega y nunca entra al repositorio: vive fuera, en `Avance 3/catalogo_demo/`, y
  `npm run verificar` falla si alguno de sus archivos aparece en el árbol.

## Cómo se verifica

```sh
npm run emulador                                   # terminal 1: Auth, Firestore y Storage locales (UI en :4000)
npm run importar -- "../Avance 3/catalogo_demo"     # terminal 2: 210 documentos y 34 fotos
npm run servir                                     # http://127.0.0.1:5190/app.html
```

1. Entrar como Estudiante: la línea «leídos de Firebase», 15 fichas de categoría y 33 artículos más los espacios.
2. Las 30 fotos cargan; los productos sin foto dicen «Foto de la bodega, pronto».
3. Añadir la Sony PXW-Z90V y el Avenger Steel Baby Stand, enviar, «Verla llegar a la bodega», aprobar: el comprobante
   muestra la unidad por su número de activo y el soporte como «1 u.».
4. «Listas para retirar» › Lucía Mena: cada unidad muestra su serie; escribir el número de activo dice «Coincide».
5. Apagar el emulador y recargar: el portal vuelve a la demo, con sus 15 artículos.
6. En celular (390 px), las categorías se deslizan en una fila y la página no se mueve de lado.

Recorrido hecho el 2 de diciembre de 2026 con capturas en claro, en oscuro y a 390 px.
