# E3 · Aprobación, retiro y devolución

## H3.1 · Revisar una solicitud con todo lo que necesito

**Como** administrador, **quiero** ver en una solicitud qué pide, para qué, para cuándo y quién la pide, con su puntaje
e incidencias **para** decidir sin buscar en otra parte.

- Alcance §3.8 · Reglas 19, 32 · Spec [`panel-del-dia.md`](../specs/panel-del-dia.md) · **Estado:** hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | una solicitud en revisión | la abro | veo artículos, fechas, motivo, nota, las estrellas y las incidencias de la persona, y un enlace a su WhatsApp |
| 2 | una solicitud abierta | cambio la cantidad de un artículo | la reserva queda marcada como modificada y la persona lo verá en el aviso |

## H3.2 · Aprobar y obtener el comprobante

**Como** administrador, **quiero** aprobar y que el sistema asigne las unidades exactas **para** imprimir el
comprobante que se sella y se firma.

- Alcance §3.8, §3.9 · Reglas 19, 20 · Spec [`aprobacion-y-comprobante.md`](../specs/aprobacion-y-comprobante.md) ·
  **Estado:** hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | una solicitud abierta | pulso «Aprobar» | cada artículo recibe sus códigos de unidad y se abre el comprobante con número, persona, artículos con códigos, fechas y espacios para sello y firma |
| 2 | el comprobante abierto | pulso «Imprimir» | se imprime solo el comprobante |

## H3.3 · Rechazar con un motivo

**Como** administrador, **quiero** rechazar diciendo por qué **para** que la persona sepa qué hacer.

- Alcance §3.8 · Regla 19 · Spec [`aprobacion-y-comprobante.md`](../specs/aprobacion-y-comprobante.md) · **Estado:**
  hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | una solicitud abierta | pulso «Rechazar» y confirmo sin motivo | el sistema me pide el motivo |
| 2 | un motivo escrito | confirmo el rechazo | la reserva pasa a rechazada, sus unidades quedan libres y la persona ve el motivo en «Mis reservas» |

## H3.4 · Entregar la unidad exacta

**Como** administrador, **quiero** confirmar el código de cada unidad que entrego **para** no equivocarme de unidad.

- Alcance §3.10 · Regla 22 · Spec [`retiro-por-codigo.md`](../specs/retiro-por-codigo.md) · **Estado:** hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | una reserva aprobada con FX3-01 asignada | escaneo o escribo FX3-02 | el sistema advierte que no es la unidad asignada y cuál entregar |
| 2 | todos los códigos coinciden | pulso «Registrar retiro» | la reserva pasa a en curso |
| 3 | falta un código o uno no coincide | pulso «Registrar retiro» | el sistema no registra el retiro y me dice por qué |

## H3.5 · Recibir una devolución

**Como** administrador, **quiero** registrar la devolución **para** liberar las unidades y desbloquear a la persona.

- Alcance §3.10 · Reglas 24, 30 · Spec [`panel-del-dia.md`](../specs/panel-del-dia.md) · **Estado:** hecha en la demo (se revisa la lista de cada kit; la unidad exacta se valida al retirar)

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | una reserva vencida de una persona bloqueada | pulso «Registrar devolución» | la reserva pasa a devuelta y la persona queda desbloqueada |
| 2 | un kit que vuelve sin un accesorio | registro la devolución | queda una incidencia y baja el puntaje |

## H3.6 · Crear una reserva desde la bodega

**Como** administrador, **quiero** crear una reserva a nombre de quien llega, llama o escribe **para** no pedirle que
la haga él (reunión del 15 de diciembre).

- Spec [`nueva-reserva.md`](../specs/nueva-reserva.md) · **Estado:** hecha

| # | Dado | Cuando | Entonces |
| --- | --- | --- | --- |
| 1 | pulso «Nueva reserva» en Reservas, el panel o una hora del calendario | elijo a la persona, las fechas y lo que lleva | se crea aprobada, con sus unidades asignadas, y la persona recibe el comprobante |
| 2 | la persona tiene la cuenta bloqueada | la busco | aparece desactivada y dice que se desbloquea en Cuentas |
| 3 | elijo un feriado, un cierre o una hora fuera de 08:30 a 17:20 | intento crearla | no se crea y dice por qué |
