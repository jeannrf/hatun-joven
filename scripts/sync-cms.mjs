// Sincronización estática opcional en tiempo de build (Enfoque Híbrido SSG + Cliente).
// Consulta `cms_publicado/hj-2027` mediante la API pública REST de Firestore y guarda una instantánea
// en `src/content/cms-snapshot.json` antes de ejecutar `astro build`. Si no hay red o aún no existe
// documento publicado, conserva el archivo actual sin interrumpir el build.
import fs from 'node:fs/promises';
import path from 'node:path';

const PROJECT_ID = process.env.PUBLIC_FIREBASE_PROJECT_ID || 'hatun-joven';
const EVENTO_ID = 'hj-2027';
const OUT_FILE = path.resolve('src/content/cms-snapshot.json');

function decodificarValor(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decodificarValor);
  if ('mapValue' in v) {
    const out = {};
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) {
      out[k] = decodificarValor(val);
    }
    return out;
  }
  return null;
}

async function main() {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/cms_publicado/${EVENTO_ID}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      console.log(`[sync:cms] Sin documento publicado remoto todavía (HTTP ${res.status}). Usando base local.`);
      return;
    }
    const json = await res.json();
    const data = decodificarValor({ mapValue: { fields: json.fields || {} } }) || {};
    // Solo el contenido: quién publicó y los ids internos no hacen falta en el repositorio.
    for (const k of ['publicado', 'publicadoPor', 'publicadoNombre', 'cambio', 'notificacionId']) delete data[k];
    await fs.writeFile(
      OUT_FILE,
      JSON.stringify(
        {
          sincronizadoEnBuild: new Date().toISOString(),
          ...data,
        },
        null,
        2,
      ) + '\n',
      'utf8',
    );
    console.log(`[sync:cms] Instantánea SSG actualizada desde cms_publicado/${EVENTO_ID}.`);
  } catch (err) {
    console.log(`[sync:cms] Omitiendo sincronización remota (${err?.message || 'sin red'}). Usando base local.`);
  }
}

main();
