# Spec · Cuentas

**Historias:** H1.4, H5.4, H5.6, H3.5 (kits) · **Reglas:** 1 a 4, 30 a 32, 34, 35 · **Código:** `accountsView()`, `acctBody()`,
`sugerencia()`, `tiempo()`, `devolver()` en `prototipo/js/admin.js`; pestaña «Cuentas» del administrador

## Comportamiento

- **Lista** con filtros: todas, con sugerencia de egreso, bloqueadas o suspendidas, archivadas. Cada fila muestra rol,
  correo, cuánto tiempo lleva, estado, la marca «Posible egreso» y las estrellas (solo las ve el administrador).
- **Dar de alta (H1.4):** correo institucional (`usfq.edu.ec` o `estud.usfq.edu.ec`), nombre, rol, WhatsApp (obligatorio
  para estudiantes y profesores) y semestre de ingreso. Si hay un error, el formulario conserva lo escrito.
- **Tiempo en el sistema (H5.6):** se calcula desde el semestre de ingreso: años y meses, y el número de semestre.
- **Sugerencia de egreso (reglas 34 y 35):** un estudiante con más de 8 semestres muestra «Posible egreso» con su razón.
  Es solo un consejo: nada cambia solo. «Archivar la cuenta» pide confirmar y la cuenta queda archivada con su
  historial; se restaura con «Restaurar». «Sigue estudiando» calla la sugerencia durante un semestre.
- **Estados (reglas 30 y 31):** bloquear, suspender con un motivo que la persona ve al entrar, reactivar, archivar y
  restaurar. El bloqueo por devolución vencida se quita solo al registrar la devolución.
- **Dos administradores como mínimo (regla 2):** no se puede archivar, bloquear ni suspender a un administrador si
  quedarían menos de dos activos. Nadie cambia su propia cuenta.
- **Puntaje e incidencias (regla 32):** empieza en 5. «Registrar una incidencia» resta según el tipo (no retirada −0,5,
  vencida −0,5, accesorio faltante −1, daño −1,5; mínimo 1). Cada reserva devuelta a tiempo y completa suma 0,1 (máximo 5).
- **Devolver revisa el kit (H3.5 #2):** al registrar la devolución de una reserva con un kit se abre su lista de accesorios.
  Lo que no se marca queda como faltante: incidencia −1 y correo a la persona.
- **En curso:** el panel del día lista las reservas en curso, cada una con «Registrar devolución».

## Datos

`cuentas/{correo}` (Firestore) y `S.users` (demo): `{ email, name, role, state, wa, stars, incidents, since, keepEgreso, suspension }`.
En la demo las cuentas nuevas son locales; las cuentas reales usan `nube.guardarCuenta`.

## Calificaciones a mano (trabajo `cuentas-y-calificaciones`)

- El **puntaje** es el promedio de las calificaciones (regla 32). En la cuenta, la sección **Calificaciones** lista cada
  una: la cifra, quién, cuándo, la reserva (con enlace), la nota privada, la sugerencia de entonces si vino de una
  devolución y quién la cambió. «Cambiar» la edita en su lugar y «Borrar» pide confirmar; las dos se deshacen.
  «Calificar» agrega una (1 a 5, reserva opcional, nota privada).
- Las **incidencias** siguen anotadas, sin cifras: sirven para decidir, no cambian el promedio solas.
- **Quién, cuándo y por qué:** toda cuenta bloqueada o suspendida muestra en su ficha quién lo hizo (una persona o
  «Bloqueo automático de la bodega»), hace cuánto y el motivo (`estadoPor`, `estadoCuando`, `estadoMotivo`).
- **Ajustes avanzados** (al pie del panel del día): bloquear al vencer, margen de 15 minutos, liberar a los 30 minutos y
  aviso de 2 horas, con sus valores; «Cambiar» dice que llega en la versión completa.
- **Datos de la demostración:** 60 cuentas (las ocho de las historias y 52 inventadas), con calificaciones de ejemplo.
  Los estudiantes con posible egreso están activos: el sistema solo lo sugiere. La clave del almacenamiento pasó a
  `bodega-cocoa-prototipo-v5` para que todos vean estos datos.

## Verificación

- Cuentas, filtro «Sugerencia de egreso»: Mateo Salazar (9 semestres) y Diego Paredes (11) aparecen con su razón; ninguna cuenta cambia hasta que se pulsa algo.
- Archivar a Jorge Cevallos (el penúltimo administrador) falla con el motivo.
- Devolver el kit de Valentina Ruiz sin marcar un accesorio baja la sugerencia de calificación, anota el faltante y genera un correo; la calificación la elige quien recibe.
- Diego Paredes: la ficha dice «Suspendida · Jorge Cevallos, hace 12 días: …»; calificarlo con 4 sube su promedio de 2,3 a 2,8; cambiar y borrar una calificación recalculan el promedio y se deshacen.
- Ningún estudiante con posible egreso está bloqueado ni suspendido.
