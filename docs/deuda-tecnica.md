# Deuda técnica

Los atajos que tomó el prototipo del avance 3 y lo que dejó pendiente. Cada entrada dice qué falta, por qué se tomó el
atajo y qué lo salda. Se ordena por el riesgo para la presentación final del 16 de diciembre.

| # | Atajo o pendiente | Por qué | Lo salda | Riesgo |
| --- | --- | --- | --- | --- |
| D-1 | **Sin servidor ni cuentas reales.** La contraseña no se comprueba y «¿Olvidaste tu contraseña?» no envía nada. | Mostrar el flujo al cliente antes de elegir la identidad | Firebase Authentication con correo y contraseña en el proyecto `bodega-cocoa`; el dominio se limita a `usfq.edu.ec` en las reglas | Alto |
| D-2 | **El estado vive en `localStorage`.** Cada navegador tiene su propia bodega; la disponibilidad y la llegada en vivo solo se comparten entre pestañas del mismo navegador. | Igual que D-1 | Firestore, con la disponibilidad apartada en una transacción del servidor (regla 10) y el panel escuchando cambios | Alto |
| D-3 | **Datos inventados.** Personas, códigos, números de WhatsApp y 13 artículos de ejemplo. | El catálogo demo del curso (30 productos, 100 unidades, 5 kits) aún no se entrega | Cargar el catálogo demo desde `docs/fuentes/` (fuera de git) con un script de carga | Alto |
| D-4 | **El panel no gestiona inventario ni cuentas.** No se agregan artículos, no se marca mantenimiento, no se crean, archivan ni bloquean cuentas desde la pantalla. | Se priorizó el recorrido principal; el cliente lo aprobó de palabra (D26) | Historias H1.4, H4.1 a H4.4, H5.4 y H5.6 | Medio |
| D-5 | **Modificar una reserva** solo cambia cantidades. | Igual que D-4 | Cambiar artículos, unidades y fechas desde la solicitud abierta (regla 19) | Medio |
| D-6 | **Reglas automáticas sin reloj:** no retirada a los 30 minutos (23), vencida a los 15 (25), cancelación de las que no se aprueban a tiempo (18) y avisos por correo (26 a 29). En el prototipo los estados vienen sembrados. | Necesitan un proceso en el servidor | Funciones programadas de Firebase y el envío de correos | Medio |
| D-7 | **El contraste se comprueba a mano.** Cada par de colores de texto de `tokens.css` supera 4,5:1 en claro y en oscuro (DESIGN.md §4) y el recorrido del 2 de diciembre no encontró textos ilegibles, pero ninguna prueba lo vigila al cambiar un color. | Se midió con un script durante el recorrido | Una prueba automática de contraste de cada pantalla, en claro y en oscuro | Bajo |
| D-8 | **Sistema de diseño con el manual de 2024.** Los tokens salen del sitio y del manual públicos de la USFQ; el cliente avisó que hay uno más nuevo. El logo del COCOA no está. | El manual nuevo y el logo del COCOA los entrega la USFQ | Cambiar `prototipo/css/tokens.css` y `DESIGN.md` con el manual nuevo; poner el logo del COCOA | Bajo |
| D-9 | **Sin pruebas automáticas** fuera de `npm run verificar` (sintaxis, enlaces locales y nombres de la identidad descartada). Los flujos se recorrieron a mano en el navegador con capturas. | El tiempo del avance | Pruebas de extremo a extremo de los flujos de `docs/specs/` | Bajo |
| D-10 | **Un solo archivo de lógica** (`prototipo/js/app.js`, unas 570 líneas) mezcla datos, vistas y eventos. | Prototipo rápido sin framework | Separar por pantalla al pasar al stack de la versión final | Bajo |
| D-11 | **Fotos de Wikimedia Commons**, no de la bodega, y cuatro artículos sin foto. | Las fotos de la bodega están en EZRentOut | Descargar las fotos reales antes de que cierre esa cuenta (PRD §9) | Bajo |
| D-12 | **El WhatsApp del panel abre la conversación sin el número** de la persona. | Los números son inventados | Usar el número de la cuenta (regla 3) al tener cuentas reales | Bajo |
