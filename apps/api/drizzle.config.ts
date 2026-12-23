import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

config({ path: ['.env', '../../.env'], quiet: true });

export default defineConfig({
  schema: './src/database/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgresql://raizviva:raizviva@localhost:5432/raizviva',
  },
  casing: 'snake_case',
  // Historial de migraciones. No usar `raizviva`: ese esquema lo crea la migración 0001.
  migrations: { schema: 'public' },
});
