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
import { createSign } from 'node:crypto';

const args = process.argv.slice(2);
const dir = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--llave');
const llave = args.includes('--llave') ? args[args.indexOf('--llave') + 1] : null;
const emulador = args.includes('--emulador');
if (!dir || !existsSync(join(dir, 'csv')) || (!llave && !emulador)) {
  console.error('Uso: npm run importar -- "<carpeta del catálogo>" --llave "<llave .json>"   (o --emulador)');
  process.exit(64);
}

const PROJECT = emulador ? 'demo-bodega-cocoa' : 'bodega-cocoa';
const DOCS = emulador
  ? `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`
  : `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const BUCKET = `${PROJECT}.appspot.com`;
const ST = 'http://127.0.0.1:9199';

// Credencial: en el emulador, la fija «owner»; en el proyecto real, un token de la cuenta de servicio (JWT firmado)
async function credencial() {
  if (emulador) return 'Bearer owner';
  const k = JSON.parse(readFileSync(llave, 'utf8'));
  if (k.project_id !== PROJECT) throw new Error(`La llave es del proyecto ${k.project_id}, no de ${PROJECT}`);
  const now = Math.floor(Date.now() / 1000);
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const jwt = `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(k.private_key, 'base64url')}`;
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  if (!r.ok) throw new Error(`No se obtuvo el token: ${r.status} ${await r.text()}`);
  return `Bearer ${(await r.json()).access_token}`;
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

const value = v => v === null ? { nullValue: null }
  : typeof v === 'boolean' ? { booleanValue: v }
  : Number.isInteger(v) ? { integerValue: String(v) }
  : { stringValue: String(v) };
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, value(v)]));

const AUTH = await credencial();
async function call(url, init = {}) {
  const r = await fetch(url, { ...init, headers: { Authorization: AUTH, ...init.headers } });
  if (!r.ok) throw new Error(`${init.method || 'GET'} ${url.split('?')[0]}: ${r.status} ${await r.text()}`);
  return r;
}
const docName = (col, id) => `projects/${PROJECT}/databases/(default)/documents/${col}/${id}`;
async function commit(writes) {
  for (let i = 0; i < writes.length; i += 500)
    await call(`${DOCS}:commit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: writes.slice(i, i + 500) }) });
}
async function existing(col) {
  const ids = []; let token = '';
  do {
    const j = await (await call(`${DOCS}/${col}?pageSize=300&mask.fieldPaths=id${token ? `&pageToken=${token}` : ''}`)).json();
    (j.documents || []).forEach(d => ids.push(d.name.split('/').pop()));
    token = j.nextPageToken || '';
  } while (token);
  return ids;
}

if (emulador) {
  try { await fetch('http://127.0.0.1:8080/'); }
  catch { console.error('No hay emulador de Firestore en 127.0.0.1:8080. Arráncalo antes con: npm run emulador'); process.exit(69); }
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
