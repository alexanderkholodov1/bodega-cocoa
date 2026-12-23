// Íconos de línea para los artículos que todavía no tienen foto de la bodega. Cada uno dibuja el tipo de objeto (cámara,
// trípode, micrófono, cable, tarjeta SD…) en gris, para que el catálogo se vea completo y se entienda sin foto real.
// icono(it) devuelve la clave según el nombre, la categoría y el tipo; svg(clave) devuelve el dibujo.
const D = {
  camara: '<rect x="8" y="22" width="48" height="30" rx="4"/><path d="M22 22l3-7h14l3 7"/><circle cx="32" cy="37" r="10"/><circle cx="32" cy="37" r="4"/><circle cx="49" cy="29" r="1.6"/>',
  video: '<rect x="8" y="20" width="36" height="26" rx="4"/><path d="M44 29l12-7v22l-12-7"/><circle cx="19" cy="14" r="5"/><circle cx="33" cy="14" r="5"/>',
  lente: '<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="14"/><circle cx="32" cy="32" r="6"/><path d="M20 14l4 6M44 14l-4 6"/>',
  tripode: '<rect x="24" y="8" width="16" height="10" rx="2"/><path d="M32 18v14M32 32L16 56M32 32l16 24M32 32v24"/><path d="M12 24h12"/>',
  microfono: '<rect x="24" y="6" width="16" height="28" rx="8"/><path d="M16 28v4a16 16 0 0 0 32 0v-4M32 48v10M22 58h20"/><path d="M24 16h16M24 22h16"/>',
  grabadora: '<rect x="18" y="6" width="28" height="52" rx="5"/><rect x="23" y="12" width="18" height="12" rx="1.5"/><circle cx="32" cy="38" r="6"/><circle cx="32" cy="38" r="1.5"/><path d="M24 50h16"/>',
  mezcla: '<rect x="6" y="14" width="52" height="36" rx="4"/><path d="M18 22v20M32 22v20M46 22v20"/><rect x="14" y="28" width="8" height="5" rx="1"/><rect x="28" y="35" width="8" height="5" rx="1"/><rect x="42" y="25" width="8" height="5" rx="1"/>',
  luz: '<path d="M32 8a14 14 0 0 0-8 25c2 2 3 4 3 7h10c0-3 1-5 3-7a14 14 0 0 0-8-25z"/><path d="M27 46h10M28 52h8"/><path d="M8 24h6M50 24h6M12 10l4 4M52 10l-4 4"/>',
  panelLed: '<rect x="8" y="10" width="48" height="34" rx="3"/><circle cx="20" cy="20" r="2.5"/><circle cx="32" cy="20" r="2.5"/><circle cx="44" cy="20" r="2.5"/><circle cx="20" cy="32" r="2.5"/><circle cx="32" cy="32" r="2.5"/><circle cx="44" cy="32" r="2.5"/><path d="M32 44v12M22 58h20"/>',
  bateria: '<rect x="6" y="20" width="46" height="26" rx="4"/><path d="M52 29h6v8h-6"/><path d="M16 28v10M24 28v10M32 28v10"/>',
  cable: '<rect x="4" y="24" width="13" height="16" rx="2.5"/><rect x="47" y="24" width="13" height="16" rx="2.5"/><path d="M8 29h5M8 35h5M51 29h5M51 35h5"/><path d="M17 32c9 0 8-15 15-15s6 30 15 15"/>',
  hdmi: '<path d="M10 14h44v16l-7 9H17l-7-9z"/><path d="M18 22h28M18 28h28"/><path d="M32 39v18"/><path d="M26 57h12"/>',
  sd: '<path d="M16 6h24l10 10v38a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z"/><path d="M20 12v10M26 12v10M32 12v10M38 12v10"/><path d="M20 44h16"/>',
  usb: '<rect x="20" y="30" width="24" height="26" rx="3"/><rect x="24" y="8" width="16" height="22"/><rect x="28" y="13" width="3" height="5"/><rect x="34" y="13" width="3" height="5"/><circle cx="32" cy="44" r="3"/>',
  disco: '<rect x="6" y="16" width="52" height="32" rx="5"/><path d="M14 40h22"/><circle cx="48" cy="38" r="3"/><path d="M14 24h14M14 30h8"/><path d="M20 48v6M44 48v6"/>',
  vr: '<path d="M6 22a6 6 0 0 1 6-6h40a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H40l-4-8h-8l-4 8H12a6 6 0 0 1-6-6z"/><circle cx="20" cy="31" r="5"/><circle cx="44" cy="31" r="5"/>',
  pantalla: '<rect x="6" y="10" width="52" height="34" rx="3"/><path d="M32 44v10M20 56h24"/>',
  computador: '<rect x="12" y="10" width="40" height="30" rx="3"/><path d="M8 50h48l-4-10H12z"/><path d="M28 45h8"/>',
  telefono: '<rect x="18" y="6" width="28" height="52" rx="5"/><path d="M28 12h8M30 52h4"/>',
  estabilizador: '<rect x="20" y="8" width="24" height="16" rx="3"/><path d="M32 24v8"/><path d="M14 32h36"/><path d="M14 32v14a4 4 0 0 0 4 4h0M50 32v14a4 4 0 0 1-4 4h0"/><rect x="28" y="40" width="8" height="18" rx="3"/>',
  grip: '<path d="M32 8v48M20 56h24"/><path d="M32 18h22M32 34h-18"/><rect x="48" y="14" width="8" height="8" rx="1"/><rect x="8" y="30" width="8" height="8" rx="1"/>',
  audifonos: '<path d="M12 40V32a20 20 0 0 1 40 0v8"/><rect x="8" y="38" width="10" height="16" rx="4"/><rect x="46" y="38" width="10" height="16" rx="4"/>',
  kit: '<rect x="6" y="20" width="52" height="34" rx="4"/><path d="M22 20v-6a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v6"/><path d="M6 34h52M28 34v6h8v-6"/>',
  estudio: '<rect x="8" y="8" width="48" height="48" rx="3"/><path d="M8 40h48"/><circle cx="22" cy="24" r="5"/><path d="M34 18h14M34 26h14"/><path d="M26 40v16M38 40v16"/>',
  sala: '<path d="M10 56V14a3 3 0 0 1 3-3h30a3 3 0 0 1 3 3v42"/><path d="M6 56h52"/><circle cx="38" cy="36" r="2"/><path d="M46 20h8v36"/>',
  caja: '<path d="M32 8l22 11v26L32 56 10 45V19z"/><path d="M10 19l22 11 22-11M32 30v26"/>',
  enchufe: '<path d="M22 8v14M42 8v14"/><path d="M14 22h36v10a18 18 0 0 1-36 0z"/><path d="M32 50v8"/>',
};
// Palabras del nombre o de la categoría → ícono. El primero que coincide gana, de lo más específico a lo más general.
const REGLAS = [
  [/hdmi|displayport|cable de v[ií]deo/i, 'hdmi'], [/\bsd\b|micro ?sd|tarjeta|memoria|cfast|cfexpress|compact ?flash/i, 'sd'], [/usb|flash|pendrive|pen drive/i, 'usb'],
  [/disco duro|ssd|\bhdd\b|atomos|monitor.?grabador|unidad externa/i, 'disco'], [/cable|cord[oó]n|extensi[oó]n|adaptador|conector|xlr|jack|rca|alimentador|cargador/i, 'cable'],
  [/bater[ií]a|np-?f|v-?mount|pila/i, 'bateria'], [/gimbal|ronin|estabilizador|steadicam|weebill|glidecam/i, 'estabilizador'],
  [/tr[ií]pode|monopie|rotula|r[oó]tula|tripod/i, 'tripode'], [/lente|[oó]ptic|objetivo|\bmm\b.*f\/?\d|f\/\d|filtro/i, 'lente'],
  [/lavalier|micr[oó]fon|boom|shotgun|\bmic\b|inal[aá]mbrico|sm7|rode/i, 'microfono'], [/mezclador|mixer|consola de audio|interfaz de audio/i, 'mezcla'],
  [/grabadora|recorder|zoom h|tascam|podcast.*kit/i, 'grabadora'], [/aud[ií]fono|headphone|monitoreo/i, 'audifonos'],
  [/panel led|\bled\b|softbox|reflector|difusor|luz|lighting|aputure|foco|sombrilla|umbrella|bandera|flag|bounce/i, 'luz'],
  [/quest|oculus|realidad virtual|\bvr\b|visor|hololens/i, 'vr'], [/tv\b|televisi|pantalla|monitor|proyector|beamer/i, 'pantalla'],
  [/imac|mac ?book|laptop|port[aá]til|computador|pc\b|ordenador/i, 'computador'], [/celular|tel[eé]fono|iphone|smartphone|mojo|tablet|ipad/i, 'telefono'],
  [/grip|clamp|c-?stand|sandbag|saco de arena|brazo|abrazadera|dolly|slider|riel/i, 'grip'], [/blackmagic|pocket|bmpcc|sony fx|fx\d|canon|eos|r6|mirrorless|dslr|c[aá]mara|camera|nikon|lumix|a7/i, 'camara'],
  [/camcorder|videoc[aá]mara|pxw|z90|handycam|cine/i, 'video'], [/cinema|video/i, 'video'], [/foto/i, 'camara'],
];
export function icono(it = {}) {
  if (it.type === 'espacio') return /estudio|set|tv|podcast|radio|cabina/i.test(it.name || '') ? 'estudio' : 'sala';
  if (it.type === 'kit') return 'kit';
  const texto = `${it.name || ''} ${it.cat || ''} ${it.area || ''}`;
  for (const [re, k] of REGLAS) if (re.test(texto)) return k;
  return it.type === 'cantidad' ? 'enchufe' : 'caja';
}
export const CLAVES = Object.keys(D);
export const svg = (clave, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${D[clave] || D.caja}</svg>`;
// El recuadro de un artículo sin foto: el ícono del tipo de objeto sobre un fondo suave
export const sinFoto = (it, cls = '', etiqueta = true) => { const k = icono(it);
  return `<div class="ph ph-none ${cls}" data-ic="${k}" role="img" aria-label="${(it.name || 'Artículo').replace(/"/g, '&quot;')}, sin foto todavía">${svg(k)}${etiqueta ? '<small>Sin foto todavía</small>' : ''}</div>`; };
