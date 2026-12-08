// Base de conocimiento del chatbot (#chat). Es el corpus del RAG (src/lib/rag.ts) y también la
// respuesta de respaldo cuando no hay IA. Se arma con home.ts, que ya trae lo publicado en el CMS:
// si cambias un dato de la página (en el código o en /admin/contenido), el bot lo dice igual.
// `recargarChatbot()` lo vuelve a armar cuando llega una publicación nueva (navegador y Worker). Nunca inventa: lo que el equipo aún no confirma (refrigerio, certificado,
// qué llevar) se dice tal cual.
//
// Cada tema tiene:
//   claves   palabras con las que la gente pregunta (sin tildes)
//   r.texto  la respuesta
//   r.acciones  botones (abrir un formulario o un enlace)
//   r.revisa    la sección de la página que el bot recomienda mirar
//   r.sigue     temas que se sugieren después (chips)
import { evento, nosotros, cronograma, encuentro, aliados, preguntas, contacto, cierre, impacto, lugar, hayTestimonios } from './home';
import { ALIADOS_CATEGORIAS_INFO } from './aliados';

export interface Accion { label: string; modal?: string; href?: string }
export interface Seccion { nombre: string; href: string }
export interface Respuesta {
  texto: string[];
  lista?: string[];
  acciones?: Accion[];
  revisa?: Seccion;
  sigue?: string[];
}
export interface Tema { id: string; chip?: string; claves: string[]; r: Respuesta }

// Secciones de la página a las que el bot puede mandar.
export const S = {
  nosotros: { nombre: 'Nosotros', href: '/nosotros' },
  evento: { nombre: 'El evento', href: '/evento' },
  llegar: { nombre: 'Cómo llegar', href: '/evento#como-llegar' },
  cronograma: { nombre: 'Cronograma', href: '/evento#cronograma' },
  impacto: hayTestimonios ? { nombre: 'Lo que ya hicimos', href: '/testimonios' } : { nombre: 'Ya lo hicimos antes', href: '/#impacto' },
  preguntas: { nombre: 'Preguntas frecuentes', href: '/preguntas' },
  pasaporte: { nombre: 'Pasaporte Hatun Joven', href: '/#pasaporte' },
  privacidad: { nombre: 'Política de privacidad', href: '/privacidad' },
  condiciones: { nombre: 'Condiciones de participación', href: '/condiciones' },
} satisfies Record<string, Seccion>;

/** Orden para rellenar sugerencias cuando las de un tema ya se vieron: recorre toda la página. */
export const RECORRIDO = ['fecha', 'quehatun', 'programa', 'impacto', 'aliado', 'quien', 'lugar', 'pasaporte', 'costo', 'zonas', 'inscripcion', 'contacto'];

const inscribete: Accion = { label: 'Inscríbete', modal: 'inscripcion' };
const sumate: Accion = { label: 'Postula como aliado', modal: 'aliado' };

/** Arma todas las respuestas con los datos de home.ts tal como están AHORA. */
function armar() {
  const faq = (inicio: string) => preguntas.items.find((i) => i.p.startsWith(inicio))?.r ?? '';
  const bloque = (nombre: string) => cronograma.bloques.find((b) => b.actividad.toLowerCase().includes(nombre));
  const checkin = cronograma.bloques[0];
  const fin = cronograma.bloques[cronograma.bloques.length - 1].fin;
  const pasaporte = bloque('pasaporte');
  const almuerzo = bloque('almuerzo');
  const cifra = (c: (typeof impacto.cifras)[number]) => `${c.prefijo}${c.valor}${c.sufijo}`;

  const rol = (id: string) => { const c = ALIADOS_CATEGORIAS_INFO.find((x) => x.id === id); return c ? `${c.titulo}: ${c.descripcion}` : ''; };

  const canales: string[] = [
    ...(contacto.whatsapp ? [`WhatsApp: +${contacto.whatsapp}`] : []),
    ...(contacto.correo ? [`Correo: ${contacto.correo}`] : []),
    ...contacto.redes.map((r) => `${r.nombre}: ${r.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}`),
  ];
  const accionesContacto: Accion[] = [
    ...(contacto.whatsapp ? [{ label: 'WhatsApp', href: `https://wa.me/${contacto.whatsapp}` }] : []),
    ...(contacto.correo ? [{ label: 'Escribir correo', href: `mailto:${contacto.correo}` }] : []),
    ...(contacto.redes[0] ? [{ label: contacto.redes[0].nombre, href: contacto.redes[0].url }] : []),
  ];
  const pendiente = (que: string): string[] => [
    `${que} todavía lo estamos confirmando con el equipo, y no quiero decirte algo que luego cambie.`,
    'Apenas esté listo lo publicamos aquí y en nuestras redes. Si te inscribes, también te escribimos al celular.',
  ];

  const bienvenida: Respuesta = {
    texto: [
      '¡Hola! Soy el asistente de Hatun Joven.',
      `Resuelvo tus dudas sobre el encuentro del ${evento.fechaLarga.toLowerCase()} en ${evento.ciudad}. Escribe tu pregunta o toca una de estas:`,
    ],
    sigue: ['fecha', 'quien', 'quehatun', 'programa', 'aliado'],
  };

  const noEntendi: Respuesta = {
    texto: [
      'Uy, esa no me la sé todavía. Prueba con otras palabras o elige un tema.',
      ...(canales.length ? ['Si prefieres, escríbele directo al equipo:'] : []),
    ],
    lista: canales.length ? canales : undefined,
    revisa: S.preguntas,
    sigue: ['fecha', 'inscripcion', 'contacto'],
  };

  /** Pregunta que no tiene que ver con el encuentro: no se responde, se invita a preguntar del evento. */
  const fueraDeTema: Respuesta = {
    texto: [
      'Eso no tiene que ver con el encuentro, así que ahí no te puedo ayudar.',
      `Yo solo resuelvo dudas de Hatun Joven: pregúntame, por ejemplo, cuándo es, cómo inscribirte o dónde queda en ${evento.ciudad}.`,
    ],
    sigue: ['fecha', 'inscripcion', 'lugar'],
  };

  const temas: Tema[] = [
    {
      id: 'saludo',
      claves: ['hola', 'buenas', 'buenos dias', 'buenas tardes', 'hey', 'que tal', 'alo'],
      r: { texto: ['¡Hola! ¿Qué quieres saber del encuentro?'], sigue: ['fecha', 'quien', 'quehatun'] },
    },
    {
      id: 'gracias',
      claves: ['gracias', 'genial', 'chevere', 'bacan', 'perfecto', 'listo', 'ok', 'okey', 'vale', 'excelente'],
      r: { texto: [`¡De nada! ${cierre.titulo}`], acciones: [inscribete] },
    },

    // ---------- El encuentro (#evento) ----------
    {
      id: 'fecha',
      chip: '¿Cuándo es?',
      claves: ['cuando', 'fecha', 'evento', 'dia', 'hora', 'horario', 'empieza', 'inicia', 'comienza', 'termina', 'acaba', 'sabado', 'marzo', 'falta', 'dura', 'duracion', 'cuanto dura'],
      r: {
        texto: [
          `El ${evento.fechaLarga.toLowerCase()}, en ${evento.ciudad}.`,
          `El check-in empieza a las ${checkin.inicio} y terminamos a las ${fin}. Es un día entero.`,
        ],
        acciones: [inscribete],
        revisa: S.evento,
        sigue: ['lugar', 'quien', 'programa'],
      },
    },
    {
      id: 'lugar',
      chip: '¿Dónde es?',
      claves: ['donde', 'lugar', 'direccion', 'local', 'llegar', 'ubicacion', 'auditorio', 'mapa', 'sede', 'queda', 'llego', 'como voy', 'transporte'],
      r: {
        texto: [
          `Es en el ${lugar.nombre} (${lugar.direccion}). ${lugar.referencia}`,
          'En la sección «Cómo llegar» ves el mapa y, si nos das tu ubicación, te armamos la ruta desde donde estás.',
        ],
        acciones: [{ label: 'Ver el mapa', href: '/evento#como-llegar' }, inscribete],
        revisa: S.llegar,
        sigue: ['zonas', 'llevar'],
      },
    },
    {
      id: 'zonas',
      chip: '¿Qué zonas hay?',
      claves: ['zona', 'stand', 'feria', 'escenario', 'capacidad', 'cuantas personas', 'aforo', 'espacio'],
      r: {
        texto: ['El encuentro tiene dos zonas:'],
        lista: encuentro.zonas.map((z) => `${z.nombre} (${z.numero} ${z.unidad}): ${z.detalle}`),
        revisa: S.evento,
        sigue: ['comunidad', 'programa'],
      },
    },

    // ---------- Quién puede ir y cómo (#preguntas, privacidad, condiciones) ----------
    {
      id: 'quien',
      chip: '¿Quién puede ir?',
      claves: ['quien', 'edad', 'anos', 'puedo ir', 'puedo asistir', 'requisito', 'menor', 'mayor', 'distrito', 'comunidad campesina', 'provincia', 'participar', 'pueden participar', 'pueden ir', 'colegio'],
      r: {
        texto: [
          faq('¿Quién'),
          'Si tienes menos de 14 años, también puedes inscribirte: el formulario te pedirá confirmar que tu mamá, papá o un adulto responsable sabe que irás.',
        ],
        acciones: [inscribete],
        revisa: S.preguntas,
        sigue: ['saber', 'costo'],
      },
    },
    {
      id: 'costo',
      chip: '¿Cuánto cuesta?',
      claves: ['cuesta', 'costo', 'precio', 'pagar', 'pago', 'gratis', 'gratuito', 'cobran', 'soles', 'entrada', 'ticket'],
      r: { texto: [faq('¿Cuánto')], acciones: [inscribete], revisa: S.condiciones, sigue: ['quien', 'certificado'] },
    },
    {
      id: 'inscripcion',
      chip: '¿Cómo me inscribo?',
      claves: ['inscribo', 'inscribir', 'inscripcion', 'registro', 'registrar', 'formulario', 'anotar', 'apuntar', 'cupo', 'vacante', 'link'],
      r: { texto: [faq('¿Cómo me')], acciones: [inscribete], revisa: S.privacidad, sigue: ['confirmacion', 'datos'] },
    },
    {
      id: 'confirmacion',
      chip: '¿Ya quedé inscrito?',
      claves: ['confirmacion', 'confirmar', 'inscrito', 'quede', 'me escriben', 'verificar', 'mensaje de confirmacion'],
      r: { texto: [faq('¿Cómo sé')], acciones: accionesContacto, sigue: ['llevar', 'contacto'] },
    },
    {
      id: 'saber',
      chip: '¿Necesito experiencia?',
      claves: ['saber', 'tecnologia', 'experiencia', 'conocimiento', 'programar', 'emprendimiento', 'necesito saber', 'nivel'],
      r: { texto: [faq('¿Necesito')], acciones: [inscribete], revisa: S.nosotros, sigue: ['quehatun', 'impacto'] },
    },
    {
      id: 'datos',
      chip: '¿Qué hacen con mis datos?',
      claves: ['datos', 'privacidad', 'ley', 'seguro', 'informacion personal', 'mis datos'],
      r: {
        texto: ['Tus datos solo se usan para gestionar tu participación, conforme a la Ley N.º 29733. Compartirlos con aliados es opcional y solo si tú lo marcas.'],
        revisa: S.privacidad,
        sigue: ['inscripcion', 'quien'],
      },
    },

    // ---------- El día (#cronograma, #pasaporte) ----------
    {
      id: 'programa',
      chip: '¿Qué haré ese día?',
      claves: ['cronograma', 'programa', 'actividad', 'actividades', 'agenda', 'que hare', 'que haremos', 'que hay', 'charla', 'ponente', 'panel', 'itinerario', 'que se hace'],
      r: {
        texto: [faq('¿Qué voy'), 'Así va el día:'],
        lista: cronograma.bloques.map((b) => `${b.inicio} – ${b.fin} · ${b.actividad}`),
        revisa: S.cronograma,
        sigue: ['pasaporte', 'zonas', 'comida'],
      },
    },
    {
      id: 'pasaporte',
      chip: '¿Qué es el Pasaporte?',
      claves: ['pasaporte', 'dinamica'],
      r: {
        texto: pasaporte
          ? [
              `La ${pasaporte.actividad} es uno de los momentos destacados del día: va de ${pasaporte.inicio} a ${pasaporte.fin}.`,
              'Cómo funciona es sorpresa: te lo contamos ese día. Mientras, mira tu pasaporte al final de la página.',
            ]
          : ['Los detalles de las dinámicas te los contamos ese día.'],
        revisa: S.pasaporte,
        sigue: ['zonas', 'impacto'],
      },
    },
    {
      id: 'comida',
      chip: '¿Dan almuerzo?',
      claves: ['comida', 'almuerzo', 'refrigerio', 'comer', 'snack', 'lonche', 'desayuno', 'agua'],
      r: {
        texto: [
          ...(almuerzo ? [`Hay una pausa de ${almuerzo.actividad.toLowerCase()} de ${almuerzo.inicio} a ${almuerzo.fin}.`] : []),
          ...pendiente('Si habrá refrigerio o almuerzo incluido'),
        ],
        revisa: S.cronograma,
        sigue: ['llevar', 'certificado'],
      },
    },
    {
      id: 'certificado',
      chip: '¿Dan certificado?',
      claves: ['certificado', 'constancia', 'diploma', 'certificacion'],
      r: { texto: pendiente('Lo del certificado'), revisa: S.preguntas, sigue: ['llevar', 'contacto'] },
    },
    {
      id: 'llevar',
      chip: '¿Qué llevo ese día?',
      claves: ['llevar', 'traer', 'dni', 'ropa', 'vestir', 'necesito llevar', 'que llevo'],
      r: { texto: pendiente('La lista de qué llevar'), sigue: ['fecha', 'contacto'] },
    },

    // ---------- El movimiento (#nosotros, #impacto) ----------
    {
      id: 'quehatun',
      chip: '¿Qué es Hatun Joven?',
      claves: ['que es hatun', 'hatun joven', 'movimiento', 'quienes son', 'quien organiza', 'organizadores', 'nosotros', 'equipo', 'mision'],
      r: {
        texto: [nosotros.texto, `${nosotros.puenteIntro}:`],
        lista: nosotros.campos,
        revisa: S.nosotros,
        sigue: ['impacto', 'contacto'],
      },
    },
    {
      id: 'impacto',
      chip: '¿Qué han hecho antes?',
      claves: ['antes', 'trayectoria', 'experiencia previa', 'anteriores', 'hecho', 'logros', 'confiable', 'serio', 'cifras', 'asistentes'],
      r: {
        texto: [`${impacto.titulo}:`],
        lista: impacto.cifras.map((c) => `${cifra(c)} ${c.label.toLowerCase()}: ${c.detalle}`),
        revisa: S.impacto,
        sigue: ['aliado', 'quehatun'],
      },
    },

    // ---------- Aliados (#aliados) ----------
    {
      id: 'aliado',
      chip: 'Quiero ser aliado',
      claves: ['aliado', 'aliarse', 'alianza', 'sumar', 'apoyar', 'colaborar'],
      r: {
        texto: [aliados.bajada.replace(/:$/, '.'), 'Puedes sumarte desde cualquiera de estos roles:'],
        lista: ALIADOS_CATEGORIAS_INFO.map((c) => `${c.titulo}: ${c.descripcion}`),
        acciones: [sumate],
        sigue: ['impacto', 'zonas'],
      },
    },
    {
      id: 'sponsor',
      chip: 'Soy una organización',
      claves: ['sponsor', 'auspicio', 'auspiciar', 'patrocinar', 'patrocinio', 'empresa', 'organizacion', 'universidad', 'marca', 'paquete'],
      r: {
        texto: [
          rol('Sponsor Financiero'),
          `Nuestra meta: ${aliados.metas.map((m) => `${m.valor} ${m.texto}`).join(', ')}. Postula y el equipo te contacta con los paquetes.`,
        ],
        acciones: [sumate],
        sigue: ['impacto', 'comunidad'],
      },
    },
    {
      id: 'comunidad',
      chip: 'Somos una agrupación',
      claves: ['agrupacion', 'comunidad aliada', 'colectivo', 'club', 'voluntario', 'voluntariado', 'coorganizar', 'co-organizar', 'tener un stand'],
      r: {
        texto: ['¡Las agrupaciones juveniles son el corazón de la feria! Postula como aliado: elige el rol que mejor te queda y cuéntanos qué quieres aportar.', rol('Partner in Kind')],
        acciones: [sumate],
        sigue: ['zonas', 'sponsor'],
      },
    },

    // ---------- Contacto ----------
    {
      id: 'contacto',
      chip: 'Hablar con el equipo',
      claves: ['contacto', 'contactar', 'correo', 'email', 'whatsapp', 'telefono', 'numero', 'celular de', 'redes', 'instagram', 'tiktok', 'facebook', 'linkedin', 'humano', 'persona'],
      r: {
        texto: canales.length ? ['Puedes escribirle directo al equipo:'] : ['Pronto publicamos los canales de contacto.'],
        lista: canales.length ? canales : undefined,
        acciones: accionesContacto,
        sigue: ['quehatun', 'fecha'],
      },
    },
  ];

  return { bienvenida, noEntendi, fueraDeTema, temas };
}

export let { bienvenida, noEntendi, fueraDeTema, temas } = armar();

/** Vuelve a armar las respuestas después de aplicar una publicación nueva del CMS sobre home.ts. */
export function recargarChatbot() {
  ({ bienvenida, noEntendi, fueraDeTema, temas } = armar());
}
