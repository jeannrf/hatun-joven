// Inicio de sesión del staff para el check-in. Firebase Auth solo se descarga en /checkin.
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword, signOut, onAuthStateChanged, type User } from 'firebase/auth';
import { app, db } from './firebase';
import { confirmarAsistencia } from './checkin';

/** La misma cuenta que usa el panel /admin del equipo (ver esAdmin() en firestore.rules). */
export const CORREO_STAFF = 'admin@hatun-joven.web.app';

export const auth = getAuth(app);
// Solo para probar en local: PUBLIC_FIREBASE_AUTH_EMULADOR=http://127.0.0.1:9099
if (import.meta.env.PUBLIC_FIREBASE_AUTH_EMULADOR) {
  connectAuthEmulator(auth, String(import.meta.env.PUBLIC_FIREBASE_AUTH_EMULADOR), { disableWarnings: true });
}

export const esStaff = (u: User | null) => u?.email === CORREO_STAFF;
export const entrar = (correo: string, clave: string) => signInWithEmailAndPassword(auth, correo, clave);
export const salir = () => signOut(auth);
export const alCambiar = (fn: (u: User | null) => void) => onAuthStateChanged(auth, fn);

/** Confirma la asistencia del código escaneado o dictado, a nombre del staff conectado. */
export const confirmar = (texto: string) => confirmarAsistencia(db, texto, auth.currentUser?.email ?? '');
