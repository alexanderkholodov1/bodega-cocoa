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
- Salen con el remitente genérico de Firebase (un `noreply` del dominio de Firebase). En la consola
  (Authentication → Templates) se puede cambiar el nombre que se ve («Bodega COCOA»), el asunto y la dirección de
  respuesta. Que salgan desde una dirección `@usfq.edu.ec` exige verificar ese dominio con registros DNS, que maneja
  la USFQ ([documentación de Firebase](https://firebase.google.com/docs/auth/email-custom-domain)).
- Límite del plan gratuito: 1000 correos de verificación al día según la página de límites de Firebase; para unos 45
  ingresos por semestre sobra. (Cifra leída en una copia traducida de esa página; confírmala en
  [firebase.google.com/docs/auth/limits](https://firebase.google.com/docs/auth/limits).)

### B. Avisos del sistema (reserva nueva, aprobada, rechazada, modificada, vencida, recordatorios, faltante)
Los redacta `correos.js`. Para que **salgan** hace falta un programa en un servidor que corra con el reloj real
(también ejecuta `reloj.js`: cancelar solas las solicitudes sin respuesta, la no retirada, la vencida). El plan gratuito
de Firebase no tiene servidor: las Cloud Functions exigen el plan Blaze, de pago por uso, con una parte gratuita cada
mes ([planes de Firebase](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)). No confirmé
cifras de Cloud Scheduler: revísalas en la página de precios antes de decidir.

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

Para el servidor, sin pagar el plan Blaze, hay una alternativa con peor precisión: un programa programado en GitHub
Actions que corra cada pocos minutos. Es gratis, pero no está garantizado a la hora exacta, y las reglas de 15 y 30
minutos quedarían imprecisas. Solo como parche.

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
