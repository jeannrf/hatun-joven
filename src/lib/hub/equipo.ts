// Gestión de usuarios y capas (/admin/equipo):
// Permite a Administradores y Super admins agregar usuarios (Marketing, Admin, Aliado, Inscrito)
// y alternar en línea entre «Habilitado» e «Inhabilitado» con auditoría automática en `historial`.
import {
  listarUsuarios,
  guardarUsuario,
  cambiarEstadoUsuario,
  borrarUsuario,
  obtenerSesionActual,
  ROL_LABELS,
  ADMIN_EMAIL,
  type RolUsuario,
  type UsuarioSistema,
} from '../admin';
import { pintarKpis } from './vivo';
import { confirmar, toast } from './ui';

const ROL_POR_LABEL: Record<string, RolUsuario> = {
  'Super admin': 'superadmin',
  Administrador: 'admin',
  Marketing: 'marketing',
  Aliado: 'aliado',
  Inscrito: 'inscrito',
};

const fecha = (d: Date | null) =>
  d ? d.toLocaleString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export async function montarEquipo() {
  const sec = document.querySelector<HTMLElement>('.hb-tabla[data-conectado="usuarios"]');
  if (!sec) return;

  const tbody = sec.querySelector('tbody')!;
  const est = sec.querySelector<HTMLElement>('[data-estado]')!;
  const buscar = sec.querySelector<HTMLInputElement>('[data-buscar]')!;
  const fCapa = sec.querySelector<HTMLSelectElement>('[data-filtro="Capa"]');
  const fEstado = sec.querySelector<HTMLSelectElement>('[data-filtro="Estado"]');
  const dlg = document.getElementById('cajon-miembros') as HTMLDialogElement | null;
  const form = dlg?.querySelector('form') ?? null;
  const formError = dlg?.querySelector<HTMLElement>('[data-form-error]') ?? null;

  let lista: UsuarioSistema[] = [];
  let editando: UsuarioSistema | null = null;

  function actualizarKpis() {
    pintarKpis({
      usrTotal: lista.length,
      usrAdmins: lista.filter((u) => u.rol === 'superadmin' || u.rol === 'admin').length,
      usrMarketing: lista.filter((u) => u.rol === 'marketing').length,
      usrAliados: lista.filter((u) => u.rol === 'aliado').length,
      usrInactivos: lista.filter((u) => !u.activo).length,
    });
  }

  function puedeGestionar(u: UsuarioSistema): boolean {
    const sesion = obtenerSesionActual();
    if (!sesion?.esAdmin) return false;
    if (u.correo === ADMIN_EMAIL) return false; // Superadmin inicial protegido
    if (sesion.esSuperAdmin) return true;
    return ['marketing', 'aliado', 'inscrito'].includes(u.rol);
  }

  function visibles(): UsuarioSistema[] {
    const q = buscar.value.trim().toLowerCase();
    const capa = fCapa?.value ?? '';
    const estado = fEstado?.value ?? '';
    return lista
      .filter((u) => !capa || ROL_LABELS[u.rol] === capa)
      .filter((u) => !estado || (u.activo ? 'Habilitado' : 'Inhabilitado') === estado)
      .filter(
        (u) =>
          !q ||
          [u.nombre, u.correo, ROL_LABELS[u.rol], u.categoriaAliado ?? ''].some((x) =>
            x.toLowerCase().includes(q),
          ),
      );
  }

  function pintar() {
    const vis = visibles();
    const sesion = obtenerSesionActual();
    tbody.replaceChildren();

    for (const u of vis) {
      const tr = document.createElement('tr');
      const editable = puedeGestionar(u);

      const tdNom = document.createElement('td');
      const strong = document.createElement('strong');
      strong.textContent = u.nombre;
      tdNom.append(strong);
      tr.append(tdNom);

      const tdMail = document.createElement('td');
      tdMail.textContent = u.correo;
      tr.append(tdMail);

      const tdRol = document.createElement('td');
      const tagRol = document.createElement('span');
      tagRol.className = `hb-ficha__tag hb-rol-tag hb-rol-tag--${u.rol}`;
      tagRol.textContent = ROL_LABELS[u.rol];
      tdRol.append(tagRol);
      tr.append(tdRol);

      const tdVinc = document.createElement('td');
      tdVinc.textContent = u.categoriaAliado
        ? `Aliado · ${u.categoriaAliado}`
        : u.rol === 'marketing'
          ? 'Área de Marketing'
          : u.rol === 'inscrito'
            ? 'Participante web'
            : 'Equipo organizador';
      tr.append(tdVinc);

      // Selector en línea Habilitado / Inhabilitado
      const tdEst = document.createElement('td');
      if (editable) {
        const sel = document.createElement('select');
        sel.className = `hb-estado-sel ${u.activo ? 'hb-estado-sel--aprobado' : 'hb-estado-sel--rechazado'}`;
        sel.setAttribute('aria-label', `Estado de ${u.nombre}`);
        sel.append(
          new Option('Habilitado', 'si', u.activo, u.activo),
          new Option('Inhabilitado', 'no', !u.activo, !u.activo),
        );
        sel.addEventListener('change', async () => {
          const nuevoActivo = sel.value === 'si';
          sel.disabled = true;
          try {
            await cambiarEstadoUsuario(u, nuevoActivo);
            u.activo = nuevoActivo;
            sel.className = `hb-estado-sel ${nuevoActivo ? 'hb-estado-sel--aprobado' : 'hb-estado-sel--rechazado'}`;
            actualizarKpis();
            toast(`Usuario ${u.nombre}: ${nuevoActivo ? 'Habilitado' : 'Inhabilitado'}.`);
            if (fEstado?.value) pintar();
          } catch (err) {
            console.error(err);
            sel.value = u.activo ? 'si' : 'no';
            toast('No se pudo cambiar el estado del usuario.', 'error');
          } finally {
            sel.disabled = false;
          }
        });
        tdEst.append(sel);
      } else {
        const badge = document.createElement('span');
        badge.className = 'hb-ficha__tag';
        badge.textContent = u.activo ? 'Habilitado (protegido)' : 'Inhabilitado';
        tdEst.append(badge);
      }
      tr.append(tdEst);

      const tdFec = document.createElement('td');
      tdFec.className = 'hb-t__nowrap';
      tdFec.textContent = fecha(u.actualizado);
      tr.append(tdFec);

      const tdAcc = document.createElement('td');
      tdAcc.className = 'hb-acc';
      if (editable) {
        const btnEd = document.createElement('button');
        btnEd.type = 'button';
        btnEd.className = 'hb-editar';
        btnEd.textContent = 'Editar';
        btnEd.addEventListener('click', () => abrirForm(u));
        tdAcc.append(btnEd);

        if (sesion?.esSuperAdmin) {
          const btnDel = document.createElement('button');
          btnDel.type = 'button';
          btnDel.className = 'hb-borrar';
          btnDel.textContent = 'Quitar';
          btnDel.addEventListener('click', () => eliminar(u));
          tdAcc.append(btnDel);
        }
      }
      tr.append(tdAcc);

      tbody.append(tr);
    }

    if (!vis.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 7;
      td.className = 'hb-vacio';
      td.textContent = lista.length ? 'Ningún usuario coincide con los filtros.' : 'No hay usuarios registrados.';
      tr.append(td);
      tbody.append(tr);
    }

    est.textContent =
      vis.length !== lista.length ? `Mostrando ${vis.length} de ${lista.length} usuarios.` : `${lista.length} usuarios en el sistema.`;
  }

  function abrirForm(u: UsuarioSistema | null) {
    if (!dlg || !form) return;
    editando = u;
    const sesion = obtenerSesionActual();
    dlg.querySelector('h2')!.textContent = u ? `Editar · ${u.nombre}` : 'Agregar usuario';

    const inNombre = form.querySelector<HTMLInputElement>('#f-miembros-nombre')!;
    const inCorreo = form.querySelector<HTMLInputElement>('#f-miembros-correo')!;
    const selRol = form.querySelector<HTMLSelectElement>('#f-miembros-rol')!;
    const selEst = form.querySelector<HTMLSelectElement>('#f-miembros-estado')!;

    // Filtrar opciones de rol según jerarquía (solo Super admin asigna Admin / Super admin)
    const rolesPermitidos = sesion?.esSuperAdmin
      ? ['Marketing', 'Administrador', 'Super admin', 'Aliado', 'Inscrito']
      : ['Marketing', 'Aliado', 'Inscrito'];
    selRol.replaceChildren(...rolesPermitidos.map((r) => new Option(r, r)));

    inNombre.value = u?.nombre ?? '';
    inCorreo.value = u?.correo ?? '';
    inCorreo.readOnly = Boolean(u);
    selRol.value = u ? ROL_LABELS[u.rol] : 'Marketing';
    selEst.value = u ? (u.activo ? 'Habilitado' : 'Inhabilitado') : 'Habilitado';
    if (formError) formError.textContent = '';

    if (!dlg.open) dlg.showModal();
  }

  async function eliminar(u: UsuarioSistema) {
    const ok = await confirmar({
      titulo: '¿Quitar cuenta del sistema?',
      texto: `Se eliminará el registro de acceso de «${u.nombre}» (${u.correo}). También puedes simplemente cambiarlo a «Inhabilitado».`,
      accion: 'Quitar',
    });
    if (!ok) return;
    try {
      await borrarUsuario(u);
      toast('Usuario eliminado.');
      await recargar();
    } catch (e) {
      console.error(e);
      toast('No se pudo eliminar el usuario.', 'error');
    }
  }

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!dlg || !form) return;
    const nombre = form.querySelector<HTMLInputElement>('#f-miembros-nombre')!.value.trim();
    const correo = form.querySelector<HTMLInputElement>('#f-miembros-correo')!.value.trim().toLowerCase();
    const rolLabel = form.querySelector<HTMLSelectElement>('#f-miembros-rol')!.value;
    const estLabel = form.querySelector<HTMLSelectElement>('#f-miembros-estado')!.value;

    if (!nombre || !correo || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) {
      if (formError) formError.textContent = 'Completa un nombre y correo electrónico válidos.';
      return;
    }

    const btn = form.querySelector<HTMLButtonElement>('[type=submit]')!;
    btn.disabled = true;
    btn.textContent = 'Guardando…';
    try {
      const previo = editando ?? lista.find((x) => x.correo === correo) ?? null;
      await guardarUsuario(previo, {
        correo,
        nombre,
        rol: ROL_POR_LABEL[rolLabel] ?? 'marketing',
        activo: estLabel === 'Habilitado',
      });
      dlg.close();
      toast(editando ? 'Permisos actualizados.' : 'Usuario agregado.');
      await recargar();
    } catch (err: any) {
      console.error(err);
      if (formError) formError.textContent = err?.message || 'No se pudo guardar el usuario.';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Guardar';
    }
  });

  function exportar() {
    const esc = (s: string) => `"${(s ?? '').replace(/"/g, '""')}"`;
    const cab = ['Nombre', 'Correo', 'Capa / Rol', 'Estado', 'Categoría Aliado', 'Actualizado'];
    const filas = visibles().map((u) => [
      u.nombre,
      u.correo,
      ROL_LABELS[u.rol],
      u.activo ? 'Habilitado' : 'Inhabilitado',
      u.categoriaAliado ?? '',
      fecha(u.actualizado),
    ]);
    const blob = new Blob(['\uFEFF' + [cab, ...filas].map((r) => r.map(esc).join(';')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hatun-joven-usuarios-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function recargar() {
    est.textContent = 'Cargando usuarios…';
    try {
      lista = await listarUsuarios();
      actualizarKpis();
      pintar();
    } catch (e) {
      console.error(e);
      est.textContent = 'No se pudieron cargar los usuarios.';
    }
  }

  document.querySelector('[data-abrir="cajon-miembros"]')?.addEventListener('click', () => abrirForm(null));
  buscar.addEventListener('input', pintar);
  fCapa?.addEventListener('change', pintar);
  fEstado?.addEventListener('change', pintar);
  sec.querySelector('[data-exportar]')?.addEventListener('click', exportar);
  await recargar();
}
