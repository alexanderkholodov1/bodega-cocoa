---
estado: hecha
necesita: [bloqueadas-con-candado]
origen: ../visitas/2026-12-15-reunion-2-con-el-cliente.md
---

# Reservar como estudiante

Motivo opcional. «+» y «−» para las unidades ya agregadas. «Enviar» siempre a la vista. Sin «hace 1 min desde que enviaste». Fechas con un calendario de rango interactivo que muestra la disponibilidad. El estudiante reserva una sola computadora por espacio; el profesor varias o el espacio completo. Espacios solo para profesores (H104), configurables por el administrador. El comprobante lleva el QR para aprobar en persona (con candado).

**Criterios:** `cabe-al-llegar`, `se-actua-donde-se-ve`, `todo-se-configura`.

**Hecho (15 de diciembre):** historia H2.8, specs `reserva.md` y `catalogo.md`, decisiones D27 a D29 del PRD. Falta en
`paginas.js` (lo edita la pieza de la vista de reservas): en Mis reservas y en la página de la reserva, quitar «desde que
la enviaste» y «Enviada hace…», y mostrar el QR con `X.qrAprobar(r)` en las reservas por aprobar.
