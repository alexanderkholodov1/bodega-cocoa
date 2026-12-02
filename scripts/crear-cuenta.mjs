// Da de alta una cuenta (por ejemplo, la primera de la bodega, que luego da de alta a las demás desde el portal).
//   npm run crear-cuenta -- <correo> "<nombre>" <estudiante|profesor|admin> --llave "<llave .json>"   (o --emulador)
// La persona la activa en el portal con «Primera vez: activar mi cuenta». Los correos nunca se escriben en el repositorio.
import { conectar, opciones, fields } from './admin-firestore.mjs';

const o = opciones(process.argv.slice(2));
const [email, name, role] = o.libres;
if (!email || !name || !['estudiante', 'profesor', 'admin'].includes(role) || (!o.llave && !o.emulador)) {
  console.error('Uso: npm run crear-cuenta -- <correo> "<nombre>" <estudiante|profesor|admin> --llave "<llave .json>"   (o --emulador)');
  process.exit(64);
}
const id = email.trim().toLowerCase();
if (!/@(estud\.)?usfq\.edu\.ec$/.test(id)) { console.error('Usa un correo institucional de la USFQ.'); process.exit(65); }
const fs = await conectar(o);
await fs.commit([{ update: { name: fs.docName('cuentas', id), fields: fields({ email: id, name, role, state: 'activo', wa: '', stars: 5, incidents: [], created: Date.now() }) } }]);
console.log(`✓ Cuenta creada en ${fs.PROJECT}: ${name} (${role}). Ahora actívala en el portal con «Primera vez: activar mi cuenta».`);
