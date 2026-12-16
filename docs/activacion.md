# Activación: qué falta para que todo funcione de verdad

Estado al 15 de diciembre de 2026. Hoy el portal es una demostración con tres cuentas de un clic, sobre el catálogo
completo de la bodega. Esto es lo que hay que
hacer, en orden, para que lo use la bodega con cuentas reales, con quién y cuándo se decide cada cosa, y qué lo bloquea.
Las decisiones que no son técnicas son del cliente o de la USFQ; lo técnico ya está construido y probado donde se pudo.

## Lo que ya está listo

| Pieza | Estado |
|---|---|
| Cuentas con correo institucional, activación, recuperación de contraseña | Funciona en el proyecto real, detrás de `CUENTAS_REALES = false` |
| Reservas, aprobación, retiro, devolución, estados | Funciona con cuentas reales |
| Inventario del administrador | Se guarda en Firebase (`inventario/actual`, `inventario-fotos/`): probado de punta a punta en el emulador, reglas **desplegadas al proyecto real el 14 de diciembre** |
| Redacción de los 8 correos (reglas 26 a 29) | Hecha: `prototipo/js/correos.js`, la misma que usa el servidor; cada aviso trae enlaces para aprobar (con confirmación), ver detalles y rechazar |
| Reglas del reloj (cancelar sola, no retirada, vencida, recordatorios) | Hechas y probadas como funciones: `prototipo/js/reloj.js`. Las ejecuta el servidor de avisos (`servidor/`), probado contra el emulador; el proyecto de Apps Script «Bodega COCOA · Avisos» está creado y autorizado con la cuenta del dueño (14 de diciembre); **falta solo `instalarReloj()`**, el día que se enciendan las cuentas reales (ver «B») |
| Espacios y laboratorios con cuentas reales | El administrador los crea desde «Inventario» (tipo «Espacio»); antes eran solo de la demo (D-15) |

## Paso a paso

1. **El cliente aprueba la demo y da su correo real.** Su correo institucional será la primera cuenta de administrador.
   La regla 2 pide al menos dos administradores activos: hace falta una segunda persona de la bodega.
2. ~~Desplegar las reglas al proyecto real~~ **Hecho el 14 de diciembre** (`firebase deploy --only firestore:rules`,
   después de `npm run probar-reglas`). Si las reglas cambian, se repite.
3. ~~Encender las cuentas reales~~ **Hecho el 16 de diciembre:** `PRODUCCION` (`prototipo/js/firebase.js`) las enciende
   solo en `bodega-cocoa.web.app`: ahí no hay cuentas demo, ni `?cuenta=`, ni datos inventados. El enlace temporal y el
   equipo local siguen siendo la demostración; `?modo=real` prueba la producción en el equipo local. La primera cuenta de
   administrador es la de la bodega (su contraseña la tiene el dueño, fuera del repositorio).
4. **Dar de alta** a las personas desde «Cuentas»: al crear la cuenta, Firebase le envía un correo para crear su
   contraseña (`invitar` en `nube.js`); al crearla, su correo queda verificado. Probado el 16 de diciembre con el correo
   del autor. Si no le llega, «¿Olvidaste tu contraseña?» al entrar envía otro.
5. **Cargar el inventario real**: lo que la bodega agregue o cambie queda guardado; los espacios se crean como artículos de tipo «Espacio».
6. **Los avisos por correo y las reglas por reloj**: ver «B». Gratis y sin TI: Apps Script con la cuenta del dueño del proyecto.
7. ~~Publicar en `bodega-cocoa.web.app`~~ **Publicada el 16 de diciembre**, por pedido del autor. Falta el logo del COCOA
   cuando llegue. Los avisos de reservas por correo (punto 6) aún no salen: la persona ve el estado en «Mis reservas».

## Los correos, de parte de quién

Hay **dos canales distintos**, con remitentes distintos.

### A. Correos de cuenta (verificar el correo, cambiar la contraseña)
- Los envía **Firebase Authentication**, ya hoy y sin pagar, como parte de entrar. Las reglas exigen el correo verificado.
- **Remitente exacto:** la documentación de Firebase **no** dice la dirección por defecto. Una fuente de terceros
  (no oficial) la da como `noreply@<id-del-proyecto>.firebaseapp.com`, que aquí sería `noreply@bodega-cocoa.firebaseapp.com`.
  Para saberlo con certeza hay que recibir uno: pedir «¿Olvidaste tu contraseña?» con una cuenta real de prueba cuyo
  correo puedas leer, y mirar el encabezado «De».
- Se edita en la consola (Authentication → Templates): el nombre visible («Bodega COCOA»), el asunto, la dirección de
  respuesta y, solo si se verifica un dominio propio con registros TXT y CNAME, la dirección de envío
  ([documentación](https://firebase.google.com/docs/auth/email-custom-domain)). La documentación no aclara si se puede
  cambiar la dirección sin verificar un dominio ni si sirve un subdominio: quedan por comprobar en la consola. Ese
  dominio es del que controle el DNS: la USFQ para `@usfq.edu.ec`, o uno propio del proyecto.
- **Plan post-entrega:** poner estos correos con la dirección de la bodega es una mejora clara y de poco trabajo una vez
  que exista el dominio; va en `projects/el-arcon/plans/` del KB, no en la entrega parcial.
- Límite del plan gratuito: 1000 correos de verificación al día según la página de límites de Firebase; para unos 45
  ingresos por semestre sobra. (Cifra leída en una copia traducida de esa página; confírmala en
  [firebase.google.com/docs/auth/limits](https://firebase.google.com/docs/auth/limits).)

### B. Avisos del sistema (reserva nueva, aprobada, rechazada, modificada, vencida, recordatorios, faltante)

**Decisión del 13 de diciembre: sin plan Blaze y sin pedirle nada a TI de la USFQ.** El servidor de avisos es un proyecto de
**Google Apps Script** con un reloj de 5 minutos, que corre con la cuenta de Google del dueño del proyecto de Firebase.
El texto de los correos es `prototipo/js/correos.js` y las reglas del reloj son `prototipo/js/reloj.js`: el mismo código que usa
el portal. Lo que se construyó está en `servidor/` y `scripts/` (`npm run construir-avisos`, `npm run probar-avisos`).

#### Qué está probado y qué no

| Pieza | Estado | Cómo se comprobó |
|---|---|---|
| Lógica de los avisos y de las reglas 18, 23, 25 y 28 sobre Firestore | **Probada** (27 comprobaciones) | `npm run probar-avisos` contra el emulador, con datos inventados: manda 6 avisos exactos, cancela sola la que nadie respondió, marca no retirada y vencida, libera lo apartado, bloquea la cuenta y baja el puntaje; una segunda vuelta no repite nada |
| El archivo de Apps Script ejecutado como allá (síncrono, con los servicios de Google simulados) | **Probado** | La misma prueba lo corre en un contexto aislado |
| Que la cuenta de Google del dueño puede leer y escribir Firestore **saltándose las reglas** | **Probado el 14 de diciembre de 2026** contra el proyecto real | `probarPermiso()` respondió «Permiso correcto: se lee Firestore con la cuenta del dueño» |
| Que los correos lleguen a `@usfq.edu.ec` y no a spam | **Sin probar**: pide tu cuenta | `correoDePrueba()` a tu propio correo y a uno institucional (paso 7) |
| El reloj de 5 minutos | **Sin probar** hasta instalarlo | Google lo permite cada minuto (página de activadores de Apps Script) |

#### Límites gratuitos verificados en las páginas oficiales de Google (13 de diciembre de 2026)
- Correos: **100 destinatarios por día** en una cuenta de Gmail normal; cada destinatario cuenta aparte. Un día con 20 reservas nuevas, cada una a 2 administradores, son 40; con recordatorios y respuestas puede llegar a unos 100. Si algún día se pasa, Google no envía más hasta el día siguiente. Una cuenta de Google Workspace tendría 1 500.
- Tiempo del reloj: **90 minutos al día** de ejecución en total; una vuelta dura pocos segundos (288 vueltas al día ≈ 15 minutos).
- Lecturas de Firestore: el plan Spark da 50 000 al día. Cada vuelta lee solo las reservas abiertas y las que tienen un aviso pendiente (unas decenas), nunca las cerradas.
- Cualquiera de estas cifras puede cambiar sin aviso (lo dice la propia página de cuotas).

#### Cómo se evitan los correos duplicados y los enlaces peligrosos
- El portal marca en la reserva el aviso pendiente (`avisar`); el servidor lo manda y lo limpia. Las reglas por reloj se aplican con la condición «solo si nadie tocó la reserva a la vez», y cada recordatorio deja su marca.
- **Aprobar desde el correo:** el correo trae tres enlaces: aprobar, ver los detalles y rechazar. «Aprobar» **no aprueba por sí solo**: abre la reserva con un panel «¿Aprobar la reserva…?» y un botón de confirmar (un clic tras entrar). Es a propósito: los filtros de Microsoft (Safe Links) abren los enlaces de los correos antes de que la persona los vea, y un enlace que aprobara con solo abrirlo aprobaría solo.

#### Pasos para encenderlo (los hace quien sea dueño del proyecto de Firebase; unos 15 minutos)
1. Entrar a [script.google.com](https://script.google.com) con la cuenta de Gmail que será el remitente provisional → «Proyecto nuevo».
2. En «Configuración del proyecto»: marcar «Mostrar el archivo de manifiesto appsscript.json» y copiar el contenido de `servidor/apps-script/dist/appsscript.json`; pegar `servidor/apps-script/dist/Codigo.js` en el editor (o, con la terminal: `npx @google/clasp login`, `clasp create`, `clasp push`).
3. En «Configuración del proyecto» → «Proyecto de Google Cloud Platform»: escribir el **número del proyecto** `bodega-cocoa` (Firebase → Configuración → General).
4. En la consola de Google Cloud, proyecto `bodega-cocoa`: comprobar que la API de Firestore está activa y, en IAM, dar a esa cuenta de Gmail el rol «Usuario de Cloud Datastore».
5. Ejecutar `probarPermiso()` y aceptar los permisos. Debe decir «Permiso correcto».
6. Ejecutar `instalarReloj()` (crea el reloj de 5 minutos). En «Propiedades del script» puede ponerse `BASE` (la dirección del portal) y `RESPONDER_A` (la dirección de la bodega).
7. Ejecutar `correoDePrueba()`: llega a esa misma cuenta; reenviar uno a un correo `@usfq.edu.ec` y revisar que no caiga en spam.
8. Solo entonces, con tu palabra: desplegar las reglas (paso 2 de arriba) y encender las cuentas reales.

**Remitente:** mientras tanto los correos salen de la cuenta de Gmail del dueño del proyecto (decisión del 13 de diciembre) con el nombre «Bodega COCOA» y, si se configura, la respuesta a la bodega. Un buzón propio de la bodega, con un dominio, queda para después de la entrega (ver «Después de la entrega»). Por qué no usar otra dirección `@usfq.edu.ec`: la USFQ usa Microsoft 365, su SPF termina en `-all` y su DMARC es `p=quarantine`; un correo que diga ser `@usfq.edu.ec` y salga de otro servidor sería puesto en cuarentena.

#### Alternativas gratuitas consideradas
| Opción | Veredicto |
|---|---|
| **Apps Script con reloj de 5 minutos** | **La elegida.** Es el único camino gratuito que envía desde una dirección de Gmail real, sin tarjeta y sin dominio |
| Cloudflare Workers (plan gratuito) | El reloj sirve (5 tareas programadas, 10 ms de CPU), y llamar a Firestore con una cuenta de servicio está documentado, pero **su servicio de correo solo envía a direcciones verificadas en tu cuenta si no se paga, y exige un dominio en Cloudflare**: no puede escribirle a `@usfq.edu.ec`. Serviría solo como reloj que llame a Apps Script: complejidad sin ganancia |
| GitHub Actions programado | Mínimo cada 5 minutos pero con retrasos y omisiones frecuentes en horas de carga; se desactiva tras 60 días sin actividad en el repositorio. Además exigiría guardar una llave de cuenta de servicio como secreto. Queda como respaldo |
| Firebase Cloud Functions / Extensiones («Trigger Email») | **Exigen Blaze**: descartadas por decisión |
| Brevo, Resend, MailerSend, SendGrid | Gratuitos con límites, pero casi todos exigen un dominio propio verificado o tarjeta; y desde una dirección `@gmail.com` el correo fallaría la verificación DMARC. Sirven si algún día hay dominio propio |
| Reloj en el navegador del mostrador | Respaldo: solo corre con el panel abierto |
| WhatsApp con un clic | Ya funciona en «Avisos»: respaldo humano |

## Cuenta de revisión para el docente

El curso pide entregar en D2L el correo y la contraseña de un administrador creado solo para la revisión: nunca una
cuenta personal, y nunca escritos en el repositorio. Todo está listo; falta lo que es decisión del autor.

1. **Un buzón institucional real solo para la revisión** (por ejemplo, un alias o una cuenta de servicio de la USFQ).
   Tiene que recibir correo: la cuenta se activa verificando el correo (`nube.js`), y solo se aceptan direcciones
   `@usfq.edu.ec` o `@estud.usfq.edu.ec`.
2. **Encender las cuentas reales** (paso 3 de arriba). Mientras `CUENTAS_REALES = false`, el portal solo ofrece las
   cuentas demo y ninguna contraseña sirve.
3. **Darla de alta como administrador:**
   `npm run crear-cuenta -- <correo de revisión> "Revisión Desarrollo Web 3" admin --llave "<llave>.json"`.
4. **Activarla** en el portal con «Primera vez: activar mi cuenta», con una contraseña generada solo para esto, y abrir
   el enlace de verificación que llega al buzón.
5. **Entregar** el correo y la contraseña solo por D2L. Después de la calificación, archivarla desde «Cuentas».

Mientras las cuentas reales sigan apagadas, el docente entra como administrador con el botón «Administrador» de la
demo, sin contraseña.

## Preguntas abiertas (decisión del cliente)
1. ¿Cuál es el correo del cliente para la primera cuenta de administrador, y quién es el segundo administrador?
2. ¿Quién es el dueño de la cuenta de Google que enviará los avisos mientras no haya un buzón propio de la bodega?
3. ¿A quién le llega el aviso de «reserva nueva»: a todos los administradores activos (como está hecho) o a una dirección única?

## Después de la entrega (para proponer al cliente)
Lo que se deja fuera a propósito y es una continuación natural; cada punto es independiente:
- **Buzón propio y dominio de la bodega:** los avisos y los correos de cuenta salen con su propia dirección y sin el tope de 100 al día.
- **Importación de cuentas por CSV** al cambiar el semestre (unas 45 personas) con revisión previa antes de crear nada.
- **Informe mensual para la dirección** en PDF, con el uso del inventario y las incidencias.
- **Migración del historial de EZRentOut**, copias de seguridad y registro de auditoría de lo que hace cada administrador.
- **Inventario con decenas de miles de artículos**: un documento por artículo y consultas paginadas en Firestore (hoy la demo maneja 5 000 en el navegador sin problemas; con cuentas reales el inventario es un solo documento de hasta 1 MB).
- **Servidor de avisos propio** si el volumen supera los 100 correos diarios: Workspace de la USFQ (1 500) o un servicio de correo con dominio.
- **Informe de qué se exportó y cuándo** y plantillas de PDF con el logo del COCOA cuando llegue.

## Qué decir en la presentación del 16 de diciembre
- Si para entonces se instaló el servidor y se probó el envío: «activo y funcional», sin más.
- Si no: «los correos están redactados, probados contra un emulador y se ven tal como los recibiría cada persona; encenderlos son 8 pasos de 15 minutos con la cuenta del dueño del proyecto». Es verdad y no se queda corto.
