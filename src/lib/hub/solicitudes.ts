// Lógica de la Bandeja de Aprobaciones (/admin/solicitudes).
// Muestra comparación campo por campo (Antes → Después) y permite aprobar o rechazar con trazabilidad.
import { listarSolicitudesCambio, resolverSolicitudCambio, type SolicitudCambio } from '../admin';
import { confirmar, toast } from './ui';

const ETIQUETAS: Record<string, string> = {
  nombres: 'Nombres',
  apellidoPaterno: 'Apellido paterno',
  apellidoMaterno: 'Apellido materno',
  edad: 'Edad',
  colegio: 'Colegio / Institución',
  celular: 'Celular',
  nombre_contacto: 'Nombre de contacto',
  telefono: 'Teléfono',
  vinculo_jauja: 'Vínculo con Jauja',
  nombre_empresa: 'Empresa u organización',
  cargo: 'Cargo',
  rango_aporte: 'Rango de aporte',
  web_redes: 'Web / Redes',
  logo_url: 'Logotipo (URL)',
  nombre_medio: 'Nombre del medio',
  tipo_medio: 'Tipo de medio',
  alcance_estimado: 'Alcance estimado',
  propuesta_difusion: 'Propuesta de difusión',
  tipo_aporte: 'Tipo de aporte',
  descripcion_aporte: 'Descripción del aporte',
  nombre_institucion: 'Institución',
  area_facultad: 'Área / Facultad',
  tipo_respaldo: 'Tipo de respaldo',
  web_institucional: 'Web institucional',
  linkedin_url: 'LinkedIn',
  profesion_especialidad: 'Profesión / Especialidad',
  empresa_proyecto: 'Empresa / Proyecto',
  formato_participacion: 'Formato de participación',
  tema_charla: 'Tema de charla',
  foto_perfil_url: 'Foto de perfil (URL)',
};

function aplanarDatos(obj: Record<string, any>): Record<string, string> {
  const res: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj ?? {})) {
    if (k === 'detalles_categoria' && v && typeof v === 'object' && !Array.isArray(v)) {
      for (const [dk, dv] of Object.entries(v)) {
        res[dk] = Array.isArray(dv) ? dv.join(', ') : String(dv ?? '');
      }
    } else {
      res[k] = Array.isArray(v) ? v.join(', ') : String(v ?? '');
    }
  }
  return res;
}

const fecha = (d: Date | null) =>
  d ? d.toLocaleString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export async function montarSolicitudes() {
  const buscar = document.getElementById('sol-buscar') as HTMLInputElement;
  const fEstado = document.getElementById('sol-f-estado') as HTMLSelectElement;
  const fTipo = document.getElementById('sol-f-tipo') as HTMLSelectElement;
  const estadoTxt = document.getElementById('sol-estado')!;
  const contLista = document.getElementById('sol-lista')!;

  let solicitudes: SolicitudCambio[] = [];

  function actualizarKpis() {
    const pend = solicitudes.filter((s) => s.estado === 'pendiente');
    document.getElementById('sol-kpi-pend')!.textContent = String(pend.length);
    document.getElementById('sol-kpi-ins')!.textContent = String(pend.filter((s) => s.tipo === 'inscrito').length);
    document.getElementById('sol-kpi-ali')!.textContent = String(pend.filter((s) => s.tipo === 'aliado').length);
    document.getElementById('sol-kpi-res')!.textContent = String(solicitudes.length - pend.length);
  }

  function visibles(): SolicitudCambio[] {
    const q = buscar.value.trim().toLowerCase();
    const est = fEstado.value;
    const tipo = fTipo.value;
    return solicitudes
      .filter((s) => !est || s.estado === est)
      .filter((s) => !tipo || s.tipo === tipo)
      .filter(
        (s) =>
          !q ||
          [s.solicitanteNombre, s.solicitanteCorreo, s.resumen, s.categoria ?? ''].some((x) =>
            x.toLowerCase().includes(q),
          ),
      );
  }

  function pintar() {
    const vis = visibles();
    contLista.replaceChildren();

    if (!vis.length) {
      const p = document.createElement('p');
      p.className = 'hb-vacio hb-vacio--bloque';
      p.textContent =
        fEstado.value === 'pendiente'
          ? 'No hay solicitudes de cambio pendientes de aprobación.'
          : 'Ninguna solicitud coincide con los filtros seleccionados.';
      contLista.append(p);
      estadoTxt.textContent = `0 solicitudes mostradas (de ${solicitudes.length} en total).`;
      return;
    }

    for (const s of vis) {
      const card = document.createElement('article');
      card.className = `hb-sol-card hb-sol-card--${s.estado}`;

      const head = document.createElement('header');
      head.className = 'hb-sol-card__h';

      const info = document.createElement('div');
      const badges = document.createElement('div');
      badges.className = 'hb-sol-card__badges';

      const tagTipo = document.createElement('span');
      tagTipo.className = 'hb-ficha__tag';
      tagTipo.textContent = s.tipo === 'aliado' ? `Aliado · ${s.categoria || 'General'}` : 'Inscrito';
      badges.append(tagTipo);

      const tagEst = document.createElement('span');
      tagEst.className = `hb-ficha__tag hb-sol-est--${s.estado}`;
      tagEst.textContent =
        s.estado === 'pendiente' ? 'Pendiente de aprobación' : s.estado === 'aprobado' ? 'Aprobada' : 'Rechazada';
      badges.append(tagEst);

      const h3 = document.createElement('h3');
      h3.textContent = s.solicitanteNombre;
      const meta = document.createElement('p');
      meta.className = 'hb-sol-card__meta';
      meta.textContent = `${s.solicitanteCorreo} · Solicitado el ${fecha(s.creado)}`;

      info.append(badges, h3, meta);
      head.append(info);
      card.append(head);

      // Tabla comparativa Antes vs Después
      const antesFlat = aplanarDatos(s.datosActuales);
      const despFlat = aplanarDatos(s.datosPropuestos);
      const claves = [...new Set([...Object.keys(antesFlat), ...Object.keys(despFlat)])].filter(
        (k) => (antesFlat[k] ?? '') !== (despFlat[k] ?? ''),
      );

      const wrap = document.createElement('div');
      wrap.className = 'hb-tabla__wrap';
      const tbl = document.createElement('table');
      tbl.className = 'hb-t';
      const thead = document.createElement('thead');
      thead.innerHTML = '<tr><th>Campo</th><th>Valor actual</th><th>Nuevo valor solicitado</th></tr>';
      const tbody = document.createElement('tbody');

      for (const k of claves) {
        const tr = document.createElement('tr');
        const tdK = document.createElement('td');
        tdK.innerHTML = '';
        const strong = document.createElement('strong');
        strong.textContent = ETIQUETAS[k] ?? k;
        tdK.append(strong);

        const tdA = document.createElement('td');
        tdA.textContent = antesFlat[k] || '(vacío)';

        const tdD = document.createElement('td');
        const valD = despFlat[k] || '(vacío)';
        if ((k === 'logo_url' || k === 'foto_perfil_url') && /^https?:\/\//i.test(valD)) {
          const a = document.createElement('a');
          a.href = valD;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = 'Ver nuevo archivo subido ↗';
          tdD.append(a);
        } else {
          tdD.textContent = valD;
        }

        tr.append(tdK, tdA, tdD);
        tbody.append(tr);
      }

      if (!claves.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 3;
        td.textContent = s.resumen;
        tr.append(td);
        tbody.append(tr);
      }

      tbl.append(thead, tbody);
      wrap.append(tbl);
      card.append(wrap);

      if (s.estado === 'pendiente') {
        const pie = document.createElement('div');
        pie.className = 'hb-sol-card__pie';

        const inNota = document.createElement('input');
        inNota.type = 'text';
        inNota.className = 'hb-sol-nota';
        inNota.placeholder = 'Nota opcional para el usuario (ej. motivo si se rechaza)…';
        inNota.maxLength = 300;

        const btnRechazar = document.createElement('button');
        btnRechazar.type = 'button';
        btnRechazar.className = 'hb-btn hb-btn--s hb-btn--sm';
        btnRechazar.textContent = 'Rechazar';

        const btnAprobar = document.createElement('button');
        btnAprobar.type = 'button';
        btnAprobar.className = 'hb-btn hb-btn--p hb-btn--sm';
        btnAprobar.textContent = 'Aprobar y actualizar sistema';

        const procesar = async (decision: 'aprobado' | 'rechazado') => {
          if (decision === 'rechazado') {
            const ok = await confirmar({
              titulo: '¿Rechazar solicitud de cambio?',
              texto: `No se modificarán los datos actuales de «${s.solicitanteNombre}».`,
              accion: 'Rechazar solicitud',
            });
            if (!ok) return;
          }
          btnAprobar.disabled = true;
          btnRechazar.disabled = true;
          try {
            await resolverSolicitudCambio(s, decision, inNota.value);
            toast(
              decision === 'aprobado'
                ? 'Cambio aprobado y actualizado en la base de datos.'
                : 'Solicitud marcada como rechazada.',
            );
            window.dispatchEvent(new CustomEvent('hb:refrescar-alertas'));
            await cargarDatos();
          } catch (e) {
            console.error(e);
            toast('No se pudo procesar la solicitud.', 'error');
            btnAprobar.disabled = false;
            btnRechazar.disabled = false;
          }
        };

        btnAprobar.addEventListener('click', () => procesar('aprobado'));
        btnRechazar.addEventListener('click', () => procesar('rechazado'));

        pie.append(inNota, btnRechazar, btnAprobar);
        card.append(pie);
      } else {
        const resInfo = document.createElement('p');
        resInfo.className = 'hb-sol-card__meta';
        resInfo.textContent = `Resuelta el ${fecha(s.resuelto)} por ${s.resueltoPor || 'Admin'}${s.comentarioAdmin ? ` · Nota: ${s.comentarioAdmin}` : ''}`;
        card.append(resInfo);
      }

      contLista.append(card);
    }

    estadoTxt.textContent = `Mostrando ${vis.length} de ${solicitudes.length} solicitudes.`;
  }

  async function cargarDatos() {
    estadoTxt.textContent = 'Cargando solicitudes…';
    try {
      solicitudes = await listarSolicitudesCambio();
      actualizarKpis();
      pintar();
    } catch (e) {
      console.error(e);
      estadoTxt.textContent = 'No se pudieron cargar las solicitudes.';
    }
  }

  buscar.addEventListener('input', pintar);
  fEstado.addEventListener('change', pintar);
  fTipo.addEventListener('change', pintar);
  document.getElementById('sol-recargar')?.addEventListener('click', cargarDatos);
  await cargarDatos();
}
