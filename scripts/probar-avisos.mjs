// Prueba el servidor de avisos contra el emulador de Firestore (nunca el proyecto real), con datos inventados:
//   npm run emulador          (en otra terminal)
//   npm run probar-avisos
// Corre el núcleo de dos maneras: asíncrona (como en Node) y el archivo que se pega en Apps Script (servidor/apps-script/dist),
// ejecutado en un contexto aislado con los servicios de Google simulados, de forma síncrona como allá.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { vuelta, asincrono, aFs, deFs } from '../servidor/nucleo.js';

const P = 'demo-bodega-cocoa', BASE_DOCS = `http://127.0.0.1:8080/v1/projects/${P}/databases/(default)/documents`;
try { await fetch('http://127.0.0.1:8080/'); } catch { console.error('No hay emulador de Firestore en 127.0.0.1:8080. Arráncalo con: npm run emulador'); process.exit(69); }

const AHORA = Date.UTC(2026, 11, 14, 14, 0); // lunes 14 de diciembre, 09:00 en Ecuador
const HORA = 36e5, EC = (d, h, m = 0) => Date.UTC(2026, 11, d, h + 5, m);
const ANA = 'ana.prueba@estud.usfq.edu.ec', ADM1 = 'bodega1.prueba@usfq.edu.ec', ADM2 = 'bodega2.prueba@usfq.edu.ec', ADMX = 'exadmin.prueba@usfq.edu.ec';
const SITIO = 'https://ejemplo.invalid/app.html';

const campos = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, aFs(v)]));
const poner = async (ruta, datos) => { const r = await fetch(`${BASE_DOCS}/${ruta}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: campos(datos) }) }); if (!r.ok) throw new Error(`${r.status} ${ruta}`); };
const traer = async ruta => { const r = await fetch(`${BASE_DOCS}/${ruta}`, { headers: { Authorization: 'Bearer owner' } }); const d = await r.json(); return deFs({ mapValue: { fields: d.fields } }); };

async function sembrar() {
  await fetch(BASE_DOCS.replace('/v1/', '/emulator/v1/'), { method: 'DELETE' });
  const cuenta = (email, role, state = 'activo') => poner(`cuentas/${email}`, { email, name: email.split('@')[0].replace('.prueba', ''), role, state, stars: 5, incidents: [] });
  await Promise.all([cuenta(ANA, 'estudiante'), cuenta(ADM1, 'admin'), cuenta(ADM2, 'admin'), cuenta(ADMX, 'admin', 'baja')]);
  const linea = { itemId: 'cam', qty: 1, units: ['C-1'], name: 'Cámara de prueba' };
  const res = (id, state, from, to, extra = {}) => poner(`reservas/${id}`, { userId: ANA, code: `BC-${id}`, state, from, to, lines: [linea], spaces: [], history: [], motivo: 'Prueba', ...extra });
  await Promise.all([
    res('nueva', 'revision', EC(16, 9), EC(16, 17), { avisar: 'nueva' }),
    res('aprob', 'aprobada', EC(18, 9), EC(18, 17), { avisar: 'aprobada' }),
    res('rech', 'rechazada', EC(18, 9), EC(18, 17), { avisar: 'rechazada', rejectReason: 'No hay unidades' }),
    res('sola', 'revision', EC(14, 8), EC(14, 12)),                   // regla 18: llegó la hora y nadie respondió
    res('nover', 'aprobada', EC(14, 8), EC(14, 12)),                  // regla 23: pasaron 30 min del retiro
    res('venc', 'curso', EC(13, 9), EC(14, 8, 40)),                   // regla 25: pasó la tolerancia
    res('recr', 'aprobada', EC(15, 10), EC(15, 17)),                  // regla 28: mañana retira
    res('recd', 'curso', EC(14, 8), EC(14, 10, 30)),                  // regla 28: en 2 horas vence
    res('fin', 'devuelta', EC(10, 9), EC(10, 17)),                    // cerrada: no se toca
  ]);
  await poner('disponibilidad/cam', { holds: ['sola', 'nover', 'venc', 'recr'].map(id => ({ res: id, from: 1, to: 2, qty: 1, units: [] })) });
}

let fallas = 0;
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fallas++; };

// ---- 1. el núcleo, asíncrono ----
await sembrar();
const correos = [];
const io = {
  raiz: `projects/${P}/databases/(default)/documents`,
  http: async (metodo, ruta, cuerpo) => {
    const r = await fetch(BASE_DOCS + ruta, { method: metodo, headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: cuerpo && JSON.stringify(cuerpo) });
    const t = await r.text(); return { status: r.status, body: t ? JSON.parse(t) : null };
  },
  enviar: async m => { correos.push(m); },
};
const r1 = await asincrono(vuelta(io, { ahora: AHORA, base: SITIO }));
ok(r1.errores.length === 0, `sin errores${r1.errores.length ? ': ' + r1.errores.join(' | ') : ''}`);
const tipos = r1.enviados.map(e => `${e.tipo}:${e.id}`).sort();
console.log('  enviados:', tipos.join(', '));
for (const esperado of ['nueva:nueva', 'aprobada:aprob', 'rechazada:rech', 'vencida:venc', 'recordatorio:recr', 'recordatorio:recd'])
  ok(tipos.includes(esperado), `se envió ${esperado}`);
ok(r1.enviados.length === 6, 'ni un correo de más (6)');
const nueva = correos.find(c => c.asunto.includes('Nueva reserva'));
ok(nueva.para.sort().join() === [ADM1, ADM2].sort().join(), 'la reserva nueva llega a los dos administradores activos, no al dado de baja');
ok(nueva.cuerpo.includes(`${SITIO}#/reserva/nueva?accion=aprobar`) && nueva.cuerpo.includes(`${SITIO}#/reserva/nueva\n`), 'el correo trae el enlace para aprobar y el de detalles');
ok(!/[?&]accion=aprobar/.test(nueva.cuerpo.split('\n').filter(l => l.startsWith('Ver los detalles')).join()), 'el enlace de detalles no aprueba');
ok(nueva.cuerpo.includes('Cámara de prueba'), 'el correo nombra el artículo');
const venc = correos.find(c => c.asunto.includes('vencida'));
ok(venc.para.includes(ANA) && venc.para.includes(ADM1), 'la vencida llega a la persona y a los administradores');

const est = async id => (await traer(`reservas/${id}`));
ok((await est('sola')).state === 'cancelada', 'regla 18: la solicitud sin respuesta se cancela sola');
ok((await est('nover')).state === 'noretiro', 'regla 23: no retirada');
ok((await est('venc')).state === 'vencida', 'regla 25: vencida');
ok((await est('recr')).state === 'aprobada' && (await est('recr')).recRet === true, 'recordatorio de retiro marcado');
ok((await est('recd')).recDev === true, 'recordatorio de devolución marcado');
ok((await est('fin')).state === 'devuelta', 'una reserva cerrada no se toca');
const ids = await Promise.all(['nueva', 'aprob', 'rech'].map(async id => (await est(id)).avisar)); ok(ids.every(x => x === ''), 'el campo «avisar» queda vacío');
const hist = (await est('sola')).history; ok(hist.length === 1 && hist[0].text.startsWith('Cancelada sola'), 'queda la nota en el historial');
const disp = (await traer('disponibilidad/cam')).holds.map(h => h.res).sort();
ok(disp.join() === 'recr,venc', `se liberó lo apartado de las canceladas y no retiradas (quedan: ${disp.join(', ')})`);
const cta = await traer(`cuentas/${ANA}`);
ok(cta.state === 'bloqueado', 'la cuenta con una devolución vencida queda bloqueada');
ok(cta.stars === 5 && cta.incidents.length === 2, `dos incidencias anotadas sin tocar el puntaje, que es el promedio de las calificaciones a mano (${cta.stars}, ${cta.incidents.length})`);
ok(cta.estadoPor === 'Bloqueo automático de la bodega' && cta.estadoCuando === AHORA && /venció/.test(cta.estadoMotivo || ''), 'el bloqueo dice quién, cuándo y por qué');

const r2 = await asincrono(vuelta(io, { ahora: AHORA, base: SITIO }));
ok(r2.enviados.length === 0 && r2.cambios.length === 0 && r2.errores.length === 0, 'una segunda vuelta no repite nada');

// ---- 2. el archivo que se pega en Apps Script, de forma síncrona y con los servicios de Google simulados ----
await sembrar(); correos.length = 0;
const aqui = dirname(fileURLToPath(import.meta.url));
execFileSync(process.execPath, [join(aqui, 'construir-avisos.mjs')], { stdio: 'ignore' });
const codigo = readFileSync(join(aqui, '..', 'servidor/apps-script/dist/Codigo.js'), 'utf8');
const enviados = [];
const fetchSync = (url, op) => {
  const out = execFileSync(process.execPath, ['-e', `const [u,m,b]=JSON.parse(process.argv[1]);fetch(u,{method:m,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:b||undefined}).then(async r=>process.stdout.write(JSON.stringify({s:r.status,t:await r.text()})))`, JSON.stringify([url.replace('https://firestore.googleapis.com/v1/projects/bodega-cocoa', `http://127.0.0.1:8080/v1/projects/${P}`), (op.method || 'get').toUpperCase(), (op.payload || '').replace('projects/bodega-cocoa/', `projects/${P}/`) || null])], { encoding: 'utf8' });
  const j = JSON.parse(out); return { getResponseCode: () => j.s, getContentText: () => j.t };
};
const ctx = vm.createContext({ console, UrlFetchApp: { fetch: fetchSync }, ScriptApp: { getOAuthToken: () => 'x' },
  MailApp: { sendEmail: (a, asunto, cuerpo, o) => enviados.push({ a, asunto, cuerpo, o }), getRemainingDailyQuota: () => 100 },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => ({ BASE: SITIO, RESPONDER_A: 'bodega@ejemplo.invalid' })[k] || null }) }, Date: class extends Date { static now() { return AHORA; } } });
vm.runInContext(codigo + '\nrevisar();', ctx);
ok(enviados.length >= 7, `Apps Script (síncrono): se llamó MailApp ${enviados.length} veces, una por destinatario`);
ok(enviados.every(e => e.o.name === 'Bodega COCOA' && e.o.replyTo === 'bodega@ejemplo.invalid'), 'cada correo sale con el nombre «Bodega COCOA» y responder a la bodega');
ok((await est('venc')).state === 'vencida' && (await est('sola')).state === 'cancelada', 'Apps Script aplicó las mismas reglas del reloj');
console.log(fallas ? `\n${fallas} FALLAS` : '\nTodo bien');
process.exit(fallas ? 1 : 0);
