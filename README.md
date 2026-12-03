# Bodega COCOA

La plataforma para reservar los equipos y espacios de la Bodega COCOA (Colegio de Comunicación y Artes Contemporáneas)
de la USFQ: varios artículos en una sola reserva, disponibilidad real y la unidad exacta por su código.

- **Integrante:** Alexander Kholodov (proyecto individual)
- **Materia:** Desarrollo Web 3, proyecto final · **Cliente:** Santiago y Luis Daniel, Bodega COCOA
- **Estado:** prototipo funcional presentado al cliente el 2 de diciembre de 2026 (avance 3)
- **Vista previa:** https://bodega-cocoa--avance-5xx4dgul.web.app (temporal, vence el 1 de enero de 2027). El dominio
  oficial `https://bodega-cocoa.web.app` queda para la versión terminada.

## Cómo ejecutarlo

El prototipo es HTML, CSS y JavaScript sin compilar ni dependencias. Necesita Node 20 o más nuevo solo para servirlo.

```sh
npm run servir      # abre http://127.0.0.1:5190/ (portada) y http://127.0.0.1:5190/app.html (portal)
npm run verificar   # sintaxis, enlaces, identidad, credenciales y catálogo fuera; correr antes de cada push
```

En la portada o en la página de entrar hay tres **cuentas demo**: Estudiante (Camila Ortega), Profesor (Andrés Vela) y
Administrador (Paula Andrade). También se entra con un correo de la demo, por ejemplo
`camila.ortega@estud.usfq.edu.ec` y cualquier contraseña. «Reiniciar la demostración» vuelve a los datos iniciales.
Todas las personas, códigos y números son inventados.

**Con el catálogo del curso.** El portal lee el catálogo demo que entregó el profesor de Firestore, en el proyecto
`bodega-cocoa`; sin respuesta, usa el catálogo inventado de la demo. El catálogo (datos reales de la bodega) no está en
el repositorio: se guarda fuera, en `Avance 3/catalogo_demo/`, y la llave de administrador en `../private/`.

```sh
npm run importar -- "../Avance 3/catalogo_demo" --llave "../private/<llave>.json"   # carga o restaura el catálogo
npm run crear-cuenta -- <correo USFQ> "<nombre>" admin --llave "../private/<llave>.json"   # da de alta a alguien
npm run vista-previa   # publica en una URL temporal de Firebase (30 días), nunca en el dominio oficial
npm run emulador       # opcional, para probar las reglas: npm run probar-reglas (?firebase=emulador en el portal)
```

**Cuentas.** Mientras sea una demostración, se entra solo con las tres cuentas demo, con un clic (decisión del autor,
2 de diciembre). Las cuentas reales (Firebase Auth, alta desde «Cuentas», «Activar mi cuenta») están hechas y probadas
en el proyecto real, apagadas con `CUENTAS_REALES = false` en `prototipo/js/app.js`.

**Recorrido principal:** como Estudiante, añade la Sony FX3 y el Micrófono Shure SM7B, escribe el motivo y envía. Pulsa
«Verla llegar a la bodega, como administrador»: en el panel del día ábrela, apruébala y mira el comprobante. En «Listas
para retirar», abre la reserva de Lucía Mena y escribe los códigos de las unidades para registrar el retiro.

## Documentos

| Archivo | Contenido |
| --- | --- |
| [`docs/prd/prd.md`](docs/prd/prd.md) | El PRD, con las decisiones del cliente del 11 de noviembre y del 2 de diciembre |
| [`docs/backlog/`](docs/backlog/) | Las historias de usuario de cada épica, con criterios DADO / CUANDO / ENTONCES |
| [`docs/specs/`](docs/specs/) | Una spec por cada funcionalidad implementada |
| [`DESIGN.md`](DESIGN.md) y [`docs/diseno/brand-board.html`](docs/diseno/brand-board.html) | El sistema de diseño y el brand board, con la identidad USFQ |
| [`AGENTS.md`](AGENTS.md) | Las reglas del proyecto para el agente |
| [`docs/deuda-tecnica.md`](docs/deuda-tecnica.md) | Los atajos del prototipo y lo que falta |
| [`docs/visitas/2026-12-02.md`](docs/visitas/2026-12-02.md) | El registro de la presentación al cliente |

## Estructura

```text
prototipo/            lo que se publica, tal cual
  index.html          portada: lo que la plataforma propone, desde las decisiones del cliente
  app.html            entrar y el portal de cada cuenta
  css/tokens.css      la identidad USFQ en variables (colores, tipografías, radios, tiempos)
  css/estilos.css     los componentes, que solo usan esas variables
  js/app.js           vistas, reglas y eventos
  js/data.js          los datos de ejemplo, con fechas relativas a hoy
  img/                fotos (Wikimedia Commons, con créditos al pie) e imagotipo USFQ
scripts/              servir y verificar
docs/                 PRD, backlog, specs, diseño, deuda y visitas
```

Los datos del cliente (inventario, entrevistas, catálogo) van en `docs/fuentes/`, que está en `.gitignore`: nunca entran
al repositorio público.
