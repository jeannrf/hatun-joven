// Pase de entrada del participante: un código y su QR que se generan al inscribirse.
//
// Código: C + número en orden + 2 letras al azar → C1XY, C2KM, C3LK…
// - El número nunca se repite: sale del contador contadores/inscripciones, que sube de 1 en 1
//   en la MISMA transacción que crea la inscripción. Dos personas que se inscriben a la vez
//   nunca reciben el mismo número (firestore.rules lo hace cumplir).
// - Las 2 letras al azar evitan que alguien adivine el código de otro (C12 → C13…).
// - Sin I ni O: al dictarlas se confunden con 1 y 0.
// El código queda guardado en el campo `codigo` de la inscripción; el QR lleva ese mismo código.
// La librería del QR (qrcode) solo se descarga cuando hay un pase que dibujar.
import { doc, runTransaction, type DocumentReference, type Firestore, type Transaction } from 'firebase/firestore/lite';

export const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const letraAlAzar = () => LETRAS[crypto.getRandomValues(new Uint32Array(1))[0] % LETRAS.length];
export const nuevoCodigo = (n: number) => `C${n}${letraAlAzar()}${letraAlAzar()}`;

const INTENTOS = 8;
const esChoque = (e: unknown) => ['permission-denied', 'aborted', 'failed-precondition'].includes((e as { code?: string })?.code ?? '');
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Crea la inscripción `ref` con su código (C{n}XX) y sube el contador, todo en una transacción.
 * `antes` permite escribir otros documentos en la misma transacción (p. ej. el perfil del participante).
 * Si dos personas se inscriben en el mismo instante, las reglas rechazan a la segunda (su número
 * ya se usó); aquí se reintenta con el número siguiente. Devuelve el código asignado.
 * Si `ref` ya existe (doble envío, dos pestañas) no escribe nada y devuelve el código que ya tenía
 * (null si la inscripción es anterior a los códigos).
 */
export async function crearConCodigo(
  db: Firestore,
  ref: DocumentReference,
  datos: Record<string, unknown>,
  antes?: (tx: Transaction) => void,
): Promise<string | null> {
  const contador = doc(db, 'contadores', 'inscripciones');
  for (let i = 1; ; i++) {
    try {
      return await runTransaction(db, async (tx) => {
        const previa = await tx.get(ref);
        if (previa.exists()) return (previa.data().codigo as string | undefined) ?? null;
        const actual = await tx.get(contador);
        const n = (actual.exists() ? (actual.data().n as number) : 0) + 1;
        const codigo = nuevoCodigo(n);
        antes?.(tx);
        tx.set(ref, { ...datos, codigo });
        tx.set(contador, { n, ultimo: ref.id });
        return codigo;
      });
    } catch (e) {
      if (i >= INTENTOS || !esChoque(e)) throw e;
      await esperar(Math.random() * 150 * i); // pausa al azar para que no vuelvan a chocar
    }
  }
}

/** Modo demo local (sin .env): códigos en orden guardados solo en este navegador. */
export function codigoDemo(): string {
  let n = 0;
  try { n = Number(localStorage.getItem('hj-demo-codigo') ?? 0) + 1; localStorage.setItem('hj-demo-codigo', String(n)); } catch { n = 1; }
  return nuevoCodigo(n);
}

const INDIGO = '#1d1186';

/** Dibuja el QR de un código en un <canvas>. */
export async function dibujarQR(canvas: HTMLCanvasElement, codigo: string, ancho = 220) {
  const { default: QRCode } = await import('qrcode');
  await QRCode.toCanvas(canvas, codigo, {
    width: ancho,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: INDIGO, light: '#ffffff' },
  });
}

/**
 * Arma el pase completo (título, nombre, QR y código) en una imagen PNG para guardarla o
 * imprimirla. Devuelve un data URL listo para el atributo href de un enlace de descarga.
 */
export async function imagenPase(codigo: string, nombre: string, fecha: string, ciudad: string): Promise<string> {
  const W = 720, H = 1040;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  await document.fonts?.ready;
  // Tarjeta
  g.fillStyle = '#f7f2e9'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2a1bb4'; g.fillRect(0, 0, W, 210);
  for (let x = 0; x < W; x += 32) { g.fillStyle = '#f22e9a'; g.fillRect(x, 210, 16, 10); }
  g.textAlign = 'center';
  g.fillStyle = '#f7f2e9'; g.font = "400 66px 'Luckiest Guy', Cabin, sans-serif"; g.fillText('HATUN JOVEN', W / 2, 112);
  g.fillStyle = '#4df234'; g.font = "700 30px Cabin, sans-serif"; g.fillText('PASE DE ENTRADA', W / 2, 166);
  g.fillStyle = '#2a1bb4'; g.font = "400 44px 'Luckiest Guy', Cabin, sans-serif";
  g.fillText(nombre.toUpperCase().slice(0, 26), W / 2, 300);
  g.font = "700 26px Cabin, sans-serif"; g.fillText(`${fecha} · ${ciudad}`, W / 2, 346);
  // QR
  const qr = document.createElement('canvas');
  await dibujarQR(qr, codigo, 440);
  g.fillStyle = '#ffffff'; g.fillRect(W / 2 - 236, 386, 472, 472);
  g.drawImage(qr, W / 2 - 220, 402, 440, 440);
  g.strokeStyle = '#2a1bb4'; g.lineWidth = 6; g.setLineDash([16, 10]); g.strokeRect(W / 2 - 236, 386, 472, 472); g.setLineDash([]);
  // Código
  g.fillStyle = '#2a1bb4'; g.font = "700 24px Cabin, sans-serif"; g.fillText('TU CÓDIGO', W / 2, 912);
  g.fillStyle = '#f22e9a'; g.font = "400 64px 'Luckiest Guy', Cabin, sans-serif"; g.fillText(codigo, W / 2, 982);
  g.fillStyle = '#2a1bb4'; g.font = "400 20px Cabin, sans-serif"; g.fillText('Muéstralo en la entrada el día del encuentro.', W / 2, 1020);
  return c.toDataURL('image/png');
}

/**
 * Llena un bloque de pase ([data-pase]) con el QR, el código y el botón de descarga.
 * El bloque debe tener: canvas[data-pase-qr], [data-pase-codigo] y a[data-pase-bajar].
 */
export async function mostrarPase(
  bloque: HTMLElement,
  codigo: string,
  datos: { nombre: string; fecha: string; ciudad: string },
) {
  const canvas = bloque.querySelector<HTMLCanvasElement>('canvas[data-pase-qr]');
  if (!canvas) return;
  await dibujarQR(canvas, codigo);
  bloque.querySelector('[data-pase-codigo]')!.textContent = codigo;
  const bajar = bloque.querySelector<HTMLAnchorElement>('a[data-pase-bajar]');
  if (bajar) {
    bajar.href = '#';
    delete bajar.dataset.listo;
    bajar.onclick = async (e) => {
      if (bajar.dataset.listo) return; // ya tiene la imagen: deja que el navegador la descargue
      e.preventDefault();
      bajar.href = await imagenPase(codigo, datos.nombre, datos.fecha, datos.ciudad);
      bajar.dataset.listo = '1';
      bajar.click();
    };
  }
  bloque.hidden = false;
}
