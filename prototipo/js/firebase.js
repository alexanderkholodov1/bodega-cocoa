// Firebase, iniciado una sola vez para todo el portal: el proyecto real bodega-cocoa o, con ?firebase=emulador, los
// emuladores locales (npm run emulador). La configuración web no es secreta: identifica el proyecto; lo protegen las
// reglas de firestore.rules.
const SDK = 'https://www.gstatic.com/firebasejs/11.0.2';
const PROYECTO = {
  apiKey: 'AIzaSyBiSuooIva6aHSailpqUrrTci9UzxAaeFQ', authDomain: 'bodega-cocoa.firebaseapp.com', projectId: 'bodega-cocoa',
  storageBucket: 'bodega-cocoa.firebasestorage.app', messagingSenderId: '350781881815', appId: '1:350781881815:web:65348be98f8b0c10f09f92',
};
const EMULADOR = { apiKey: 'demo-key', projectId: 'demo-bodega-cocoa', authDomain: 'demo-bodega-cocoa.firebaseapp.com' };
export const enEmulador = new URLSearchParams(location.search).get('firebase') === 'emulador'
  || sessionStorage.getItem('bodega-cocoa-firebase') === 'emulador';
if (enEmulador) sessionStorage.setItem('bodega-cocoa-firebase', 'emulador'); // sigue en el emulador al navegar
// La producción: el sitio oficial del proyecto (o ?modo=real en el equipo local). Los enlaces temporales son la demo.
export const PRODUCCION = /^bodega-cocoa\.(web\.app|firebaseapp\.com)$/.test(location.hostname)
  || new URLSearchParams(location.search).get('modo') === 'real';

let listo;
export function firebase() {
  listo ||= (async () => {
    const [app, fs, auth] = await Promise.all([import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-firestore.js`), import(`${SDK}/firebase-auth.js`)]);
    const a = app.initializeApp(enEmulador ? EMULADOR : PROYECTO);
    const db = fs.getFirestore(a), au = auth.getAuth(a);
    if (enEmulador) { fs.connectFirestoreEmulator(db, '127.0.0.1', 8080); auth.connectAuthEmulator(au, 'http://127.0.0.1:9099', { disableWarnings: true }); }
    au.languageCode = 'es';
    return { fs, auth, db, au, app };
  })();
  return listo;
}
