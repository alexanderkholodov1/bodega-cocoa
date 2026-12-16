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
