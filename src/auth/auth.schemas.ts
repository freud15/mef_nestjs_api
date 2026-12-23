import { z } from 'zod';

export const loginSchema = z
  .object({
    email: z
      .email({ pattern: z.regexes.html5Email })
      .transform((value) => value.trim().toLowerCase()),
    password: z.string().min(1),
  })
  .strict();

export type loginDto = z.infer<typeof loginSchema>;
