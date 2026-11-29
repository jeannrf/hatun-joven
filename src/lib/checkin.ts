// Código de check-in: número en orden + 2 letras al azar (C1XY, C2CV, C3LK…).
// El número nunca se repite; las letras evitan que alguien adivine el código de otro.
// Sin I ni O: al dictarlas se confunden con 1 y 0.
// El contador vive en contadores/inscripciones. La transacción lo sube en 1 y crea
// inscripciones/C{n} a la vez, así dos personas que se inscriben juntas nunca reciben
// el mismo número. firestore.rules lo hace cumplir.
// El ID del documento es solo el número (C12) y el campo codigo lleva las letras (C12KM):
// en el check-in se busca inscripciones/C12 y se comprueba que las letras coincidan.
// Si dos se inscriben en el mismo instante, las reglas rechazan al segundo (su número ya
// se usó) antes de que Firestore reintente; por eso aquí se reintenta con el número nuevo.
import { doc, runTransaction, serverTimestamp, type Firestore } from 'firebase/firestore/lite';

const INTENTOS = 8;
export const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const letraAlAzar = () => LETRAS[crypto.getRandomValues(new Uint32Array(1))[0] % LETRAS.length];
const esChoque = (e: unknown) => ['permission-denied', 'aborted', 'failed-precondition'].includes((e as { code?: string })?.code ?? '');
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Inscribe a un participante y devuelve su código (p. ej. "C12KM"). */
export async function inscribirEn(db: Firestore, datos: Record<string, unknown>): Promise<string> {
  for (let i = 1; ; i++) {
    try {
      return await intentar(db, datos);
    } catch (e) {
      if (i >= INTENTOS || !esChoque(e)) throw e;
      await esperar(Math.random() * 150 * i); // pausa al azar para que no vuelvan a chocar
    }
  }
}

function intentar(db: Firestore, datos: Record<string, unknown>): Promise<string> {
  const contador = doc(db, 'contadores', 'inscripciones');
  return runTransaction(db, async (tx) => {
    const actual = await tx.get(contador);
    const n = (actual.exists() ? (actual.data().n as number) : 0) + 1;
    const codigo = `C${n}${letraAlAzar()}${letraAlAzar()}`;
    tx.set(contador, { n });
    tx.set(doc(db, 'inscripciones', `C${n}`), { ...datos, codigo, creado: serverTimestamp() });
    return codigo;
  });
}

// ---------- Check-in el día del evento (solo staff) ----------
// La asistencia se guarda en asistencia/C{n}: solo se puede crear una vez, así que el
// mismo código no puede entrar dos veces. firestore.rules exige la cuenta del staff.

/** Limpia lo que escaneó o escribió el staff: " c12 km " → "C12KM". Devuelve null si no tiene forma de código. */
export function leerCodigo(texto: string): { codigo: string; id: string } | null {
  const limpio = texto.toUpperCase().replace(/[\s\-_.]/g, '');
  const m = /^C(\d{1,6})([A-HJ-NP-Z]{2})$/.exec(limpio);
  if (!m) return null;
  const n = Number(m[1]);
  if (n < 1) return null;
  return { codigo: `C${n}${m[2]}`, id: `C${n}` };
}

export type ResultadoCheckin =
  | { estado: 'confirmada'; codigo: string; nombre: string; colegio: string; edad: number }
  | { estado: 'repetido'; codigo: string; nombre: string; hora: Date | null }
  | { estado: 'invalido'; leido: string };

/** Confirma la asistencia de quien tiene ese código. `por` = correo del staff que lo registra. */
// Si dos del staff escanean el mismo código a la vez, el segundo choca; al reintentar ve "repetido".
export async function confirmarAsistencia(db: Firestore, texto: string, por: string): Promise<ResultadoCheckin> {
  const c = leerCodigo(texto);
  if (!c) return { estado: 'invalido', leido: texto.trim() };
  for (let i = 1; ; i++) {
    try {
      return await registrar(db, c, por);
    } catch (e) {
      if (i >= 3 || !esChoque(e)) throw e;
      await esperar(100 * i);
    }
  }
}

function registrar(db: Firestore, c: { codigo: string; id: string }, por: string): Promise<ResultadoCheckin> {
  const insc = doc(db, 'inscripciones', c.id);
  const asis = doc(db, 'asistencia', c.id);
  return runTransaction(db, async (tx) => {
    const p = await tx.get(insc);
    // Número inexistente o letras equivocadas: se trata igual, como código no válido.
    if (!p.exists() || p.data().codigo !== c.codigo) return { estado: 'invalido', leido: c.codigo } as const;
    const d = p.data();
    const nombre = `${d.nombres} ${d.apellidoPaterno} ${d.apellidoMaterno}`;
    const ya = await tx.get(asis);
    if (ya.exists()) {
      const h = ya.data().hora as { toDate?: () => Date } | undefined;
      return { estado: 'repetido', codigo: c.codigo, nombre, hora: h?.toDate?.() ?? null } as const;
    }
    tx.set(asis, { codigo: c.codigo, hora: serverTimestamp(), por });
    return { estado: 'confirmada', codigo: c.codigo, nombre, colegio: d.colegio as string, edad: d.edad as number } as const;
  });
}
