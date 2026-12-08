// Pone lo publicado en el CMS (`cms_publicado/hj-2027`) encima de los textos base de home.ts.
// Es la ÚNICA puerta por la que el CMS cambia datos, y la usan tres lugares:
//   1. home.ts, al compilar, con la instantánea src/content/cms-snapshot.json (npm run sync:cms):
//      así el HTML, el chatbot y el Worker salen del build con lo mismo.
//   2. El chat en el navegador, con el documento publicado que ya trajo cms-publico.ts.
//   3. El Worker del chatbot, que lee el documento publicado por la API REST de Firestore.
// En 2 y 3 se aplica solo `enVivo`: las secciones que la página también actualiza sin volver a
// desplegar. El resto (fecha, lugar, testimonios...) cambia en la web al desplegar, y el chatbot
// debe decir lo mismo que la página, no adelantarse.
//
// Los datos vienen de Firestore: se revisa cada tipo y lo que no cuadra se ignora.
import type * as Home from './home';

type Datos = Pick<typeof Home, 'evento' | 'hero' | 'encuentro' | 'impacto' | 'cronograma' | 'preguntas' | 'contacto' | 'lugar' | 'nosotros' | 'aliados' | 'cierre' | 'testimonios'>;
type Obj = Record<string, unknown>;

const esObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max = 600): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const lista = <T>(v: unknown, ok: (x: unknown) => x is T, max = 60): T[] | null =>
  Array.isArray(v) && v.length <= max && v.every(ok) ? v : null;
/** Ruta local (/img/...) o https: lo único que aceptamos como imagen. */
const imagen = (v: unknown): v is string => str(v, 500) && (/^\/[\w\-./]+$/.test(v) || /^https:\/\//i.test(v));

function copiar(destino: Obj, origen: Obj, claves: string[], max = 600) {
  for (const k of claves) if (str(origen[k], max)) destino[k] = origen[k];
}

export function aplicarCms(d: Datos, cmsCrudo: unknown, { enVivo = false } = {}) {
  if (!esObj(cmsCrudo)) return;
  const cms = cmsCrudo;

  // ---------- Lo que la página también actualiza en vivo (cms-publico.ts) ----------
  if (esObj(cms.hero)) copiar(d.hero, cms.hero, ['bajada'], 300);

  if (esObj(cms.encuentro)) copiar(d.encuentro, cms.encuentro, ['titulo', 'bajada', 'horario'], 300);

  if (esObj(cms.impacto)) {
    copiar(d.impacto, cms.impacto, ['titulo'], 120);
    const cifras = lista(cms.impacto.cifras, (c): c is (typeof d.impacto.cifras)[number] =>
      esObj(c) && num(c.valor) && typeof c.label === 'string' && typeof c.detalle === 'string', 8);
    if (cifras?.length) d.impacto.cifras = cifras.map((c) => ({ ...c, prefijo: c.prefijo ?? '', sufijo: c.sufijo ?? '' }));
  }

  if (esObj(cms.cronograma)) {
    copiar(d.cronograma, cms.cronograma, ['titulo'], 120);
    const bloques = lista(cms.cronograma.bloques, (b): b is (typeof d.cronograma.bloques)[number] =>
      esObj(b) && str(b.inicio, 10) && str(b.fin, 10) && str(b.actividad, 160));
    if (bloques?.length) d.cronograma.bloques = bloques.map((b) => ({ inicio: b.inicio, fin: b.fin, actividad: b.actividad, ...(b.destacado ? { destacado: true } : {}) }));
  }

  if (esObj(cms.preguntas)) {
    copiar(d.preguntas, cms.preguntas, ['titulo'], 120);
    const items = lista(cms.preguntas.items, (i): i is { p: string; r: string } => esObj(i) && str(i.p, 200) && str(i.r, 1200));
    if (items?.length) d.preguntas.items = items.map((i) => ({ p: i.p, r: i.r }));
  }

  if (enVivo) return;

  // ---------- Lo que cambia en la web al desplegar ----------
  if (esObj(cms.hero)) {
    copiar(d.evento, cms.hero, ['fechaCorta', 'fechaLarga', 'ciudad'], 80);
    if (str(cms.hero.fechaISO, 40) && !Number.isNaN(Date.parse(cms.hero.fechaISO))) d.evento.fechaISO = cms.hero.fechaISO;
  }

  if (esObj(cms.encuentro)) {
    const zonas = lista(cms.encuentro.zonas, (z): z is (typeof d.encuentro.zonas)[number] =>
      esObj(z) && str(z.numero, 20) && str(z.unidad, 40) && str(z.nombre, 120) && str(z.detalle, 300), 6);
    if (zonas?.length) d.encuentro.zonas = zonas;
  }

  if (esObj(cms.contacto)) {
    const c = cms.contacto;
    if (typeof c.correo === 'string' && c.correo.length <= 120) d.contacto.correo = c.correo.trim();
    if (typeof c.whatsapp === 'string') d.contacto.whatsapp = c.whatsapp.replace(/\D/g, '').slice(0, 15);
    // Las redes conservan su `id` (decide el ícono): se actualiza la URL de las que ya existen.
    if (Array.isArray(c.redes)) {
      for (const r of c.redes) {
        if (!esObj(r) || !str(r.nombre, 40) || !str(r.url, 300) || !/^https:\/\//i.test(r.url)) continue;
        const base = d.contacto.redes.find((x) => x.nombre.toLowerCase() === String(r.nombre).toLowerCase());
        if (base) base.url = r.url;
      }
    }
  }

  if (esObj(cms.lugar)) {
    const l = cms.lugar;
    copiar(d.lugar, l, ['nombre', 'direccion'], 160);
    if (typeof l.referencia === 'string' && l.referencia.length <= 200) d.lugar.referencia = l.referencia.trim();
    if (num(l.lat) && num(l.lng) && Math.abs(l.lat) <= 90 && Math.abs(l.lng) <= 180) {
      d.lugar.lat = l.lat;
      d.lugar.lng = l.lng;
    }
  }

  if (esObj(cms.nosotros)) {
    copiar(d.nosotros, cms.nosotros, ['titulo'], 120);
    copiar(d.nosotros, cms.nosotros, ['texto'], 600);
    const campos = lista(cms.nosotros.campos, (x): x is string => str(x, 40), 8);
    if (campos?.length) d.nosotros.campos = campos;
  }

  if (esObj(cms.aliados)) {
    copiar(d.aliados, cms.aliados, ['bajada'], 300);
    const metas = lista(cms.aliados.metas, (m): m is { valor: string; texto: string } => esObj(m) && str(m.valor, 12) && str(m.texto, 120), 4);
    if (metas?.length) d.aliados.metas = metas.map((m) => ({ valor: m.valor, texto: m.texto }));
  }

  if (esObj(cms.cierre)) copiar(d.cierre, cms.cierre, ['titulo', 'hashtag'], 80);

  if (esObj(cms.testimonios)) {
    const t = cms.testimonios;
    if (typeof t.mostrar === 'boolean') d.testimonios.mostrar = t.mostrar;
    copiar(d.testimonios, t, ['titulo'], 120);
    copiar(d.testimonios, t, ['bajada'], 300);
    type Equipo = (typeof d.testimonios.equipos)[number];
    type Evento = Equipo['eventos'][number];
    const esEvento = (v: unknown): v is Evento =>
      esObj(v) && str(v.titulo, 120) && str(v.fecha, 40) && typeof v.mes === 'string' && /^\d{4}-\d{2}$/.test(v.mes) && str(v.lugar, 80) && imagen(v.imagen);
    const equipos = lista(t.equipos, (e): e is Equipo =>
      esObj(e) && str(e.nombre, 80) && typeof e.descripcion === 'string' && e.descripcion.length <= 300 && !!lista(e.eventos, esEvento, 12)?.length, 12);
    if (equipos) d.testimonios.equipos = equipos.map((e) => ({ nombre: e.nombre, descripcion: e.descripcion, eventos: e.eventos.map((v) => ({ titulo: v.titulo, fecha: v.fecha, mes: v.mes, lugar: v.lugar, imagen: v.imagen })) }));
    // Nunca mezclar lo publicado con los ejemplos de home.ts: si algo no cuadra, no se muestra nada.
    else if ('equipos' in t) d.testimonios.mostrar = false;
    const citas = lista(t.citas, (c): c is (typeof d.testimonios.citas)[number] =>
      esObj(c) && str(c.texto, 400) && str(c.nombre, 60) && typeof c.detalle === 'string' && c.detalle.length <= 80, 30);
    if (citas) d.testimonios.citas = citas.map((c) => ({ texto: c.texto, nombre: c.nombre, detalle: c.detalle }));
    else if ('citas' in t) d.testimonios.citas = [];
  }
}
