// El historial sintético de la demostración: reservas ya cerradas de los dos semestres anteriores y del actual, para que
// los reportes, el calendario del periodo y los puntajes tengan con qué trabajar. Es siempre el mismo (semilla fija) y
// usa el catálogo real de la bodega y las cuentas de la demostración. Nada de esto existe con cuentas reales.
import { esHabil, habilMas } from './data.js';
const azar = semilla => () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296; };
const MOTIVOS = ['Cortometraje de Cine I', 'Reportaje para Periodismo Audiovisual', 'Podcast de la clase de Radio', 'Sesión de fotos de Fotografía II', 'Documental de fin de semestre', 'Práctica de Iluminación', 'Entrevista para Taller de Noticias', 'Videoclip de Producción Musical', 'Proyecto de Realidad Virtual', ''];

// Una devolución tardía después del cierre se recibe al abrir el siguiente día hábil
const dentroDeHorario = t => { const x = new Date(t), m = x.getHours() * 60 + x.getMinutes(); if (esHabil(x) && m >= 510 && m <= 1040) return t;
  const d = m > 1040 || !esHabil(x) ? habilMas(x, 1) : x; const y = new Date(d); y.setHours(8, 30 + (m % 50), 0, 0); return y.getTime(); };
export function historial({ prefix, items, users, ahora = Date.now() }) {
  const r = azar(20261215), pick = xs => xs[Math.floor(r() * xs.length)];
  const conUnidades = items.filter(i => i.units?.length && i.type !== 'espacio' && !i.hidden);
  const populares = conUnidades.filter((_, i) => i % 7 === 0).slice(0, 40); // unos pocos equipos salen mucho más: se ve la rotación
  const gente = users.filter(u => u.role !== 'admin'), frecuentes = gente.slice(0, 8);
  const out = [], hoy = new Date(ahora); hoy.setHours(0, 0, 0, 0);
  for (let k = 0; k < 220; k++) {
    // retiro y devolución en días hábiles, dentro del horario de la bodega (08:30 a 17:20)
    const d = habilMas(new Date(hoy.getTime() - (3 + Math.floor(r() * 300)) * 864e5), 0), en = (dia, min) => { const x = new Date(dia); x.setHours(0, min, 0, 0); return x.getTime(); };
    const from = en(d, 540 + Math.floor(r() * 12) * 30), to = en(habilMas(d, 1 + Math.floor(r() * 3)), 600 + Math.floor(r() * 12) * 30);
    if (to > ahora - 864e5) continue;
    const u = r() < 0.45 ? pick(frecuentes) : pick(gente), n = 1 + Math.floor(r() * 3), lines = [];
    if (u.since && new Date(`${u.since}T00:00`).getTime() > from - 864e5) continue; // nadie reserva antes de tener su cuenta
    for (let j = 0; j < n; j++) { const it = r() < 0.6 ? pick(populares) : pick(conUnidades); if (!it || lines.some(l => l.itemId === it.id)) continue; lines.push({ itemId: it.id, qty: 1, units: [pick(it.units).code] }); }
    if (!lines.length) continue;
    const x = r(), state = x < 0.9 ? 'devuelta' : x < 0.95 ? 'noretiro' : x < 0.98 ? 'cancelada' : 'rechazada';
    const y = r(), tarde = y < 0.8 ? -Math.floor(r() * 40) : y < 0.95 ? 20 + Math.floor(r() * 160) : (1 + Math.floor(r() * 3)) * 1440;
    const danadas = state === 'devuelta' && r() < 0.05 ? [lines[0].units[0]] : [];
    out.push({ id: `h-${k}`, code: `${prefix}-${1900 + k}`, userId: u.id, state, created: from - (1 + Math.floor(r() * 5)) * 864e5, from, to, motivo: pick(MOTIVOS), nota: '', lines, spaces: [],
      ...(state === 'devuelta' ? { devueltaEn: dentroDeHorario(to + tarde * 60e3), danadas, danos: Object.fromEntries(danadas.map((c, i) => [c, (k + i) % 3 ? 'danada' : 'mant'])), devueltas: lines.flatMap(l => l.units) } : {}), approvedBy: state === 'rechazada' ? '' : 'Paula Andrade',
      ...(state === 'rechazada' ? { rejectReason: 'No hay unidades para esas fechas' } : {}), history: [{ t: from - 864e5, text: 'Enviada' }, ...(state === 'rechazada' ? [{ t: from - 36e5 * 20, text: 'Rechazada por Paula Andrade' }] : state === 'cancelada' ? [{ t: from - 36e5 * 20, text: 'Cancelada por la persona' }] : [{ t: from - 36e5 * 20, text: 'Aprobada por Paula Andrade' }]),
        ...(state === 'devuelta' ? [{ t: from + 5 * 60e3, text: `Retirada: ${lines.flatMap(l => l.units).join(', ')}` }, { t: dentroDeHorario(to + tarde * 60e3), text: tarde > 15 ? 'Devuelta con retraso' : 'Devuelta completa y a tiempo' }] : state === 'noretiro' ? [{ t: from + 30 * 60e3, text: 'No retirada: las unidades se liberaron' }] : [])] });
  }
  return out;
}
