# DESIGN.md · El Arcón · Bodega COCOA

El sistema de diseño de El Arcón, para el equipo y para el agente que construye el producto. Las mismas decisiones
están en el brand board ([`docs/diseno/brand-board.html`](docs/diseno/brand-board.html)). Si cambian aquí, cambian
allá. Las reglas del producto están en el PRD ([`docs/prd/prd.md`](docs/prd/prd.md)).

## 1. Concepto

**«En registro».** Quien imprime, filma o edita conoce el registro: las capas de color coinciden exactas o la pieza se
arruina. Reservar en El Arcón es igual: **lo que reservas es exactamente lo que recibes**, unidad por unidad, con su
código. La identidad toma el lenguaje del taller gráfico (las tintas cian, magenta y amarillo, las marcas de corte,
las marcas de registro, la barra de color de una prueba de impresión) porque COCOA es un colegio de artes y la bodega
es su taller.

**Palabras clave:** exacto · creativo · confiable.

**Cómo se ve.** Una base clara y legible, como papel, con tinta negra para el texto. Las tres tintas aparecen solo
donde dicen algo: la acción principal (magenta), la información (cian) y los estados. La profundidad viene de tres
recursos que se combinan en un solo diseño:

| Recurso | Qué es | Dónde vive |
|---|---|---|
| **Volúmenes** | Cintas 3D en las tintas, en perspectiva real: vienen de lejos y pasan junto al lente | El protagonista de la portada |
| **Trama** | Una superficie de puntos de imprenta en 3D que ondula despacio, de lado | El suelo de la escena de portada, bajo los volúmenes |
| **Tintas en calma** | Tinta que se difunde muy lento, en formas grandes | Fondos de momentos tranquilos: estados vacíos, confirmaciones, el comprobante |

Los tres viven en su propia zona de la pantalla, nunca detrás del texto. En las pantallas de trabajo (catálogo,
reservas, panel de la bodega) la profundidad baja a lo mínimo: luz y sombra suaves en tarjetas y fotos.

## 2. Usuarios y contexto de uso

| Perfil | Dónde y con qué | Qué necesita del diseño |
|---|---|---|
| **Estudiante** | Celular, entre clases, a veces con prisa | Ver en un vistazo qué está libre, reservar en pocos pasos, saber en qué estado está su reserva |
| **Profesor** | Computador o celular, planificando una clase | Reservar espacios por franja y equipos para su curso, sin ambigüedad de fechas |
| **Administrador (bodega)** | Computador en el mostrador, varias pestañas, gente esperando | Aprobar rápido, entregar la unidad exacta por su código, ver lo vencido sin buscarlo |
| **Guardia** | Recibe el comprobante en papel | Un código grande y legible, y quién lo aprobó |

## 3. Principios

1. **Se entiende en un segundo.** Cada pantalla dice qué es y qué hacer antes de leerla entera. La palabra «bodega» se
   explica por lo que el usuario hace: pedir prestado.
2. **Lo disponible es real.** Nunca mostramos «disponible» si no lo está (regla 10 del PRD). La cantidad libre se ve
   siempre junto al equipo.
3. **La unidad exacta.** Los códigos de unidad (FX3-02) se muestran en monoespaciada, completos, nunca truncados.
4. **El texto siempre se lee.** Ningún efecto queda detrás del texto; todo texto cumple 4.5:1 o más.
5. **Calma con carácter.** Pocas cosas se mueven, despacio y con curvas reales; lo que se mueve sigue su propia forma.

## 4. Color

Tres tintas de marca, más neutros de papel y tinta. El amarillo es decorativo: nunca lleva texto encima ni se usa como
color de texto. Contraste medido con la fórmula WCAG.

### Tema claro (papel)

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--paper` | `#F5F6F8` | Fondo de la página | — |
| `--sheet` | `#FFFFFF` | Tarjetas, campos, comprobante | — |
| `--ink` | `#161A26` | Texto principal | 16.05:1 sobre `--paper` |
| `--ink-soft` | `#4B5163` | Texto secundario, etiquetas | 7.31:1 sobre `--paper` |
| `--rule` | `#D9DCE3` | Líneas y bordes | (no lleva texto) |
| `--magenta` | `#C2006A` | Acción principal, enlaces, foco de marca | 5.55:1 sobre `--paper`; blanco sobre magenta 6.0:1 |
| `--cyan` | `#0A6E9C` | Información, «en curso» | 5.64:1 sobre `--sheet` |
| `--yellow` | `#F2B705` | Solo decorativo (tramas, volúmenes, marcas) | no lleva texto |

### Tema oscuro (mesa de luz)

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--paper` | `#0E1116` | Fondo | — |
| `--sheet` | `#171B22` | Tarjetas, campos | — |
| `--ink` | `#F1F2F5` | Texto principal | 16.89:1 |
| `--ink-soft` | `#B4B9C6` | Texto secundario | 9.63:1 |
| `--rule` | `#2C313B` | Líneas | — |
| `--magenta` | `#FF5CA8` | Acción principal (texto oscuro `#14070E` encima, 6.89:1) | 6.62:1 sobre `--paper` |
| `--cyan` | `#5CC8F2` | Información | 9.04:1 sobre `--sheet` |
| `--yellow` | `#F2B705` | Decorativo | no lleva texto |

En oscuro las tintas se suman como luz (rojo, verde, azul); en claro se multiplican como tinta. Es el mismo concepto en
los dos temas.

## 5. Estados de una reserva

Los ocho estados del PRD (sección 4, «Recorrido»). Cada estado es una **marca de registro** cuyas tres tintas se van
juntando a medida que la reserva avanza, más su nombre en texto. Nunca una pastilla de color con un punto: el color
nunca es la única señal.

| Estado | Marca de registro | Texto (claro / fondo) | Texto (oscuro / fondo) | Frase de apoyo |
|---|---|---|---|---|
| **En revisión** | Tintas separadas | `#8A5A00` / `#FBEFD0` (5.18:1) | `#F3CF7A` / `#3A2F17` (8.77:1) | La bodega la está viendo |
| **Aprobada** | Tintas casi juntas | `#1B6B4F` / `#DDF1E8` (5.46:1) | `#8FDCB2` / `#173527` (8.28:1) | Lista para retirar |
| **En curso** | En registro (negro pleno) | `#0A6E9C` / `#DDEFF8` (4.77:1) | `#8CC6E6` / `#17283D` (8.05:1) | Los equipos están contigo |
| **Vencida** | El magenta se sale | `#B0005E` / `#FBE0EE` (5.65:1) | `#FF8DC0` / `#3D1A2B` (7.11:1) | Pasó la hora de devolver |
| **Devuelta** | En registro, en gris | `#4B5163` / `#ECEEF2` (6.81:1) | `#D4D6DC` / `#2A2E36` (9.37:1) | Todo de vuelta en su lugar |
| **Rechazada** | Marca tachada | `#9B1C1C` / `#F9E1E1` (6.55:1) | `#FF9C9C` / `#3D1C1C` (7.59:1) | La bodega no pudo aprobarla (con el motivo) |
| **Cancelada** | Marca vacía | `#4B5163` / `#ECEEF2` (6.81:1) | `#D4D6DC` / `#2A2E36` (9.37:1) | La cancelaste tú o la bodega |
| **No retirada** | Marca vacía con borde ocre | `#6B4A00` / `#F3EBDD` (6.81:1) | `#E5C79A` / `#352A1A` (8.66:1) | No se retiró a tiempo; las unidades se liberaron |

El fondo de color solo se usa en la ficha de una reserva y en el panel de la bodega; en listas, el estado se muestra
con la marca y el texto en su color, sin fondo.

## 6. Tipografía

| Rol | Familia | Pesos | Uso |
|---|---|---|---|
| Títulos | **Bricolage Grotesque** | 700, 800 | Nombre, títulos de sección y de tarjeta |
| Texto | **Atkinson Hyperlegible** | 400, 700 | Todo el texto corrido, campos, botones (diseñada para leerse bien) |
| Códigos | **JetBrains Mono** | 500 | Códigos de unidad y de reserva, horas en tablas |

Escala (base 17 px en texto corrido; nunca menos de 16 px para leer):

| Token | Tamaño | Interlineado | Uso |
|---|---|---|---|
| `--t-display` | clamp(3.4rem, 9.5vw, 8.6rem) | 0.9 | El nombre en la portada |
| `--t-h1` | clamp(2rem, 4.2vw, 3.1rem) | 1.05 | Título de pantalla |
| `--t-h2` | 1.6rem | 1.15 | Título de sección |
| `--t-h3` | 1.3rem | 1.2 | Título de tarjeta |
| `--t-body` | 1.0625rem (17 px) | 1.6 | Texto corrido |
| `--t-small` | 0.92rem | 1.45 | Metadatos, ayudas |
| `--t-code` | 0.95rem | 1.4 | Códigos |

Títulos con `text-wrap: balance`; párrafos con `text-wrap: pretty`; medida de 45 a 70 caracteres.

## 7. Espaciado, radios y profundidad

| Token | Valor | | Token | Valor | Uso |
|---|---|---|---|---|---|
| `--s-1` | 4px | | `--r-print` | 3px | Fotos, comprobante, pruebas (papel) |
| `--s-2` | 8px | | `--r-field` | 8px | Campos, etiquetas de estado |
| `--s-3` | 12px | | `--r-button` | 12px | Botones |
| `--s-4` | 16px | | `--r-card` | 14px | Tarjetas |
| `--s-5` | 24px | | | | |
| `--s-6` | 32px | | | | |
| `--s-7` | 48px | | | | |
| `--s-8` | 64px | | | | |
| `--s-9` | 96px | | | | |

**Profundidad:** una sombra de contacto y una ambiental, con la luz arriba a la izquierda. La elevación se declara una
vez: sombra o borde, no los dos.

## 8. Movimiento

- **Curva por defecto** `cubic-bezier(.16, 1, .3, 1)`; entradas de 300 a 600 ms, salidas más rápidas que las entradas.
- **Resortes** (amortiguados, sin rebote) para lo que sigue al usuario: el lente con el puntero, la escena con el scroll.
- **Los volúmenes se mueven como una serpiente:** la cola inicia el movimiento en la dirección del scroll, el cuerpo la
  sigue con retraso y la cinta sale de la escena recorriendo su propia forma. Nada gira solo; la composición es
  dirigida: el usuario ve lo que queremos que vea.
- **La trama ondula de lado**, en el plano de la pantalla, lenta, sin que los puntos se encimen.
- **La escena se ve completa en el primer cuadro.** El movimiento la enriquece; nunca se espera para ver algo.
- **Nada se disuelve como salida.** Lo que sale, sale moviéndose.
- Con `prefers-reduced-motion`, todo queda en su composición final y quieto. Las animaciones se pausan con la pestaña
  oculta.

## 9. Variables CSS (copiar a `tokens.css`)

```css
:root {
  /* color, tema claro (papel) */
  --paper: #F5F6F8; --sheet: #FFFFFF; --ink: #161A26; --ink-soft: #4B5163; --rule: #D9DCE3;
  --magenta: #C2006A; --on-magenta: #FFFFFF; --cyan: #0A6E9C; --yellow: #F2B705;
  --ink-c: #00A7E1; --ink-m: #E6007E; --ink-y: #FFD400;          /* tintas de proceso, solo gráficas */
  --st-review: #8A5A00; --st-review-bg: #FBEFD0;
  --st-approved: #1B6B4F; --st-approved-bg: #DDF1E8;
  --st-active: #0A6E9C; --st-active-bg: #DDEFF8;
  --st-overdue: #B0005E; --st-overdue-bg: #FBE0EE;
  --st-returned: #4B5163; --st-returned-bg: #ECEEF2;
  --st-rejected: #9B1C1C; --st-rejected-bg: #F9E1E1;
  --st-cancelled: #4B5163; --st-cancelled-bg: #ECEEF2;
  --st-noshow: #6B4A00; --st-noshow-bg: #F3EBDD;
  --blend: multiply;

  /* tipografía */
  --f-display: 'Bricolage Grotesque', system-ui, sans-serif;
  --f-body: 'Atkinson Hyperlegible', system-ui, sans-serif;
  --f-code: 'JetBrains Mono', ui-monospace, monospace;
  --t-display: clamp(3.4rem, 9.5vw, 8.6rem); --t-h1: clamp(2rem, 4.2vw, 3.1rem); --t-h2: 1.6rem; --t-h3: 1.3rem;
  --t-body: 1.0625rem; --t-small: .92rem; --t-code: .95rem;

  /* espacio, radios, profundidad, movimiento */
  --s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px; --s-5: 24px; --s-6: 32px; --s-7: 48px; --s-8: 64px; --s-9: 96px;
  --r-print: 3px; --r-field: 8px; --r-button: 12px; --r-card: 14px;
  --shadow: 0 1px 2px rgb(22 26 38 / .08), 0 18px 40px -22px rgb(22 26 38 / .35);
  --ease: cubic-bezier(.16, 1, .3, 1); --d-fast: 150ms; --d-base: 300ms; --d-slow: 600ms;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {
  --paper: #0E1116; --sheet: #171B22; --ink: #F1F2F5; --ink-soft: #B4B9C6; --rule: #2C313B;
  --magenta: #FF5CA8; --on-magenta: #14070E; --cyan: #5CC8F2;
  --ink-c: #FF2A4D; --ink-m: #19E07A; --ink-y: #3D6BFF;          /* en oscuro, tintas de luz */
  --st-review: #F3CF7A; --st-review-bg: #3A2F17; --st-approved: #8FDCB2; --st-approved-bg: #173527;
  --st-active: #8CC6E6; --st-active-bg: #17283D; --st-overdue: #FF8DC0; --st-overdue-bg: #3D1A2B;
  --st-returned: #D4D6DC; --st-returned-bg: #2A2E36; --st-rejected: #FF9C9C; --st-rejected-bg: #3D1C1C;
  --st-cancelled: #D4D6DC; --st-cancelled-bg: #2A2E36; --st-noshow: #E5C79A; --st-noshow-bg: #352A1A;
  --blend: screen; --shadow: 0 1px 2px rgb(0 0 0 / .4), 0 22px 44px -24px rgb(0 0 0 / .8);
  color-scheme: dark;
}}
:root[data-theme="dark"] {
  --paper: #0E1116; --sheet: #171B22; --ink: #F1F2F5; --ink-soft: #B4B9C6; --rule: #2C313B;
  --magenta: #FF5CA8; --on-magenta: #14070E; --cyan: #5CC8F2;
  --ink-c: #FF2A4D; --ink-m: #19E07A; --ink-y: #3D6BFF;          /* en oscuro, tintas de luz */
  --st-review: #F3CF7A; --st-review-bg: #3A2F17; --st-approved: #8FDCB2; --st-approved-bg: #173527;
  --st-active: #8CC6E6; --st-active-bg: #17283D; --st-overdue: #FF8DC0; --st-overdue-bg: #3D1A2B;
  --st-returned: #D4D6DC; --st-returned-bg: #2A2E36; --st-rejected: #FF9C9C; --st-rejected-bg: #3D1C1C;
  --st-cancelled: #D4D6DC; --st-cancelled-bg: #2A2E36; --st-noshow: #E5C79A; --st-noshow-bg: #352A1A;
  --blend: screen; --shadow: 0 1px 2px rgb(0 0 0 / .4), 0 22px 44px -24px rgb(0 0 0 / .8);
  color-scheme: dark;
}
```

## 10. Componentes

Todos tienen estados por defecto, hover, foco visible (borde de 3 px en `--cyan`, separado 3 px), activo y
deshabilitado. Áreas táctiles de 44 px o más.

- **Botón principal:** fondo `--magenta`, texto `--on-magenta`, radio `--r-button`, alto 48 px. Nombra la acción
  («Reservar equipo», «Aprobar»). Uno solo por pantalla. **Cargando:** el texto cambia a la acción en curso
  («Enviando…») y el botón queda deshabilitado, sin cambiar de tamaño.
- **Botón secundario:** sin fondo, borde `--rule` de 1.5 px; el borde pasa a `--ink-soft` en hover.
- **Campo:** fondo `--sheet`, borde `--rule`, radio `--r-field`, etiqueta arriba siempre visible (nunca solo
  placeholder). **Error:** borde y mensaje en `--st-rejected`, el mensaje dice el problema y cómo arreglarlo («La
  devolución debe ser después del retiro»). Fechas y horas con selector nativo, formato 24 h.
- **Tarjeta de equipo:** foto real en proporción 4:3 (la foto se separa en sus tres tintas y entra en registro al
  verse), nombre, área, unidades libres para las fechas elegidas (cuadros llenos y vacíos, más el número «3 de 4
  libres»), botón «Añadir a mi reserva». Si no hay unidades: «Sin unidades libres para estas fechas» y el botón pasa a
  «Ver otras fechas».
- **Tarjeta de espacio:** foto, nombre, quién puede reservarlo, franjas del día como una fila de bloques (libre,
  ocupada, la tuya); se reserva una franja.
- **Estado de reserva:** marca de registro + nombre (sección 5).
- **Comprobante:** papel blanco con radio `--r-print`, código de reserva grande en monoespaciada y magenta, quién,
  para qué, retiro, devolución, unidades con sus códigos, quién aprobó; barra de color de imprenta al pie. Se imprime
  igual (en papel siempre tema claro).

**Estados de pantalla:**

| Estado | Cómo se ve | Texto de ejemplo |
|---|---|---|
| **Cargando** | Tarjetas fantasma con la forma real, sin girar; nada salta al cargar | (sin texto) |
| **Vacío** | Tintas en calma en su zona y una frase con la acción | «Todavía no tienes reservas. Empieza por el catálogo.» |
| **Error** | Mensaje en `--st-rejected` con el problema y la salida | «No pudimos guardar tu reserva. Revisa tu conexión y vuelve a intentarlo; no se perdió nada.» |
| **Éxito** | La marca de registro entra en registro una vez; frase de qué sigue | «Recibimos tu reserva. Queda en revisión: te avisamos cuando la bodega la apruebe.» |

## 11. Datos y textos

- **Fechas:** «jue 3 dic» en listas; «jueves 3 de diciembre de 2026» en el comprobante. Sin formatos numéricos
  ambiguos (03/12).
- **Horas:** 24 h, «09:00», «17:20». Rangos con guion: «09:00–11:00».
- **Cantidades:** «3 de 4 libres»; «12 de 17» para equipos por cantidad; «Sin unidades libres» en vez de «0».
- **Códigos:** de unidad «FX3-02», de reserva «ARC-2614», siempre en `--f-code`, completos.
- **Tiempo restante:** «Devuelves hoy a las 17:00»; si falta menos de una hora, «Faltan 40 min». Vencida: «Vencida
  hace 25 min».
- **Estados:** siempre con su nombre del PRD, en minúscula dentro de frases («tu reserva está aprobada») y con
  mayúscula inicial como etiqueta.

## 12. Tono de voz

Cercano, claro y profesional; en «tú». Frases cortas que dicen qué pasó y qué sigue.

| Así sí | Así no |
|---|---|
| «Recibimos tu reserva. La bodega la revisa y te avisa.» | «¡Reserva enviada con éxito! 🎉» |
| «Sin unidades libres para estas fechas. Prueba otro día.» | «Error: stock insuficiente.» |
| «Devuelve los equipos hoy a las 17:00.» | «Recuerde que el incumplimiento puede acarrear sanciones.» |
| «Préstamo de equipos y espacios del COCOA.» | «La plataforma líder de gestión de activos.» |

## 13. Accesibilidad

- Todo texto con contraste de 4.5:1 o más (medido en las tablas); el texto grande, 3:1 o más.
- El color nunca es la única señal: cada estado lleva su nombre.
- Foco visible en todo control; navegación completa con teclado; orden de lectura igual al visual.
- Textos alternativos en fotos de equipos («Cámara Sony FX3 de frente»); los gráficos 3D son decorativos
  (`aria-hidden`).
- `prefers-reduced-motion` y `prefers-color-scheme` respetados; tema claro y oscuro con interruptor.
- Texto de 16 px o más; zoom al 200 % sin perder contenido.

## 14. No hacemos

- Estados en pastillas de color con un punto; el color como única señal.
- Efectos o fondos detrás del texto, o que lo tapen al hacer scroll.
- Dibujos vectoriales planos de objetos o escenas: los equipos se muestran con fotos reales; la profundidad, con 3D
  real o fotografía.
- Fondos planos sin luz ni profundidad en la portada.
- Giros automáticos de escenas, bamboleos y salidas con disolución.
- Animaciones que hay que esperar para entender la pantalla.
- Texto sobre el amarillo; texto gris de menos de 4.5:1.
- Emojis como iconos; mayúsculas sostenidas en texto corrido; «etiquetas» encima de los títulos.
- Promesas que el sistema no cumple (como pagos o chat interno, fuera de alcance en el PRD).

---

*Uso de IA: redactado con Webber (agente de diseño sobre Claude, Opus 5.5, en Claude Code), que exploró las direcciones
visuales en un estudio local y aplicó criterios de la skill Impeccable. La dirección y cada decisión son de Alexander
Kholodov, tras varias rondas de revisión.*
