import { pgSchema } from 'drizzle-orm/pg-core';

/**
 * Esquema de PostgreSQL donde viven todas las tablas y tipos de la aplicación.
 * Declara los nuevos con `raizviva.table` y `raizviva.enum`: `pgTable` y `pgEnum` los crearían en `public`.
 */
export const raizviva = pgSchema('raizviva');
