// Tablas en vivo:
// 1. Inscripciones de participantes (intacta: buscar, filtrar por edad, ordenar, exportar a Excel y borrar).
// 2. Aliados CMS (filtros rápidos por categoría, estado y vínculo con Jauja; botón LinkedIn para Speakers;
//    modal de vista previa y descarga directa de logos/fotos; cambio de estado en línea sin recargar).
// Los datos los escribe cualquier visitante: se pintan SIEMPRE con textContent y URLs validadas.
import {
  actualizarEstadoAliado,
  cambiarAccesoPortalAliado,
  borrar,
  obtenerSesionActual,
  type Registro,
} from '../admin';
import type { Vivo } from '../../content/hub';
import {
  ESTADOS_ALIADO,
  ESTADO_ALIADO_LABELS,
  type EstadoAliado,
} from '../../content/aliados';
import {
  cargar,
  categoriaAliadoDe,
  edadDe,
  enRango,
  estadoAliadoDe,
  metricas,
  pintarKpis,
  pintarTodo,
  type Datos,
} from './vivo';
import { confirmar, toast, verDetalles, type Detalle } from './ui';

type Col = { t: string; v: (r: Registro) => string; tipo?: 'wsp' | 'mail' | 'largo'; orden?: (r: Registro) => number | string };

const fecha = (d: Date | null) =>
  d ? d.toLocaleString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const txt = (v: unknown) => (v == null || v === '' ? '—' : String(v));
const esUrlSegura = (v: unknown): v is string => typeof v === 'string' && /^https?:\/\//i.test(v.trim());

export const nombreCompleto = (r: Registro) =>
  [r.nombres, r.apellidoPaterno, r.apellidoMaterno].filter(Boolean).join(' ') || txt(r.nombre);

const detallesDe = (r: Registro): Record<string, unknown> =>
  r.detalles_categoria && typeof r.detalles_categoria === 'object'
    ? (r.detalles_categoria as Record<string, unknown>)
    : {};

const contactoAliadoDe = (r: Registro) => txt(r.nombre_contacto ?? r.contacto);
const emailAliadoDe = (r: Registro) => txt(r.email ?? r.correo);
const telefonoAliadoDe = (r: Registro) => txt(r.telefono ?? r.celular);
const vinculoAliadoDe = (r: Registro) => (r.vinculo_jauja ? String(r.vinculo_jauja) : '—');

/** Nombre principal de la entidad o perfil del aliado según su categoría. */
function entidadAliadoDe(r: Registro): string {
  const d = detallesDe(r);
  return txt(
    d.nombre_empresa ??
      d.nombre_medio ??
      d.nombre_institucion ??
      d.empresa_proyecto ??
      r.organizacion ??
      d.profesion_especialidad,
  );
}

/** Subtítulo breve de contexto para la tabla de aliados. */
function subtituloAliadoDe(r: Registro): string {
  const d = detallesDe(r);
  const cat = categoriaAliadoDe(r);
  if (cat === 'Speaker') return [d.profesion_especialidad, d.formato_participacion].filter(Boolean).join(' · ');
  if (cat === 'Sponsor Financiero') return [d.cargo, d.rango_aporte ? `Aporte: ${d.rango_aporte}` : ''].filter(Boolean).join(' · ');
  if (cat === 'Media Partner') {
    const tipos = Array.isArray(d.tipo_medio) ? d.tipo_medio.join(', ') : '';
    return [tipos, d.alcance_estimado].filter(Boolean).join(' · ');
  }
  if (cat === 'Partner in Kind') return [d.tipo_aporte, d.descripcion_aporte].filter(Boolean).join(' · ');
  if (cat === 'Academic/Institucional') {
    const resp = Array.isArray(d.tipo_respaldo) ? d.tipo_respaldo.join(', ') : '';
    return [d.area_facultad, resp].filter(Boolean).join(' · ');
  }
  return r.cargo ? String(r.cargo) : '';
}

const ETIQUETAS_DETALLE: Record<string, string> = {
  nombre_empresa: 'Empresa u organización',
  cargo: 'Cargo',
  rango_aporte: 'Rango de aporte',
  web_redes: 'Web / Redes',
  logo_url: 'Logotipo',
  nombre_medio: 'Nombre del medio',
  tipo_medio: 'Tipo de medio',
  alcance_estimado: 'Alcance estimado',
  propuesta_difusion: 'Propuesta de difusión',
  tipo_aporte: 'Tipo de aporte',
  descripcion_aporte: 'Descripción del aporte',
  nombre_institucion: 'Institución',
  area_facultad: 'Área o facultad',
  tipo_respaldo: 'Tipo de respaldo',
  web_institucional: 'Web institucional',
  linkedin_url: 'LinkedIn',
  profesion_especialidad: 'Profesión / Especialidad',
  empresa_proyecto: 'Empresa / Proyecto',
  formato_participacion: 'Formato de participación',
  tema_charla: 'Tema de la charla',
  foto_perfil_url: 'Foto de perfil',
};

const LINKEDIN_SVG =
  '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>';

function abrirModalMedia(opts: { url: string; titulo: string; subtitulo: string; nombreArchivo: string }) {
  const dlg = document.getElementById('hb-media-modal') as HTMLDialogElement | null;
  if (!dlg) {
    window.open(opts.url, '_blank', 'noopener,noreferrer');
    return;
  }
  dlg.querySelector<HTMLElement>('[data-media-t]')!.textContent = opts.titulo;
  dlg.querySelector<HTMLElement>('[data-media-sub]')!.textContent = opts.subtitulo;
  const img = dlg.querySelector<HTMLImageElement>('[data-media-img]')!;
  img.src = opts.url;
  img.alt = opts.titulo;

  const btnDesc = dlg.querySelector<HTMLButtonElement>('[data-media-descargar]')!;
  const linkAbrir = dlg.querySelector<HTMLAnchorElement>('[data-media-abrir]')!;
  linkAbrir.href = opts.url;

  btnDesc.onclick = async () => {
    const prev = btnDesc.textContent;
    btnDesc.disabled = true;
    btnDesc.textContent = 'Descargando…';
    try {
      const res = await fetch(opts.url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = opts.nombreArchivo;
      a.click();
      setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
    } catch {
      // Fallback si CORS no permite fetch directo: abrir en pestaña nueva para guardar
      window.open(opts.url, '_blank', 'noopener,noreferrer');
    } finally {
      btnDesc.disabled = false;
      btnDesc.textContent = prev;
    }
  };

  dlg.showModal();
}

function abrirModalDetalle(r: Registro) {
  const dlg = document.getElementById('hb-detalle-modal') as HTMLDialogElement | null;
  if (!dlg) return;
  const cat = categoriaAliadoDe(r);
  dlg.querySelector<HTMLElement>('[data-det-t]')!.textContent = entidadAliadoDe(r) !== '—' ? entidadAliadoDe(r) : contactoAliadoDe(r);
  dlg.querySelector<HTMLElement>('[data-det-sub]')!.textContent = `${cat} · ${ESTADO_ALIADO_LABELS[estadoAliadoDe(r)]}`;

  const dl = dlg.querySelector<HTMLDListElement>('[data-det-lista]')!;
  dl.replaceChildren();
  const agregar = (k: string, v: string, href?: string) => {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    if (href) {
      const a = document.createElement('a');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = v;
      dd.append(a);
    } else {
      dd.textContent = v;
    }
    dl.append(dt, dd);
  };

  agregar('Contacto', contactoAliadoDe(r));
  agregar('Correo', emailAliadoDe(r));
  agregar('Teléfono', telefonoAliadoDe(r));
  agregar('Vínculo con Jauja', vinculoAliadoDe(r));
  agregar('Autorización de publicación', r.autorizacion_publicacion ? 'Sí, autorizó uso de marca/foto' : 'No especificado');
  agregar('Fecha de registro', fecha(r.creado));

  const det = detallesDe(r);
  for (const [k, v] of Object.entries(det)) {
    if (v == null || v === '' || (Array.isArray(v) && !v.length)) continue;
    const label = ETIQUETAS_DETALLE[k] ?? k;
    const valStr = Array.isArray(v) ? v.join(', ') : String(v);
    if ((k.endsWith('_url') || k.startsWith('web_')) && esUrlSegura(valStr)) {
      agregar(label, valStr, valStr);
    } else {
      agregar(label, valStr);
    }
  }

  // Compatibilidad con registros heredados que tenían `mensaje`
  if (r.mensaje && !det.propuesta_difusion && !det.descripcion_aporte) {
    agregar('Mensaje', String(r.mensaje));
  }

  dlg.showModal();
}

// ---------- Columnas de Participantes (INTACTO) ----------
const colFecha: Col = { t: 'Fecha', v: (r) => fecha(r.creado), orden: (r) => r.creado?.getTime() ?? 0 };
const colsInscripciones: Col[] = [
  colFecha,
  { t: 'Nombre completo', v: nombreCompleto },
  // Código del pase de entrada (C12KM, src/lib/pase.ts): se puede buscar en la tabla el día del evento.
  { t: 'Código', v: (r) => txt(r.codigo) },
  { t: 'Edad', v: (r) => txt(r.edad), orden: edadDe },
  { t: 'Colegio o institución', v: (r) => txt(r.colegio) },
  { t: 'Celular', v: (r) => txt(r.celular), tipo: 'wsp' },
  // Cuenta de Google con la que se inscribió (las inscripciones anteriores a las cuentas no la tienen).
  { t: 'Cuenta (Google)', v: (r) => txt(r.correo), tipo: 'mail' },
  { t: 'Comparte con aliados', v: (r) => (r.compartirAliados ? 'Sí' : 'No') },
  { t: 'Adulto responsable', v: (r) => (edadDe(r) < 14 ? (r.autorizacionAdulto ? 'Sí' : 'No') : '—') },
];

const filtroEdad: Record<string, (r: Registro) => boolean> = {
  'De 14 a 20 años': enRango,
  'Fuera de 14 a 20': (r) => !enRango(r),
  'Menores de 18': (r) => edadDe(r) < 18,
};

/** Conecta una sección .hb-tabla[data-vivo] con sus datos. */
export function montarTabla(sec: HTMLElement) {
  const vivo = sec.dataset.vivo as Vivo;
  if (vivo === 'aliados') {
    montarTablaAliados(sec);
    return;
  }

  // --- Tabla de Participantes (lógica existente intacta) ---
  const cols = colsInscripciones;
  const buscar = sec.querySelector<HTMLInputElement>('[data-buscar]')!;
  const edad = sec.querySelector<HTMLSelectElement>('[data-filtro="Edad"]');
  const estado = sec.querySelector<HTMLElement>('[data-estado]')!;
  const thead = sec.querySelector('thead')!, tbody = sec.querySelector('tbody')!;
  const vacio = sec.dataset.vacio ?? 'No hay registros todavía.';
  let datos: Datos | null = null;
  let orden = { i: 0, asc: false };

  function visibles(): Registro[] {
    if (!datos) return [];
    const q = buscar.value.trim().toLowerCase();
    const f = edad?.value ? filtroEdad[edad.value] : null;
    const col = cols[orden.i];
    const clave = col.orden ?? ((r: Registro) => col.v(r).toLowerCase());
    return datos.inscripciones
      .filter((r) => !f || f(r))
      .filter((r) => !q || cols.some((c) => c.v(r).toLowerCase().includes(q)))
      .sort((a, b) => { const x = clave(a), y = clave(b); return (x < y ? -1 : x > y ? 1 : 0) * (orden.asc ? 1 : -1); });
  }

  function cabecera() {
    const tr = document.createElement('tr');
    cols.forEach((c, i) => {
      const th = document.createElement('th'); th.scope = 'col';
      th.setAttribute('aria-sort', i === orden.i ? (orden.asc ? 'ascending' : 'descending') : 'none');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hb-orden'; b.textContent = c.t;
      b.addEventListener('click', () => { orden = { i, asc: orden.i === i ? !orden.asc : true }; pintar(); });
      th.append(b); tr.append(th);
    });
    const th = document.createElement('th'); th.scope = 'col'; th.innerHTML = '<span class="sr-only">Acciones</span>'; tr.append(th);
    thead.replaceChildren(tr);
  }

  function pintar() {
    cabecera();
    const lista = visibles();
    tbody.replaceChildren();
    for (const r of lista) {
      const tr = document.createElement('tr');
      if (!enRango(r)) { tr.className = 'fuera-rango'; tr.title = 'Fuera del rango de 14 a 20 años'; }
      for (const c of cols) {
        const td = document.createElement('td');
        const val = c.v(r);
        if (c.tipo === 'wsp' && val !== '—') {
          const a = document.createElement('a'); a.href = `https://wa.me/51${val.replace(/\D/g, '').replace(/^51/, '')}`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = val; td.append(a);
        } else if (c.tipo === 'mail' && val !== '—') {
          const a = document.createElement('a'); a.href = `mailto:${val}`; a.textContent = val; td.append(a);
        } else {
          td.textContent = val;
          if (c.tipo === 'largo') { td.className = 'largo'; td.title = val; }
        }
        tr.append(td);
      }
      const td = document.createElement('td'); td.className = 'hb-acc';
      const ver = document.createElement('button'); ver.type = 'button'; ver.className = 'hb-editar'; ver.textContent = 'Ver detalles';
      ver.addEventListener('click', () => detalles(r));
      td.append(ver);
      if (obtenerSesionActual()?.esAdmin) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'hb-borrar'; b.textContent = 'Borrar';
        b.addEventListener('click', () => quitar(r));
        td.append(b);
      }
      tr.append(td);
      tbody.append(tr);
    }
    if (!lista.length) {
      const tr = document.createElement('tr'); const td = document.createElement('td');
      td.colSpan = cols.length + 1; td.className = 'hb-vacio';
      td.textContent = datos && datos.inscripciones.length ? 'Ningún registro coincide con la búsqueda.' : vacio;
      tr.append(td); tbody.append(tr);
    }
    const total = datos ? datos.inscripciones.length : 0;
    estado.textContent = lista.length !== total ? `Mostrando ${lista.length} de ${total}.` : `${total} registro${total === 1 ? '' : 's'}.`;
  }

  function detalles(r: Registro) {
    const campos: Detalle[] = cols.map((c) => ({ label: c.t, valor: c.v(r), tipo: c.tipo }));
    campos.splice(
      1,
      1,
      { label: 'Nombres', valor: txt(r.nombres) },
      { label: 'Apellido paterno', valor: txt(r.apellidoPaterno) },
      { label: 'Apellido materno', valor: txt(r.apellidoMaterno) },
    );
    campos.push({ label: 'Aceptó la política de privacidad', valor: r.consentimiento ? 'Sí' : 'No' });
    verDetalles({
      titulo: nombreCompleto(r),
      subtitulo: 'Inscripción',
      campos,
      acciones: obtenerSesionActual()?.esAdmin
        ? [{ texto: 'Borrar', clase: 'hb-btn hb-btn--peligro hb-btn--sm', alPulsar: () => quitar(r) }]
        : [],
    });
  }

  async function quitar(r: Registro) {
    const quien = nombreCompleto(r);
    const si = await confirmar({ titulo: '¿Borrar este registro?', texto: `Se borrará el registro de «${quien}». No se puede deshacer.`, accion: 'Borrar' });
    if (!si || !datos) return;
    try {
      const etiqueta = `Inscripción · ${txt(r.edad)} años · ${txt(r.colegio)}`;
      await borrar('inscripciones', r.id, etiqueta);
      datos.inscripciones = datos.inscripciones.filter((x) => x.id !== r.id);
      pintar();
      pintarKpis(metricas(datos));
      toast('Registro borrado.');
    } catch (e) { console.error(e); toast('No se pudo borrar el registro.', 'error'); }
  }

  function exportar() {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lineas = [cols.map((c) => esc(c.t)).join(';'), ...visibles().map((r) => cols.map((c) => esc(c.v(r))).join(';'))];
    const blob = new Blob(['\uFEFF' + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hatun-joven-inscripciones-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  }

  async function traer(forzar = false) {
    estado.textContent = 'Cargando…';
    try {
      datos = forzar ? await pintarTodo(true) : await cargar();
      pintar();
    } catch (e) {
      console.error(e);
      estado.textContent = 'No se pudieron cargar los registros. Revisa tu conexión o vuelve a entrar.';
    }
  }

  buscar.addEventListener('input', pintar);
  edad?.addEventListener('change', pintar);
  sec.querySelector('[data-recargar]')?.addEventListener('click', () => traer(true));
  sec.querySelector('[data-exportar]')?.addEventListener('click', exportar);
  traer();
}

// ---------- Tabla CMS de Aliados ----------
function montarTablaAliados(sec: HTMLElement) {
  const buscar = sec.querySelector<HTMLInputElement>('[data-buscar]')!;
  const fCat = sec.querySelector<HTMLSelectElement>('[data-filtro="Categoría"]');
  const fEst = sec.querySelector<HTMLSelectElement>('[data-filtro="Estado"]');
  const fVinc = sec.querySelector<HTMLSelectElement>('[data-filtro="Vínculo con Jauja"]');
  const estado = sec.querySelector<HTMLElement>('[data-estado]')!;
  const thead = sec.querySelector('thead')!, tbody = sec.querySelector('tbody')!;
  const vacio = sec.dataset.vacio ?? 'No hay postulaciones de aliados todavía.';

  let datos: Datos | null = null;
  let orden = { col: 'fecha' as 'fecha' | 'categoria' | 'entidad' | 'estado', asc: false };

  const textoBuscable = (r: Registro) => {
    const det = detallesDe(r);
    const detVals = Object.values(det).flatMap((v) => (Array.isArray(v) ? v : [String(v ?? '')]));
    return [
      categoriaAliadoDe(r),
      entidadAliadoDe(r),
      contactoAliadoDe(r),
      emailAliadoDe(r),
      telefonoAliadoDe(r),
      vinculoAliadoDe(r),
      ESTADO_ALIADO_LABELS[estadoAliadoDe(r)],
      ...detVals,
    ]
      .join(' ')
      .toLowerCase();
  };

  function visibles(): Registro[] {
    if (!datos) return [];
    const q = buscar.value.trim().toLowerCase();
    const cat = fCat?.value ?? '';
    const estLabel = fEst?.value ?? '';
    const vinc = fVinc?.value ?? '';

    const clave = (r: Registro): string | number => {
      if (orden.col === 'fecha') return r.creado?.getTime() ?? 0;
      if (orden.col === 'categoria') return categoriaAliadoDe(r).toLowerCase();
      if (orden.col === 'entidad') return entidadAliadoDe(r).toLowerCase();
      return ESTADO_ALIADO_LABELS[estadoAliadoDe(r)].toLowerCase();
    };

    return datos.aliados
      .filter((r) => !cat || categoriaAliadoDe(r) === cat)
      .filter((r) => !estLabel || ESTADO_ALIADO_LABELS[estadoAliadoDe(r)] === estLabel)
      .filter((r) => !vinc || vinculoAliadoDe(r) === vinc)
      .filter((r) => !q || textoBuscable(r).includes(q))
      .sort((a, b) => {
        const x = clave(a), y = clave(b);
        return (x < y ? -1 : x > y ? 1 : 0) * (orden.asc ? 1 : -1);
      });
  }

  function cabecera() {
    const tr = document.createElement('tr');
    const cols: { label: string; sort?: 'fecha' | 'categoria' | 'entidad' | 'estado' }[] = [
      { label: 'Fecha', sort: 'fecha' },
      { label: 'Categoría', sort: 'categoria' },
      { label: 'Entidad / Perfil', sort: 'entidad' },
      { label: 'Contacto y vínculo' },
      { label: 'Recursos / Validación' },
      { label: 'Estado editorial', sort: 'estado' },
      { label: 'Portal Aliado' },
    ];
    cols.forEach((c) => {
      const th = document.createElement('th');
      th.scope = 'col';
      if (c.sort) {
        th.setAttribute('aria-sort', orden.col === c.sort ? (orden.asc ? 'ascending' : 'descending') : 'none');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'hb-orden';
        b.textContent = c.label;
        b.addEventListener('click', () => {
          orden = { col: c.sort!, asc: orden.col === c.sort ? !orden.asc : true };
          pintar();
        });
        th.append(b);
      } else {
        th.textContent = c.label;
      }
      tr.append(th);
    });
    const thAcc = document.createElement('th');
    thAcc.scope = 'col';
    thAcc.innerHTML = '<span class="sr-only">Acciones</span>';
    tr.append(thAcc);
    thead.replaceChildren(tr);
  }

  function pintar() {
    cabecera();
    const lista = visibles();
    tbody.replaceChildren();

    for (const r of lista) {
      const tr = document.createElement('tr');
      const cat = categoriaAliadoDe(r);
      const estActual = estadoAliadoDe(r);
      const det = detallesDe(r);

      // 1. Fecha
      const tdFecha = document.createElement('td');
      tdFecha.className = 'hb-t__nowrap';
      tdFecha.textContent = fecha(r.creado);
      tr.append(tdFecha);

      // 2. Categoría
      const tdCat = document.createElement('td');
      const tagCat = document.createElement('span');
      tagCat.className = 'hb-ficha__tag hb-cat-tag';
      tagCat.textContent = cat;
      tdCat.append(tagCat);
      tr.append(tdCat);

      // 3. Entidad / Perfil + botón "Ver detalles"
      const tdEnt = document.createElement('td');
      const entDiv = document.createElement('div');
      entDiv.className = 'hb-ali-ent';
      const strong = document.createElement('strong');
      strong.textContent = entidadAliadoDe(r);
      entDiv.append(strong);
      const sub = subtituloAliadoDe(r);
      if (sub) {
        const pSub = document.createElement('p');
        pSub.className = 'hb-ali-sub';
        pSub.textContent = sub;
        pSub.title = sub;
        entDiv.append(pSub);
      }
      const btnDet = document.createElement('button');
      btnDet.type = 'button';
      btnDet.className = 'hb-link-btn';
      btnDet.textContent = 'Ver ficha completa';
      btnDet.addEventListener('click', () => abrirModalDetalle(r));
      entDiv.append(btnDet);
      tdEnt.append(entDiv);
      tr.append(tdEnt);

      // 4. Contacto y vínculo con Jauja
      const tdCont = document.createElement('td');
      const contDiv = document.createElement('div');
      contDiv.className = 'hb-ali-cont';
      const nom = document.createElement('span');
      nom.className = 'hb-ali-cont__nom';
      nom.textContent = contactoAliadoDe(r);
      contDiv.append(nom);

      const mail = emailAliadoDe(r);
      if (mail !== '—') {
        const aMail = document.createElement('a');
        aMail.href = `mailto:${mail}`;
        aMail.textContent = mail;
        contDiv.append(aMail);
      }
      const tel = telefonoAliadoDe(r);
      if (tel !== '—') {
        const digitos = tel.replace(/\D/g, '');
        const aWsp = document.createElement('a');
        aWsp.href = `https://wa.me/${digitos.length === 9 ? `51${digitos}` : digitos}`;
        aWsp.target = '_blank';
        aWsp.rel = 'noopener noreferrer';
        aWsp.textContent = tel;
        contDiv.append(aWsp);
      }
      const vinc = vinculoAliadoDe(r);
      if (vinc !== '—') {
        const spanV = document.createElement('span');
        spanV.className = 'hb-ali-vinc';
        spanV.textContent = vinc;
        contDiv.append(spanV);
      }
      tdCont.append(contDiv);
      tr.append(tdCont);

      // 5. Recursos / Validación (LinkedIn directo para Speakers + Vista previa/descarga de logo/foto)
      const tdRec = document.createElement('td');
      const recDiv = document.createElement('div');
      recDiv.className = 'hb-ali-rec';

      const linkedinUrl = det.linkedin_url;
      if (cat === 'Speaker' && esUrlSegura(linkedinUrl)) {
        const aLi = document.createElement('a');
        aLi.className = 'hb-pill-btn hb-pill-btn--linkedin';
        aLi.href = linkedinUrl.trim();
        aLi.target = '_blank';
        aLi.rel = 'noopener noreferrer';
        aLi.title = 'Validar perfil en LinkedIn';
        aLi.innerHTML = `${LINKEDIN_SVG}<span>LinkedIn</span>`;
        recDiv.append(aLi);
      }

      const mediaUrl = esUrlSegura(det.foto_perfil_url)
        ? det.foto_perfil_url.trim()
        : esUrlSegura(det.logo_url)
          ? det.logo_url.trim()
          : '';
      if (mediaUrl) {
        const esFoto = Boolean(det.foto_perfil_url);
        const btnMedia = document.createElement('button');
        btnMedia.type = 'button';
        btnMedia.className = 'hb-pill-btn hb-pill-btn--media';
        btnMedia.textContent = esFoto ? 'Ver foto' : 'Ver logo';
        const slugNombre = entidadAliadoDe(r).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'aliado';
        btnMedia.addEventListener('click', () =>
          abrirModalMedia({
            url: mediaUrl,
            titulo: entidadAliadoDe(r) !== '—' ? entidadAliadoDe(r) : contactoAliadoDe(r),
            subtitulo: `${cat} · ${esFoto ? 'Foto de perfil' : 'Logotipo oficial'}`,
            nombreArchivo: `${slugNombre}-${esFoto ? 'foto' : 'logo'}`,
          }),
        );
        recDiv.append(btnMedia);
      }

      const webUrl = esUrlSegura(det.web_redes)
        ? det.web_redes.trim()
        : esUrlSegura(det.web_institucional)
          ? det.web_institucional.trim()
          : '';
      if (webUrl) {
        const aWeb = document.createElement('a');
        aWeb.className = 'hb-pill-btn';
        aWeb.href = webUrl;
        aWeb.target = '_blank';
        aWeb.rel = 'noopener noreferrer';
        aWeb.textContent = 'Web ↗';
        recDiv.append(aWeb);
      }

      if (!recDiv.childElementCount) {
        const span = document.createElement('span');
        span.className = 'hb-vacio';
        span.textContent = '—';
        recDiv.append(span);
      }
      tdRec.append(recDiv);
      tr.append(tdRec);

      // 6. Estado editorial en línea (editable solo por Administradores; lectura para Marketing)
      const esAdmin = Boolean(obtenerSesionActual()?.esAdmin);
      const tdEst = document.createElement('td');
      if (esAdmin) {
        const sel = document.createElement('select');
        sel.className = `hb-estado-sel hb-estado-sel--${estActual}`;
        sel.setAttribute('aria-label', `Estado de ${entidadAliadoDe(r)}`);
        for (const st of ESTADOS_ALIADO) {
          const opt = new Option(ESTADO_ALIADO_LABELS[st], st, st === estActual, st === estActual);
          sel.append(opt);
        }
        sel.addEventListener('change', async () => {
          const previo = estadoAliadoDe(r);
          const nuevo = sel.value as EstadoAliado;
          if (nuevo === previo) return;
          sel.disabled = true;
          try {
            const pasaAAprobado = (nuevo === 'aprobado' || nuevo === 'publicado') && previo !== 'aprobado' && previo !== 'publicado';
            let habilitarPortal = r.portalHabilitado !== false;
            if (pasaAAprobado) {
              habilitarPortal = await confirmar({
                titulo: '¿Habilitar acceso al Portal de Aliados?',
                texto: `Al aprobar a «${entidadAliadoDe(r) !== '—' ? entidadAliadoDe(r) : contactoAliadoDe(r)}», ¿deseas dejar su cuenta HABILITADA para iniciar sesión en el portal? (Si cancelas, quedará aprobada pero INHABILITADA hasta que decidas activarla).`,
                accion: 'Sí, dejar Habilitado',
              });
            } else if (nuevo !== 'aprobado' && nuevo !== 'publicado') {
              habilitarPortal = false;
            }
            const etiqueta = `${cat} · ${entidadAliadoDe(r) !== '—' ? entidadAliadoDe(r) : contactoAliadoDe(r)}`;
            await actualizarEstadoAliado(r.id, previo, nuevo, etiqueta, {
              aliado: r,
              portalHabilitado: habilitarPortal,
            });
            r.estado = nuevo;
            r.portalHabilitado = habilitarPortal;
            sel.className = `hb-estado-sel hb-estado-sel--${nuevo}`;
            if (datos) pintarKpis(metricas(datos));
            toast(
              nuevo === 'aprobado' || nuevo === 'publicado'
                ? `Estado «${ESTADO_ALIADO_LABELS[nuevo]}» · Portal ${habilitarPortal ? 'Habilitado' : 'Inhabilitado'}.`
                : `Estado actualizado a «${ESTADO_ALIADO_LABELS[nuevo]}».`,
            );
            pintar();
          } catch (err) {
            console.error(err);
            sel.value = previo;
            sel.className = `hb-estado-sel hb-estado-sel--${previo}`;
            toast('No se pudo actualizar el estado.', 'error');
          } finally {
            sel.disabled = false;
          }
        });
        tdEst.append(sel);
      } else {
        const tagEst = document.createElement('span');
        tagEst.className = `hb-estado-sel hb-estado-sel--${estActual}`;
        tagEst.textContent = ESTADO_ALIADO_LABELS[estActual];
        tdEst.append(tagEst);
      }
      tr.append(tdEst);

      // 7. Acceso al Portal de Aliados (solo disponible cuando la postulación está aprobada o publicada)
      const tdPortal = document.createElement('td');
      const puedeTenerPortal = estActual === 'aprobado' || estActual === 'publicado';
      const portalActivo = puedeTenerPortal && r.portalHabilitado !== false;
      if (!puedeTenerPortal) {
        const sp = document.createElement('span');
        sp.className = 'hb-vacio';
        sp.textContent = 'Requiere aprobación';
        tdPortal.append(sp);
      } else if (esAdmin) {
        const selP = document.createElement('select');
        selP.className = `hb-estado-sel ${portalActivo ? 'hb-estado-sel--aprobado' : 'hb-estado-sel--rechazado'}`;
        selP.setAttribute('aria-label', `Acceso al portal de ${entidadAliadoDe(r)}`);
        selP.append(
          new Option('Habilitado', 'si', portalActivo, portalActivo),
          new Option('Inhabilitado', 'no', !portalActivo, !portalActivo),
        );
        selP.addEventListener('change', async () => {
          const nuevoHab = selP.value === 'si';
          selP.disabled = true;
          try {
            const etiqueta = `${cat} · ${entidadAliadoDe(r) !== '—' ? entidadAliadoDe(r) : contactoAliadoDe(r)}`;
            await cambiarAccesoPortalAliado(r, nuevoHab, etiqueta);
            r.portalHabilitado = nuevoHab;
            selP.className = `hb-estado-sel ${nuevoHab ? 'hb-estado-sel--aprobado' : 'hb-estado-sel--rechazado'}`;
            toast(`Portal de aliado ${nuevoHab ? 'Habilitado' : 'Inhabilitado'}.`);
          } catch (err) {
            console.error(err);
            selP.value = portalActivo ? 'si' : 'no';
            toast('No se pudo actualizar el acceso al portal.', 'error');
          } finally {
            selP.disabled = false;
          }
        });
        tdPortal.append(selP);
      } else {
        const sp = document.createElement('span');
        sp.className = 'hb-ficha__tag';
        sp.textContent = portalActivo ? 'Habilitado' : 'Inhabilitado';
        tdPortal.append(sp);
      }
      tr.append(tdPortal);

      // 8. Acciones (Borrar solo para Administradores)
      const tdAcc = document.createElement('td');
      tdAcc.className = 'hb-acc';
      if (esAdmin) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'hb-borrar';
        b.textContent = 'Borrar';
        b.addEventListener('click', () => quitar(r));
        tdAcc.append(b);
      }
      tr.append(tdAcc);

      tbody.append(tr);
    }

    if (!lista.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 8;
      td.className = 'hb-vacio';
      td.textContent = datos && datos.aliados.length ? 'Ningún aliado coincide con los filtros.' : vacio;
      tr.append(td);
      tbody.append(tr);
    }

    const total = datos ? datos.aliados.length : 0;
    estado.textContent = lista.length !== total ? `Mostrando ${lista.length} de ${total}.` : `${total} aliado${total === 1 ? '' : 's'}.`;
  }

  async function quitar(r: Registro) {
    const quien = entidadAliadoDe(r) !== '—' ? entidadAliadoDe(r) : contactoAliadoDe(r);
    const si = await confirmar({
      titulo: '¿Borrar esta postulación?',
      texto: `Se borrará el registro de «${quien}». No se puede deshacer.`,
      accion: 'Borrar',
    });
    if (!si || !datos) return;
    try {
      const etiqueta = `${categoriaAliadoDe(r)} · ${quien}`;
      await borrar('aliados', r.id, etiqueta);
      datos.aliados = datos.aliados.filter((x) => x.id !== r.id);
      pintar();
      pintarKpis(metricas(datos));
      toast('Postulación borrada.');
    } catch (e) {
      console.error(e);
      toast('No se pudo borrar el registro.', 'error');
    }
  }

  function exportar() {
    const esc = (s: string) => `"${(s ?? '').replace(/"/g, '""')}"`;
    const cab = [
      'Fecha',
      'Categoría',
      'Estado',
      'Entidad / Perfil',
      'Nombre de contacto',
      'Email',
      'Teléfono',
      'Vínculo con Jauja',
      'Autorización publicación',
      'LinkedIn',
      'Logo / Foto URL',
      'Detalles categoría (JSON)',
    ];
    const filasCsv = visibles().map((r) => {
      const d = detallesDe(r);
      return [
        fecha(r.creado),
        categoriaAliadoDe(r),
        ESTADO_ALIADO_LABELS[estadoAliadoDe(r)],
        entidadAliadoDe(r),
        contactoAliadoDe(r),
        emailAliadoDe(r),
        telefonoAliadoDe(r),
        vinculoAliadoDe(r),
        r.autorizacion_publicacion ? 'Sí' : 'No',
        String(d.linkedin_url ?? ''),
        String(d.foto_perfil_url ?? d.logo_url ?? ''),
        JSON.stringify(d),
      ];
    });
    const blob = new Blob(['\uFEFF' + [cab, ...filasCsv].map((f) => f.map(esc).join(';')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hatun-joven-aliados-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function traer(forzar = false) {
    estado.textContent = 'Cargando…';
    try {
      datos = forzar ? await pintarTodo(true) : await cargar();
      pintar();
    } catch (e) {
      console.error(e);
      estado.textContent = 'No se pudieron cargar los aliados. Revisa tu conexión o vuelve a entrar.';
    }
  }

  buscar.addEventListener('input', pintar);
  fCat?.addEventListener('change', pintar);
  fEst?.addEventListener('change', pintar);
  fVinc?.addEventListener('change', pintar);
  sec.querySelector('[data-recargar]')?.addEventListener('click', () => traer(true));
  sec.querySelector('[data-exportar]')?.addEventListener('click', exportar);
  traer();
}
