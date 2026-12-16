# AGENTS.md · Bodega COCOA

Las reglas del proyecto para el agente que lo construye. Léelas antes de tocar nada.

## Qué es

La plataforma de reservas de equipos y espacios de la Bodega COCOA de la USFQ. El cliente (Santiago y Luis Daniel)
decide; lo que dijo pesa más que cualquier otro documento. Todo en español; las horas en formato de 24 horas.

## Stack

- **Stack:** HTML, CSS y JavaScript de módulos, sin framework ni compilación; sin librerías de terceros en el navegador
  (Excel, PDF e imágenes los arma `prototipo/js/exportar.js`). Datos en Firebase (Firestore y Authentication) en el
  proyecto `bodega-cocoa`, plan gratuito. `PRODUCCION` (`prototipo/js/firebase.js`) decide por el sitio: en
  `bodega-cocoa.web.app`, solo cuentas reales; en el enlace temporal y en el equipo local, cuentas demo y `localStorage`.
  Avisos por correo: Apps Script (`servidor/`), sin plan Blaze. Node 20+ para servir, verificar y los scripts.
- **Publicación:** la demostración se publica en el canal de vista previa de Firebase Hosting (`npm run vista-previa`,
  una URL temporal `bodega-cocoa--avance-….web.app` que vence a los 30 días). El dominio oficial `bodega-cocoa.web.app`
  es la producción (publicada el 16 de diciembre) y nunca se publica ahí sin la palabra del autor.

## Estructura

- `prototipo/`: lo que se publica, tal cual. `index.html` es la portada; `app.html`, entrar y el portal.
  - `css/tokens.css`: la identidad USFQ en variables. Es el único lugar donde viven los colores, tipografías y radios.
  - `css/estilos.css`: los componentes; solo usan variables de `tokens.css`.
- `prototipo/js/`: `app.js` (portal y eventos), `admin.js`, `paginas.js`, `panel.js`, `tabla.js`, `gestion.js`,
  `nube.js` (Firestore), `catalogo.js`, `correos.js`, `reloj.js`, `exportar.js`, `ruta.js`, `data.js` (solo demo).
- `servidor/`: el servidor de avisos (`nucleo.js` y su versión para Apps Script).
- `docs/prd/prd.md`: el PRD. `docs/backlog/`: historias. `docs/specs/`: una spec por funcionalidad.
- `DESIGN.md` y `docs/diseno/brand-board.html`: el sistema de diseño. `docs/experiencia/`: los criterios de experiencia de toda pantalla, uno por archivo. `docs/trabajo/`: el trabajo en curso, una pieza por archivo.
- `docs/deuda-tecnica.md`, `docs/visitas/`.
- `docs/fuentes/`: los archivos del cliente; está en `.gitignore` y nunca entra al repositorio.

## Comandos

```sh
npm run servir | verificar | importar | crear-cuenta | emulador | probar-reglas | probar-avisos | construir-avisos | vista-previa
```

## Flujo de trabajo

1. **Historia primero.** Cada pantalla sale de una historia de `docs/backlog/` con criterios DADO / CUANDO / ENTONCES,
   que cita su funcionalidad (PRD §3) y sus reglas (PRD §4). Si no existe, se escribe antes de programar.
2. **Spec después.** Cada funcionalidad tiene su spec en `docs/specs/`: comportamiento, datos, dónde vive el código y
   cómo se verifica. Se actualiza en el mismo commit que el código.
3. **Implementar** siguiendo `DESIGN.md`. Toda pieza nueva usa los componentes de §7 y las variables de `tokens.css`:
   cuadrada, sin sombras, borde de 1 px, rojo solo para actuar. Nunca un color, una fuente o un radio escrito a mano.
4. **Verificar** en el navegador cada criterio de la historia, en claro y en oscuro, en escritorio y a 390 px de ancho, y
   correr `npm run verificar`. Lo que falte o se atajó va a `docs/deuda-tecnica.md`.

## Reglas

- **El administrador decide.** Ninguna automatización da de baja, archiva, bloquea ni rechaza por su cuenta: sugiere y
  el administrador actúa (PRD reglas 34 y 35, decisión D25). Las únicas transiciones automáticas son las que el PRD
  escribe como tales (reglas 18, 23, 25 y 30).
- **Datos:** solo datos inventados en el repositorio. Nada del cliente (nombres reales, inventario, fotos de la bodega,
  correos) en un archivo que se suba. Ninguna llave ni credencial en el repositorio.
- **Una sola identidad:** la USFQ. El cliente descartó la otra dirección el 2 de diciembre; `npm run verificar` falla
  si vuelve a aparecer en el prototipo o en el diseño.
- **Experiencia:** toda pantalla cumple los criterios de [`docs/experiencia/`](docs/experiencia/), uno por archivo. Un criterio nuevo es un archivo nuevo, sin número, y desde ese momento vale para todo el portal; esta regla no cambia. Una falla se corrige como clase de problema en todo el portal, no solo donde se señaló.
- **Trabajo en curso:** una pieza por archivo en [`docs/trabajo/`](docs/trabajo/), con su estado en el encabezado; nunca una tabla compartida que varias sesiones editan a la vez.
- **Accesibilidad:** texto con 4,5:1 de contraste como mínimo, foco visible, todo usable con teclado, el estado siempre
  escrito y no solo en color.
- **Git:** se trabaja en la rama del hito en curso (`vX.Y.Z/toward-…`); nunca se sube directo a `main`. Commits pequeños,
  en inglés, que funcionan.
