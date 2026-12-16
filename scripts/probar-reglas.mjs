// Prueba firestore.rules contra el emulador, con una persona de cada tipo. Correr antes de cada deploy de reglas:
//   npm run emulador          (en otra terminal)
//   npm run probar-reglas
// Usa el proyecto demo-bodega-cocoa del emulador (nunca el real) y tokens de prueba sin firma, que solo el emulador acepta.
const P = 'demo-bodega-cocoa';
const DOCS = `http://127.0.0.1:8080/v1/projects/${P}/databases/(default)/documents`;
const OWNER = 'Bearer owner';

const token = (email, verified = true) => {
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000);
  return `Bearer ${b({ alg: 'none', typ: 'JWT' })}.${b({ iss: `https://securetoken.google.com/${P}`, aud: P, sub: email, user_id: email,
    email, email_verified: verified, iat: now, exp: now + 3600, auth_time: now, firebase: { sign_in_provider: 'password' } })}.`;
};
const value = v => v === null ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v }
  : Number.isInteger(v) ? { integerValue: String(v) } : typeof v === 'number' ? { doubleValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(value) } }
  : typeof v === 'object' ? { mapValue: { fields: fields(v) } } : { stringValue: String(v) };
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, value(v)]));
const name = path => `projects/${P}/databases/(default)/documents/${path}`;

async function req(auth, method, path, body) {
  const headers = { 'Content-Type': 'application/json', ...(auth ? { Authorization: auth } : {}) };
  const r = await fetch(`${DOCS}${path}`, { method, headers, body: body && JSON.stringify(body) });
  return r.status;
}
const leer = (auth, path) => req(auth, 'GET', `/${path}`);
const commit = (auth, writes) => req(auth, 'POST', ':commit', { writes: writes.map(([path, data, mask]) =>
  ({ update: { name: name(path), fields: fields(data) }, ...(mask ? { updateMask: { fieldPaths: mask } } : {}) })) });

try { await fetch('http://127.0.0.1:8080/'); }
catch { console.error('No hay emulador de Firestore en 127.0.0.1:8080. Arráncalo antes con: npm run emulador'); process.exit(69); }

// Datos de partida, como administrador del emulador (salta las reglas)
await fetch(DOCS.replace('/v1/', '/emulator/v1/'), { method: 'DELETE' });
const EST = 'ana.prueba@estud.usfq.edu.ec', OTRO = 'beto.prueba@estud.usfq.edu.ec', ADM = 'bodega.prueba@usfq.edu.ec', BAJA = 'carla.prueba@estud.usfq.edu.ec';
const cuenta = (email, role, state = 'activo') => [`cuentas/${email}`, { email, name: email.split('@')[0], role, state, stars: 5, incidents: [] }];
const manana = Date.now() + 2 * 864e5, pasado = Date.now() + 3 * 864e5, enMediaHora = Date.now() + 30 * 60e3;
const reserva = (id, userId, state, from = manana) => [`reservas/${id}`, { userId, state, code: `BC-${id}`, from, to: from + 4 * 36e5, lines: [], spaces: [], history: [] }];
await commit(OWNER, [cuenta(EST, 'estudiante'), cuenta(OTRO, 'estudiante'), cuenta(ADM, 'admin'), cuenta(BAJA, 'estudiante', 'baja'),
  ['catalogo/actual', { tablas: '{}' }], ['inventario/actual', { v: 1, inv: '{}' }], ['assets/1', { legacy_id: 1, serial_number: 'S-1' }],
  reserva('r1', EST, 'revision'), reserva('r2', OTRO, 'aprobada'), reserva('r3', EST, 'aprobada', enMediaHora),
  ['contadores/reservas', { n: 2700 }], ['disponibilidad/p1', { holds: [] }]]);

const nueva = (who, extra = {}) => [['reservas/nueva', { userId: who, state: 'revision', code: 'BC-2700', from: pasado, to: pasado + 36e5, lines: [], spaces: [], history: [], ...extra }],
  ['contadores/reservas', { n: 2701 }], ['disponibilidad/p1', { holds: [{ res: 'nueva', from: pasado, to: pasado + 36e5, qty: 1 }] }]];

const anon = null, est = token(EST), adm = token(ADM), sinVerificar = token(EST, false), baja = token(BAJA);
const casos = [
  ['sin cuenta lee el catálogo compilado', () => leer(anon, 'catalogo/actual'), 200],
  ['sin cuenta no lee las series', () => leer(anon, 'assets/1'), 403],
  ['sin cuenta no lee cuentas', () => leer(anon, `cuentas/${EST}`), 403],
  ['sin cuenta no lee reservas', () => leer(anon, 'reservas/r1'), 403],
  ['sin verificar lee su cuenta, creada por la bodega', () => leer(sinVerificar, `cuentas/${EST}`), 200],
  ['sin verificar no lee otra cuenta', () => leer(sinVerificar, `cuentas/${OTRO}`), 403],
  ['sin cuenta de la bodega no lee nada', () => leer(token('nadie@usfq.edu.ec', false), 'reservas/r1'), 403],
  ['estudiante lee su cuenta', () => leer(est, `cuentas/${EST}`), 200],
  ['estudiante no lee otra cuenta', () => leer(est, `cuentas/${OTRO}`), 403],
  ['estudiante no lee las series', () => leer(est, 'assets/1'), 403],
  ['estudiante lee su reserva', () => leer(est, 'reservas/r1'), 200],
  ['estudiante no lee la de otro', () => leer(est, 'reservas/r2'), 403],
  ['estudiante lee la disponibilidad', () => leer(est, 'disponibilidad/p1'), 200],
  ['estudiante no se cambia el rol', () => commit(est, [[`cuentas/${EST}`, { role: 'admin' }, ['role']]]), 403],
  ['estudiante no crea una reserva de otro', () => commit(est, nueva(OTRO)), 403],
  ['estudiante no crea una reserva ya aprobada', () => commit(est, nueva(EST, { state: 'aprobada' })), 403],
  ['estudiante no crea una reserva con otro código', () => commit(est, nueva(EST, { code: 'BC-9999' })), 403],
  ['estudiante no se aprueba su reserva', () => commit(est, [['reservas/r1', { state: 'aprobada' }, ['state']]]), 403],
  ['estudiante no cancela la de otro', () => commit(est, [['reservas/r2', { state: 'cancelada' }, ['state']]]), 403],
  ['estudiante no cancela a menos de una hora', () => commit(est, [['reservas/r3', { state: 'cancelada' }, ['state']]]), 403],
  ['estudiante cancela la suya a tiempo', () => commit(est, [['reservas/r1', { state: 'cancelada', history: [] }, ['state', 'history']]]), 200],
  ['estudiante crea su reserva en revisión', () => commit(est, nueva(EST)), 200],
  ['cuenta de baja no lee ni reserva', () => leer(baja, 'reservas/r1'), 403],
  ['bodega lee las series', () => leer(adm, 'assets/1'), 200],
  ['bodega lee cualquier reserva', () => leer(adm, 'reservas/r2'), 200],
  ['bodega aprueba', () => commit(adm, [['reservas/r2', { state: 'curso' }, ['state']]]), 200],
  ['sin cuenta lee el inventario y sus fotos', async () => (await leer(anon, 'inventario/actual')) === 200 && (await leer(anon, 'inventario-fotos/x-1')) !== 403 ? 200 : 0, 200],
  ['estudiante no escribe el inventario', () => commit(est, [['inventario/actual', { v: 2, inv: '{}' }]]), 403],
  ['cuenta de baja no escribe el inventario', () => commit(baja, [['inventario/actual', { v: 2, inv: '{}' }]]), 403],
  ['estudiante no escribe una foto', () => commit(est, [['inventario-fotos/x-1', { src: 'data:image/jpeg;base64,AAAA' }]]), 403],
  ['bodega no se salta la versión del inventario', () => commit(adm, [['inventario/actual', { v: 7, inv: '{}' }]]), 403],
  ['bodega guarda el inventario con la versión siguiente', () => commit(adm, [['inventario/actual', { v: 2, inv: '{}' }]]), 200],
  ['bodega guarda una foto de artículo', () => commit(adm, [['inventario-fotos/x-1', { src: 'data:image/jpeg;base64,AAAA' }]]), 200],
  ['bodega no guarda una foto de más de 700 000 caracteres', () => commit(adm, [['inventario-fotos/x-2', { src: 'data:image/jpeg;base64,' + 'A'.repeat(700000) }]]), 403],
  ['bodega da de alta una cuenta', () => commit(adm, [cuenta('nuevo.prueba@estud.usfq.edu.ec', 'estudiante')]), 200],
];

let fallas = 0;
for (const [que, hacer, espera] of casos) {
  const obtuvo = await hacer();
  const ok = obtuvo === espera;
  if (!ok) fallas++;
  console.log(`${ok ? '✓' : '✗'} ${que}${ok ? '' : `: esperaba ${espera}, obtuvo ${obtuvo}`}`);
}
await fetch(DOCS.replace('/v1/', '/emulator/v1/'), { method: 'DELETE' });
if (fallas) { console.error(`✗ ${fallas} de ${casos.length} casos fallaron`); process.exit(1); }
console.log(`✓ Las reglas cumplen los ${casos.length} casos.`);
