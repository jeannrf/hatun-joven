// Tipos y valores base del CMS híbrido de Hatun Joven (compartidos entre /admin/contenido y la web pública).
// IMPORTANTE: aquí solo viven datos 100 % públicos (cero correos personales, teléfonos internos ni notas).
import { evento, hero, encuentro, impacto, cronograma, preguntas, contacto, lugar, nosotros, aliados, cierre, testimonios } from '../content/home';
import type { CategoriaAliado } from '../content/aliados';

export type BloqueCronogramaCms = {
  inicio: string;
  fin: string;
  actividad: string;
  destacado?: boolean;
};

export type ZonaEncuentroCms = {
  numero: string;
  unidad: string;
  nombre: string;
  detalle: string;
};

export type CifraImpactoCms = {
  valor: number;
  prefijo: string;
  sufijo: string;
  label: string;
  detalle: string;
  decimales?: number;
};

export type PreguntaCms = {
  p: string;
  r: string;
};

export type SponsorPublicadoCms = {
  aliadoId: string;
  nombre: string;
  categoria: CategoriaAliado | string;
  rango?: string;
  logoUrl: string;
  webUrl?: string;
  orden: number;
  visible: boolean;
};

export type PonentePublicadoCms = {
  id: string;
  origen: 'ponente' | 'aliado';
  nombre: string;
  cargo: string;
  organizacion: string;
  participa: string;
  tema: string;
  fotoUrl: string;
  linkedinUrl?: string;
  bio?: string;
  orden: number;
  visible: boolean;
};

export type EventoTestimonioCms = {
  titulo: string;
  fecha: string;
  /** AAAA-MM: ordena los eventos en el quipu. */
  mes: string;
  lugar: string;
  /** Ruta de public/img (/img/...) o enlace https. */
  imagen: string;
};

export type EquipoTestimonioCms = {
  nombre: string;
  descripcion: string;
  eventos: EventoTestimonioCms[];
};

export type CitaTestimonioCms = {
  texto: string;
  nombre: string;
  detalle: string;
};

export type ContenidoCms = {
  eventoId: string;
  hero: {
    bajada: string;
    /** Inicio del encuentro con zona horaria de Perú, p. ej. 2027-03-06T09:00:00-05:00 (mueve la cuenta regresiva). */
    fechaISO: string;
    fechaCorta: string;
    fechaLarga: string;
    ciudad: string;
  };
  encuentro: {
    titulo: string;
    bajada: string;
    horario: string;
    zonas: ZonaEncuentroCms[];
  };
  impacto: {
    titulo: string;
    cifras: CifraImpactoCms[];
  };
  cronograma: {
    titulo: string;
    nota?: string;
    bloques: BloqueCronogramaCms[];
  };
  preguntas: {
    titulo: string;
    items: PreguntaCms[];
  };
  contacto: {
    correo: string;
    whatsapp: string;
    redes: { nombre: string; url: string }[];
  };
  sponsorsPublicados: SponsorPublicadoCms[];
  ponentesPublicados: PonentePublicadoCms[];
  // Secciones que cambian en la web al volver a desplegar (ver src/content/cms-aplicar.ts).
  lugar: {
    nombre: string;
    direccion: string;
    referencia: string;
    lat: number;
    lng: number;
  };
  nosotros: {
    titulo: string;
    texto: string;
    campos: string[];
  };
  aliados: {
    bajada: string;
    metas: { valor: string; texto: string }[];
  };
  cierre: {
    titulo: string;
    hashtag: string;
  };
  testimonios: {
    mostrar: boolean;
    titulo: string;
    bajada: string;
    equipos: EquipoTestimonioCms[];
    citas: CitaTestimonioCms[];
  };
};

/** Las claves de primer nivel que se guardan en `cms_borrador` y `cms_publicado` (iguales en firestore.rules). */
export const SECCIONES_CMS = [
  'hero', 'encuentro', 'impacto', 'cronograma', 'preguntas', 'contacto',
  'sponsorsPublicados', 'ponentesPublicados', 'lugar', 'nosotros', 'aliados', 'cierre', 'testimonios',
] as const;

/** Construye el estado inicial del CMS a partir de los archivos estáticos de src/content/home.ts. */
export function contenidoCmsBase(eventoId = 'hj-2027'): ContenidoCms {
  return {
    eventoId,
    hero: {
      bajada: hero.bajada,
      fechaISO: evento.fechaISO,
      fechaCorta: evento.fechaCorta,
      fechaLarga: evento.fechaLarga,
      ciudad: evento.ciudad,
    },
    encuentro: {
      titulo: encuentro.titulo,
      bajada: encuentro.bajada,
      horario: encuentro.horario,
      zonas: encuentro.zonas.map((z) => ({ ...z })),
    },
    impacto: {
      titulo: impacto.titulo,
      cifras: impacto.cifras.map((c) => ({ ...c })),
    },
    cronograma: {
      titulo: cronograma.titulo,
      nota: (cronograma as { nota?: string }).nota ?? '',
      bloques: cronograma.bloques.map((b) => ({
        inicio: b.inicio,
        fin: b.fin,
        actividad: b.actividad,
        destacado: Boolean((b as { destacado?: boolean }).destacado),
      })),
    },
    preguntas: {
      titulo: preguntas.titulo,
      items: preguntas.items.map((it) => ({ p: it.p, r: it.r })),
    },
    contacto: {
      correo: contacto.correo,
      whatsapp: contacto.whatsapp,
      redes: contacto.redes.map((r) => ({ nombre: r.nombre, url: r.url })),
    },
    sponsorsPublicados: [],
    ponentesPublicados: [],
    lugar: { nombre: lugar.nombre, direccion: lugar.direccion, referencia: lugar.referencia, lat: lugar.lat, lng: lugar.lng },
    nosotros: { titulo: nosotros.titulo, texto: nosotros.texto, campos: [...nosotros.campos] },
    aliados: { bajada: aliados.bajada, metas: aliados.metas.map((m) => ({ ...m })) },
    cierre: { titulo: cierre.titulo, hashtag: cierre.hashtag },
    testimonios: {
      mostrar: testimonios.mostrar,
      titulo: testimonios.titulo,
      bajada: testimonios.bajada,
      equipos: testimonios.equipos.map((e) => ({ ...e, eventos: e.eventos.map((v) => ({ ...v })) })),
      citas: testimonios.citas.map((c) => ({ ...c })),
    },
  };
}

/** Completa un documento del CMS (que puede ser de una versión anterior, sin las secciones nuevas) con los valores base. */
export function normalizarCms(raw: Record<string, any> | null, eventoId = 'hj-2027'): ContenidoCms {
  const base = contenidoCmsBase(eventoId);
  if (!raw) return base;
  const arr = <T>(v: unknown, def: T[]): T[] => (Array.isArray(v) ? (v as T[]) : def);
  return {
    eventoId,
    hero: { ...base.hero, ...(raw.hero ?? {}) },
    encuentro: { ...base.encuentro, ...(raw.encuentro ?? {}), zonas: arr(raw.encuentro?.zonas, base.encuentro.zonas) },
    impacto: { ...base.impacto, ...(raw.impacto ?? {}), cifras: arr(raw.impacto?.cifras, base.impacto.cifras) },
    cronograma: { ...base.cronograma, ...(raw.cronograma ?? {}), bloques: arr(raw.cronograma?.bloques, base.cronograma.bloques) },
    preguntas: { ...base.preguntas, ...(raw.preguntas ?? {}), items: arr(raw.preguntas?.items, base.preguntas.items) },
    contacto: { ...base.contacto, ...(raw.contacto ?? {}), redes: arr(raw.contacto?.redes, base.contacto.redes) },
    sponsorsPublicados: arr(raw.sponsorsPublicados, []),
    ponentesPublicados: arr(raw.ponentesPublicados, []),
    lugar: { ...base.lugar, ...(raw.lugar ?? {}) },
    nosotros: { ...base.nosotros, ...(raw.nosotros ?? {}), campos: arr(raw.nosotros?.campos, base.nosotros.campos) },
    aliados: { ...base.aliados, ...(raw.aliados ?? {}), metas: arr(raw.aliados?.metas, base.aliados.metas) },
    cierre: { ...base.cierre, ...(raw.cierre ?? {}) },
    testimonios: {
      ...base.testimonios,
      ...(raw.testimonios ?? {}),
      equipos: arr(raw.testimonios?.equipos, base.testimonios.equipos),
      citas: arr(raw.testimonios?.citas, base.testimonios.citas),
    },
  };
}

/** Solo las secciones del CMS, sin metadatos (para guardar en Firestore). */
export function seccionesCms(c: ContenidoCms) {
  return Object.fromEntries(SECCIONES_CMS.map((k) => [k, c[k]])) as Pick<ContenidoCms, (typeof SECCIONES_CMS)[number]>;
}

// ---------- Fecha del encuentro ----------
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_CORTOS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SET', 'OCT', 'NOV', 'DIC'];

/**
 * De «2027-03-06T09:00» (input datetime-local, hora de Perú) a las tres formas que usa la web:
 * ISO con zona (-05:00, Perú no cambia de hora), «6 MAR 2027» y «Sábado 6 de marzo de 2027».
 */
export function fechasDesdeLocal(local: string): { fechaISO: string; fechaCorta: string; fechaLarga: string } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!m) return null;
  const [a, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  const semana = new Date(Date.UTC(a, mes - 1, dia)).getUTCDay();
  return {
    fechaISO: `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00-05:00`,
    fechaCorta: `${dia} ${MESES_CORTOS[mes - 1]} ${a}`,
    fechaLarga: `${DIAS[semana]} ${dia} de ${MESES[mes - 1]} de ${a}`,
  };
}

/** De la fecha ISO guardada al valor del input datetime-local. */
export const fechaLocalDesdeISO = (iso: string) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.exec(iso)?.[0] ?? '';

// ---------- Validación antes de publicar ----------
// Mismos límites que src/content/cms-aplicar.ts: lo que no los cumple, la web lo ignoraría en silencio.
const lleno = (v: unknown, max: number) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const esImagen = (v: string) => /^\/[\w\-./]+$/.test(v) || /^https:\/\//i.test(v);

/** Problemas que impedirían que la web muestre lo publicado. Vacío = se puede publicar. */
export function validarCms(c: ContenidoCms): string[] {
  const e: string[] = [];
  if (Number.isNaN(Date.parse(c.hero.fechaISO))) e.push('Fecha: elige el día y la hora de inicio.');
  if (!lleno(c.hero.ciudad, 80)) e.push('Fecha: falta la ciudad.');
  if (!lleno(c.lugar.nombre, 160) || !lleno(c.lugar.direccion, 160)) e.push('Lugar: faltan el nombre o la dirección.');
  if (!Number.isFinite(c.lugar.lat) || !Number.isFinite(c.lugar.lng) || Math.abs(c.lugar.lat) > 90 || Math.abs(c.lugar.lng) > 180)
    e.push('Lugar: las coordenadas no son válidas (latitud, longitud).');
  if (!lleno(c.nosotros.titulo, 120) || !lleno(c.nosotros.texto, 600)) e.push('Nosotros: faltan el título o el texto.');
  if (!c.nosotros.campos.length || c.nosotros.campos.length > 8) e.push('Nosotros: pon entre 1 y 8 campos.');
  if (!c.aliados.metas.length || c.aliados.metas.length > 4 || c.aliados.metas.some((m) => !lleno(m.valor, 12) || !lleno(m.texto, 120)))
    e.push('Aliados: cada meta (1 a 4) necesita un valor corto (máx. 12) y un texto.');
  if (!lleno(c.cierre.titulo, 80) || !lleno(c.cierre.hashtag, 80)) e.push('Cierre: faltan el título o el hashtag.');

  const t = c.testimonios;
  if (t.equipos.length > 12) e.push('Testimonios: máximo 12 equipos.');
  if (t.citas.length > 30) e.push('Testimonios: máximo 30 citas.');
  t.equipos.forEach((eq, i) => {
    const n = `Testimonios, equipo ${i + 1}${eq.nombre ? ` («${eq.nombre}»)` : ''}`;
    if (!lleno(eq.nombre, 80)) e.push(`${n}: falta el nombre.`);
    if (eq.descripcion.length > 300) e.push(`${n}: la descripción pasa de 300 letras.`);
    if (!eq.eventos.length || eq.eventos.length > 12) e.push(`${n}: necesita entre 1 y 12 eventos.`);
    eq.eventos.forEach((v, k) => {
      const nv = `${n}, evento ${k + 1}`;
      if (!lleno(v.titulo, 120) || !lleno(v.fecha, 40) || !lleno(v.lugar, 80)) e.push(`${nv}: faltan título, fecha o lugar.`);
      if (!/^\d{4}-\d{2}$/.test(v.mes)) e.push(`${nv}: elige el mes.`);
      if (!lleno(v.imagen, 500) || !esImagen(v.imagen)) e.push(`${nv}: la foto debe ser /img/... o un enlace https://`);
    });
  });
  t.citas.forEach((ci, i) => {
    if (!lleno(ci.texto, 400) || !lleno(ci.nombre, 60) || ci.detalle.length > 80) e.push(`Testimonios, cita ${i + 1}: faltan el texto o el nombre.`);
  });
  if (t.mostrar && !t.equipos.length) e.push('Testimonios: para mostrarlos en la web, agrega al menos un equipo con un evento.');
  return e;
}
