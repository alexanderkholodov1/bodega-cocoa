// Sirve el prototipo en http://127.0.0.1:5190/ sin caché, para verlo en el navegador mientras se trabaja.
//   node scripts/servir.mjs            (o: npm run servir)
// El prototipo es HTML, CSS y JavaScript sin compilar: lo que está en prototipo/ es exactamente lo que se publica.
// /fotos-catalogo/ sirve las fotos del catálogo del curso desde su carpeta, fuera del repositorio (CATALOGO=<carpeta>;
// por omisión, ../Avance 3/catalogo_demo), mientras no estén en Firebase Storage.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { join, extname, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'prototipo');
const port = Number(process.env.PORT) || 5190;
// HOST=<ip de Tailscale> lo sirve solo en esa interfaz, para verlo desde otra máquina de la tailnet
const host = process.env.HOST || '127.0.0.1';
const fotos = join(process.env.CATALOGO || join(root, '..', '..', 'Avance 3', 'catalogo_demo'), 'fotos');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const base = p.startsWith('/fotos-catalogo/') ? fotos : root;
  const f = normalize(join(base, p.replace(/^\/fotos-catalogo\//, '/')));
  if (!f.startsWith(base) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end('No encontrado'); }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(f).pipe(res);
}).listen(port, host, () => console.log(`Prototipo en http://${host}:${port}/  (portal: /app.html)`));
