/**
 * Datos iniciales: especies comunes y plagas que reconoce el diagnóstico.
 * Ejecuta: npm run db:seed
 *
 * IMPORTANTE: los intervalos de cuidado son valores de partida para pruebas.
 * Deben revisarse con un maestro de bonsái antes del lanzamiento.
 */
import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';
import { CareRules, pests, species } from './schema';

config({ path: ['.env', '../../.env'], quiet: true });

const SPECIES: (typeof species.$inferInsert & { careRules: CareRules })[] = [
  {
    commonName: 'Ficus',
    scientificName: 'Ficus retusa',
    light: 'Mucha luz indirecta; tolera interior junto a una ventana',
    watering: 'Cuando la capa superior del sustrato esté seca',
    substrate: 'Akadama con pómez',
    careRules: {
      WATERING: { everyDays: 3, everyDaysHotSeason: 2 },
      FERTILIZING: { everyDays: 15, months: [3, 4, 5, 6, 7, 8, 9, 10] },
      ROTATION: { everyDays: 7 },
    },
  },
  {
    commonName: 'Junípero',
    scientificName: 'Juniperus procumbens',
    light: 'Sol directo, exterior todo el año',
    watering: 'Riego abundante, dejar secar ligeramente entre riegos',
    substrate: 'Akadama, pómez y grava volcánica',
    careRules: {
      WATERING: { everyDays: 2, everyDaysHotSeason: 1 },
      FERTILIZING: { everyDays: 30, months: [3, 4, 5, 9, 10] },
      WIRE_CHECK: { everyDays: 21 },
    },
  },
  {
    commonName: 'Arce japonés',
    scientificName: 'Acer palmatum',
    light: 'Sol de mañana y sombra en la tarde',
    watering: 'Sustrato siempre algo húmedo; nunca encharcado',
    substrate: 'Akadama con pómez',
    careRules: {
      WATERING: { everyDays: 2, everyDaysHotSeason: 1 },
      FERTILIZING: { everyDays: 30, months: [3, 4, 5, 9, 10] },
      REPOTTING: { everyDays: 365, months: [2, 3] },
    },
  },
  {
    commonName: 'Olmo chino',
    scientificName: 'Ulmus parvifolia',
    light: 'Sol directo o semisombra',
    watering: 'Cuando la superficie empiece a secarse',
    substrate: 'Akadama con pómez',
    careRules: {
      WATERING: { everyDays: 2, everyDaysHotSeason: 1 },
      FERTILIZING: { everyDays: 20, months: [3, 4, 5, 6, 7, 8, 9] },
      PINCHING: { everyDays: 14, months: [4, 5, 6, 7, 8] },
    },
  },
];

const PESTS: (typeof pests.$inferInsert)[] = [
  {
    slug: 'arana-roja',
    name: 'araña roja',
    symptoms: 'Puntos amarillos finos en el haz, telarañas finas, hojas sin brillo',
    treatment: 'Aislar el árbol, rociar con agua ambas caras y aplicar jabón potásico cada 7 días por 3 semanas.',
  },
  {
    slug: 'pulgon',
    name: 'pulgón',
    symptoms: 'Insectos verdes o negros en brotes tiernos, hojas enroscadas y pegajosas',
    treatment: 'Retirar con agua a presión suave y aplicar jabón potásico o aceite de neem.',
  },
  {
    slug: 'cochinilla',
    name: 'cochinilla',
    symptoms: 'Bolitas algodonosas blancas o escamas en ramas y envés',
    treatment: 'Retirar con un algodón con alcohol y aplicar aceite de parafina en reposo vegetativo.',
  },
  {
    slug: 'oidio',
    name: 'oídio',
    symptoms: 'Polvo blanco sobre las hojas',
    treatment: 'Mejorar ventilación, retirar hojas afectadas y aplicar azufre o fungicida específico.',
  },
  {
    slug: 'exceso-riego',
    name: 'exceso de riego',
    symptoms: 'Hojas amarillas que caen, sustrato siempre mojado, olor a humedad',
    treatment: 'Espaciar riegos, revisar el drenaje y, si hay raíces podridas, trasplantar en temporada.',
  },
  {
    slug: 'baja-humedad',
    name: 'falta de humedad ambiental',
    symptoms: 'Bordes de hoja secos y quebradizos',
    treatment: 'Usar bandeja de humedad y evitar corrientes de aire caliente o seco.',
  },
];

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema, casing: 'snake_case' });

  await db.insert(species).values(SPECIES).onConflictDoNothing({ target: species.scientificName });
  await db.insert(pests).values(PESTS).onConflictDoNothing({ target: pests.slug });

  console.log(`Listo: ${SPECIES.length} especies y ${PESTS.length} plagas.`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
