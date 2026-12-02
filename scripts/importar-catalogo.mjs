// Carga el catálogo demo del curso en los emuladores locales de Firebase (nunca en el proyecto real).
//   npm run emulador                         (en otra terminal)
//   npm run importar -- "<carpeta del catálogo>"   la carpeta que tiene csv/ y fotos/
//
// El catálogo trae datos reales de la bodega. Este script:
//  - solo escribe en 127.0.0.1, en el proyecto de emulador demo-bodega-cocoa (los proyectos demo-* no existen en la nube);
//  - copia las tablas del profesor con sus mismos nombres y campos, para que un adaptador de Supabase lea lo mismo;
//  - deja fuera los precios, fechas de compra, tarifas y proveedores de cada unidad: la app nunca los necesita.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const PROJECT = 'demo-bodega-cocoa';
const BUCKET = `${PROJECT}.appspot.com`;
const FS = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`;
const ST = 'http://127.0.0.1:9199';
const OWNER = { Authorization: 'Bearer owner' }; // credencial fija de los emuladores: salta las reglas, solo en local

const dir = process.argv[2];
if (!dir || !existsSync(join(dir, 'csv'))) {
  console.error('Uso: npm run importar -- "<carpeta del catálogo, con csv/ y fotos/>"');
  process.exit(64);
}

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
const photoUrl = path => (path ? `${ST}/v0/b/${BUCKET}/o/${encodeURIComponent('catalogo/' + path)}?alt=media` : null);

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

const value = v => v === null ? { nullValue: null }
  : typeof v === 'boolean' ? { booleanValue: v }
  : Number.isInteger(v) ? { integerValue: String(v) }
  : { stringValue: String(v) };
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, value(v)]));

async function call(url, init) {
  const r = await fetch(url, { ...init, headers: { ...OWNER, ...init.headers } });
  if (!r.ok) throw new Error(`${init.method} ${url.split('?')[0]}: ${r.status} ${await r.text()}`);
  return r;
}

try { await fetch('http://127.0.0.1:8080/'); }
catch { console.error('No hay emulador de Firestore en 127.0.0.1:8080. Arráncalo antes con: npm run emulador'); process.exit(69); }

// 1. vaciar lo que hubiera (restaurar = volver a importar, como el SQL del profesor)
await call(FS.replace('/v1/', '/emulator/v1/'), { method: 'DELETE' });

// 2. tablas, en lotes de hasta 500 escrituras
let total = 0;
for (const [name, pick] of Object.entries(TABLES)) {
  const docs = table(name).map(pick);
  for (let i = 0; i < docs.length; i += 500) {
    const writes = docs.slice(i, i + 500).map(d => ({ update: { name: `projects/${PROJECT}/databases/(default)/documents/${name}/${d.id}`, fields: fields(d) } }));
    await call(`${FS}:commit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes }) });
  }
  console.log(`  ${name.padEnd(15)} ${docs.length}`);
  total += docs.length;
}

// 3. fotos, sueltas en catalogo/ como en el bucket del profesor
const fotos = existsSync(join(dir, 'fotos')) ? readdirSync(join(dir, 'fotos')) : [];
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
console.log(`✓ Catálogo cargado en el emulador: ${total} documentos y ${fotos.length} fotos. Ábrelo en http://127.0.0.1:5190/app.html`);
