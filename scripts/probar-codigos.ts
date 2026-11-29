// Prueba los códigos de check-in (C1XY, C2CV…: número en orden + 2 letras al azar sin I ni O) contra el emulador de Firestore con firestore.rules.
// Uso: emulador en 127.0.0.1:8085 (proyecto demo-hatun) y luego `npx tsx scripts/probar-codigos.ts`.
import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator, doc, setDoc, getDoc, deleteDoc, writeBatch, serverTimestamp } from 'firebase/firestore/lite';
import { inscribirEn, confirmarAsistencia, leerCodigo } from '../src/lib/checkin';

const HOST = '127.0.0.1', PORT = 8085, PROYECTO = 'demo-hatun';
const db = getFirestore(initializeApp({ projectId: PROYECTO, apiKey: 'demo' }));
connectFirestoreEmulator(db, HOST, PORT);

const base = { nombres: 'Ana', apellidoPaterno: 'Quispe', apellidoMaterno: 'Rojas', edad: 16, colegio: 'IE Prueba', celular: '987654321', consentimiento: true, compartirAliados: false };
let ok = 0, mal = 0;
const caso = async (nombre: string, fn: () => Promise<unknown>, debePasar: boolean) => {
  let paso = true;
  try { await fn(); } catch { paso = false; }
  const bien = paso === debePasar;
  bien ? ok++ : mal++;
  console.log(`${bien ? 'OK ' : 'MAL'} ${nombre} (${paso ? 'permitido' : 'denegado'})`);
};
const leerAdmin = async (ruta: string) => {
  const r = await fetch(`http://${HOST}:${PORT}/v1/projects/${PROYECTO}/databases/(default)/documents/${ruta}`, { headers: { Authorization: 'Bearer owner' } });
  return r.ok ? r.json() : null;
};

await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/${PROYECTO}/databases/(default)/documents`, { method: 'DELETE' });

// 1) En orden
const primeros: string[] = [];
for (let i = 0; i < 3; i++) primeros.push(await inscribirEn(db, base));
const formato = (c: string, n: number) => new RegExp(`^C${n}[A-HJ-NP-Z]{2}$`).test(c);
const enOrden = primeros.every((c, i) => formato(c, i + 1));
enOrden ? ok++ : mal++;
console.log(`${enOrden ? 'OK ' : 'MAL'} tres inscripciones seguidas -> ${primeros.join(', ')}`);

// 2) Muchas a la vez: sin repetidos ni huecos
const juntos = await Promise.all(Array.from({ length: 10 }, () => inscribirEn(db, base)));
const nums = juntos.map((c) => Number(c.slice(1, -2))).sort((a, b) => a - b);
const seguidos = nums.every((n, i) => n === 4 + i) && juntos.every((c) => formato(c, Number(c.slice(1, -2))));
seguidos ? ok++ : mal++;
console.log(`${seguidos ? 'OK ' : 'MAL'} 10 inscripciones a la vez -> ${juntos.sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1))).join(', ')}`);

const doc13 = await leerAdmin('inscripciones/C13');
const guardado = formato(doc13?.fields?.codigo?.stringValue ?? '', 13);
guardado ? ok++ : mal++;
console.log(`${guardado ? 'OK ' : 'MAL'} inscripciones/C13 guardado con codigo ${doc13?.fields?.codigo?.stringValue}`);

// 3) Trampas que las reglas deben bloquear
const contador = doc(db, 'contadores', 'inscripciones');
await caso('leer el contador', () => getDoc(contador), true);
await caso('leer una inscripción', () => getDoc(doc(db, 'inscripciones', 'C1')), false);
await caso('subir el contador sin inscribir', () => setDoc(contador, { n: 14 }), false);
await caso('inscribirse sin subir el contador', () => setDoc(doc(db, 'inscripciones', 'C14'), { ...base, codigo: 'C14KM', creado: serverTimestamp() }), false);
await caso('saltarse números (C20)', () => { const b = writeBatch(db); b.set(contador, { n: 20 }); b.set(doc(db, 'inscripciones', 'C20'), { ...base, codigo: 'C20KM', creado: serverTimestamp() }); return b.commit(); }, false);
await caso('pisar un código que ya existe (C5)', () => { const b = writeBatch(db); b.set(contador, { n: 14 }); b.set(doc(db, 'inscripciones', 'C5'), { ...base, codigo: 'C5KM', creado: serverTimestamp() }); return b.commit(); }, false);
await caso('código con I (C14IA)', () => { const b = writeBatch(db); b.set(contador, { n: 14 }); b.set(doc(db, 'inscripciones', 'C14'), { ...base, codigo: 'C14IA', creado: serverTimestamp() }); return b.commit(); }, false);
await caso('código con 1 sola letra (C14K)', () => { const b = writeBatch(db); b.set(contador, { n: 14 }); b.set(doc(db, 'inscripciones', 'C14'), { ...base, codigo: 'C14K', creado: serverTimestamp() }); return b.commit(); }, false);
await caso('código que no coincide con el ID', () => { const b = writeBatch(db); b.set(contador, { n: 14 }); b.set(doc(db, 'inscripciones', 'C14'), { ...base, codigo: 'C1AB', creado: serverTimestamp() }); return b.commit(); }, false);
await caso('bajar el contador', () => setDoc(contador, { n: 2 }), false);
await caso('inscripción correcta a mano (C14KM)', () => { const b = writeBatch(db); b.set(contador, { n: 14 }); b.set(doc(db, 'inscripciones', 'C14'), { ...base, codigo: 'C14KM', creado: serverTimestamp() }); return b.commit(); }, true);
await caso('aliados siguen funcionando', () => setDoc(doc(db, 'aliados', 'x'), { tipo: 'sponsor', organizacion: 'Org', contacto: 'Luis Paz', correo: 'a@b.pe', celular: '987654321', consentimiento: true, creado: serverTimestamp() }), true);

// 4) Check-in (staff = la misma cuenta que el panel /admin del equipo)
const conCuenta = (nombre: string, email: string) => {
  const d = getFirestore(initializeApp({ projectId: PROYECTO, apiKey: 'demo' }, nombre));
  connectFirestoreEmulator(d, HOST, PORT, { mockUserToken: { sub: nombre, email } });
  return d;
};
const STAFF = 'admin@hatun-joven.web.app';
const staff = conCuenta('staff', STAFF);
const intruso = conCuenta('intruso', 'otro@gmail.com');
const visto = (nombre: string, cond: boolean, extra = '') => { cond ? ok++ : mal++; console.log(`${cond ? 'OK ' : 'MAL'} ${nombre}${extra}`); };
const codigoDe = async (id: string) => (await leerAdmin(`inscripciones/${id}`))?.fields?.codigo?.stringValue as string;

visto('leerCodigo limpia " c12 km "', leerCodigo(' c12 km ')?.codigo === 'C12KM');
visto('leerCodigo rechaza "C12K" con 1 sola letra', leerCodigo('C12K') === null);

const c2 = await codigoDe('C2');
const r1 = await confirmarAsistencia(staff, ` ${c2.toLowerCase()} `, STAFF);
visto(`check-in de ${c2} (escrito en minúsculas)`, r1.estado === 'confirmada', ` -> ${r1.estado}${'nombre' in r1 ? ' · ' + r1.nombre : ''}`);
const marca = await leerAdmin('asistencia/C2');
visto('asistencia/C2 guardada con hora y staff', marca?.fields?.codigo?.stringValue === c2 && !!marca?.fields?.hora?.timestampValue && marca?.fields?.por?.stringValue === STAFF);
const r2 = await confirmarAsistencia(staff, c2, STAFF);
visto('el mismo código otra vez -> "ya ingresó"', r2.estado === 'repetido' && 'hora' in r2 && !!r2.hora, ` -> ${r2.estado}${'hora' in r2 && r2.hora ? ' a las ' + r2.hora.toLocaleTimeString('es-PE') : ''}`);
const otraLetra = c2.replace(/[A-Z]$/, (l) => (l === 'A' ? 'B' : 'A')); // cambia solo la última letra
visto(`número correcto con una letra distinta (${otraLetra}) -> no válido`, (await confirmarAsistencia(staff, otraLetra, STAFF)).estado === 'invalido');
visto('código que no existe (C999AB) -> no válido', (await confirmarAsistencia(staff, 'C999AB', STAFF)).estado === 'invalido');
visto('texto cualquiera -> no válido', (await confirmarAsistencia(staff, 'hola', STAFF)).estado === 'invalido');
const c3 = await codigoDe('C3');
const juntos2 = await Promise.all([1, 2].map(() => confirmarAsistencia(staff, c3, STAFF)));
visto('dos del staff escanean el mismo QR a la vez', juntos2.map((r) => r.estado).sort().join(',') === 'confirmada,repetido', ` -> ${juntos2.map((r) => r.estado).join(', ')}`);

await caso('alguien sin cuenta marca asistencia', () => setDoc(doc(db, 'asistencia', 'C4'), { codigo: 'x', hora: serverTimestamp(), por: '' }), false);
await caso('otra cuenta (no staff) hace check-in', () => confirmarAsistencia(intruso, c2, 'otro@gmail.com'), false);
await caso('staff marca con código que no coincide', () => setDoc(doc(staff, 'asistencia', 'C5'), { codigo: 'C5ZZ', hora: serverTimestamp(), por: STAFF }), false);
await caso('staff borra una asistencia', () => deleteDoc(doc(staff, 'asistencia', 'C2')), false);
await caso('alguien sin cuenta lee asistencias', () => getDoc(doc(db, 'asistencia', 'C2')), false);

console.log(`\n${ok}/${ok + mal} pruebas bien`);
process.exit(mal ? 1 : 0);
