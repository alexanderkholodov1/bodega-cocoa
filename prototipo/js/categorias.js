// La categoría de un artículo que llegó sin ella (289 productos del catálogo de la bodega no estaban publicados en su
// tienda web y por eso no tienen). Se adivina por el nombre, solo hacia las categorías que la bodega ya usa, y nunca
// cambia una categoría que ya existe. Lo que no se reconoce queda en «Sin categoría» para que la bodega lo decida.
// El orden importa: lo más específico primero (un «Hard case for FS7» es un accesorio, no una cámara).
const REGLAS = [
  ['medios-interactivos', /daydream|dayderam|ray-ban/],
  ['accesorios-de-camara', /\bcase\b|maleta|bater[ií]a|cargador|gargador|charger|\bbp-u|np-f|f970|\bcard\b|xqd|cfexpress|accesor|viewfinder|\bvisor|battery|\bbc-u|expander|remote|control de google|pilas|d-tap|cable usb|ecoflow|adaptador 12v|carring/],
  ['luces-y-accesorios', /light stand|ikan (stand|v2)/],
  ['tripodes', /tr[ií]pode|hi hat|sachtler|manfrotto|picture plus/],
  ['luces-y-accesorios', /\bluz\b|luces|\bled\b|arri|hensel|ikan|astera|fresnel|softbox|scrim|\bflags?\b|bandera|cucoloris|visera|barndoor|dimmer|fluo-tec|godox|ulanzi|umbrella|difusora/],
  ['grip', /dolly|riel|gr[uú]a|patines|llantas|ruedas|bungie|eslingas|grasa|llave|nivel|shoulder|offset|handlers|contrapeso|rods|smallrig|plate|yokes|follow|matte ?box|tilta|wooden camera|spring tripod/],
  ['optica', /\blente|\blens\b|cine ds|cinealta|zeiss|nikkor|sony e[ -]|selp|montura|filtro|promist|soporte de lentes|macro/],
  ['camaras', /c[aá]mara|canon (7d|eos|rebel)|rebel t|nikon d\d|sony (fx6|fs700|pxw|ea50)|komodo|insta ?360|drone|iphone|samsung s8/],
  ['microfonia-y-accesorios', /micr[oó]fono|microphone|micro boom|lavalier|\bboom|ca[nñ]a|zepellin|pop filter|reflection filter|auray|k-tek|sm7b|podmic|at4040|uwp|transmisor|receptor de micr|ecm-|hollyland|xlr/],
  ['grabadoras-y-mezcladoras', /zoom (f6|f8|livetrak)|rodecaster|mixer|mezcl|amplificador|yamaha|parlante|loudspeaker|bose|jbl|harman|subwoofer|headphones|auriculares|isoacoustics|comtek|ultralite/],
  ['accesorios-de-video', /atem|tricaster|atomos|monitor|televisor|\btv\b|benq|ultrastudio|davinci|inversor|sdi|intercom|clearcom|beltpack|croma|vpl-|mac ?book|mac mini|editora|editoria|cable|regulador/],
];
export function adivinaCat(nombre, existentes) {
  const n = String(nombre || '').toLowerCase();
  const r = REGLAS.find(([slug, re]) => existentes.has(slug) && re.test(n));
  return r ? r[0] : '';
}
