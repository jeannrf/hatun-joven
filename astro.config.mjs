import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// `site` = URL pública actual. Cambiar cuando el equipo tenga dominio propio (SRS, pregunta abierta 8).
export default defineConfig({
  site: 'https://hatun-joven.web.app',
  integrations: [sitemap()],
  // Leaflet se carga con import() diferido. Si Vite lo descubre recién en el navegador,
  // re-optimiza a mitad de sesión y responde 504 "Outdated Optimize Dep" (el mapa se quedaba en
  // "Cargando mapa…"). Incluirlo aquí hace que se prepare al arrancar `npm run dev`.
  vite: { optimizeDeps: { include: ['leaflet'] } },
});
