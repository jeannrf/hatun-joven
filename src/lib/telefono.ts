// Celulares de Perú y de otros países (inscripción, /cuenta y panel).
// Así se guardan: Perú, 9 dígitos sin prefijo («964123456», igual que los registros anteriores);
// otro país, formato internacional («+13055551234»). firestore.rules acepta solo estos dos formatos.
import { CODIGOS_PAIS } from '../content/aliados';

const PERU = '+51';

/** Une código de país y número en el formato que se guarda. Si la persona ya escribió «+…», manda eso. */
export function juntarCel(codigo: string, escrito: string): string {
  let n = escrito.trim().replace(/[^\d+]/g, '').replace(/^00/, '+');
  if (!n) return '';
  if (!n.startsWith('+')) {
    n = n.replace(/\+/g, '');
    if (codigo === PERU && /^51\d{9}$/.test(n)) n = n.slice(2); // escribió el 51 sin el «+»
    else if (codigo === '+1' && /^1\d{10}$/.test(n)) n = n.slice(1);
    else if (codigo && codigo !== PERU && codigo !== '+39') n = n.replace(/^0/, ''); // el 0 inicial no va en formato internacional (salvo Italia)
    n = `${codigo || '+'}${n}`;
  }
  return n.startsWith(PERU) ? n.slice(PERU.length) : n;
}

/** Al revés: del valor guardado al código de país ('' = otro país) y el número. */
export function separarCel(guardado: string): { codigo: string; numero: string } {
  if (!guardado.startsWith('+')) return { codigo: PERU, numero: guardado };
  const pais = [...CODIGOS_PAIS].sort((a, b) => b.codigo.length - a.codigo.length).find((p) => guardado.startsWith(p.codigo));
  return pais ? { codigo: pais.codigo, numero: guardado.slice(pais.codigo.length) } : { codigo: '', numero: guardado };
}

/** Para leerlo en tablas y exportaciones: «+1 3055551234» (con el espacio, Excel no lo toma como número). */
export function verCel(guardado: string): string {
  const { codigo, numero } = separarCel(guardado);
  return guardado.startsWith('+') && codigo ? `${codigo} ${numero}` : guardado;
}

/** Mensaje de error de un celular en el formato guardado, o '' si es válido. */
export function errorCel(cel: string): string {
  if (!cel) return 'Escribe tu celular.';
  if (!cel.startsWith('+')) return /^9\d{8}$/.test(cel) ? '' : 'Escribe un celular de 9 dígitos que empiece con 9. Si es de otro país, cambia el código.';
  if (cel.startsWith('+1')) return /^\+1[2-9]\d{9}$/.test(cel) ? '' : 'Escribe los 10 dígitos, con el código de área.';
  return /^\+[1-9]\d{7,14}$/.test(cel) ? '' : 'Revisa el número, parece incompleto.';
}

/** Enlace de WhatsApp. Un número sin «+» y de hasta 9 dígitos se toma como peruano. */
export function enlaceWsp(tel: string): string {
  const d = tel.replace(/\D/g, '');
  return `https://wa.me/${!tel.trim().startsWith('+') && d.length <= 9 ? `51${d}` : d}`;
}

// ---------- Campo con selector de país (components/CampoTelefono.astro) ----------
const paisDe = (input: HTMLInputElement) => input.closest('[data-tel]')?.querySelector('select') ?? null;

export const leerCel = (input: HTMLInputElement) => juntarCel(paisDe(input)?.value ?? PERU, input.value);

function pintarPais(input: HTMLInputElement) {
  const codigo = paisDe(input)?.value ?? PERU;
  const bandera = CODIGOS_PAIS.find((p) => p.codigo === codigo)?.bandera;
  input.closest('[data-tel]')!.querySelector('[data-tel-ver]')!.textContent = bandera ? `${bandera} ${codigo}` : '🌐 Otro';
  input.placeholder = codigo === PERU ? '9XX XXX XXX' : codigo === '+1' ? 'XXX XXX XXXX' : codigo ? 'Tu número' : '+código y número';
}

export function ponerCel(input: HTMLInputElement, guardado: string) {
  const { codigo, numero } = separarCel(guardado);
  const sel = paisDe(input);
  if (sel) sel.value = codigo;
  input.value = numero;
  pintarPais(input);
}

/** Conecta el selector. `alCambiar` se llama al elegir otro país, para volver a validar el número. */
export function conectarCel(input: HTMLInputElement, alCambiar: () => void) {
  paisDe(input)!.addEventListener('change', () => { pintarPais(input); alCambiar(); });
  // Pegado o autocompletado con «+1…»: se elige el país solo.
  input.addEventListener('change', () => { if (/^\s*(\+|00)\d/.test(input.value)) ponerCel(input, leerCel(input)); });
  input.form?.addEventListener('reset', () => setTimeout(() => pintarPais(input)));
  pintarPais(input); // el navegador puede restaurar otro país al volver atrás
}
