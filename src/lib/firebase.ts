// Conexión a Firebase. La configuración web no es secreta (va al navegador);
// la seguridad la ponen las reglas de firestore.rules y storage.rules.
// Usa Firestore "lite" (solo escrituras puntuales, sin tiempo real) para pesar poco en móvil.
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, addDoc, collection, serverTimestamp } from 'firebase/firestore/lite';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { MAX_ARCHIVO_BYTES, type AliadoPayload } from '../content/aliados';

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

/** Sube un logotipo (SVG/PNG) o foto de perfil (JPG/PNG/WEBP) de un aliado a Firebase Storage. */
export async function subirArchivoAliado(
  file: File,
  categoria: string,
  tipo: 'logo' | 'foto',
): Promise<string> {
  if (file.size > MAX_ARCHIVO_BYTES) {
    throw new Error('El archivo supera el máximo permitido de 5 MB.');
  }
  const storage = getStorage(app);
  const slugCat = categoria
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const extRaw = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.') + 1).toLowerCase() : 'png';
  const ext = extRaw.replace(/[^a-z0-9]/g, '') || 'png';
  const rand = Math.random().toString(36).slice(2, 10);
  const path = `aliados/${slugCat}/${tipo}-${Date.now()}-${rand}.${ext}`;
  const storageRef = ref(storage, path);
  const contentType =
    file.type ||
    (ext === 'svg' ? 'image/svg+xml' : ext === 'webp' ? 'image/webp' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png');
  const snap = await uploadBytes(storageRef, file, { contentType });
  return getDownloadURL(snap.ref);
}

/** Guarda una postulación de aliado con esquema escalable (campos base + detalles_categoria + estado inicial pendiente). */
export function guardarAliado(datos: AliadoPayload) {
  return addDoc(collection(db, 'aliados'), {
    categoria: datos.categoria,
    nombre_contacto: datos.nombre_contacto,
    email: datos.email,
    telefono: datos.telefono,
    vinculo_jauja: datos.vinculo_jauja || null,
    detalles_categoria: datos.detalles_categoria,
    autorizacion_publicacion: true,
    estado: 'pendiente',
    created_at: serverTimestamp(),
    creado: serverTimestamp(),
  });
}
