// Íconos dibujados para lo que no tiene foto todavía. Línea de tinta con un detalle rojo (la identidad USFQ: negro, blanco
// y rojo), nunca un recuadro gris vacío. Cada artículo toma el ícono de lo que es: primero por su nombre (en el catálogo
// de la bodega muchos no tienen categoría), luego por su categoría y, si nada coincide, una caja de la bodega.

const S = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square" stroke-linejoin="miter"';
const R = 'class="ac"', L = 'class="al"'; // el detalle rojo: relleno (ac) o línea (al)
const DIBUJOS = {
  camara: `<rect x="8" y="20" width="48" height="32" ${S}/><rect x="20" y="13" width="14" height="7" ${S}/><circle cx="32" cy="36" r="10" ${S}/><circle cx="32" cy="36" r="4" ${S}/><rect x="46" y="25" width="5" height="4" ${R}/>`,
  lente: `<rect x="8" y="22" width="30" height="20" ${S}/><rect x="38" y="16" width="16" height="32" ${S}/><path d="M22 22v20" ${S}/><path d="M14 22v20" ${L}/>`,
  filtro: `<circle cx="32" cy="32" r="22" ${S}/><circle cx="32" cy="32" r="15" ${S}/><path d="M22 42l20-20" ${L}/>`,
  microfono: `<rect x="24" y="6" width="16" height="30" rx="8" ${S}/><path d="M16 30a16 16 0 0 0 32 0" ${S}/><path d="M32 46v10M22 56h20" ${S}/><path d="M24 18h16M24 24h16" ${L}/>`,
  luz: `<rect x="10" y="16" width="30" height="24" ${S}/><path d="M40 16l8-6M40 40l8 6M27 40v16M17 58l10-6 10 6" ${S}/><path d="M50 22l8-3M51 28h8M50 34l8 3" ${L}/>`,
  tripode: `<rect x="22" y="8" width="20" height="9" ${S}/><path d="M32 17L13 58M32 17l19 41M32 17v41" ${S}/><path d="M21 42h22" ${L}/>`,
  bateria: `<rect x="10" y="18" width="38" height="28" ${S}/><rect x="48" y="26" width="6" height="12" ${S}/><rect x="15" y="23" width="9" height="18" ${R}/><rect x="27" y="23" width="9" height="18" ${R}/>`,
  cable: `<path d="M12 46c14 0 8-28 22-28s10 28 18 28" ${S}/><rect x="4" y="40" width="10" height="12" ${S}/><rect x="50" y="40" width="10" height="12" ${S}/><path d="M56 40v-6" ${L}/>`,
  mezcladora: `<rect x="6" y="12" width="52" height="40" ${S}/><path d="M18 20v24M32 20v24M46 20v24" ${S}/><rect x="13" y="24" width="10" height="6" ${R}/><rect x="27" y="34" width="10" height="6" ${R}/><rect x="41" y="27" width="10" height="6" ${R}/>`,
  parlante: `<rect x="16" y="6" width="32" height="52" ${S}/><circle cx="32" cy="38" r="10" ${S}/><circle cx="32" cy="18" r="4" ${S}/><circle cx="32" cy="38" r="3" ${R}/>`,
  auriculares: `<path d="M12 40V32a20 20 0 0 1 40 0v8" ${S}/><rect x="8" y="38" width="10" height="16" ${S}/><rect x="46" y="38" width="10" height="16" ${S}/><path d="M18 50c4 6 10 6 14 6" ${L}/>`,
  computadora: `<rect x="6" y="8" width="52" height="34" ${S}/><path d="M26 42v8M38 42v8M18 54h28" ${S}/><path d="M14 34h20" ${L}/>`,
  visor: `<rect x="8" y="20" width="48" height="24" rx="6" ${S}/><circle cx="23" cy="32" r="6" ${S}/><circle cx="41" cy="32" r="6" ${S}/><path d="M29 32h6" ${L}/><path d="M8 28H3M56 28h5" ${S}/>`,
  maleta: `<rect x="6" y="20" width="52" height="34" ${S}/><path d="M24 20v-7h16v7" ${S}/><path d="M6 32h52" ${S}/><rect x="14" y="29" width="6" height="7" ${R}/><rect x="44" y="29" width="6" height="7" ${R}/>`,
  tarjeta: `<path d="M16 6h24l10 10v42H16z" ${S}/><path d="M22 6v10M28 6v10M34 6v10" ${S}/><rect x="22" y="30" width="22" height="14" ${R}/>`,
  telefono: `<circle cx="32" cy="32" r="26" ${L}/><rect x="22" y="12" width="20" height="40" rx="3" ${S}/><path d="M29 46h6" ${S}/>`,
  drone: `<rect x="24" y="26" width="16" height="12" ${S}/><path d="M24 26L14 16M40 26l10-10M24 38L14 48M40 38l10 10" ${S}/><path d="M6 14h16M42 14h16M6 50h16M42 50h16" ${L}/>`,
  estudio: `<rect x="10" y="12" width="34" height="22" ${S}/><path d="M44 18l12-5v20l-12-5" ${S}/><path d="M27 34v14M15 58l12-10 12 10" ${S}/><circle cx="17" cy="19" r="3" ${R}/>`,
  sonido: `<path d="M6 32h6l4-12 6 26 6-34 6 40 6-30 6 20 4-10h8" ${S}/><path d="M6 54h52" ${L}/>`,
  aula: `<rect x="10" y="6" width="44" height="26" ${S}/><path d="M28 14l10 5-10 5z" ${R}/><path d="M8 44h14M8 54h14M26 44h12M26 54h12M42 44h14M42 54h14" ${S}/>`,
  caja: `<rect x="10" y="22" width="44" height="32" ${S}/><path d="M6 14h52v8H6z" ${S}/><path d="M28 14v16h8V14" ${L}/>`,
};

// Por nombre: el orden importa (un «cable de batería» es un cable; un «cargador» va con las baterías)
const POR_NOMBRE = [
  [/^estudio de tv|^estudio de fotograf/i, 'estudio'], [/^sala de cine|proyector|vpl-/i, 'aula'],
  [/\bcable|xlr\b|hdmi|\busb\b|adaptador|bungie|eslinga|extensi[oó]n|\bsdi\b|conector/i, 'cable'],
  [/bater[ií]a|battery|cargador|charger|gargador|\bpilas?\b|ecoflow|power station|v-mount|np-f|\bbp-u|\bbc-u|regulador de voltaje/i, 'bateria'],
  [/\bfiltro|filter|promist|matte ?box|\bnd\d/i, 'filtro'],
  [/\blente|\blens|cinealta|zeiss|nikkor|rokinon|\b\d{2,3}\s?mm\b|optic|\bef-?s?\d|macro usm|selp/i, 'lente'],
  [/rodecaster|mezclad|mixer|consola de audio|interfa(z|ce) de audio|zoom h\d|grabadora|recorder|tascam|ultralite/i, 'mezcladora'],
  [/aud[ií]fono|auricular|headphone|clear-?com|intercom|beltpack|comtek|solidcom/i, 'auriculares'],
  [/parlante|speaker|loudspeaker|altavoz|\bbose\b|\bjbl\b|amplificador|subwoofer|monitor de audio|yamaha hs|receiver/i, 'parlante'],
  [/micr[oó]fono|\bmic\b|microphone|\bboom\b|caña|pop filter|lavalier|\blark\b|podmic|receptor de micr|wireless go|sm7|zep+el+in|\becm-|k-tek|auray (dusm|wss)/i, 'microfono'],
  [/drone|mavic/i, 'drone'],
  [/daydream|\bvr\b|quest|oculus|ray-?ban|visor|headset|gafas/i, 'visor'],
  [/iphone|celular|smartphone|\bmojo\b|gimbal de celular|samsung s\d/i, 'telefono'],
  [/\bluz\b|\bluces\b|light|\bled\b|arri\b|hensel|fresnel|softbox|astera|fluo-?tec|scrim|\bflags?\b|bandera|umbrella|paraguas|barndoor|dimmer|consola de luces|cucoloris|difusor|reflector|\bikan (helia|lyra|stratus)/i, 'luz'],
  [/tarjeta|\bcard\b|memoria|\bssd\b|disco|\bxqd\b/i, 'tarjeta'],
  [/maleta|\bcase\b|\bbag\b|carring|hprc|estuche|mochila|\bkit\b/i, 'maleta'],
  [/c[aá]mara|camera|\brebel\b|komodo|\bred\b|nikon d|\beos\b|\b[5-7]d\b|\bfx[369]\b|\bfs[57]\b|blackmagic|insta ?360|gopro|camcorder|z90|\bfs700\b|pxw-|\bea50\b|viewfinder/i, 'camara'],
  [/tr[ií]pode|tripod|\bstand\b|dolly|riel|gr[uú]a|shoulder|\bplatos?\b|manfrotto|sachtler|freddie|patines|llantas|ruedas|slider|ronin|estabilizador|follow focus|bridge plate|rig\b|\bstands\b|\brods\b/i, 'tripode'],
  [/\bmac\b|macbook|imac|\bcpu\b|laptop|port[aá]til|computador|monitor|\bbenq\b|davinci|tricaster|\batem\b|editora|switcher|atomos|panel|\btv samsung/i, 'computadora'],
];
const POR_CATEGORIA = {
  camaras: 'camara', foto: 'camara', 'accesorios-de-camara': 'camara', 'accesorios-de-video': 'computadora', optica: 'lente',
  grip: 'tripode', tripodes: 'tripode', soporte: 'tripode', 'luces-y-accesorios': 'luz', luces: 'luz',
  'microfonia-y-accesorios': 'microfono', audio: 'microfono', 'grabadoras-y-mezcladoras': 'mezcladora',
  mojo: 'telefono', interactividad: 'visor', 'medios-interactivos': 'visor', vr: 'visor', maquina: 'computadora',
  'sala-ms-204': 'computadora', 'salas-de-proyeccion': 'aula', kits: 'maleta', accesorios: 'cable',
};
const ESPACIOS = [[/podcast/i, 'microfono'], [/tv|televisi/i, 'estudio'], [/laboratorio|ms-?204|lab/i, 'computadora'], [/sonido|audio/i, 'sonido'], [/aula|h104|cine|proyecci/i, 'aula']];

export function tipoDe(it) {
  if (it.type === 'espacio') return (ESPACIOS.find(([re]) => re.test(it.name)) || [0, 'aula'])[1];
  for (const [re, t] of POR_NOMBRE) if (re.test(it.name)) return t;
  if (it.type === 'kit') return 'maleta';
  return POR_CATEGORIA[it.cat] || 'caja';
}
export const dibujo = t => `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${DIBUJOS[t] || DIBUJOS.caja}</svg>`;
// El recuadro que reemplaza a la foto: el dibujo grande, centrado, sobre el fondo de la tarjeta
export const icono = (it, cls = '') => `<div class="ph ph-ico ${cls}" role="img" aria-label="${String(it.name).replace(/"/g, '&quot;')}, sin foto: ícono de ${NOMBRES[tipoDe(it)]}">${dibujo(tipoDe(it))}</div>`;
const NOMBRES = { camara: 'cámara', lente: 'lente', filtro: 'filtro', microfono: 'micrófono', luz: 'luz', tripode: 'soporte', bateria: 'batería', cable: 'cable', mezcladora: 'grabadora o mezcladora', parlante: 'parlante', auriculares: 'audífonos', computadora: 'computadora', visor: 'realidad virtual', maleta: 'kit o maleta', tarjeta: 'tarjeta de memoria', telefono: 'periodismo móvil', drone: 'dron', estudio: 'estudio de TV', sonido: 'sala de sonido', aula: 'sala o aula', caja: 'artículo de la bodega' };
export const TIPOS_ICONO = Object.keys(DIBUJOS);
