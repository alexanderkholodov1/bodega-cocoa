// Arma el programa de Google Apps Script a partir de las mismas fuentes que usa el portal:
//   prototipo/js/correos.js + prototipo/js/reloj.js + servidor/nucleo.js + servidor/apps-script/Codigo.gs.js
// y lo deja en servidor/apps-script/dist/Codigo.js (junto a appsscript.json) listo para `clasp push` o para pegar.
// Apps Script no tiene módulos: se quitan los `import` y las palabras `export`; el resto es el mismo código.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const fuentes = ['prototipo/js/correos.js', 'prototipo/js/reloj.js', 'servidor/nucleo.js', 'servidor/apps-script/Codigo.gs.js'];
const limpio = t => t.replace(/^import .*;?\s*$/gm, '').replace(/^export (async function|function|const|let|class)/gm, '$1');
const cuerpo = fuentes.map(f => `// ===== ${f} =====\n${limpio(readFileSync(join(raiz, f), 'utf8'))}`).join('\n\n');
// Apps Script (V8) no entiende la asignación lógica (||=, &&=, ??=) aunque Node sí: se rechaza aquí, antes de `clasp push`.
const raro = cuerpo.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /(\|\||&&|\?\?)=/.test(l));
if (raro.length) { console.error('Apps Script no acepta ||=, &&= ni ??=:\n' + raro.map(([n, l]) => `  línea ${n}: ${l.trim()}`).join('\n')); process.exit(65); }
const cab = '// GENERADO por scripts/construir-avisos.mjs: no se edita a mano. Fuente: prototipo/js/correos.js, prototipo/js/reloj.js, servidor/.\n';
const dist = join(raiz, 'servidor/apps-script/dist');
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, 'Codigo.js'), cab + cuerpo);
copyFileSync(join(raiz, 'servidor/apps-script/appsscript.json'), join(dist, 'appsscript.json'));
console.log(`servidor/apps-script/dist/Codigo.js: ${(cab + cuerpo).split('\n').length} líneas`);
