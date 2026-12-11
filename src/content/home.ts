// Todo el texto del Home vive aquí (RNF-11). Fuente: brochure Hatun Joven vía SRS.
// Lo marcado "por confirmar" corresponde a las preguntas abiertas del SRS, sección 7.
//
// Estos son los valores BASE. Lo que Marketing publica desde el CMS (/admin/contenido) se pone
// encima al final de este archivo (ver cms-aplicar.ts), así que la web, el chatbot y el Worker
// siempre leen lo publicado. Si cambias algo aquí y no aparece, revisa si el CMS lo sobrescribe.
import cmsSnapshot from './cms-snapshot.json';
import { aplicarCms } from './cms-aplicar';

export const evento = {
  fechaISO: '2027-03-06T09:00:00-05:00',
  fechaCorta: '6 MAR 2027',
  fechaLarga: 'Sábado 6 de marzo de 2027',
  ciudad: 'Jauja',
};

// Cada enlace del menú es una página propia o sección del Home.
export const nav = [
  { label: 'Nosotros', href: '/#nosotros' },
  { label: 'Evento', href: '/evento' },
  { label: 'Preguntas', href: '/preguntas' },
];

// Círculo de perfil del header (en el menú del celular, texto): perfil e inscripciones de cada asistente.
export const cuenta = { label: 'Mi perfil', href: '/cuenta' };

export const hero = {
  bajada:
    'Un movimiento de liderazgo e impacto social juvenil en la Primera Capital Histórica del Perú.',
  // `modal` abre el formulario; `href` es el destino si no hay JavaScript.
  ctaPrimario: { label: 'Inscríbete', href: '#inscribete', modal: 'inscripcion' },
  ctaSecundario: { label: 'Sé aliado', href: '#aliado', modal: 'aliado' },
};

export const nosotros = {
  titulo: 'Salimos de Jauja. Volvemos por Jauja.',
  texto:
    'Somos un movimiento de jóvenes migrantes jaujinos que salieron a estudiar y trabajar, y hoy vuelven para crear oportunidades en su tierra.',
  puenteIntro: 'Tendemos un puente entre la juventud rural y las oportunidades en',
  campos: ['Tecnología', 'Emprendimiento', 'Activismo', 'Ciencia', 'Sociedad'],
  lema: ['Conoce', 'Conecta', 'Crea'],
  // Enlace del resumen en el Home hacia /nosotros.
  mas: { label: 'Conoce más acerca de nosotros', href: '/nosotros' },
};

// Métricas confirmadas por el equipo (2026-11-22).
export const impacto = {
  titulo: 'Ya lo hicimos antes',
  cifras: [
    { valor: 25, prefijo: '+', sufijo: '', label: 'Eventos', detalle: 'Hackathons, congresos y ponencias.' },
    { valor: 4.8, prefijo: '', sufijo: 'k', label: 'Asistentes', detalle: 'Personas que vivieron nuestros eventos.', decimales: 1 },
    { valor: 30, prefijo: '+', sufijo: '', label: 'Organizaciones', detalle: 'Aliadas que han sumado a nuestros encuentros.' },
  ],
  // Texto genérico: el número de miembros cambia con el tiempo.
  equipo: { antes: 'Detrás hay un equipo de jóvenes', destacado: 'en Lima y en Jauja', despues: '.' },
};

// Versión general del minuto a minuto del equipo (bloques agrupados, no cada ponencia).
export const cronograma = {
  titulo: 'Un día entero para ti',
  bloques: [
    { inicio: '9:00', fin: '9:30', actividad: 'Check-in de participantes' },
    { inicio: '9:30', fin: '10:20', actividad: 'Bienvenida e inauguración' },
    { inicio: '10:20', fin: '11:00', actividad: 'Ecosistema de Juventudes' },
    { inicio: '11:00', fin: '11:45', actividad: 'Dinámica del Pasaporte', destacado: true },
    { inicio: '11:45', fin: '13:00', actividad: 'Ecosistema de Emprendimiento' },
    { inicio: '13:00', fin: '14:00', actividad: 'Almuerzo' },
    { inicio: '14:00', fin: '15:40', actividad: 'Dinámicas con agrupaciones juveniles', destacado: true },
    { inicio: '15:40', fin: '16:40', actividad: 'Charlas de liderazgo y panel' },
    { inicio: '16:40', fin: '17:00', actividad: 'Cierre y círculos con ponentes' },
  ],
};

export const cierre = {
  titulo: '¿Te vemos en Jauja?',
  hashtag: '#HatunJoven',
};

export const modales = {
  inscripcion: {
    titulo: 'Inscríbete al encuentro',
    // Paso 1: la cuenta es obligatoria (una inscripción por persona).
    cuentaTitulo: 'Primero, tu cuenta',
    cuentaBajada: 'Así tu inscripción queda a tu nombre y puedes volver a ver tu pase cuando quieras.',
    exitoTitulo: '¡Nos vemos en Jauja!',
    exito: 'Ya estás inscrito. El equipo de Hatun Joven se comunicará contigo con los detalles.',
    yaTitulo: 'Ya estás inscrito',
    ya: 'Tu lugar en el encuentro está registrado con esta cuenta.',
    // Pase de entrada que aparece al terminar la inscripción (src/lib/pase.ts).
    paseTitulo: 'Tu pase de entrada',
    paseNota: 'Guárdalo: descárgalo o tómale una captura. Lo mostrarás en la entrada el día del encuentro.',
    paseCuenta: 'También lo encuentras siempre en «Mi perfil».',
  },
  aliado: {
    titulo: 'Postula como Aliado',
    bajada: 'Cuéntanos desde qué rol quieres sumar al encuentro en Jauja.',
    exitoTitulo: '¡Gracias por sumarte!',
    exito: 'Recibimos tu postulación como aliado. El equipo de Hatun Joven revisará tu propuesta y se comunicará contigo muy pronto.',
  },
  // Va seguido del enlace a la Política de privacidad.
  consentimiento:
    'Acepto el tratamiento de mis datos personales para gestionar mi participación en Hatun Joven, conforme a la Ley N.º 29733 y a la',
  // Casilla opcional (Ley 29733: compartir con terceros es una finalidad aparte y necesita su propio consentimiento).
  compartirAliados: 'Acepto que Hatun Joven comparta mis datos con sus aliados para invitarme a oportunidades. (Opcional)',
  // Obligatoria solo si la edad es menor de 14.
  autorizacionAdulto:
    'Mi madre, padre o un adulto responsable sabe que voy a asistir al encuentro y está de acuerdo.',
};


// Página /cuenta: perfil e inscripciones de cada asistente.
export const miCuenta = {
  titulo: 'Mi perfil',
  invitadoTitulo: 'Tu perfil Hatun Joven',
  invitado: 'Entra con tu cuenta para inscribirte al encuentro, ver tu inscripción y mantener tus datos al día.',
  inscripcionesTitulo: 'Mis inscripciones',
  sinInscripciones: 'Todavía no te inscribiste al encuentro.',
  qr: 'Código QR de tu pase de entrada al encuentro',
  qrNota: 'Muéstralo en la entrada el día del encuentro.',
  perfilTitulo: 'Mi perfil',
  perfil: 'Estos datos se usan para tus inscripciones. Si cambian, actualízalos aquí.',
};

// SRS 5: el evento.
export const encuentro = {
  titulo: 'El encuentro',
  bajada: 'Un día entero en Jauja para conocer, conectar y crear con jóvenes de toda la provincia.',
  horario: '9:00 – 17:00',
  // Enlace del resumen en el Home hacia /evento.
  mas: { label: 'Conoce más del evento', href: '/evento' },
  zonas: [
    { numero: '400', unidad: 'personas', nombre: 'Zona 1 · Escenario principal', detalle: 'Keynotes, paneles y pitching.' },
    { numero: '15+', unidad: 'stands', nombre: 'Zona 2 · Feria de agrupaciones', detalle: 'Comunidades y organizaciones juveniles con sus propuestas.' },
  ],
};

// Sección "Cómo llegar" (#como-llegar): dónde es y el mapa con ruta.
// Datos del documento del director (Hatun_Joven_Panorama_Actual.pdf). Coordenadas de OpenStreetMap:
// confírmalas en el mapa antes de publicar.
export const lugar = {
  titulo: 'Cómo llegar',
  bajada: 'Mira dónde es y deja que te armemos la ruta desde donde estás.',
  nombre: 'Auditorio IEP Pitágoras',
  direccion: 'Jr. Huáscar, Jauja, Junín',
  referencia: 'El auditorio está en el 4.º piso.',
  lat: -11.7684208,
  lng: -75.496641,
};

// Página /testimonios (no está en el menú; se llega desde «Ya lo hicimos antes» y desde el Hero).
// EJEMPLOS INVENTADOS: los equipos, eventos, nombres y citas son de muestra. Por eso `mostrar`
// empieza en false: la página y sus accesos se ocultan hasta que Marketing cargue los reales en el
// CMS (pestaña «Testimonios») y active «Mostrar en la web». Fotos 4:3: una ruta de public/img o https.
// `mes` (AAAA-MM) ordena los eventos en el quipu y le pone sus nudos.
export const testimonios = {
  mostrar: false,
  titulo: 'Lo que ya hicimos',
  bajada: 'Eventos que ya organizamos y lo que cuentan quienes fueron.',
  equipos: [
    {
      nombre: 'Jauja Tech',
      descripcion: 'Comunidad de jóvenes que aprenden a programar y crean soluciones para su provincia.',
      eventos: [
        { titulo: 'Hackathon Xauxa', fecha: 'Octubre 2025', mes: '2025-10', lugar: 'Jauja', imagen: '/img/testimonios/hackathon-xauxa.webp' },
        { titulo: 'Taller de apps para colegios', fecha: 'Junio 2025', mes: '2025-06', lugar: 'Sausa', imagen: '/img/testimonios/taller-apps.webp' },
      ],
    },
    {
      nombre: 'Emprende Mantaro',
      descripcion: 'Red de jóvenes emprendedores del valle que se juntan para vender, aprender y crecer.',
      eventos: [
        { titulo: 'Feria de emprendedores jóvenes', fecha: 'Agosto 2025', mes: '2025-08', lugar: 'Plaza de Armas de Jauja', imagen: '/img/testimonios/feria-emprendedores.webp' },
        { titulo: 'Pitch Day Mantaro', fecha: 'Noviembre 2024', mes: '2024-11', lugar: 'Huancayo', imagen: '/img/testimonios/pitch-day.webp' },
      ],
    },
    {
      nombre: 'Wayra Verde',
      descripcion: 'Colectivo ambiental que cuida lagunas, ríos y bosques de queñua con las comunidades.',
      eventos: [
        { titulo: 'Reforestación en la laguna de Paca', fecha: 'Marzo 2025', mes: '2025-03', lugar: 'Paca', imagen: '/img/testimonios/reforestacion-paca.webp' },
        { titulo: 'Limpieza del río Mantaro', fecha: 'Julio 2024', mes: '2024-07', lugar: 'Huertas', imagen: '/img/testimonios/limpieza-mantaro.webp' },
      ],
    },
    {
      nombre: 'Club de Ciencia Xauxa',
      descripcion: 'Estudiantes que acercan la ciencia a los colegios con experimentos, charlas y noches de observación.',
      eventos: [
        { titulo: 'Noche de estrellas', fecha: 'Septiembre 2025', mes: '2025-09', lugar: 'Mirador de Jauja', imagen: '/img/testimonios/noche-estrellas.webp' },
        { titulo: 'Congreso Joven de Ciencia', fecha: 'Mayo 2025', mes: '2025-05', lugar: 'Jauja', imagen: '/img/testimonios/congreso-ciencia.webp' },
      ],
    },
  ],
  citas: [
    { texto: 'Fui al hackathon sin saber programar y salí con mi primer proyecto y amigos de otros distritos.', nombre: 'Lucía M.', detalle: '17 años · Sausa' },
    { texto: 'Ver a jóvenes de Jauja que estudian en Lima me hizo pensar que yo también puedo.', nombre: 'Diego R.', detalle: '16 años · Yauyos' },
    { texto: 'En la feria vendí todos mis tejidos y conocí a otras chicas que también emprenden.', nombre: 'Rosa H.', detalle: '19 años · Huertas' },
    { texto: 'Plantamos 300 queñuas en un día. Fue la primera vez que sentí que mi comunidad me escuchaba.', nombre: 'Kevin P.', detalle: '15 años · Paca' },
    { texto: 'Después de la Noche de estrellas decidí que quiero estudiar física.', nombre: 'Ana Q.', detalle: '14 años · Jauja' },
  ],
};

// SRS 4 y 9: sección informativa de Aliados en el Home (metas + 5 categorías interactivas).
export const aliados = {
  titulo: 'Llega a la juventud de Jauja',
  bajada: 'Hatun Joven reúne en un solo día a jóvenes de toda la provincia. Esta es nuestra meta para el 6 de marzo:',
  metas: [
    { valor: '+350', texto: 'jóvenes de 14 a 20 años' },
    { valor: '89', texto: 'comunidades campesinas y centros poblados' },
    { valor: '34', texto: 'distritos: toda la provincia de Jauja' },
  ],
  subtituloRoles: 'Formas de sumarte como aliado',
  ayudaRoles: 'Pasa el cursor o toca una categoría para conocer el rol y postular.',
};

// RF-14: preguntas frecuentes pensadas para jóvenes de Jauja que quieren participar.
// Solo hechos confirmados. Pendiente de confirmar para agregar: refrigerio, certificado, qué llevar.
export const preguntas = {
  titulo: 'Preguntas frecuentes',
  items: [
    { p: '¿Quién puede ir?', r: 'Jóvenes de 14 a 20 años, de cualquiera de los 34 distritos de la provincia de Jauja. No importa si eres de la ciudad o de una comunidad.' },
    { p: '¿Cuánto cuesta?', r: 'Nada, es gratis. Solo tienes que inscribirte.' },
    { p: '¿Necesito saber de tecnología o emprendimiento?', r: 'No. Vienes a conocer: vas a escuchar a jóvenes que salieron de Jauja a estudiar y trabajar, y a descubrir oportunidades en tecnología, emprendimiento, activismo, ciencia y sociedad.' },
    { p: '¿Qué voy a hacer ese día?', r: 'Escucharás charlas y paneles en el escenario principal y recorrerás todos los stands de la feria de agrupaciones juveniles. El detalle por hora está en el cronograma, en la página del evento.' },
    { p: '¿Cuándo es?', r: 'El sábado 6 de marzo de 2027, en Jauja. El check-in empieza a las 9:00 y terminamos a las 17:00.' },
    { p: '¿Cómo me inscribo?', r: 'Toca «Inscríbete», entra con tu cuenta de Google o crea una con tu correo, y completa tus nombres, apellidos, edad, colegio y celular. Cada persona se inscribe una sola vez, con su propia cuenta.' },
    { p: '¿Cómo sé que quedé inscrito?', r: 'Al enviar el formulario verás tu pase de entrada con su código QR. Lo encuentras siempre en «Mi perfil», y el equipo te escribirá al celular que registraste.' },
  ],
};

// RF-11 / RF-13: completar cuando el equipo confirme los canales; lo vacío no se muestra.
export const contacto = {
  whatsapp: '', // solo dígitos con código de país, p. ej. '51987654321'
  correo: 'hatunjoven@gmail.com',
  redes: [
    { id: 'instagram', nombre: 'Instagram', url: 'https://www.instagram.com/hatunjoven/' },
    { id: 'facebook', nombre: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61595895055797' },
    { id: 'tiktok', nombre: 'TikTok', url: 'https://www.tiktok.com/@hatun.joven' },
    { id: 'linkedin', nombre: 'LinkedIn', url: 'https://www.linkedin.com/company/hatun-joven/' },
  ] as { id: 'instagram' | 'facebook' | 'tiktok' | 'linkedin'; nombre: string; url: string }[],
};

// Lo publicado en el CMS, encima de todo lo anterior (instantánea del build: npm run sync:cms).
aplicarCms({ evento, hero, encuentro, impacto, cronograma, preguntas, contacto, lugar, nosotros, aliados, cierre, testimonios }, cmsSnapshot);

/** ¿Se muestran /testimonios y sus accesos (Hero, «Ya lo hicimos antes», chatbot)? */
export const hayTestimonios = testimonios.mostrar && testimonios.equipos.length > 0;
