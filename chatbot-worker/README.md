# Chatbot · Worker de generación (RAG)

El chat de la web funciona en dos partes:

| Parte | Dónde | Qué hace |
|---|---|---|
| **R**ecuperación | Navegador (`src/lib/rag.ts`) | Busca con BM25 el tema más parecido a la pregunta dentro del corpus (`src/content/chatbot.ts`, armado con `home.ts`). Gratis, sin servidor. |
| **G**eneración | Este Worker (Cloudflare) | Le da a Claude **toda** la información de la página (22 temas, en caché). Claude decide si la pregunta es del encuentro y responde en JSON: `{ relacionada, respuesta, temas }`. Si no es del evento, no la responde e invita a preguntar algo del encuentro. |

Sin Worker (o si falla), la web responde con su buscador local, que también detecta preguntas fuera de tema. El chat nunca se queda mudo.

## Desplegar

1. `cd chatbot-worker && npm install`
2. `npx wrangler login` (cuenta de Cloudflare del equipo; el plan gratis alcanza).
3. `npx wrangler secret put ANTHROPIC_API_KEY` y pega la clave de Anthropic.
4. Revisa `wrangler.toml`: `MODELO` y `ORIGENES` (agrega el dominio propio cuando exista).
5. `npm run deploy` y copia la URL que devuelve (`https://hatun-joven-chatbot.<cuenta>.workers.dev`).
6. En el `.env` de la web: `PUBLIC_CHAT_API=<esa URL>`, y vuelve a compilar y publicar la web.

## Probar en local

`cp .dev.vars.example .dev.vars`, pon la clave y ejecuta `npm run dev` (puerto 8787). Luego usa `PUBLIC_CHAT_API=http://localhost:8787` en el `.env` de la web.

## Cuidados

- La clave vive solo como *secret* del Worker; nunca en el repo ni en la web.
- Solo responde a los orígenes de `ORIGENES` y limita 10 preguntas por minuto por IP.
- El corpus se actualiza solo al cambiar `home.ts`: vuelve a desplegar el Worker (`npm run deploy`) después de cambiar datos.
- Calidad de la recuperación: `npx tsx scripts/probar-chatbot.ts` desde la raíz del repo.
