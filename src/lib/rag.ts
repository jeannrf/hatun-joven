// RAG del chatbot, parte "R" (recuperación). Lo usan el navegador y el Worker (chatbot-worker/),
// así los dos buscan sobre el mismo corpus y con el mismo algoritmo.
//
// Corpus: un documento por tema de src/content/chatbot.ts, que a su vez se arma con home.ts
// (con lo publicado en el CMS encima). `aplicarCmsEnVivo()` lo rehace con una publicación nueva.
// Buscador: BM25 (el clásico de los buscadores) con un recorte de palabras a 6 letras,
// que en español junta "inscribo / inscribir / inscripción" sin necesitar un diccionario.
import { temas, recargarChatbot, type Tema } from '../content/chatbot';
import { evento, hero, encuentro, impacto, cronograma, preguntas, contacto, lugar, nosotros, aliados, cierre, testimonios } from '../content/home';
import { aplicarCms } from '../content/cms-aplicar';

export interface Documento { id: string; titulo: string; texto: string; tema: Tema }
export interface Resultado { doc: Documento; puntaje: number }

/** Temas de cortesía: se contestan sin buscar ni gastar IA. */
export const SOCIALES = new Set(['saludo', 'gracias']);

const VACIAS = new Set(
  'a al algo como con cual de del el en es esta este eso ese hay la las le lo los me mi mis o para pero por que se si sin su sus te tu tus un una uno y ya yo quiero puedo tengo hacer hago habra hay va van ser son'.split(' '),
);

export const normalizar = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

/** Palabras útiles, recortadas a 6 letras (raíz aproximada). */
export function raices(s: string, conVacias = false): string[] {
  return normalizar(s)
    .split(' ')
    .filter((w) => w && (conVacias || !VACIAS.has(w)))
    .map((w) => (w.length > 6 ? w.slice(0, 6) : w));
}

const armarDocumentos = (): Documento[] => temas
  .filter((t) => !SOCIALES.has(t.id))
  .map((t) => ({
    id: t.id,
    titulo: t.chip ?? t.id,
    texto: [...t.r.texto, ...(t.r.lista ?? [])].filter(Boolean).join('\n'),
    tema: t,
  }));
export let documentos: Documento[] = armarDocumentos();

// ---------- Índice BM25 ----------
const K1 = 1.2, B = 0.75;
interface Fila { tf: Map<string, number>; largo: number }

function indexar(docs: Documento[]) {
  const filas: Fila[] = docs.map((d) => {
    // Las palabras clave pesan doble: son cómo la gente pregunta, no cómo respondemos.
    const ws = [...raices(d.titulo), ...raices(d.texto), ...d.tema.claves.flatMap((c) => raices(c, true)), ...d.tema.claves.flatMap((c) => raices(c, true))];
    const tf = new Map<string, number>();
    ws.forEach((w) => tf.set(w, (tf.get(w) ?? 0) + 1));
    return { tf, largo: ws.length };
  });
  const df = new Map<string, number>();
  filas.forEach((f) => f.tf.forEach((_, w) => df.set(w, (df.get(w) ?? 0) + 1)));
  const promedio = filas.reduce((s, f) => s + f.largo, 0) / filas.length;
  const idf = (w: string) => { const n = df.get(w) ?? 0; return Math.log(1 + (docs.length - n + 0.5) / (n + 0.5)); };
  return { filas, promedio, idf };
}
let indice = indexar(documentos);

/** Los k documentos más parecidos a la pregunta, de mayor a menor puntaje. */
export function buscar(pregunta: string, k = 3): Resultado[] {
  const q = [...new Set(raices(pregunta))];
  if (!q.length) return [];
  return documentos
    .map((doc, i) => {
      const f = indice.filas[i];
      let p = 0;
      for (const w of q) {
        const tf = f.tf.get(w);
        if (tf) p += indice.idf(w) * ((tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * f.largo) / indice.promedio)));
      }
      return { doc, puntaje: p };
    })
    .filter((r) => r.puntaje > 0)
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, k);
}

/** Puntaje mínimo para confiar en el primer resultado (calibrado con scripts/probar-chatbot). */
export const UMBRAL = 1.2;

// Palabras de pregunta que aparecen en el corpus pero no dicen de qué trata la pregunta
// ("¿quién descubrió América?" no tiene nada que ver con "¿quién puede ir?").
const GENERICAS = new Set(['quien', 'quiene', 'cual', 'cuales', 'cuando', 'donde', 'cuanto', 'cuanta', 'porque', 'saber', 'decir', 'dime', 'puede', 'pueden', 'hacer', 'hace', 'tiene', 'tienen', 'esto', 'eso', 'algo', 'todo', 'cosa', 'gente', 'persona', 'primer', 'mas', 'muy', 'bien', 'nada', 'otra', 'otro', 'debo', 'debe', 'deben', 'hay', 'estan', 'esta', 'vez']);
const armarVocabulario = () => new Set(indice.filas.flatMap((f) => [...f.tf.keys()]));
let vocabulario = armarVocabulario();

/**
 * Pone encima el documento publicado del CMS (`cms_publicado`) y rehace respuestas e índice.
 * Solo aplica lo que la página también actualiza en vivo: así el bot nunca dice algo que la
 * página todavía no muestra (lo demás llega con el siguiente despliegue, en el build).
 */
export function aplicarCmsEnVivo(cms: unknown) {
  aplicarCms({ evento, hero, encuentro, impacto, cronograma, preguntas, contacto, lugar, nosotros, aliados, cierre, testimonios }, cms, { enVivo: true });
  recargarChatbot();
  documentos = armarDocumentos();
  indice = indexar(documentos);
  vocabulario = armarVocabulario();
}

/**
 * ¿La pregunta habla de otra cosa? Sin IA no podemos entenderla, pero sí ver si sus palabras
 * importantes existen en algo de lo que la página habla. Si casi todo es desconocido, es otro tema.
 */
export function fueraDeTema(pregunta: string): boolean {
  const q = [...new Set(raices(pregunta))].filter((w) => !/^\d+$/.test(w));
  if (!q.length) return false;
  const utiles = q.filter((w) => vocabulario.has(w) && !GENERICAS.has(w));
  const desconocidas = q.filter((w) => !vocabulario.has(w) && !GENERICAS.has(w));
  if (!utiles.length) return desconocidas.length > 0 || q.every((w) => GENERICAS.has(w));
  // Empate ("descubrió" sí sale en la página, "América" no): mejor admitir que no es del evento.
  return desconocidas.length >= utiles.length;
}

/** El tema que responde la pregunta, o null si no hay uno confiable o la pregunta es de otra cosa. */
export function temaLocal(pregunta: string): Resultado | null {
  if (fueraDeTema(pregunta)) return null;
  const r = buscar(pregunta, 1)[0];
  return r && r.puntaje >= UMBRAL ? r : null;
}

/** Saludo o gracias sin pregunta de por medio. */
export function social(pregunta: string): Tema | undefined {
  const ws = normalizar(pregunta).split(' ');
  const frase = ` ${normalizar(pregunta)} `;
  return temas.find((t) => SOCIALES.has(t.id) && t.claves.some((c) => (c.includes(' ') ? frase.includes(` ${c} `) : ws.includes(c))));
}
