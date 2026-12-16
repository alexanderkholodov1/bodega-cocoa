// Comprueba el repositorio antes de cada push:  node scripts/verificar.mjs  (o: npm run verificar)
//  1. el JavaScript del prototipo se puede leer (sintaxis);
//  2. cada archivo local que enlazan las páginas existe;
//  3. no queda el nombre de la identidad descartada en el prototipo ni en los documentos;
//  4. ningún archivo con credenciales entra al repositorio;
//  5. ningún archivo del catálogo del curso (datos reales de la bodega) entra al repositorio.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fails = [];
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? (f === 'node_modules' || f === '.git' || f === '.emulador' || f === '.publicar' || f === '.firebase' ? [] : walk(p)) : [p]; });
const files = walk(root);
const rel = p => relative(root, p).replaceAll('\\', '/');

// 1. sintaxis
for (const f of files.filter(f => /prototipo[\\/]js[\\/].*\.js$/.test(f))) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { fails.push(`${rel(f)}: error de sintaxis\n${String(e.stderr).trim()}`); }
}

// 2. enlaces locales de las páginas (src y href que no son externos ni anclas)
for (const f of files.filter(f => f.endsWith('.html'))) {
  const html = readFileSync(f, 'utf8');
  for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (/^(https?:|data:|mailto:|#|\$\{)/.test(url) || url.includes('${')) continue;
    const target = join(dirname(f), url.split(/[?#]/)[0]);
    if (url.endsWith('/') ? !existsSync(join(target, 'index.html')) : !existsSync(target)) fails.push(`${rel(f)}: enlace roto a ${url}`);
  }
}

// 3. la identidad descartada no vuelve a lo que se ve ni a las reglas de diseño (el PRD y las visitas la nombran como historia)
const visible = /^(prototipo\/|docs\/diseno\/|DESIGN\.md$|README\.md$|AGENTS\.md$)/;
for (const f of files.filter(f => /\.(html|js|css|md)$/.test(f) && visible.test(rel(f)))) {
  if (/Arc[oó]n\b|En registro/.test(readFileSync(f, 'utf8'))) fails.push(`${rel(f)}: menciona la identidad descartada`);
}

// 5. el catálogo del curso (datos reales de la bodega) nunca entra: ni sus tablas, ni su SQL, ni sus fotos numeradas
for (const f of files) {
  const r = rel(f);
  if (r.startsWith('.emulador/')) continue;
  if (/(^|\/)(assets|stock_items|kits|kit_items|products|product_images|categories)\.csv$|\.sql$|catalogo_demo/i.test(r)
      || /(^|\/)fotos\/\d+\.(jpe?g|png)$/i.test(r)) fails.push(`${r}: parece parte del catálogo del curso, que no entra al repositorio`);
}

// 4. credenciales
for (const f of files) {
  if (/firebase-adminsdk|serviceAccount|\.env$|credentials\.json$/i.test(rel(f))) fails.push(`${rel(f)}: parece un archivo de credenciales`);
}

// 6. criterios y trabajo: un archivo cada uno, sin número, con su estado en el encabezado (varias sesiones a la vez no chocan)
const piezas = { 'docs/experiencia/': ['vigente', 'retirado'], 'docs/trabajo/': ['pendiente', 'en curso', 'hecha', 'descartada'] };
for (const f of files) {
  const r = rel(f), dir = Object.keys(piezas).find(d => r.startsWith(d));
  if (!dir || !r.endsWith('.md') || r.endsWith('README.md')) continue;
  if (/^\d/.test(r.slice(dir.length))) fails.push(`${r}: el nombre dice qué es, sin número (dos sesiones tomarían el mismo)`);
  const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(f, 'utf8'));
  const estado = head && /^estado:\s*(.+?)\s*$/m.exec(head[1]);
  if (!estado || !piezas[dir].includes(estado[1])) fails.push(`${r}: falta «estado:» (${piezas[dir].join(', ')}) en el encabezado`);
  if (!head || !/^origen:/m.test(head[1])) fails.push(`${r}: falta «origen:» en el encabezado`);
}

if (fails.length) { console.error(`✗ ${fails.length} problema(s):\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log(`✓ Todo en orden: ${files.length} archivos revisados.`);
