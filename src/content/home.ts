// Todo el texto del Home vive aquí (RNF-11). Fuente: brochure Hatun Joven vía SRS.
// Lo marcado "por confirmar" corresponde a las preguntas abiertas del SRS, sección 7.

export const evento = {
  fechaISO: '2027-03-06T09:00:00-05:00',
  fechaCorta: '6 MAR 2027',
  fechaLarga: 'Sábado 6 de marzo de 2027',
  ciudad: 'Jauja',
};

// Cada enlace del menú es una página propia (src/pages/<ruta>.astro).
export const nav = [
  { label: 'Nosotros', href: '/nosotros' },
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
  ctaSecundario: { label: 'Sé aliado', href: '/#aliados', modal: 'sponsor' },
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
    exitoTitulo: '¡Nos vemos en Jauja!',
    exito: 'Ya estás inscrito. Tu inscripción queda guardada en tu cuenta y el equipo de Hatun Joven se comunicará contigo con los detalles.',
    // Paso previo: la inscripción va ligada a la cuenta de Google de cada asistente.
    accesoTitulo: 'Primero, entra a tu cuenta',
    acceso: 'Entra con tu cuenta de Google. Así tu inscripción queda guardada en tu perfil y la puedes ver cuando quieras.',
    yaTitulo: '¡Ya estás inscrito!',
    ya: 'Tu inscripción al encuentro ya está guardada en tu cuenta.',
  },
  sponsor: {
    titulo: 'Postula como sponsor',
    bajada: 'Para organizaciones que quieren apoyar el encuentro y llegar a la juventud de Jauja.',
    exitoTitulo: '¡Gracias por sumarte!',
    exito: 'Recibimos tu postulación. El equipo de Hatun Joven se comunicará contigo muy pronto.',
    cruce: '¿Eres una agrupación estudiantil o juvenil? Postula como comunidad aliada',
  },
  comunidad: {
    titulo: '¿Quieres ser comunidad aliada?',
    bajada: 'Para agrupaciones estudiantiles o juveniles que quieren sumarse al movimiento y ser parte del encuentro.',
    exitoTitulo: '¡Gracias por sumarte!',
    exito: 'Recibimos tu postulación. El equipo de Hatun Joven se comunicará contigo muy pronto.',
    cruce: '¿Representas a una organización? Postula como sponsor',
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
  invitado: 'Entra con tu cuenta de Google para inscribirte al encuentro, ver tu inscripción y mantener tus datos al día.',
  inscripcionesTitulo: 'Mis inscripciones',
  sinInscripciones: 'Todavía no te inscribiste al encuentro.',
  qr: 'Aquí aparecerá tu código QR para entrar al encuentro.',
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

// Sección de aliados del Home: por ahora solo el encabezado; el contenido lo arma otro integrante.
export const aliados = {
  titulo: 'Aliados',
  bajada: 'Organizaciones y comunidades que hacen posible Hatun Joven.',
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
    { p: '¿Cómo me inscribo?', r: 'Toca «Inscríbete» y llena tus nombres, apellidos, edad, colegio y celular. Te toma un minuto.' },
    { p: '¿Cómo sé que quedé inscrito?', r: 'Al enviar el formulario verás un mensaje de confirmación, y el equipo te escribirá al celular que registraste.' },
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
