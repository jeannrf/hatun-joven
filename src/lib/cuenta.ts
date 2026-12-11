// Portal externo (/cuenta): acceso con Google o correo/contraseña para Inscritos y Aliados aprobados.
// - Inscritos: crean su perfil/inscripción inicial; cualquier cambio posterior genera una solicitud en
//   `solicitudes_cambio` que debe aprobar un Administrador antes de actualizar la base de datos.
// - Aliados aprobados y habilitados: visualizan su ficha por categoría, ven únicamente el documento ligero
//   `metricas_publicas/hj-2027` (cero datos personales de inscritos) y solicitan cambios a su propia ficha.
import { app, ADMIN_EMAIL, EVENTO_ID, normalizarCorreo, subirArchivoAliado, firebaseConfigurado } from './firebase';
import { FOTO_PERFIL } from './perfil-local';
import { crearConCodigo, codigoDemo } from './pase';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  collection,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore/lite';
import type { CategoriaAliado } from '../content/aliados';
import type { MetricasPublicasEvento } from './admin';

let _auth: ReturnType<typeof getAuth> | null = null;
function obtenerAuth() {
  if (!firebaseConfigurado) return null;
  if (!_auth) {
    _auth = getAuth(app);
    _auth.languageCode = 'es';
  }
  return _auth;
}
function exigirAuth() {
  const a = obtenerAuth();
  if (!a) throw new Error('Falta configurar .env con PUBLIC_FIREBASE_*.');
  return a;
}
const db = getFirestore(app);

export type { User, MetricasPublicasEvento };
export { EVENTO_ID, subirArchivoAliado, firebaseConfigurado };

export type Perfil = {
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  edad: number;
  colegio: string;
  celular: string;
};

export type Inscripcion = Perfil & {
  id: string;
  /** Código del pase de entrada (C12KM). Las inscripciones anteriores a los códigos no lo tienen. */
  codigo?: string;
  eventoId: string;
  compartirAliados: boolean;
  autorizacionAdulto?: boolean;
  creado: Date | null;
};

export type FichaAliado = {
  id: string;
  categoria: CategoriaAliado;
  nombre_contacto: string;
  email: string;
  telefono: string;
  vinculo_jauja: string | null;
  detalles_categoria: Record<string, any>;
  estado: string;
  portalHabilitado?: boolean;
  creado: Date | null;
};

export type MiSolicitudCambio = {
  id: string;
  tipo: 'inscrito' | 'aliado';
  datosPropuestos: Record<string, any>;
  resumen: string;
  estado: 'pendiente' | 'aprobado' | 'rechazado';
  creado: Date | null;
  resuelto: Date | null;
  comentarioAdmin: string | null;
};

export type EstadoCuentaPortal =
  | { tipo: 'invitado' }
  | { tipo: 'sin_verificar'; user: User; correo: string }
  | { tipo: 'equipo_hub'; user: User; rol: string; correo: string }
  | { tipo: 'inhabilitado'; user: User; rol: string; correo: string }
  | { tipo: 'aliado_no_aprobado'; user: User; correo: string }
  | { tipo: 'aliado'; user: User; correo: string; aliadoId: string; categoria: string }
  | { tipo: 'inscrito'; user: User; correo: string };

if (firebaseConfigurado) {
  const a = obtenerAuth();
  if (a) {
    onAuthStateChanged(a, (u) => {
      const esExterno = u && normalizarCorreo(u.email ?? '') !== ADMIN_EMAIL;
      try {
        esExterno && u.photoURL ? localStorage.setItem(FOTO_PERFIL, u.photoURL) : localStorage.removeItem(FOTO_PERFIL);
      } catch {}
    });
  }
}

export async function evaluarSesionPortal(u: User | null): Promise<EstadoCuentaPortal> {
  if (!u || !u.email) return { tipo: 'invitado' };
  const correo = normalizarCorreo(u.email);

  if (correo === ADMIN_EMAIL) {
    return { tipo: 'equipo_hub', user: u, rol: 'Super admin', correo };
  }

  // Cuenta con contraseña cuyo correo aún no se confirmó: firestore.rules no le da acceso a nada
  // (ni a su rol ni a datos ligados a ese correo) hasta que abra el enlace de verificación.
  if (!u.emailVerified) {
    return { tipo: 'sin_verificar', user: u, correo };
  }
  // Si verificó en otra pestaña, el token guardado puede seguir diciendo «sin verificar» hasta 1 hora
  // y las reglas lo rechazarían: se renueva.
  try {
    if (!(await u.getIdTokenResult()).claims.email_verified) await u.getIdToken(true);
  } catch (e) {
    console.error('Renovando sesión:', e);
  }

  try {
    const refU = doc(db, 'usuarios', correo);
    const snap = await getDoc(refU);
    if (snap.exists()) {
      const data = snap.data() as Record<string, any>;
      const rol = String(data.rol || 'inscrito');
      const activo = data.activo === true;

      if (!activo) {
        return { tipo: 'inhabilitado', user: u, rol, correo };
      }
      if (rol === 'superadmin' || rol === 'admin' || rol === 'marketing') {
        return { tipo: 'equipo_hub', user: u, rol, correo };
      }
      if (rol === 'aliado') {
        const aliadoId = String(data.aliadoId || '');
        if (!aliadoId) return { tipo: 'aliado_no_aprobado', user: u, correo };
        if (data.uid !== u.uid) {
          updateDoc(refU, {
            uid: u.uid,
            nombre: String(data.nombre || u.displayName || correo).slice(0, 120),
            actualizado: serverTimestamp(),
          }).catch(() => {});
        }
        return {
          tipo: 'aliado',
          user: u,
          correo,
          aliadoId,
          categoria: String(data.categoriaAliado || ''),
        };
      }
      // Rol inscrito activo: sincronizar uid si hace falta
      if (data.uid !== u.uid) {
        updateDoc(refU, {
          uid: u.uid,
          nombre: String(data.nombre || u.displayName || correo).slice(0, 120),
          actualizado: serverTimestamp(),
        }).catch(() => {});
      }
    }
  } catch (e) {
    console.error('Evaluando cuenta portal:', e);
  }

  return { tipo: 'inscrito', user: u, correo };
}

const listenersDemoPortal: ((estado: EstadoCuentaPortal) => void)[] = [];

function estadoDemo(rol: 'inscrito' | 'aliado'): EstadoCuentaPortal {
  const fakeUser = {
    uid: 'demo-portal-uid',
    email: rol === 'aliado' ? 'alianzas@cajacentro.pe' : 'luis.huaman@gmail.com',
    displayName: rol === 'aliado' ? 'Caja Centro' : 'Luis Huamán',
  } as User;
  return rol === 'aliado'
    ? { tipo: 'aliado', user: fakeUser, correo: fakeUser.email!, aliadoId: 'demo-aliado', categoria: 'Sponsor Financiero' }
    : { tipo: 'inscrito', user: fakeUser, correo: fakeUser.email! };
}

export function entrarModoDemoLocalPortal(rol: 'inscrito' | 'aliado') {
  if (!import.meta.env.DEV || firebaseConfigurado) return;
  try { sessionStorage.setItem('cta-demo-rol', rol); } catch {}
  const est = estadoDemo(rol);
  listenersDemoPortal.forEach((cb) => cb(est));
}

export function alCambiarEstadoPortal(cb: (estado: EstadoCuentaPortal) => void) {
  const a = obtenerAuth();
  if (!a) {
    listenersDemoPortal.push(cb);
    let demoRol: string | null = null;
    try { demoRol = sessionStorage.getItem('cta-demo-rol'); } catch {}
    if (import.meta.env.DEV && (demoRol === 'inscrito' || demoRol === 'aliado')) {
      entrarModoDemoLocalPortal(demoRol);
    } else {
      cb({ tipo: 'invitado' });
    }
    return () => {};
  }
  return onAuthStateChanged(a, async (u) => {
    const est = await evaluarSesionPortal(u);
    cb(est);
  });
}

/** Estado de la sesión en este momento (modal de inscripción). */
export const estadoCuenta = async (): Promise<EstadoCuentaPortal> => {
  const a = obtenerAuth();
  if (!a) {
    let rol: string | null = null;
    try { rol = sessionStorage.getItem('cta-demo-rol'); } catch {}
    return import.meta.env.DEV && (rol === 'inscrito' || rol === 'aliado') ? estadoDemo(rol) : { tipo: 'invitado' };
  }
  await a.authStateReady();
  return evaluarSesionPortal(a.currentUser);
};

// ---------- Métodos de autenticación (Google + Correo/Contraseña) ----------

export async function entrarConGoogle() {
  if (!firebaseConfigurado && import.meta.env.DEV) return entrarModoDemoLocalPortal('inscrito');
  const auth = exigirAuth();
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

export async function entrarPortalConCorreo(correo: string, password: string) {
  return signInWithEmailAndPassword(exigirAuth(), normalizarCorreo(correo), password);
}

export async function crearAccesoPortalConCorreo(correo: string, password: string, nombre?: string) {
  const cred = await createUserWithEmailAndPassword(exigirAuth(), normalizarCorreo(correo), password);
  if (nombre?.trim()) {
    await updateProfile(cred.user, { displayName: nombre.trim() }).catch(() => {});
  }
  // Sin este enlace el correo queda sin verificar y la cuenta no tiene acceso (ver firestore.rules).
  await sendEmailVerification(cred.user).catch((e) => console.error('Enviando verificación:', e));
  return cred;
}

/** Vuelve a enviar el enlace de verificación a la cuenta con sesión iniciada. */
export async function reenviarVerificacion() {
  const u = exigirAuth().currentUser;
  if (!u) throw new Error('No hay sesión iniciada.');
  await sendEmailVerification(u);
}

/**
 * Tras abrir el enlace de verificación: recarga la cuenta y renueva el token para que
 * firestore.rules vea `email_verified` en true sin cerrar sesión. Devuelve el estado nuevo.
 */
export async function revisarVerificacion(): Promise<EstadoCuentaPortal> {
  const u = exigirAuth().currentUser;
  if (!u) return { tipo: 'invitado' };
  await u.reload();
  if (u.emailVerified) await u.getIdToken(true);
  return evaluarSesionPortal(u);
}

export async function recuperarClavePortal(correo: string) {
  return sendPasswordResetEmail(exigirAuth(), normalizarCorreo(correo));
}

export const salirCuenta = () => {
  try { sessionStorage.removeItem('cta-demo-rol'); } catch {}
  const a = obtenerAuth();
  if (!a) {
    listenersDemoPortal.forEach((cb) => cb({ tipo: 'invitado' }));
    return Promise.resolve();
  }
  return signOut(a);
};

export const cancelado = (e: unknown) =>
  ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes((e as { code?: string }).code ?? '');

// ---------- Autoregistro de usuario inscrito en `usuarios/{correo}` ----------

async function asegurarUsuarioInscrito(u: User, nombreCompleto: string) {
  if (!u.email) return;
  const correo = normalizarCorreo(u.email);
  if (correo === ADMIN_EMAIL) return;
  const ref = doc(db, 'usuarios', correo);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      correo,
      nombre: nombreCompleto.slice(0, 120) || u.displayName || correo,
      rol: 'inscrito',
      activo: true,
      aliadoId: null,
      categoriaAliado: null,
      inscripcionId: `${EVENTO_ID}_${u.uid}`,
      uid: u.uid,
      actualizado: serverTimestamp(),
      cambio: null,
    });
  }
}

// ---------- Perfil e Inscripción de Inscritos ----------

export async function leerPerfil(uid: string): Promise<(Perfil & { consentimiento: boolean }) | null> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return {
      ...(leerInscripcionDemo() ?? {
        nombres: 'Luis Alberto',
        apellidoPaterno: 'Huamán',
        apellidoMaterno: 'Quispe',
        edad: 18,
        colegio: 'I.E. San José de Jauja',
        celular: '964123456',
      }),
      consentimiento: true,
    };
  }
  const snap = await getDoc(doc(db, 'participantes', uid));
  return snap.exists() ? (snap.data() as Perfil & { consentimiento: boolean }) : null;
}

const docPerfil = (u: User, p: Perfil) => ({
  ...p,
  correo: normalizarCorreo(u.email ?? ''),
  consentimiento: true,
  actualizado: serverTimestamp(),
});

/** Crea el perfil por primera vez. Si ya existe, los cambios van por `solicitarCambioInscrito`. */
export async function crearPerfilInicial(u: User, p: Perfil) {
  await asegurarUsuarioInscrito(u, `${p.nombres} ${p.apellidoPaterno}`.trim());
  await setDoc(doc(db, 'participantes', u.uid), docPerfil(u, p));
}

const idInscripcion = (uid: string, eventoId = EVENTO_ID) => `${eventoId}_${uid}`;

const aInscripcion = (id: string, data: Record<string, any>): Inscripcion => ({
  ...(data as Inscripcion),
  id,
  creado: data.creado?.toDate ? data.creado.toDate() : null,
});

// Modo demo local (sin .env): la inscripción de prueba vive solo en esta pestaña.
const CLAVE_DEMO = 'hj-demo-inscripcion';
function leerInscripcionDemo(): Inscripcion | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(CLAVE_DEMO) ?? 'null');
    return d && { ...d, creado: new Date(d.creado) };
  } catch {
    return null;
  }
}

export async function miInscripcion(uid: string): Promise<Inscripcion | null> {
  if (!firebaseConfigurado && import.meta.env.DEV) return leerInscripcionDemo();
  const snap = await getDoc(doc(db, 'inscripciones', idInscripcion(uid)));
  return snap.exists() ? aInscripcion(snap.id, snap.data()) : null;
}

export async function misInscripciones(uid: string): Promise<Inscripcion[]> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    const demo = leerInscripcionDemo();
    return demo ? [demo] : [];
  }
  const snap = await getDocs(query(collection(db, 'inscripciones'), where('uid', '==', uid)));
  return snap.docs.map((d) => aInscripcion(d.id, d.data()));
}

export async function inscribirme(
  u: User,
  p: Perfil,
  extra: { compartirAliados: boolean; autorizacionAdulto?: boolean },
): Promise<string | null> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    const codigo = codigoDemo();
    sessionStorage.setItem(CLAVE_DEMO, JSON.stringify({
      ...p, ...extra, id: idInscripcion(u.uid), eventoId: EVENTO_ID, codigo, creado: new Date(),
    }));
    return codigo;
  }
  await asegurarUsuarioInscrito(u, `${p.nombres} ${p.apellidoPaterno}`.trim());
  // Inscripción, perfil y contador de códigos van juntos: o se guarda todo o nada (src/lib/pase.ts).
  return crearConCodigo(db, doc(db, 'inscripciones', idInscripcion(u.uid)), {
    ...p,
    compartirAliados: extra.compartirAliados,
    ...(extra.autorizacionAdulto ? { autorizacionAdulto: true } : {}),
    consentimiento: true,
    uid: u.uid,
    correo: normalizarCorreo(u.email ?? ''),
    eventoId: EVENTO_ID,
    creado: serverTimestamp(),
  }, (tx) => {
    tx.set(doc(db, 'participantes', u.uid), docPerfil(u, p));
  });
}

// ---------- Solicitudes de Cambio (Inscritos y Aliados) ----------

export async function misSolicitudesCambio(uid: string): Promise<MiSolicitudCambio[]> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return [{
      id: 'demo-sol-1',
      tipo: uid ? 'inscrito' : 'aliado',
      datosPropuestos: { colegio: 'UNCP · Ing. de Sistemas' },
      resumen: 'Actualización de datos solicitada (vista previa local)',
      estado: 'pendiente',
      creado: new Date(),
      resuelto: null,
      comentarioAdmin: null,
    }];
  }
  const snap = await getDocs(query(collection(db, 'solicitudes_cambio'), where('solicitanteUid', '==', uid)));
  return snap.docs
    .map((d) => {
      const data = d.data() as Record<string, any>;
      return {
        id: d.id,
        tipo: data.tipo as 'inscrito' | 'aliado',
        datosPropuestos: (data.datosPropuestos as Record<string, any>) ?? {},
        resumen: String(data.resumen || ''),
        estado: (data.estado as 'pendiente' | 'aprobado' | 'rechazado') || 'pendiente',
        creado: data.creado?.toDate ? data.creado.toDate() : null,
        resuelto: data.resuelto?.toDate ? data.resuelto.toDate() : null,
        comentarioAdmin: data.comentarioAdmin ?? null,
      };
    })
    .sort((a, b) => (b.creado?.getTime() ?? 0) - (a.creado?.getTime() ?? 0));
}

export async function solicitarCambioInscrito(
  u: User,
  actual: Perfil,
  propuesto: Perfil,
  tieneInscripcion: boolean,
): Promise<void> {
  if (!u.email) throw new Error('Sin correo en sesión.');
  const camposModificados = (Object.keys(propuesto) as (keyof Perfil)[]).filter(
    (k) => String(actual[k] ?? '') !== String(propuesto[k] ?? ''),
  );
  if (!camposModificados.length) {
    throw new Error('SIN_CAMBIOS');
  }

  await asegurarUsuarioInscrito(u, `${propuesto.nombres} ${propuesto.apellidoPaterno}`.trim());

  await addDoc(collection(db, 'solicitudes_cambio'), {
    tipo: 'inscrito',
    eventoId: EVENTO_ID,
    registroId: u.uid,
    inscripcionId: tieneInscripcion ? idInscripcion(u.uid) : null,
    categoria: null,
    solicitanteUid: u.uid,
    solicitanteCorreo: normalizarCorreo(u.email),
    solicitanteNombre: `${actual.nombres} ${actual.apellidoPaterno} ${actual.apellidoMaterno}`.trim().slice(0, 140),
    datosActuales: {
      nombres: actual.nombres,
      apellidoPaterno: actual.apellidoPaterno,
      apellidoMaterno: actual.apellidoMaterno,
      edad: Number(actual.edad),
      colegio: actual.colegio,
      celular: actual.celular,
    },
    datosPropuestos: {
      nombres: propuesto.nombres,
      apellidoPaterno: propuesto.apellidoPaterno,
      apellidoMaterno: propuesto.apellidoMaterno,
      edad: Number(propuesto.edad),
      colegio: propuesto.colegio,
      celular: propuesto.celular,
    },
    resumen: `Actualización de datos personales (${camposModificados.join(', ')})`.slice(0, 300),
    estado: 'pendiente',
    creado: serverTimestamp(),
    resuelto: null,
    resueltoPor: null,
    comentarioAdmin: null,
    cambio: null,
  });
}

// ---------- Portal de Aliados: Lectura de Ficha Propia + KPIs Públicos + Solicitud de Cambio ----------

export async function leerMiFichaAliado(aliadoId: string): Promise<FichaAliado | null> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return {
      id: aliadoId,
      categoria: 'Sponsor Financiero',
      nombre_contacto: 'Carla Mendoza',
      email: 'alianzas@cajacentro.pe',
      telefono: '+51 964987654',
      vinculo_jauja: 'Vivo en Jauja',
      detalles_categoria: {
        nombre_empresa: 'Caja Centro',
        cargo: 'Jefa de Responsabilidad Social',
        rango_aporte: 'Principal',
        web_redes: 'https://cajacentro.pe',
      },
      estado: 'aprobado',
      portalHabilitado: true,
      creado: new Date(),
    };
  }
  const snap = await getDoc(doc(db, 'aliados', aliadoId));
  if (!snap.exists()) return null;
  const d = snap.data() as Record<string, any>;
  const fechaRaw = d.created_at ?? d.creado;
  return {
    id: snap.id,
    categoria: d.categoria as CategoriaAliado,
    nombre_contacto: String(d.nombre_contacto ?? ''),
    email: String(d.email ?? ''),
    telefono: String(d.telefono ?? ''),
    vinculo_jauja: d.vinculo_jauja ?? null,
    detalles_categoria: (d.detalles_categoria as Record<string, any>) ?? {},
    estado: String(d.estado ?? 'pendiente'),
    portalHabilitado: d.portalHabilitado !== false,
    creado: fechaRaw?.toDate ? fechaRaw.toDate() : null,
  };
}

export async function leerMetricasParaAliado(): Promise<MetricasPublicasEvento | null> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return {
      eventoId: EVENTO_ID,
      totalInscritos: 342,
      inscritosRangoObjetivo: 298,
      compartenConAliados: 215,
      inscritosUltimaSemana: 46,
      porEdad: { menor14: 16, de14a17: 184, de18a20: 114, mayor20: 28 },
      inscripcionesPorSemana: [
        { semana: '11 Nov', total: 48 },
        { semana: '18 Nov', total: 74 },
        { semana: '25 Nov', total: 96 },
        { semana: '2 Dic', total: 124 },
      ],
      totalAliados: 24,
      aliadosAprobados: 18,
      aliadosPublicados: 12,
      aliadosPorCategoria: { 'Sponsor Financiero': 5, 'Media Partner': 4, 'Academic/Institucional': 3, Speaker: 6 },
      ponentesConfirmados: 9,
      sincronizado: new Date(),
      sincronizadoPor: ADMIN_EMAIL,
    };
  }
  const snap = await getDoc(doc(db, 'metricas_publicas', EVENTO_ID));
  if (!snap.exists()) return null;
  const d = snap.data() as Record<string, any>;
  return {
    eventoId: String(d.eventoId || EVENTO_ID),
    totalInscritos: Number(d.totalInscritos ?? 0),
    inscritosRangoObjetivo: Number(d.inscritosRangoObjetivo ?? 0),
    compartenConAliados: Number(d.compartenConAliados ?? 0),
    inscritosUltimaSemana: Number(d.inscritosUltimaSemana ?? 0),
    porEdad: {
      menor14: Number(d.porEdad?.menor14 ?? 0),
      de14a17: Number(d.porEdad?.de14a17 ?? 0),
      de18a20: Number(d.porEdad?.de18a20 ?? 0),
      mayor20: Number(d.porEdad?.mayor20 ?? 0),
    },
    inscripcionesPorSemana: Array.isArray(d.inscripcionesPorSemana) ? d.inscripcionesPorSemana : [],
    totalAliados: Number(d.totalAliados ?? 0),
    aliadosAprobados: Number(d.aliadosAprobados ?? 0),
    aliadosPublicados: Number(d.aliadosPublicados ?? 0),
    aliadosPorCategoria: (d.aliadosPorCategoria as Record<string, number>) ?? {},
    ponentesConfirmados: Number(d.ponentesConfirmados ?? 0),
    sincronizado: d.sincronizado?.toDate ? d.sincronizado.toDate() : null,
    sincronizadoPor: d.sincronizadoPor ?? null,
  };
}

export async function solicitarCambioAliado(
  u: User,
  actual: FichaAliado,
  propuesto: {
    nombre_contacto: string;
    telefono: string;
    vinculo_jauja: string | null;
    detalles_categoria: Record<string, any>;
  },
): Promise<void> {
  if (!u.email) throw new Error('Sin correo en sesión.');

  const antes = {
    nombre_contacto: actual.nombre_contacto,
    telefono: actual.telefono,
    vinculo_jauja: actual.vinculo_jauja,
    detalles_categoria: actual.detalles_categoria,
  };

  if (JSON.stringify(antes) === JSON.stringify(propuesto)) {
    throw new Error('SIN_CAMBIOS');
  }

  const entidad =
    actual.detalles_categoria.nombre_empresa ||
    actual.detalles_categoria.nombre_medio ||
    actual.detalles_categoria.nombre_institucion ||
    actual.detalles_categoria.empresa_proyecto ||
    actual.nombre_contacto;

  await addDoc(collection(db, 'solicitudes_cambio'), {
    tipo: 'aliado',
    eventoId: EVENTO_ID,
    registroId: actual.id,
    inscripcionId: null,
    categoria: actual.categoria,
    solicitanteUid: u.uid,
    solicitanteCorreo: normalizarCorreo(u.email),
    solicitanteNombre: String(entidad).slice(0, 140),
    datosActuales: antes,
    datosPropuestos: propuesto,
    resumen: `Actualización de ficha de ${actual.categoria} (${String(entidad).slice(0, 80)})`.slice(0, 300),
    estado: 'pendiente',
    creado: serverTimestamp(),
    resuelto: null,
    resueltoPor: null,
    comentarioAdmin: null,
    cambio: null,
  });
}
