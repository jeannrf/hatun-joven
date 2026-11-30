// Validación de formularios (RF-07), compartida por los modales y la página /cuenta.
// Cada regla devuelve el mensaje de error, o '' si el valor es válido.

/** Celular peruano sin espacios, guiones ni prefijo +51. */
export const limpiarCel = (v: string) => v.replace(/[\s-]/g, '').replace(/^\+?51/, '');
export const celularOk = (v: string) => /^9\d{8}$/.test(limpiarCel(v));
export const correoOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

export type Regla = (v: string) => string;
export const reglas: Record<string, Regla> = {
  nombres: (v) => (v.trim().length < 2 ? 'Escribe tus nombres.' : ''),
  apellidoPaterno: (v) => (v.trim().length < 2 ? 'Escribe tu apellido paterno.' : ''),
  apellidoMaterno: (v) => (v.trim().length < 2 ? 'Escribe tu apellido materno.' : ''),
  edad: (v) => {
    if (!v) return 'Escribe tu edad.';
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= 120 ? '' : 'Escribe tu edad en números.';
  },
  colegio: (v) => (v.trim().length < 2 ? 'Escribe tu colegio o institución.' : ''),
  celular: (v) => (celularOk(v) ? '' : 'Escribe un celular de 9 dígitos que empiece con 9.'),
  correo: (v) => (!v.trim() ? 'Escribe un correo de contacto.' : correoOk(v.trim()) ? '' : 'Revisa el correo, parece incompleto.'),
  organizacion: (v) => (v.trim().length < 2 ? 'Escribe el nombre de la organización o comunidad.' : ''),
  contacto: (v) => (v.trim().length < 3 ? 'Escribe el nombre de la persona de contacto.' : ''),
};

/** Casillas obligatorias: mensaje si no se marcaron. */
export const checks: Record<string, string> = {
  consentimiento: 'Necesitamos tu autorización para guardar tus datos.',
  autorizacionAdulto: 'Confirma que un adulto responsable sabe que vienes.',
};

export type Campo = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Valida un campo, pinta su mensaje en #<id>-e y marca aria-invalid. Devuelve si es válido. */
export function validar(c: Campo) {
  let msg = '';
  if (c instanceof HTMLInputElement && c.type === 'checkbox') msg = !c.checked && checks[c.name] ? checks[c.name] : '';
  else if (reglas[c.name]) msg = reglas[c.name](c.value);
  const err = document.getElementById(`${c.id}-e`);
  if (err) { err.textContent = msg; c.setAttribute('aria-describedby', err.id); }
  c.setAttribute('aria-invalid', String(!!msg));
  return !msg;
}

/** Campos visibles de un formulario (sin la trampa anti-bots ni lo que esté oculto). */
export const camposDe = (f: HTMLFormElement) =>
  [...f.querySelectorAll<Campo>('input:not([name=web]), select, textarea')].filter((c) => !c.closest('[hidden]'));
