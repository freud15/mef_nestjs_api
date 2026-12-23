export const ROLES = ['admin', 'lecteur'] as const;

export type Role = (typeof ROLES)[number];
