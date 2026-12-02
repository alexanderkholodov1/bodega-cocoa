// Conexión de administrador con Firestore para los scripts (importar, crear-cuenta): el proyecto real bodega-cocoa con
// la llave de la cuenta de servicio, o los emuladores locales. Sin dependencias: REST y un JWT firmado con node:crypto.
import { readFileSync } from 'node:fs';
import { createSign } from 'node:crypto';

export function opciones(args) {
  const llave = args.includes('--llave') ? args[args.indexOf('--llave') + 1] : null;
  const emulador = args.includes('--emulador');
  const libres = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--llave');
  return { llave, emulador, libres };
}

export async function conectar({ emulador, llave }) {
  const PROJECT = emulador ? 'demo-bodega-cocoa' : 'bodega-cocoa';
  const DOCS = emulador
    ? `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`
    : `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
  if (emulador) {
    try { await fetch('http://127.0.0.1:8080/'); }
    catch { throw new Error('No hay emulador de Firestore en 127.0.0.1:8080. Arráncalo antes con: npm run emulador'); }
  }
  const AUTH = emulador ? 'Bearer owner' : await token(llave, PROJECT);
  const call = async (url, init = {}) => {
    const r = await fetch(url, { ...init, headers: { Authorization: AUTH, ...init.headers } });
    if (!r.ok) throw new Error(`${init.method || 'GET'} ${url.split('?')[0]}: ${r.status} ${await r.text()}`);
    return r;
  };
  const docName = (col, id) => `projects/${PROJECT}/databases/(default)/documents/${col}/${id}`;
  const commit = async writes => {
    for (let i = 0; i < writes.length; i += 500)
      await call(`${DOCS}:commit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: writes.slice(i, i + 500) }) });
  };
  return { PROJECT, DOCS, call, commit, docName };
}

async function token(llave, project) {
  const k = JSON.parse(readFileSync(llave, 'utf8'));
  if (k.project_id !== project) throw new Error(`La llave es del proyecto ${k.project_id}, no de ${project}`);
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

export const value = v => v === null || v === undefined ? { nullValue: null }
  : typeof v === 'boolean' ? { booleanValue: v }
  : Number.isInteger(v) ? { integerValue: String(v) }
  : typeof v === 'number' ? { doubleValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(value) } }
  : typeof v === 'object' ? { mapValue: { fields: fields(v) } }
  : { stringValue: String(v) };
export const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, value(v)]));
