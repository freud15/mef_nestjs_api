import { Test, TestingModule } from '@nestjs/testing';
import type { UserRow } from '../database/crud.schema.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

const repository = {
  findAll: vi.fn(),
  countAll: vi.fn(),
  findOne: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
};

const row = (overrides: Partial<UserRow> = {}): UserRow => ({
  npi: 1,
  nom: 'DOE',
  prenom: 'John',
  numeroPiece: 10,
  email: 'john@example.com',
  ...overrides,
});

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UsersRepository, useValue: repository },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('returns a page of users', async () => {
    repository.findAll.mockResolvedValue([row(), row({ npi: 2, email: null })]);
    repository.countAll.mockResolvedValue(2);

    await expect(service.findAll({ page: 2, limit: 20 })).resolves.toEqual({
      data: [
        {
          npi: 1,
          nom: 'DOE',
          prenom: 'John',
          numeroPiece: 10,
          email: 'john@example.com',
        },
        { npi: 2, nom: 'DOE', prenom: 'John', numeroPiece: 10 },
      ],
      total: 2,
      page: 2,
      limit: 20,
    });

    expect(repository.findAll).toHaveBeenCalledWith({ limit: 20, offset: 20 });
  });

  it('returns an empty page past the last one', async () => {
    repository.findAll.mockResolvedValue([]);
    repository.countAll.mockResolvedValue(5);

    await expect(service.findAll({ page: 9, limit: 20 })).resolves.toEqual({
      data: [],
      total: 5,
      page: 9,
      limit: 20,
    });

    expect(repository.findAll).toHaveBeenCalledWith({ limit: 20, offset: 160 });
  });

  it('throws when a user does not exist', async () => {
    repository.findOne.mockResolvedValue(undefined);
    await expect(service.findOne(99)).rejects.toThrow('Aucun utilisateur');
  });

  it('creates a user', async () => {
    repository.create.mockResolvedValue(
      row({ npi: 3, prenom: 'Jane', numeroPiece: 11 }),
    );

    await expect(
      service.createUser({
        npi: 3,
        nom: 'DOE',
        prenom: 'Jane',
        numeroPiece: 11,
        email: 'jane@example.com',
      }),
    ).resolves.toEqual({
      npi: 3,
      nom: 'DOE',
      prenom: 'Jane',
      numeroPiece: 11,
      email: 'john@example.com',
    });

    expect(repository.create).toHaveBeenCalledWith({
      npi: 3,
      nom: 'DOE',
      prenom: 'Jane',
      numeroPiece: 11,
      email: 'jane@example.com',
    });
  });

  it('refuses a duplicate npi', async () => {
    repository.create.mockResolvedValue(undefined);
    await expect(
      service.createUser({
        npi: 1,
        nom: 'DOE',
        prenom: 'Jane',
        numeroPiece: 11,
      }),
    ).rejects.toThrow('existe déjà');
  });

  it('updates a user without passing the npi to the database', async () => {
    repository.update.mockResolvedValue(row({ nom: 'SMITH' }));

    await expect(service.updateUser(1, { nom: 'SMITH' })).resolves.toEqual({
      npi: 1,
      nom: 'SMITH',
      prenom: 'John',
      numeroPiece: 10,
      email: 'john@example.com',
    });

    expect(repository.update).toHaveBeenCalledWith(1, { nom: 'SMITH' });
  });

  it('throws when updating an unknown user', async () => {
    repository.update.mockResolvedValue(undefined);
    await expect(service.updateUser(99, { nom: 'DOE' })).rejects.toThrow(
      'Aucun utilisateur',
    );
  });

  it('throws when deleting an unknown user', async () => {
    repository.delete.mockResolvedValue(false);
    await expect(service.deleteUser(99)).rejects.toThrow('Aucun utilisateur');
  });

  it('deletes an existing user', async () => {
    repository.delete.mockResolvedValue(true);
    await expect(service.deleteUser(1)).resolves.toBeUndefined();
    expect(repository.delete).toHaveBeenCalledWith(1);
  });
});
