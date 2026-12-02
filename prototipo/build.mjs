// Arma los dos sitios del prototipo en dist/: cada uno con su index.html y una copia del núcleo compartido.
// Uso: node prototipo/build.mjs            (arma)
//      node prototipo/build.mjs --serve    (arma y sirve dist/ en http://127.0.0.1:5190/arcon/ y /cocoa/)
import { cpSync, rmSync, mkdirSync, readFileSync, readdirSync, statSync, existsSync, createReadStream } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, 'dist');
rmSync(dist, { recursive: true, force: true });

const SITES = { arcon: { escenas: true }, cocoa: { escenas: false } };
for (const [site, opt] of Object.entries(SITES)) {
  const out = join(dist, site);
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'comun'), out, { recursive: true });
  for (const f of ['index.html', 'app.html', 'marca.css', 'marca.js']) cpSync(join(here, site, f), join(out, f));
  if (existsSync(join(here, site, 'img'))) cpSync(join(here, site, 'img'), join(out, 'img'), { recursive: true });
  if (opt.escenas) cpSync(join(here, '..', 'docs', 'diseno', 'escenas'), join(out, 'escenas'), { recursive: true });
}

// El sitio de la identidad USFQ no lleva el nombre El Arcón en ningún texto visible ni en sus archivos.
const leaks = [];
const walk = d => readdirSync(d).forEach(f => { const p = join(d, f);
  if (statSync(p).isDirectory()) return walk(p);
  if (/\.(html|js|css)$/.test(f) && /Arc[oó]n|ARC-|arc-/i.test(readFileSync(p, 'utf8'))) leaks.push(p); });
walk(join(dist, 'cocoa'));
if (leaks.length) { console.error('El nombre El Arcón aparece en el sitio COCOA:\n' + leaks.join('\n')); process.exit(1); }
console.log('Listo: dist/arcon y dist/cocoa');

if (process.argv.includes('--serve')) {
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
  createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = join(dist, p);
    if (!f.startsWith(dist) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end('No encontrado'); }
    res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(f).pipe(res);
  }).listen(5190, '127.0.0.1', () => console.log('http://127.0.0.1:5190/arcon/  ·  http://127.0.0.1:5190/cocoa/'));
}
