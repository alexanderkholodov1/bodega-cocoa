// El buscador común: para elegir de una lista larga (artículos, unidades, cuentas, el contenido de un kit) se escribe y
// se elige, nunca un desplegable de cientos de filas. Filtra en el navegador sin volver a dibujar la página (no pierde el
// foco), se usa con el teclado (↑ ↓ Enter Esc) y avisa lo elegido con el evento «bc-elegir» { nombre, valor }.
// No sabe nada de reservas: quien lo usa le pasa las opciones y escucha el evento.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
let n = 0;

// opciones: [{ v: valor, t: texto, d: detalle opcional, off: true si no se puede elegir (con su razón en d) }]
export function buscador({ nombre, opciones, etiqueta = 'Buscar', placeholder = 'Escribe para buscar…', max = 8, vacio = 'Nada coincide con lo que escribiste.' }) {
  const id = `busca-${nombre}-${++n}`;
  return `<div class="busca" data-buscador="${esc(nombre)}" data-max="${max}">
    <label for="${id}">${etiqueta}</label>
    <input id="${id}" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-l" autocomplete="off" placeholder="${esc(placeholder)}">
    <ul class="busca-l" id="${id}-l" role="listbox" hidden>${opciones.map((o, i) => `<li role="option" id="${id}-${i}" data-v="${esc(o.v)}" data-k="${esc(norm(`${o.t} ${o.d || ''} ${o.v}`))}" ${o.off ? 'aria-disabled="true"' : ''} hidden><b>${esc(o.t)}</b>${o.d ? `<small>${esc(o.d)}</small>` : ''}</li>`).join('')}
      <li class="busca-vacio" hidden>${esc(vacio)}</li></ul>
    <p class="busca-n small" aria-live="polite"></p></div>`;
}

function filtrar(caja) {
  const inp = caja.querySelector('input'), lista = caja.querySelector('.busca-l'), q = norm(inp.value.trim()), max = +caja.dataset.max || 8;
  const ops = [...lista.querySelectorAll('[role=option]')];
  let vistos = 0, total = 0;
  for (const li of ops) { const ok = q && q.split(/\s+/).every(p => li.dataset.k.includes(p)); if (ok) total++; li.hidden = !ok || vistos >= max; if (ok && vistos < max) vistos++; li.classList.remove('activo'); }
  lista.querySelector('.busca-vacio').hidden = !q || total > 0;
  lista.hidden = !q; inp.setAttribute('aria-expanded', String(!!q)); inp.removeAttribute('aria-activedescendant');
  caja.querySelector('.busca-n').textContent = q && total > max ? `${total} coinciden; se muestran ${max}. Escribe más para afinar.` : '';
}
function mover(caja, paso) {
  const vis = [...caja.querySelectorAll('[role=option]:not([hidden])')]; if (!vis.length) return;
  const i = vis.findIndex(li => li.classList.contains('activo')); vis.forEach(li => li.classList.remove('activo'));
  const li = vis[(i + paso + vis.length) % vis.length]; li.classList.add('activo'); li.scrollIntoView({ block: 'nearest' });
  caja.querySelector('input').setAttribute('aria-activedescendant', li.id);
}
function elegir(caja, li) {
  if (!li || li.getAttribute('aria-disabled') === 'true') return;
  const inp = caja.querySelector('input'); inp.value = ''; filtrar(caja);
  document.dispatchEvent(new CustomEvent('bc-elegir', { detail: { nombre: caja.dataset.buscador, valor: li.dataset.v } }));
}

document.addEventListener('input', e => { const c = e.target.closest?.('.busca'); if (c && e.target.matches('input')) filtrar(c); });
document.addEventListener('keydown', e => {
  const c = e.target.closest?.('.busca'); if (!c || !e.target.matches('input')) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mover(c, e.key === 'ArrowDown' ? 1 : -1); }
  else if (e.key === 'Enter') { e.preventDefault(); elegir(c, c.querySelector('.activo') || c.querySelector('[role=option]:not([hidden]):not([aria-disabled=true])')); }
  else if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.stopPropagation(); e.target.value = ''; filtrar(c); }
});
document.addEventListener('mousedown', e => { const li = e.target.closest?.('.busca [role=option]'); if (li) { e.preventDefault(); elegir(li.closest('.busca'), li); } });
document.addEventListener('focusout', e => { const c = e.target.closest?.('.busca'); if (c && !c.contains(e.relatedTarget)) setTimeout(() => { if (!c.contains(document.activeElement)) { c.querySelector('.busca-l').hidden = true; c.querySelector('input')?.setAttribute('aria-expanded', 'false'); } }, 0); });
document.addEventListener('focusin', e => { const c = e.target.closest?.('.busca'); if (c && e.target.matches('input') && e.target.value) filtrar(c); });
