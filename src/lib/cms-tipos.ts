// Tipos y valores base del CMS híbrido de Hatun Joven (compartidos entre /admin/contenido y la web pública).
// IMPORTANTE: aquí solo viven datos 100 % públicos (cero correos personales, teléfonos internos ni notas).
import { hero, encuentro, impacto, cronograma, preguntas, contacto } from '../content/home';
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

export type ContenidoCms = {
  eventoId: string;
  hero: {
    bajada: string;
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
};

/** Construye el estado inicial del CMS a partir de los archivos estáticos de src/content/home.ts. */
export function contenidoCmsBase(eventoId = 'hj-2027'): ContenidoCms {
  return {
    eventoId,
    hero: {
      bajada: hero.bajada,
      fechaCorta: '6 MAR 2027',
      fechaLarga: 'Sábado 6 de marzo de 2027',
      ciudad: 'Jauja',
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
  };
}
