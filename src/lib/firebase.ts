// Conexión a Firebase. La configuración web no es secreta (va al navegador);
// la seguridad la ponen las reglas de firestore.rules.
// Usa Firestore "lite" (solo escrituras puntuales, sin tiempo real) para pesar poco en móvil.
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, addDoc, collection, serverTimestamp } from 'firebase/firestore/lite';

const config = {
  apiKey: import.meta.env.PUBLIC_FIREBASE_API_KEY,
  authDomain: import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.PUBLIC_FIREBASE_APP_ID,
  measurementId: import.meta.env.PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export const app = getApps()[0] ?? initializeApp(config);

/** Cuenta compartida del panel /admin (correo/contraseña). No es un asistente. */
export const ADMIN_EMAIL = 'admin@hatun-joven.web.app';
/** Evento actual: las inscripciones se guardan con id `<EVENTO_ID>_<uid>` (una por persona). */
export const EVENTO_ID = 'hj-2027';
export const db = getFirestore(app);

/** Guarda una postulación de aliado; el sello de tiempo lo pone el servidor. Las inscripciones van por lib/cuenta.ts. */
export function guardar(coleccion: 'aliados', datos: Record<string, unknown>) {
  return addDoc(collection(db, coleccion), { ...datos, creado: serverTimestamp() });
}
