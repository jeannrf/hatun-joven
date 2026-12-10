import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// `site` = URL pública actual. Cambiar cuando el equipo tenga dominio propio (SRS, pregunta abierta 8).
export default defineConfig({
  site: 'https://hatun-joven.web.app',
  // En desarrollo, Firebase se pre-empaqueta al arrancar: si Vite lo descubre a mitad de sesión,
  // la primera carga de /cuenta o del modal de inscripción falla hasta recargar la página.
  vite: { optimizeDeps: { include: ['firebase/app', 'firebase/auth', 'firebase/firestore/lite', 'leaflet', 'qrcode'] } },
  integrations: [sitemap({ filter: (page) => !page.includes('/admin') && !page.includes('/404') && !page.includes('/cuenta') })],
});
