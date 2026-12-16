// Redacta los correos del sistema (reglas 26 a 29). Es una función pura: el portal la usa para mostrar cada aviso en
// «Avisos» y el servidor que los envíe (docs/activacion.md). destino: 'usuario', 'admins' o 'ambos'.
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const SEMANA = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
// «lun 14 dic 09:00», siempre en hora de Ecuador, también cuando lo redacta un servidor en UTC
export function fecha(t) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Guayaquil', weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(t)).map(x => [x.type, x.value]));
  return `${DIAS[SEMANA[p.weekday]]} ${p.day} ${MESES[+p.month - 1]} ${p.hour}:${p.minute}`;
}
export const hora = t => fecha(t).slice(-5);
export function lista(r, nombre = id => id) {
  return [...r.lines.map(l => `${l.name || nombre(l.itemId)}${l.qty > 1 ? ` × ${l.qty}` : ''}`), ...r.spaces.map(s => s.name || nombre(s.itemId))].join(', ');
}
// base: la dirección del portal (https://…/app.html). Cada aviso lleva enlaces a la reserva para llegar con un clic: el de
// aprobar abre una página de confirmación, nunca aprueba por sí solo (los filtros de seguridad del correo abren los enlaces).
export function redactar(tipo, r, u, { nombre, cambios = [], faltantes = [], base = '' } = {}) {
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
      cuerpo: `Hola ${yo}: devuelves ${todo} hoy a las ${hora(r.to)}. Pasada la tolerancia de 15 minutos, la reserva se marca vencida y tu cuenta se bloquea.` };
    case 'faltante': return { tipo, destino: 'usuario', asunto: `Faltó algo al devolver ${r.code}`,
      cuerpo: `Hola ${yo}: al revisar lo que devolviste faltó:\n${faltantes.map(f => `· ${f}`).join('\n')}\nHabla con la bodega para resolverlo.` };
  }
  throw new Error(`Correo desconocido: ${tipo}`);
}

// Correos de la cuenta (no de una reserva): la bienvenida con el enlace para crear la contraseña. base: la dirección del
// portal. Lo redacta igual el portal (para verlo en «Avisos») y el servidor que lo envíe.
export function redactarCuenta(tipo, u, { base = '' } = {}) {
  const yo = (u?.name || 'Hola').split(' ')[0];
  switch (tipo) {
    case 'bienvenida': return { tipo, destino: 'usuario', asunto: 'Tu cuenta de la Bodega COCOA',
      cuerpo: `Hola ${yo}: la Bodega COCOA te creó una cuenta con este correo.\nCrea tu contraseña aquí: ${base}#/activar?correo=${encodeURIComponent(u.email)}\n\nDespués podrás reservar equipos y espacios. Si olvidas tu contraseña, en «Entrar» pulsa «¿Olvidaste tu contraseña?» y te llega un enlace para cambiarla.` };

    case 'clave': return { tipo, destino: 'usuario', asunto: 'Crea una contraseña nueva para la Bodega COCOA',
      cuerpo: `Hola ${yo}: pediste cambiar tu contraseña.\nCrea una nueva aquí: ${base}#/activar?correo=${encodeURIComponent(u.email)}\n\nSi no lo pediste tú, ignora este correo: tu contraseña sigue igual.` };
  }
  throw new Error(`Correo desconocido: ${tipo}`);
}
