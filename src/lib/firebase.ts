// Conexión a Firebase. La configuración web no es secreta (va al navegador);
// la seguridad la ponen las reglas de firestore.rules.
// Usa Firestore "lite" (solo escrituras puntuales, sin tiempo real) para pesar poco en móvil.
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator, addDoc, collection, serverTimestamp } from 'firebase/firestore/lite';
import { inscribirEn } from './checkin';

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
export const db = getFirestore(app);
// Solo para probar en local: PUBLIC_FIREBASE_EMULADOR=127.0.0.1:8085 usa el emulador en vez de la base real.
if (import.meta.env.PUBLIC_FIREBASE_EMULADOR) {
  const [host, puerto] = String(import.meta.env.PUBLIC_FIREBASE_EMULADOR).split(':');
  connectFirestoreEmulator(db, host, Number(puerto));
}

/** Guarda un registro en una colección; el sello de tiempo lo pone el servidor. */
export function guardar(coleccion: 'aliados', datos: Record<string, unknown>) {
  return addDoc(collection(db, coleccion), { ...datos, creado: serverTimestamp() });
}

/** Inscribe a un participante y devuelve su código de check-in en orden (C1, C2…). Ver checkin.ts. */
export function inscribir(datos: Record<string, unknown>): Promise<string> {
  return inscribirEn(db, datos);
}
