// Piezas de interfaz compartidas del Hub: avisos breves y confirmación de acciones destructivas.
// El marcado (#hb-toasts, #hb-confirmar) vive en src/layouts/Hub.astro.

export function toast(texto: string, tipo: 'ok' | 'error' | 'info' = 'ok') {
  const zona = document.getElementById('hb-toasts');
  if (!zona) return;
  const t = document.createElement('p');
  t.className = `hb-toast hb-toast--${tipo}`;
  t.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
  t.textContent = texto;
  zona.append(t);
  setTimeout(() => t.remove(), 4500);
}

export type Detalle = { label: string; valor: string; tipo?: 'mail' | 'wsp' | 'url' | 'largo' };
type AccionDetalle = { texto: string; clase?: string; alPulsar: () => void };

/**
 * Panel lateral de solo lectura con todos los campos de un registro (#hb-detalle, en Hub.astro).
 * Los valores llegan de formularios públicos: se pintan SIEMPRE con textContent.
 */
export function verDetalles(opts: { titulo: string; subtitulo?: string; campos: Detalle[]; acciones?: AccionDetalle[] }) {
  const d = document.getElementById('hb-detalle') as HTMLDialogElement;
  d.querySelector('[data-t]')!.textContent = opts.titulo;
  d.querySelector('[data-sub]')!.textContent = opts.subtitulo ?? '';
  const dl = d.querySelector('[data-dl]')!;
  dl.replaceChildren();
  for (const c of opts.campos) {
    const fila = document.createElement('div'); fila.className = 'hb-detalle__fila';
    const dt = document.createElement('dt'); dt.textContent = c.label;
    const dd = document.createElement('dd');
    const v = c.valor?.trim() ? c.valor : '—';
    const enlace = (href: string) => { const a = document.createElement('a'); a.href = href; a.textContent = v; if (!href.startsWith('mailto:')) { a.target = '_blank'; a.rel = 'noopener'; } dd.append(a); };
    if (v === '—') dd.textContent = v;
    else if (c.tipo === 'mail') enlace(`mailto:${v}`);
    else if (c.tipo === 'wsp') enlace(`https://wa.me/51${v.replace(/\D/g, '').replace(/^51/, '')}`);
    else if (c.tipo === 'url' && /^https:\/\//.test(v)) enlace(v);
    else { dd.textContent = v; if (c.tipo === 'largo') dd.className = 'hb-detalle__largo'; }
    fila.append(dt, dd); dl.append(fila);
  }
  const pie = d.querySelector('[data-pie]')!;
  pie.querySelectorAll('[data-extra]').forEach((b) => b.remove());
  // Cerrar y clic fuera los conecta Hub.astro (como en todo dialog.hb-cajon).
  for (const a of [...(opts.acciones ?? [])].reverse()) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.extra = '';
    b.className = a.clase ?? 'hb-btn hb-btn--p hb-btn--sm'; b.textContent = a.texto;
    b.addEventListener('click', () => { d.close(); a.alPulsar(); });
    pie.prepend(b);
  }
  if (!d.open) d.showModal();
}

/** Diálogo de confirmación; resuelve `true` solo si se pulsa la acción. */
export function confirmar(opts: { titulo: string; texto: string; accion: string }): Promise<boolean> {
  const d = document.getElementById('hb-confirmar') as HTMLDialogElement;
  d.querySelector('[data-t]')!.textContent = opts.titulo;
  d.querySelector('[data-x]')!.textContent = opts.texto;
  d.querySelector<HTMLButtonElement>('[value=si]')!.textContent = opts.accion;
  d.returnValue = '';
  d.showModal();
  return new Promise((ok) => d.addEventListener('close', () => ok(d.returnValue === 'si'), { once: true }));
}
