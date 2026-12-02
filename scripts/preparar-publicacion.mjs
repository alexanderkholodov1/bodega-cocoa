// Arma la carpeta que se publica en Firebase Hosting: .publicar/ = prototipo/ + las fotos del catálogo del curso.
//   node scripts/preparar-publicacion.mjs   (CATALOGO=<carpeta>; por omisión, ../Avance 3/catalogo_demo)
// Las fotos no están en el repositorio (vienen con el catálogo del curso) y, mientras no haya bucket de Storage, se
// publican junto al sitio en /fotos-catalogo/, la misma ruta que sirve npm run servir.
import { cpSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(repo, '.publicar');
const fotos = join(process.env.CATALOGO || join(repo, '..', 'Avance 3', 'catalogo_demo'), 'fotos');
rmSync(out, { recursive: true, force: true });
cpSync(join(repo, 'prototipo'), out, { recursive: true });
if (!existsSync(fotos)) { console.error(`No están las fotos del catálogo en ${fotos}`); process.exit(66); }
cpSync(fotos, join(out, 'fotos-catalogo'), { recursive: true });
console.log(`✓ .publicar/ listo: el prototipo y ${readdirSync(fotos).length} fotos del catálogo`);
