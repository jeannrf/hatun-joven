// Controlador del CMS Web (/admin/contenido) para Marketing y Administradores.
// Sincroniza automáticamente candidatos aprobados (Sponsors/Aliados con logo y Ponentes aprobados),
// permite editar orden/visibilidad, cronograma y textos, guardar borrador y publicar en la página web
// enviando notificación inmediata al panel de Administradores.
import {
  listar,
  listarPonentes,
  leerCmsBorrador,
  leerCmsPublicado,
  guardarCmsBorrador,
  publicarCmsEnWeb,
  detectarCambiosCms,
  type Registro,
  type Ponente,
} from '../admin';
import { urlFoto } from './ponentes';
import { confirmar, toast } from './ui';
import { fechasDesdeLocal, fechaLocalDesdeISO, validarCms } from '../cms-tipos';
import type { ContenidoCms, SponsorPublicadoCms, PonentePublicadoCms } from '../cms-tipos';

/** Input de texto para las listas editables (metas, equipos, eventos, citas). */
function entrada(valor: string, etiqueta: string, alCambiar: (v: string) => void, opc: { tipo?: string; max?: number; placeholder?: string; area?: boolean } = {}) {
  const el = opc.area ? document.createElement('textarea') : document.createElement('input');
  if (el instanceof HTMLInputElement) el.type = opc.tipo ?? 'text';
  else el.rows = 2;
  el.value = valor;
  if (opc.max) el.maxLength = opc.max;
  el.placeholder = opc.placeholder ?? '';
  el.setAttribute('aria-label', etiqueta);
  el.addEventListener('input', () => alCambiar(el.value));
  return el;
}

function botonQuitar(texto: string, alQuitar: () => void) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'hb-borrar';
  b.textContent = texto;
  b.addEventListener('click', alQuitar);
  return b;
}

function entidadAliado(r: Registro): string {
  const d = (r.detalles_categoria as Record<string, any>) ?? {};
  return String(
    d.nombre_empresa ||
      d.nombre_medio ||
      d.nombre_institucion ||
      d.empresa_proyecto ||
      r.organizacion ||
      r.nombre_contacto ||
      'Aliado',
  );
}

/** Combina los aliados aprobados/publicados que tienen logotipo con la configuración actual de visibilidad y orden del CMS. */
function fusionarSponsorsCandidatos(aliados: Registro[], actuales: SponsorPublicadoCms[]): SponsorPublicadoCms[] {
  const mapa = new Map(actuales.map((s) => [s.aliadoId, s]));
  const candidatos = aliados.filter((a) => {
    const est = String(a.estado ?? '');
    const cat = String(a.categoria ?? '');
    if (!['aprobado', 'publicado'].includes(est)) return false;
    if (cat === 'Speaker') return false;
    return true;
  });

  const resultado: SponsorPublicadoCms[] = candidatos.map((a, idx) => {
    const det = (a.detalles_categoria as Record<string, any>) ?? {};
    const previo = mapa.get(a.id);
    return {
      aliadoId: a.id,
      nombre: entidadAliado(a),
      categoria: String(a.categoria ?? 'Sponsor Financiero'),
      rango: String(det.rango_aporte ?? ''),
      logoUrl: String(det.logo_url ?? previo?.logoUrl ?? ''),
      webUrl: String(det.web_redes ?? det.web_institucional ?? previo?.webUrl ?? ''),
      orden: previo?.orden ?? idx + 1,
      visible: previo !== undefined ? previo.visible : String(a.estado) === 'publicado',
    };
  });

  return resultado.sort((a, b) => a.orden - b.orden).map((x, i) => ({ ...x, orden: i + 1 }));
}

/** Combina los ponentes aprobados (`publicar === true`) y Speakers aliados aprobados con la configuración del CMS. */
function fusionarPonentesCandidatos(
  ponentes: Ponente[],
  aliados: Registro[],
  actuales: PonentePublicadoCms[],
): PonentePublicadoCms[] {
  const mapa = new Map(actuales.map((p) => [p.id, p]));
  const lista: PonentePublicadoCms[] = [];

  for (const p of ponentes.filter((x) => x.publicar)) {
    const key = `pon_${p.id}`;
    const previo = mapa.get(key);
    lista.push({
      id: key,
      origen: 'ponente',
      nombre: `${p.nombres} ${p.apellidos}`.trim(),
      cargo: p.cargo || '',
      organizacion: p.organizacion || '',
      participa: p.participa || 'Charla',
      tema: p.tema || '',
      fotoUrl: urlFoto(p.foto) || '',
      linkedinUrl: p.linkedin || '',
      bio: p.bio || '',
      orden: previo?.orden ?? lista.length + 1,
      visible: previo !== undefined ? previo.visible : true,
    });
  }

  for (const a of aliados.filter(
    (x) => String(x.categoria) === 'Speaker' && ['aprobado', 'publicado'].includes(String(x.estado ?? '')),
  )) {
    const key = `ali_${a.id}`;
    const det = (a.detalles_categoria as Record<string, any>) ?? {};
    const previo = mapa.get(key);
    lista.push({
      id: key,
      origen: 'aliado',
      nombre: String(a.nombre_contacto || 'Speaker'),
      cargo: String(det.profesion_especialidad || ''),
      organizacion: String(det.empresa_proyecto || ''),
      participa: String(det.formato_participacion || 'Ponencia'),
      tema: String(det.tema_charla || ''),
      fotoUrl: String(det.foto_perfil_url || ''),
      linkedinUrl: String(det.linkedin_url || ''),
      bio: '',
      orden: previo?.orden ?? lista.length + 1,
      visible: previo !== undefined ? previo.visible : String(a.estado) === 'publicado',
    });
  }

  return lista.sort((a, b) => a.orden - b.orden).map((x, i) => ({ ...x, orden: i + 1 }));
}

export async function montarCms() {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const estadoSync = $('cms-estado-sync');
  const btnBorrador = $<HTMLButtonElement>('cms-guardar-borrador');
  const btnPublicar = $<HTMLButtonElement>('cms-publicar-web');
  const diffBanner = $('cms-diff-banner');
  const diffLista = $('cms-diff-lista');

  let estadoCms: ContenidoCms | null = null;
  let publicadoActual: ContenidoCms | null = null;

  function actualizarIndicadorCambios() {
    if (!estadoCms || !publicadoActual) return;
    leerInputsSimples();
    const { secciones } = detectarCambiosCms(publicadoActual, estadoCms);
    if (secciones.length) {
      diffBanner.hidden = false;
      diffLista.textContent = secciones.join(' · ');
    } else {
      diffBanner.hidden = true;
      diffLista.textContent = '';
    }
  }

  function leerInputsSimples() {
    if (!estadoCms) return;
    estadoCms.cronograma.titulo = $<HTMLInputElement>('cms-cro-titulo').value.trim() || estadoCms.cronograma.titulo;
    estadoCms.cronograma.nota = $<HTMLInputElement>('cms-cro-nota').value.trim();
    estadoCms.hero.bajada = $<HTMLTextAreaElement>('cms-hero-bajada').value.trim() || estadoCms.hero.bajada;
    estadoCms.encuentro.titulo = $<HTMLInputElement>('cms-evt-titulo').value.trim() || estadoCms.encuentro.titulo;
    estadoCms.encuentro.horario = $<HTMLInputElement>('cms-evt-horario').value.trim() || estadoCms.encuentro.horario;
    estadoCms.encuentro.bajada = $<HTMLTextAreaElement>('cms-evt-bajada').value.trim() || estadoCms.encuentro.bajada;
    estadoCms.impacto.titulo = $<HTMLInputElement>('cms-imp-titulo').value.trim() || estadoCms.impacto.titulo;
    estadoCms.contacto.correo = $<HTMLInputElement>('cms-cont-correo').value.trim();
    estadoCms.contacto.whatsapp = $<HTMLInputElement>('cms-cont-wsp').value.replace(/\D/g, '');
    estadoCms.preguntas.titulo = $<HTMLInputElement>('cms-faq-titulo').value.trim() || estadoCms.preguntas.titulo;

    // Fecha, lugar y secciones
    const fechas = fechasDesdeLocal($<HTMLInputElement>('cms-fecha').value);
    if (fechas) Object.assign(estadoCms.hero, fechas);
    estadoCms.hero.ciudad = $<HTMLInputElement>('cms-ciudad').value.trim();
    estadoCms.lugar.nombre = $<HTMLInputElement>('cms-lugar-nombre').value.trim();
    estadoCms.lugar.direccion = $<HTMLInputElement>('cms-lugar-dir').value.trim();
    estadoCms.lugar.referencia = $<HTMLInputElement>('cms-lugar-ref').value.trim();
    const [lat, lng] = $<HTMLInputElement>('cms-lugar-coord').value.split(',').map((x) => Number(x.trim()));
    estadoCms.lugar.lat = lat;
    estadoCms.lugar.lng = lng;
    estadoCms.nosotros.titulo = $<HTMLInputElement>('cms-nos-titulo').value.trim();
    estadoCms.nosotros.texto = $<HTMLTextAreaElement>('cms-nos-texto').value.trim();
    estadoCms.nosotros.campos = $<HTMLInputElement>('cms-nos-campos').value.split(',').map((x) => x.trim()).filter(Boolean);
    estadoCms.aliados.bajada = $<HTMLInputElement>('cms-ali-bajada').value.trim();
    estadoCms.cierre.titulo = $<HTMLInputElement>('cms-cie-titulo').value.trim();
    estadoCms.cierre.hashtag = $<HTMLInputElement>('cms-cie-hashtag').value.trim();
    estadoCms.testimonios.mostrar = $<HTMLInputElement>('cms-tes-mostrar').checked;
    estadoCms.testimonios.titulo = $<HTMLInputElement>('cms-tes-titulo').value.trim();
    estadoCms.testimonios.bajada = $<HTMLInputElement>('cms-tes-bajada').value.trim();
    pintarVistaLugarYFecha();
  }

  function pintarVistaLugarYFecha() {
    if (!estadoCms) return;
    const f = fechasDesdeLocal($<HTMLInputElement>('cms-fecha').value);
    $('cms-fecha-vista').textContent = f ? `En la web: «${f.fechaLarga}» · «${f.fechaCorta}»` : 'Elige día y hora.';
    const { lat, lng } = estadoCms.lugar;
    const ver = $<HTMLAnchorElement>('cms-lugar-ver');
    const ok = Number.isFinite(lat) && Number.isFinite(lng);
    ver.href = ok ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}` : '#';
    ver.toggleAttribute('aria-disabled', !ok);
  }

  // ---------- 5. Metas para aliados ----------
  function pintarMetas() {
    const cont = $('cms-ali-metas');
    cont.replaceChildren();
    if (!estadoCms) return;
    const metas = estadoCms.aliados.metas;
    metas.forEach((m, idx) => {
      const fila = document.createElement('div');
      fila.className = 'hb-cms-fila-imp';
      fila.append(
        entrada(m.valor, `Meta ${idx + 1}: valor`, (v) => { m.valor = v.trim(); actualizarIndicadorCambios(); }, { max: 12, placeholder: '+350' }),
        entrada(m.texto, `Meta ${idx + 1}: texto`, (v) => { m.texto = v.trim(); actualizarIndicadorCambios(); }, { max: 120, placeholder: 'jóvenes de 14 a 20 años' }),
        botonQuitar('Quitar', () => { metas.splice(idx, 1); pintarMetas(); actualizarIndicadorCambios(); }),
      );
      cont.append(fila);
    });
    if (metas.length < 4) {
      const mas = document.createElement('button');
      mas.type = 'button';
      mas.className = 'hb-btn hb-btn--s hb-btn--sm';
      mas.textContent = '+ Agregar meta';
      mas.addEventListener('click', () => { metas.push({ valor: '', texto: '' }); pintarMetas(); actualizarIndicadorCambios(); });
      cont.append(mas);
    }
  }

  // ---------- 6. Testimonios ----------
  function pintarTestimonios() {
    if (!estadoCms) return;
    const t = estadoCms.testimonios;
    const contEq = $('cms-tes-equipos');
    contEq.replaceChildren();
    if (!t.equipos.length) {
      const p = document.createElement('p');
      p.className = 'hb-vacio hb-vacio--bloque';
      p.textContent = 'Sin equipos todavía. Agrega el primero con al menos un evento y su foto.';
      contEq.append(p);
    }
    t.equipos.forEach((eq, i) => {
      const box = document.createElement('div');
      box.className = 'hb-cms-faq-item';
      const cab = document.createElement('div');
      cab.className = 'hb-cms-fila-imp';
      cab.append(
        entrada(eq.nombre, `Equipo ${i + 1}: nombre`, (v) => { eq.nombre = v.trim(); actualizarIndicadorCambios(); }, { max: 80, placeholder: 'Nombre del equipo' }),
        entrada(eq.descripcion, `Equipo ${i + 1}: descripción`, (v) => { eq.descripcion = v.trim(); actualizarIndicadorCambios(); }, { max: 300, placeholder: 'Qué hace este equipo (una línea)' }),
        botonQuitar('Quitar equipo', () => { t.equipos.splice(i, 1); pintarTestimonios(); actualizarIndicadorCambios(); }),
      );
      box.append(cab);
      eq.eventos.forEach((v, k) => {
        const fila = document.createElement('div');
        fila.className = 'hb-cms-fila-tes';
        const ed = (campo: keyof typeof v, max: number, ph: string, tipo = 'text') =>
          entrada(v[campo], `Evento ${k + 1}: ${ph}`, (x) => { v[campo] = x.trim(); actualizarIndicadorCambios(); }, { max, placeholder: ph, tipo });
        fila.append(
          ed('titulo', 120, 'Título del evento'),
          ed('fecha', 40, 'Fecha visible (Octubre 2025)'),
          ed('mes', 7, 'Mes', 'month'),
          ed('lugar', 80, 'Lugar'),
          ed('imagen', 500, 'Foto: /img/... o https://'),
          botonQuitar('Quitar', () => { eq.eventos.splice(k, 1); pintarTestimonios(); actualizarIndicadorCambios(); }),
        );
        box.append(fila);
      });
      const masEv = document.createElement('button');
      masEv.type = 'button';
      masEv.className = 'hb-btn hb-btn--s hb-btn--sm';
      masEv.textContent = '+ Agregar evento';
      masEv.addEventListener('click', () => {
        eq.eventos.push({ titulo: '', fecha: '', mes: '', lugar: '', imagen: '' });
        pintarTestimonios();
        actualizarIndicadorCambios();
      });
      box.append(masEv);
      contEq.append(box);
    });

    const contCi = $('cms-tes-citas');
    contCi.replaceChildren();
    t.citas.forEach((ci, i) => {
      const box = document.createElement('div');
      box.className = 'hb-cms-faq-item';
      const fila = document.createElement('div');
      fila.className = 'hb-cms-fila-imp';
      fila.append(
        entrada(ci.nombre, `Cita ${i + 1}: nombre`, (v) => { ci.nombre = v.trim(); actualizarIndicadorCambios(); }, { max: 60, placeholder: 'Lucía M.' }),
        entrada(ci.detalle, `Cita ${i + 1}: detalle`, (v) => { ci.detalle = v.trim(); actualizarIndicadorCambios(); }, { max: 80, placeholder: '17 años · Sausa' }),
      );
      box.append(
        fila,
        entrada(ci.texto, `Cita ${i + 1}: lo que cuenta`, (v) => { ci.texto = v.trim(); actualizarIndicadorCambios(); }, { max: 400, area: true, placeholder: 'Lo que cuenta, con sus palabras' }),
        botonQuitar('Quitar cita', () => { t.citas.splice(i, 1); pintarTestimonios(); actualizarIndicadorCambios(); }),
      );
      contCi.append(box);
    });
  }

  // ---------- 1. Pintar Logos de Sponsors y Aliados ----------
  function pintarSponsors() {
    const cont = $('cms-sponsors-lista');
    cont.replaceChildren();
    if (!estadoCms) return;
    const lista = estadoCms.sponsorsPublicados;

    if (!lista.length) {
      const p = document.createElement('p');
      p.className = 'hb-vacio hb-vacio--bloque';
      p.textContent = 'Todavía no hay sponsors o aliados aprobados por Administración. Cuando un aliado pase a estado «Aprobado» o «Publicado», aparecerá aquí para activar su logotipo en la web.';
      cont.append(p);
      return;
    }

    lista.forEach((sp, idx) => {
      const card = document.createElement('article');
      card.className = `hb-cms-card ${sp.visible ? 'es-visible' : ''}`;

      const prev = document.createElement('div');
      prev.className = 'hb-cms-card__logo';
      if (sp.logoUrl && /^https?:\/\//i.test(sp.logoUrl)) {
        const img = document.createElement('img');
        img.src = sp.logoUrl;
        img.alt = sp.nombre;
        prev.append(img);
      } else {
        const sin = document.createElement('span');
        sin.textContent = sp.nombre.slice(0, 2).toUpperCase();
        prev.append(sin);
      }

      const info = document.createElement('div');
      info.className = 'hb-cms-card__info';
      const tag = document.createElement('span');
      tag.className = 'hb-ficha__tag';
      tag.textContent = `${sp.categoria}${sp.rango ? ` · ${sp.rango}` : ''}`;
      const h4 = document.createElement('h4');
      h4.textContent = sp.nombre;
      const sub = document.createElement('p');
      sub.textContent = sp.logoUrl ? 'Logotipo listo para publicación' : 'Sin archivo de logotipo adjunto (se mostrará con nombre)';
      info.append(tag, h4, sub);

      const controles = document.createElement('div');
      controles.className = 'hb-cms-card__ctrl';

      const lblVis = document.createElement('label');
      lblVis.className = 'hb-cms-switch';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = sp.visible;
      chk.addEventListener('change', () => {
        sp.visible = chk.checked;
        card.classList.toggle('es-visible', sp.visible);
        actualizarIndicadorCambios();
      });
      const txtVis = document.createElement('span');
      txtVis.textContent = 'Mostrar en la página web';
      lblVis.append(chk, txtVis);

      const ordenBtns = document.createElement('div');
      ordenBtns.className = 'hb-cms-orden';
      const btnUp = document.createElement('button');
      btnUp.type = 'button';
      btnUp.className = 'hb-editar';
      btnUp.textContent = '↑';
      btnUp.disabled = idx === 0;
      btnUp.title = 'Subir posición';
      btnUp.addEventListener('click', () => {
        [lista[idx - 1], lista[idx]] = [lista[idx], lista[idx - 1]];
        lista.forEach((x, i) => (x.orden = i + 1));
        pintarSponsors();
        actualizarIndicadorCambios();
      });

      const btnDown = document.createElement('button');
      btnDown.type = 'button';
      btnDown.className = 'hb-editar';
      btnDown.textContent = '↓';
      btnDown.disabled = idx === lista.length - 1;
      btnDown.title = 'Bajar posición';
      btnDown.addEventListener('click', () => {
        [lista[idx + 1], lista[idx]] = [lista[idx], lista[idx + 1]];
        lista.forEach((x, i) => (x.orden = i + 1));
        pintarSponsors();
        actualizarIndicadorCambios();
      });

      ordenBtns.append(btnUp, btnDown);
      controles.append(lblVis, ordenBtns);
      card.append(prev, info, controles);
      cont.append(card);
    });
  }

  // ---------- 2. Pintar Cronograma ----------
  function pintarCronograma() {
    const cont = $('cms-cro-bloques');
    cont.replaceChildren();
    if (!estadoCms) return;
    const bloques = estadoCms.cronograma.bloques;

    bloques.forEach((b, idx) => {
      const fila = document.createElement('div');
      fila.className = 'hb-cms-fila-cro';

      const inIni = document.createElement('input');
      inIni.type = 'text';
      inIni.value = b.inicio;
      inIni.placeholder = '9:00';
      inIni.setAttribute('aria-label', 'Hora inicio');
      inIni.addEventListener('input', () => {
        b.inicio = inIni.value.trim();
        actualizarIndicadorCambios();
      });

      const inFin = document.createElement('input');
      inFin.type = 'text';
      inFin.value = b.fin;
      inFin.placeholder = '9:30';
      inFin.setAttribute('aria-label', 'Hora fin');
      inFin.addEventListener('input', () => {
        b.fin = inFin.value.trim();
        actualizarIndicadorCambios();
      });

      const inAct = document.createElement('input');
      inAct.type = 'text';
      inAct.value = b.actividad;
      inAct.placeholder = 'Actividad o bloque del programa';
      inAct.setAttribute('aria-label', 'Actividad');
      inAct.addEventListener('input', () => {
        b.actividad = inAct.value;
        actualizarIndicadorCambios();
      });

      const lblDest = document.createElement('label');
      lblDest.className = 'hb-cms-switch';
      const chkDest = document.createElement('input');
      chkDest.type = 'checkbox';
      chkDest.checked = Boolean(b.destacado);
      chkDest.addEventListener('change', () => {
        b.destacado = chkDest.checked;
        actualizarIndicadorCambios();
      });
      const spDest = document.createElement('span');
      spDest.textContent = 'Destacado';
      lblDest.append(chkDest, spDest);

      const acc = document.createElement('div');
      acc.className = 'hb-cms-orden';
      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'hb-editar';
      up.textContent = '↑';
      up.disabled = idx === 0;
      up.addEventListener('click', () => {
        [bloques[idx - 1], bloques[idx]] = [bloques[idx], bloques[idx - 1]];
        pintarCronograma();
        actualizarIndicadorCambios();
      });
      const down = document.createElement('button');
      down.type = 'button';
      down.className = 'hb-editar';
      down.textContent = '↓';
      down.disabled = idx === bloques.length - 1;
      down.addEventListener('click', () => {
        [bloques[idx + 1], bloques[idx]] = [bloques[idx], bloques[idx + 1]];
        pintarCronograma();
        actualizarIndicadorCambios();
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'hb-borrar';
      del.textContent = 'Quitar';
      del.addEventListener('click', () => {
        bloques.splice(idx, 1);
        pintarCronograma();
        actualizarIndicadorCambios();
      });
      acc.append(up, down, del);

      fila.append(inIni, inFin, inAct, lblDest, acc);
      cont.append(fila);
    });
  }

  // ---------- 3. Pintar Ponentes en la web ----------
  function pintarPonentesWeb() {
    const cont = $('cms-ponentes-lista');
    cont.replaceChildren();
    if (!estadoCms) return;
    const lista = estadoCms.ponentesPublicados;

    if (!lista.length) {
      const p = document.createElement('p');
      p.className = 'hb-vacio hb-vacio--bloque';
      p.textContent = 'No hay ponentes aprobados todavía. Cuando Administración marque un ponente como «Aprobado para la web» o apruebe un aliado Speaker, aparecerá aquí.';
      cont.append(p);
      return;
    }

    lista.forEach((pon, idx) => {
      const card = document.createElement('article');
      card.className = `hb-cms-card ${pon.visible ? 'es-visible' : ''}`;

      const prev = document.createElement('div');
      prev.className = 'hb-ficha__foto';
      if (pon.fotoUrl && /^https?:\/\//i.test(pon.fotoUrl)) {
        const img = document.createElement('img');
        img.src = pon.fotoUrl;
        img.alt = pon.nombre;
        img.referrerPolicy = 'no-referrer';
        prev.append(img);
      } else {
        const sp = document.createElement('span');
        sp.textContent = pon.nombre.slice(0, 2).toUpperCase();
        prev.append(sp);
      }

      const info = document.createElement('div');
      info.className = 'hb-cms-card__info';
      const tag = document.createElement('span');
      tag.className = 'hb-ficha__tag';
      tag.textContent = `${pon.participa} · ${pon.origen === 'aliado' ? 'Speaker Aliado' : 'Data Room'}`;
      const h4 = document.createElement('h4');
      h4.textContent = pon.nombre;
      const sub = document.createElement('p');
      sub.textContent = [pon.cargo, pon.organizacion].filter(Boolean).join(' · ') || pon.tema || '—';
      info.append(tag, h4, sub);

      const controles = document.createElement('div');
      controles.className = 'hb-cms-card__ctrl';
      const lblVis = document.createElement('label');
      lblVis.className = 'hb-cms-switch';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = pon.visible;
      chk.addEventListener('change', () => {
        pon.visible = chk.checked;
        card.classList.toggle('es-visible', pon.visible);
        actualizarIndicadorCambios();
      });
      const txtVis = document.createElement('span');
      txtVis.textContent = 'Publicar en web';
      lblVis.append(chk, txtVis);

      const ordenBtns = document.createElement('div');
      ordenBtns.className = 'hb-cms-orden';
      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'hb-editar';
      up.textContent = '↑';
      up.disabled = idx === 0;
      up.addEventListener('click', () => {
        [lista[idx - 1], lista[idx]] = [lista[idx], lista[idx - 1]];
        lista.forEach((x, i) => (x.orden = i + 1));
        pintarPonentesWeb();
        actualizarIndicadorCambios();
      });
      const down = document.createElement('button');
      down.type = 'button';
      down.className = 'hb-editar';
      down.textContent = '↓';
      down.disabled = idx === lista.length - 1;
      down.addEventListener('click', () => {
        [lista[idx + 1], lista[idx]] = [lista[idx], lista[idx + 1]];
        lista.forEach((x, i) => (x.orden = i + 1));
        pintarPonentesWeb();
        actualizarIndicadorCambios();
      });
      ordenBtns.append(up, down);
      controles.append(lblVis, ordenBtns);

      card.append(prev, info, controles);
      cont.append(card);
    });
  }

  // ---------- 4. Pintar Cifras de Impacto y FAQ ----------
  function pintarImpactoYPreguntas() {
    if (!estadoCms) return;
    const contImp = $('cms-imp-cifras');
    contImp.replaceChildren();
    estadoCms.impacto.cifras.forEach((c) => {
      const fila = document.createElement('div');
      fila.className = 'hb-cms-fila-imp';
      const inVal = document.createElement('input');
      inVal.type = 'number';
      inVal.step = '0.1';
      inVal.value = String(c.valor);
      inVal.addEventListener('input', () => {
        c.valor = Number(inVal.value || 0);
        actualizarIndicadorCambios();
      });
      const inLbl = document.createElement('input');
      inLbl.type = 'text';
      inLbl.value = c.label;
      inLbl.addEventListener('input', () => {
        c.label = inLbl.value;
        actualizarIndicadorCambios();
      });
      const inDet = document.createElement('input');
      inDet.type = 'text';
      inDet.value = c.detalle;
      inDet.addEventListener('input', () => {
        c.detalle = inDet.value;
        actualizarIndicadorCambios();
      });
      fila.append(inVal, inLbl, inDet);
      contImp.append(fila);
    });

    const contFaq = $('cms-faq-lista');
    contFaq.replaceChildren();
    const items = estadoCms.preguntas.items;
    items.forEach((it, idx) => {
      const box = document.createElement('div');
      box.className = 'hb-cms-faq-item';
      const inP = document.createElement('input');
      inP.type = 'text';
      inP.value = it.p;
      inP.placeholder = 'Pregunta frecuente';
      inP.addEventListener('input', () => {
        it.p = inP.value;
        actualizarIndicadorCambios();
      });
      const inR = document.createElement('textarea');
      inR.rows = 2;
      inR.value = it.r;
      inR.placeholder = 'Respuesta clara para los participantes';
      inR.addEventListener('input', () => {
        it.r = inR.value;
        actualizarIndicadorCambios();
      });
      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'hb-borrar';
      btnDel.textContent = 'Quitar pregunta';
      btnDel.addEventListener('click', () => {
        items.splice(idx, 1);
        pintarImpactoYPreguntas();
        actualizarIndicadorCambios();
      });
      box.append(inP, inR, btnDel);
      contFaq.append(box);
    });
  }

  async function cargarTodo() {
    estadoSync.textContent = 'Sincronizando datos aprobados y estado web…';
    try {
      const [borradorRes, pubRes, aliados, ponentes] = await Promise.all([
        leerCmsBorrador(),
        leerCmsPublicado(),
        listar('aliados'),
        listarPonentes(),
      ]);

      publicadoActual = JSON.parse(JSON.stringify(pubRes.contenido)) as ContenidoCms;
      estadoCms = borradorRes.contenido;

      // Fusionar candidatos aprobados actuales
      estadoCms.sponsorsPublicados = fusionarSponsorsCandidatos(aliados, estadoCms.sponsorsPublicados);
      estadoCms.ponentesPublicados = fusionarPonentesCandidatos(ponentes, aliados, estadoCms.ponentesPublicados);

      // Rellenar campos simples
      $<HTMLInputElement>('cms-cro-titulo').value = estadoCms.cronograma.titulo;
      $<HTMLInputElement>('cms-cro-nota').value = estadoCms.cronograma.nota ?? '';
      $<HTMLTextAreaElement>('cms-hero-bajada').value = estadoCms.hero.bajada;
      $<HTMLInputElement>('cms-evt-titulo').value = estadoCms.encuentro.titulo;
      $<HTMLInputElement>('cms-evt-horario').value = estadoCms.encuentro.horario;
      $<HTMLTextAreaElement>('cms-evt-bajada').value = estadoCms.encuentro.bajada;
      $<HTMLInputElement>('cms-imp-titulo').value = estadoCms.impacto.titulo;
      $<HTMLInputElement>('cms-cont-correo').value = estadoCms.contacto.correo;
      $<HTMLInputElement>('cms-cont-wsp').value = estadoCms.contacto.whatsapp;
      $<HTMLInputElement>('cms-faq-titulo').value = estadoCms.preguntas.titulo;
      $<HTMLInputElement>('cms-fecha').value = fechaLocalDesdeISO(estadoCms.hero.fechaISO);
      $<HTMLInputElement>('cms-ciudad').value = estadoCms.hero.ciudad;
      $<HTMLInputElement>('cms-lugar-nombre').value = estadoCms.lugar.nombre;
      $<HTMLInputElement>('cms-lugar-dir').value = estadoCms.lugar.direccion;
      $<HTMLInputElement>('cms-lugar-ref').value = estadoCms.lugar.referencia;
      $<HTMLInputElement>('cms-lugar-coord').value = `${estadoCms.lugar.lat}, ${estadoCms.lugar.lng}`;
      $<HTMLInputElement>('cms-nos-titulo').value = estadoCms.nosotros.titulo;
      $<HTMLTextAreaElement>('cms-nos-texto').value = estadoCms.nosotros.texto;
      $<HTMLInputElement>('cms-nos-campos').value = estadoCms.nosotros.campos.join(', ');
      $<HTMLInputElement>('cms-ali-bajada').value = estadoCms.aliados.bajada;
      $<HTMLInputElement>('cms-cie-titulo').value = estadoCms.cierre.titulo;
      $<HTMLInputElement>('cms-cie-hashtag').value = estadoCms.cierre.hashtag;
      $<HTMLInputElement>('cms-tes-mostrar').checked = estadoCms.testimonios.mostrar;
      $<HTMLInputElement>('cms-tes-titulo').value = estadoCms.testimonios.titulo;
      $<HTMLInputElement>('cms-tes-bajada').value = estadoCms.testimonios.bajada;

      pintarSponsors();
      pintarCronograma();
      pintarPonentesWeb();
      pintarImpactoYPreguntas();
      pintarMetas();
      pintarTestimonios();

      estadoSync.textContent = pubRes.publicado
        ? `Última publicación web: ${pubRes.publicado.toLocaleString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} por ${pubRes.publicadoNombre}`
        : 'Usando valores base de la web (aún sin publicación desde el CMS)';

      btnBorrador.disabled = false;
      btnPublicar.disabled = false;
      actualizarIndicadorCambios();
    } catch (e) {
      console.error(e);
      estadoSync.textContent = 'Error al cargar el CMS. Revisa tu conexión.';
      toast('No se pudo cargar el contenido del CMS.', 'error');
    }
  }

  // Escuchar cambios en inputs simples
  [
    'cms-cro-titulo',
    'cms-cro-nota',
    'cms-hero-bajada',
    'cms-evt-titulo',
    'cms-evt-horario',
    'cms-evt-bajada',
    'cms-imp-titulo',
    'cms-cont-correo',
    'cms-cont-wsp',
    'cms-faq-titulo',
    'cms-fecha',
    'cms-ciudad',
    'cms-lugar-nombre',
    'cms-lugar-dir',
    'cms-lugar-ref',
    'cms-lugar-coord',
    'cms-nos-titulo',
    'cms-nos-texto',
    'cms-nos-campos',
    'cms-ali-bajada',
    'cms-cie-titulo',
    'cms-cie-hashtag',
    'cms-tes-mostrar',
    'cms-tes-titulo',
    'cms-tes-bajada',
  ].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', actualizarIndicadorCambios);
  });

  $('cms-tes-agregar-equipo').addEventListener('click', () => {
    if (!estadoCms) return;
    estadoCms.testimonios.equipos.push({ nombre: '', descripcion: '', eventos: [{ titulo: '', fecha: '', mes: '', lugar: '', imagen: '' }] });
    pintarTestimonios();
    actualizarIndicadorCambios();
  });

  $('cms-tes-agregar-cita').addEventListener('click', () => {
    if (!estadoCms) return;
    estadoCms.testimonios.citas.push({ texto: '', nombre: '', detalle: '' });
    pintarTestimonios();
    actualizarIndicadorCambios();
  });

  $('cms-cro-agregar').addEventListener('click', () => {
    if (!estadoCms) return;
    estadoCms.cronograma.bloques.push({ inicio: '17:00', fin: '17:30', actividad: 'Nueva actividad', destacado: false });
    pintarCronograma();
    actualizarIndicadorCambios();
  });

  $('cms-faq-agregar').addEventListener('click', () => {
    if (!estadoCms) return;
    estadoCms.preguntas.items.push({ p: '¿Nueva pregunta?', r: 'Escribe aquí la respuesta.' });
    pintarImpactoYPreguntas();
    actualizarIndicadorCambios();
  });

  btnBorrador.addEventListener('click', async () => {
    if (!estadoCms) return;
    leerInputsSimples();
    btnBorrador.disabled = true;
    btnBorrador.textContent = 'Guardando…';
    try {
      await guardarCmsBorrador(estadoCms);
      toast('Borrador guardado en el Hub (aún no publicado en la web).');
    } catch (e) {
      console.error(e);
      toast('No se pudo guardar el borrador.', 'error');
    } finally {
      btnBorrador.disabled = false;
      btnBorrador.textContent = 'Guardar borrador';
    }
  });

  btnPublicar.addEventListener('click', async () => {
    if (!estadoCms || !publicadoActual) return;
    leerInputsSimples();
    const errores = validarCms(estadoCms);
    if (errores.length) {
      await confirmar({
        titulo: errores.length === 1 ? 'Falta corregir una cosa' : `Faltan corregir ${errores.length} cosas`,
        texto: errores.slice(0, 6).join('\n') + (errores.length > 6 ? `\n…y ${errores.length - 6} más.` : ''),
        accion: 'Entendido',
      });
      return;
    }
    const { secciones } = detectarCambiosCms(publicadoActual, estadoCms);
    const resumen = secciones.length ? secciones.join(', ') : 'Contenido general de la web';

    const ok = await confirmar({
      titulo: '¿Publicar cambios en la página web?',
      texto: `Se actualizará inmediatamente la página pública (${resumen}) y se enviará una notificación con tu usuario y la hora al panel de Administradores.`,
      accion: 'Publicar en la página web',
    });
    if (!ok) return;

    btnPublicar.disabled = true;
    btnBorrador.disabled = true;
    btnPublicar.textContent = 'Publicando…';
    try {
      const res = await publicarCmsEnWeb(estadoCms);
      publicadoActual = JSON.parse(JSON.stringify(estadoCms));
      try { sessionStorage.removeItem('hj-cms-publicado-v1'); } catch {}
      estadoSync.textContent = `Publicado ahora: ${res.mensaje}`;
      actualizarIndicadorCambios();
      window.dispatchEvent(new CustomEvent('hb:refrescar-alertas'));
      toast(`¡Publicado en la web! Notificación enviada: «${res.mensaje}»`);
    } catch (e) {
      console.error(e);
      toast('No se pudo publicar en la página web.', 'error');
    } finally {
      btnPublicar.disabled = false;
      btnBorrador.disabled = false;
      btnPublicar.textContent = 'Publicar en la página web';
    }
  });

  await cargarTodo();
}
