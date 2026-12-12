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

## Verificación

- Cuentas, filtro «Sugerencia de egreso»: Mateo Salazar (9 semestres) y Diego Paredes (11) aparecen con su razón; ninguna cuenta cambia hasta que se pulsa algo.
- Archivar a Jorge Cevallos (el penúltimo administrador) falla con el motivo.
- Devolver el kit de Valentina Ruiz sin marcar un accesorio baja su puntaje de 4,6 a 3,6 y genera un correo.
