# Observaciones del autor · 15 de diciembre de 2026

Alexander recorrió el portal desplegado (vista previa) como estudiante y como administrador, la víspera de la entrega
final. Repitió pedidos que ya había hecho (el 2 y el 13 de diciembre) y pidió que cada falla se entienda como una clase
de problema y se corrija en **toda** la página, no solo donde la señaló. Este archivo registra los criterios que salen de
sus observaciones, cada falla concreta, su causa y su estado.

## Criterios

Los criterios que salen de estas observaciones viven en [`docs/experiencia/`](../experiencia/), un archivo por criterio.
El plan aprobado vive en [`docs/trabajo/`](../trabajo/), un archivo por pieza, cada una con su estado. Este registro
cuenta lo que pasó ese día y no se edita después.

## Fallas concretas

| # | Dónde | Lo que vio | Causa |
| --- | --- | --- | --- |
| F1 | Catálogo | Un muro de 21 etiquetas de categoría que no escala y tapa los artículos; tardó en encontrar «Espacios» | Chips planos con todas las categorías |
| F2 | Catálogo | Los espacios mezclados con los objetos; los profesores necesitan su apartado | Los espacios eran una categoría más |
| F3 | Catálogo | Fotos grises vacías; había pedido íconos por categoría | El recuadro neutro de `photo()` |
| F4 | Catálogo | Fotos de stock mezcladas con las reales | Los espacios y el acceso usan fotos de Wikimedia |
| F5 | Unidades | Al desplazar, los números pasan por encima de la tabla | La columna fija del encabezado hereda un fondo transparente |
| F6 | Calendario | No cabe: barra de desplazamiento interna y hay que bajar para ver el resto | Alto fijo con `.cv-scroll` |
| F7 | Calendario | No se pueden agregar eventos ni registrar un retiro desde ahí | No existía |
| F8 | Artículo | «Libres ahora» no hace nada; «Prestadas ahora» saca a otra página sin forma de volver | Cifra sin enlace; enlace a la lista global |
| F9 | Artículo y unidades | Mantenimiento o prestadas vacías no dicen nada | Sin texto de lista vacía |
| F10 | Artículo y ficha | La disponibilidad es una cuadrícula irregular que no se lee como fechas | Celdas `auto-fill` |
| F11 | Cuentas | Parece que se suspende sola a la gente por egresar | Los dos únicos estudiantes con posible egreso de la demo eran también la suspendida y el bloqueado, sin autor ni motivo a la vista |
| F12 | Cuentas y reservas | No se puede calificar a nadie: ni por reserva ni en el perfil, ni ver qué compone el puntaje | El puntaje solo bajaba con incidencias |
| F13 | Reserva | «Registrar devolución» actúa sin preguntar y no se puede deshacer | Sin confirmación ni deshacer |
| F14 | Portada | La portada pública sigue siendo la presentación de funciones del avance anterior | `index.html` era esa presentación |
| F15 | Cabecera | Dice «Prototipo», tiene «Oscuro» y no hay menú ni ajustes | Cabecera del avance 3 |
| F16 | Todo | Saltos sin animación entre pantallas | Las transiciones solo existen en Chromium |
| F17 | Inventario | Se traba al entrar | Por medir |
| F18 | Panel | «Próximos 7 días» roto y la descarga es solo PNG | Leyenda que se envuelve; un solo formato |
| F19 | Todo | No hay «Volver» | No existía |
| F20 | Reservas por revisar | Botones asimétricos, uno blanco y otro negro, no alineados | `.btn` y `.btn-2` de distinta forma |
| F21 | Panel | Tocar un retiro o una devolución no lleva a ese día y hora del calendario | Enlazaba solo a la reserva |
| F22 | Reservas | Las pestañas Por revisar, Para retirar y En curso no se marcan al elegirlas | «Por revisar» marcada fija |
| F23 | Entrega | No hay botón para escanear con el teléfono | No existía |
| F24 | Todo, en WebKit (Safari) | Los títulos pierden su peso y se ven finos | La fuente de títulos no carga su grosor en ese motor (lo encontró el agente) |
| F25 | Todo, en el teléfono | Las pestañas se parten en tres líneas; las tablas cortan columnas | Pestañas de ancho fijo; tablas sin vista de tarjetas (lo encontró el agente) |
| F26 | Catálogo | Dibuja los 557 artículos de una vez: la página es interminable y pesada | Sin paginación (lo encontró el agente) |
| F27 | Cuentas | La demo tiene 8 cuentas; no muestra cómo se ve con 360 | Datos de ejemplo mínimos (lo encontró el agente) |
| F28 | Presentación y funciones | La compatibilidad con cualquier dispositivo y navegador no se vende como beneficio | No estaba (lo pidió el autor) |

## Decisiones del autor (15 de diciembre)

- **Bloqueo por devolución vencida:** se queda; el sistema bloquea a quien no devuelve a tiempo, como pidió el cliente.
  Es un ajuste del administrador en los ajustes avanzados del panel, que dice si se bloquea y después de cuánto tiempo;
  la demo muestra su valor predeterminado y cambiarlo llega en la versión completa (`todo-se-configura`). La pantalla
  nunca lo explica con jerga como «automático por la regla 30» (`sin-jerga-interna`).
- **Calificación:** la pone el administrador, a mano, cuando le entregan todo y la reserva termina (y en el perfil cuando
  quiera). El sistema solo aconseja con las cifras de esa reserva (cuánto se atrasó, qué faltó, qué volvió dañado) y el
  historial. El puntaje es el promedio, con historial y notas privadas, editables. Reemplaza la fórmula fija de la regla
  32 del PRD.
- **Íconos en botones:** solo en los botones sin texto (`botones-como-familia`).
- **Intervalos de descarga:** 7, 14 y 30 días, personalizado y todo el tiempo (`todo-se-descarga-a-eleccion`).
- **Modular, sin archivos compartidos:** la regla «Experiencia» de `AGENTS.md` apunta a la carpeta de criterios, sin
  contarlos ni numerarlos. Criterios y trabajo son un archivo cada uno, para que cientos de sesiones en paralelo no
  choquen en un mismo archivo.
- **Lo demás:** aprobó el plan tal como se propuso; quedó en [`docs/trabajo/`](../trabajo/). La pieza `base-comun` va
  primero porque las demás la usan.

## Para quien retome

- **Qué hacer:** toma una pieza de [`docs/trabajo/`](../trabajo/) cuyo `necesita` esté hecho.
- **Rama** `v0.2.1/toward-v0.3.0` (sin PR, por decisión del autor; nunca a `main`). Trabaja en tu propio worktree.
- **Hechos medidos el 15 de diciembre:** dibujar cada página del panel tarda 60 a 200 ms; lo que traba es la transición
  de pantalla. En local no hay fotos del catálogo (`prototipo/fotos-catalogo/` solo se copia al publicar, con
  `CATALOGO` apuntando a `Proyecto final/catalogo_completo/`); en la vista previa hay 246 reales y 307 artículos sin foto.
- **Probar en tres motores:** los navegadores de Playwright instalados en esta máquina (chromium 1248, firefox 1555,
  webkit 2370) corresponden a `playwright-core@1.64.0`; se instala fuera del repositorio (no es dependencia del proyecto).
- **Las cuentas reales siguen apagadas** (`CUENTAS_REALES = false`) y el dominio oficial no se publica: decisiones del
  autor.
