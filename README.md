# Bodega COCOA

La plataforma para reservar los equipos y espacios de la Bodega COCOA (Colegio de Comunicación y Artes Contemporáneas)
de la USFQ: varios artículos en una sola reserva, disponibilidad real y la unidad exacta por su código.

- **Integrante:** Alexander Kholodov (proyecto individual)
- **Materia:** Desarrollo Web 3, proyecto final · **Cliente:** Santiago y Luis Daniel, Bodega COCOA
- **Estado:** entrega final del 16 de diciembre de 2026. El catálogo es el completo de la bodega (508 productos, 965
  unidades, 81 kits), leído de Firebase. Dos casas a la vez, con el mismo código (ver «Cuentas»).
- **Aplicación desplegada (producción, cuentas reales):** https://bodega-cocoa.web.app/app.html · portada
  https://bodega-cocoa.web.app/. Se entra solo con cuentas que crea la bodega; sin datos inventados. La cuenta de
  administrador para la revisión se entrega en D2L, nunca en el repositorio.
- **Demostración (cuentas demo y datos de ejemplo):** https://bodega-cocoa--avance-5xx4dgul.web.app/app.html (canal de
  vista previa de Firebase Hosting; vence el 15 de enero de 2027) · presentación
  https://bodega-cocoa--avance-5xx4dgul.web.app/presentacion-nueva.html.

## Cómo ejecutarlo

La aplicación es HTML, CSS y JavaScript sin compilar ni dependencias. Necesita Node 20 o más nuevo solo para servirla
y para los scripts.

```sh
npm run servir      # abre http://127.0.0.1:5190/ (portada) y http://127.0.0.1:5190/app.html (portal)
npm run verificar   # sintaxis, enlaces, identidad, credenciales y catálogo fuera; correr antes de cada push
```

En la demostración (el enlace temporal y el equipo local), la portada y la página de entrar tienen tres **cuentas demo**: Estudiante (Camila Ortega), Profesor (Andrés Vela) y
Administrador (Paula Andrade); se entra con un clic. «Reiniciar la demostración» vuelve a los datos iniciales. Las
personas, sus números y sus reservas son inventados; los artículos, sus códigos y sus fotos son los del catálogo.

**El catálogo.** El portal lee de Firestore (proyecto `bodega-cocoa`) el catálogo completo que entregó el profesor el
14 de diciembre. Si Firebase no responde, lo dice y ofrece reintentar: nunca muestra artículos inventados. El catálogo
(datos reales de la bodega) no está en el repositorio: se guarda fuera, en `Proyecto final/catalogo_completo/`, y la
llave de administrador en `private/`, también fuera.

```sh
npm run importar -- "<carpeta>/catalogo_completo" --llave "<carpeta>/private/<llave>.json"   # carga o restaura el catálogo
CATALOGO="<carpeta>/catalogo_completo" npm run servir                                        # sirve también sus fotos
npm run crear-cuenta -- <correo USFQ> "<nombre>" admin --llave "<llave>.json"                # da de alta a alguien
npm run vista-previa   # publica la demostración en la URL de vista previa de Firebase (30 días)
firebase deploy --only hosting --project bodega-cocoa   # publica la producción (antes: node scripts/preparar-publicacion.mjs)
npm run emulador       # para probar sin tocar los datos reales: npm run probar-reglas
npm run probar-avisos  # el servidor de avisos contra el emulador; npm run construir-avisos arma su versión de Apps Script
```

**Cuentas.** `PRODUCCION` (`prototipo/js/firebase.js`) decide por el sitio: en `bodega-cocoa.web.app` se entra solo
con cuentas reales (Firebase Auth y Firestore), sin cuentas demo ni datos de ejemplo; en el enlace temporal y en el
equipo local está la demostración (`?modo=real` prueba la producción en el equipo local). La bodega da de alta a cada
persona desde «Cuentas» con una contraseña inicial que le entrega en mano; la persona la cambia en «Mi perfil». Los
correos de confirmación y de recuperar la contraseña no entran en esta versión (candado): Outlook de la USFQ filtra los
correos de Firebase. Detalle en [`docs/activacion.md`](docs/activacion.md).

**Recorrido principal (demostración):** como Estudiante, añade dos artículos del catálogo a tu reserva, escribe el motivo y envía.
Pulsa «Verla llegar a la bodega, como administrador»: en la reserva nueva, apruébala y mira el comprobante. En «Listas
para retirar», abre la reserva de Lucía Mena y escribe el número de activo de cada unidad para registrar el retiro.

## Documentos

| Archivo | Contenido |
| --- | --- |
| [`docs/prd/prd.md`](docs/prd/prd.md) | El PRD, con el alcance priorizado y las decisiones fechadas del cliente (11 de noviembre y 2 de diciembre) y del autor (hasta el 16 de diciembre) |
| [`docs/backlog/`](docs/backlog/) | Las historias de usuario de cada épica, con criterios DADO / CUANDO / ENTONCES |
| [`docs/specs/`](docs/specs/) | Una spec por cada funcionalidad implementada |
| [`DESIGN.md`](DESIGN.md) y [`docs/diseno/brand-board.html`](docs/diseno/brand-board.html) | El sistema de diseño y el brand board, con la identidad USFQ 2026 |
| [`AGENTS.md`](AGENTS.md) | Las reglas del proyecto para el agente |
| [`docs/deuda-tecnica.md`](docs/deuda-tecnica.md) | Los atajos y lo que falta, al día |
| [`docs/visitas/2026-12-02.md`](docs/visitas/2026-12-02.md) | La presentación al cliente y cómo se resolvió cada pedido |
| [`docs/visitas/2026-12-15-observaciones-del-autor.md`](docs/visitas/2026-12-15-observaciones-del-autor.md) | La revisión del autor del 15 de diciembre: lo que vio y lo que decidió; los criterios quedaron en `docs/experiencia/` y el plan en `docs/trabajo/` |
| [`docs/visitas/2026-12-16-observaciones-del-autor.md`](docs/visitas/2026-12-16-observaciones-del-autor.md) | Las dos revisiones del autor del 16 de diciembre y cómo se resolvió cada pedido |
| [`docs/activacion.md`](docs/activacion.md) | Cómo está la producción con cuentas reales y qué falta (los avisos de reservas y los correos de cuenta) |
| [`CHANGELOG.md`](CHANGELOG.md) | Los cambios de cada versión |

## Estructura

```text
prototipo/            lo que se publica, tal cual
  index.html          portada pública: qué es, para quién, cómo se reserva, qué hay, horario y «Entrar»
  funcionalidades.html  las funciones de la plataforma, cada una con una pieza que se toca, y la compatibilidad
  app.html            entrar, el portal de cada cuenta y el panel del administrador
  presentacion-nueva.html   la presentación final
  css/                tokens.css (la identidad USFQ en variables), estilos.css y admin.css (componentes)
  js/                 app.js (portal), admin.js, paginas.js, panel.js, tabla.js, gestion.js (panel del administrador),
                      nube.js (Firestore y Auth), catalogo.js (el catálogo del curso), correos.js y reloj.js (avisos y
                      reglas por hora), exportar.js (Excel, CSV, PDF, .ics, PNG), ruta.js, data.js (solo la demo)
  img/                imagotipo USFQ, las imágenes de la presentación y las fotos libres de la portada y la entrada
                      (Wikimedia Commons, con créditos); en el catálogo, lo que no tiene foto lleva su dibujo (iconos.js)
servidor/             el servidor de avisos (Apps Script), con su lógica en nucleo.js
scripts/              servir, verificar, importar, crear cuentas, probar reglas y avisos, publicar
docs/                 PRD, backlog, specs, diseño, deuda, visitas y activación
firestore.rules       quién lee y escribe cada dato
```

Los datos del cliente (inventario, entrevistas, catálogo) van en `docs/fuentes/`, que está en `.gitignore`, o fuera del
repositorio: nunca entran al repositorio público, y `npm run verificar` falla si aparecen.
