import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { UserRow } from '../database/crud.schema.js';
import type { Page, User } from '../types/usersType.js';
import type { createUserDto, updateUserDto } from './users.controller.js';
import type { listUsersDto } from './users.schemas.js';
import { UsersRepository } from './users.repository.js';

const toUser = (row: UserRow): User => ({
  npi: row.npi,
  nom: row.nom,
  prenom: row.prenom,
  numeroPiece: row.numeroPiece,
  ...(row.email ? { email: row.email } : {}),
});

const notFound = (npi: number) =>
  new NotFoundException(`Aucun utilisateur ne correspond au npi ${npi}`);

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  async findAll({ page, limit }: listUsersDto): Promise<Page<User>> {
    const [rows, total] = await Promise.all([
      this.users.findAll({ limit, offset: (page - 1) * limit }),
      this.users.countAll(),
    ]);
    return { data: rows.map(toUser), total, page, limit };
  }

  async findOne(npi: number): Promise<User> {
    const row = await this.users.findOne(npi);
    if (!row) {
      throw notFound(npi);
    }
    return toUser(row);
  }

  async createUser(user: createUserDto): Promise<User> {
    const row = await this.users.create({
      npi: user.npi,
      nom: user.nom,
      prenom: user.prenom,
      numeroPiece: user.numeroPiece,
      email: user.email ?? null,
    });
    if (!row) {
      throw new ConflictException(
        `Un utilisateur avec le npi ${user.npi} existe déjà`,
      );
    }
    return toUser(row);
  }

  async updateUser(npi: number, user: updateUserDto): Promise<User> {
    const { npi: _ignored, ...changes } = user;
    const row = await this.users.update(npi, changes);
    if (!row) {
      throw notFound(npi);
    }
    return toUser(row);
  }

  async deleteUser(npi: number): Promise<void> {
    if (!(await this.users.delete(npi))) {
      throw notFound(npi);
    }
  }
}
