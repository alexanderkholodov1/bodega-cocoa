// El autor de la plataforma: su contacto sale en el pie de la portada, en «Soporte técnico» y en la ventana de lo que
// viene. Un solo lugar para cambiarlo. Los QR de lo que viene (etiquetas, comprobante) llevan por ahora a su LinkedIn.
export const AUTOR = {
  nombre: 'Alexander Kholodov',
  correo: 'akholodov@estud.usfq.edu.ec',
  whatsapp: '', // con el código del país, por ejemplo '+593 99 000 0000'; vacío, no se muestra
  linkedin: 'https://www.linkedin.com/in/alexanderkholodov1',
  portafolio: 'https://alexanderkholodov.web.app',
  qr: 'img/qr-autor.svg',
};
const wa = n => `https://wa.me/${n.replace(/\D/g, '')}`;
// Los medios de contacto, en el orden en que conviene usarlos
export const contactos = () => [
  ['Correo', AUTOR.correo, `mailto:${AUTOR.correo}?subject=${encodeURIComponent('Plataforma de la Bodega COCOA')}`],
  ...(AUTOR.whatsapp ? [['WhatsApp', AUTOR.whatsapp, wa(AUTOR.whatsapp)]] : []),
  ['LinkedIn', 'alexanderkholodov1', AUTOR.linkedin],
  ['Portafolio', 'alexanderkholodov.web.app', AUTOR.portafolio],
].filter(([, v]) => v);
