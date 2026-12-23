import { integer, pgTable, text } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  npi: integer().primaryKey(),
  nom: text().notNull(),
  prenom: text().notNull(),
  numeroPiece: integer('numero_piece').notNull(),
  email: text(),
});

export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
