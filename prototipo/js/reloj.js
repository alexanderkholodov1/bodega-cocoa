// Las reglas que dependen del reloj: 18 (una reserva en revisión que llega a su hora de retiro se cancela sola),
// 23 (no retirada a los 30 minutos), 25 (vencida pasada la tolerancia) y 28 (recordatorios). Son funciones puras: las
// usa el portal en la demo y las usará el servidor que las ejecute con el reloj de verdad (docs/activacion.md).
export const TOLERANCIA_DEVOLUCION = 15 * 60e3; // la bodega puede subirla hasta 30 minutos (regla 25)
export const ESPERA_RETIRO = 30 * 60e3;          // regla 23
const EC = -5 * 3600e3;                          // Ecuador no cambia de hora: UTC-5 todo el año
const dia = t => Math.floor((t + EC) / 864e5);

export function transiciones(reservas, ahora, { tolerancia = TOLERANCIA_DEVOLUCION } = {}) {
  const out = [];
  for (const r of reservas) {
    if (r.state === 'revision' && ahora >= r.from) out.push({ id: r.id, desde: r.state, a: 'cancelada', regla: 18, texto: 'Cancelada sola: nadie la respondió antes de la hora de retiro' });
    else if (r.state === 'aprobada' && ahora >= r.from + ESPERA_RETIRO) out.push({ id: r.id, desde: r.state, a: 'noretiro', regla: 23, texto: 'No retirada: pasaron 30 minutos de la hora de retiro y las unidades se liberaron', incidencia: { type: 'noretiro', delta: -0.5, nombre: 'No retirada' } });
    else if (r.state === 'curso' && ahora >= r.to + tolerancia) out.push({ id: r.id, desde: r.state, a: 'vencida', regla: 25, texto: `Vencida: pasó la tolerancia de ${Math.round(tolerancia / 60e3)} min`, incidencia: { type: 'vencida', delta: -0.5, nombre: 'Devolución vencida' }, bloquea: true });
  }
  return out;
}

// Regla 28: un recordatorio el día anterior al retiro (desde las 08:00) y otro 2 horas antes del fin del plazo.
export function recordatorios(reservas, ahora) {
  const out = [];
  for (const r of reservas) {
    if (r.state === 'aprobada' && !r.recRet && dia(r.from) - dia(ahora) === 1 && ((ahora + EC) % 864e5 + 864e5) % 864e5 >= 8 * 36e5) out.push({ id: r.id, tipo: 'recordatorioRetiro', marca: 'recRet' });
    if (r.state === 'curso' && !r.recDev && r.to > ahora && r.to - ahora <= 2 * 36e5) out.push({ id: r.id, tipo: 'recordatorioDevolucion', marca: 'recDev' });
  }
  return out;
}

// Regla 32: el puntaje baja con cada incidencia, entre 1 y 5, con un decimal
export const puntaje = (actual, delta) => Math.max(1, Math.min(5, Math.round((actual + delta) * 10) / 10));
