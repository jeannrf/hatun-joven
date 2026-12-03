// Prueba la recuperación del chatbot: npx tsx scripts/probar-chatbot.ts
import { buscar, social, temaLocal, fueraDeTema } from '../src/lib/rag';

const casos: [string, string | null][] = [
  ['cuando es el evento', 'fecha'],
  ['a que hora empieza?', 'fecha'],
  ['cuánto cuesta la entrada', 'costo'],
  ['es gratis?', 'costo'],
  ['hay que pagar algo', 'costo'],
  ['donde queda el local', 'lugar'],
  ['como llego', 'lugar'],
  ['tengo 13 años puedo ir', 'quien'],
  ['soy de un distrito lejano, puedo participar?', 'quien'],
  ['como me inscribo', 'inscripcion'],
  ['dónde está el formulario de registro', 'inscripcion'],
  ['ya me inscribí, cómo sé si quedé', 'confirmacion'],
  ['qué actividades habrá', 'programa'],
  ['cual es el cronograma', 'programa'],
  ['que es el pasaporte', 'pasaporte'],
  ['habrá stands?', 'zonas'],
  ['necesito saber programar?', 'saber'],
  ['quienes organizan esto', 'quehatun'],
  ['qué es hatun joven', 'quehatun'],
  ['dan almuerzo?', 'comida'],
  ['habrá refrigerio', 'comida'],
  ['dan certificado', 'certificado'],
  ['que debo llevar', 'llevar'],
  ['mi empresa quiere auspiciar', 'sponsor'],
  ['somos un club de robótica y queremos participar con un stand', 'comunidad'],
  ['cómo los contacto', 'contacto'],
  ['tienen instagram', 'contacto'],
  ['qué hacen con mis datos', 'datos'],
  ['quiero ser aliado', 'aliado'],
  ['qué eventos han hecho antes', 'impacto'],
  ['son confiables?', 'impacto'],
  ['cual es la capital de francia', null],
  ['asdkjh', null],
  // Fuera de tema: no debe responder con un tema del evento.
  ['quién descubrió américa', null],
  ['quien gano el mundial', null],
  ['cuánto es 2 más 2', null],
  ['recomiéndame una película', null],
  ['como hago una torta de chocolate', null],
  ['cuál es tu color favorito', null],
  ['quién es el presidente del perú', null],
  // En tema, con palabras parecidas a las de arriba.
  ['quiénes pueden participar', 'quien'],
  ['cuánto dura el evento', 'fecha'],
  ['donde es el evento', 'lugar'],
];
let ok = 0;
for (const [q, esperado] of casos) {
  const r = buscar(q, 3);
  const top = temaLocal(q)?.doc.id ?? null;
  const bien = top === esperado;
  if (bien) ok++;
  console.log(`${bien ? 'OK ' : 'MAL'} ${q.padEnd(62)} → ${String(top).padEnd(12)} ${fueraDeTema(q) ? '[fuera de tema] ' : ''} ${r.map((x) => `${x.doc.id}:${x.puntaje.toFixed(2)}`).join(' ')}`);
}
console.log(`\n${ok}/${casos.length} correctas · social("hola"): ${social('hola')?.id} · social("muchas gracias"): ${social('muchas gracias')?.id}`);
