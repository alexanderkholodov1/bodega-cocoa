// La portada pública (index.html): solo presenta. Trae el menú ☰ con sus ajustes (base.js); no carga el catálogo ni
// las cuentas, así abre al instante.
import * as BA from './base.js';
import { PRODUCCION } from './firebase.js';

// En la producción no hay cuentas demo: lo que lleva a la demostración no se muestra
if (PRODUCCION) document.querySelectorAll('.solo-demo').forEach(el => el.remove());

BA.menuDe(() => ({ titulo: 'Bodega COCOA', nav: [{ t: 'Inicio', h: './', actual: true }, { t: 'Entrar', h: 'app.html' }] }));
