// Cuentas de asistentes: entran con Google, guardan su perfil y se inscriben al evento.
// Firestore: `participantes/{uid}` (perfil) e `inscripciones/{EVENTO_ID}_{uid}` (una por persona y evento).
// firestore.rules deja a cada persona leer y escribir solo lo suyo; el equipo lo ve desde /admin.
// Este módulo pesa (Firebase Auth): impórtalo con import() solo donde se use.
import { app, ADMIN_EMAIL, EVENTO_ID } from './firebase';
import { FOTO_PERFIL } from './perfil-local';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut, onAuthStateChanged, type User,
} from 'firebase/auth';
import {
  getFirestore, doc, getDoc, getDocs, setDoc, collection, query, where, writeBatch, serverTimestamp,
} from 'firebase/firestore/lite';

const auth = getAuth(app);
auth.languageCode = 'es';
const db = getFirestore(app);

export type { User };
export { EVENTO_ID };

/** Datos del perfil que la persona llena (los mismos que pide la inscripción). */
export type Perfil = {
  nombres: string; apellidoPaterno: string; apellidoMaterno: string; edad: number; colegio: string; celular: string;
};
export type Inscripcion = Perfil & {
  id: string; eventoId: string; compartirAliados: boolean; autorizacionAdulto?: boolean; creado: Date | null;
};

// La cuenta compartida del panel no es un asistente: en las páginas públicas se trata como «sin sesión».
const asistente = (u: User | null) => (u && u.email !== ADMIN_EMAIL ? u : null);

// Recuerda la foto para el círculo de perfil del header (o la olvida al salir).
onAuthStateChanged(auth, (u) => {
  const a = asistente(u);
  try { a?.photoURL ? localStorage.setItem(FOTO_PERFIL, a.photoURL) : localStorage.removeItem(FOTO_PERFIL); } catch {}
});

/** Llama a `cb` con la persona en sesión (o null) cada vez que cambia. */
export const alCambiarCuenta = (cb: (u: User | null) => void) => onAuthStateChanged(auth, (u) => cb(asistente(u)));

/** Resuelve con el estado de sesión ya confirmado por Firebase (no el provisional del arranque). */
export const cuentaActual = () => auth.authStateReady().then(() => asistente(auth.currentUser));

/** Entra con Google. En navegadores que bloquean ventanas emergentes, redirige y vuelve a la misma página. */
export async function entrarConGoogle() {
  const proveedor = new GoogleAuthProvider();
  proveedor.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, proveedor);
  } catch (e) {
    const codigo = (e as { code?: string }).code ?? '';
    if (codigo === 'auth/popup-blocked' || codigo === 'auth/operation-not-supported-in-environment') {
      await signInWithRedirect(auth, proveedor);
      return;
    }
    throw e;
  }
}

export const salirCuenta = () => signOut(auth);

/** El usuario cerró la ventana de Google sin elegir cuenta: no es un error que haya que mostrar. */
export const cancelado = (e: unknown) =>
  ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes((e as { code?: string }).code ?? '');

// ---------- Perfil (`participantes/{uid}`) ----------

export async function leerPerfil(uid: string): Promise<(Perfil & { consentimiento: boolean }) | null> {
  const snap = await getDoc(doc(db, 'participantes', uid));
  return snap.exists() ? (snap.data() as Perfil & { consentimiento: boolean }) : null;
}

const docPerfil = (u: User, p: Perfil) => ({ ...p, correo: u.email ?? '', consentimiento: true, actualizado: serverTimestamp() });

/** Guarda el perfil. Quien llega aquí aceptó la Política de privacidad en el formulario. */
export const guardarPerfil = (u: User, p: Perfil) => setDoc(doc(db, 'participantes', u.uid), docPerfil(u, p));

// ---------- Inscripciones (`inscripciones/{EVENTO_ID}_{uid}`) ----------

const idInscripcion = (uid: string, eventoId = EVENTO_ID) => `${eventoId}_${uid}`;

const aInscripcion = (id: string, data: Record<string, any>): Inscripcion =>
  ({ ...(data as Inscripcion), id, creado: data.creado?.toDate ? data.creado.toDate() : null });

/** La inscripción de esta persona al evento actual, si ya se inscribió. */
export async function miInscripcion(uid: string): Promise<Inscripcion | null> {
  const snap = await getDoc(doc(db, 'inscripciones', idInscripcion(uid)));
  return snap.exists() ? aInscripcion(snap.id, snap.data()) : null;
}

/** Todas sus inscripciones (hoy un solo evento; la estructura ya admite más). */
export async function misInscripciones(uid: string): Promise<Inscripcion[]> {
  const snap = await getDocs(query(collection(db, 'inscripciones'), where('uid', '==', uid)));
  return snap.docs.map((d) => aInscripcion(d.id, d.data()));
}

/**
 * Inscribe a la persona al evento actual y, en el mismo batch, guarda esos datos como su perfil.
 * Una sola inscripción por persona: si ya existe, firestore.rules rechaza el envío.
 */
export async function inscribirme(
  u: User,
  p: Perfil,
  extra: { compartirAliados: boolean; autorizacionAdulto?: boolean },
) {
  const b = writeBatch(db);
  b.set(doc(db, 'participantes', u.uid), docPerfil(u, p));
  b.set(doc(db, 'inscripciones', idInscripcion(u.uid)), {
    ...p,
    compartirAliados: extra.compartirAliados,
    // Solo menores de 14 (Firestore no acepta campos undefined).
    ...(extra.autorizacionAdulto ? { autorizacionAdulto: true } : {}),
    consentimiento: true,
    uid: u.uid,
    correo: u.email ?? '',
    eventoId: EVENTO_ID,
    creado: serverTimestamp(),
  });
  await b.commit();
}
