// Clave de localStorage con la foto de la cuenta en sesión. La escribe lib/cuenta.ts al entrar y la borra al salir;
// la lee el header sin cargar Firebase. Es solo un adorno visual: la sesión real la valida Firebase Auth.
export const FOTO_PERFIL = 'hj-foto-perfil';
