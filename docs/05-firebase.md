# Firebase

Proyecto: **`hatun-joven`** · Consola: https://console.firebase.google.com/project/hatun-joven · Plan: Spark (gratuito).

## Configuración (.env)

El archivo `.env` (fuera de git) lleva la configuración web de Firebase. Plantilla en [`.env.example`](../.env.example). Estos valores **no son secretos** (van al navegador); la seguridad la ponen las reglas.

```
PUBLIC_FIREBASE_API_KEY=...
PUBLIC_FIREBASE_AUTH_DOMAIN=hatun-joven.firebaseapp.com
PUBLIC_FIREBASE_PROJECT_ID=hatun-joven
PUBLIC_FIREBASE_STORAGE_BUCKET=hatun-joven.firebasestorage.app
PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
PUBLIC_FIREBASE_APP_ID=...
PUBLIC_FIREBASE_MEASUREMENT_ID=...
```

Se obtienen en Consola → Configuración del proyecto → Tus apps → app web, o con:
`firebase apps:sdkconfig WEB <appId> --project hatun-joven`.

## Hosting

- Publica la carpeta `dist/` en https://hatun-joven.web.app.
- Imágenes, fuentes y scripts con caché de 1 año; HTML con caché de 5 minutos.
- Publicar: `npm run deploy` (o `firebase deploy --only hosting`).

## Firestore

Región: **`southamerica-west1` (Santiago)**.

| Colección | Campos |
| --- | --- |
| `inscripciones` | `nombres`, `apellidoPaterno`, `apellidoMaterno`, `edad` (entero 1–120), `colegio`, `celular` (Perú: 9 dígitos; otro país: `+` y código, p. ej. `+13055551234`), `consentimiento`, `compartirAliados` (opcional, sí/no), `autorizacionAdulto` (solo menores de 14), `uid`, `correo`, `eventoId`, `codigo` (pase de entrada), `creado`. Las que no tienen `uid` son anteriores a la cuenta obligatoria |
| `contadores/inscripciones` | `n`, `ultimo`: numeración de los códigos de entrada (`src/lib/pase.ts`) |
| `aliados` | `tipo` (`sponsor` \| `comunidad`), `organizacion`, `contacto`, `cargo`?, `correo`, `celular`, `mensaje`?, `consentimiento`, `creado` |

`creado` lo pone el servidor (`serverTimestamp`).

## Reglas de seguridad ([`firestore.rules`](../firestore.rules))

| Quién | Puede |
| --- | --- |
| Cualquier visitante | **Crear** postulaciones de aliados, solo con los campos permitidos, largos válidos y consentimiento |
| Asistente con cuenta (Google, o correo verificado) | **Inscribirse una vez** por evento (id `hj-2027_<uid>`; sin cuenta no se puede), **leer solo su inscripción** y **leer y crear solo su perfil** (`participantes/<uid>`); después, los cambios los aprueba un Admin |
| Cuenta del panel (`admin@hatun-joven.web.app`) | **Leer y borrar** registros; leer perfiles |
| Nadie | Editar inscripciones, ni leer o escribir otras colecciones |

Si se agrega o cambia un campo en un formulario, **hay que actualizar las reglas** o Firestore rechazará el envío. Publicar reglas: `firebase deploy --only firestore:rules`.

## Authentication

- **Correo/contraseña:** para el panel (`admin@hatun-joven.web.app`, identificador interno, no es un buzón) y para asistentes sin Google, que deben confirmar su correo antes de inscribirse.
- **Google:** para los asistentes (página `/cuenta` e inscripción). Se activa en Authentication → Método de acceso → Google, con el correo de asistencia del equipo.
- **Dominios autorizados** (Authentication → Configuración): deben estar `hatun-joven.web.app`, `hatun-joven.firebaseapp.com` y `localhost`; agregar el dominio propio cuando exista.
- **No** desactivar «Habilitar la creación (registro)» en Acciones del usuario: con eso activado, ningún asistente nuevo podría entrar con Google.
- La sesión del Hub (`src/lib/admin.ts`) solo acepta la cuenta del panel: un asistente con sesión de Google que abra `/admin` ve el acceso del equipo, no el panel.

## Para más adelante

- **Avisos por correo** de cada inscripción o postulación y **Libro de Reclamaciones** requieren el plan **Blaze** (Cloud Functions).
- **Dominio propio:** Hosting → Agregar dominio personalizado; luego cambiar `site` en `astro.config.mjs` y la URL de `public/robots.txt`.
