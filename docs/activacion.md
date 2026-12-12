# Activación: qué falta para que todo funcione de verdad

Estado al 12 de diciembre de 2026. Hoy el portal es una demostración con tres cuentas de un clic. Esto es lo que hay que
hacer, en orden, para que lo use la bodega con cuentas reales, con quién y cuándo se decide cada cosa, y qué lo bloquea.
Las decisiones que no son técnicas son del cliente o de la USFQ; lo técnico ya está construido y probado donde se pudo.

## Lo que ya está listo

| Pieza | Estado |
|---|---|
| Cuentas con correo institucional, activación, recuperación de contraseña | Funciona en el proyecto real, detrás de `CUENTAS_REALES = false` |
| Reservas, aprobación, retiro, devolución, estados | Funciona con cuentas reales |
| Inventario del administrador | Se guarda en Firebase (`inventario/actual`, `inventario-fotos/`): probado de punta a punta en el emulador, **reglas sin desplegar** |
| Redacción de los 8 correos (reglas 26 a 29) | Hecha: `prototipo/js/correos.js`, la misma que usará el servidor |
| Reglas del reloj (cancelar sola, no retirada, vencida, recordatorios) | Hechas y probadas como funciones: `prototipo/js/reloj.js`. **Falta quién las ejecute con el reloj real** (ver «Servidor») |
| Espacios y laboratorios con cuentas reales | El administrador los crea desde «Inventario» (tipo «Espacio»); antes eran solo de la demo (D-15) |

## Paso a paso

1. **El cliente aprueba la demo y da su correo real.** Su correo institucional será la primera cuenta de administrador.
   La regla 2 pide al menos dos administradores activos: hace falta una segunda persona de la bodega.
2. **Desplegar las reglas al proyecto real** (`firebase deploy --only firestore:rules`), después de `npm run probar-reglas`.
   Es fuera de la demo, así que se hace con tu palabra.
3. **Encender las cuentas reales** (`CUENTAS_REALES = true` en `prototipo/js/app.js`). Cambia lo primero que ve la
   persona (el ingreso), así que también es decisión tuya.
4. **Dar de alta** a las personas desde «Cuentas». Cada una activa su contraseña con el enlace que Firebase le envía.
5. **Cargar el inventario real**: lo que la bodega agregue o cambie queda guardado; los espacios se crean como artículos de tipo «Espacio».
6. **Los avisos por correo y las reglas por reloj**: ver abajo. Es lo único que exige una decisión de dinero y de la USFQ.
7. **Publicar en `bodega-cocoa.web.app`** (con tu palabra) y poner el logo del COCOA cuando llegue.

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
Los redacta `correos.js`. Para que **salgan** hace falta un programa en un servidor que corra con el reloj real
(también ejecuta `reloj.js`: cancelar solas las solicitudes sin respuesta, la no retirada, la vencida). El plan gratuito
de Firebase no tiene servidor: las Cloud Functions exigen el plan Blaze, de pago por uso, con una parte gratuita cada
mes ([planes de Firebase](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)). No confirmé
cifras de Cloud Scheduler: revísalas en la página de precios antes de decidir.

#### Dónde corre el servidor (alternativas, de más a menos integrada con Firebase)

| Opción | Cómo funciona | Costo y requisitos | Precisión | Observación |
|---|---|---|---|---|
| **1. Firebase Cloud Functions (plan Blaze)** | Una función programada (cada 5 minutos) ejecuta `reloj.js` sobre Firestore y envía los correos con `correos.js`; otra función reacciona a «reserva nueva» y «aprobada» | Exige el plan Blaze (tarjeta) ([Firebase](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)). Cloud Functions de segunda generación incluye 2 millones de invocaciones al mes sin costo y Cloud Scheduler incluye 3 trabajos por cuenta de facturación ([Cloud Scheduler](https://cloud.google.com/scheduler/pricing)); con este volumen se espera pagar cero, con una alerta de gasto (que avisa, no limita) | Al minuto | Es lo más natural: mismo proyecto, mismas reglas, mismo repositorio |
| **2. Cloudflare Worker (plan gratuito)** | Un Worker con una tarea programada (Cron Trigger) lee y escribe Firestore por su API REST con una cuenta de servicio ([ejemplo de Cloudflare](https://blog.cloudflare.com/api-at-the-edge-workers-and-firestore)) y envía los correos | La fuente que encontré pone 5 tareas programadas por cuenta gratis, pero la página oficial no me lo confirmó: revísalo. La llave de la cuenta de servicio vive como secreto de Cloudflare, nunca en el repositorio. Cloudflare Email Sending, en el plan gratuito, solo envía a direcciones verificadas; a cualquiera exige el plan de pago ([Cloudflare](https://developers.cloudflare.com/changelog/post/2026-04-16-email-sending-public-beta/)), así que el envío saldría por Microsoft Graph o un servicio de correo | Al minuto | No exige Blaze. Suma una segunda plataforma y un segundo lugar con una llave |
| **3. Reloj en el navegador de la bodega** | Mientras el panel esté abierto en el mostrador, el propio portal ejecuta `reloj.js` y escribe los cambios en Firestore | Gratis, sin servidor | Solo durante el horario con el panel abierto; no cubre recordatorios de la víspera ni de noche | Sirve para las reglas de estado en el día; el correo seguiría necesitando un servidor |
| **4. GitHub Actions programado** | Un flujo con `cron` | Gratis | Mala: los retrasos son frecuentes en horas de carga y a veces la ejecución se omite ([comentarios de la comunidad](https://github.com/orgs/community/discussions/27130)) | Solo como parche |
| **5. WhatsApp con un clic** | Cada aviso trae un botón «Enviar por WhatsApp» que abre el chat con el texto escrito (el WhatsApp de cada persona ya es obligatorio, regla 3) | Gratis, sin servidor | Manual: lo envía una persona de la bodega | Sirve ya en la entrega parcial; el envío automático por WhatsApp Business es plan post-entrega |

**Recomendación, en tres fases.** El servidor y el transporte del correo son dos decisiones separadas; separarlas evita rehacer nada:

1. **Entrega (16 de diciembre):** los avisos se ven en «Avisos» tal como se recibirían y cada uno se manda por WhatsApp con un
   clic desde el teléfono de la bodega. Gratis y funciona hoy.
2. **Activación:** Cloud Functions en el plan Blaze. Cuatro de los ocho correos (nueva, aprobada, rechazada, modificada) se
   envían en el instante en que cambia el documento de la reserva en Firestore, sin reloj. Solo las reglas por hora
   (no retirada, vencida, recordatorios) necesitan una función programada cada 5 minutos: 8 640 ejecuciones al mes frente a 2
   millones gratis. Además el servidor valida las reglas que hoy solo cuida el portal (D-19). Blaze se necesita de todas
   formas para lo que venga después (fotos en Storage, reportes), no es un gasto solo por los correos.
3. **Cuando TI autorice:** cambiar el transporte del correo al buzón compartido por Microsoft Graph. Es una sola función
   (`enviar()`); el texto (`correos.js`) y las reglas (`reloj.js`) no cambian. Mientras tanto el transporte puede ser una
   cuenta de correo propia de la bodega (no personal) que envíe por SMTP, con la dirección a la vista y la respuesta a la bodega.

**Quién los manda: recomendación.** Un **buzón compartido de la bodega** en el correo de la USFQ, con un nombre que
decida la USFQ (por ejemplo `bodega.cocoa@usfq.edu.ec`; es solo un ejemplo, no existe hasta que TI lo cree). Así el
correo dice «De: Bodega COCOA», las respuestas llegan a la bodega y, como los estudiantes y profesores están en el mismo
correo de la USFQ, el mensaje es interno y no cae en spam.

Por qué no desde otro servicio con una dirección `@usfq.edu.ec`: la USFQ usa Microsoft 365 (su correo apunta a
`*.mail.protection.outlook.com`), su registro SPF no incluye a ningún servicio de terceros y termina en `-all`, y su
DMARC es `p=quarantine`. Un correo que diga ser `@usfq.edu.ec` pero salga de otro servidor sería puesto en cuarentena.
Por eso **no usar nunca** una cuenta personal (ni tuya ni de un estudiante) ni «falsificar» la dirección.

Tres formas de enviar, de mejor a peor para este caso:

| Opción | Qué necesita | Ventaja | Riesgo |
|---|---|---|---|
| 1. Buzón compartido + Microsoft Graph (`sendMail`) | TI registra una aplicación y le da permiso de enviar **solo** desde ese buzón; plan Blaze para el servidor | Llega como interno, sin contraseñas, con registro de lo enviado | Depende de TI de la USFQ |
| 2. Buzón compartido + SMTP | TI habilita SMTP autenticado para una cuenta con permiso «Enviar como» en el buzón | Es lo más simple de programar | Microsoft retira la autenticación básica de SMTP: sigue igual hasta fines de diciembre de 2026, luego viene apagada por defecto y solo se mantiene con OAuth ([Microsoft](https://techcommunity.microsoft.com/blog/Exchange/updated-exchange-online-smtp-auth-basic-authentication-deprecation-timeline/4489835)); no construir sobre contraseña |
| 3. Un servicio de correo con un dominio propio del proyecto (no `usfq.edu.ec`) | Un dominio que controlemos; el remitente sería `Bodega COCOA <avisos@ese-dominio>` con respuesta a la bodega | No depende de TI | Los filtros de la USFQ pueden mandarlo a spam o cuarentena; el cliente lo vería como correo externo |

## Preguntas abiertas (decisión del cliente y de TI de la USFQ)
1. ¿Qué nombre y dirección tendrá el buzón compartido que envía los avisos? (Propuesto: un buzón de la bodega; el nombre lo da TI.)
2. ¿TI de la USFQ autoriza el envío desde ese buzón por Graph o SMTP con OAuth? Sin eso queda la opción 3 o el parche.
3. ¿Quién paga el plan Blaze, o se usa el parche gratuito? (Configurar una alerta de gasto en cualquier caso: una alerta no limita el gasto.)
4. ¿A quién le llega el aviso de «reserva nueva»: al buzón compartido o al correo de cada administrador?
5. ¿Cuál es el correo del cliente para la primera cuenta de administrador, y quién es el segundo administrador?

## Qué decir en la presentación del 16 de diciembre
- Si para entonces TI aprobó y se encendió el servidor: «activo y funcional», sin más.
- Si no: «los correos están redactados y se ven tal como los recibiría cada persona; enviarlos requiere un buzón
  autorizado por la USFQ y un servidor, y es lo único pendiente». Es verdad y no se queda corto: el resto funciona.
