// De dónde sale el catálogo del portal.
//  - 'firebase': el catálogo demo del curso, leído de Firestore (hoy, de los emuladores locales: npm run emulador e
//    npm run importar). Las tablas son las del profesor, con sus mismos nombres; este archivo es el único que las conoce.
//    Un adaptador de Supabase leería las mismas tablas y devolvería lo mismo.
//  - 'demo': los artículos inventados de data.js, cuando no hay emulador, fuera de esta máquina o con ?catalogo=demo.
// Devuelve { fuente, categorias, items, cast }: items con la forma que usa app.js, y cast, el artículo de cada papel
// en las reservas de ejemplo.
import { CATEGORIAS, seedItems, DEMO_CAST } from './data.js';

const SDK = 'https://www.gstatic.com/firebasejs/11.0.2';
const EMULADOR = { project: 'demo-bodega-cocoa', host: '127.0.0.1' };
const TABLAS = ['categories', 'products', 'assets', 'stock_items', 'product_images', 'kits', 'kit_items'];

export async function cargarCatalogo() {
  const demo = { fuente: 'demo', categorias: CATEGORIAS, items: seedItems(), cast: DEMO_CAST };
  const local = ['127.0.0.1', 'localhost'].includes(location.hostname);
  if (!local || new URLSearchParams(location.search).get('catalogo') === 'demo') return demo;
  try {
    await fetch(`http://${EMULADOR.host}:8080/`, { mode: 'no-cors', signal: AbortSignal.timeout(800) });
  } catch { return demo; } // sin emulador: la demo de siempre
  try {
    const t = await leerFirestore();
    if (!t.products.length) { console.info('El emulador está vacío: carga el catálogo con npm run importar.'); return demo; }
    return desdeTablas(t);
  } catch (e) {
    console.warn('No se pudo leer el catálogo del emulador; se usa la demo.', e);
    return demo;
  }
}

async function leerFirestore() {
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import(`${SDK}/firebase-firestore.js`)]);
  const app = initializeApp({ projectId: EMULADOR.project, apiKey: 'demo-key', storageBucket: `${EMULADOR.project}.appspot.com` });
  const a = auth.getAuth(app);
  auth.connectAuthEmulator(a, `http://${EMULADOR.host}:9099`, { disableWarnings: true });
  const db = fs.getFirestore(app);
  fs.connectFirestoreEmulator(db, EMULADOR.host, 8080);
  // Las reglas solo dejan leer a una cuenta que entró. Mientras las cuentas sean de demostración, el portal entra
  // como anónimo en el emulador; con cuentas reales, entra quien inicia sesión con su correo USFQ.
  await auth.signInAnonymously(a);
  const out = {};
  await Promise.all(TABLAS.map(async name => { out[name] = (await fs.getDocs(fs.collection(db, name))).docs.map(d => d.data()); }));
  return out;
}

// Las tablas del profesor, convertidas a los artículos del portal
export function desdeTablas(t) {
  const cats = new Map(t.categories.map(c => [c.id, c]));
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
    const c = cats.get(p.category_id);
    return { id: `p${p.id}`, name: p.name, cat: c?.slug || 'otros', area: c?.name || 'Otros', type: units.length ? 'unidades' : 'cantidad',
      src: foto(p.id), alt: p.name, desc: limpio(p.description), brand: p.vendor, includes: [], units, qty };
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
    return { id: `k${ks[0].id}`, name: base, cat: 'kits', area: `${includes.length} ${includes.length === 1 ? 'componente' : 'componentes'}`, type: 'kit',
      src: ks[0].image_url, alt: base, desc: limpio(ks[0].description), includes,
      units: ks.map(k => ({ code: `K${k.legacy_id}`, state: 'ok' })) };
  });

  // Los espacios no están en el catálogo del curso: siguen siendo los de la demo hasta que la bodega entregue los suyos.
  const espacios = seedItems().filter(i => i.type === 'espacio');
  const items = [...productos, ...kits, ...espacios];

  const usadas = new Set(productos.map(p => p.cat));
  const categorias = [...t.categories].filter(c => usadas.has(c.slug)).sort((a, b) => a.name.localeCompare(b.name, 'es'))
    .map(c => ({ id: c.slug, name: c.name }));
  if (kits.length) categorias.push({ id: 'kits', name: 'Kits' });
  categorias.push({ id: 'espacios', name: 'Espacios' });

  return { fuente: 'firebase', categorias, items, cast: elenco(productos, kits) };
}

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
