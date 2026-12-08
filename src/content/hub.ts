// Event Management Hub (/admin): estructura de módulos, indicadores, tablas y formularios.
// Es la "fuente de verdad" de la interfaz: cada módulo se pinta desde aquí con ModuloVista.astro.
import {
  CATEGORIAS_ALIADO,
  ESTADOS_ALIADO,
  ESTADO_ALIADO_LABELS,
  VINCULOS_JAUJA,
} from './aliados';

export const hubEvento = {
  id: 'hj-2027',
  nombre: 'Hatun Joven 2027',
  fecha: '6 MAR 2027',
  fechaISO: '2027-03-06T09:00:00-05:00',
  ciudad: 'Jauja',
};

// ---------- Tipos ----------
export type Vivo = 'inscripciones' | 'aliados';
export type Conectado = 'ponentes' | 'organizaciones' | 'sponsors' | 'ingresos' | 'gastos' | 'usuarios';

export type Kpi = {
  label: string;
  detalle?: string;
  /** Clave de métrica real (ver src/lib/hub/vivo.ts y dataroom.ts). */
  vivo?: string;
  /** Valor estático opcional. */
  valor?: string;
  /** Métrica de los ponentes guardados en Firestore (ver src/lib/hub/ponentes.ts). */
  prog?: 'ponentes' | 'charlas' | 'dinamicas';
};

export type Panel =
  | { tipo: 'barras'; titulo: string; nota?: string; items: string[]; vivo?: string; vacio?: string; ancho?: 2 }
  | { tipo: 'comparacion'; titulo: string; nota?: string; items: string[]; series: [string, string]; vivo?: string; ancho?: 2 }
  | { tipo: 'lista'; titulo: string; nota?: string; vacio: string; ancho?: 2 }
  | { tipo: 'serie'; titulo: string; nota?: string; vivo: string; vacio: string; ancho?: 2 | 3 };

export type Campo = {
  id: string;
  label: string;
  tipo: 'texto' | 'area' | 'select' | 'fecha' | 'hora' | 'numero' | 'moneda' | 'url' | 'correo' | 'tel' | 'enlace' | 'casilla';
  opciones?: string[];
  ayuda?: string;
  requerido?: boolean;
  completo?: boolean;
};
export type Seccion = { titulo: string; campos: Campo[] };
export type Filtro = { label: string; opciones: string[] };

export type Tabla = {
  id: string;
  titulo: string;
  columnas?: string[];
  vivo?: Vivo;
  buscar: string;
  filtros?: Filtro[];
  vacio: string;
  accion?: string;
  form?: Seccion[];
  /** Lee y guarda en Firestore con su módulo dedicado (`ponentes` como galería, el resto como tabla interactiva). */
  conectado?: Conectado;
  /** Si true, se renderiza como galería de tarjetas (Ponentes); si false/omitido, como tabla `.hb-t`. */
  galeria?: boolean;
  nota?: string;
};

export type Modulo = {
  slug: string;
  titulo: string;
  nav: string;
  descripcion: string;
  kpis: Kpi[];
  paneles: Panel[];
  tablas: Tabla[];
};

// ---------- Catálogos ----------
export const estados = {
  sponsor: ['En conversación', 'Confirmado', 'Pagado', 'Descartado'],
  ingreso: ['Comprometido', 'Recibido', 'Anulado'],
  gasto: ['Presupuestado', 'Pendiente de pago', 'Pagado', 'Anulado'],
};

export const participaciones = ['Charla', 'Dinámica', 'Charla y dinámica', 'Panel'];
export const tiposOrg = ['Empresa', 'Institución pública', 'Startup', 'Universidad', 'Organización o comunidad'];
export const colaboracion = ['Monetario', 'En especie', 'Mixto'];
export const categoriasIngreso = ['Sponsors', 'Inscripciones', 'Donaciones', 'Alianzas', 'Otros ingresos'];
export const categoriasGasto = ['Logística', 'Alimentación', 'Transporte', 'Hospedaje', 'Marketing', 'Materiales', 'Producción', 'Tecnología', 'Otros gastos'];
export const mediosPago = ['Transferencia', 'Yape / Plin', 'Depósito', 'Efectivo', 'Otro'];

const notas: Campo = { id: 'notas', label: 'Observaciones internas', tipo: 'area', completo: true, ayuda: 'Nunca se publican.' };
const drive = (label: string): Campo => ({ id: 'enlace', label, tipo: 'enlace', completo: true, ayuda: 'Enlace a la carpeta o comprobante en Google Drive.' });

// ---------- Módulos ----------
export const dashboard: Modulo = {
  slug: '',
  titulo: 'Estado del evento',
  nav: 'Dashboard',
  descripcion: 'Vista general en vivo de Hatun Joven 2027: finanzas, sponsors, aliados, ponentes, inscritos y solicitudes.',
  kpis: [
    { label: 'Saldo', detalle: 'recibido − gastado (S/)', vivo: 'finSaldo' },
    { label: 'Recaudado', detalle: 'ingresos recibidos (S/)', vivo: 'finRecibido' },
    { label: 'Gastado', detalle: 'gastos pagados (S/)', vivo: 'finGastado' },
    { label: 'De sponsors', detalle: 'recaudado de sponsors (S/)', vivo: 'spRecaudado' },
    { label: 'Sponsors', detalle: 'confirmados o pagados', vivo: 'spConfirmados' },
    { label: 'Ponentes', detalle: 'charlas y dinámicas', prog: 'ponentes' },
    { label: 'Postulaciones', detalle: 'aliados y speakers', vivo: 'postulaciones' },
    { label: 'Inscritos', detalle: 'desde la web y cuentas', vivo: 'inscritos' },
  ],
  paneles: [
    { tipo: 'barras', titulo: 'Dinero del evento (S/)', items: ['Presupuesto', 'Recibido', 'Por cobrar', 'Gastado'], vivo: 'finResumen', nota: 'Lo comprometido por cobrar no suma al saldo en caja.' },
    { tipo: 'barras', titulo: 'Recaudado por sponsor (S/)', items: [], vivo: 'spPorSponsor', vacio: 'Los sponsors con ingresos recibidos aparecerán aquí.', ancho: 2 },
  ],
  tablas: [],
};

export const modulos: Modulo[] = [
  {
    slug: 'ponentes',
    titulo: 'Ponentes y dinámicas',
    nav: 'Ponentes',
    descripcion: 'Data room de quienes darán charlas o dinámicas. Los marcados como aprobados pueden publicarse desde el CMS de Marketing.',
    kpis: [
      { label: 'Ponentes', prog: 'ponentes' },
      { label: 'Dan charla', detalle: 'charla o panel', prog: 'charlas' },
      { label: 'Hacen dinámica', prog: 'dinamicas' },
    ],
    paneles: [],
    tablas: [{
      id: 'ponentes',
      titulo: 'Ponentes',
      conectado: 'ponentes',
      galeria: true,
      buscar: 'Buscar por nombre, organización o tema…',
      filtros: [{ label: 'Participa en', opciones: participaciones }],
      vacio: 'Todavía no hay ponentes. Agrega el primero con «Nuevo ponente».',
      accion: 'Nuevo ponente',
      form: [
        { titulo: 'Persona', campos: [
          { id: 'nombres', label: 'Nombres', tipo: 'texto', requerido: true },
          { id: 'apellidos', label: 'Apellidos', tipo: 'texto', requerido: true },
          { id: 'cargo', label: 'Cargo', tipo: 'texto' },
          { id: 'organizacion', label: 'Organización', tipo: 'texto' },
          { id: 'foto', label: 'Fotografía', tipo: 'enlace', completo: true, ayuda: 'Enlace de Google Drive o imagen pública (https://).' },
          { id: 'linkedin', label: 'LinkedIn', tipo: 'url' },
          { id: 'bio', label: 'Biografía corta', tipo: 'area', completo: true },
        ] },
        { titulo: 'Qué hará', campos: [
          { id: 'participa', label: 'Participa en', tipo: 'select', opciones: participaciones, requerido: true },
          { id: 'tema', label: 'Tema de su charla o dinámica', tipo: 'texto' },
          { id: 'publicar', label: 'Aprobado para mostrarse en la web', tipo: 'casilla', ayuda: 'Habilita a Marketing para publicarlo en la web desde Contenido.' },
        ] },
        { titulo: 'Contacto (privado, nunca se publica)', campos: [
          { id: 'correo', label: 'Correo', tipo: 'correo' },
          { id: 'telefono', label: 'Teléfono', tipo: 'tel' },
          notas,
        ] },
      ],
    }],
  },
  {
    slug: 'postulaciones',
    titulo: 'Aliados y postulaciones',
    nav: 'Aliados CMS',
    descripcion: 'Postulaciones de aliados desde la web. Al aprobarse un aliado, el Administrador controla si su cuenta del Portal de Aliados está habilitada o inhabilitada.',
    kpis: [
      { label: 'Total aliados', vivo: 'postulaciones' },
      { label: 'Pendientes', detalle: 'por revisar', vivo: 'aliadosPendientes' },
      { label: 'Aprobados', detalle: 'con acceso configurable', vivo: 'aliadosAprobados' },
      { label: 'Publicados', detalle: 'visibles en CMS', vivo: 'aliadosPublicados' },
      { label: 'Speakers', detalle: 'con perfil LinkedIn', vivo: 'aliadosSpeakers' },
      { label: 'Últimos 7 días', vivo: 'postulacionesSemana' },
    ],
    paneles: [
      { tipo: 'serie', titulo: 'Postulaciones por semana', vivo: 'postulacionesSemanas', vacio: 'Aún no hay postulaciones.', ancho: 2 },
      { tipo: 'barras', titulo: 'Por categoría', items: [...CATEGORIAS_ALIADO], vivo: 'postulacionesCategoria' },
    ],
    tablas: [
      {
        id: 'post-aliados',
        titulo: 'Directorio de aliados',
        vivo: 'aliados',
        buscar: 'Buscar por contacto, empresa, medio, institución, correo o tema…',
        filtros: [
          { label: 'Categoría', opciones: [...CATEGORIAS_ALIADO] },
          { label: 'Estado', opciones: ESTADOS_ALIADO.map((e) => ESTADO_ALIADO_LABELS[e]) },
          { label: 'Vínculo con Jauja', opciones: [...VINCULOS_JAUJA] },
        ],
        vacio: 'Nadie ha postulado como aliado todavía.',
      },
    ],
  },
  {
    slug: 'organizaciones',
    titulo: 'Organizaciones aliadas',
    nav: 'Organizaciones',
    descripcion: 'Directorio interno de empresas, universidades, instituciones y comunidades vinculadas al evento.',
    kpis: [
      { label: 'Organizaciones', vivo: 'orgTotal' },
      { label: 'Con ponentes', vivo: 'orgConPonentes' },
      { label: 'Son sponsor', vivo: 'orgSponsors' },
    ],
    paneles: [
      { tipo: 'barras', titulo: 'Por tipo de organización', items: tiposOrg, vivo: 'orgPorTipo', ancho: 2 },
    ],
    tablas: [
      {
        id: 'organizaciones',
        titulo: 'Directorio',
        conectado: 'organizaciones',
        columnas: ['Organización', 'Tipo', 'Sector', 'Contacto', 'Web', 'Vínculos'],
        buscar: 'Buscar por nombre, sector o contacto…',
        filtros: [{ label: 'Tipo', opciones: tiposOrg }],
        vacio: 'Todavía no hay organizaciones registradas.',
        accion: 'Nueva organización',
        form: [
          { titulo: 'Organización', campos: [
            { id: 'nombre', label: 'Nombre', tipo: 'texto', requerido: true },
            { id: 'tipo', label: 'Tipo', tipo: 'select', opciones: tiposOrg, requerido: true },
            { id: 'sector', label: 'Sector', tipo: 'texto' },
            { id: 'web', label: 'Página web', tipo: 'url' },
            { id: 'logo', label: 'Logo (Drive o URL)', tipo: 'enlace' },
            { id: 'contacto', label: 'Persona de contacto', tipo: 'texto', ayuda: 'Nombre, correo o celular.' },
            { id: 'descripcion', label: 'Descripción', tipo: 'area', completo: true },
            notas,
          ] },
        ],
      },
    ],
  },
  {
    slug: 'sponsors',
    titulo: 'Sponsors',
    nav: 'Sponsors',
    descripcion: 'Control de compromisos monetarios, pagos recibidos desde Finanzas y aportes valorizados en especie.',
    kpis: [
      { label: 'Recaudado', detalle: 'S/ · ingresos recibidos', vivo: 'spRecaudado' },
      { label: 'Por cobrar', detalle: 'S/ · comprometido pendiente', vivo: 'spPorCobrar' },
      { label: 'En especie', detalle: 'aportes valorizados (S/)', vivo: 'spEspecie' },
      { label: 'Confirmados', detalle: 'confirmados o pagados', vivo: 'spConfirmados' },
    ],
    paneles: [
      { tipo: 'barras', titulo: 'Recaudado por sponsor (S/)', items: [], vivo: 'spPorSponsor', vacio: 'Cada sponsor con pagos recibidos aparecerá aquí.', ancho: 2 },
      { tipo: 'comparacion', titulo: 'Comprometido vs recibido', items: ['Monetario', 'En especie'], series: ['Comprometido', 'Recibido'], vivo: 'spComparacion' },
    ],
    tablas: [
      {
        id: 'sponsors',
        titulo: 'Sponsors',
        conectado: 'sponsors',
        columnas: ['Organización', 'Contacto', 'Aporte', 'Comprometido (S/)', 'Recibido (S/)', 'En especie', 'Estado'],
        buscar: 'Buscar por organización o contacto…',
        filtros: [{ label: 'Estado', opciones: estados.sponsor }, { label: 'Aporte', opciones: colaboracion }],
        vacio: 'Todavía no hay sponsors registrados.',
        accion: 'Nuevo sponsor',
        form: [
          { titulo: 'Sponsor', campos: [
            { id: 'organizacion', label: 'Organización o empresa', tipo: 'texto', requerido: true, ayuda: 'Escribe o elige una organización registrada.' },
            { id: 'postulacion', label: 'Postulación web vinculada (opcional)', tipo: 'select', opciones: [] },
            { id: 'contacto', label: 'Persona de contacto', tipo: 'texto' },
            { id: 'correo', label: 'Correo', tipo: 'correo' },
            { id: 'telefono', label: 'Teléfono', tipo: 'tel' },
            { id: 'estado', label: 'Estado', tipo: 'select', opciones: estados.sponsor, requerido: true },
            { id: 'colaboracion', label: 'Tipo de aporte', tipo: 'select', opciones: colaboracion },
          ] },
          { titulo: 'Aporte', campos: [
            { id: 'comprometido', label: 'Monto comprometido (S/)', tipo: 'moneda', ayuda: 'Promesa de aporte monetario.' },
            { id: 'valorEspecie', label: 'Valor estimado en especie (S/)', tipo: 'moneda', ayuda: 'Valorización referencial de bienes/servicios.' },
            { id: 'especie', label: 'Detalle de aportes en especie', tipo: 'area', completo: true },
            { id: 'propuesta', label: 'Propuesta o acuerdo (Drive)', tipo: 'enlace', completo: true },
            notas,
          ] },
        ],
      },
    ],
  },
  {
    slug: 'finanzas',
    titulo: 'Finanzas',
    nav: 'Finanzas',
    descripcion: 'Presupuesto, ingresos y gastos del evento. Solo cuenta como saldo lo efectivamente recibido o pagado.',
    kpis: [
      { label: 'Saldo disponible', detalle: 'recibido − gastado (S/)', vivo: 'finSaldo' },
      { label: 'Ingresos recibidos', detalle: 'S/ · dinero en caja', vivo: 'finRecibido' },
      { label: 'Por cobrar', detalle: 'S/ · comprometido', vivo: 'finPorCobrar' },
      { label: 'Gastos pagados', detalle: 'S/', vivo: 'finGastado' },
      { label: 'Por pagar', detalle: 'S/ · gastos pendientes', vivo: 'finPorPagar' },
      { label: 'Presupuesto', detalle: 'gastos previstos (S/)', vivo: 'finPresupuesto' },
    ],
    paneles: [
      { tipo: 'comparacion', titulo: 'Presupuesto vs gastado por categoría', items: categoriasGasto, series: ['Presupuestado', 'Gastado'], vivo: 'finGastosComp', ancho: 2 },
      { tipo: 'barras', titulo: 'Ingresos recibidos por fuente', items: categoriasIngreso, vivo: 'finIngresosFuente' },
    ],
    tablas: [
      {
        id: 'ingresos',
        titulo: 'Ingresos',
        conectado: 'ingresos',
        columnas: ['Fecha', 'Concepto', 'Sponsor / Fuente', 'Categoría', 'Monto (S/)', 'Estado', 'Medio', 'Comprobante'],
        buscar: 'Buscar por concepto o fuente…',
        filtros: [{ label: 'Categoría', opciones: categoriasIngreso }, { label: 'Estado', opciones: estados.ingreso }],
        vacio: 'Todavía no hay ingresos registrados.',
        accion: 'Registrar ingreso',
        form: [
          { titulo: 'Ingreso', campos: [
            { id: 'concepto', label: 'Concepto', tipo: 'texto', requerido: true, completo: true },
            { id: 'categoria', label: 'Categoría', tipo: 'select', opciones: categoriasIngreso, requerido: true },
            { id: 'sponsor', label: 'Sponsor vinculado (opcional)', tipo: 'select', opciones: [], ayuda: 'Suma automáticamente a lo recaudado de ese sponsor.' },
            { id: 'monto', label: 'Monto (S/)', tipo: 'moneda', requerido: true },
            { id: 'fecha', label: 'Fecha', tipo: 'fecha', requerido: true },
            { id: 'estado', label: 'Estado', tipo: 'select', opciones: estados.ingreso, requerido: true, ayuda: 'Solo «Recibido» suma al saldo; para descartar usa «Anulado».' },
            { id: 'medio', label: 'Medio de pago', tipo: 'select', opciones: mediosPago },
            drive('Comprobante'),
            notas,
          ] },
        ],
      },
      {
        id: 'gastos',
        titulo: 'Gastos',
        conectado: 'gastos',
        columnas: ['Fecha', 'Concepto', 'Categoría', 'Presupuestado (S/)', 'Pagado (S/)', 'Proveedor', 'Estado', 'Comprobante'],
        buscar: 'Buscar por concepto o proveedor…',
        filtros: [{ label: 'Categoría', opciones: categoriasGasto }, { label: 'Estado', opciones: estados.gasto }],
        vacio: 'Todavía no hay gastos registrados.',
        accion: 'Registrar gasto',
        form: [
          { titulo: 'Gasto', campos: [
            { id: 'concepto', label: 'Concepto', tipo: 'texto', requerido: true, completo: true },
            { id: 'categoria', label: 'Categoría', tipo: 'select', opciones: categoriasGasto, requerido: true },
            { id: 'proveedor', label: 'Proveedor', tipo: 'texto' },
            { id: 'presupuestado', label: 'Monto presupuestado (S/)', tipo: 'moneda' },
            { id: 'pagado', label: 'Monto pagado (S/)', tipo: 'moneda', ayuda: 'Solo lo efectivamente pagado.' },
            { id: 'fecha', label: 'Fecha', tipo: 'fecha', requerido: true },
            { id: 'estado', label: 'Estado', tipo: 'select', opciones: estados.gasto, requerido: true },
            drive('Comprobante o factura'),
            notas,
          ] },
        ],
      },
    ],
  },
  {
    slug: 'participantes',
    titulo: 'Participantes',
    nav: 'Participantes',
    descripcion: 'Inscripciones oficiales del evento. Los cambios solicitados por inscritos se aprueban en «Aprobaciones» antes de reflejarse aquí.',
    kpis: [
      { label: 'Inscritos', vivo: 'inscritos' },
      { label: 'De 14 a 20 años', detalle: 'público objetivo', vivo: 'enRango' },
      { label: 'Menores de 18', detalle: 'datos protegidos', vivo: 'menores' },
      { label: 'Últimos 7 días', vivo: 'semana' },
      { label: 'Comparten con aliados', detalle: 'autorización opcional', vivo: 'comparten' },
    ],
    paneles: [
      { tipo: 'serie', titulo: 'Inscripciones por semana', vivo: 'semanas', vacio: 'Aún no hay inscripciones.', ancho: 2 },
      { tipo: 'barras', titulo: 'Por edad', items: ['Menos de 14', '14 a 17', '18 a 20', 'Más de 20'], vivo: 'edades' },
    ],
    tablas: [{ id: 'inscripciones', titulo: 'Inscripciones', vivo: 'inscripciones', buscar: 'Buscar por nombre, colegio o celular…', filtros: [{ label: 'Edad', opciones: ['De 14 a 20 años', 'Fuera de 14 a 20', 'Menores de 18'] }], vacio: 'No hay inscripciones todavía.' }],
  },
];

// ---------- Equipo y capas de usuario ----------
export const roles = ['Super admin', 'Administrador', 'Marketing', 'Aliado', 'Inscrito'];

export const equipo: Modulo = {
  slug: 'equipo',
  titulo: 'Usuarios, capas y permisos',
  nav: 'Equipo y usuarios',
  descripcion: 'Control de acceso y estado Habilitado / Inhabilitado de todas las capas: Administradores, Marketing, Aliados aprobados e Inscritos.',
  kpis: [
    { label: 'Total usuarios', vivo: 'usrTotal' },
    { label: 'Administradores', detalle: 'incluye Super admin', vivo: 'usrAdmins' },
    { label: 'Marketing', vivo: 'usrMarketing' },
    { label: 'Aliados con portal', vivo: 'usrAliados' },
    { label: 'Inhabilitados', detalle: 'acceso suspendido', vivo: 'usrInactivos' },
  ],
  paneles: [],
  tablas: [{
    id: 'miembros',
    titulo: 'Usuarios por capa',
    conectado: 'usuarios',
    columnas: ['Nombre', 'Correo electrónico', 'Capa / Rol', 'Vínculo', 'Participación / Estado', 'Actualizado'],
    buscar: 'Buscar por nombre, correo o categoría…',
    filtros: [
      { label: 'Capa', opciones: roles },
      { label: 'Estado', opciones: ['Habilitado', 'Inhabilitado'] },
    ],
    vacio: 'No hay usuarios adicionales registrados todavía.',
    accion: 'Agregar usuario',
    form: [{ titulo: 'Cuenta y permisos', campos: [
      { id: 'nombre', label: 'Nombre completo o entidad', tipo: 'texto', requerido: true },
      { id: 'correo', label: 'Correo electrónico', tipo: 'correo', requerido: true, ayuda: 'Usa su correo de Google: el equipo entra al Hub con «Entrar con Google». Aliados e inscritos también pueden usar contraseña en su portal.' },
      { id: 'rol', label: 'Capa / Rol', tipo: 'select', opciones: ['Marketing', 'Administrador', 'Super admin', 'Aliado', 'Inscrito'], requerido: true, ayuda: 'Solo un Super admin puede otorgar rol de Administrador o Super admin.' },
      { id: 'estado', label: 'Estado de participación', tipo: 'select', opciones: ['Habilitado', 'Inhabilitado'], requerido: true },
    ] }],
  }],
};

export const rolesInfo: { rol: string; quien: string; puede: string[]; proximamente?: boolean }[] = [
  {
    rol: 'Super admin / Administrador',
    quien: 'Dirección y coordinación general (incluye cuenta principal)',
    puede: [
      'Control total del Event Hub + todas las funciones de Marketing y publicación web',
      'Aprobar o rechazar cambios de datos solicitados por Inscritos y Aliados',
      'Habilitar o inhabilitar la participación de usuarios de Marketing, Aliados e Inscritos',
      'Sincronizar métricas públicas para el portal de Aliados y ver notificaciones de cambios web',
    ],
  },
  {
    rol: 'Marketing',
    quien: 'Equipo de comunicación y difusión',
    puede: [
      'Ver todos los datos operativos e indicadores del evento en modo lectura',
      'Editar logos de sponsors aprobados, ponentes visibles, cronograma y textos en Contenido Web',
      'Publicar cambios en la página web (notificando automáticamente al panel de Administradores)',
      'Sin permiso para editar ni borrar fichas de aliados, inscritos, finanzas ni usuarios',
    ],
  },
  {
    rol: 'Aliados (aprobados) e Inscritos',
    quien: 'Portal externo (/cuenta)',
    puede: [
      'Inscritos: ver su inscripción y solicitar cambios de datos sujetos a aprobación del Administrador',
      'Aliados aprobados y habilitados: ver su ficha por categoría y KPIs/gráficos agregados (cero datos personales de inscritos)',
      'Aliados: solicitar edición de sus propios datos o logotipo sujeto a aprobación del Administrador',
    ],
  },
];

/** Navegación lateral del Hub. `soloAdmin: true` oculta opciones exclusivas de Administración a la capa de Marketing. */
export const navegacion: { grupo: string; items: { slug: string; label: string; vivo?: boolean; soloAdmin?: boolean; badgeId?: string }[] }[] = [
  { grupo: '', items: [{ slug: '', label: 'Dashboard', vivo: true }] },
  {
    grupo: 'Evento',
    items: [
      { slug: 'ponentes', label: 'Ponentes', vivo: true },
      { slug: 'participantes', label: 'Participantes', vivo: true },
      { slug: 'solicitudes', label: 'Aprobaciones', soloAdmin: true, badgeId: 'hb-nav-solicitudes' },
    ],
  },
  {
    grupo: 'Alianzas y dinero',
    items: [
      { slug: 'postulaciones', label: 'Aliados CMS', vivo: true },
      { slug: 'organizaciones', label: 'Organizaciones', vivo: true },
      { slug: 'sponsors', label: 'Sponsors', vivo: true },
      { slug: 'finanzas', label: 'Finanzas', vivo: true },
    ],
  },
  {
    grupo: 'Web y Marketing',
    items: [{ slug: 'contenido', label: 'Contenido web', vivo: true }],
  },
  {
    grupo: 'Sistema',
    items: [
      { slug: 'equipo', label: 'Equipo y usuarios', soloAdmin: true },
      { slug: 'historial', label: 'Historial', soloAdmin: true },
    ],
  },
];
