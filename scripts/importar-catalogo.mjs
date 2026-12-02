// Carga el catálogo demo del curso en Firestore.
//   npm run importar -- "<carpeta del catálogo>" --llave "<llave de administrador .json>"   proyecto real bodega-cocoa
//   npm run importar -- "<carpeta del catálogo>" --emulador                                emuladores locales
// La carpeta es la del profesor: csv/ y fotos/. La llave vive fuera del repositorio (../private/).
//
// El catálogo trae datos reales de la bodega. Este script:
//  - copia las tablas del profesor con sus mismos nombres y campos, para que un adaptador de Supabase lea lo mismo;
//  - deja fuera los precios, fechas de compra, tarifas y proveedores de cada unidad: la app nunca los necesita;
//  - deja el catálogo igual al original: escribe cada fila y borra lo que ya no está (restaurar = volver a cargar).
// Las fotos: en el emulador van a su Storage; en el proyecto real, mientras no haya bucket (requiere el plan Blaze), se
// sirven en local desde la carpeta del catálogo con npm run servir (/fotos-catalogo/).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { conectar, opciones, fields } from './admin-firestore.mjs';

const o = opciones(process.argv.slice(2));
const dir = o.libres[0], emulador = o.emulador;
if (!dir || !existsSync(join(dir, 'csv')) || (!o.llave && !emulador)) {
  console.error('Uso: npm run importar -- "<carpeta del catálogo>" --llave "<llave .json>"   (o --emulador)');
  process.exit(64);
}
const { PROJECT, DOCS, call, commit, docName } = await conectar(o);
const BUCKET = `${PROJECT}.appspot.com`;
const ST = 'http://127.0.0.1:9199';

// CSV con comillas, saltos de línea dentro de los campos y BOM
function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [head, ...body] = rows.filter(r => r.length > 1 || r[0]);
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}
const table = name => parseCsv(readFileSync(join(dir, 'csv', `${name}.csv`), 'utf8'));

const int = v => (v === '' ? null : Number.parseInt(v, 10));
const bool = v => v === 'True' || v === 'true';
const str = v => (v === '' ? null : v);
const photoUrl = path => !path ? null
  : emulador ? `${ST}/v0/b/${BUCKET}/o/${encodeURIComponent('catalogo/' + path)}?alt=media`
  : `fotos-catalogo/${path}`;

// Las tablas y los campos que se cargan. Lo que no está aquí, no sale del CSV.
const TABLES = {
  categories: r => ({ id: int(r.id), name: r.name, slug: r.slug }),
  products: r => ({ id: int(r.id), name: r.name, slug: r.slug, description: str(r.description), category_id: int(r.category_id),
    vendor: str(r.vendor), model_number: str(r.model_number) }),
  assets: r => ({ id: int(r.id), legacy_id: int(r.legacy_id), product_id: int(r.product_id), name: r.name,
    serial_number: str(r.serial_number), model_number: str(r.model_number), ain: str(r.ain), notes: str(r.notes),
    status: r.status || 'disponible', published_on_web: bool(r.published_on_web) }),
  stock_items: r => ({ id: int(r.id), legacy_id: int(r.legacy_id), product_id: int(r.product_id), name: r.name,
    quantity: int(r.quantity) ?? 0, notes: str(r.notes), published_on_web: bool(r.published_on_web) }),
  product_images: r => ({ id: int(r.id), product_id: int(r.product_id), storage_path: r.storage_path, url: photoUrl(r.storage_path),
    is_primary: bool(r.is_primary), sort_order: int(r.sort_order) ?? 0 }),
  kits: r => ({ id: int(r.id), legacy_id: int(r.legacy_id), name: r.name, slug: r.slug, description: str(r.description),
    image_path: str(r.image_path), image_url: photoUrl(r.image_path), published_on_web: bool(r.published_on_web) }),
  kit_items: r => ({ id: int(r.id), kit_id: int(r.kit_id), product_id: int(r.product_id), asset_id: int(r.asset_id),
    quantity: int(r.quantity) ?? 1 }),
};

async function existing(col) {
  const ids = []; let token = '';
  do {
    const j = await (await call(`${DOCS}/${col}?pageSize=300&mask.fieldPaths=id${token ? `&pageToken=${token}` : ''}`)).json();
    (j.documents || []).forEach(d => ids.push(d.name.split('/').pop()));
    token = j.nextPageToken || '';
  } while (token);
  return ids;
}

console.log(`Cargando en ${emulador ? 'los emuladores (demo-bodega-cocoa)' : 'el proyecto real bodega-cocoa'}:`);

let total = 0;
for (const [name, pick] of Object.entries(TABLES)) {
  const docs = table(name).map(pick);
  const keep = new Set(docs.map(d => String(d.id)));
  const stale = (await existing(name)).filter(id => !keep.has(id));
  await commit([...docs.map(d => ({ update: { name: docName(name, d.id), fields: fields(d) } })), ...stale.map(id => ({ delete: docName(name, id) }))]);
  console.log(`  ${name.padEnd(15)} ${docs.length}${stale.length ? ` (${stale.length} borrados)` : ''}`);
  total += docs.length;
}

// El catálogo compilado: las mismas tablas, sin las series, en un solo documento. El portal lee solo este documento
// (una lectura por visita en vez de una por fila: el plan gratuito permite 50 000 lecturas al día y, al pasarlas, se
// detiene). Las tablas del profesor siguen completas para el administrador y para un adaptador de Supabase.
const compilado = Object.fromEntries(Object.entries(TABLES).map(([name, pick]) => [name, table(name).map(pick)]));
compilado.assets = compilado.assets.map(({ serial_number, ...a }) => a);
const json = JSON.stringify(compilado);
if (json.length > 900_000) throw new Error(`El catálogo compilado pesa ${json.length} bytes: hay que partirlo en varios documentos`);
await commit([{ update: { name: docName('catalogo', 'actual'), fields: fields({ tablas: json, cargado: new Date().toISOString() }) } }]);
console.log(`  ${'catalogo/actual'.padEnd(15)} 1 (${Math.round(json.length / 1024)} KB, sin series)`);

const fotos = existsSync(join(dir, 'fotos')) ? readdirSync(join(dir, 'fotos')) : [];
if (emulador) {
  const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
  for (const f of fotos) {
    const type = TYPES[extname(f).toLowerCase()]; if (!type) continue;
    // multipart con los metadatos: así el emulador guarda el tipo de imagen (las otras subidas lo dejan en octet-stream)
    const b = 'bodega-cocoa-foto', meta = JSON.stringify({ name: `catalogo/${f}`, contentType: type });
    const body = Buffer.concat([Buffer.from(`--${b}\r\nContent-Type: application/json\r\n\r\n${meta}\r\n--${b}\r\nContent-Type: ${type}\r\n\r\n`),
      readFileSync(join(dir, 'fotos', f)), Buffer.from(`\r\n--${b}--\r\n`)]);
    await call(`${ST}/upload/storage/v1/b/${BUCKET}/o?uploadType=multipart`,
      { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body });
  }
  console.log(`  ${'fotos'.padEnd(15)} ${fotos.length}`);
} else {
  console.log(`  ${'fotos'.padEnd(15)} ${fotos.length} en la carpeta: npm run servir las sirve en /fotos-catalogo/`);
}
console.log(`✓ ${total} documentos cargados. Ábrelo en http://127.0.0.1:5190/app.html`);
