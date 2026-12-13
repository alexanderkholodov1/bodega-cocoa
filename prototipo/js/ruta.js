// Las rutas del portal viven en la dirección (#/inventario?estado=mant&orden=-nombre). Así cada pantalla, cada filtro y cada
// orden se puede enlazar, copiar, mandar en un correo o volver con «atrás», y las exportaciones saben qué se está viendo.
export const parse = (h = location.hash) => {
  const s = h.replace(/^#\/?/, ''), i = s.indexOf('?'), path = i < 0 ? s : s.slice(0, i);
  const [page = '', ...resto] = path.split('/').filter(Boolean);
  return { page, id: resto.length ? decodeURIComponent(resto.join('/')) : null, q: new URLSearchParams(i < 0 ? '' : s.slice(i + 1)) };
};
// href('inventario', null, { estado: 'mant' }) → '#/inventario?estado=mant'; lo vacío no se escribe
export const href = (page, id, params) => {
  const q = new URLSearchParams(); for (const [k, v] of Object.entries(params || {})) if (v !== '' && v != null && !(Array.isArray(v) && !v.length)) q.set(k, [].concat(v).join(','));
  const s = q.toString();
  return `#/${page}${id ? '/' + encodeURIComponent(id) : ''}${s ? '?' + s : ''}`;
};
export let R = parse();
export const sync = () => (R = parse());
// Cambia solo la parte de la consulta de la ruta actual. reemplazar: no deja una entrada más en el historial (al escribir en un buscador)
export function poner(cambios, { reemplazar = false } = {}) {
  const q = new URLSearchParams(R.q);
  for (const [k, v] of Object.entries(cambios)) { const s = [].concat(v ?? '').join(','); if (s === '' || v == null) q.delete(k); else q.set(k, s); }
  const h = href(R.page, R.id, Object.fromEntries(q));
  if (reemplazar) { history.replaceState(null, '', location.pathname + location.search + h); sync(); return false; }
  location.hash = h; return true;
}
export const ir = h => { location.hash = h; };
