// Datos de demostración del prototipo. Todo es inventado: personas, números y códigos de unidad.
// Los modelos de equipo son reales y genéricos; el inventario real de la bodega nunca entra al repositorio.
// Las reservas se construyen relativas a la fecha de hoy, para que el panel del día siempre muestre "hoy".
import { periodoDe, periodoMas, feriado } from './periodos.js';

export const HORARIO = { abre: '08:30', cierra: '17:20' };
// El último día al que puede llegar un préstamo: el fin del periodo académico en curso (periodos.js); si le quedan menos
// de 7 días, el del siguiente, para que siempre se pueda reservar. Se calcula con el reloj: nunca es una fecha fija.
export function finSemestre(ahora = Date.now()) {
  let p = periodoDe(new Date(ahora)); if (p.hasta.getTime() - ahora < 8 * 864e5) p = periodoMas(p, 1);
  const d = new Date(p.hasta.getTime() - 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const units = (prefix, n, overrides = {}) =>
  Array.from({ length: n }, (_, i) => {
    const code = `${prefix}-${String(i + 1).padStart(2, '0')}`;
    return { code, state: overrides[code] || 'ok' };
  });

export const CATEGORIAS = [
  { id: 'camaras', name: 'Cámaras' },
  { id: 'audio', name: 'Audio' },
  { id: 'soporte', name: 'Soporte y estabilización' },
  { id: 'vr', name: 'Realidad virtual' },
  { id: 'accesorios', name: 'Cables y accesorios' },
  { id: 'espacios', name: 'Espacios' },
];

// Cada espacio dice quién lo reserva (who: 'profesores' | 'todos') y, si tiene computadoras, cuántas puede elegir un
// estudiante (maxPcsEstudiante; sin el campo, 1). Los profesores eligen varias o el espacio completo. El administrador los
// configura; aquí van los valores de la bodega (reunión del 15 de diciembre: el H104 es solo para profesores).
export function seedItems() {
  return [
    { id: 'fx3', name: 'Sony FX3', cat: 'camaras', area: 'Cine', type: 'unidades', alt: 'Cámara Sony FX3 de frente',
      desc: 'Cámara de cine compacta, 4K hasta 120 cuadros, montura E.',
      includes: ['2 baterías NP-FZ100', 'Cargador doble', 'Tarjeta CFexpress de 160 GB', 'Correa'],
      units: units('FX3', 4) },
    { id: 'r6', name: 'Canon EOS R6', cat: 'camaras', area: 'Fotografía', type: 'unidades', alt: 'Cámara Canon EOS R6',
      desc: 'Cámara sin espejo de fotografía y video, estabilizada.',
      includes: ['2 baterías LP-E6NH', 'Cargador', 'Tarjeta SD de 128 GB'],
      units: units('R6', 3) },
    { id: 'bmpcc', name: 'Blackmagic Pocket 4K', cat: 'camaras', area: 'Cine', type: 'unidades', alt: 'Cámara Blackmagic Pocket Cinema 4K',
      desc: 'Cámara de cine con grabación RAW, montura micro cuatro tercios.',
      includes: ['3 baterías LP-E6', 'Cargador', 'SSD de 500 GB con cable'],
      units: units('BMP', 2, { 'BMP-02': 'mant' }) },
    { id: 'quest', name: 'Meta Quest 2', cat: 'vr', area: 'Realidad virtual', type: 'unidades', alt: 'Visor Meta Quest 2 con sus controles',
      desc: 'Visor de realidad virtual autónomo. Diecisiete unidades, un solo artículo: eliges cuántos y la bodega entrega los códigos exactos.',
      includes: ['2 controles', 'Cargador USB-C', 'Funda'],
      units: units('QST', 17, { 'QST-09': 'mant', 'QST-14': 'danada' }) },
    { id: 'h6', name: 'Grabadora Zoom H6', cat: 'audio', area: 'Audio', type: 'unidades', alt: 'Grabadora de audio Zoom H6',
      desc: 'Grabadora de seis pistas con cápsulas intercambiables.',
      includes: ['Cápsula XY', '4 pilas AA', 'Tarjeta SD de 32 GB', 'Paravientos'],
      units: units('H6', 3) },
    { id: 'sm7', name: 'Micrófono Shure SM7B', cat: 'audio', area: 'Podcast', type: 'unidades', alt: 'Micrófono Shure SM7B',
      desc: 'Micrófono dinámico de voz para podcast y locución.',
      includes: ['Cable XLR de 5 m'],
      units: units('SM7', 4) },
    { id: 'ronin', name: 'Estabilizador DJI Ronin SC', cat: 'soporte', area: 'Cine', type: 'unidades', alt: 'Estabilizador DJI Ronin SC',
      desc: 'Estabilizador de tres ejes para cámaras sin espejo.',
      includes: ['Placa de montaje', 'Cable de control', 'Cargador'],
      units: units('RON', 2) },
    { id: 'tripode', name: 'Trípode de video', cat: 'soporte', area: 'General', type: 'cantidad', alt: 'Trípode de cámara',
      desc: 'Trípode con cabezal fluido. Se reserva por cantidad, sin código.', includes: [], qty: 12 },
    { id: 'kit-ent', name: 'Kit de entrevista', cat: 'audio', area: 'Periodismo', type: 'kit', img: null,
      desc: 'Todo lo necesario para una entrevista a dos voces.',
      includes: ['2 micrófonos corbateros inalámbricos', 'Receptor doble', '4 pilas AA', 'Cable de cámara 3,5 mm', 'Audífonos cerrados'],
      units: units('KENT', 3) },
    { id: 'hdmi', name: 'Cable HDMI de 3 m', cat: 'accesorios', area: 'General', type: 'cantidad', img: null,
      desc: 'Se reserva por cantidad, sin código.', includes: [], qty: 20 },
    { id: 'tv', name: 'Estudio de TV', cat: 'espacios', area: 'Espacio', type: 'espacio', alt: 'Cámara de estudio de televisión',
      desc: 'Set con tres cámaras de estudio, iluminación y control.', who: 'profesores', includes: [] },
    { id: 'podcast', name: 'Estudio Podcast', cat: 'espacios', area: 'Espacio', type: 'espacio', alt: 'Micrófonos del estudio de podcast',
      desc: 'Cabina tratada con cuatro micrófonos y consola.', who: 'todos', includes: [] },
    { id: 'lab', name: 'Laboratorio MS-204', cat: 'espacios', area: 'Espacio', type: 'espacio', alt: 'Computadora iMac del laboratorio',
      desc: 'Laboratorio de edición. Se reserva junto con la computadora exacta que vas a usar; las computadoras se devuelven a cualquier hora.',
      who: 'todos', pcs: Array.from({ length: 16 }, (_, i) => `PC-${String(i + 1).padStart(2, '0')}`), maxPcsEstudiante: 1, anyReturn: true, includes: [] },
    { id: 'sonido', name: 'Sala de sonido', cat: 'espacios', area: 'Espacio', type: 'espacio', img: null,
      desc: 'Sala de mezcla y grabación de efectos.', who: 'profesores', includes: [] },
    { id: 'h104', name: 'Sala de cine H104', cat: 'espacios', area: 'Espacio', type: 'espacio', img: null,
      desc: 'Sala de cine para 35 personas, con sistema de sonido, proyector y cables.', who: 'profesores', includes: [] },
  ];
}

// Cuentas de la demostración: las seis de las historias y 52 más, inventadas, para ver la lista como se verá con la
// bodega real. Cada cuenta trae sus calificaciones (a mano, por un administrador, con su reserva) y su puntaje es el
// promedio. Toda cuenta bloqueada o suspendida dice quién, cuándo y por qué. Los estudiantes con posible egreso (más de 8
// semestres) siguen activos: el sistema solo lo sugiere.
const DIA = 864e5;
const cal = (n, dias, por, res, nota = '') => ({ id: `c-${res}-${dias}`, t: Date.now() - dias * DIA, n, por, res, nota });
const prom = cs => cs.length ? Math.round(cs.reduce((a, c) => a + c.n, 0) / cs.length * 10) / 10 : 5;
const NOMBRES = ['Sofía', 'Martín', 'Ana Lucía', 'Sebastián', 'Isabella', 'Nicolás', 'Daniela', 'Joaquín', 'Paula', 'Emilio', 'Renata', 'Tomás', 'Gabriela', 'Felipe', 'Mariana', 'Santiago', 'Carla', 'Andrés', 'Valeria', 'Julián', 'Antonella', 'Esteban', 'Micaela', 'Bruno', 'Florencia', 'Rafael', 'Josefina', 'Lucas', 'Elena', 'Matías', 'Victoria', 'Alejandro', 'Fernanda', 'Gonzalo', 'Paz', 'Ignacio', 'Amanda', 'Cristóbal', 'Rocío', 'Diego', 'Abril', 'Manuel', 'Catalina', 'Pedro', 'Bianca', 'Francisco', 'Luciana', 'Hugo', 'Martina', 'Raúl', 'Inés', 'Simón'];
const APELLIDOS = ['Andrade', 'Benítez', 'Cabrera', 'Dávila', 'Espinosa', 'Flores', 'Guerrero', 'Herrera', 'Iturralde', 'Jaramillo', 'Larrea', 'Montalvo', 'Navarrete', 'Ordóñez', 'Pazmiño', 'Quiroga', 'Rosales', 'Serrano', 'Torres', 'Ubidia', 'Vásconez', 'Zambrano', 'Aguirre', 'Bustamante', 'Córdova', 'Egas'];
const ADMINS = ['Paula Andrade', 'Jorge Cevallos'];
const sinTilde = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '');
function generadas() {
  const out = [];
  for (let k = 0; k < 52; k++) {
    const nom = NOMBRES[k], ape = APELLIDOS[(k * 7) % APELLIDOS.length], ape2 = APELLIDOS[(k * 11 + 3) % APELLIDOS.length];
    const prof = k % 7 === 6, anio = prof ? 2015 + (k % 8) : [2020, 2021, 2022, 2023, 2023, 2024, 2024, 2025, 2025, 2026][k % 10], mes = k % 2 ? '08-18' : '01-12';
    const n = (k * 5) % 4, cs = Array.from({ length: n }, (_, i) => cal([5, 4, 5, 3, 5, 4, 2, 5][(k + i) % 8], 8 + i * 23 + k % 9, ADMINS[(k + i) % 2], `BC-${2200 + k * 4 + i}`, (k + i) % 8 === 6 ? 'Devolvió el trípode sin la zapata.' : ''));
    out.push({ id: `u-g${k}`, since: `${anio}-${mes}`, name: `${nom} ${ape} ${ape2}`, role: prof ? 'profesor' : 'estudiante',
      email: prof ? `${sinTilde(nom)[0]}${sinTilde(ape)}@usfq.edu.ec` : `${sinTilde(nom)}.${sinTilde(ape)}${k}@estud.usfq.edu.ec`, wa: `+593 99 ${String(100 + k).padStart(3, '0')} ${String(2000 + k * 37).slice(-4)}`,
      state: 'activo', stars: prom(cs), calificaciones: cs, incidents: [] });
  }
  return out;
}
export function seedUsers() {
  const matCal = [cal(4, 40, 'Paula Andrade', 'BC-2511', 'Devolvió el kit de entrevista sin el receptor doble.'), cal(5, 90, 'Jorge Cevallos', 'BC-2402')];
  const dieCal = [cal(1, 12, 'Jorge Cevallos', 'BC-2588', 'Pantalla rota en la BMP-02.'), cal(3, 20, 'Paula Andrade', 'BC-2560', 'No retiró el Ronin SC.'), cal(3, 50, 'Paula Andrade', 'BC-2490', 'Devolvió con 2 horas de retraso.')];
  const valCal = [cal(4, 60, 'Paula Andrade', 'BC-2450', 'No retiró a tiempo una Canon EOS R6.'), cal(5, 30, 'Jorge Cevallos', 'BC-2530'), cal(5, 10, 'Paula Andrade', 'BC-2590')];
  return [
    { id: 'u-cam', since: '2024-01-15', name: 'Camila Ortega', role: 'estudiante', email: 'camila.ortega@estud.usfq.edu.ec', wa: '+593 99 000 0101', state: 'activo', stars: 5, calificaciones: [cal(5, 21, 'Paula Andrade', 'BC-2540')], incidents: [] },
    { id: 'u-mat', since: '2024-08-19', name: 'Mateo Salazar', role: 'estudiante', email: 'mateo.salazar@estud.usfq.edu.ec', wa: '+593 99 000 0102', state: 'bloqueado', stars: prom(matCal), calificaciones: matCal,
      estadoPor: 'Bloqueo automático de la bodega', estadoCuando: Date.now() - 35 * 60e3, estadoMotivo: 'Su devolución de hoy venció: se desbloquea al devolver.',
      incidents: [{ d: -40, type: 'faltante', text: 'Devolvió el kit de entrevista sin el receptor doble' }, { d: 0, type: 'vencida', text: 'Devolución vencida de hoy' }] },
    { id: 'u-val', since: '2023-08-14', name: 'Valentina Ruiz', role: 'estudiante', email: 'valentina.ruiz@estud.usfq.edu.ec', wa: '+593 99 000 0103', state: 'activo', stars: prom(valCal), calificaciones: valCal,
      incidents: [{ d: -60, type: 'noretiro', text: 'No retiró a tiempo una Canon EOS R6' }] },
    { id: 'u-die', since: '2023-01-16', name: 'Diego Paredes', role: 'estudiante', email: 'diego.paredes@estud.usfq.edu.ec', wa: '+593 99 000 0104', state: 'suspendido', stars: prom(dieCal), calificaciones: dieCal,
      suspension: 'Devolvió la Blackmagic BMP-02 con la pantalla rota. Suspendido hasta hablar con la bodega.',
      estadoPor: 'Jorge Cevallos', estadoCuando: Date.now() - 12 * DIA, estadoMotivo: 'Devolvió la Blackmagic BMP-02 con la pantalla rota. Suspendido hasta hablar con la bodega.',
      incidents: [{ d: -12, type: 'dano', text: 'Pantalla rota en BMP-02' }, { d: -20, type: 'noretiro', text: 'No retiró un Estabilizador DJI Ronin SC' }, { d: -50, type: 'vencida', text: 'Devolvió con 2 horas de retraso' }] },
    { id: 'u-and', since: '2019-08-12', name: 'Andrés Vela', role: 'profesor', email: 'avela@usfq.edu.ec', wa: '+593 99 000 0201', state: 'activo', stars: 5, calificaciones: [], incidents: [] },
    { id: 'u-luc', since: '2018-01-22', name: 'Lucía Mena', role: 'profesor', email: 'lmena@usfq.edu.ec', wa: '+593 99 000 0202', state: 'activo', stars: 5, calificaciones: [], incidents: [] },
    { id: 'u-adm1', since: '2020-02-03', name: 'Paula Andrade', role: 'admin', email: 'pandrade@usfq.edu.ec', wa: '', state: 'activo', stars: null, incidents: [] },
    { id: 'u-adm2', since: '2022-08-01', name: 'Jorge Cevallos', role: 'admin', email: 'jcevallos@usfq.edu.ec', wa: '', state: 'activo', stars: null, incidents: [] },
    // las 4 últimas cuentas se crearon hace pocos días y todavía no cambian la contraseña del correo de bienvenida
    ...generadas().map((u, i, a) => { const k = a.length - i; if (k > 4) return u; const enviada = Date.now() - (k * 2 - 1) * 864e5;
      return { ...u, since: new Date(enviada).toISOString().slice(0, 10), calificaciones: [], incidents: [], stars: 5, clave: { estado: 'pendiente', enviada } }; }),
  ];
}

// --- fechas relativas a hoy ---
const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function at(dayOffset, hhmm, base = new Date()) {
  const d = new Date(base); d.setDate(d.getDate() + dayOffset);
  const [h, m] = hhmm.split(':').map(Number); d.setHours(h, m, 0, 0); return d.getTime();
}
// Días hábiles de la bodega: de lunes a viernes, sin feriados nacionales (periodos.js)
export const esHabil = d => d.getDay() !== 0 && d.getDay() !== 6 && !feriado(d);
export function habilMas(base, n) { const d = new Date(base); d.setHours(12, 0, 0, 0); if (!n && !esHabil(d)) n = 1;
  let k = Math.abs(n); const paso = Math.sign(n) || 1; while (k > 0) { d.setDate(d.getDate() + paso); if (esHabil(d)) k--; } return d; }
// próximo día laborable a partir de hoy + n
export function workday(n, base = new Date()) {
  const d = new Date(base); let added = 0;
  while (added < n) { d.setDate(d.getDate() + 1); if (esHabil(d)) added++; }
  return Math.round((new Date(iso(d)) - new Date(iso(base))) / 864e5);
}

// El papel de cada artículo en las reservas de ejemplo. Con el catálogo del curso, catalogo.js elige artículos reales
// para cada papel; así las mismas historias (una vencida, una por revisar, una lista para retirar…) funcionan con
// cualquier catálogo.
export const DEMO_CAST = { cam: 'fx3', foto: 'r6', audio: 'h6', estab: 'ronin', multi: 'quest', cam2: 'bmpcc', mic: 'sm7',
  lote: 'tripode', lote2: 'hdmi', kit: 'kit-ent', tv: 'tv', lab: 'lab' };

export function seedReservations(prefix, items, cast = DEMO_CAST) {
  const U = (role, ...idx) => idx.map(i => items.find(x => x.id === cast[role]).units[i].code);
  const I = role => cast[role];
  const N = role => items.find(x => x.id === cast[role]).name;
  const now = Date.now();
  // El día de la demostración: hoy si es hábil y queda tarde por delante; si no, el siguiente día hábil. Todas las
  // fechas se cuentan en días hábiles desde ahí, así la historia es coherente a cualquier hora (nada retira un domingo ni
  // «sigue en curso» dos horas después de cerrar la bodega).
  const hoy = new Date(now), tempranoHoy = esHabil(hoy) && hoy.getHours() * 60 + hoy.getMinutes() < 14 * 60;
  const D = tempranoHoy ? hoy : habilMas(hoy, 1), esHoy = tempranoHoy;
  const A = (n, hhmm) => { const d = habilMas(D, n), [h, m] = hhmm.split(':').map(Number); d.setHours(h, m, 0, 0); return d.getTime(); };
  const mins = m => now + m * 60e3;
  const H = (t, text) => ({ t, text });
  let n = 2601;
  const code = () => `${prefix}-${n++}`;
  const venceMat = esHoy ? Math.min(mins(-35), A(0, '17:20')) : A(-1, '17:20');
  return [
    { id: 'r-mat', code: code(), userId: 'u-mat', state: 'vencida', created: A(-3, '11:02'), from: A(-1, '09:00'), to: venceMat,
      motivo: 'Reportaje para Periodismo Audiovisual', nota: '', approvedBy: 'Paula Andrade',
      lines: [{ itemId: I('foto'), qty: 1, units: U('foto', 1) }, { itemId: I('audio'), qty: 1, units: U('audio', 0) }], spaces: [],
      history: [H(A(-3, '11:02'), 'Enviada'), H(A(-3, '12:15'), 'Aprobada por Paula Andrade'), H(A(-1, '09:04'), `Retirada: ${[...U('foto', 1), ...U('audio', 0)].join(', ')}`), H(venceMat + 15 * 60e3, 'Vencida: pasaron los 15 minutos de margen')] },
    { id: 'r-val1', code: code(), userId: 'u-val', state: 'revision', created: mins(-25), from: A(0, '16:00'), to: A(1, '12:00'),
      motivo: 'Cortometraje de Cine II', nota: 'Retira mi compañera Sofía; yo firmo el comprobante.',
      lines: [{ itemId: I('cam'), qty: 1, units: [] }, { itemId: I('estab'), qty: 1, units: [] }, { itemId: I('lote'), qty: 2, units: [] }], spaces: [],
      history: [H(mins(-25), 'Enviada')] },
    { id: 'r-luc', code: code(), userId: 'u-luc', state: 'aprobada', created: A(-2, '08:40'), from: A(0, '15:30'), to: A(0, '17:20'),
      motivo: 'Clase de Dirección de Fotografía', nota: '', approvedBy: 'Jorge Cevallos',
      lines: [{ itemId: I('cam'), qty: 2, units: U('cam', 0, 2) }], spaces: [{ itemId: I('tv'), date: iso(new Date(A(0, '15:30'))), blocks: [7, 8], pcs: [] }],
      history: [H(A(-2, '08:40'), 'Enviada'), H(A(-2, '09:10'), 'Aprobada por Jorge Cevallos')] },
    { id: 'r-cam1', code: code(), userId: 'u-cam', state: 'curso', created: A(-2, '19:30'), from: A(-1, '10:00'), to: A(0, '17:00'),
      motivo: 'Instalación de realidad virtual para Arte Digital', nota: '', approvedBy: 'Paula Andrade',
      lines: [{ itemId: I('multi'), qty: 3, units: U('multi', 1, 4, 5) }, { itemId: I('lote2'), qty: 2, units: [] }], spaces: [],
      history: [H(A(-2, '19:30'), 'Enviada'), H(A(-1, '08:45'), 'Aprobada por Paula Andrade'), H(A(-1, '10:06'), `Retirada: ${U('multi', 1, 4, 5).join(', ')}`)] },
    { id: 'r-val2', code: code(), userId: 'u-val', state: 'aprobada', created: A(-1, '16:00'), from: A(1, '09:00'), to: A(2, '13:00'),
      motivo: 'Entrevistas para el documental de fin de semestre', nota: '', approvedBy: 'Paula Andrade',
      lines: [{ itemId: I('audio'), qty: 1, units: U('audio', 1) }, { itemId: I('kit'), qty: 1, units: U('kit', 0) }], spaces: [],
      history: [H(A(-1, '16:00'), 'Enviada'), H(A(-1, '16:40'), 'Aprobada por Paula Andrade')] },
    { id: 'r-and', code: code(), userId: 'u-and', state: 'revision', created: mins(-70), from: A(1, '10:30'), to: A(1, '12:30'),
      motivo: 'Taller de edición, Montaje I', nota: 'Seis estudiantes; necesitamos las computadoras con DaVinci.',
      lines: [], spaces: [{ itemId: I('lab'), date: iso(new Date(A(1, '10:30'))), blocks: [2, 3], pcs: ['PC-03', 'PC-04', 'PC-05', 'PC-06', 'PC-07', 'PC-08'] }],
      history: [H(mins(-70), 'Enviada')] },
    { id: 'r-cam2', code: code(), userId: 'u-cam', state: 'devuelta', created: A(-12, '10:00'), from: A(-9, '09:00'), to: A(-8, '16:00'),
      motivo: 'Práctica de Fotografía II', nota: '', approvedBy: 'Jorge Cevallos',
      lines: [{ itemId: I('foto'), qty: 1, units: U('foto', 0) }], spaces: [],
      history: [H(A(-12, '10:00'), 'Enviada'), H(A(-12, '11:00'), 'Aprobada'), H(A(-9, '09:03'), `Retirada: ${U('foto', 0)[0]}`), H(A(-8, '15:48'), 'Devuelta completa y a tiempo')] },
    { id: 'r-cam3', code: code(), userId: 'u-cam', state: 'rechazada', created: A(-6, '18:20'), from: A(-4, '09:00'), to: A(-2, '17:00'),
      motivo: 'Videoclip independiente', nota: '', rejectReason: `Las unidades de ${N('cam')} están comprometidas para los rodajes de Cine III esa semana. Te sugerimos ${N('cam2')} para esas fechas.`,
      lines: [{ itemId: I('cam'), qty: 2, units: [] }], spaces: [],
      history: [H(A(-6, '18:20'), 'Enviada'), H(A(-5, '08:50'), 'Rechazada por Jorge Cevallos')] },
    { id: 'r-die', code: code(), userId: 'u-die', state: 'noretiro', created: A(-22, '09:00'), from: A(-20, '10:00'), to: A(-19, '12:00'),
      motivo: 'Proyecto de Cine I', nota: '', approvedBy: 'Paula Andrade',
      lines: [{ itemId: I('estab'), qty: 1, units: U('estab', 1) }], spaces: [],
      history: [H(A(-22, '09:00'), 'Enviada'), H(A(-21, '09:00'), 'Aprobada'), H(A(-20, '10:30'), 'No retirada: las unidades se liberaron')] },
    { id: 'r-val3', code: code(), userId: 'u-val', state: 'cancelada', created: A(-8, '14:00'), from: A(-5, '09:00'), to: A(-5, '17:00'),
      motivo: 'Sesión de fotos de producto', nota: '',
      lines: [{ itemId: I('foto'), qty: 1, units: [] }], spaces: [],
      history: [H(A(-8, '14:00'), 'Enviada'), H(A(-7, '10:00'), 'Cancelada por Valentina Ruiz')] },
  ];
}
