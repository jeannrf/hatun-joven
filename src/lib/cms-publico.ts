// Hidratador público del CMS Híbrido (lee únicamente `cms_publicado/hj-2027` con `firebase/firestore/lite`).
// No importa Firebase Auth ni código del Event Hub para mantener la landing ultraligera.
import { doc, getDoc } from 'firebase/firestore/lite';
import { db, EVENTO_ID, firebaseConfigurado } from './firebase';
import { cells, type Motif } from '../components/motifs';
import type { ContenidoCms, SponsorPublicadoCms, PonentePublicadoCms } from './cms-tipos';

const CACHE_KEY = 'hj-cms-publicado-v1';
const CACHE_TTL_MS = 45_000;
const MARCAS_CRO: Motif[] = ['rombo', 'llama', 'flor', 'venado', 'rombo', 'greca', 'flor', 'llama', 'venado'];

function svgMotivo(m: Motif, clase: string, size = 40): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', clase);
  svg.setAttribute('viewBox', '0 0 10 10');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('shape-rendering', 'crispEdges');
  for (const [x, y] of cells(m)) {
    const r = document.createElementNS(ns, 'rect');
    r.setAttribute('x', String(x));
    r.setAttribute('y', String(y));
    r.setAttribute('width', '1');
    r.setAttribute('height', '1');
    svg.append(r);
  }
  return svg;
}

function pintarSponsorsPublicos(sponsors: SponsorPublicadoCms[]) {
  const visibles = sponsors.filter((s) => s.visible);
  document.querySelectorAll<HTMLElement>('[data-vitrina-sponsors]').forEach((sec) => {
    const grid = sec.querySelector<HTMLElement>('[data-vitrina-sponsors-grid]');
    if (!grid) return;
    if (!visibles.length) {
      sec.hidden = true;
      return;
    }
    grid.replaceChildren();
    for (const sp of visibles) {
      const card = sp.webUrl && /^https?:\/\//i.test(sp.webUrl)
        ? document.createElement('a')
        : document.createElement('div');
      card.className = 'vit-sp';
      if (card instanceof HTMLAnchorElement) {
        card.href = sp.webUrl!;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
      }

      const cat = document.createElement('span');
      cat.className = 'vit-sp__cat';
      cat.textContent = sp.categoria;

      const cajaLogo = document.createElement('div');
      cajaLogo.className = 'vit-sp__logo';
      if (sp.logoUrl && /^https?:\/\//i.test(sp.logoUrl)) {
        const img = document.createElement('img');
        img.src = sp.logoUrl;
        img.alt = sp.nombre;
        img.loading = 'lazy';
        cajaLogo.append(img);
      } else {
        const txt = document.createElement('span');
        txt.className = 'd';
        txt.textContent = sp.nombre;
        cajaLogo.append(txt);
      }

      const nom = document.createElement('p');
      nom.className = 'vit-sp__nom';
      nom.textContent = sp.nombre;

      card.append(cat, cajaLogo, nom);
      grid.append(card);
    }
    sec.hidden = false;
  });
}

function pintarPonentesPublicos(ponentes: PonentePublicadoCms[]) {
  const visibles = ponentes.filter((p) => p.visible);
  document.querySelectorAll<HTMLElement>('[data-vitrina-ponentes]').forEach((sec) => {
    const grid = sec.querySelector<HTMLElement>('[data-vitrina-ponentes-grid]');
    if (!grid) return;
    if (!visibles.length) {
      sec.hidden = true;
      return;
    }
    grid.replaceChildren();
    for (const p of visibles) {
      const card = document.createElement('article');
      card.className = 'vit-pon';

      const foto = document.createElement('div');
      foto.className = 'vit-pon__foto';
      if (p.fotoUrl && /^https?:\/\//i.test(p.fotoUrl)) {
        const img = document.createElement('img');
        img.src = p.fotoUrl;
        img.alt = p.nombre;
        img.loading = 'lazy';
        img.referrerPolicy = 'no-referrer';
        foto.append(img);
      } else {
        const ini = document.createElement('span');
        ini.className = 'd';
        ini.textContent = p.nombre
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0] ?? '')
          .join('')
          .toUpperCase();
        foto.append(ini);
      }

      const cuerpo = document.createElement('div');
      cuerpo.className = 'vit-pon__cuerpo';
      const tag = document.createElement('span');
      tag.className = 'vit-pon__tag';
      tag.textContent = p.participa;

      const h3 = document.createElement('h3');
      h3.className = 'd';
      h3.textContent = p.nombre;

      const cargo = document.createElement('p');
      cargo.className = 'vit-pon__cargo';
      cargo.textContent = [p.cargo, p.organizacion].filter(Boolean).join(' · ');

      cuerpo.append(tag, h3);
      if (cargo.textContent) cuerpo.append(cargo);

      if (p.tema) {
        const tema = document.createElement('p');
        tema.className = 'vit-pon__tema';
        tema.textContent = p.tema;
        cuerpo.append(tema);
      }

      if (p.linkedinUrl && /^https?:\/\//i.test(p.linkedinUrl)) {
        const a = document.createElement('a');
        a.className = 'vit-pon__li';
        a.href = p.linkedinUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = 'Ver perfil en LinkedIn ↗';
        cuerpo.append(a);
      }

      card.append(foto, cuerpo);
      grid.append(card);
    }
    sec.hidden = false;
  });
}

function aplicarCmsEnDom(cms: Partial<ContenidoCms>) {
  // El chat rehace sus respuestas con lo mismo que ve la página (src/components/Chat.astro).
  dispatchEvent(new CustomEvent('hj:cms-publicado', { detail: cms }));

  // 1. Hero
  if (cms.hero?.bajada) {
    const bajada = document.querySelector<HTMLElement>('.hero__bajada');
    if (bajada) bajada.textContent = cms.hero.bajada;
  }

  // 2. Encuentro (Resumen en Home y /evento)
  if (cms.encuentro) {
    const resTit = document.querySelector<HTMLElement>('.res__evt-t');
    if (resTit && cms.encuentro.titulo) resTit.textContent = cms.encuentro.titulo;
    const resBaj = document.querySelector<HTMLElement>('.res__evt-bajada');
    if (resBaj && cms.encuentro.bajada) resBaj.textContent = cms.encuentro.bajada;

    const evtTit = document.querySelector<HTMLElement>('.evt__t');
    if (evtTit && cms.encuentro.titulo) evtTit.textContent = cms.encuentro.titulo;
    const evtBaj = document.querySelector<HTMLElement>('.evt__bajada');
    if (evtBaj && cms.encuentro.bajada) evtBaj.textContent = cms.encuentro.bajada;

    if (cms.encuentro.horario) {
      document.querySelectorAll<HTMLElement>('.ficha div, .evt__datos div').forEach((div) => {
        const dt = div.querySelector('dt');
        const dd = div.querySelector('dd');
        if (dt && dd && dt.textContent?.trim().toLowerCase() === 'horario') {
          dd.textContent = cms.encuentro!.horario;
        }
      });
    }
  }

  // 3. Impacto
  if (cms.impacto) {
    const impCinta = document.querySelector<HTMLElement>('#imp-t .cinta');
    if (impCinta && cms.impacto.titulo) impCinta.textContent = cms.impacto.titulo;
    if (Array.isArray(cms.impacto.cifras)) {
      const items = document.querySelectorAll<HTMLElement>('.imp__cifras li');
      cms.impacto.cifras.forEach((c, idx) => {
        const li = items[idx];
        if (!li) return;
        const num = li.querySelector<HTMLElement>('.num');
        const lbl = li.querySelector<HTMLElement>('.imp__label');
        const det = li.querySelector<HTMLElement>('.imp__det');
        if (num) {
          const dec = c.decimales ?? (Number.isInteger(c.valor) ? 0 : 1);
          num.dataset.to = String(c.valor);
          num.textContent = `${c.prefijo ?? ''}${Number(c.valor).toFixed(dec)}${c.sufijo ?? ''}`;
        }
        if (lbl) lbl.textContent = c.label;
        if (det) det.textContent = c.detalle;
      });
    }
  }

  // 4. Cronograma (/evento)
  if (cms.cronograma) {
    const croTit = document.getElementById('cro-t');
    if (croTit && cms.cronograma.titulo) croTit.textContent = cms.cronograma.titulo;

    const croLista = document.querySelector<HTMLOListElement>('.cro__lista');
    if (croLista && Array.isArray(cms.cronograma.bloques) && cms.cronograma.bloques.length) {
      croLista.replaceChildren();
      cms.cronograma.bloques.forEach((b, idx) => {
        const li = document.createElement('li');
        li.className = b.destacado ? 'fila fila--top' : 'fila';

        const pHora = document.createElement('p');
        pHora.className = 'fila__hora d';
        const t1 = document.createElement('time');
        t1.textContent = b.inicio;
        const guion = document.createElement('span');
        guion.setAttribute('aria-hidden', 'true');
        guion.textContent = '–';
        const sr = document.createElement('span');
        sr.className = 'sr-only';
        sr.textContent = ' a ';
        const t2 = document.createElement('time');
        t2.textContent = b.fin;
        pHora.append(t1, guion, sr, t2);

        const marca = svgMotivo(MARCAS_CRO[idx % MARCAS_CRO.length], 'fila__marca', 40);

        const pAct = document.createElement('p');
        pAct.className = 'fila__act';
        pAct.textContent = b.actividad;

        li.append(pHora, marca, pAct);
        croLista.append(li);
      });
    }

    const croWrap = document.querySelector<HTMLElement>('#cronograma .wrap');
    if (croWrap) {
      let notaEl = croWrap.querySelector<HTMLElement>('.cro__nota');
      if (cms.cronograma.nota) {
        if (!notaEl) {
          notaEl = document.createElement('p');
          notaEl.className = 'cro__nota';
          croWrap.append(notaEl);
        }
        notaEl.textContent = cms.cronograma.nota;
      } else if (notaEl) {
        notaEl.remove();
      }
    }
  }

  // 5. Preguntas frecuentes (/preguntas)
  if (cms.preguntas) {
    const faqTit = document.getElementById('faq-t');
    if (faqTit && cms.preguntas.titulo) faqTit.textContent = cms.preguntas.titulo;

    const faqLista = document.querySelector<HTMLElement>('.faq__lista');
    if (faqLista && Array.isArray(cms.preguntas.items) && cms.preguntas.items.length) {
      const contactoExistente = faqLista.querySelector('.faq__contacto');
      faqLista.querySelectorAll('details').forEach((d) => d.remove());

      for (const it of cms.preguntas.items) {
        const det = document.createElement('details');
        det.setAttribute('name', 'faq');
        const sum = document.createElement('summary');
        const sp = document.createElement('span');
        sp.className = 'd';
        sp.textContent = it.p;
        sum.innerHTML = '';
        sum.append(sp);
        const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        icon.setAttribute('viewBox', '0 0 24 24');
        icon.setAttribute('width', '28');
        icon.setAttribute('height', '28');
        icon.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M12 5v14M5 12h14');
        path.setAttribute('stroke', 'currentColor');
        path.setAttribute('stroke-width', '3');
        path.setAttribute('stroke-linecap', 'round');
        icon.append(path);
        sum.append(icon);

        const p = document.createElement('p');
        p.textContent = it.r;
        det.append(sum, p);

        if (contactoExistente) faqLista.insertBefore(det, contactoExistente);
        else faqLista.append(det);
      }
    }
  }

  // 6. Vitrina pública de Sponsors/Aliados y Ponentes
  if (Array.isArray(cms.sponsorsPublicados)) {
    pintarSponsorsPublicos(cms.sponsorsPublicados);
  }
  if (Array.isArray(cms.ponentesPublicados)) {
    pintarPonentesPublicos(cms.ponentesPublicados);
  }
}

export async function hidratarCmsPublico() {
  if (!firebaseConfigurado) return;
  // 1. Pintar desde caché de sesión al instante si existe
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { ts: number; data: Partial<ContenidoCms> | null };
      if (parsed.data) aplicarCmsEnDom(parsed.data);
      if (Date.now() - parsed.ts < CACHE_TTL_MS) return;
    }
  } catch {}

  // 2. Consultar Firestore (`cms_publicado/hj-2027`) en segundo plano
  try {
    const snap = await getDoc(doc(db, 'cms_publicado', EVENTO_ID));
    const data = snap.exists() ? (snap.data() as Partial<ContenidoCms>) : null;
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
    } catch {}
    if (data) aplicarCmsEnDom(data);
  } catch {
    // Si no hay red o aún no existe documento publicado, se mantiene intacto el HTML estático compilado.
  }
}
