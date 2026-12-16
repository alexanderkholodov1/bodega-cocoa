// Las cuentas reales y sus reservas, en Firebase (Authentication y Firestore).
// Las cuentas demo del portal siguen en localStorage (app.js); este archivo es para las personas que la bodega dio de
// alta en cuentas/{correo}.
//
// Datos:
//  - cuentas/{correo}: { email, name, role: estudiante|profesor|admin, state: activo|bloqueado|suspendido|baja, wa,
//    stars, incidents, suspension?, created }. Las crea la bodega; la persona activa la suya con su contraseña y
//    verifica su correo.
//  - reservas/{id}: la misma forma que las reservas de app.js; userId es el correo de la cuenta.
//  - disponibilidad/{itemId}: { holds: [{ res, from, to, qty, units, pcs }] }, lo apartado de cada artículo o espacio.
//    Enviar, aprobar, modificar y liberar pasan por una transacción que lee y escribe estos documentos: dos personas
//    nunca se quedan con la misma última unidad.
//  - contadores/reservas: { n }, el número de la próxima reserva (BC-n).
import { firebase } from './firebase.js';

export const PREFIJO = 'BC';
const FINALES = ['devuelta', 'rechazada', 'cancelada', 'noretiro']; // al llegar aquí, lo apartado se libera
const cruza = (h, from, to) => h.from < to && from < h.to;
export const correo = e => String(e || '').trim().toLowerCase();

// ---------- sesión ----------
const ERRORES = {
  'auth/invalid-credential': 'El correo o la contraseña no coinciden. Si es tu primera vez, activa tu cuenta.',
  'auth/wrong-password': 'El correo o la contraseña no coinciden.',
  'auth/user-not-found': 'Esa cuenta aún no está activada. Actívala con «Activar mi cuenta».',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos o crea una contraseña nueva.',
  'auth/email-already-in-use': 'Tu cuenta ya existe: entra con tu contraseña. Si no la tienes, pulsa «¿Olvidaste tu contraseña?» y te llega un enlace para crearla.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/network-request-failed': 'No hay conexión. Revisa tu internet e inténtalo otra vez.',
  'auth/configuration-not-found': 'La bodega todavía no activó el inicio de sesión. Usa una cuenta demo por ahora.',
  'auth/operation-not-allowed': 'La bodega todavía no activó el inicio de sesión. Usa una cuenta demo por ahora.',
};
export const mensaje = e => ERRORES[e?.code] || e?.message || 'Algo falló. Inténtalo otra vez.';
class Aviso extends Error { constructor(m) { super(m); this.code = 'bodega/aviso'; } }

// Entra y devuelve la cuenta. Falla con un mensaje para la persona si falta verificar o si la bodega no la creó.
export async function entrar(email, pass) {
  const { auth, au, fs, db } = await firebase();
  const { user } = await auth.signInWithEmailAndPassword(au, correo(email), pass);
  return cuentaDe(user, { auth, au, fs, db });
}
async function cuentaDe(user, { auth, au, fs, db }) {
  if (!user.emailVerified) {
    await auth.sendEmailVerification(user).catch(() => {});
    await auth.signOut(au);
    throw new Aviso('Falta verificar tu correo: te enviamos otra vez el enlace. Ábrelo y vuelve a entrar.');
  }
  const snap = await fs.getDoc(fs.doc(db, 'cuentas', correo(user.email))).catch(() => null);
  if (!snap?.exists()) { await auth.signOut(au); throw new Aviso('La bodega aún no creó tu cuenta. Escríbele para que te dé de alta.'); }
  const c = { id: snap.id, ...snap.data() };
  if (c.state === 'baja') { await auth.signOut(au); throw new Aviso('Tu cuenta está dada de baja. Si es un error, escribe a la bodega.'); }
  return c;
}

// La primera vez: crea la contraseña y envía el correo de verificación. La cuenta solo sirve si la bodega la creó.
export async function activar(email, pass) {
  const { auth, au } = await firebase();
  const { user } = await auth.createUserWithEmailAndPassword(au, correo(email), pass);
  await auth.sendEmailVerification(user);
  await auth.signOut(au);
}
// La bodega da de alta a alguien: se crea su usuario con una contraseña al azar que nadie conoce y Firebase le envía el
// correo «crea tu contraseña» (el de restablecerla). Corre en una segunda instancia de Firebase: la sesión de la bodega
// no se cierra. Al crear la contraseña desde ese enlace, el correo queda verificado.
export async function invitar(email) {
  const { auth, app } = await firebase();
  const otra = app.initializeApp(app.getApp().options, 'alta-' + Date.now()), au2 = auth.getAuth(otra);
  au2.languageCode = 'es';
  try {
    const azar = Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
    await auth.createUserWithEmailAndPassword(au2, correo(email), azar).catch(e => { if (e.code !== 'auth/email-already-in-use') throw e; });
    await auth.sendPasswordResetEmail(au2, correo(email));
  } finally { await auth.signOut(au2).catch(() => {}); await app.deleteApp(otra).catch(() => {}); }
}
export async function recuperar(email) { const { auth, au } = await firebase(); await auth.sendPasswordResetEmail(au, correo(email)); }
export async function salir() { const { auth, au } = await firebase(); await auth.signOut(au); }

// Si ya había una sesión abierta en este navegador, la retoma
export async function sesionAbierta() {
  const ctx = await firebase();
  await ctx.au.authStateReady();
  const u = ctx.au.currentUser;
  if (!u) return null;
  try { return await cuentaDe(u, ctx); } catch { return null; }
}

// ---------- en vivo ----------
// Llama a alCambiar({ users, res }) con cada cambio. La bodega ve todas las cuentas y reservas; cada persona, las suyas.
export async function escuchar(cuenta, alCambiar) {
  const { fs, db } = await firebase();
  const admin = cuenta.role === 'admin';
  let users = [cuenta], res = [];
  const listo = () => alCambiar({ users, res });
  const off = [];
  if (admin) off.push(fs.onSnapshot(fs.collection(db, 'cuentas'), s => { users = s.docs.map(d => ({ id: d.id, ...d.data() })); listo(); }));
  else off.push(fs.onSnapshot(fs.doc(db, 'cuentas', cuenta.id), d => { if (d.exists()) users = [{ id: d.id, ...d.data() }]; listo(); }));
  const q = admin ? fs.collection(db, 'reservas') : fs.query(fs.collection(db, 'reservas'), fs.where('userId', '==', cuenta.id));
  off.push(fs.onSnapshot(q, s => { res = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.created - a.created); listo(); }));
  return () => off.forEach(f => f());
}

// Las series de las unidades, solo para la bodega (las reglas no dejan leer las tablas a nadie más)
export async function series() {
  const { fs, db } = await firebase();
  const s = await fs.getDocs(fs.collection(db, 'assets'));
  return new Map(s.docs.map(d => [String(d.data().legacy_id), d.data().serial_number]).filter(([, v]) => v));
}

// ---------- cuentas (la bodega) ----------
export async function guardarCuenta(c) {
  const { fs, db } = await firebase();
  const id = correo(c.email);
  await fs.setDoc(fs.doc(db, 'cuentas', id), { stars: 5, incidents: [], created: Date.now(), ...c, email: id }, { merge: true });
}

// ---------- reservas ----------
const libres = (it, holds, from, to, sinRes) =>
  (it.type === 'cantidad' ? it.qty : it.units.filter(u => u.state === 'ok').length)
  - holds.filter(h => h.res !== sinRes && cruza(h, from, to)).reduce((n, h) => n + (h.qty || 0), 0);

// Envía una reserva nueva: aparta sus unidades y le da su código, todo o nada
export async function enviar(r, item) {
  const { fs, db } = await firebase();
  const ref = fs.doc(fs.collection(db, 'reservas'));
  return fs.runTransaction(db, async tx => {
    const ids = [...new Set([...r.lines.map(l => l.itemId), ...r.spaces.map(s => s.itemId)])];
    const disp = Object.fromEntries(await Promise.all(ids.map(async id => [id, (await tx.get(fs.doc(db, 'disponibilidad', id))).data()?.holds || []])));
    const cont = await tx.get(fs.doc(db, 'contadores', 'reservas'));
    for (const l of r.lines) {
      const it = item(l.itemId);
      if (l.qty > libres(it, disp[l.itemId], r.from, r.to)) throw new Aviso(`Mientras armabas tu reserva, otra persona apartó ${it.name} para esas fechas. Cambia la cantidad o las fechas.`);
    }
    for (const s of r.spaces) {
      const it = item(s.itemId), hs = disp[s.itemId].filter(h => cruza(h, r.from, r.to));
      if (it.pcs ? hs.some(h => (h.pcs || []).some(p => s.pcs.includes(p))) : hs.length) throw new Aviso(`${it.name} ya está ocupado en ese horario. Elige otro.`);
    }
    const n = cont.data()?.n || 2700;
    // el nombre de cada artículo viaja en la reserva: el servidor de avisos redacta el correo sin consultar el catálogo
    const nueva = { ...r, id: ref.id, code: `${PREFIJO}-${n}`, avisar: 'nueva',
      lines: r.lines.map(l => ({ ...l, name: item(l.itemId)?.name || l.itemId })), spaces: r.spaces.map(s => ({ ...s, name: item(s.itemId)?.name || s.itemId })) };
    tx.set(ref, nueva);
    tx.set(fs.doc(db, 'contadores', 'reservas'), { n: n + 1 });
    for (const id of ids) {
      const add = [...r.lines.filter(l => l.itemId === id).map(l => ({ res: ref.id, from: r.from, to: r.to, qty: l.qty, units: [] })),
        ...r.spaces.filter(s => s.itemId === id).map(s => ({ res: ref.id, from: r.from, to: r.to, qty: 0, units: [], pcs: s.pcs }))];
      tx.set(fs.doc(db, 'disponibilidad', id), { holds: [...disp[id], ...add] });
    }
    return nueva;
  });
}

// Cambia una reserva. cambio(r) devuelve los campos nuevos; si el estado llega a uno final, se libera lo apartado.
// Con asignar, elige las unidades exactas libres (al aprobar). Con cantidades, ajusta lo apartado (al modificar).
export async function cambiar(id, cambio, { item, asignar = false, avisar = '' } = {}) {
  const { fs, db } = await firebase();
  const ref = fs.doc(db, 'reservas', id);
  return fs.runTransaction(db, async tx => {
    const r = (await tx.get(ref)).data();
    const nuevo = { ...r, ...cambio(r) };
    // Lo que el servidor de avisos debe mandar. Solo lo marca la bodega: la persona que cancela no puede tocar más campos (reglas).
    const aviso = avisar || (nuevo.state !== r.state && ['aprobada', 'rechazada'].includes(nuevo.state) ? nuevo.state : '');
    if (aviso) nuevo.avisar = aviso;
    // los artículos de antes y de después: si la bodega añade o quita uno, su apartado también cambia
    const ids = [...new Set([...r.lines, ...nuevo.lines].map(l => l.itemId).concat([...r.spaces, ...nuevo.spaces].map(s => s.itemId)))];
    const disp = Object.fromEntries(await Promise.all(ids.map(async i => [i, (await tx.get(fs.doc(db, 'disponibilidad', i))).data()?.holds || []])));
    if (asignar) for (const l of nuevo.lines) {
      const it = item(l.itemId); if (it.type === 'cantidad') continue;
      const ocupadas = new Set(disp[l.itemId].filter(h => h.res !== id && cruza(h, nuevo.from, nuevo.to)).flatMap(h => h.units || []));
      l.units = it.units.filter(u => u.state === 'ok' && !ocupadas.has(u.code)).slice(0, l.qty).map(u => u.code);
    }
    const final = FINALES.includes(nuevo.state);
    if (!final) for (const l of nuevo.lines) {
      const it = item?.(l.itemId);
      if (it && l.qty > libres(it, disp[l.itemId], nuevo.from, nuevo.to, id)) throw new Aviso(`No quedan tantas unidades de ${it.name} para esas fechas.`);
    }
    tx.set(ref, nuevo);
    for (const i of ids) {
      const otros = disp[i].filter(h => h.res !== id);
      const mios = final ? [] : [...nuevo.lines.filter(l => l.itemId === i).map(l => ({ res: id, from: nuevo.from, to: nuevo.to, qty: l.qty, units: l.units }))
        , ...nuevo.spaces.filter(s => s.itemId === i).map(s => ({ res: id, from: nuevo.from, to: nuevo.to, qty: 0, units: [], pcs: s.pcs }))];
      tx.set(fs.doc(db, 'disponibilidad', i), { holds: [...otros, ...mios] });
    }
    return nuevo;
  });
}

// Lo apartado de los artículos, para calcular la disponibilidad en el catálogo
export async function escucharDisponibilidad(alCambiar) {
  const { fs, db } = await firebase();
  return fs.onSnapshot(fs.collection(db, 'disponibilidad'), s => alCambiar(new Map(s.docs.map(d => [d.id, d.data().holds || []]))));
}

// El inventario que la bodega cambia (artículos nuevos, unidades en mantenimiento, retirados) vive aparte del catálogo del
// curso, que no se toca: inventario/actual (un documento, sin datos de personas, con un número de versión) e
// inventario-fotos/{artículo} (una foto reducida por documento, para no pasar el límite de 1 MiB de cada uno).
let fotosEnNube = new Set();
export async function escucharInventario(alCambiar) {
  const { fs, db } = await firebase();
  let inv = null, v = 0, fotos = {};
  const listo = () => alCambiar({ v, inv: inv && { ...inv, extra: (inv.extra || []).map(it => fotos[it.id] ? { ...it, src: fotos[it.id] } : it) } });
  const a = fs.onSnapshot(fs.doc(db, 'inventario', 'actual'), d => {
    if (d.exists()) { try { inv = JSON.parse(d.data().inv); } catch { inv = null; } v = d.data().v || 0; }
    listo();
  });
  const b = fs.onSnapshot(fs.collection(db, 'inventario-fotos'), s => { fotos = Object.fromEntries(s.docs.map(d => [d.id, d.data().src])); fotosEnNube = new Set(Object.keys(fotos)); listo(); });
  return () => { a(); b(); };
}
// Guarda el inventario entero si nadie lo cambió desde la versión que esta persona está viendo (v); si no, avisa y no pisa nada
export async function guardarInventario(inv, { v = 0, por = '' } = {}) {
  const { fs, db } = await firebase();
  const fotos = {};
  const limpio = { ...inv, extra: (inv.extra || []).map(({ src, ...it }) => { if (src && String(src).startsWith('data:')) fotos[it.id] = src; return it; }) };
  const ref = fs.doc(db, 'inventario', 'actual');
  await fs.runTransaction(db, async tx => {
    const cur = await tx.get(ref), actual = cur.exists() ? cur.data().v || 0 : 0;
    if (actual !== v) throw new Aviso('Otra persona de la bodega cambió el inventario hace un momento. Ya ves lo último: repite tu cambio.');
    tx.set(ref, { v: actual + 1, inv: JSON.stringify(limpio), por, t: Date.now() });
    for (const [id, src] of Object.entries(fotos)) if (!fotosEnNube.has(id)) tx.set(fs.doc(db, 'inventario-fotos', id), { src });
  });
}
