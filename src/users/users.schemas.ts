import { z } from 'zod';

export const userSchema = z
  .object({
    npi: z.number().positive(),
    nom: z.string().toUpperCase(),
    prenom: z.string(),
    numeroPiece: z.number().positive(),
    email: z.email({ pattern: z.regexes.html5Email }).optional(),
  })
  .strict();

export const listUsersSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export type listUsersDto = z.infer<typeof listUsersSchema>;
