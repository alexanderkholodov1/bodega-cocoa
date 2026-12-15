// La portada pública (index.html): solo presenta. Trae el menú ☰ con sus ajustes (base.js) y los dibujos de lo que hay
// en la bodega (iconos.js); no carga el catálogo ni las cuentas, así abre al instante.
import * as BA from './base.js';
import { dibujo } from './iconos.js';

BA.menuDe(() => ({ titulo: 'Bodega COCOA', nav: [{ t: 'Inicio', h: './', actual: true }, { t: 'Funciones de la plataforma', h: 'funcionalidades.html' }, { t: 'Entrar', h: 'app.html' }] }));
document.querySelectorAll('[data-ico]').forEach(el => { el.innerHTML = dibujo(el.dataset.ico); });
const ic = document.querySelector('[data-iconos]');
if (ic) ic.innerHTML = ['camara', 'microfono', 'tripode', 'luz', 'visor', 'computadora', 'lente', 'mezcladora', 'estudio'].map(t => `<span>${dibujo(t)}</span>`).join('');
