// Data Room completo del Event Hub: Organizaciones, Sponsors, Finanzas (Ingresos y Gastos) y Dashboard general.
// - Administración: control total de creación, edición y borrado/anulación con trazabilidad en `historial`.
// - Marketing: acceso de lectura a todos los datos e indicadores del evento (sin editar ni borrar).
import {
  listarOrganizaciones,
  guardarOrganizacion,
  borrarOrganizacion,
  listarSponsors,
  guardarSponsor,
  borrarSponsor,
  listarIngresos,
  guardarIngreso,
  listarGastos,
  guardarGasto,
  listarPonentes,
  listar,
  obtenerSesionActual,
  type Organizacion,
  type OrganizacionDatos,
  type Sponsor,
  type SponsorDatos,
  type Ingreso,
  type IngresoDatos,
  type Gasto,
  type GastoDatos,
} from '../admin';
import { tiposOrg, categoriasIngreso, categoriasGasto } from '../../content/hub';
import { pintarBarras } from './vivo';
import { confirmar, toast, verDetalles } from './ui';

const soles = (n: number) =>
  n.toLocaleString('es-PE', { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 });

function pintarKpiTexto(mapa: Record<string, string>) {
  document.querySelectorAll<HTMLElement>('[data-kpi]').forEach((el) => {
    const v = mapa[el.dataset.kpi!];
    if (v != null) el.textContent = v;
  });
}

function pintarComparacion(ul: HTMLElement, filas: { label: string; a: number; b: number }[]) {
  const max = Math.max(1, ...filas.flatMap((f) => [f.a, f.b]));
  ul.replaceChildren(
    ...filas.map((f) => {
      const li = document.createElement('li');
      const l = document.createElement('span');
      l.className = 'hb-barras__l';
      l.textContent = f.label;
      l.title = f.label;

      const par = document.createElement('span');
      par.className = 'hb-barras__par';
      const ta = document.createElement('span');
      ta.className = 'hb-barras__t hb-barras__t--a';
      const fa = document.createElement('span');
      fa.className = 'hb-barras__f';
      fa.style.setProperty('--v', String(f.a / max));
      ta.append(fa);

      const tb = document.createElement('span');
      tb.className = 'hb-barras__t';
      const fb = document.createElement('span');
      fb.className = 'hb-barras__f';
      fb.style.setProperty('--v', String(f.b / max));
      tb.append(fb);
      par.append(ta, tb);

      const n = document.createElement('span');
      n.className = 'hb-barras__n';
      n.textContent = soles(f.b);
      n.title = `${soles(f.a)} vs ${soles(f.b)}`;

      li.append(l, par, n);
      return li;
    }),
  );
}

function exportarCsv(nombre: string, cab: string[], filas: string[][]) {
  const esc = (s: string) => `"${(s ?? '').replace(/"/g, '""')}"`;
  const contenido = [cab, ...filas].map((r) => r.map(esc).join(';')).join('\r\n');
  const blob = new Blob(['\uFEFF' + contenido], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${nombre}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function montarDataRoom() {
  let orgs: Organizacion[] = [];
  let sponsors: Sponsor[] = [];
  let ingresos: Ingreso[] = [];
  let gastos: Gasto[] = [];
  let nombresPonentesOrg = new Set<string>();
  let postulacionesSponsor: { id: string; label: string }[] = [];

  const recargarCallbacks: (() => void)[] = [];

  function recibidoDeSponsor(sp: Sponsor): number {
    return ingresos
      .filter(
        (i) =>
          i.estado === 'Recibido' &&
          (i.sponsorId === sp.id ||
            (i.sponsor && i.sponsor.toLowerCase() === sp.organizacion.toLowerCase())),
      )
      .reduce((acc, i) => acc + i.monto, 0);
  }

  function recalcularIndicadores() {
    const ingRecibidos = ingresos.filter((i) => i.estado === 'Recibido');
    const ingComprometidos = ingresos.filter((i) => i.estado === 'Comprometido');
    const gasActivos = gastos.filter((g) => g.estado !== 'Anulado');
    const gasPagados = gastos.filter((g) => g.estado === 'Pagado');
    const gasPendientes = gastos.filter((g) => g.estado === 'Pendiente de pago');

    const totalRecibido = ingRecibidos.reduce((s, i) => s + i.monto, 0);
    const totalPorCobrar = ingComprometidos.reduce((s, i) => s + i.monto, 0);
    const totalGastado = gasPagados.reduce((s, g) => s + g.pagado, 0);
    const totalPorPagar = gasPendientes.reduce((s, g) => s + Math.max(0, g.presupuestado - g.pagado), 0);
    const totalPresupuesto = gasActivos.reduce((s, g) => s + g.presupuestado, 0);
    const saldo = totalRecibido - totalGastado;

    const spActivos = sponsors.filter((s) => s.estado !== 'Descartado');
    const spRecaudadoTotal = sponsors.reduce((s, sp) => s + recibidoDeSponsor(sp), 0);
    const spComprometidoTotal = spActivos.reduce((s, sp) => s + sp.comprometido, 0);
    const spPorCobrar = Math.max(0, spComprometidoTotal - spRecaudadoTotal);
    const spEspecieTotal = spActivos.reduce((s, sp) => s + sp.valorEspecie, 0);
    const spConfirmados = sponsors.filter((s) => s.estado === 'Confirmado' || s.estado === 'Pagado').length;

    const orgNamesSponsor = new Set(spActivos.map((s) => s.organizacion.trim().toLowerCase()));

    pintarKpiTexto({
      finSaldo: `S/ ${soles(saldo)}`,
      finRecibido: `S/ ${soles(totalRecibido)}`,
      finPorCobrar: `S/ ${soles(totalPorCobrar + spPorCobrar)}`,
      finGastado: `S/ ${soles(totalGastado)}`,
      finPorPagar: `S/ ${soles(totalPorPagar)}`,
      finPresupuesto: `S/ ${soles(totalPresupuesto)}`,
      spRecaudado: `S/ ${soles(spRecaudadoTotal)}`,
      spPorCobrar: `S/ ${soles(spPorCobrar)}`,
      spEspecie: `S/ ${soles(spEspecieTotal)}`,
      spConfirmados: String(spConfirmados),
      orgTotal: String(orgs.length),
      orgConPonentes: String(orgs.filter((o) => nombresPonentesOrg.has(o.nombre.trim().toLowerCase())).length),
      orgSponsors: String(orgs.filter((o) => orgNamesSponsor.has(o.nombre.trim().toLowerCase())).length),
    });

    // Barras simples
    const barrasData: Record<string, [string, number][]> = {
      finResumen: [
        ['Presupuesto', Math.round(totalPresupuesto)],
        ['Recibido', Math.round(totalRecibido)],
        ['Por cobrar', Math.round(totalPorCobrar + spPorCobrar)],
        ['Gastado', Math.round(totalGastado)],
      ],
      spPorSponsor: sponsors
        .map((sp) => [sp.organizacion, Math.round(recibidoDeSponsor(sp))] as [string, number])
        .filter((p) => p[1] > 0)
        .sort((a, b) => b[1] - a[1]),
      orgPorTipo: tiposOrg.map((t) => [t, orgs.filter((o) => o.tipo === t).length]),
      finIngresosFuente: categoriasIngreso.map((cat) => [
        cat,
        Math.round(ingRecibidos.filter((i) => i.categoria === cat).reduce((s, i) => s + i.monto, 0)),
      ]),
    };

    document.querySelectorAll<HTMLElement>('ul[data-vivo]').forEach((ul) => {
      const clave = ul.dataset.vivo!;
      if (clave in barrasData) pintarBarras(ul, barrasData[clave]);
    });

    // Barras de comparación doble
    document.querySelectorAll<HTMLElement>('ul[data-vivo-comp]').forEach((ul) => {
      const clave = ul.dataset.vivoComp!;
      if (clave === 'finGastosComp') {
        pintarComparacion(
          ul,
          categoriasGasto.map((cat) => ({
            label: cat,
            a: Math.round(gasActivos.filter((g) => g.categoria === cat).reduce((s, g) => s + g.presupuestado, 0)),
            b: Math.round(gasPagados.filter((g) => g.categoria === cat).reduce((s, g) => s + g.pagado, 0)),
          })),
        );
      } else if (clave === 'spComparacion') {
        pintarComparacion(ul, [
          { label: 'Monetario', a: Math.round(spComprometidoTotal), b: Math.round(spRecaudadoTotal) },
          { label: 'En especie', a: Math.round(spEspecieTotal), b: Math.round(spEspecieTotal) },
        ]);
      }
    });
  }

  async function traerDatos() {
    try {
      const [o, sp, ing, gas, pon, ali] = await Promise.all([
        listarOrganizaciones(),
        listarSponsors(),
        listarIngresos(),
        listarGastos(),
        listarPonentes().catch(() => []),
        listar('aliados').catch(() => []),
      ]);
      orgs = o;
      sponsors = sp;
      ingresos = ing;
      gastos = gas;
      nombresPonentesOrg = new Set(pon.map((p) => (p.organizacion || '').trim().toLowerCase()).filter(Boolean));
      postulacionesSponsor = ali
        .filter((a) => ['Sponsor Financiero', 'Partner in Kind'].includes(String(a.categoria ?? '')))
        .map((a) => {
          const det = (a.detalles_categoria as Record<string, any>) ?? {};
          const nom = String(det.nombre_empresa || a.nombre_contacto || a.id);
          return { id: a.id, label: `${nom} (${a.categoria})` };
        });

      recalcularIndicadores();
      recargarCallbacks.forEach((fn) => fn());
    } catch (e) {
      console.error('Error cargando Data Room:', e);
    }
  }

  // ---------- 1. Tabla de Organizaciones ----------
  const secOrg = document.querySelector<HTMLElement>('.hb-tabla[data-conectado="organizaciones"]');
  if (secOrg) {
    const tbody = secOrg.querySelector('tbody')!;
    const buscar = secOrg.querySelector<HTMLInputElement>('[data-buscar]')!;
    const fTipo = secOrg.querySelector<HTMLSelectElement>('[data-filtro="Tipo"]');
    const est = secOrg.querySelector<HTMLElement>('[data-estado]')!;
    const dlg = document.getElementById('cajon-organizaciones') as HTMLDialogElement | null;
    const form = dlg?.querySelector('form') ?? null;
    let editando: Organizacion | null = null;

    const visibles = () => {
      const q = buscar.value.trim().toLowerCase();
      const t = fTipo?.value ?? '';
      return orgs
        .filter((o) => !t || o.tipo === t)
        .filter((o) => !q || [o.nombre, o.sector, o.contacto, o.descripcion].some((x) => (x ?? '').toLowerCase().includes(q)));
    };

    const pintarOrg = () => {
      const vis = visibles();
      const esAdmin = Boolean(obtenerSesionActual()?.esAdmin);
      tbody.replaceChildren();
      for (const o of vis) {
        const tr = document.createElement('tr');
        const td = (txt: string) => { const c = document.createElement('td'); c.textContent = txt || '—'; tr.append(c); return c; };
        const cNom = td(''); cNom.textContent = ''; const st = document.createElement('strong'); st.textContent = o.nombre; cNom.append(st);
        td(o.tipo);
        td(o.sector);
        td(o.contacto);

        const cWeb = document.createElement('td');
        if (o.web && /^https?:\/\//i.test(o.web)) {
          const a = document.createElement('a'); a.href = o.web; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Sitio ↗'; cWeb.append(a);
        } else cWeb.textContent = '—';
        tr.append(cWeb);

        const esSp = sponsors.some((s) => s.organizacion.toLowerCase() === o.nombre.toLowerCase());
        const tienePon = nombresPonentesOrg.has(o.nombre.toLowerCase());
        td([esSp ? 'Sponsor' : '', tienePon ? 'Con ponente' : ''].filter(Boolean).join(' · ') || 'Aliada');

        const acc = document.createElement('td'); acc.className = 'hb-acc';
        const btnVer = document.createElement('button'); btnVer.type = 'button'; btnVer.className = 'hb-editar'; btnVer.textContent = 'Ver';
        btnVer.addEventListener('click', () =>
          verDetalles({
            titulo: o.nombre,
            subtitulo: o.tipo,
            campos: [
              { label: 'Sector', valor: o.sector },
              { label: 'Contacto', valor: o.contacto },
              { label: 'Web', valor: o.web, tipo: 'url' },
              { label: 'Logo', valor: o.logo, tipo: 'url' },
              { label: 'Descripción', valor: o.descripcion, tipo: 'largo' },
              { label: 'Notas internas', valor: o.notas, tipo: 'largo' },
            ],
          }),
        );
        acc.append(btnVer);
        if (esAdmin) {
          const btnEd = document.createElement('button'); btnEd.type = 'button'; btnEd.className = 'hb-editar'; btnEd.textContent = 'Editar';
          btnEd.addEventListener('click', () => abrirOrg(o));
          const btnDel = document.createElement('button'); btnDel.type = 'button'; btnDel.className = 'hb-borrar'; btnDel.textContent = 'Borrar';
          btnDel.addEventListener('click', async () => {
            if (!(await confirmar({ titulo: '¿Borrar organización?', texto: `Se eliminará «${o.nombre}».`, accion: 'Borrar' }))) return;
            await borrarOrganizacion(o);
            toast('Organización eliminada.');
            await traerDatos();
          });
          acc.append(btnEd, btnDel);
        }
        tr.append(acc);
        tbody.append(tr);
      }
      if (!vis.length) {
        const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 7; td.className = 'hb-vacio';
        td.textContent = orgs.length ? 'Ninguna organización coincide.' : 'Todavía no hay organizaciones registradas.';
        tr.append(td); tbody.append(tr);
      }
      est.textContent = `${vis.length} organización${vis.length === 1 ? '' : 'es'}.`;
    };

    const abrirOrg = (o: Organizacion | null) => {
      if (!dlg || !form) return;
      editando = o;
      dlg.querySelector('h2')!.textContent = o ? o.nombre : 'Nueva organización';
      for (const k of ['nombre', 'tipo', 'sector', 'web', 'logo', 'contacto', 'descripcion', 'notas'] as const) {
        const el = form.querySelector<HTMLInputElement>(`#f-organizaciones-${k}`);
        if (el) el.value = o?.[k] ?? '';
      }
      dlg.showModal();
    };

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = (k: string) => form.querySelector<HTMLInputElement>(`#f-organizaciones-${k}`)?.value.trim() ?? '';
      const datos: OrganizacionDatos = {
        nombre: v('nombre'),
        tipo: v('tipo'),
        sector: v('sector'),
        web: v('web'),
        logo: v('logo'),
        contacto: v('contacto'),
        descripcion: v('descripcion'),
        notas: v('notas'),
      };
      if (!datos.nombre || !datos.tipo) {
        toast('Completa el nombre y tipo de organización.', 'error');
        return;
      }
      const btn = form.querySelector<HTMLButtonElement>('[type=submit]')!;
      btn.disabled = true;
      try {
        await guardarOrganizacion(editando, datos);
        dlg!.close();
        toast(editando ? 'Organización actualizada.' : 'Organización agregada.');
        await traerDatos();
      } catch (err) {
        console.error(err);
        toast('No se pudo guardar la organización.', 'error');
      } finally {
        btn.disabled = false;
      }
    });

    document.querySelector('[data-abrir="cajon-organizaciones"]')?.addEventListener('click', () => abrirOrg(null));
    buscar.addEventListener('input', pintarOrg);
    fTipo?.addEventListener('change', pintarOrg);
    secOrg.querySelector('[data-exportar]')?.addEventListener('click', () =>
      exportarCsv(
        'hatun-joven-organizaciones',
        ['Nombre', 'Tipo', 'Sector', 'Contacto', 'Web', 'Descripción'],
        visibles().map((o) => [o.nombre, o.tipo, o.sector, o.contacto, o.web, o.descripcion]),
      ),
    );
    recargarCallbacks.push(pintarOrg);
  }

  // ---------- 2. Tabla de Sponsors ----------
  const secSp = document.querySelector<HTMLElement>('.hb-tabla[data-conectado="sponsors"]');
  if (secSp) {
    const tbody = secSp.querySelector('tbody')!;
    const buscar = secSp.querySelector<HTMLInputElement>('[data-buscar]')!;
    const fEst = secSp.querySelector<HTMLSelectElement>('[data-filtro="Estado"]');
    const fAp = secSp.querySelector<HTMLSelectElement>('[data-filtro="Aporte"]');
    const est = secSp.querySelector<HTMLElement>('[data-estado]')!;
    const dlg = document.getElementById('cajon-sponsors') as HTMLDialogElement | null;
    const form = dlg?.querySelector('form') ?? null;
    let editando: Sponsor | null = null;

    const visibles = () => {
      const q = buscar.value.trim().toLowerCase();
      return sponsors
        .filter((s) => !fEst?.value || s.estado === fEst.value)
        .filter((s) => !fAp?.value || s.colaboracion === fAp.value)
        .filter((s) => !q || [s.organizacion, s.contacto, s.correo, s.especie].some((x) => x.toLowerCase().includes(q)));
    };

    const pintarSp = () => {
      const vis = visibles();
      const esAdmin = Boolean(obtenerSesionActual()?.esAdmin);
      tbody.replaceChildren();
      for (const s of vis) {
        const tr = document.createElement('tr');
        const rec = recibidoDeSponsor(s);
        const td = (txt: string) => { const c = document.createElement('td'); c.textContent = txt || '—'; tr.append(c); return c; };
        const cOrg = td(''); cOrg.textContent = ''; const st = document.createElement('strong'); st.textContent = s.organizacion; cOrg.append(st);
        td([s.contacto, s.telefono].filter(Boolean).join(' · '));
        td(s.colaboracion || 'Monetario');
        td(`S/ ${soles(s.comprometido)}`);
        td(`S/ ${soles(rec)}`);
        td(s.valorEspecie ? `S/ ${soles(s.valorEspecie)}` : s.especie || '—');
        td(s.estado);

        const acc = document.createElement('td'); acc.className = 'hb-acc';
        const btnVer = document.createElement('button'); btnVer.type = 'button'; btnVer.className = 'hb-editar'; btnVer.textContent = 'Ver';
        btnVer.addEventListener('click', () =>
          verDetalles({
            titulo: s.organizacion,
            subtitulo: `${s.estado} · ${s.colaboracion}`,
            campos: [
              { label: 'Contacto', valor: s.contacto },
              { label: 'Correo', valor: s.correo, tipo: 'mail' },
              { label: 'Teléfono', valor: s.telefono, tipo: 'wsp' },
              { label: 'Comprometido', valor: `S/ ${soles(s.comprometido)}` },
              { label: 'Recibido en Finanzas', valor: `S/ ${soles(rec)}` },
              { label: 'Valor en especie', valor: `S/ ${soles(s.valorEspecie)}` },
              { label: 'Detalle en especie', valor: s.especie, tipo: 'largo' },
              { label: 'Propuesta / Acuerdo', valor: s.propuesta, tipo: 'url' },
              { label: 'Notas internas', valor: s.notas, tipo: 'largo' },
            ],
          }),
        );
        acc.append(btnVer);
        if (esAdmin) {
          const btnEd = document.createElement('button'); btnEd.type = 'button'; btnEd.className = 'hb-editar'; btnEd.textContent = 'Editar';
          btnEd.addEventListener('click', () => abrirSp(s));
          const btnDel = document.createElement('button'); btnDel.type = 'button'; btnDel.className = 'hb-borrar'; btnDel.textContent = 'Borrar';
          btnDel.addEventListener('click', async () => {
            if (!(await confirmar({ titulo: '¿Borrar sponsor?', texto: `Se eliminará «${s.organizacion}».`, accion: 'Borrar' }))) return;
            await borrarSponsor(s);
            toast('Sponsor eliminado.');
            await traerDatos();
          });
          acc.append(btnEd, btnDel);
        }
        tr.append(acc);
        tbody.append(tr);
      }
      if (!vis.length) {
        const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 8; td.className = 'hb-vacio';
        td.textContent = sponsors.length ? 'Ningún sponsor coincide.' : 'Todavía no hay sponsors registrados.';
        tr.append(td); tbody.append(tr);
      }
      est.textContent = `${vis.length} sponsor${vis.length === 1 ? '' : 's'}.`;
    };

    const abrirSp = (s: Sponsor | null) => {
      if (!dlg || !form) return;
      editando = s;
      dlg.querySelector('h2')!.textContent = s ? s.organizacion : 'Nuevo sponsor';
      const selPost = form.querySelector<HTMLSelectElement>('#f-sponsors-postulacion');
      if (selPost) {
        selPost.replaceChildren(
          new Option('Ninguna', ''),
          ...postulacionesSponsor.map((p) => new Option(p.label, p.id)),
        );
      }
      const val = (k: string, v: string | number) => {
        const el = form.querySelector<HTMLInputElement>(`#f-sponsors-${k}`);
        if (el) el.value = String(v ?? '');
      };
      val('organizacion', s?.organizacion ?? '');
      val('postulacion', s?.postulacion ?? '');
      val('contacto', s?.contacto ?? '');
      val('correo', s?.correo ?? '');
      val('telefono', s?.telefono ?? '');
      val('estado', s?.estado ?? 'En conversación');
      val('colaboracion', s?.colaboracion ?? 'Monetario');
      val('comprometido', s?.comprometido ?? 0);
      val('valorEspecie', s?.valorEspecie ?? 0);
      val('especie', s?.especie ?? '');
      val('propuesta', s?.propuesta ?? '');
      val('notas', s?.notas ?? '');
      dlg.showModal();
    };

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = (k: string) => form.querySelector<HTMLInputElement>(`#f-sponsors-${k}`)?.value.trim() ?? '';
      const datos: SponsorDatos = {
        organizacionId: '',
        organizacion: v('organizacion'),
        postulacion: v('postulacion'),
        contacto: v('contacto'),
        correo: v('correo'),
        telefono: v('telefono'),
        estado: v('estado') || 'En conversación',
        colaboracion: v('colaboracion') || 'Monetario',
        comprometido: Number(v('comprometido') || 0),
        valorEspecie: Number(v('valorEspecie') || 0),
        especie: v('especie'),
        propuesta: v('propuesta'),
        notas: v('notas'),
      };
      if (!datos.organizacion) {
        toast('Escribe el nombre de la organización o sponsor.', 'error');
        return;
      }
      const btn = form.querySelector<HTMLButtonElement>('[type=submit]')!;
      btn.disabled = true;
      try {
        await guardarSponsor(editando, datos);
        dlg!.close();
        toast(editando ? 'Sponsor actualizado.' : 'Sponsor registrado.');
        await traerDatos();
      } catch (err) {
        console.error(err);
        toast('No se pudo guardar el sponsor.', 'error');
      } finally {
        btn.disabled = false;
      }
    });

    document.querySelector('[data-abrir="cajon-sponsors"]')?.addEventListener('click', () => abrirSp(null));
    buscar.addEventListener('input', pintarSp);
    fEst?.addEventListener('change', pintarSp);
    fAp?.addEventListener('change', pintarSp);
    secSp.querySelector('[data-exportar]')?.addEventListener('click', () =>
      exportarCsv(
        'hatun-joven-sponsors',
        ['Organización', 'Contacto', 'Correo', 'Teléfono', 'Aporte', 'Comprometido', 'Recibido', 'Valor Especie', 'Estado'],
        visibles().map((s) => [
          s.organizacion,
          s.contacto,
          s.correo,
          s.telefono,
          s.colaboracion,
          String(s.comprometido),
          String(recibidoDeSponsor(s)),
          String(s.valorEspecie),
          s.estado,
        ]),
      ),
    );
    recargarCallbacks.push(pintarSp);
  }

  // ---------- 3. Tablas de Finanzas: Ingresos y Gastos ----------
  const secIng = document.querySelector<HTMLElement>('.hb-tabla[data-conectado="ingresos"]');
  if (secIng) {
    const tbody = secIng.querySelector('tbody')!;
    const buscar = secIng.querySelector<HTMLInputElement>('[data-buscar]')!;
    const fCat = secIng.querySelector<HTMLSelectElement>('[data-filtro="Categoría"]');
    const fEst = secIng.querySelector<HTMLSelectElement>('[data-filtro="Estado"]');
    const est = secIng.querySelector<HTMLElement>('[data-estado]')!;
    const dlg = document.getElementById('cajon-ingresos') as HTMLDialogElement | null;
    const form = dlg?.querySelector('form') ?? null;
    let editando: Ingreso | null = null;

    const visibles = () => {
      const q = buscar.value.trim().toLowerCase();
      return ingresos
        .filter((i) => !fCat?.value || i.categoria === fCat.value)
        .filter((i) => !fEst?.value || i.estado === fEst.value)
        .filter((i) => !q || [i.concepto, i.sponsor, i.categoria, i.medio].some((x) => x.toLowerCase().includes(q)));
    };

    const pintarIng = () => {
      const vis = visibles();
      const esAdmin = Boolean(obtenerSesionActual()?.esAdmin);
      tbody.replaceChildren();
      for (const i of vis) {
        const tr = document.createElement('tr');
        const td = (txt: string) => { const c = document.createElement('td'); c.textContent = txt || '—'; tr.append(c); return c; };
        td(i.fecha);
        const cCon = td(''); cCon.textContent = ''; const st = document.createElement('strong'); st.textContent = i.concepto; cCon.append(st);
        td(i.sponsor);
        td(i.categoria);
        td(`S/ ${soles(i.monto)}`);
        td(i.estado);
        td(i.medio);
        const cComp = document.createElement('td');
        if (i.enlace && /^https?:\/\//i.test(i.enlace)) {
          const a = document.createElement('a'); a.href = i.enlace; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Ver ↗'; cComp.append(a);
        } else cComp.textContent = '—';
        tr.append(cComp);

        const acc = document.createElement('td'); acc.className = 'hb-acc';
        if (esAdmin) {
          const btnEd = document.createElement('button'); btnEd.type = 'button'; btnEd.className = 'hb-editar'; btnEd.textContent = 'Editar';
          btnEd.addEventListener('click', () => abrirIng(i));
          acc.append(btnEd);
        }
        tr.append(acc);
        tbody.append(tr);
      }
      if (!vis.length) {
        const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 9; td.className = 'hb-vacio';
        td.textContent = ingresos.length ? 'Ningún ingreso coincide.' : 'Todavía no hay ingresos registrados.';
        tr.append(td); tbody.append(tr);
      }
      est.textContent = `${vis.length} movimiento${vis.length === 1 ? '' : 's'} de ingreso.`;
    };

    const abrirIng = (i: Ingreso | null) => {
      if (!dlg || !form) return;
      editando = i;
      dlg.querySelector('h2')!.textContent = i ? 'Editar ingreso' : 'Registrar ingreso';
      const selSp = form.querySelector<HTMLSelectElement>('#f-ingresos-sponsor');
      if (selSp) {
        selSp.replaceChildren(
          new Option('Ninguno / Directo', ''),
          ...sponsors.map((s) => new Option(s.organizacion, s.organizacion)),
        );
      }
      const val = (k: string, v: string | number) => {
        const el = form.querySelector<HTMLInputElement>(`#f-ingresos-${k}`);
        if (el) el.value = String(v ?? '');
      };
      val('concepto', i?.concepto ?? '');
      val('categoria', i?.categoria ?? 'Sponsors');
      val('sponsor', i?.sponsor ?? '');
      val('monto', i?.monto ?? '');
      val('fecha', i?.fecha ?? new Date().toISOString().slice(0, 10));
      val('estado', i?.estado ?? 'Recibido');
      val('medio', i?.medio ?? 'Transferencia');
      val('enlace', i?.enlace ?? '');
      val('notas', i?.notas ?? '');
      dlg.showModal();
    };

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = (k: string) => form.querySelector<HTMLInputElement>(`#f-ingresos-${k}`)?.value.trim() ?? '';
      const spNom = v('sponsor');
      const spObj = sponsors.find((s) => s.organizacion === spNom);
      const datos: IngresoDatos = {
        concepto: v('concepto'),
        categoria: v('categoria'),
        sponsorId: spObj?.id ?? '',
        sponsor: spNom,
        monto: Number(v('monto') || 0),
        fecha: v('fecha'),
        estado: v('estado') || 'Recibido',
        medio: v('medio'),
        enlace: v('enlace'),
        notas: v('notas'),
      };
      if (!datos.concepto || !datos.categoria || !datos.fecha) {
        toast('Completa concepto, categoría y fecha.', 'error');
        return;
      }
      const btn = form.querySelector<HTMLButtonElement>('[type=submit]')!;
      btn.disabled = true;
      try {
        await guardarIngreso(editando, datos);
        dlg!.close();
        toast(editando ? 'Ingreso actualizado.' : 'Ingreso registrado.');
        await traerDatos();
      } catch (err) {
        console.error(err);
        toast('No se pudo guardar el ingreso.', 'error');
      } finally {
        btn.disabled = false;
      }
    });

    document.querySelector('[data-abrir="cajon-ingresos"]')?.addEventListener('click', () => abrirIng(null));
    buscar.addEventListener('input', pintarIng);
    fCat?.addEventListener('change', pintarIng);
    fEst?.addEventListener('change', pintarIng);
    secIng.querySelector('[data-exportar]')?.addEventListener('click', () =>
      exportarCsv(
        'hatun-joven-ingresos',
        ['Fecha', 'Concepto', 'Sponsor', 'Categoría', 'Monto', 'Estado', 'Medio', 'Comprobante'],
        visibles().map((i) => [i.fecha, i.concepto, i.sponsor, i.categoria, String(i.monto), i.estado, i.medio, i.enlace]),
      ),
    );
    recargarCallbacks.push(pintarIng);
  }

  const secGas = document.querySelector<HTMLElement>('.hb-tabla[data-conectado="gastos"]');
  if (secGas) {
    const tbody = secGas.querySelector('tbody')!;
    const buscar = secGas.querySelector<HTMLInputElement>('[data-buscar]')!;
    const fCat = secGas.querySelector<HTMLSelectElement>('[data-filtro="Categoría"]');
    const fEst = secGas.querySelector<HTMLSelectElement>('[data-filtro="Estado"]');
    const est = secGas.querySelector<HTMLElement>('[data-estado]')!;
    const dlg = document.getElementById('cajon-gastos') as HTMLDialogElement | null;
    const form = dlg?.querySelector('form') ?? null;
    let editando: Gasto | null = null;

    const visibles = () => {
      const q = buscar.value.trim().toLowerCase();
      return gastos
        .filter((g) => !fCat?.value || g.categoria === fCat.value)
        .filter((g) => !fEst?.value || g.estado === fEst.value)
        .filter((g) => !q || [g.concepto, g.proveedor, g.categoria].some((x) => x.toLowerCase().includes(q)));
    };

    const pintarGas = () => {
      const vis = visibles();
      const esAdmin = Boolean(obtenerSesionActual()?.esAdmin);
      tbody.replaceChildren();
      for (const g of vis) {
        const tr = document.createElement('tr');
        const td = (txt: string) => { const c = document.createElement('td'); c.textContent = txt || '—'; tr.append(c); return c; };
        td(g.fecha);
        const cCon = td(''); cCon.textContent = ''; const st = document.createElement('strong'); st.textContent = g.concepto; cCon.append(st);
        td(g.categoria);
        td(`S/ ${soles(g.presupuestado)}`);
        td(`S/ ${soles(g.pagado)}`);
        td(g.proveedor);
        td(g.estado);
        const cComp = document.createElement('td');
        if (g.enlace && /^https?:\/\//i.test(g.enlace)) {
          const a = document.createElement('a'); a.href = g.enlace; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Ver ↗'; cComp.append(a);
        } else cComp.textContent = '—';
        tr.append(cComp);

        const acc = document.createElement('td'); acc.className = 'hb-acc';
        if (esAdmin) {
          const btnEd = document.createElement('button'); btnEd.type = 'button'; btnEd.className = 'hb-editar'; btnEd.textContent = 'Editar';
          btnEd.addEventListener('click', () => abrirGas(g));
          acc.append(btnEd);
        }
        tr.append(acc);
        tbody.append(tr);
      }
      if (!vis.length) {
        const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 9; td.className = 'hb-vacio';
        td.textContent = gastos.length ? 'Ningún gasto coincide.' : 'Todavía no hay gastos registrados.';
        tr.append(td); tbody.append(tr);
      }
      est.textContent = `${vis.length} movimiento${vis.length === 1 ? '' : 's'} de gasto.`;
    };

    const abrirGas = (g: Gasto | null) => {
      if (!dlg || !form) return;
      editando = g;
      dlg.querySelector('h2')!.textContent = g ? 'Editar gasto' : 'Registrar gasto';
      const val = (k: string, v: string | number) => {
        const el = form.querySelector<HTMLInputElement>(`#f-gastos-${k}`);
        if (el) el.value = String(v ?? '');
      };
      val('concepto', g?.concepto ?? '');
      val('categoria', g?.categoria ?? 'Logística');
      val('proveedor', g?.proveedor ?? '');
      val('presupuestado', g?.presupuestado ?? '');
      val('pagado', g?.pagado ?? '');
      val('fecha', g?.fecha ?? new Date().toISOString().slice(0, 10));
      val('estado', g?.estado ?? 'Presupuestado');
      val('enlace', g?.enlace ?? '');
      val('notas', g?.notas ?? '');
      dlg.showModal();
    };

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = (k: string) => form.querySelector<HTMLInputElement>(`#f-gastos-${k}`)?.value.trim() ?? '';
      const datos: GastoDatos = {
        concepto: v('concepto'),
        categoria: v('categoria'),
        proveedor: v('proveedor'),
        presupuestado: Number(v('presupuestado') || 0),
        pagado: Number(v('pagado') || 0),
        fecha: v('fecha'),
        estado: v('estado') || 'Presupuestado',
        enlace: v('enlace'),
        notas: v('notas'),
      };
      if (!datos.concepto || !datos.categoria || !datos.fecha) {
        toast('Completa concepto, categoría y fecha.', 'error');
        return;
      }
      const btn = form.querySelector<HTMLButtonElement>('[type=submit]')!;
      btn.disabled = true;
      try {
        await guardarGasto(editando, datos);
        dlg!.close();
        toast(editando ? 'Gasto actualizado.' : 'Gasto registrado.');
        await traerDatos();
      } catch (err) {
        console.error(err);
        toast('No se pudo guardar el gasto.', 'error');
      } finally {
        btn.disabled = false;
      }
    });

    document.querySelector('[data-abrir="cajon-gastos"]')?.addEventListener('click', () => abrirGas(null));
    buscar.addEventListener('input', pintarGas);
    fCat?.addEventListener('change', pintarGas);
    fEst?.addEventListener('change', pintarGas);
    secGas.querySelector('[data-exportar]')?.addEventListener('click', () =>
      exportarCsv(
        'hatun-joven-gastos',
        ['Fecha', 'Concepto', 'Categoría', 'Presupuestado', 'Pagado', 'Proveedor', 'Estado', 'Comprobante'],
        visibles().map((g) => [
          g.fecha,
          g.concepto,
          g.categoria,
          String(g.presupuestado),
          String(g.pagado),
          g.proveedor,
          g.estado,
          g.enlace,
        ]),
      ),
    );
    recargarCallbacks.push(pintarGas);
  }

  await traerDatos();
}
