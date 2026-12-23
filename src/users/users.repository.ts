import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { count, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  users,
  type NewUserRow,
  type UserRow,
} from '../database/crud.schema.js';

@Injectable()
export class UsersRepository {
  constructor(@InjectDrizzle('crud') private readonly db: NodePgDatabase) {}

  findAll({
    limit,
    offset,
  }: {
    limit: number;
    offset: number;
  }): Promise<UserRow[]> {
    return this.db
      .select()
      .from(users)
      .orderBy(users.npi)
      .limit(limit)
      .offset(offset);
  }

  async countAll(): Promise<number> {
    const [row] = await this.db.select({ total: count() }).from(users);
    return row?.total ?? 0;
  }

  async findOne(npi: number): Promise<UserRow | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.npi, npi))
      .limit(1);
    return user;
  }

  async create(values: NewUserRow): Promise<UserRow | undefined> {
    const [user] = await this.db
      .insert(users)
      .values(values)
      .onConflictDoNothing()
      .returning();
    return user;
  }

  async update(
    npi: number,
    values: Partial<NewUserRow>,
  ): Promise<UserRow | undefined> {
    if (Object.keys(values).length === 0) {
      return this.findOne(npi);
    }
    const [user] = await this.db
      .update(users)
      .set(values)
      .where(eq(users.npi, npi))
      .returning();
    return user;
  }

  async delete(npi: number): Promise<boolean> {
    const deleted = await this.db
      .delete(users)
      .where(eq(users.npi, npi))
      .returning({ npi: users.npi });
    return deleted.length > 0;
  }
}
