export interface User {
  npi: number;
  nom: string;
  prenom: string;
  numeroPiece: number;
  email?: string;
}

export interface Page<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
