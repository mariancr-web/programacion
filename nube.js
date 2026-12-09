/* Guardado en Firebase (proyecto «recursos-para-clases», Realtime Database en la UE).
   Nodo: programaciones/{uid}/{materia} = { uds, cortes, t } (t = hora del último cambio, en ms).
   Solo la dueña (auth.uid === uid) puede leer y escribir: ver firebase-reglas-programaciones.json.
   Los criterios, saberes y competencias NO se guardan aquí: vienen de la normativa (datos.json). */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut, onAuthStateChanged, connectAuthEmulator } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getDatabase, ref, get, set, onValue, connectDatabaseEmulator } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';

const firebaseConfig = {
  apiKey: 'AIzaSyCAZ5zeEQrRMRa-ATz3EZtt_AKbZ0HpSjk',
  authDomain: 'recursos-para-clases.firebaseapp.com',
  databaseURL: 'https://recursos-para-clases-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'recursos-para-clases',
  appId: '1:228868139413:web:64ad459a100a3f259f6e9c'
};
const EMU = new URLSearchParams(location.search).has('emu');   // solo para pruebas en local
const app = initializeApp(EMU ? { ...firebaseConfig, databaseURL: 'http://127.0.0.1:9000?ns=recursos-para-clases-default-rtdb' } : firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
if (EMU) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectDatabaseEmulator(db, '127.0.0.1', 9000); }

let quitar = null;
const nodo = (uid, m) => ref(db, `programaciones/${uid}` + (m ? '/' + m : ''));

window.Nube = {
  async entrar() {
    if (EMU) return (await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: 'prueba', email: 'prueba@ejemplo.com', email_verified: true, name: 'Prueba' })))).user;
    const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    return (await signInWithPopup(auth, p)).user;
  },
  salir: () => signOut(auth),
  alCambiarUsuario: fn => onAuthStateChanged(auth, fn),
  async leerTodo(uid) { const s = await get(nodo(uid)); return s.val() || {}; },
  guardar: (uid, m, datos) => set(nodo(uid, m), datos),
  escuchar(uid, fn) { if (quitar) quitar(); quitar = onValue(nodo(uid), s => fn(s.val() || {})); },
  dejar() { if (quitar) quitar(); quitar = null; },
  conexion(fn) { onValue(ref(db, '.info/connected'), s => fn(!!s.val())); },
  mensaje(e) {
    const c = (e && (e.code || e.message)) || String(e);
    if (/PERMISSION_DENIED|permission/i.test(c)) return 'Firebase no deja guardar: falta publicar la regla de las programaciones.';
    if (/popup-closed|cancelled-popup/i.test(c)) return 'Se ha cerrado la ventana de Google antes de terminar.';
    if (/popup-blocked/i.test(c)) return 'El navegador ha bloqueado la ventana de Google: permite las ventanas emergentes para esta web.';
    if (/unauthorized-domain/i.test(c)) return 'Esta web aún no está autorizada en Firebase (Authentication → Dominios autorizados).';
    if (/network/i.test(c)) return 'No hay conexión. Lo guardo en este navegador y lo subo al volver.';
    return 'Algo ha fallado: ' + c;
  }
};
window.dispatchEvent(new Event('nube-lista'));
