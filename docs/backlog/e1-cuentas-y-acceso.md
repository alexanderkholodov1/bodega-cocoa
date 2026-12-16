# E1 · Cuentas y acceso

## H1.1 · Entrar con mi correo institucional

**Como** estudiante, profesor o administrador, **quiero** entrar con mi correo de la USFQ y mi contraseña **para** ver
lo que me corresponde a mi perfil.

- Alcance §3.1 · Reglas 1, 2 · Spec [`entrar.md`](../specs/entrar.md) · **Estado:** hecha en el código y probada en el proyecto
  real (Firebase Auth); apagada en la demo, que entra con un clic (D-15)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | un correo que no termina en `usfq.edu.ec` | pulso «Entrar» | veo «Usa tu correo institucional de la USFQ» y sigo en la página |
| 2 | un correo institucional sin cuenta creada | pulso «Entrar» | veo que las cuentas las crea la bodega y a quién escribir |
| 3 | un correo con cuenta y la contraseña vacía | pulso «Entrar» | veo «Escribe tu contraseña» |
| 4 | un correo con cuenta y una contraseña | pulso «Entrar» | entro al catálogo si soy estudiante o profesor, o al panel del día si soy administrador |

## H1.2 · Recuperar mi contraseña sin ayuda

**Como** usuario, **quiero** pedir una contraseña nueva desde la página **para** no depender de la bodega.

- Alcance §3.1 · Spec [`entrar.md`](../specs/entrar.md) · **Estado:** hecha con cuentas reales (Firebase envía el enlace); en la demo solo aparece el mensaje (D-15)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | estoy en la página de entrar | pulso «¿Olvidaste tu contraseña?» | veo que me llegó un enlace al correo para crear una contraseña nueva |

## H1.3 · Probar cada perfil con una cuenta demo

**Como** cliente que evalúa el prototipo, **quiero** entrar con un botón como estudiante, profesor o administrador
**para** recorrer cada perfil sin crear cuentas.

- Spec [`entrar.md`](../specs/entrar.md) · **Estado:** hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | estoy en la portada o en la página de entrar | pulso «Estudiante», «Profesor» o «Administrador» | entro con esa cuenta demo, en su pantalla de inicio |
| 2 | estoy dentro con una cuenta | pulso «Cambiar de cuenta» | vuelvo a la página de entrar |

## H1.4 · Crear y dar de baja cuentas

**Como** administrador, **quiero** crear cuentas con su perfil y su WhatsApp, y darlas de baja **para** controlar quién
reserva.

- Alcance §3.2 · Reglas 1 a 4 · Spec [`cuentas.md`](../specs/cuentas.md) · **Estado:** hecha en la demo; con cuentas reales, la persona entra cuando se enciendan (D-15)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | un correo institucional, un perfil y un WhatsApp | creo la cuenta | la persona puede entrar y pedir su contraseña |
| 2 | un estudiante o profesor sin WhatsApp | intento crear la cuenta | el sistema me pide el número |
| 3 | quedan dos administradores activos | intento desactivar a uno | el sistema no lo permite y me dice por qué |
| 4 | una cuenta dada de baja | esa persona intenta entrar | no puede, y su historial sigue visible para la bodega |

## Mi perfil y mis ajustes

**Como** estudiante, profesor o administrador, **quiero** ver mis datos y ajustar la plataforma a cómo la leo (tema,
tamaño de letra, movimiento, enlaces subrayados) **para** usarla cómodo en cualquier pantalla, y volver siempre a
donde estaba.

- Origen: revisión del autor del 15 de diciembre (`docs/visitas/2026-12-15-observaciones-del-autor.md`, F15, F19) ·
  Spec [`base-comun.md`](../specs/base-comun.md) · **Estado:** hecha en la demo; el inglés llega en la versión completa

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | cualquier página | abro el menú ☰ | veo las páginas de mi cuenta, los ajustes y Mi perfil |
| 2 | el menú abierto | elijo oscuro, alto contraste o letra grande | la página cambia al momento y lo recuerda la próxima vez en este navegador |
| 3 | Mi perfil | cambio mi WhatsApp y guardo | queda guardado y puedo deshacerlo |
| 4 | una lista filtrada en la que bajé | abro un elemento y pulso «Volver» | regreso a la misma lista, con sus filtros y en el mismo lugar |
| 5 | una página abierta desde un enlace directo | pulso «Volver» | voy a la página de la que depende (de una reserva, a Reservas) |
