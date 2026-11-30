# El proyecto

Landing de una sola página, en español, para el movimiento Hatun Joven. Tiene tres objetivos:

1. Que jóvenes de la provincia de Jauja se **inscriban** al encuentro del 6 de marzo de 2027.
2. Que organizaciones postulen como **sponsor** y agrupaciones juveniles como **comunidad aliada**.
3. Que la gente siga al movimiento en **redes**.

## Páginas y secciones

Todas las páginas públicas usan `src/layouts/Sitio.astro`: header, pie, modales de formularios y botón de WhatsApp.

| Página | Ruta | Contenido (en orden) |
| --- | --- | --- |
| Header (todas) | — | Logo (vuelve al Home), menú Nosotros · Evento · Preguntas, botones «Cuenta» (`/cuenta`) e «Inscríbete» (pide entrar con Google) |
| Home | `/` | Hero (`#inicio`), Resumen (quiénes somos + el encuentro en un bloque, con el Chuto y dos enlaces «Conoce más»), Aliados (`#aliados`, solo encabezado por ahora), Ya lo hicimos antes, ¿Te vemos en Jauja? (llamado final y pasaporte) |
| Nosotros | `/nosotros` | Quiénes somos, redes, los cinco campos y el lema |
| Evento | `/evento` | Fecha, horario, las dos zonas y el cronograma del día |
| Preguntas | `/preguntas` | Preguntas frecuentes y contacto |
| Mi cuenta | `/cuenta` | Entrar con Google, ver la inscripción (con espacio para el QR) y editar el perfil. No se indexa |
| Pie (todas) | — | Lema, hashtag, enlaces legales y redes (`Footer.astro`) |

El resumen del Home vive en `Resumen.astro` y toma sus textos de `nosotros` y `encuentro`; `Nosotros.astro` y `Evento.astro` son las páginas completas.

## Formularios

Se abren en ventanas (modales), no están en la página:

| Formulario | Se abre con | Se guarda en |
| --- | --- | --- |
| Inscríbete al encuentro | Botones «Inscríbete» | Firestore → `inscripciones` |
| Postula como sponsor | Botones «Sé aliado» y tarjeta Sponsor | Firestore → `aliados` (`tipo: sponsor`) |
| ¿Quieres ser comunidad aliada? | Enlace del cierre y tarjeta Comunidad | Firestore → `aliados` (`tipo: comunidad`) |

La inscripción pide nombres, apellido paterno, apellido materno, edad (se acepta cualquiera; el público objetivo es de 14 a 20 años; si es menor de 14, debe confirmar que un adulto responsable lo sabe), colegio, celular y la aceptación de tratamiento de datos (Ley N.º 29733).

## Estado actual

Publicado y funcionando: todas las secciones de arriba, los tres formularios guardando en Firestore, el panel `/admin`, la vista previa al compartir y el SEO del evento. Lo que el sitio todavía **no** hace está en [Cómo extender → Limitaciones actuales](06-extender.md#limitaciones-actuales).

## Decisiones tomadas

- **Identidad:** fondo Marfil, logo oficial tal cual (nunca recompuesto con tipografía), Luckiest Guy + Cabin, bandas tejidas con motivos de las mangas del Chuto.
- **No se nombran organizaciones aliadas ni entidades del gobierno** en la web (entrarán sponsors nuevos).
- **No se promete stand** a quienes postulan como aliados.
- **Público objetivo: 14 a 20 años.** El formulario acepta cualquier edad y el equipo filtra en `/admin`.
- **El evento es gratuito.**
- **Sin captcha** por decisión del equipo.
- Los **paquetes para sponsors** se presentan en un PPT aparte, no en la web.
