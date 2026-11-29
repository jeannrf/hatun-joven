import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// `site` = URL pública actual. Cambiar cuando el equipo tenga dominio propio (SRS, pregunta abierta 8).
export default defineConfig({
  site: 'https://hatun-joven.web.app',
  integrations: [sitemap({ filter: (url) => !url.includes('/checkin') })], // /checkin es solo para el staff
  // Leaflet se carga con import() diferido. Si Vite lo descubre recién en el navegador,
  // re-optimiza a mitad de sesión y responde 504 "Outdated Optimize Dep" (el mapa se quedaba en
  // "Cargando mapa…"). Incluirlo aquí hace que se prepare al arrancar `npm run dev`.
  // Lo mismo con jsqr y qrcode-generator (cámara del check-in y QR del pase).
  vite: { optimizeDeps: { include: ['leaflet', 'jsqr', 'qrcode-generator'] } },
});
