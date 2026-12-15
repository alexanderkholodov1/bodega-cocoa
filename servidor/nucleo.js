// El núcleo del servidor de avisos de la Bodega COCOA: lo que hace cada 5 minutos, escrito una sola vez.
//   1. Manda los avisos que el portal dejó pendientes (reserva nueva, aprobada, rechazada, modificada).
//   2. Aplica las reglas del reloj (18, 23, 25) a las reservas abiertas y manda los recordatorios (28).
// No conoce ni Google ni Node: recibe un objeto `io` (http y enviar) y trabaja contra la API REST de Firestore. Está escrito con
// generadores (cada acceso al exterior es un `yield`) para que lo mismo corra de forma síncrona en Apps Script, que no espera
// promesas con seguridad, y asíncrona en la prueba: `sincrono(vuelta(io))` o `await asincrono(vuelta(io))`.
// Corre en Apps Script (servidor/apps-script/Codigo.gs.js, con la cuenta del dueño del proyecto) y en la prueba contra el
// emulador (scripts/probar-avisos.mjs). El texto de los correos es prototipo/js/correos.js y las reglas son
// prototipo/js/reloj.js: no se duplican, el constructor (scripts/construir-avisos.mjs) las une en un solo archivo.
import { redactar } from '../prototipo/js/correos.js';
import { transiciones, recordatorios } from '../prototipo/js/reloj.js';

// ---- Firestore REST: valores tipados <-> objetos ----
export const aFs = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v }
  : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : Array.isArray(v) ? { arrayValue: { values: v.map(aFs) } }
  : typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, aFs(x)])) } } : { stringValue: String(v) };
export const deFs = v => 'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue
  : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'timestampValue' in v ? Date.parse(v.timestampValue)
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(deFs)
  : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, deFs(x)])) : null;
const plano = d => ({ ...deFs({ mapValue: { fields: d.fields || {} } }), id: d.name.split('/').pop(), _t: d.updateTime });

const ABIERTAS = ['revision', 'aprobada', 'curso'];
const FINALES = ['cancelada', 'noretiro'];

export function* leer(io, ruta) {
  const r = yield io.http('GET', `/${ruta}`);
  if (r.status === 404) return null;
  if (r.status !== 200) throw new Error(`Firestore ${r.status} al leer ${ruta}`);
  return plano(r.body);
}
export function* consultar(io, coleccion, where) {
  const r = yield io.http('POST', ':runQuery', { structuredQuery: { from: [{ collectionId: coleccion }], where } });
  if (r.status !== 200) throw new Error(`Firestore ${r.status} al consultar ${coleccion}`);
  return r.body.filter(x => x.document).map(x => plano(x.document));
}
const campo = (field, op, value) => ({ fieldFilter: { field: { fieldPath: field }, op, value } });
// Cambia solo los campos dados. Con `t` (la hora de actualización que se leyó) falla si alguien tocó el documento mientras tanto.
export function* parchar(io, ruta, datos, t) {
  // Por :commit y no por PATCH: es la forma que admite la condición «solo si nadie cambió el documento» (currentDocument.updateTime)
  const r = yield io.http('POST', ':commit', { writes: [{ update: { name: `${io.raiz}/${ruta}`, fields: Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, aFs(v)])) },
    updateMask: { fieldPaths: Object.keys(datos) }, ...(t ? { currentDocument: { updateTime: t } } : {}) }] });
  if (r.status === 200) return true;
  const e = r.body?.error?.status;
  if (e === 'FAILED_PRECONDITION' || e === 'ABORTED') return false; // alguien tocó el documento a la vez: se reintenta en la próxima vuelta
  throw new Error(`Firestore ${r.status} al escribir ${ruta}: ${JSON.stringify(r.body?.error?.message || r.body)}`);
}

export function* administradores(io) {
  const cs = yield* consultar(io, 'cuentas', { compositeFilter: { op: 'AND', filters: [campo('role', 'EQUAL', { stringValue: 'admin' }), campo('state', 'EQUAL', { stringValue: 'activo' })] } });
  return cs.map(c => c.email || c.id);
}

// ---- el trabajo de cada vuelta ----
export function* vuelta(io, { ahora = Date.now(), base = '', tolerancia } = {}) {
  const out = { enviados: [], cambios: [], errores: [] };
  let admins = null;
  const destinatarios = function* (destino, u) {
    if (!admins) admins = yield* administradores(io);
    return [...new Set([...(destino === 'admins' || destino === 'ambos' ? admins : []), ...(destino !== 'admins' ? [u.email || u.id] : [])])].filter(Boolean);
  };
  const mandar = function* (tipo, r, u, extra = {}) {
    const m = redactar(tipo, r, u, { base, nombre: id => id, ...extra });
    const para = yield* destinatarios(m.destino, u);
    if (!para.length) throw new Error(`Sin destinatarios para ${tipo} ${r.code}`);
    yield io.enviar({ para, asunto: m.asunto, cuerpo: m.cuerpo });
    out.enviados.push({ tipo: m.tipo, id: r.id, para });
  };
  const cuenta = function* (r) { return (yield* leer(io, `cuentas/${r.userId}`)) || { id: r.userId, email: r.userId, name: r.userId }; };
  const seguro = function* (que, f) { try { yield* f(); } catch (e) { out.errores.push(`${que}: ${e.message}`); } };

  // 1. Avisos pendientes: el portal escribe `avisar` en la reserva; aquí se manda y se limpia.
  for (const r of yield* consultar(io, 'reservas', campo('avisar', 'GREATER_THAN', { stringValue: '' }))) yield* seguro(`aviso ${r.id}`, function* () {
    const u = yield* cuenta(r), ultimo = (r.history || []).at(-1)?.text;
    yield* mandar(r.avisar, r, u, { cambios: ultimo ? [ultimo] : [] });
    yield* parchar(io, `reservas/${r.id}`, { avisar: '' });
  });

  // 2. Reglas del reloj sobre las reservas abiertas
  const abiertas = yield* consultar(io, 'reservas', campo('state', 'IN', { arrayValue: { values: ABIERTAS.map(s => ({ stringValue: s })) } }));
  const porId = new Map(abiertas.map(r => [r.id, r]));
  for (const t of transiciones(abiertas, ahora, tolerancia ? { tolerancia } : {})) yield* seguro(`${t.regla} ${t.id}`, function* () {
    const r = porId.get(t.id);
    const ok = yield* parchar(io, `reservas/${r.id}`, { state: t.a, history: [...(r.history || []), { t: ahora, text: t.texto }] }, r._t);
    if (!ok) return; // alguien la tocó a la vez: se revisa de nuevo en la próxima vuelta
    out.cambios.push({ id: r.id, de: t.desde, a: t.a, regla: t.regla });
    if (FINALES.includes(t.a)) for (const id of new Set([...r.lines, ...r.spaces].map(x => x.itemId))) {
      const d = yield* leer(io, `disponibilidad/${id}`);
      if (d) yield* parchar(io, `disponibilidad/${id}`, { holds: (d.holds || []).filter(h => h.res !== r.id) }, d._t);
    }
    const u = yield* cuenta(r);
    if (t.incidencia) {
      // la incidencia queda anotada; el puntaje es el promedio de las calificaciones a mano (regla 32), no cambia aquí
      const parche = { incidents: [...(u.incidents || []), { d: 0, type: t.incidencia.type, text: `${t.incidencia.nombre} (${r.code})` }] };
      if (t.bloquea && u.state === 'activo') Object.assign(parche, { state: 'bloqueado', estadoPor: 'Bloqueo automático de la bodega', estadoCuando: ahora, estadoMotivo: `Su devolución ${r.code} venció: se desbloquea al devolver.` });
      yield* parchar(io, `cuentas/${u.id}`, parche);
    }
    if (t.a === 'vencida') yield* mandar('vencida', { ...r, state: 'vencida' }, u);
  });
  for (const k of recordatorios(abiertas, ahora)) yield* seguro(`recordatorio ${k.id}`, function* () {
    const r = porId.get(k.id);
    yield* mandar(k.tipo, r, yield* cuenta(r));
    yield* parchar(io, `reservas/${r.id}`, { [k.marca]: true });
  });
  return out;
}

// Los dos modos de correr una vuelta
export function sincrono(gen) {
  let p = gen.next();
  while (!p.done) p = gen.next(p.value);
  return p.value;
}
export async function asincrono(gen) {
  let p = gen.next();
  while (!p.done) {
    let v;
    try { v = await p.value; } catch (e) { p = gen.throw(e); continue; }
    p = gen.next(v);
  }
  return p.value;
}
