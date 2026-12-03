// Catálogo y tipos compartidos para Aliados (landing, modal de inscripción, Firebase y Event Hub / CMS).
// Fuente única de verdad para categorías, estados, vínculos y campos condicionales.
import type { Motif } from '../components/motifs';

export const CATEGORIAS_ALIADO = [
  'Sponsor Financiero',
  'Media Partner',
  'Partner in Kind',
  'Academic/Institucional',
  'Speaker',
] as const;

export type CategoriaAliado = (typeof CATEGORIAS_ALIADO)[number];

export interface InfoCategoriaAliado {
  id: CategoriaAliado;
  titulo: string;
  descripcion: string;
  motivo: Motif;
  etiquetaCorta: string;
}

export const ALIADOS_CATEGORIAS_INFO: readonly InfoCategoriaAliado[] = [
  {
    id: 'Sponsor Financiero',
    titulo: 'Sponsor Financiero',
    etiquetaCorta: 'Financiamiento',
    motivo: 'rombo',
    descripcion:
      'Impulsan económicamente el encuentro, haciendo posible la logística, el espacio y las herramientas para conectar el talento joven con Jauja.',
  },
  {
    id: 'Media Partner',
    titulo: 'Media Partner',
    etiquetaCorta: 'Difusión y medios',
    motivo: 'greca',
    descripcion:
      'Amplifican nuestra voz en medios locales y digitales, llevando las historias y proyectos de desarrollo de Jauja a toda la comunidad.',
  },
  {
    id: 'Partner in Kind',
    titulo: 'Partner in Kind',
    etiquetaCorta: 'Aporte en especie',
    motivo: 'flor',
    descripcion:
      'Aportan productos, servicios clave o espacios operativos esenciales para que la experiencia de los asistentes sea inolvidable.',
  },
  {
    id: 'Academic/Institucional',
    titulo: 'Academic / Institucional',
    etiquetaCorta: 'Respaldo técnico',
    motivo: 'venado',
    descripcion:
      'Aportan respaldo técnico, conocimiento e investigación para fortalecer el ecosistema de proyectos locales y el desarrollo de la provincia.',
  },
  {
    id: 'Speaker',
    titulo: 'Speaker',
    etiquetaCorta: 'Ponentes y referentes',
    motivo: 'llama',
    descripcion:
      'Jóvenes jaujinos y referentes que comparten sus experiencias, casos de éxito y visión para inspirar el retorno y la acción en nuestra tierra.',
  },
] as const;

export const VINCULOS_JAUJA = [
  'Vivo en Jauja',
  'Soy de Jauja y vivo fuera',
  'Tengo raíces jaujinas',
  'Aliado externo',
] as const;

export type VinculoJauja = (typeof VINCULOS_JAUJA)[number];

export const ESTADOS_ALIADO = [
  'pendiente',
  'en_revision',
  'aprobado',
  'publicado',
  'rechazado',
] as const;

export type EstadoAliado = (typeof ESTADOS_ALIADO)[number];

export const ESTADO_ALIADO_LABELS: Record<EstadoAliado, string> = {
  pendiente: 'Pendiente',
  en_revision: 'En revisión',
  aprobado: 'Aprobado',
  publicado: 'Publicado',
  rechazado: 'Rechazado',
};

export const RANGOS_APORTE = ['Semilla', 'Impulso', 'Principal'] as const;

export const TIPOS_MEDIO = [
  'Radio',
  'TV',
  'Prensa escrita',
  'Medio digital',
  'Podcast/Creador',
] as const;

export const TIPOS_APORTE_KIND = [
  'Alimentación/Catering',
  'Transporte',
  'Local/Infraestructura',
  'Merchandising',
  'Tecnología/Equipos',
  'Otro',
] as const;

export const TIPOS_RESPALDO_ACADEMICO = [
  'Aval institucional',
  'Convocatoria de jóvenes',
  'Presentación de proyectos/investigación',
  'Mentores',
] as const;

export const FORMATOS_SPEAKER = [
  'Ponencia individual',
  'Panel/Conversatorio',
  'Taller práctico',
] as const;

export const CODIGOS_PAIS = [
  { codigo: '+51', pais: 'Perú (+51)' },
  { codigo: '+1', pais: 'EE. UU. / Canadá (+1)' },
  { codigo: '+34', pais: 'España (+34)' },
  { codigo: '+54', pais: 'Argentina (+54)' },
  { codigo: '+56', pais: 'Chile (+56)' },
  { codigo: '+57', pais: 'Colombia (+57)' },
  { codigo: '+52', pais: 'México (+52)' },
  { codigo: '+593', pais: 'Ecuador (+593)' },
  { codigo: '+591', pais: 'Bolivia (+591)' },
  { codigo: '+55', pais: 'Brasil (+55)' },
  { codigo: '+44', pais: 'Reino Unido (+44)' },
  { codigo: '+49', pais: 'Alemania (+49)' },
  { codigo: '+33', pais: 'Francia (+33)' },
  { codigo: '+39', pais: 'Italia (+39)' },
] as const;

export const AUTORIZACION_PUBLICACION_TEXTO =
  'Autorizo el uso de mi nombre, fotografía o logotipo institucional/comercial en la página web y piezas de difusión del evento en caso de ser aprobado.';

export const NOTA_PARTICIPANTE_TEXTO =
  'Ser participante te da acceso completo a los conversatorios, exposición de proyectos locales y espacios de networking en Jauja. Es ideal para jóvenes jaujinos (residentes o en el exterior) y público interesado en conectar, aprender y sumar ideas para el desarrollo de nuestra tierra.';

export const MAX_ARCHIVO_BYTES = 5 * 1024 * 1024; // 5 MB

export interface AliadoPayload {
  categoria: CategoriaAliado;
  nombre_contacto: string;
  email: string;
  telefono: string;
  vinculo_jauja: VinculoJauja | '';
  detalles_categoria: Record<string, string | string[]>;
  autorizacion_publicacion: true;
  estado: 'pendiente';
}
