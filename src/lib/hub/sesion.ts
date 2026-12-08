// Sesión del Hub: avisa a cada página cuando hay una cuenta con acceso activo (Superadmin, Admin o Marketing).
import { alCambiarSesion, obtenerSesionActual, type SesionHub } from '../admin';
import type { User } from 'firebase/auth';

export type { SesionHub };

let actual: User | null = null;
let sesionActual: SesionHub | null = null;
const suscritos: ((u: User, sesion: SesionHub) => void)[] = [];

alCambiarSesion((u, sesion) => {
  actual = u;
  sesionActual = sesion;
  if (u && sesion) suscritos.forEach((f) => f(u, sesion));
});

/** Ejecuta `cb` cuando haya sesión activa en el Hub (de inmediato si ya la hay). */
export function enSesion(cb: (u: User, sesion: SesionHub) => void) {
  suscritos.push(cb);
  const s = sesionActual ?? obtenerSesionActual();
  if (actual && s) cb(actual, s);
}
