// De dónde sale el catálogo del portal.
//  - 'firebase': el catálogo de la bodega que entregó el profesor (el completo, del 14 de diciembre), leído de Firestore
//    en el proyecto bodega-cocoa (o de los emuladores locales con ?firebase=emulador). Las tablas son las del profesor,
//    con sus mismos nombres; este archivo es el único que las conoce. Un adaptador de Supabase leería las mismas tablas.
//  - 'demo': los artículos inventados de data.js, solo si se pide a propósito con ?catalogo=demo.
// Si Firestore no responde o el catálogo está vacío, el portal no inventa artículos: muestra el error y deja reintentar.
// Devuelve { fuente, categorias, items, cast }: items con la forma que usa app.js, y cast, el artículo de cada papel
// en las reservas de ejemplo.
import { adivinaCat } from './categorias.js';
import { CATEGORIAS, seedItems, DEMO_CAST } from './data.js';

import { firebase } from './firebase.js';

export async function cargarCatalogo() {
  const pide = new URLSearchParams(location.search).get('catalogo');
  if (pide === 'demo') return { fuente: 'demo', categorias: CATEGORIAS, items: seedItems(), cast: DEMO_CAST };
  let t;
  try {
    t = await leerFirestore();
  } catch (e) {
    console.warn('No se pudo leer el catálogo de Firebase.', e);
    sinCatalogo('No pudimos leer el catálogo de la bodega. Revisa tu conexión e inténtalo de nuevo.');
  }
  if (!t.products.length) sinCatalogo('El catálogo de la bodega todavía no está cargado.');
  return desdeTablas(t);
}

// Sin catálogo no hay portal: se dice qué pasó, se ofrece reintentar y se detiene la carga (nunca datos inventados)
function sinCatalogo(texto) {
  const portal = document.getElementById('portal');
  if (portal) portal.innerHTML = `<section class="wrap pbody"><h1>Bodega COCOA</h1><p role="alert">${texto}</p>
    <p><button type="button" class="btn" onclick="location.reload()">Reintentar</button></p></section>`;
  throw new Error(texto);
}

async function leerFirestore() {
  const { fs, db } = await firebase();
  // Una sola lectura: el catálogo compilado por npm run importar (las tablas del profesor, sin las series)
  const plazo = new Promise((_, no) => setTimeout(() => no(new Error('Firestore no respondió')), 8000));
  const doc = await Promise.race([plazo, fs.getDoc(fs.doc(db, 'catalogo', 'actual'))]);
  const out = doc.exists() ? JSON.parse(doc.data().tablas) : { products: [] };
  return out;
}

// Las tablas del profesor, convertidas a los artículos del portal
export function desdeTablas(t) {
  const cats = new Map(t.categories.map(c => [c.id, c])), porSlug = new Map(t.categories.map(c => [c.slug, c])), slugs = new Set(porSlug.keys());
  const foto = pid => t.product_images.filter(i => i.product_id === pid && i.url)
    .sort((a, b) => b.is_primary - a.is_primary || a.sort_order - b.sort_order)[0]?.url || null;
  const limpio = s => (s || '').replace(/^'?-?\s*/, '').trim();

  const productos = t.products.map(p => {
    const units = t.assets.filter(a => a.product_id === p.id && a.status !== 'baja')
      .sort((a, b) => a.legacy_id - b.legacy_id)
      // El código que se escribe en el retiro es el número de activo de EZRentOut (legacy_id): lo tienen todas las
      // unidades y es el que la bodega ya usa. La serie, cuando existe, sirve para comprobar.
      .map(a => ({ code: String(a.legacy_id), serial: a.serial_number, state: a.status === 'mantenimiento' ? 'mant' : 'ok' }));
    const qty = t.stock_items.filter(s => s.product_id === p.id).reduce((n, s) => n + s.quantity, 0);
    const c = cats.get(p.category_id) || porSlug.get(adivinaCat(p.name, slugs));
    // Los productos que no estaban publicados en la tienda web no tienen categoría (289 en el catálogo completo): se
    // adivina por su nombre (categorias.js); los que no se reconocen quedan en «Sin categoría»
    // Algunos equipos están a la vez como unidades con serie y como stock: se cuentan solo por sus unidades, y se avisa
    let desc = limpio(p.description);
    if (units.length && qty) desc = `${desc ? `${desc} ` : ''}(El inventario también lo registra como ${qty} en stock sin serie; aquí se cuentan solo sus ${units.length} unidades con código.)`;
    return { id: `p${p.id}`, name: p.name, cat: c?.slug || 'sin-categoria', area: nombreCat(c?.name) || 'Sin categoría', type: units.length ? 'unidades' : 'cantidad',
      src: foto(p.id), alt: p.name, desc, brand: p.vendor, includes: [], units, qty };
  });

  // Cada fila de kits es un kit físico ("KIT Sony PXW-Z90V #1", "#2"): los iguales se agrupan en un artículo con una
  // unidad por kit, como los modelos iguales de equipos.
  const nombre = id => t.products.find(p => p.id === id)?.name || 'Componente';
  const grupos = new Map();
  for (const k of [...t.kits].sort((a, b) => a.id - b.id)) {
    const base = k.name.replace(/\s*#\d+\s*$/, '').trim();
    if (!grupos.has(base)) grupos.set(base, []);
    grupos.get(base).push(k);
  }
  const kits = [...grupos].map(([base, ks]) => {
    const includes = t.kit_items.filter(i => i.kit_id === ks[0].id).map(i => `${i.quantity} × ${nombre(i.product_id)}`);
    // Algunos kits no tienen su contenido en kit_items: su detalle está solo en la descripción
    const area = includes.length ? `${includes.length} ${includes.length === 1 ? 'componente' : 'componentes'}` : 'Contenido en la descripción';
    return { id: `k${ks[0].id}`, name: base, cat: 'kits', area, type: 'kit',
      src: ks[0].image_url, alt: base, desc: limpio(ks[0].description), includes,
      units: ks.map(k => ({ code: `K${k.legacy_id}`, state: 'ok' })) };
  });

  // Los espacios son los 5 de la bodega (PRD S12), con sus reglas en data.js (quién los reserva, computadoras). El
  // catálogo del curso trae esos mismos espacios como kits o productos («H104», «Sala de cine H104», «Estudio de TV»…):
  // se vuelven el espacio, con su foto, su descripción y lo que tienen, y dejan de aparecer como equipo. Así nadie
  // reserva el H104 por la puerta del kit.
  const ESPACIO = [[/^estudio de tv$/i, 'tv'], [/^estudio podcast$/i, 'podcast'], [/^(h104|sala de cine h104)$/i, 'h104'], [/^laboratorio ms-?204$/i, 'lab'], [/^sala de sonido$/i, 'sonido']];
  const espacioDe = n => ESPACIO.find(([re]) => re.test((n || '').trim()))?.[1];
  const espacios = seedItems().filter(i => i.type === 'espacio').map(e => {
    const del = [...kits, ...productos].filter(x => espacioDe(x.name) === e.id), k = del.find(x => x.type === 'kit') || del[0];
    if (!k) return e;
    const desc = del.map(x => x.desc).filter(Boolean).sort((a, b) => b.length - a.length)[0];
    return { ...e, src: k.src || e.src, alt: e.name, desc: desc || e.desc, includes: del.flatMap(x => x.includes || []) };
  });
  const items = [...productos.filter(p => !espacioDe(p.name)), ...kits.filter(k => !espacioDe(k.name)), ...espacios];

  const usadas = new Set(productos.map(p => p.cat));
  const categorias = [...t.categories].filter(c => usadas.has(c.slug)).sort((a, b) => a.name.localeCompare(b.name, 'es'))
    .map(c => ({ id: c.slug, name: nombreCat(c.name) }));
  if (usadas.has('sin-categoria')) categorias.push({ id: 'sin-categoria', name: 'Sin categoría' });
  if (kits.length) categorias.push({ id: 'kits', name: 'Kits' });
  categorias.push({ id: 'espacios', name: 'Espacios' });

  return { fuente: 'firebase', categorias, items, cast: elenco(productos, kits) };
}

// «Default» es el nombre interno de la tienda web para lo que no se clasificó: en pantalla, «Otros»
function nombreCat(n) { return n && /^default$/i.test(n.trim()) ? 'Otros' : n; }

// Elige, para cada papel de las reservas de ejemplo, un artículo real con unidades suficientes
function elenco(productos, kits) {
  const conUnidades = productos.filter(p => p.type === 'unidades').sort((a, b) => b.units.length - a.units.length);
  const lotes = productos.filter(p => p.type === 'cantidad' && p.qty > 0).sort((a, b) => b.qty - a.qty);
  const usados = new Set();
  // menos: el que tenga menos unidades (la grabadora: con dos ocupadas en las reservas de ejemplo, queda una libre y
  // aparece «Simular: otra persona la reserva ahora»)
  const toma = (min, prefiere, menos = false) => {
    const libres = conUnidades.filter(p => !usados.has(p.id) && p.units.length >= min);
    if (menos) libres.reverse();
    const it = libres.find(p => prefiere && p.cat === prefiere) || libres[0];
    if (!it) throw new Error(`El catálogo no tiene un artículo con ${min} unidades para la demo`);
    usados.add(it.id); return it.id;
  };
  return {
    cam: toma(3, 'camaras'), multi: toma(6), audio: toma(3, 'grabadoras-y-mezcladoras', true), foto: toma(2), estab: toma(2, 'tripodes'),
    mic: toma(2, 'microfonia-y-accesorios'), cam2: toma(1),
    lote: lotes[0].id, lote2: (lotes[1] || lotes[0]).id, kit: kits[0].id, tv: 'tv', lab: 'lab',
  };
}
