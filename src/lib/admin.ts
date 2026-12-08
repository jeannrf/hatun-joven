// Event Hub (/admin): identidad por capas (Superadmin, Admin, Marketing, Aliado, Inscrito),
// trazabilidad obligatoria en `historial`, bandeja de solicitudes de cambio, sincronización
// de métricas públicas anonimizadas, CMS híbrido con notificaciones y Data Room completo.
import { app, ADMIN_EMAIL, EVENTO_ID, normalizarCorreo, firebaseConfigurado } from './firebase';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  orderBy,
  limit,
  setDoc,
  updateDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore/lite';
import { CATEGORIAS_ALIADO, type EstadoAliado } from '../content/aliados';
import { contenidoCmsBase, type ContenidoCms } from './cms-tipos';

export { ADMIN_EMAIL, EVENTO_ID, normalizarCorreo, firebaseConfigurado };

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
  if (!a) throw new Error('Falta configurar el archivo .env con las variables PUBLIC_FIREBASE_*.');
  return a;
}
const db = getFirestore(app);

// ===============================================================
// 1. Roles, Identidad y Sesión del Event Hub
// ===============================================================

export type RolUsuario = 'superadmin' | 'admin' | 'marketing' | 'aliado' | 'inscrito';

export const ROL_LABELS: Record<RolUsuario, string> = {
  superadmin: 'Super admin',
  admin: 'Administrador',
  marketing: 'Marketing',
  aliado: 'Aliado',
  inscrito: 'Inscrito',
};

export type UsuarioSistema = {
  id: string; // correo en minúsculas
  correo: string;
  nombre: string;
  rol: RolUsuario;
  activo: boolean;
  aliadoId: string | null;
  categoriaAliado: string | null;
  inscripcionId: string | null;
  uid: string | null;
  actualizado: Date | null;
};

export type SesionHub = {
  user: User;
  correo: string;
  nombre: string;
  rol: 'superadmin' | 'admin' | 'marketing';
  esSuperAdmin: boolean;
  /** true para Superadmin y Administrador. Los administradores tienen acceso a TODAS las funciones de Marketing. */
  esAdmin: boolean;
  /** true únicamente para la capa de Marketing (lectura general + edición/publicación del CMS). */
  esMarketing: boolean;
};

export type EstadoAccesoHub =
  | { estado: 'sin_sesion' }
  | { estado: 'activa'; sesion: SesionHub }
  | { estado: 'inhabilitada'; correo: string; rol: RolUsuario }
  | { estado: 'externo'; correo: string; rol: 'aliado' | 'inscrito' }
  | { estado: 'sin_permiso'; correo: string };

let sesionActual: SesionHub | null = null;
export const obtenerSesionActual = () => sesionActual;

/** Navegador y sistema, p. ej. «Chrome · Windows». */
function dispositivo(): string {
  if (typeof navigator === 'undefined') return 'Web';
  const ua = navigator.userAgent;
  const nav = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\//.test(ua)
      ? 'Opera'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Chrome\//.test(ua)
          ? 'Chrome'
          : /Safari\//.test(ua)
            ? 'Safari'
            : 'Otro navegador';
  const so = /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPad/.test(ua)
      ? 'iOS'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Mac OS/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'Otro sistema';
  return `${nav} · ${so}`;
}

const corto = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

export type Seccion =
  | 'ponentes'
  | 'inscripciones'
  | 'participantes'
  | 'aliados'
  | 'organizaciones'
  | 'sponsors'
  | 'ingresos'
  | 'gastos'
  | 'usuarios'
  | 'solicitudes_cambio'
  | 'metricas_publicas'
  | 'cms'
  | 'hub';

export type Accion =
  | 'crear'
  | 'editar'
  | 'borrar'
  | 'entrar'
  | 'publicar'
  | 'aprobar'
  | 'rechazar'
  | 'sincronizar';

export type Cambio = { campo: string; antes: string; despues: string };

export type Movimiento = {
  id: string;
  accion: Accion;
  seccion: Seccion;
  registroId: string;
  registro: string;
  cambios: Cambio[];
  uid: string;
  correo: string;
  nombre: string;
  ruta: string;
  dispositivo: string;
  cuando: Date | null;
};

function asiento(m: {
  accion: Accion;
  seccion: Seccion;
  registroId: string;
  registro: string;
  cambios?: Cambio[];
}) {
  const u = obtenerAuth()?.currentUser;
  if (!u || !u.email) throw new Error('Sin sesión activa.');
  const nombreVisible = sesionActual?.nombre || u.displayName || u.email.split('@')[0];
  return {
    accion: m.accion,
    seccion: m.seccion,
    registroId: corto(m.registroId, 120),
    registro: corto(m.registro || m.registroId, 200),
    cambios: (m.cambios ?? []).slice(0, 30).map((c) => ({
      campo: corto(c.campo, 80),
      antes: corto(c.antes, 300),
      despues: corto(c.despues, 300),
    })),
    uid: u.uid,
    correo: normalizarCorreo(u.email),
    nombre: corto(nombreVisible, 120),
    ruta: typeof location !== 'undefined' ? corto(location.pathname, 200) : '/admin',
    dispositivo: dispositivo(),
    cuando: serverTimestamp(),
  };
}

function registrarEntradaHub(u: User) {
  const key = `hb-entrada-${u.uid}`;
  try {
    if (sessionStorage.getItem(key) === '1') return;
    sessionStorage.setItem(key, '1');
  } catch {}
  setDoc(
    doc(collection(db, 'historial')),
    asiento({ accion: 'entrar', seccion: 'hub', registroId: u.uid, registro: 'Inició sesión en el Hub' }),
  ).catch((e) => console.error('historial entrar', e));
}

/** Inicia sesión con correo y contraseña (si no se indica correo, usa el Superadmin inicial). */
export async function entrar(password: string, correo?: string) {
  const email = normalizarCorreo(correo || ADMIN_EMAIL);
  return signInWithEmailAndPassword(exigirAuth(), email, password);
}

/** Inicia sesión con Google en el Hub. */
export async function entrarHubConGoogle() {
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

/** Permite a un miembro ya autorizado en `usuarios/{correo}` crear su contraseña inicial con su correo corporativo. */
export async function activarClaveConCorreo(correo: string, password: string, nombre?: string) {
  const email = normalizarCorreo(correo);
  const cred = await createUserWithEmailAndPassword(exigirAuth(), email, password);
  if (nombre?.trim()) {
    await updateProfile(cred.user, { displayName: nombre.trim() }).catch(() => {});
  }
  return cred;
}

/** Envía un correo de restablecimiento de contraseña mediante Firebase Auth. */
export async function recuperarClave(correo: string) {
  return sendPasswordResetEmail(exigirAuth(), normalizarCorreo(correo));
}

const listenersDemoHub: ((res: EstadoAccesoHub) => void)[] = [];

/** Solo en desarrollo local cuando aún no existe `.env`: permite previsualizar las vistas reales del Hub. */
export function entrarModoDemoLocalHub(rol: 'superadmin' | 'marketing') {
  if (!import.meta.env.DEV || firebaseConfigurado) return;
  const fakeUser = {
    uid: 'demo-local-uid',
    email: rol === 'superadmin' ? ADMIN_EMAIL : 'marketing@hatun-joven.web.app',
    displayName: rol === 'superadmin' ? 'Super Admin (Vista Local)' : 'María López · Marketing',
  } as User;
  sesionActual = {
    user: fakeUser,
    correo: fakeUser.email!,
    nombre: fakeUser.displayName!,
    rol,
    esSuperAdmin: rol === 'superadmin',
    esAdmin: rol === 'superadmin',
    esMarketing: rol === 'marketing',
  };
  try { sessionStorage.setItem('hb-demo-rol', rol); } catch {}
  listenersDemoHub.forEach((cb) => cb({ estado: 'activa', sesion: sesionActual! }));
}

export const salir = () => {
  sesionActual = null;
  try { sessionStorage.removeItem('hb-demo-rol'); } catch {}
  const a = obtenerAuth();
  if (!a) {
    listenersDemoHub.forEach((cb) => cb({ estado: 'sin_sesion' }));
    return Promise.resolve();
  }
  return signOut(a);
};

async function evaluarUsuarioHub(u: User | null): Promise<EstadoAccesoHub> {
  if (!u || !u.email) {
    sesionActual = null;
    return { estado: 'sin_sesion' };
  }
  const correo = normalizarCorreo(u.email);

  // 1. Bootstrap Superadmin permanente: admin@hatun-joven.web.app nunca pierde acceso.
  if (correo === ADMIN_EMAIL) {
    let nombre = u.displayName || 'Super Admin';
    try {
      const snap = await getDoc(doc(db, 'usuarios', correo));
      if (snap.exists() && snap.data().nombre) nombre = String(snap.data().nombre);
    } catch {}
    sesionActual = {
      user: u,
      correo,
      nombre,
      rol: 'superadmin',
      esSuperAdmin: true,
      esAdmin: true,
      esMarketing: false,
    };
    registrarEntradaHub(u);
    return { estado: 'activa', sesion: sesionActual };
  }

  // 2. Consultar `usuarios/{correo}` para verificar capa y estado habilitado/inhabilitado.
  try {
    const refU = doc(db, 'usuarios', correo);
    const snap = await getDoc(refU);
    if (!snap.exists()) {
      sesionActual = null;
      return { estado: 'sin_permiso', correo };
    }
    const data = snap.data() as Record<string, any>;
    const rol = data.rol as RolUsuario;
    const activo = data.activo === true;

    if (!activo) {
      sesionActual = null;
      return { estado: 'inhabilitada', correo, rol };
    }

    if (rol === 'aliado' || rol === 'inscrito') {
      sesionActual = null;
      return { estado: 'externo', correo, rol };
    }

    if (rol === 'superadmin' || rol === 'admin' || rol === 'marketing') {
      const nombre = String(data.nombre || u.displayName || correo.split('@')[0]);
      // Sincronizar uid si es la primera vez que ingresa esta cuenta.
      if (data.uid !== u.uid) {
        updateDoc(refU, {
          uid: u.uid,
          nombre: corto(nombre, 120),
          actualizado: serverTimestamp(),
        }).catch(() => {});
      }
      sesionActual = {
        user: u,
        correo,
        nombre,
        rol,
        esSuperAdmin: rol === 'superadmin',
        esAdmin: rol === 'superadmin' || rol === 'admin',
        esMarketing: rol === 'marketing',
      };
      registrarEntradaHub(u);
      return { estado: 'activa', sesion: sesionActual };
    }
  } catch (e) {
    console.error('Error verificando usuario del Hub:', e);
  }

  sesionActual = null;
  return { estado: 'sin_permiso', correo };
}

/** Suscripción detallada al estado de acceso del Hub (incluye cuentas inhabilitadas o de portales externos). */
export function alCambiarEstadoHub(cb: (res: EstadoAccesoHub) => void) {
  const a = obtenerAuth();
  if (!a) {
    listenersDemoHub.push(cb);
    let demoRol: string | null = null;
    try { demoRol = sessionStorage.getItem('hb-demo-rol'); } catch {}
    if (import.meta.env.DEV && (demoRol === 'superadmin' || demoRol === 'marketing')) {
      entrarModoDemoLocalHub(demoRol);
    } else {
      cb({ estado: 'sin_sesion' });
    }
    return () => {};
  }
  return onAuthStateChanged(a, async (u) => {
    const res = await evaluarUsuarioHub(u);
    cb(res);
  });
}

/** Suscripción compatible con los módulos existentes del Hub: emite el User solo si tiene acceso activo al Hub. */
export const alCambiarSesion = (cb: (u: User | null, sesion: SesionHub | null) => void) =>
  alCambiarEstadoHub((res) => {
    if (res.estado === 'activa') cb(res.sesion.user, res.sesion);
    else cb(null, null);
  });

// ===============================================================
// 2. Lectura de Inscripciones, Aliados e Historial
// ===============================================================

export type Registro = { id: string; creado: Date | null } & Record<string, unknown>;

export async function listar(coleccion: 'inscripciones' | 'aliados'): Promise<Registro[]> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    if (coleccion === 'inscripciones') {
      return [
        { id: 'hj-2027_demo1', nombres: 'Luis Alberto', apellidoPaterno: 'Huamán', apellidoMaterno: 'Quispe', edad: 18, colegio: 'I.E. San José de Jauja', celular: '964123456', correo: 'luis.huaman@gmail.com', consentimiento: true, compartirAliados: true, creado: new Date() },
        { id: 'hj-2027_demo2', nombres: 'Valeria', apellidoPaterno: 'Castro', apellidoMaterno: 'Rojas', edad: 16, colegio: 'I.E. Nuestra Señora del Carmen', celular: '964654321', correo: 'valeria.c@gmail.com', consentimiento: true, compartirAliados: false, creado: new Date(Date.now() - 864e5 * 2) },
      ];
    }
    return [
      { id: 'ali_demo1', categoria: 'Sponsor Financiero', nombre_contacto: 'Carla Mendoza', email: 'alianzas@cajacentro.pe', telefono: '+51 964987654', vinculo_jauja: 'Vivo en Jauja', estado: 'aprobado', portalHabilitado: true, autorizacion_publicacion: true, detalles_categoria: { nombre_empresa: 'Caja Centro', cargo: 'Jefa de Responsabilidad Social', rango_aporte: 'Principal', web_redes: 'https://cajacentro.pe' }, creado: new Date() },
      { id: 'ali_demo2', categoria: 'Media Partner', nombre_contacto: 'Jorge Salas', email: 'prensa@radiojauja.pe', telefono: '+51 964112233', vinculo_jauja: 'Vivo en Jauja', estado: 'publicado', portalHabilitado: true, autorizacion_publicacion: true, detalles_categoria: { nombre_medio: 'Radio Jauja', tipo_medio: ['Radio', 'Medio digital'], alcance_estimado: '45,000 oyentes' }, creado: new Date(Date.now() - 864e5 * 3) },
      { id: 'ali_demo3', categoria: 'Speaker', nombre_contacto: 'Dra. Elena Mallma', email: 'elena.mallma@pucp.edu.pe', telefono: '+51 999888777', vinculo_jauja: 'Soy de Jauja y vivo fuera', estado: 'pendiente', portalHabilitado: false, autorizacion_publicacion: true, detalles_categoria: { profesion_especialidad: 'Investigadora en IA', empresa_proyecto: 'PUCP', formato_participacion: 'Ponencia individual', tema_charla: 'Inteligencia artificial desde los Andes', linkedin_url: 'https://linkedin.com' }, creado: new Date() },
    ];
  }
  if (coleccion === 'inscripciones') {
    const snap = await getDocs(query(collection(db, coleccion), orderBy('creado', 'desc')));
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, any>;
      return { ...data, id: d.id, creado: data.creado?.toDate ? data.creado.toDate() : null };
    });
  }
  const snap = await getDocs(collection(db, coleccion));
  return snap.docs
    .map((d) => {
      const data = d.data() as Record<string, any>;
      const fechaRaw = data.created_at ?? data.creado;
      const fecha = fechaRaw?.toDate ? fechaRaw.toDate() : null;
      return { ...data, id: d.id, creado: fecha, created_at: fecha };
    })
    .sort((a, b) => (b.creado?.getTime() ?? 0) - (a.creado?.getTime() ?? 0));
}

const idBorrado = (seccion: Seccion, id: string) => `borrar_${seccion}_${id}`;

async function borrarConHistorial(
  seccion: 'ponentes' | 'inscripciones' | 'aliados' | 'organizaciones' | 'sponsors' | 'usuarios',
  id: string,
  registro: string,
) {
  const b = writeBatch(db);
  b.delete(doc(db, seccion, id));
  b.set(
    doc(db, 'historial', idBorrado(seccion, id)),
    asiento({ accion: 'borrar', seccion, registroId: id, registro }),
  );
  await b.commit();
}

export async function listarHistorial(max = 500): Promise<Movimiento[]> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return [{
      id: 'hist-demo-1',
      accion: 'publicar',
      seccion: 'cms',
      registroId: EVENTO_ID,
      registro: 'María López de Área de Marketing editó Cronograma a las 20:45',
      cambios: [{ campo: 'Cronograma', antes: '9 bloques', despues: '9 bloques (horario actualizado)' }],
      uid: 'demo',
      correo: 'marketing@hatun-joven.web.app',
      nombre: 'María López',
      ruta: '/admin/contenido',
      dispositivo: 'Chrome · Windows',
      cuando: new Date(),
    }];
  }
  const snap = await getDocs(query(collection(db, 'historial'), orderBy('cuando', 'desc'), limit(max)));
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, any>;
    return {
      ...data,
      id: d.id,
      cambios: data.cambios ?? [],
      cuando: data.cuando?.toDate ? data.cuando.toDate() : null,
    } as Movimiento;
  });
}

export const borrar = (coleccion: 'inscripciones' | 'aliados', id: string, registro: string) =>
  borrarConHistorial(coleccion, id, registro);

// ===============================================================
// 3. Gestión de Usuarios y Capas (`usuarios/{correo}`)
// ===============================================================

export async function listarUsuarios(): Promise<UsuarioSistema[]> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return [
      { id: ADMIN_EMAIL, correo: ADMIN_EMAIL, nombre: 'Super Admin Principal', rol: 'superadmin', activo: true, aliadoId: null, categoriaAliado: null, inscripcionId: null, uid: null, actualizado: new Date() },
      { id: 'marketing@hatun-joven.web.app', correo: 'marketing@hatun-joven.web.app', nombre: 'María López', rol: 'marketing', activo: true, aliadoId: null, categoriaAliado: null, inscripcionId: null, uid: null, actualizado: new Date() },
      { id: 'alianzas@cajacentro.pe', correo: 'alianzas@cajacentro.pe', nombre: 'Caja Centro', rol: 'aliado', activo: true, aliadoId: 'ali_demo1', categoriaAliado: 'Sponsor Financiero', inscripcionId: null, uid: null, actualizado: new Date() },
      { id: 'luis.huaman@gmail.com', correo: 'luis.huaman@gmail.com', nombre: 'Luis Huamán', rol: 'inscrito', activo: true, aliadoId: null, categoriaAliado: null, inscripcionId: 'hj-2027_demo1', uid: null, actualizado: new Date() },
    ];
  }
  const snap = await getDocs(collection(db, 'usuarios'));
  const lista = snap.docs.map((d) => {
    const data = d.data() as Record<string, any>;
    return {
      id: d.id,
      correo: String(data.correo || d.id),
      nombre: String(data.nombre || d.id),
      rol: (data.rol as RolUsuario) || 'inscrito',
      activo: data.activo === true,
      aliadoId: data.aliadoId ?? null,
      categoriaAliado: data.categoriaAliado ?? null,
      inscripcionId: data.inscripcionId ?? null,
      uid: data.uid ?? null,
      actualizado: data.actualizado?.toDate ? data.actualizado.toDate() : null,
    };
  });
  // Asegurar que la cuenta Super admin inicial siempre sea visible en la lista.
  if (!lista.some((u) => u.correo === ADMIN_EMAIL)) {
    lista.unshift({
      id: ADMIN_EMAIL,
      correo: ADMIN_EMAIL,
      nombre: 'Super Admin Principal',
      rol: 'superadmin',
      activo: true,
      aliadoId: null,
      categoriaAliado: null,
      inscripcionId: null,
      uid: null,
      actualizado: null,
    });
  }
  return lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export async function guardarUsuario(
  antes: UsuarioSistema | null,
  datos: {
    correo: string;
    nombre: string;
    rol: RolUsuario;
    activo: boolean;
    aliadoId?: string | null;
    categoriaAliado?: string | null;
    inscripcionId?: string | null;
    uid?: string | null;
  },
): Promise<void> {
  const correo = normalizarCorreo(datos.correo);
  if (correo === ADMIN_EMAIL && (!datos.activo || datos.rol !== 'superadmin')) {
    throw new Error('La cuenta Super admin principal no puede inhabilitarse ni cambiar de rol.');
  }
  const ref = doc(db, 'usuarios', correo);
  const log = doc(collection(db, 'historial'));
  const cambios: Cambio[] = [];
  if (!antes || antes.nombre !== datos.nombre.trim()) {
    cambios.push({ campo: 'nombre', antes: antes?.nombre ?? '', despues: datos.nombre.trim() });
  }
  if (!antes || antes.rol !== datos.rol) {
    cambios.push({ campo: 'rol', antes: antes ? ROL_LABELS[antes.rol] : '', despues: ROL_LABELS[datos.rol] });
  }
  if (!antes || antes.activo !== datos.activo) {
    cambios.push({
      campo: 'estado',
      antes: antes ? (antes.activo ? 'Habilitado' : 'Inhabilitado') : '',
      despues: datos.activo ? 'Habilitado' : 'Inhabilitado',
    });
  }

  const b = writeBatch(db);
  b.set(ref, {
    correo,
    nombre: datos.nombre.trim(),
    rol: datos.rol,
    activo: datos.activo,
    aliadoId: datos.aliadoId ?? antes?.aliadoId ?? null,
    categoriaAliado: datos.categoriaAliado ?? antes?.categoriaAliado ?? null,
    inscripcionId: datos.inscripcionId ?? antes?.inscripcionId ?? null,
    uid: datos.uid ?? antes?.uid ?? null,
    actualizado: serverTimestamp(),
    cambio: log.id,
  });
  b.set(
    log,
    asiento({
      accion: antes ? 'editar' : 'crear',
      seccion: 'usuarios',
      registroId: correo,
      registro: `${datos.nombre.trim()} (${ROL_LABELS[datos.rol]})`,
      cambios,
    }),
  );
  await b.commit();
}

/** Activa ('Habilitado') o desactiva ('Inhabilitado') un usuario de cualquier capa de inmediato. */
export async function cambiarEstadoUsuario(u: UsuarioSistema, activo: boolean): Promise<void> {
  await guardarUsuario(u, {
    correo: u.correo,
    nombre: u.nombre,
    rol: u.rol,
    activo,
    aliadoId: u.aliadoId,
    categoriaAliado: u.categoriaAliado,
    inscripcionId: u.inscripcionId,
    uid: u.uid,
  });
}

export const borrarUsuario = (u: UsuarioSistema) =>
  borrarConHistorial('usuarios', u.correo, `${u.nombre} (${u.correo})`);

// ===============================================================
// 4. Aliados: Estado Editorial + Activación de Portal al Aprobar
// ===============================================================

/**
 * Cambia el estado editorial de un aliado y, si pasa a 'aprobado' o 'publicado',
 * configura en el mismo batch su acceso al Portal de Aliados (`habilitado` o `inhabilitado`).
 */
export async function actualizarEstadoAliado(
  id: string,
  estadoAnterior: string,
  nuevoEstado: EstadoAliado,
  registro: string,
  opciones?: {
    aliado?: Registro;
    portalHabilitado?: boolean;
  },
): Promise<void> {
  const refAliado = doc(db, 'aliados', id);
  const logAliado = doc(collection(db, 'historial'));
  const b = writeBatch(db);

  const esAprobado = nuevoEstado === 'aprobado' || nuevoEstado === 'publicado';
  const habilitarPortal = esAprobado ? (opciones?.portalHabilitado ?? true) : false;

  const cambiosAliado: Cambio[] = [{ campo: 'estado', antes: estadoAnterior, despues: nuevoEstado }];
  if (opciones?.portalHabilitado !== undefined || !esAprobado) {
    cambiosAliado.push({
      campo: 'portalHabilitado',
      antes: String(opciones?.aliado?.portalHabilitado ?? false),
      despues: habilitarPortal ? 'Habilitado' : 'Inhabilitado',
    });
  }

  b.update(refAliado, {
    estado: nuevoEstado,
    portalHabilitado: habilitarPortal,
    actualizado: serverTimestamp(),
    cambio: logAliado.id,
  });
  b.set(
    logAliado,
    asiento({
      accion: 'editar',
      seccion: 'aliados',
      registroId: id,
      registro,
      cambios: cambiosAliado,
    }),
  );

  // Sincronizar cuenta en `usuarios/{correo}` para el Portal de Aliados (sin tocar cuentas admin/marketing).
  const correoRaw = String(opciones?.aliado?.email ?? opciones?.aliado?.correo ?? '').trim();
  if (correoRaw && correoRaw.includes('@')) {
    const correo = normalizarCorreo(correoRaw);
    if (correo !== ADMIN_EMAIL) {
      const refUser = doc(db, 'usuarios', correo);
      const snapUser = await getDoc(refUser).catch(() => null);
      const existente = snapUser?.exists() ? (snapUser.data() as Record<string, any>) : null;
      const rolExistente = existente?.rol as RolUsuario | undefined;

      // Solo crear o actualizar si no es un miembro interno del equipo (superadmin/admin/marketing).
      if (!rolExistente || rolExistente === 'aliado' || rolExistente === 'inscrito') {
        const logUser = doc(collection(db, 'historial'));
        const nombreContacto =
          String(opciones?.aliado?.nombre_contacto ?? opciones?.aliado?.contacto ?? existente?.nombre ?? correo);
        const categoria = String(opciones?.aliado?.categoria ?? existente?.categoriaAliado ?? '');
        b.set(refUser, {
          correo,
          nombre: corto(nombreContacto, 120),
          rol: 'aliado',
          activo: habilitarPortal,
          aliadoId: id,
          categoriaAliado: categoria || null,
          inscripcionId: existente?.inscripcionId ?? null,
          uid: existente?.uid ?? null,
          actualizado: serverTimestamp(),
          cambio: logUser.id,
        });
        b.set(
          logUser,
          asiento({
            accion: existente ? 'editar' : 'crear',
            seccion: 'usuarios',
            registroId: correo,
            registro: `${corto(nombreContacto, 80)} (Portal Aliado)`,
            cambios: [
              {
                campo: 'acceso_portal',
                antes: existente ? (existente.activo ? 'Habilitado' : 'Inhabilitado') : 'Sin cuenta',
                despues: habilitarPortal ? 'Habilitado' : 'Inhabilitado',
              },
            ],
          }),
        );
      }
    }
  }

  await b.commit();
}

/** Cambia directamente si un aliado ya aprobado tiene su acceso al portal Habilitado o Inhabilitado. */
export async function cambiarAccesoPortalAliado(
  aliado: Registro,
  habilitado: boolean,
  etiqueta: string,
): Promise<void> {
  const estado = (aliado.estado as EstadoAliado) || 'aprobado';
  await actualizarEstadoAliado(aliado.id, estado, estado, etiqueta, {
    aliado,
    portalHabilitado: habilitado,
  });
}

// ===============================================================
// 5. Bandeja de Solicitudes de Cambio (`solicitudes_cambio/{id}`)
// ===============================================================

export type SolicitudCambio = {
  id: string;
  tipo: 'inscrito' | 'aliado';
  eventoId: string;
  registroId: string;
  inscripcionId: string | null;
  categoria: string | null;
  solicitanteUid: string;
  solicitanteCorreo: string;
  solicitanteNombre: string;
  datosActuales: Record<string, any>;
  datosPropuestos: Record<string, any>;
  resumen: string;
  estado: 'pendiente' | 'aprobado' | 'rechazado';
  creado: Date | null;
  resuelto: Date | null;
  resueltoPor: string | null;
  comentarioAdmin: string | null;
};

export async function listarSolicitudesCambio(): Promise<SolicitudCambio[]> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return [
      {
        id: 'sol_demo_1',
        tipo: 'inscrito',
        eventoId: EVENTO_ID,
        registroId: 'demo1',
        inscripcionId: 'hj-2027_demo1',
        categoria: null,
        solicitanteUid: 'demo1',
        solicitanteCorreo: 'luis.huaman@gmail.com',
        solicitanteNombre: 'Luis Alberto Huamán Quispe',
        datosActuales: { colegio: 'I.E. San José de Jauja', celular: '964123456' },
        datosPropuestos: { colegio: 'UNCP · Ingeniería de Sistemas', celular: '964123456' },
        resumen: 'Actualización de datos personales (colegio)',
        estado: 'pendiente',
        creado: new Date(),
        resuelto: null,
        resueltoPor: null,
        comentarioAdmin: null,
      },
      {
        id: 'sol_demo_2',
        tipo: 'aliado',
        eventoId: EVENTO_ID,
        registroId: 'ali_demo1',
        inscripcionId: null,
        categoria: 'Sponsor Financiero',
        solicitanteUid: 'demo_ali',
        solicitanteCorreo: 'alianzas@cajacentro.pe',
        solicitanteNombre: 'Caja Centro',
        datosActuales: { nombre_contacto: 'Carla Mendoza', detalles_categoria: { rango_aporte: 'Impulso' } },
        datosPropuestos: { nombre_contacto: 'Carla Mendoza', detalles_categoria: { rango_aporte: 'Principal' } },
        resumen: 'Actualización de ficha de Sponsor Financiero (Caja Centro)',
        estado: 'pendiente',
        creado: new Date(),
        resuelto: null,
        resueltoPor: null,
        comentarioAdmin: null,
      },
    ];
  }
  const snap = await getDocs(collection(db, 'solicitudes_cambio'));
  return snap.docs
    .map((d) => {
      const data = d.data() as Record<string, any>;
      return {
        id: d.id,
        tipo: data.tipo as 'inscrito' | 'aliado',
        eventoId: String(data.eventoId || EVENTO_ID),
        registroId: String(data.registroId || ''),
        inscripcionId: data.inscripcionId ?? null,
        categoria: data.categoria ?? null,
        solicitanteUid: String(data.solicitanteUid || ''),
        solicitanteCorreo: String(data.solicitanteCorreo || ''),
        solicitanteNombre: String(data.solicitanteNombre || ''),
        datosActuales: (data.datosActuales as Record<string, any>) ?? {},
        datosPropuestos: (data.datosPropuestos as Record<string, any>) ?? {},
        resumen: String(data.resumen || ''),
        estado: (data.estado as 'pendiente' | 'aprobado' | 'rechazado') || 'pendiente',
        creado: data.creado?.toDate ? data.creado.toDate() : null,
        resuelto: data.resuelto?.toDate ? data.resuelto.toDate() : null,
        resueltoPor: data.resueltoPor ?? null,
        comentarioAdmin: data.comentarioAdmin ?? null,
      };
    })
    .sort((a, b) => (b.creado?.getTime() ?? 0) - (a.creado?.getTime() ?? 0));
}

/**
 * Aprueba o rechaza una solicitud de cambio enviada por un Inscrito o un Aliado.
 * Si se aprueba, actualiza atómicamente la ficha oficial para que el cambio sea visible en el sistema y en Marketing.
 */
export async function resolverSolicitudCambio(
  sol: SolicitudCambio,
  decision: 'aprobado' | 'rechazado',
  comentarioAdmin = '',
): Promise<void> {
  const u = obtenerAuth()?.currentUser;
  if (!u || !u.email) throw new Error('Sin sesión activa.');
  const adminCorreo = normalizarCorreo(u.email);

  const b = writeBatch(db);
  const refSol = doc(db, 'solicitudes_cambio', sol.id);
  const logSol = doc(collection(db, 'historial'));

  const diffs: Cambio[] = Object.keys(sol.datosPropuestos)
    .filter((k) => JSON.stringify(sol.datosActuales[k] ?? '') !== JSON.stringify(sol.datosPropuestos[k] ?? ''))
    .slice(0, 25)
    .map((k) => ({
      campo: k,
      antes: typeof sol.datosActuales[k] === 'object' ? JSON.stringify(sol.datosActuales[k]) : String(sol.datosActuales[k] ?? ''),
      despues: typeof sol.datosPropuestos[k] === 'object' ? JSON.stringify(sol.datosPropuestos[k]) : String(sol.datosPropuestos[k] ?? ''),
    }));

  if (decision === 'aprobado') {
    if (sol.tipo === 'inscrito') {
      const p = sol.datosPropuestos;
      const datosPersonales = {
        nombres: String(p.nombres ?? '').trim(),
        apellidoPaterno: String(p.apellidoPaterno ?? '').trim(),
        apellidoMaterno: String(p.apellidoMaterno ?? '').trim(),
        edad: Number(p.edad),
        colegio: String(p.colegio ?? '').trim(),
        celular: String(p.celular ?? '').trim(),
      };

      // 1. Actualizar perfil `participantes/{uid}` si existe
      const refPart = doc(db, 'participantes', sol.registroId);
      const snapPart = await getDoc(refPart);
      if (snapPart.exists()) {
        const logPart = doc(collection(db, 'historial'));
        b.update(refPart, {
          ...datosPersonales,
          actualizado: serverTimestamp(),
          cambio: logPart.id,
        });
        b.set(
          logPart,
          asiento({
            accion: 'aprobar',
            seccion: 'participantes',
            registroId: sol.registroId,
            registro: `${datosPersonales.nombres} ${datosPersonales.apellidoPaterno}`,
            cambios: diffs,
          }),
        );
      }

      // 2. Actualizar inscripción `inscripciones/{inscripcionId}` si existe (visible para Marketing y Admin)
      const insId = sol.inscripcionId || `${EVENTO_ID}_${sol.registroId}`;
      const refIns = doc(db, 'inscripciones', insId);
      const snapIns = await getDoc(refIns);
      if (snapIns.exists()) {
        const logIns = doc(collection(db, 'historial'));
        b.update(refIns, {
          ...datosPersonales,
          ...(datosPersonales.edad < 14 ? { autorizacionAdulto: true } : {}),
          actualizado: serverTimestamp(),
          cambio: logIns.id,
        });
        b.set(
          logIns,
          asiento({
            accion: 'aprobar',
            seccion: 'inscripciones',
            registroId: insId,
            registro: `Inscripción · ${datosPersonales.edad} años · ${datosPersonales.colegio}`,
            cambios: diffs,
          }),
        );
      }
    } else if (sol.tipo === 'aliado') {
      const refAli = doc(db, 'aliados', sol.registroId);
      const snapAli = await getDoc(refAli);
      if (!snapAli.exists()) throw new Error('La ficha del aliado ya no existe.');
      const actual = snapAli.data() as Record<string, any>;
      const p = sol.datosPropuestos;
      const logAli = doc(collection(db, 'historial'));

      b.update(refAli, {
        nombre_contacto: String(p.nombre_contacto ?? actual.nombre_contacto).trim(),
        telefono: String(p.telefono ?? actual.telefono).trim(),
        vinculo_jauja: p.vinculo_jauja !== undefined ? (p.vinculo_jauja || null) : (actual.vinculo_jauja ?? null),
        detalles_categoria: p.detalles_categoria ?? actual.detalles_categoria,
        actualizado: serverTimestamp(),
        cambio: logAli.id,
      });
      b.set(
        logAli,
        asiento({
          accion: 'aprobar',
          seccion: 'aliados',
          registroId: sol.registroId,
          registro: `${sol.categoria ?? actual.categoria} · ${sol.solicitanteNombre}`,
          cambios: diffs,
        }),
      );
    }
  }

  b.update(refSol, {
    estado: decision,
    resuelto: serverTimestamp(),
    resueltoPor: adminCorreo,
    comentarioAdmin: comentarioAdmin.trim() || null,
    cambio: logSol.id,
  });
  b.set(
    logSol,
    asiento({
      accion: decision === 'aprobado' ? 'aprobar' : 'rechazar',
      seccion: 'solicitudes_cambio',
      registroId: sol.id,
      registro: `${sol.tipo === 'aliado' ? 'Aliado' : 'Inscrito'} · ${sol.solicitanteNombre}`,
      cambios: [
        { campo: 'estado', antes: 'pendiente', despues: decision },
        ...(comentarioAdmin.trim() ? [{ campo: 'comentario', antes: '', despues: comentarioAdmin.trim() }] : []),
      ],
    }),
  );

  await b.commit();
}

// ===============================================================
// 6. Métricas Públicas Anonimizadas (`metricas_publicas/hj-2027`)
// ===============================================================

export type MetricasPublicasEvento = {
  eventoId: string;
  totalInscritos: number;
  inscritosRangoObjetivo: number;
  compartenConAliados: number;
  inscritosUltimaSemana: number;
  porEdad: {
    menor14: number;
    de14a17: number;
    de18a20: number;
    mayor20: number;
  };
  inscripcionesPorSemana: { semana: string; total: number }[];
  totalAliados: number;
  aliadosAprobados: number;
  aliadosPublicados: number;
  aliadosPorCategoria: Record<string, number>;
  ponentesConfirmados: number;
  sincronizado: Date | null;
  sincronizadoPor: string | null;
};

export async function leerMetricasPublicas(): Promise<MetricasPublicasEvento | null> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return {
      eventoId: EVENTO_ID,
      totalInscritos: 342,
      inscritosRangoObjetivo: 298,
      compartenConAliados: 215,
      inscritosUltimaSemana: 46,
      porEdad: { menor14: 16, de14a17: 184, de18a20: 114, mayor20: 28 },
      inscripcionesPorSemana: [{ semana: '2 Dic', total: 124 }],
      totalAliados: 24,
      aliadosAprobados: 18,
      aliadosPublicados: 12,
      aliadosPorCategoria: { 'Sponsor Financiero': 5 },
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

/**
 * Botón «Sincronizar métricas» (Plan Spark, sin Cloud Functions):
 * Calcula exclusivamente totales y series anonimizadas (cero datos personales) para el Portal de Aliados.
 */
export async function sincronizarMetricasPublicas(): Promise<MetricasPublicasEvento> {
  const u = obtenerAuth()?.currentUser;
  if (!u || !u.email) throw new Error('Sin sesión activa.');
  const correo = normalizarCorreo(u.email);

  const [inscripciones, aliados, ponentes] = await Promise.all([
    listar('inscripciones'),
    listar('aliados'),
    listarPonentes(),
  ]);

  const DIA = 864e5;
  const hace7Dias = Date.now() - 7 * DIA;
  const edad = (r: Registro) => Number(r.edad ?? 0);

  const lunes = (t: number) => {
    const f = new Date(t);
    f.setHours(0, 0, 0, 0);
    f.setDate(f.getDate() - ((f.getDay() + 6) % 7));
    return f.getTime();
  };
  const fechas = inscripciones.map((r) => r.creado?.getTime()).filter((t): t is number => !!t);
  const inscripcionesPorSemana: { semana: string; total: number }[] = [];
  if (fechas.length) {
    const hoy = lunes(Date.now());
    const inicio = Math.max(lunes(Math.min(...fechas)), hoy - 11 * 7 * DIA);
    for (const f = new Date(inicio); f.getTime() <= hoy; f.setDate(f.getDate() + 7)) {
      const t = f.getTime();
      const fin = new Date(t);
      fin.setDate(fin.getDate() + 7);
      const semana = f.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace('.', '');
      inscripcionesPorSemana.push({
        semana,
        total: fechas.filter((x) => x >= t && x < fin.getTime()).length,
      });
    }
  }

  const aliadosActivos = aliados.filter((a) => ['aprobado', 'publicado'].includes(String(a.estado ?? '')));
  const aliadosPorCategoria: Record<string, number> = {};
  for (const cat of CATEGORIAS_ALIADO) {
    aliadosPorCategoria[cat] = aliadosActivos.filter((a) => String(a.categoria ?? '') === cat).length;
  }

  const payload = {
    eventoId: EVENTO_ID,
    totalInscritos: inscripciones.length,
    inscritosRangoObjetivo: inscripciones.filter((r) => edad(r) >= 14 && edad(r) <= 20).length,
    compartenConAliados: inscripciones.filter((r) => Boolean(r.compartirAliados)).length,
    inscritosUltimaSemana: inscripciones.filter((r) => !!r.creado && r.creado.getTime() >= hace7Dias).length,
    porEdad: {
      menor14: inscripciones.filter((r) => edad(r) < 14).length,
      de14a17: inscripciones.filter((r) => edad(r) >= 14 && edad(r) <= 17).length,
      de18a20: inscripciones.filter((r) => edad(r) >= 18 && edad(r) <= 20).length,
      mayor20: inscripciones.filter((r) => edad(r) > 20).length,
    },
    inscripcionesPorSemana,
    totalAliados: aliados.length,
    aliadosAprobados: aliadosActivos.length,
    aliadosPublicados: aliados.filter((a) => String(a.estado ?? '') === 'publicado').length,
    aliadosPorCategoria,
    ponentesConfirmados: ponentes.filter((p) => p.publicar).length,
  };

  const ref = doc(db, 'metricas_publicas', EVENTO_ID);
  const log = doc(collection(db, 'historial'));
  const b = writeBatch(db);
  b.set(ref, {
    ...payload,
    sincronizado: serverTimestamp(),
    sincronizadoPor: correo,
    cambio: log.id,
  });
  b.set(
    log,
    asiento({
      accion: 'sincronizar',
      seccion: 'metricas_publicas',
      registroId: EVENTO_ID,
      registro: `KPIs sincronizados (${payload.totalInscritos} inscritos · ${payload.aliadosAprobados} aliados)`,
      cambios: [
        { campo: 'totalInscritos', antes: '', despues: String(payload.totalInscritos) },
        { campo: 'aliadosAprobados', antes: '', despues: String(payload.aliadosAprobados) },
      ],
    }),
  );
  await b.commit();

  return {
    ...payload,
    sincronizado: new Date(),
    sincronizadoPor: correo,
  };
}

// ===============================================================
// 7. CMS de Marketing + Publicación en Web + Notificaciones Admin
// ===============================================================

export type NotificacionAdmin = {
  id: string;
  tipo: 'publicacion_web' | 'sistema';
  mensaje: string;
  autorUid: string;
  autorCorreo: string;
  autorNombre: string;
  area: string;
  secciones: string[];
  cambios: Cambio[];
  leida: boolean;
  cuando: Date | null;
  leidaEn: Date | null;
  leidaPor: string | null;
};

function normalizarCms(raw: Record<string, any> | null): ContenidoCms {
  const base = contenidoCmsBase(EVENTO_ID);
  if (!raw) return base;
  return {
    eventoId: EVENTO_ID,
    hero: { ...base.hero, ...(raw.hero ?? {}) },
    encuentro: {
      ...base.encuentro,
      ...(raw.encuentro ?? {}),
      zonas: Array.isArray(raw.encuentro?.zonas) ? raw.encuentro.zonas : base.encuentro.zonas,
    },
    impacto: {
      ...base.impacto,
      ...(raw.impacto ?? {}),
      cifras: Array.isArray(raw.impacto?.cifras) ? raw.impacto.cifras : base.impacto.cifras,
    },
    cronograma: {
      ...base.cronograma,
      ...(raw.cronograma ?? {}),
      bloques: Array.isArray(raw.cronograma?.bloques) ? raw.cronograma.bloques : base.cronograma.bloques,
    },
    preguntas: {
      ...base.preguntas,
      ...(raw.preguntas ?? {}),
      items: Array.isArray(raw.preguntas?.items) ? raw.preguntas.items : base.preguntas.items,
    },
    contacto: {
      ...base.contacto,
      ...(raw.contacto ?? {}),
      redes: Array.isArray(raw.contacto?.redes) ? raw.contacto.redes : base.contacto.redes,
    },
    sponsorsPublicados: Array.isArray(raw.sponsorsPublicados) ? raw.sponsorsPublicados : [],
    ponentesPublicados: Array.isArray(raw.ponentesPublicados) ? raw.ponentesPublicados : [],
  };
}

export async function leerCmsBorrador(): Promise<{ contenido: ContenidoCms; existe: boolean; actualizado: Date | null; actualizadoNombre: string }> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return { contenido: contenidoCmsBase(EVENTO_ID), existe: false, actualizado: new Date(), actualizadoNombre: 'Vista Local' };
  }
  const snap = await getDoc(doc(db, 'cms_borrador', EVENTO_ID));
  if (!snap.exists()) {
    const pub = await leerCmsPublicado();
    return { contenido: pub.contenido, existe: false, actualizado: pub.publicado, actualizadoNombre: pub.publicadoNombre };
  }
  const d = snap.data() as Record<string, any>;
  return {
    contenido: normalizarCms(d),
    existe: true,
    actualizado: d.actualizado?.toDate ? d.actualizado.toDate() : null,
    actualizadoNombre: String(d.actualizadoNombre || d.actualizadoPor || ''),
  };
}

export async function leerCmsPublicado(): Promise<{ contenido: ContenidoCms; existe: boolean; publicado: Date | null; publicadoNombre: string }> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return { contenido: contenidoCmsBase(EVENTO_ID), existe: true, publicado: new Date(), publicadoNombre: 'María López (Marketing)' };
  }
  const snap = await getDoc(doc(db, 'cms_publicado', EVENTO_ID));
  if (!snap.exists()) {
    return { contenido: contenidoCmsBase(EVENTO_ID), existe: false, publicado: null, publicadoNombre: '' };
  }
  const d = snap.data() as Record<string, any>;
  return {
    contenido: normalizarCms(d),
    existe: true,
    publicado: d.publicado?.toDate ? d.publicado.toDate() : null,
    publicadoNombre: String(d.publicadoNombre || d.publicadoPor || ''),
  };
}

/** Detecta qué secciones del CMS cambiaron entre la versión publicada actual y la nueva versión. */
export function detectarCambiosCms(antes: ContenidoCms, despues: ContenidoCms): { secciones: string[]; cambios: Cambio[] } {
  const secciones: string[] = [];
  const cambios: Cambio[] = [];

  const revisar = (etiqueta: string, a: unknown, b: unknown, resumenAntes: string, resumenDespues: string) => {
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      secciones.push(etiqueta);
      cambios.push({ campo: etiqueta, antes: corto(resumenAntes, 260), despues: corto(resumenDespues, 260) });
    }
  };

  revisar(
    'Cronograma',
    antes.cronograma,
    despues.cronograma,
    `${antes.cronograma.bloques.length} bloques (${antes.cronograma.titulo})`,
    `${despues.cronograma.bloques.length} bloques (${despues.cronograma.titulo})`,
  );
  revisar(
    'Logos de Sponsors y Aliados',
    antes.sponsorsPublicados,
    despues.sponsorsPublicados,
    `${antes.sponsorsPublicados.filter((s) => s.visible).length} logos visibles`,
    `${despues.sponsorsPublicados.filter((s) => s.visible).length} logos visibles`,
  );
  revisar(
    'Ponentes en la web',
    antes.ponentesPublicados,
    despues.ponentesPublicados,
    `${antes.ponentesPublicados.filter((p) => p.visible).length} ponentes visibles`,
    `${despues.ponentesPublicados.filter((p) => p.visible).length} ponentes visibles`,
  );
  revisar('Portada (Hero)', antes.hero, despues.hero, antes.hero.bajada, despues.hero.bajada);
  revisar(
    'Datos del Encuentro',
    antes.encuentro,
    despues.encuentro,
    `${antes.encuentro.horario} · ${antes.encuentro.zonas.length} zonas`,
    `${despues.encuentro.horario} · ${despues.encuentro.zonas.length} zonas`,
  );
  revisar(
    'Cifras de Impacto',
    antes.impacto,
    despues.impacto,
    antes.impacto.cifras.map((c) => `${c.prefijo}${c.valor}${c.sufijo} ${c.label}`).join(', '),
    despues.impacto.cifras.map((c) => `${c.prefijo}${c.valor}${c.sufijo} ${c.label}`).join(', '),
  );
  revisar(
    'Preguntas frecuentes',
    antes.preguntas,
    despues.preguntas,
    `${antes.preguntas.items.length} preguntas`,
    `${despues.preguntas.items.length} preguntas`,
  );
  revisar(
    'Canales de Contacto',
    antes.contacto,
    despues.contacto,
    `${antes.contacto.correo} · ${antes.contacto.whatsapp || 'sin WhatsApp'}`,
    `${despues.contacto.correo} · ${despues.contacto.whatsapp || 'sin WhatsApp'}`,
  );

  return { secciones, cambios };
}

/** Guarda el borrador del CMS sin actualizar todavía la página web pública. */
export async function guardarCmsBorrador(contenido: ContenidoCms): Promise<void> {
  const u = obtenerAuth()?.currentUser;
  if (!u || !u.email) throw new Error('Sin sesión activa.');
  const correo = normalizarCorreo(u.email);
  const nombre = sesionActual?.nombre || u.displayName || correo.split('@')[0];

  const ref = doc(db, 'cms_borrador', EVENTO_ID);
  const log = doc(collection(db, 'historial'));
  const b = writeBatch(db);

  b.set(ref, {
    eventoId: EVENTO_ID,
    hero: contenido.hero,
    encuentro: contenido.encuentro,
    impacto: contenido.impacto,
    cronograma: contenido.cronograma,
    preguntas: contenido.preguntas,
    contacto: contenido.contacto,
    sponsorsPublicados: contenido.sponsorsPublicados,
    ponentesPublicados: contenido.ponentesPublicados,
    actualizado: serverTimestamp(),
    actualizadoPor: correo,
    actualizadoNombre: corto(nombre, 120),
    cambio: log.id,
  });
  b.set(
    log,
    asiento({
      accion: 'editar',
      seccion: 'cms',
      registroId: EVENTO_ID,
      registro: 'Borrador del CMS web guardado',
      cambios: [],
    }),
  );
  await b.commit();
}

/**
 * Publica los cambios en la página web pública (`cms_publicado/hj-2027`),
 * sincroniza el borrador, registra la auditoría en `historial` y envía una
 * notificación inmediata al panel de Administradores indicando usuario, área, secciones y hora.
 */
export async function publicarCmsEnWeb(contenido: ContenidoCms): Promise<{ mensaje: string; secciones: string[] }> {
  const u = obtenerAuth()?.currentUser;
  if (!u || !u.email) throw new Error('Sin sesión activa.');
  const correo = normalizarCorreo(u.email);
  const nombre = sesionActual?.nombre || u.displayName || correo.split('@')[0];
  const area = sesionActual?.esMarketing ? 'Área de Marketing' : 'Administración';

  const actualPub = await leerCmsPublicado();
  const { secciones: detectadas, cambios } = detectarCambiosCms(actualPub.contenido, contenido);
  const secciones = detectadas.length ? detectadas : ['Contenido general de la web'];

  const hora = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  const listaSecciones = secciones.join(', ');
  const mensaje = corto(`${nombre} de ${area} editó ${listaSecciones} a las ${hora}`, 390);

  const refBorrador = doc(db, 'cms_borrador', EVENTO_ID);
  const refPub = doc(db, 'cms_publicado', EVENTO_ID);
  const logBorrador = doc(collection(db, 'historial'));
  const logPub = doc(collection(db, 'historial'));
  const refNotif = doc(collection(db, 'notificaciones_admin'));

  const payload = {
    eventoId: EVENTO_ID,
    hero: contenido.hero,
    encuentro: contenido.encuentro,
    impacto: contenido.impacto,
    cronograma: contenido.cronograma,
    preguntas: contenido.preguntas,
    contacto: contenido.contacto,
    sponsorsPublicados: contenido.sponsorsPublicados,
    ponentesPublicados: contenido.ponentesPublicados,
  };

  const b = writeBatch(db);

  b.set(refBorrador, {
    ...payload,
    actualizado: serverTimestamp(),
    actualizadoPor: correo,
    actualizadoNombre: corto(nombre, 120),
    cambio: logBorrador.id,
  });
  b.set(
    logBorrador,
    asiento({
      accion: 'editar',
      seccion: 'cms',
      registroId: EVENTO_ID,
      registro: 'Borrador sincronizado al publicar',
      cambios,
    }),
  );

  b.set(refPub, {
    ...payload,
    publicado: serverTimestamp(),
    publicadoPor: correo,
    publicadoNombre: corto(nombre, 120),
    cambio: logPub.id,
    notificacionId: refNotif.id,
  });
  b.set(
    logPub,
    asiento({
      accion: 'publicar',
      seccion: 'cms',
      registroId: EVENTO_ID,
      registro: mensaje,
      cambios,
    }),
  );

  b.set(refNotif, {
    tipo: 'publicacion_web',
    mensaje,
    autorUid: u.uid,
    autorCorreo: correo,
    autorNombre: corto(nombre, 120),
    area,
    secciones: secciones.slice(0, 15),
    cambios: cambios.slice(0, 30),
    leida: false,
    cuando: serverTimestamp(),
  });

  await b.commit();
  return { mensaje, secciones };
}

export async function listarNotificacionesAdmin(max = 60): Promise<NotificacionAdmin[]> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return [{
      id: 'not_demo_1',
      tipo: 'publicacion_web',
      mensaje: 'María López de Área de Marketing editó Cronograma y Logos de Sponsors a las 20:45',
      autorUid: 'demo_mkt',
      autorCorreo: 'marketing@hatun-joven.web.app',
      autorNombre: 'María López',
      area: 'Área de Marketing',
      secciones: ['Cronograma', 'Logos de Sponsors y Aliados'],
      cambios: [{ campo: 'Cronograma', antes: '11:00 – 11:45', despues: '11:15 – 12:00 (Dinámica del Pasaporte)' }],
      leida: false,
      cuando: new Date(),
      leidaEn: null,
      leidaPor: null,
    }];
  }
  const snap = await getDocs(query(collection(db, 'notificaciones_admin'), orderBy('cuando', 'desc'), limit(max)));
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, any>;
    return {
      id: d.id,
      tipo: (data.tipo as 'publicacion_web' | 'sistema') || 'publicacion_web',
      mensaje: String(data.mensaje || ''),
      autorUid: String(data.autorUid || ''),
      autorCorreo: String(data.autorCorreo || ''),
      autorNombre: String(data.autorNombre || ''),
      area: String(data.area || ''),
      secciones: Array.isArray(data.secciones) ? data.secciones : [],
      cambios: Array.isArray(data.cambios) ? data.cambios : [],
      leida: data.leida === true,
      cuando: data.cuando?.toDate ? data.cuando.toDate() : null,
      leidaEn: data.leidaEn?.toDate ? data.leidaEn.toDate() : null,
      leidaPor: data.leidaPor ?? null,
    };
  });
}

export async function marcarNotificacionLeida(id: string): Promise<void> {
  const u = obtenerAuth()?.currentUser;
  if (!u || !u.email) return;
  await updateDoc(doc(db, 'notificaciones_admin', id), {
    leida: true,
    leidaEn: serverTimestamp(),
    leidaPor: normalizarCorreo(u.email),
  });
}

export async function marcarTodasNotificacionesLeidas(ids: string[]): Promise<void> {
  const u = obtenerAuth()?.currentUser;
  if (!u || !u.email || !ids.length) return;
  const correo = normalizarCorreo(u.email);
  const b = writeBatch(db);
  for (const id of ids.slice(0, 50)) {
    b.update(doc(db, 'notificaciones_admin', id), {
      leida: true,
      leidaEn: serverTimestamp(),
      leidaPor: correo,
    });
  }
  await b.commit();
}

// ===============================================================
// 8. Data Room del Event Hub: Ponentes, Organizaciones, Sponsors y Finanzas
// ===============================================================

const valorStr = (v: unknown) => (typeof v === 'boolean' ? (v ? 'Sí' : 'No') : String(v ?? ''));

function diffsObjeto<T extends Record<string, unknown>>(
  campos: readonly (keyof T)[],
  antes: T | null,
  despues: T,
): Cambio[] {
  return campos
    .filter((k) => valorStr(antes?.[k]) !== valorStr(despues[k]))
    .map((k) => ({
      campo: String(k),
      antes: antes ? valorStr(antes[k]) : '',
      despues: valorStr(despues[k]),
    }));
}

// ---------- Ponentes ----------
export const CAMPOS_PONENTE = [
  'nombres',
  'apellidos',
  'cargo',
  'organizacion',
  'foto',
  'linkedin',
  'bio',
  'participa',
  'tema',
  'publicar',
  'correo',
  'telefono',
  'notas',
] as const;
export type PonenteDatos = { [K in (typeof CAMPOS_PONENTE)[number]]: K extends 'publicar' ? boolean : string };
export type Ponente = PonenteDatos & { id: string };

export async function listarPonentes(): Promise<Ponente[]> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return [{
      id: 'pon_demo_1',
      nombres: 'Rodrigo',
      apellidos: 'Vega Solís',
      cargo: 'Tech Lead',
      organizacion: 'Startup Perú',
      foto: '',
      linkedin: 'https://linkedin.com',
      bio: 'Ingeniero jaujino liderando equipos de software.',
      participa: 'Charla',
      tema: 'De Jauja al mundo tecnológico',
      publicar: true,
      correo: 'rodrigo@ejemplo.pe',
      telefono: '964000111',
      notas: '',
    }];
  }
  const snap = await getDocs(collection(db, 'ponentes'));
  return snap.docs.map((d) => ({ ...(d.data() as PonenteDatos), id: d.id }));
}

const nombrePonente = (p: PonenteDatos) => `${p.nombres} ${p.apellidos}`.trim();
export const cambiosPonente = (antes: PonenteDatos | null, despues: PonenteDatos): Cambio[] =>
  diffsObjeto(CAMPOS_PONENTE, antes, despues);

export async function guardarPonente(antes: Ponente | null, p: PonenteDatos): Promise<string> {
  const ref = antes ? doc(db, 'ponentes', antes.id) : doc(collection(db, 'ponentes'));
  const log = doc(collection(db, 'historial'));
  const b = writeBatch(db);
  b.set(ref, { ...p, eventoId: EVENTO_ID, actualizado: serverTimestamp(), cambio: log.id });
  b.set(
    log,
    asiento({
      accion: antes ? 'editar' : 'crear',
      seccion: 'ponentes',
      registroId: ref.id,
      registro: nombrePonente(p),
      cambios: cambiosPonente(antes, p),
    }),
  );
  await b.commit();
  return ref.id;
}

export const borrarPonente = (p: Ponente) => borrarConHistorial('ponentes', p.id, nombrePonente(p));

// ---------- Organizaciones ----------
export const CAMPOS_ORG = ['nombre', 'tipo', 'sector', 'web', 'logo', 'contacto', 'descripcion', 'notas'] as const;
export type OrganizacionDatos = { [K in (typeof CAMPOS_ORG)[number]]: string };
export type Organizacion = OrganizacionDatos & { id: string };

export async function listarOrganizaciones(): Promise<Organizacion[]> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return [{ id: 'org_1', nombre: 'Caja Centro', tipo: 'Empresa', sector: 'Finanzas', web: 'https://cajacentro.pe', logo: '', contacto: 'Carla Mendoza', descripcion: 'Aliado financiero regional', notas: '' }];
  }
  const snap = await getDocs(collection(db, 'organizaciones'));
  return snap.docs
    .map((d) => ({ ...(d.data() as OrganizacionDatos), id: d.id }))
    .sort((a, b) => (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es'));
}

export async function guardarOrganizacion(antes: Organizacion | null, d: OrganizacionDatos): Promise<string> {
  const ref = antes ? doc(db, 'organizaciones', antes.id) : doc(collection(db, 'organizaciones'));
  const log = doc(collection(db, 'historial'));
  const b = writeBatch(db);
  b.set(ref, { ...d, eventoId: EVENTO_ID, actualizado: serverTimestamp(), cambio: log.id });
  b.set(
    log,
    asiento({
      accion: antes ? 'editar' : 'crear',
      seccion: 'organizaciones',
      registroId: ref.id,
      registro: d.nombre,
      cambios: diffsObjeto(CAMPOS_ORG, antes, d),
    }),
  );
  await b.commit();
  return ref.id;
}

export const borrarOrganizacion = (o: Organizacion) => borrarConHistorial('organizaciones', o.id, o.nombre);

// ---------- Sponsors ----------
export const CAMPOS_SPONSOR = [
  'organizacionId',
  'organizacion',
  'postulacion',
  'contacto',
  'correo',
  'telefono',
  'estado',
  'colaboracion',
  'comprometido',
  'especie',
  'valorEspecie',
  'propuesta',
  'notas',
] as const;

export type SponsorDatos = {
  organizacionId: string;
  organizacion: string;
  postulacion: string;
  contacto: string;
  correo: string;
  telefono: string;
  estado: string;
  colaboracion: string;
  comprometido: number;
  especie: string;
  valorEspecie: number;
  propuesta: string;
  notas: string;
};
export type Sponsor = SponsorDatos & { id: string };

export async function listarSponsors(): Promise<Sponsor[]> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return [{ id: 'sp_1', organizacionId: 'org_1', organizacion: 'Caja Centro', postulacion: 'ali_demo1', contacto: 'Carla Mendoza', correo: 'alianzas@cajacentro.pe', telefono: '964987654', estado: 'Confirmado', colaboracion: 'Monetario', comprometido: 5000, especie: '', valorEspecie: 0, propuesta: '', notas: '' }];
  }
  const snap = await getDocs(collection(db, 'sponsors'));
  return snap.docs
    .map((d) => {
      const x = d.data() as Record<string, any>;
      return {
        id: d.id,
        organizacionId: String(x.organizacionId ?? ''),
        organizacion: String(x.organizacion ?? ''),
        postulacion: String(x.postulacion ?? ''),
        contacto: String(x.contacto ?? ''),
        correo: String(x.correo ?? ''),
        telefono: String(x.telefono ?? ''),
        estado: String(x.estado ?? 'En conversación'),
        colaboracion: String(x.colaboracion ?? 'Monetario'),
        comprometido: Number(x.comprometido ?? 0),
        especie: String(x.especie ?? ''),
        valorEspecie: Number(x.valorEspecie ?? 0),
        propuesta: String(x.propuesta ?? ''),
        notas: String(x.notas ?? ''),
      };
    })
    .sort((a, b) => a.organizacion.localeCompare(b.organizacion, 'es'));
}

export async function guardarSponsor(antes: Sponsor | null, d: SponsorDatos): Promise<string> {
  const ref = antes ? doc(db, 'sponsors', antes.id) : doc(collection(db, 'sponsors'));
  const log = doc(collection(db, 'historial'));
  const b = writeBatch(db);
  b.set(ref, {
    ...d,
    comprometido: Number(d.comprometido || 0),
    valorEspecie: Number(d.valorEspecie || 0),
    eventoId: EVENTO_ID,
    actualizado: serverTimestamp(),
    cambio: log.id,
  });
  b.set(
    log,
    asiento({
      accion: antes ? 'editar' : 'crear',
      seccion: 'sponsors',
      registroId: ref.id,
      registro: d.organizacion,
      cambios: diffsObjeto(CAMPOS_SPONSOR, antes, d),
    }),
  );
  await b.commit();
  return ref.id;
}

export const borrarSponsor = (s: Sponsor) => borrarConHistorial('sponsors', s.id, s.organizacion);

// ---------- Finanzas: Ingresos y Gastos (sin borrado físico, solo 'Anulado') ----------
export const CAMPOS_INGRESO = [
  'concepto',
  'categoria',
  'sponsorId',
  'sponsor',
  'monto',
  'fecha',
  'estado',
  'medio',
  'enlace',
  'notas',
] as const;

export type IngresoDatos = {
  concepto: string;
  categoria: string;
  sponsorId: string;
  sponsor: string;
  monto: number;
  fecha: string;
  estado: string;
  medio: string;
  enlace: string;
  notas: string;
};
export type Ingreso = IngresoDatos & { id: string };

export async function listarIngresos(): Promise<Ingreso[]> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return [{ id: 'ing_1', concepto: 'Aporte principal Caja Centro', categoria: 'Sponsors', sponsorId: 'sp_1', sponsor: 'Caja Centro', monto: 3500, fecha: '2026-12-01', estado: 'Recibido', medio: 'Transferencia', enlace: '', notas: '' }];
  }
  const snap = await getDocs(collection(db, 'ingresos'));
  return snap.docs
    .map((d) => {
      const x = d.data() as Record<string, any>;
      return {
        id: d.id,
        concepto: String(x.concepto ?? ''),
        categoria: String(x.categoria ?? 'Otros ingresos'),
        sponsorId: String(x.sponsorId ?? ''),
        sponsor: String(x.sponsor ?? ''),
        monto: Number(x.monto ?? 0),
        fecha: String(x.fecha ?? ''),
        estado: String(x.estado ?? 'Comprometido'),
        medio: String(x.medio ?? ''),
        enlace: String(x.enlace ?? ''),
        notas: String(x.notas ?? ''),
      };
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export async function guardarIngreso(antes: Ingreso | null, d: IngresoDatos): Promise<string> {
  const ref = antes ? doc(db, 'ingresos', antes.id) : doc(collection(db, 'ingresos'));
  const log = doc(collection(db, 'historial'));
  const b = writeBatch(db);
  b.set(ref, {
    ...d,
    monto: Number(d.monto || 0),
    eventoId: EVENTO_ID,
    actualizado: serverTimestamp(),
    cambio: log.id,
  });
  b.set(
    log,
    asiento({
      accion: antes ? 'editar' : 'crear',
      seccion: 'ingresos',
      registroId: ref.id,
      registro: `${d.concepto} (S/ ${Number(d.monto || 0).toFixed(2)})`,
      cambios: diffsObjeto(CAMPOS_INGRESO, antes, d),
    }),
  );
  await b.commit();
  return ref.id;
}

export const CAMPOS_GASTO = [
  'concepto',
  'categoria',
  'proveedor',
  'presupuestado',
  'pagado',
  'fecha',
  'estado',
  'enlace',
  'notas',
] as const;

export type GastoDatos = {
  concepto: string;
  categoria: string;
  proveedor: string;
  presupuestado: number;
  pagado: number;
  fecha: string;
  estado: string;
  enlace: string;
  notas: string;
};
export type Gasto = GastoDatos & { id: string };

export async function listarGastos(): Promise<Gasto[]> {
  if (!firebaseConfigurado && import.meta.env.DEV) {
    return [{ id: 'gas_1', concepto: 'Alquiler de sonido y escenario', categoria: 'Producción', proveedor: 'AudioAndes', presupuestado: 1800, pagado: 900, fecha: '2026-12-05', estado: 'Pagado', enlace: '', notas: '' }];
  }
  const snap = await getDocs(collection(db, 'gastos'));
  return snap.docs
    .map((d) => {
      const x = d.data() as Record<string, any>;
      return {
        id: d.id,
        concepto: String(x.concepto ?? ''),
        categoria: String(x.categoria ?? 'Otros gastos'),
        proveedor: String(x.proveedor ?? ''),
        presupuestado: Number(x.presupuestado ?? 0),
        pagado: Number(x.pagado ?? 0),
        fecha: String(x.fecha ?? ''),
        estado: String(x.estado ?? 'Presupuestado'),
        enlace: String(x.enlace ?? ''),
        notas: String(x.notas ?? ''),
      };
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export async function guardarGasto(antes: Gasto | null, d: GastoDatos): Promise<string> {
  const ref = antes ? doc(db, 'gastos', antes.id) : doc(collection(db, 'gastos'));
  const log = doc(collection(db, 'historial'));
  const b = writeBatch(db);
  b.set(ref, {
    ...d,
    presupuestado: Number(d.presupuestado || 0),
    pagado: Number(d.pagado || 0),
    eventoId: EVENTO_ID,
    actualizado: serverTimestamp(),
    cambio: log.id,
  });
  b.set(
    log,
    asiento({
      accion: antes ? 'editar' : 'crear',
      seccion: 'gastos',
      registroId: ref.id,
      registro: `${d.concepto} (S/ ${Number(d.pagado || d.presupuestado || 0).toFixed(2)})`,
      cambios: diffsObjeto(CAMPOS_GASTO, antes, d),
    }),
  );
  await b.commit();
  return ref.id;
}
