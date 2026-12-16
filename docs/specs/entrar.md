# Spec · Entrar

**Historias:** H1.1, H1.2, H1.3 · **Reglas:** 1, 2 · **Código:** `loginView()`, `signIn()` y el manejador `submit` en
`prototipo/js/app.js`

## Comportamiento

- `app.html` sin sesión muestra la página de entrar: a la izquierda una foto del estudio de podcast con la frase
  «Préstamo de equipos y espacios del COCOA» en un bloque rojo; a la derecha, primero las tres cuentas demo y debajo el
  formulario con correo y contraseña.
- **Cuentas demo:** tres botones (Estudiante · Camila Ortega, Profesor · Andrés Vela, Administrador · Paula Andrade).
  Cada uno llama a `signIn(tipo)`: estudiante y profesor van al catálogo, administrador al panel del día.
- **Desde la portada:** `app.html?cuenta=estudiante|profesor|bodega` entra directo con esa cuenta y quita el parámetro
  de la dirección.
- **Formulario**, en este orden:
  1. El correo debe terminar en `@usfq.edu.ec` o `@estud.usfq.edu.ec`; si no, «Usa tu correo institucional de la USFQ,
     el que termina en usfq.edu.ec.»
  2. Debe existir una cuenta con ese correo; si no, «No encontramos esa cuenta. Las cuentas las crea la bodega:
     escríbele si aún no tienes una.»
  3. La contraseña no puede estar vacía. En el prototipo cualquier contraseña es válida (deuda técnica D-1).
  4. Entra con el perfil de la cuenta.
- **«¿Olvidaste tu contraseña?»** muestra «Te enviamos un enlace a tu correo para crear una contraseña nueva». No se
  envía nada (deuda D-1).
- **«Cambiar de cuenta»** (en la barra, en el menú ☰ y en Mi perfil) cierra la sesión y vuelve a esta página.
  **«Reiniciar la demostración»** pregunta en una ventana qué se borra y borra el estado al confirmar.
- **«Volver»**, arriba del título, lleva a la portada.

## Verificación

- Entrar con `camila.ortega@estud.usfq.edu.ec` y cualquier contraseña lleva al catálogo de Camila.
- `persona@gmail.com` muestra el error del punto 1; `nadie@usfq.edu.ec`, el del punto 2.
- Cada botón demo abre su pantalla; en el celular (390 px) las tarjetas de cuenta quedan apiladas y legibles.

## En la producción (16 de diciembre)

En `bodega-cocoa.web.app` (`PRODUCCION` en `js/firebase.js`) no hay cuentas demo, ni «Reiniciar la demostración», ni
entrada por `?cuenta=`, ni sesión demo guardada en el navegador: solo el formulario con el correo institucional, «Primera
vez: activar mi cuenta» y «¿Olvidaste tu contraseña?». En la portada se quitan los botones de la demostración (`.solo-demo`).
