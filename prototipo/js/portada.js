// La portada pública (index.html): solo presenta. Trae el menú ☰ con sus ajustes (base.js); no carga el catálogo ni
// las cuentas, así abre al instante.
import * as BA from './base.js';

BA.menuDe(() => ({ titulo: 'Bodega COCOA', nav: [{ t: 'Inicio', h: './', actual: true }, { t: 'Entrar', h: 'app.html' }] }));
