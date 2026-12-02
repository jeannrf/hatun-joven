// Todo el texto del Home vive aquí (RNF-11). Fuente: brochure Hatun Joven vía SRS.
// Lo marcado "por confirmar" corresponde a las preguntas abiertas del SRS, sección 7.

export const evento = {
  fechaISO: '2027-03-06T09:00:00-05:00',
  fechaCorta: '6 MAR 2027',
  fechaLarga: 'Sábado 6 de marzo de 2027',
  ciudad: 'Jauja',
};

// Cada botón del menú lleva a su propio apartado. `chat: true` haría que el botón abra el chat
// en modo «Pregunta lo que sea» en vez de navegar.
export const nav: { label: string; href: string; chat?: boolean }[] = [
  { label: 'Nosotros', href: '/nosotros' },
  { label: 'Evento', href: '/evento' },
  { label: 'Aliados', href: '/aliados' },
  { label: 'Preguntas', href: '/preguntas' },
];

export const hero = {
  bajada:
    'Un movimiento de liderazgo e impacto social juvenil en la Primera Capital Histórica del Perú.',
  // `modal` abre el formulario; `href` es el destino si no hay JavaScript.
  ctaPrimario: { label: 'Inscríbete', href: '#inscribete', modal: 'inscripcion' },
  ctaSecundario: { label: 'Sé aliado', href: '#aliados', modal: 'sponsor' },
};

export const nosotros = {
  titulo: 'Salimos de Jauja. Volvemos por Jauja.',
  texto:
    'Somos un movimiento de jóvenes migrantes jaujinos que salieron a estudiar y trabajar, y hoy vuelven para crear oportunidades en su tierra.',
  puenteIntro: 'Tendemos un puente entre la juventud rural y las oportunidades en',
  campos: ['Tecnología', 'Emprendimiento', 'Activismo', 'Ciencia', 'Sociedad'],
  lema: ['Conoce', 'Conecta', 'Crea'],
};

// Métricas por confirmar (SRS pregunta 7).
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
    exito: 'Ya estás inscrito. El equipo de Hatun Joven se comunicará contigo con los detalles.',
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
    bajada: 'Para agrupaciones estudiantiles o juveniles que quieren sumarse al movimiento y co-organizar el encuentro.',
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


// SRS 5: el evento.
export const encuentro = {
  titulo: 'El encuentro',
  bajada: 'Un día entero en Jauja para conocer, conectar y crear con jóvenes de toda la provincia.',
  horario: '9:00 – 17:00',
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

// Página /testimonios (no está en el menú; se llega desde «Ya lo hicimos antes»).
// EJEMPLOS INVENTADOS: los equipos, eventos, nombres y citas son de muestra. Para reemplazarlos
// edita este objeto y pon las fotos reales (4:3) en public/img/testimonios.
// `mes` (AAAA-MM) ordena los eventos en el quipu y le pone sus nudos.
export const testimonios = {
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

// SRS 4 y 9: por qué sumarse como aliado (metas del encuentro, no resultados).
export const aliados = {
  titulo: 'Llega a la juventud de Jauja',
  bajada: 'Hatun Joven reúne en un solo día a jóvenes de toda la provincia. Esta es nuestra meta para el 6 de marzo:',
  metas: [
    { valor: '+350', texto: 'jóvenes de 14 a 20 años' },
    { valor: '89', texto: 'comunidades campesinas y centros poblados' },
    { valor: '34', texto: 'distritos: toda la provincia de Jauja' },
  ],
  caminos: [
    { modal: 'sponsor', titulo: 'Sponsor', texto: 'Para organizaciones que quieren apoyar el encuentro y llegar a la juventud de Jauja.', cta: 'Postula como sponsor' },
    { modal: 'comunidad', titulo: 'Comunidad aliada', texto: 'Para agrupaciones estudiantiles o juveniles que quieren sumarse al movimiento y co-organizar el encuentro.', cta: 'Postula como comunidad' },
  ],
};

// RF-14: preguntas frecuentes pensadas para jóvenes de Jauja que quieren participar.
// Solo hechos confirmados. Pendiente de confirmar para agregar: refrigerio, certificado, qué llevar.
export const preguntas = {
  titulo: 'Preguntas frecuentes',
  items: [
    { p: '¿Quién puede ir?', r: 'Jóvenes de 14 a 20 años, de cualquiera de los 34 distritos de la provincia de Jauja. No importa si eres de la ciudad o de una comunidad.' },
    { p: '¿Cuánto cuesta?', r: 'Nada, es gratis. Solo tienes que inscribirte.' },
    { p: '¿Necesito saber de tecnología o emprendimiento?', r: 'No. Vienes a conocer: vas a escuchar a jóvenes que salieron de Jauja a estudiar y trabajar, y a descubrir oportunidades en tecnología, emprendimiento, activismo, ciencia y sociedad.' },
    { p: '¿Qué voy a hacer ese día?', r: 'Escucharás charlas y paneles en el escenario principal y recorrerás todos los stands de la feria de agrupaciones juveniles. El detalle por hora está en el cronograma.' },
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

// ---------------------------------------------------------------------------------------------
// APARTADOS (/evento, /nosotros, /aliados). BORRADOR para revisión del equipo: las etapas, las
// dinámicas y los formatos se armaron con el cronograma y las zonas confirmadas; los detalles de
// cada dinámica (cómo se juega, qué se gana) están por confirmar.
// ---------------------------------------------------------------------------------------------

export const paginaEvento = {
  cinta: 'El evento',
  titulo: 'Así se vive un día Hatun Joven',
  bajada: 'Llegas, conoces, conectas y creas. Aquí están las etapas del día, las dinámicas, los formatos y la hora exacta de cada cosa.',
  // `bloques`: posiciones en cronograma.bloques que caen en cada etapa.
  etapas: [
    { nombre: 'Llega', hora: '9:00', texto: 'Haces check-in, recibes tu pasaporte y te ubicas. Abrimos con la bienvenida y la inauguración.', bloques: [0, 1], motivo: 'llama' },
    { nombre: 'Conoce', hora: '10:20', texto: 'Jóvenes que salieron de Jauja te cuentan qué hay allá afuera: el ecosistema de juventudes y el de emprendimiento.', bloques: [2, 3, 4], motivo: 'rombo' },
    { nombre: 'Conecta', hora: '13:00', texto: 'Almuerzas y te sumas a las dinámicas con agrupaciones juveniles: equipos mezclados, retos cortos y gente nueva.', bloques: [5, 6], motivo: 'flor' },
    { nombre: 'Crea', hora: '15:40', texto: 'Charlas de liderazgo, panel y círculos con los ponentes para que te lleves un plan, no solo una foto.', bloques: [7, 8], motivo: 'venado' },
  ] as { nombre: string; hora: string; texto: string; bloques: number[]; motivo: 'llama' | 'rombo' | 'flor' | 'venado' }[],
  dinamicas: [
    {
      nombre: 'Pasaporte Hatun Joven',
      cuando: '11:00 – 11:45',
      texto: 'Al entrar recibes un pasaporte. Recorre los stands de la feria, conversa con cada agrupación y consigue su sello. Es la excusa perfecta para hablar con todos.',
      pasos: ['Recibe tu pasaporte en el check-in', 'Visita los stands de la Zona 2', 'Junta los sellos y muéstralo al final'],
      imagen: '',
    },
    {
      nombre: 'Retos con agrupaciones',
      cuando: '14:00 – 15:40',
      texto: 'Las comunidades juveniles arman retos de tecnología, emprendimiento, activismo, ciencia y sociedad. Te tocan compañeros de otros distritos.',
      pasos: ['Formamos equipos mezclados', 'Cada agrupación lanza un reto', 'Presentan su idea en pocos minutos'],
      imagen: '',
    },
    {
      nombre: 'Círculos con ponentes',
      cuando: '16:40 – 17:00',
      texto: 'Para cerrar, grupos pequeños alrededor de cada ponente. Pregunta lo que no te animaste a preguntar frente a 400 personas.',
      pasos: ['Elige al ponente que te interesa', 'Siéntate en su círculo', 'Pregunta sin micrófono ni nervios'],
      imagen: '',
    },
  ],
  formatos: [
    { nombre: 'Keynote', zona: 'Zona 1', texto: 'Una persona, una historia y una idea fuerza para arrancar el día.', imagen: '' },
    { nombre: 'Panel', zona: 'Zona 1', texto: 'Varias voces conversan sobre un tema y responden preguntas del público.', imagen: '' },
    { nombre: 'Pitching', zona: 'Zona 1', texto: 'Proyectos jóvenes presentados en pocos minutos frente a todo el auditorio.', imagen: '' },
    { nombre: 'Feria', zona: 'Zona 2', texto: 'Más de 15 stands de comunidades y organizaciones juveniles para recorrer a tu ritmo.', imagen: '' },
    { nombre: 'Dinámica', zona: 'Zona 1 y 2', texto: 'Retos en equipo para moverte, conocer gente y crear algo juntos.', imagen: '' },
    { nombre: 'Círculo', zona: 'Zona 1', texto: 'Conversación pequeña y cercana con un ponente, sin escenario de por medio.', imagen: '' },
  ],
};

export const paginaNosotros = {
  cinta: 'Nosotros',
  titulo: 'Somos de aquí y volvimos',
  bajada: 'Nuestra historia y la de quienes ya vivieron nuestros eventos.',
  historia: [
    { paso: 'Salimos', texto: 'A estudiar y trabajar lejos de Jauja.', imagen: '' },
    { paso: 'Aprendimos', texto: 'Organizando hackathons, congresos y ponencias.', imagen: '' },
    { paso: 'Volvemos', texto: 'Para crear oportunidades en nuestra tierra.', imagen: '' },
  ],
};

export const paginaAliados = {
  cinta: 'Aliados',
  titulo: 'Súmate al movimiento',
  bajada: 'Organizaciones, universidades, empresas y agrupaciones juveniles que quieren llegar a la juventud de Jauja y hacer algo con ella.',
  ganas: [
    { titulo: 'Llegas a toda la provincia', texto: 'Jóvenes de los 34 distritos y de comunidades a las que casi nunca llega una convocatoria.' },
    { titulo: 'Un stand en la feria', texto: 'Algunas agrupaciones tienen su espacio en la Zona 2. Se asigna caso por caso.' },
    { titulo: 'Co-organizas el encuentro', texto: 'Las comunidades aliadas proponen dinámicas y retos y se suben al escenario con nosotros.' },
    { titulo: 'Tu nombre en el movimiento', texto: 'Te presentamos los paquetes para sponsors en una reunión, con el detalle de qué incluye cada uno.' },
  ],
  pasos: [
    { titulo: 'Postula', texto: 'Llena el formulario de sponsor o de comunidad. Te toma dos minutos.' },
    { titulo: 'Conversamos', texto: 'El equipo te escribe, te cuenta cómo sumarte y resuelve tus dudas.' },
    { titulo: 'Nos vemos en Jauja', texto: 'El 6 de marzo de 2027 vivimos el encuentro juntos.' },
  ],
};

// /preguntas: arriba la invitación al chat (con una conversación de ejemplo), abajo las frecuentes.
export const paginaPreguntas = {
  cinta: 'Preguntas',
  titulo: '¿Tienes una duda?',
  bajada: 'Nuestro chat te responde al toque, a cualquier hora. Pregúntale lo que sea sobre el encuentro.',
  cta: 'Pregunta lo que sea',
  ejemplos: [
    { p: '¿Tengo que pagar algo?', r: 'Nada, es gratis. Solo tienes que inscribirte.' },
    { p: '¿Y si soy de una comunidad lejos?', r: 'Puedes venir igual: es para jóvenes de los 34 distritos. Te ayudo a ver cómo llegar.' },
  ],
};
