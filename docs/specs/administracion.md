# Spec · Administración (panel, tablas, detalle, exportar)

**Historia:** H5.7 · **Código:** `prototipo/js/{ruta,tabla,exportar,panel,paginas,gestion}.js`, `prototipo/css/admin.css`

## Navegación
Cada pantalla es una dirección: `#/panel`, `#/reservas`, `#/reserva/ID`, `#/calendario`, `#/inventario`, `#/unidades`,
`#/articulo/ID`, `#/cuentas`, `#/cuenta/EMAIL`, `#/avisos`. Todo lo que se ve en una tabla (búsqueda `q`, orden `o`, página
`p`, tamaño `n` y cada filtro) está en la dirección, así que «atrás», los enlaces y los correos funcionan igual. Toda cifra
es un enlace a la lista que representa; cada persona, artículo y reserva nombrada es un enlace a su página. Ctrl K busca
en todo desde cualquier pantalla.

## Tablas (`tabla.js`)
Barra con búsqueda, **Filtros** (grupos con conteo; con más de 8 opciones, buscador propio; rango de fechas), **Columnas**
(se recuerdan por tabla), **Exportar**. Los filtros activos se ven como etiquetas que se quitan una a una. Selección de
filas con acciones en lote. Encabezado fijo, orden por columna, paginación y tamaño de página. Diseñada para miles de filas:
solo se dibuja la página visible.

## Exportar
Cada tabla exporta **lo que se ve** (con filtros y orden) o **todo**, o **lo seleccionado**, en Excel (`.xlsx` con encabezado
fijo y autofiltro), CSV con punto y coma (abre directo en Excel en español), CSV con comas, o PDF (tabla A4 con encabezado
repetido). El menú dice «N filas, M columnas». Extras por tabla: comprobantes de reservas (una hoja A4 por reserva, para
la planta de seguridad), fichas de inventario en PDF, calendario `.ics`, gráficas del panel en PNG. Los archivos se arman
en el navegador, sin dependencias ni servidor (`exportar.js`).

## Aspecto
Solo la paleta del manual 2026: rojo, negro y blanco, y una escala de grises. El estado se distingue por forma y texto, no por
tono (discontinua = en revisión, cuadro vacío = aprobada, cuadro lleno = en curso, rombo rojo = vencida, gris = cerrada).
Rojo solo para lo urgente y las acciones; franja negra para la cifra principal. Cabe en 1463×746 sin desplazarse.
