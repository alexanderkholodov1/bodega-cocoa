// Todo lo que se descarga: CSV, Excel (.xlsx), PDF, calendario (.ics) e imagen (PNG o JPG) de una gráfica.
// Sin dependencias: el .xlsx es un zip sin comprimir con su XML, el PDF se escribe a mano con la fuente Helvetica que
// todo lector trae, y la imagen sale de la gráfica en SVG dibujada en un canvas. Cada función recibe datos ya
// listos (columnas y filas), así la misma exportación sirve para cualquier tabla.
const enc = new TextEncoder();
const txt = v => (v == null ? '' : String(v));
const sinHtml = s => txt(s).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

export function bajar(nombre, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
export const nombreSeguro = s => txt(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'datos';
export const fechaArchivo = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

// ---------- CSV ----------
export function csv(cols, filas, sep = ';') {
  const celda = v => { const s = txt(v); return /["\n\r;,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const out = [cols, ...filas].map(r => r.map(celda).join(sep)).join('\r\n');
  return new Blob(['\ufeff' + out], { type: 'text/csv;charset=utf-8' });
}

// ---------- XLSX ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
export function zip(archivos) { // [{ nombre, datos: Uint8Array }]: sin compresión, que Excel y todo lector aceptan
  const partes = [], central = []; let pos = 0;
  const u16 = n => [n & 255, (n >> 8) & 255], u32 = n => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
  for (const f of archivos) {
    const nom = enc.encode(f.nombre), crc = crc32(f.datos), n = f.datos.length;
    const cab = new Uint8Array([0x50, 0x4B, 3, 4, 20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0, ...u32(crc), ...u32(n), ...u32(n), ...u16(nom.length), 0, 0]);
    partes.push(cab, nom, f.datos);
    central.push(new Uint8Array([0x50, 0x4B, 1, 2, 20, 0, 20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0, ...u32(crc), ...u32(n), ...u32(n), ...u16(nom.length), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(pos)]), nom);
    pos += cab.length + nom.length + n;
  }
  const tam = central.reduce((a, b) => a + b.length, 0);
  const fin = new Uint8Array([0x50, 0x4B, 5, 6, 0, 0, 0, 0, ...u16(archivos.length), ...u16(archivos.length), ...u32(tam), ...u32(pos), 0, 0]);
  return new Blob([...partes, ...central, fin], { type: 'application/zip' });
}
const xml = s => txt(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const colLetra = i => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
export function xlsx(cols, filas, hoja = 'Datos') { return xlsxLibro([{ hoja, cols, filas }]); }
// Un libro con varias hojas: [{ hoja, cols, filas }] (el reporte completo de un periodo)
export function xlsxLibro(hojas) {
  const usados = new Set();
  const nombreDe = h => { let n = txt(h).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31).trim() || 'Datos', k = 2; while (usados.has(n.toLowerCase())) n = `${n.slice(0, 28)} ${k++}`; usados.add(n.toLowerCase()); return xml(n); };
  const cel = (v, i, j, estilo) => { const ref = colLetra(j) + (i + 1);
    if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${estilo ? ` s="${estilo}"` : ''}><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"${estilo ? ` s="${estilo}"` : ''}><is><t xml:space="preserve">${xml(v)}</t></is></c>`; };
  const hojaXml = ({ cols, filas }) => {
    const anchos = cols.map((c, i) => Math.max(8, Math.min(60, Math.max(txt(c).length, ...filas.slice(0, 500).map(r => txt(r[i]).length)) + 2)));
    const filasXml = [cols, ...filas].map((r, i) => `<row r="${i + 1}">${r.map((v, j) => cel(v, i, j, i === 0 ? 1 : 0)).join('')}</row>`).join('');
    const ult = colLetra(Math.max(0, cols.length - 1)) + (filas.length + 1);
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${ult}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${anchos.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${filasXml}</sheetData><autoFilter ref="A1:${ult}"/></worksheet>`; };
  const estilos = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><fonts count=\"2\"><font><sz val=\"11\"/><name val=\"Calibri\"/></font><font><b/><sz val=\"11\"/><color rgb=\"FFFFFFFF\"/><name val=\"Calibri\"/></font></fonts><fills count=\"3\"><fill><patternFill patternType=\"none\"/></fill><fill><patternFill patternType=\"gray125\"/></fill><fill><patternFill patternType=\"solid\"><fgColor rgb=\"FF000000\"/><bgColor indexed=\"64\"/></patternFill></fill></fills><borders count=\"1\"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs><cellXfs count=\"2\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/><xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\"/></cellXfs><cellStyles count=\"1\"><cellStyle name=\"Normal\" xfId=\"0\" builtinId=\"0\"/></cellStyles></styleSheet>";
  const e = s => enc.encode(s), nombres = hojas.map(h => nombreDe(h.hoja)), n = hojas.length;
  return zip([
    { nombre: '[Content_Types].xml', datos: e(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`) },
    { nombre: '_rels/.rels', datos: e('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>') },
    { nombre: 'xl/workbook.xml', datos: e(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${nombres.map((nm, i) => `<sheet name="${nm}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`) },
    { nombre: 'xl/_rels/workbook.xml.rels', datos: e(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${n + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`) },
    { nombre: 'xl/styles.xml', datos: e(estilos) },
    ...hojas.map((h, i) => ({ nombre: `xl/worksheets/sheet${i + 1}.xml`, datos: e(hojaXml(h)) })),
  ]);
}

// ---------- PDF ----------
// Helvetica: ancho de cada carácter en milésimas de em (para medir y cortar el texto)
const AH = { ' ': 278, '!': 278, '"': 355, '#': 556, $: 556, '%': 889, '&': 667, "'": 191, '(': 333, ')': 333, '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278, ':': 278, ';': 278, '<': 584, '=': 584, '>': 584, '?': 556, '@': 1015,
  A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611, '[': 278, '\\': 278, ']': 278, '^': 469, _: 556, '`': 333,
  a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278, u: 556, v: 500, w: 722, x: 500, y: 500, z: 500, '{': 334, '|': 260, '}': 334, '~': 584, '·': 278, '×': 584, '–': 556, '—': 1000, '…': 1000 };
const base = c => { const n = c.normalize('NFD')[0]; return n; };
export function ancho(s, pt, neg) { let w = 0; for (const c of txt(s)) w += AH[c] ?? AH[base(c)] ?? (c >= '0' && c <= '9' ? 556 : 556); return w * pt / 1000 * (neg ? 1.06 : 1); }
export function cortar(s, max, pt, neg) { s = txt(s).replace(/\s+/g, ' '); if (ancho(s, pt, neg) <= max) return s; while (s.length > 1 && ancho(s + '…', pt, neg) > max) s = s.slice(0, -1); return s.trimEnd() + '…'; }
const winansi = s => { let o = ''; for (const c of txt(s)) { const n = c.charCodeAt(0); o += n < 256 ? c : ({ '–': '\x96', '—': '\x97', '…': '\x85', '’': '\x92', '‘': '\x91', '“': '\x93', '”': '\x94', '•': '\x95', '€': '\x80' }[c] || '?'); } return o.replace(/[\\()]/g, m => '\\' + m); };
const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => (v / 255).toFixed(3)).join(' '); };

// Un documento PDF: pagina() devuelve un lienzo con texto(), linea() y caja(); en mm, con el origen arriba a la izquierda
export function pdfDoc({ ancho: W = 297, alto: H = 210, titulo = '' } = {}) {
  const mm = v => v * 72 / 25.4, paginas = [];
  return {
    W, H,
    pagina() {
      const ops = [];
      const p = {
        W, H,
        texto(x, y, s, { size = 9, neg = false, color = '#000000', alinear = 'l', max } = {}) {
          s = max ? cortar(s, max / 25.4 * 72, size, neg) : txt(s); const w = ancho(s, size, neg) * 25.4 / 72;
          const px = alinear === 'r' ? x - w : alinear === 'c' ? x - w / 2 : x;
          ops.push(`BT /${neg ? 'F2' : 'F1'} ${size} Tf ${hex(color)} rg ${mm(px).toFixed(2)} ${mm(H - y).toFixed(2)} Td (${winansi(s)}) Tj ET`);
        },
        linea(x1, y1, x2, y2, { color = '#000000', grosor = .3, guion } = {}) { ops.push(`${guion ? '[3 2] 0 d' : '[] 0 d'} ${hex(color)} RG ${grosor} w ${mm(x1).toFixed(2)} ${mm(H - y1).toFixed(2)} m ${mm(x2).toFixed(2)} ${mm(H - y2).toFixed(2)} l S`); },
        caja(x, y, w, h, { relleno, borde, grosor = .3 } = {}) { ops.push(`${relleno ? hex(relleno) + ' rg ' : ''}${borde ? hex(borde) + ' RG ' + grosor + ' w ' : ''}${mm(x).toFixed(2)} ${mm(H - y - h).toFixed(2)} ${mm(w).toFixed(2)} ${mm(h).toFixed(2)} re ${relleno && borde ? 'B' : relleno ? 'f' : 'S'}`); },
      };
      paginas.push(ops); return p;
    },
    blob() {
      const objs = [], add = s => objs.push(s) && objs.length;
      add('<< /Type /Catalog /Pages 2 0 R >>'); add(''); // 2 se completa abajo
      add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      const ids = [];
      for (const ops of paginas) { const cuerpo = ops.join('\n'); const c = add(`<< /Length ${cuerpo.length} >>\nstream\n${cuerpo}\nendstream`); ids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${mm(W).toFixed(2)} ${mm(H).toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${c} 0 R >>`)); }
      objs[1] = `<< /Type /Pages /Kids [${ids.map(i => i + ' 0 R').join(' ')}] /Count ${ids.length} >>`;
      const info = add(`<< /Title (${winansi(titulo)}) /Producer (Bodega COCOA) >>`);
      let out = '%PDF-1.4\n', pos = [];
      objs.forEach((o, i) => { pos.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
      const x = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${x}\n%%EOF`;
      return new Blob([Uint8Array.from(out, c => c.charCodeAt(0) & 255)], { type: 'application/pdf' });
    },
  };
}

// Una tabla en PDF: horizontal, con el encabezado repetido en cada hoja y el pie con la fecha y la página
export function pdfTabla(cols, filas, { titulo = 'Bodega COCOA', subtitulo = '', pie = '' } = {}) {
  const d = pdfDoc({ titulo }); dibujarTabla(d, cols, filas, { titulo, subtitulo, pie }); return d.blob();
}
// Varias tablas en un solo PDF, cada una desde una hoja nueva: [{ titulo, cols, filas }] (el reporte completo)
export function pdfLibro(secciones, { titulo = 'Bodega COCOA', subtitulo = '' } = {}) {
  const d = pdfDoc({ titulo }); for (const s of secciones) dibujarTabla(d, s.cols, s.filas, { titulo: s.titulo, subtitulo, vacio: s.vacio }); return d.blob();
}
function dibujarTabla(d, cols, filas, { titulo = 'Bodega COCOA', subtitulo = '', pie = '', vacio = 'Sin datos.' } = {}) {
  const W = d.W, H = d.H, mx = 10, top = 28, fila = 6.4, util = W - mx * 2;
  const lens = cols.map((c, i) => Math.max(ancho(c, 8, true), ...filas.slice(0, 300).map(r => ancho(cortar(r[i], 90 * 72 / 25.4, 8), 8)))) , tot = lens.reduce((a, b) => a + b, 0);
  const min = 14, w = lens.map(l => Math.max(min, l / tot * util)), esc = util / w.reduce((a, b) => a + b, 0), ws = w.map(v => v * esc);
  const porHoja = Math.floor((H - top - 14) / fila) - 1, hojas = Math.max(1, Math.ceil(filas.length / porHoja));
  for (let h = 0; h < hojas; h++) {
    const p = d.pagina();
    p.caja(0, 0, W, 4, { relleno: '#E11B22' });
    p.texto(mx, 14, titulo, { size: 16, neg: true }); if (subtitulo) p.texto(mx, 20, subtitulo, { size: 9, color: '#4F555B' });
    p.texto(W - mx, 14, 'USFQ · Bodega COCOA', { size: 9, neg: true, alinear: 'r' });
    let y = top; p.caja(mx, y - 4.6, util, fila, { relleno: '#000000' }); let x = mx;
    cols.forEach((c, i) => { p.texto(x + 1.5, y, c, { size: 8, neg: true, color: '#FFFFFF', max: ws[i] - 3 }); x += ws[i]; });
    if (!filas.length) p.texto(mx + 1.5, y + fila, vacio, { size: 8, color: '#4F555B' });
    filas.slice(h * porHoja, (h + 1) * porHoja).forEach((r, k) => { y += fila; if (k % 2) p.caja(mx, y - 4.6, util, fila, { relleno: '#F0F0F0' }); x = mx;
      r.forEach((v, i) => { const num = typeof v === 'number'; p.texto(num ? x + ws[i] - 1.5 : x + 1.5, y, txt(v), { size: 8, max: ws[i] - 3, alinear: num ? 'r' : 'l' }); x += ws[i]; }); });
    p.linea(mx, H - 10, W - mx, H - 10, { color: '#A9ADB1' });
    p.texto(mx, H - 6, pie || `Exportado el ${fechaArchivo()} · ${filas.length} ${filas.length === 1 ? 'fila' : 'filas'}`, { size: 7.5, color: '#4F555B' });
    p.texto(W - mx, H - 6, `Hoja ${h + 1} de ${hojas}`, { size: 7.5, color: '#4F555B', alinear: 'r' });
  }
}

// ---------- calendario (.ics) ----------
export function ics(eventos, nombre = 'Bodega COCOA') {
  const f = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}00Z`; };
  const e = s => txt(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const cuerpo = eventos.map(v => ['BEGIN:VEVENT', `UID:${e(v.id)}@bodega-cocoa`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(v.desde)}`, `DTEND:${f(v.hasta || v.desde + 30 * 60e3)}`, `SUMMARY:${e(v.titulo)}`, v.detalle ? `DESCRIPTION:${e(v.detalle)}` : '', v.lugar ? `LOCATION:${e(v.lugar)}` : '', 'END:VEVENT'].filter(Boolean).join('\r\n')).join('\r\n');
  return new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Bodega COCOA//ES\r\nX-WR-CALNAME:${e(nombre)}\r\nX-WR-TIMEZONE:America/Guayaquil\r\n${cuerpo}\r\nEND:VCALENDAR\r\n`], { type: 'text/calendar;charset=utf-8' });
}

// ---------- imagen de una gráfica (SVG → PNG o JPG) ----------
// La gráfica como archivo SVG: los colores del tema se escriben con su valor y el título va encima
export function svgArchivo(svg, { titulo = '' } = {}) {
  const raiz = getComputedStyle(document.documentElement), sol = s => s.replace(/var\((--[\w-]+)\)/g, (_, n) => raiz.getPropertyValue(n).trim() || '#000');
  const w = svg.viewBox.baseVal?.width || svg.clientWidth || 600, h = svg.viewBox.baseVal?.height || svg.clientHeight || 300, cab = titulo ? 30 : 0;
  const copia = svg.cloneNode(true); copia.querySelectorAll('*').forEach(n => { for (const a of [...n.attributes]) if (a.value.includes('var(')) n.setAttribute(a.name, sol(a.value)); });
  copia.querySelectorAll('a').forEach(a => a.replaceWith(...a.childNodes));
  const cuerpo = new XMLSerializer().serializeToString(copia).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const out = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w + 32}" height="${h + 32 + cab}" viewBox="0 0 ${w + 32} ${h + 32 + cab}"><rect width="100%" height="100%" fill="#FFFFFF"/>${titulo ? `<text x="16" y="24" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="700">${esc(titulo)}</text>` : ''}<g transform="translate(16 ${16 + cab})">${sol(cuerpo)}</g></svg>`;
  return new Blob([out], { type: 'image/svg+xml;charset=utf-8' });
}
export async function imagen(svg, { mime = 'image/png', titulo = '', escala = 2 } = {}) {
  const raiz = getComputedStyle(document.documentElement), sol = s => s.replace(/var\((--[\w-]+)\)/g, (_, n) => raiz.getPropertyValue(n).trim() || '#000');
  const w = svg.viewBox.baseVal?.width || svg.clientWidth || 600, h = svg.viewBox.baseVal?.height || svg.clientHeight || 300, cab = titulo ? 34 : 0;
  const copia = svg.cloneNode(true); copia.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copia.setAttribute('width', w); copia.setAttribute('height', h);
  copia.querySelectorAll('*').forEach(n => { for (const a of [...n.attributes]) if (a.value.includes('var(')) n.setAttribute(a.name, sol(a.value)); });
  const url = URL.createObjectURL(new Blob([sol(new XMLSerializer().serializeToString(copia))], { type: 'image/svg+xml;charset=utf-8' }));
  const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
  const c = document.createElement('canvas'); c.width = (w + 32) * escala; c.height = (h + 32 + cab) * escala;
  const g = c.getContext('2d'); g.scale(escala, escala); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w + 32, h + 32 + cab);
  if (titulo) { g.fillStyle = '#000000'; g.font = '700 15px Helvetica, Arial, sans-serif'; g.fillText(titulo, 16, 26); }
  g.drawImage(im, 16, 16 + cab, w, h); URL.revokeObjectURL(url);
  return new Promise(ok => c.toBlob(ok, mime, .92));
}
export { sinHtml };
