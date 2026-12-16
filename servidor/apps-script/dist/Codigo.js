// GENERADO por scripts/construir-avisos.mjs: no se edita a mano. Fuente: prototipo/js/correos.js, prototipo/js/reloj.js, servidor/.
// ===== prototipo/js/correos.js =====
// Redacta los correos del sistema (reglas 26 a 29). Es una función pura: el portal la usa para mostrar cada aviso en
// «Avisos» y el servidor que los envíe (docs/activacion.md). destino: 'usuario', 'admins' o 'ambos'.
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const SEMANA = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
// «lun 14 dic 09:00», siempre en hora de Ecuador, también cuando lo redacta un servidor en UTC
function fecha(t) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Guayaquil', weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(t)).map(x => [x.type, x.value]));
  return `${DIAS[SEMANA[p.weekday]]} ${p.day} ${MESES[+p.month - 1]} ${p.hour}:${p.minute}`;
}
const hora = t => fecha(t).slice(-5);
function lista(r, nombre = id => id) {
  return [...r.lines.map(l => `${l.name || nombre(l.itemId)}${l.qty > 1 ? ` × ${l.qty}` : ''}`), ...r.spaces.map(s => s.name || nombre(s.itemId))].join(', ');
}
// base: la dirección del portal (https://…/app.html). Cada aviso lleva enlaces a la reserva para llegar con un clic: el de
// aprobar abre una página de confirmación, nunca aprueba por sí solo (los filtros de seguridad del correo abren los enlaces).
function redactar(tipo, r, u, { nombre, cambios = [], faltantes = [], base = '' } = {}) {
  const ver = (acc = '') => `${base}#/reserva/${r.id}${acc}`;
  const yo = (u?.name || 'Hola').split(' ')[0], todo = lista(r, nombre), unidades = r.lines.filter(l => l.units?.length).map(l => `${l.name || nombre?.(l.itemId) || l.itemId}: ${l.units.join(', ')}`).join('\n');
  switch (tipo) {
    case 'nueva': return { tipo, destino: 'admins', asunto: `Nueva reserva ${r.code} de ${u.name}`,
      cuerpo: `${u.name} pidió ${todo}.\nRetiro ${fecha(r.from)} · devolución ${fecha(r.to)}.\nMotivo: ${r.motivo || '—'}\n\nAprobarla: ${ver('?accion=aprobar')}\nVer los detalles: ${ver()}\nRechazarla: ${ver('?accion=rechazar')}` };
    case 'recibida': return { tipo, destino: 'usuario', asunto: `Recibimos tu reserva ${r.code}`,
      cuerpo: `Hola ${yo}: recibimos tu reserva de ${todo}.\nRetiro ${fecha(r.from)} · devolución ${fecha(r.to)}.\nSus unidades ya están apartadas. Te avisamos por correo cuando la bodega la apruebe, con tu comprobante.\n\nVer la reserva: ${ver()}` };
    case 'aprobada': return { tipo, destino: 'usuario', asunto: `Tu reserva ${r.code} fue aprobada`,
      cuerpo: `Hola ${yo}: la bodega aprobó tu reserva.\nRetiras ${fecha(r.from)} y devuelves ${fecha(r.to)}.\n${unidades}\n\nPresenta tu comprobante al retirar: ábrelo aquí ${ver()}. Aprobó ${r.approvedBy || 'la bodega'}.` };
    case 'rechazada': return { tipo, destino: 'usuario', asunto: `Tu reserva ${r.code} no fue aprobada`,
      cuerpo: `Hola ${yo}: la bodega no pudo aprobar tu reserva.\nMotivo: ${r.rejectReason || ''}\n\nVer la reserva: ${ver()}\nPuedes pedir otra con otras fechas o con otro equipo.` };
    case 'modificada': return { tipo, destino: 'usuario', asunto: `La bodega modificó tu reserva ${r.code}`,
      cuerpo: `Hola ${yo}: la bodega cambió tu reserva.\n${cambios.map(c => `· ${c}`).join('\n')}\n\nAhora: ${todo}. Retiras ${fecha(r.from)} y devuelves ${fecha(r.to)}.\n\nVer la reserva: ${ver()}` };
    case 'vencida': return { tipo, destino: 'ambos', asunto: `La reserva ${r.code} está vencida`,
      cuerpo: `${u.name} no devolvió ${todo} a las ${hora(r.to)}.\nSu cuenta queda bloqueada hasta que devuelva: no puede hacer reservas nuevas.\n\nAbrir la reserva: ${ver()}` };
    case 'recordatorioRetiro': return { tipo: 'recordatorio', destino: 'usuario', asunto: `Mañana retiras tu reserva ${r.code}`,
      cuerpo: `Hola ${yo}: mañana ${hora(r.from)} retiras ${todo}.\nLa bodega atiende de 08:30 a 17:20. Trae tu comprobante.` };
    case 'recordatorioDevolucion': return { tipo: 'recordatorio', destino: 'usuario', asunto: `En 2 horas vence la devolución de ${r.code}`,
      cuerpo: `Hola ${yo}: devuelves ${todo} hoy a las ${hora(r.to)}. Pasados 15 minutos de margen, la reserva se marca vencida y tu cuenta se bloquea.` };
    case 'faltante': return { tipo, destino: 'usuario', asunto: `Faltó algo al devolver ${r.code}`,
      cuerpo: `Hola ${yo}: al revisar lo que devolviste faltó:\n${faltantes.map(f => `· ${f}`).join('\n')}\nHabla con la bodega para resolverlo.` };
  }
  throw new Error(`Correo desconocido: ${tipo}`);
}

// Correos de la cuenta (no de una reserva): la bienvenida con el enlace para crear la contraseña. base: la dirección del
// portal. Lo redacta igual el portal (para verlo en «Avisos») y el servidor que lo envíe.
function redactarCuenta(tipo, u, { base = '' } = {}) {
  const yo = (u?.name || 'Hola').split(' ')[0];
  switch (tipo) {
    case 'bienvenida': return { tipo, destino: 'usuario', asunto: 'Tu cuenta de la Bodega COCOA',
      cuerpo: `Hola ${yo}: la Bodega COCOA te creó una cuenta con este correo.\nCrea tu contraseña aquí: ${base}#/activar?correo=${encodeURIComponent(u.email)}\n\nDespués podrás reservar equipos y espacios. Si olvidas tu contraseña, en «Entrar» pulsa «¿Olvidaste tu contraseña?» y te llega un enlace para cambiarla.` };

    case 'clave': return { tipo, destino: 'usuario', asunto: 'Crea una contraseña nueva para la Bodega COCOA',
      cuerpo: `Hola ${yo}: pediste cambiar tu contraseña.\nCrea una nueva aquí: ${base}#/activar?correo=${encodeURIComponent(u.email)}\n\nSi no lo pediste tú, ignora este correo: tu contraseña sigue igual.` };
  }
  throw new Error(`Correo desconocido: ${tipo}`);
}


// ===== prototipo/js/reloj.js =====
// Las reglas que dependen del reloj: 18 (una reserva en revisión que llega a su hora de retiro se cancela sola),
// 23 (no retirada a los 30 minutos), 25 (vencida pasada la tolerancia) y 28 (recordatorios). Son funciones puras: las
// usa el portal en la demo y las usará el servidor que las ejecute con el reloj de verdad (docs/activacion.md).
const TOLERANCIA_DEVOLUCION = 15 * 60e3; // la bodega puede subirla hasta 30 minutos (regla 25)
const ESPERA_RETIRO = 30 * 60e3;          // regla 23
const EC = -5 * 3600e3;                          // Ecuador no cambia de hora: UTC-5 todo el año
const dia = t => Math.floor((t + EC) / 864e5);

function transiciones(reservas, ahora, { tolerancia = TOLERANCIA_DEVOLUCION } = {}) {
  const out = [];
  for (const r of reservas) {
    if (r.state === 'revision' && ahora >= r.from) out.push({ id: r.id, desde: r.state, a: 'cancelada', regla: 18, texto: 'Cancelada sola: nadie la respondió antes de la hora de retiro' });
    else if (r.state === 'aprobada' && ahora >= r.from + ESPERA_RETIRO) out.push({ id: r.id, desde: r.state, a: 'noretiro', regla: 23, texto: 'No retirada: pasaron 30 minutos de la hora de retiro y las unidades se liberaron', incidencia: { type: 'noretiro', nombre: 'No retirada' } });
    else if (r.state === 'curso' && ahora >= r.to + tolerancia) out.push({ id: r.id, desde: r.state, a: 'vencida', regla: 25, texto: `Vencida: no volvió en los ${Math.round(tolerancia / 60e3)} minutos de margen`, incidencia: { type: 'vencida', nombre: 'Devolución vencida' }, bloquea: true });
  }
  return out;
}

// Regla 28: un recordatorio el día anterior al retiro (desde las 08:00) y otro 2 horas antes del fin del plazo.
function recordatorios(reservas, ahora) {
  const out = [];
  for (const r of reservas) {
    if (r.state === 'aprobada' && !r.recRet && dia(r.from) - dia(ahora) === 1 && ((ahora + EC) % 864e5 + 864e5) % 864e5 >= 8 * 36e5) out.push({ id: r.id, tipo: 'recordatorioRetiro', marca: 'recRet' });
    if (r.state === 'curso' && !r.recDev && r.to > ahora && r.to - ahora <= 2 * 36e5) out.push({ id: r.id, tipo: 'recordatorioDevolucion', marca: 'recDev' });
  }
  return out;
}

// Regla 32: el puntaje es el promedio de las calificaciones a mano (admin.js, promedio); ninguna regla por reloj lo cambia


// ===== servidor/nucleo.js =====
// El núcleo del servidor de avisos de la Bodega COCOA: lo que hace cada 5 minutos, escrito una sola vez.
//   1. Manda los avisos que el portal dejó pendientes (reserva nueva, aprobada, rechazada, modificada).
//   2. Aplica las reglas del reloj (18, 23, 25) a las reservas abiertas y manda los recordatorios (28).
// No conoce ni Google ni Node: recibe un objeto `io` (http y enviar) y trabaja contra la API REST de Firestore. Está escrito con
// generadores (cada acceso al exterior es un `yield`) para que lo mismo corra de forma síncrona en Apps Script, que no espera
// promesas con seguridad, y asíncrona en la prueba: `sincrono(vuelta(io))` o `await asincrono(vuelta(io))`.
// Corre en Apps Script (servidor/apps-script/Codigo.gs.js, con la cuenta del dueño del proyecto) y en la prueba contra el
// emulador (scripts/probar-avisos.mjs). El texto de los correos es prototipo/js/correos.js y las reglas son
// prototipo/js/reloj.js: no se duplican, el constructor (scripts/construir-avisos.mjs) las une en un solo archivo.


// ---- Firestore REST: valores tipados <-> objetos ----
const aFs = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v }
  : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : Array.isArray(v) ? { arrayValue: { values: v.map(aFs) } }
  : typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, aFs(x)])) } } : { stringValue: String(v) };
const deFs = v => 'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue
  : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'timestampValue' in v ? Date.parse(v.timestampValue)
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(deFs)
  : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, deFs(x)])) : null;
const plano = d => ({ ...deFs({ mapValue: { fields: d.fields || {} } }), id: d.name.split('/').pop(), _t: d.updateTime });

const ABIERTAS = ['revision', 'aprobada', 'curso'];
const FINALES = ['cancelada', 'noretiro'];

function* leer(io, ruta) {
  const r = yield io.http('GET', `/${ruta}`);
  if (r.status === 404) return null;
  if (r.status !== 200) throw new Error(`Firestore ${r.status} al leer ${ruta}`);
  return plano(r.body);
}
function* consultar(io, coleccion, where) {
  const r = yield io.http('POST', ':runQuery', { structuredQuery: { from: [{ collectionId: coleccion }], where } });
  if (r.status !== 200) throw new Error(`Firestore ${r.status} al consultar ${coleccion}`);
  return r.body.filter(x => x.document).map(x => plano(x.document));
}
const campo = (field, op, value) => ({ fieldFilter: { field: { fieldPath: field }, op, value } });
// Cambia solo los campos dados. Con `t` (la hora de actualización que se leyó) falla si alguien tocó el documento mientras tanto.
function* parchar(io, ruta, datos, t) {
  // Por :commit y no por PATCH: es la forma que admite la condición «solo si nadie cambió el documento» (currentDocument.updateTime)
  const r = yield io.http('POST', ':commit', { writes: [{ update: { name: `${io.raiz}/${ruta}`, fields: Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, aFs(v)])) },
    updateMask: { fieldPaths: Object.keys(datos) }, ...(t ? { currentDocument: { updateTime: t } } : {}) }] });
  if (r.status === 200) return true;
  const e = r.body?.error?.status;
  if (e === 'FAILED_PRECONDITION' || e === 'ABORTED') return false; // alguien tocó el documento a la vez: se reintenta en la próxima vuelta
  throw new Error(`Firestore ${r.status} al escribir ${ruta}: ${JSON.stringify(r.body?.error?.message || r.body)}`);
}

function* administradores(io) {
  const cs = yield* consultar(io, 'cuentas', { compositeFilter: { op: 'AND', filters: [campo('role', 'EQUAL', { stringValue: 'admin' }), campo('state', 'EQUAL', { stringValue: 'activo' })] } });
  return cs.map(c => c.email || c.id);
}

// ---- el trabajo de cada vuelta ----
function* vuelta(io, { ahora = Date.now(), base = '', tolerancia } = {}) {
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
function sincrono(gen) {
  let p = gen.next();
  while (!p.done) p = gen.next(p.value);
  return p.value;
}
async function asincrono(gen) {
  let p = gen.next();
  while (!p.done) {
    let v;
    try { v = await p.value; } catch (e) { p = gen.throw(e); continue; }
    p = gen.next(v);
  }
  return p.value;
}


// ===== servidor/apps-script/Codigo.gs.js =====
// Pegamento de Google Apps Script: lo único que cambia respecto a la prueba. Corre con la cuenta de quien instaló el proyecto,
// que necesita el rol «Usuario de Cloud Datastore» en el proyecto bodega-cocoa (docs/activacion.md, paso a paso).
// Los correos salen de esa misma cuenta de Gmail y llevan la dirección de la bodega como «responder a» si se configura.
const PROYECTO = 'bodega-cocoa';
const RAIZ = `https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents`;

function propiedad(clave, defecto) { return PropertiesService.getScriptProperties().getProperty(clave) || defecto; }

const io = {
  raiz: `projects/${PROYECTO}/databases/(default)/documents`,
  http(metodo, ruta, cuerpo) {
    const r = UrlFetchApp.fetch(RAIZ + ruta, { method: metodo.toLowerCase(), contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, payload: cuerpo ? JSON.stringify(cuerpo) : undefined });
    const texto = r.getContentText();
    return { status: r.getResponseCode(), body: texto ? JSON.parse(texto) : null };
  },
  enviar({ para, asunto, cuerpo }) {
    const opciones = { name: 'Bodega COCOA' }, responder = propiedad('RESPONDER_A', '');
    if (responder) opciones.replyTo = responder;
    // Una sola copia por persona: cada destinatario cuenta contra el límite diario de Google
    for (const a of para) MailApp.sendEmail(a, asunto, cuerpo, opciones);
  },
};

// La función que dispara el reloj (cada 5 minutos). `BASE` es la dirección del portal, por ejemplo https://bodega-cocoa.web.app/app.html
function revisar() {
  const base = propiedad('BASE', 'https://bodega-cocoa.web.app/app.html');
  const r = sincrono(vuelta(io, { ahora: Date.now(), base }));
  if (r.errores.length) console.error(JSON.stringify(r.errores));
  console.log(`enviados ${r.enviados.length}, cambios ${r.cambios.length}, errores ${r.errores.length}`);
}

// Se corre una vez a mano para autorizar y comprobar el permiso: lee una cuenta, que las reglas le niegan a casi todos.
function probarPermiso() {
  const r = io.http('GET', '/cuentas?pageSize=1');
  console.log(r.status === 200 ? 'Permiso correcto: se lee Firestore con la cuenta del dueño.' : `Falló (${r.status}): ${JSON.stringify(r.body)}`);
}

// Se corre una vez a mano: crea el reloj de 5 minutos (y quita los anteriores)
function instalarReloj() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'revisar').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('revisar').timeBased().everyMinutes(5).create();
  console.log('Reloj instalado: revisar() cada 5 minutos.');
}

// Un correo de prueba a la propia cuenta, para ver cómo llega y en qué carpeta
function correoDePrueba() {
  const yo = Session.getEffectiveUser().getEmail();
  io.enviar({ para: [yo], asunto: 'Prueba de la Bodega COCOA', cuerpo: 'Si lees esto, el envío funciona. Revisa también si llegó a Spam.' });
  console.log(`Enviado a ${yo}. Cuota diaria restante: ${MailApp.getRemainingDailyQuota()}`);
}
