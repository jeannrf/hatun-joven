# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro (sitio estático), desplegado en Firebase Hosting (hatun-joven.web.app) con Firestore y Authentication. Contenido editable desde un solo archivo de datos (RNF-11).

## Users

- **Primario:** jóvenes de 14 a 20 años de la provincia de Jauja (34 distritos, 89 comunidades campesinas), que entran desde el celular con datos móviles limitados. Quieren saber qué es el evento, cuándo es, qué pasa ese día y cómo inscribirse.
- **Secundarios:** padres, colegios y docentes (buscan confianza: quién organiza y su trayectoria); organizaciones, universidades y empresas (alcance, métricas, paquetes de alianza); comunidades estudiantiles de Lima y Junín (co-organizar o tener stand).

## Product Purpose

Landing one-page en español del movimiento Hatun Joven. Presenta el movimiento, promociona el encuentro del **6 de marzo de 2027** en el Auditorio IEP Pitágoras (Jauja) y convierte visitas en tres acciones: inscripción de jóvenes, postulación de aliados/sponsors y seguimiento en redes con #HatunJoven. Éxito: posicionarse como el encuentro juvenil más importante de la provincia de Jauja.

## Positioning

Lo organizan jóvenes migrantes jaujinos que salieron a estudiar y trabajar y vuelven para abrir oportunidades en su tierra: un puente entre la juventud rural y la tecnología, el emprendimiento, el activismo, la ciencia y la sociedad, en la Primera Capital Histórica del Perú. No es un evento importado de Lima: es gente de Jauja volviendo a Jauja.

## Operating Context

- Público móvil, en zonas rurales, con 4G irregular.
- El evento dura un día (8:30–17:00) con 8 bloques; Zona 1 Auditorio (400 personas) y Zona 2 Feria de agrupaciones (15+ stands).
- Coorganizadores: Mantaro Valley, Rebirth, UNICODE, LEAD UPC.

## Capabilities and Constraints

- Cuentas de asistentes (2026-11-29): cada asistente entra con Google en `/cuenta`, ve su inscripción y edita su perfil; inscribirse exige cuenta. Pendiente: QR de cada inscripción para el check-in.
- Fuera de alcance: pago en línea. El equipo tiene un panel interno, el Event Management Hub (`/admin`, ver docs/07-event-hub.md), aparte del CMS público.
- Formularios de inscripción (con autorización de apoderado para menores de 18) y de aliados; guardan en un destino revisable y avisan por correo.
- Rendimiento: Lighthouse móvil ≥ 90, LCP ≤ 2.5 s, carga inicial ≤ 1.5 MB.
- Solo español.
- **Sin decidir:** si la inscripción es gratuita y tiene cupo; las métricas finales a publicar; canales (WhatsApp, correo, redes, dominio); horas corregidas de la tarde.

## Brand Commitments

- Paleta del branding (no la guinda del brochure). Principal: Marfil #F7F2E9 (superficie 60 %), Índigo #2A1BB4 (estructura 30 %), Magenta vívido #F22E9A (acento/CTA 10 %), Verde vívido #4DF234 (detalle). Secundaria, solo ilustración y patrón: Amarillo #F2B705, Verde oliva #F4E308, Lavanda #9439F0, Rojo #EE270F. El usuario fijó el fondo Marfil.
- Tipografía: Luckiest Guy (logo y titulares) + Cabin (texto) mientras no haya licencia web de Now y Doublebass.
- Logotipo: wordmark "HATUN JOVEN" con el Chuto (sombrero con bandas de color) en lugar de la "O"; archivo `hatun_joven_logo.png`. Falta el SVG final.
- Elementos gráficos: patrones de las mangas del Chuto (rombos, flores, venados, llamas, grecas), en estilo de tejido pixelado, y el estallido de pétalos; archivo `hatun_joven_elementos_graficos.png`.
- Concepto "Del Chuto al lenguaje gráfico": personaje cultural, no estereotipo. Ejes Movimiento + Color + Encuentro. Lema **Conoce · Conecta · Crea**.
- Voz: cercana, juvenil y orgullosa de su origen; tutea, frases cortas, verbos de acción, nada corporativo.
- En la web no se nombran organizaciones aliadas concretas (empresas, marcas) ni entidades del gobierno: entrarán sponsors nuevos y el texto debe ser neutral. Las cifras de alianzas van sin nombres.

## Evidence on Hand

- Métricas del brochure (por confirmar): +25 eventos, 4.8k asistentes, +30 organizaciones (BCRP, Municipalidad de Lima); 20 miembros en Lima y 7 en Jauja; meta +350 jóvenes.
- Eventos anteriores: Final Hult Prize at UNI (27 feb 2025), Rebirth Economics (27 set 2025), Software Week (1–5 set 2026).
- Cronograma de 8 bloques (SRS sección 4).
- **No hay fotos propias todavía.** No inventar testimonios, cifras ni aliados.

## Product Principles

1. Jauja primero: el orgullo de origen va por delante del lenguaje de "evento de innovación".
2. Una acción clara por pantalla; inscribirse siempre a un toque.
3. Ligero para un celular rural antes que vistoso en escritorio.
4. Lo cultural se usa como personaje y textura con respeto, nunca como disfraz.

## Accessibility & Inclusion

WCAG 2.1 AA con las reglas de contraste del SRS (verde nunca como texto sobre claro; magenta solo en texto grande). Respeta prefers-reduced-motion. Parte del público es menor de edad (Ley N.º 29733).
