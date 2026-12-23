import type { INestApplication } from '@nestjs/common';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { AuthenticationModule, PasswordHasher } from '@nestjs/authentication';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AccountRepository } from '../src/access/account.repository.js';
import { AppController } from '../src/app.controller.js';
import { AppService } from '../src/app.service.js';
import { AuthController } from '../src/auth/auth.controller.js';
import { CredentialsService } from '../src/auth/credentials.service.js';
import { SessionAuth } from '../src/auth/session-auth.provider.js';
import { RolesGuard } from '../src/common/roles.guard.js';
import type { UserRow } from '../src/database/crud.schema.js';
import { UsersController } from '../src/users/users.controller.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { UsersService } from '../src/users/users.service.js';

const ADMIN_ID = '11111111-1111-4111-8111-111111111111';
const LECTEUR_ID = '22222222-2222-4222-8222-222222222222';

const accounts = {
  findById: vi.fn(),
  findCredentials: vi.fn(),
};

const rows: UserRow[] = [];

const usersRepository = {
  findAll: vi.fn(async ({ limit, offset }: { limit: number; offset: number }) =>
    rows.slice(offset, offset + limit),
  ),
  countAll: vi.fn(async () => rows.length),
  findOne: vi.fn(async (npi: number) => rows.find((row) => row.npi === npi)),
  create: vi.fn(async (values: UserRow) => {
    if (rows.some((row) => row.npi === values.npi)) {
      return undefined;
    }
    rows.push({ ...values });
    return values;
  }),
  update: vi.fn(async (npi: number, values: Partial<UserRow>) => {
    const index = rows.findIndex((row) => row.npi === npi);
    if (index < 0) {
      return undefined;
    }
    rows[index] = { ...rows[index], ...values, npi };
    return rows[index];
  }),
  delete: vi.fn(async (npi: number) => {
    const index = rows.findIndex((row) => row.npi === npi);
    if (index < 0) {
      return false;
    }
    rows.splice(index, 1);
    return true;
  }),
};

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let adminAgent: ReturnType<typeof request.agent>;
  let lecteurAgent: ReturnType<typeof request.agent>;

  const login = async (email: string, password: string) => {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/auth/login').send({ email, password }).expect(200);
    return agent;
  };

  beforeAll(async () => {
    const hasher = new PasswordHasher({ logN: 10 });
    const admin = {
      id: ADMIN_ID,
      email: 'admin@example.com',
      passwordHash: await hasher.hash('admin-password'),
      role: 'admin' as const,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const lecteur = {
      id: LECTEUR_ID,
      email: 'lecteur@example.com',
      passwordHash: await hasher.hash('lecteur-password'),
      role: 'lecteur' as const,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const all = [admin, lecteur];

    accounts.findById.mockImplementation(
      async (id: string) => all.find((account) => account.id === id) ?? null,
    );
    accounts.findCredentials.mockImplementation(async (email: string) => {
      const account = all.find((item) => item.email === email);
      return account ? { account, passwordHash: account.passwordHash } : null;
    });

    moduleRef = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          allowInMemoryStorage: true,
          password: { logN: 10 },
          session: { cookie: { secure: false } },
        }),
      ],
      controllers: [AppController, AuthController, UsersController],
      providers: [
        AppService,
        UsersService,
        CredentialsService,
        SessionAuth,
        RolesGuard,
        { provide: AccountRepository, useValue: accounts },
        { provide: UsersRepository, useValue: usersRepository },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  beforeEach(async () => {
    rows.splice(0, rows.length, {
      npi: 1,
      nom: 'DOE',
      prenom: 'John',
      numeroPiece: 10,
      email: 'john@example.com',
    });
    adminAgent = await login('admin@example.com', 'admin-password');
    lecteurAgent = await login('lecteur@example.com', 'lecteur-password');
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves the public root route', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('rejects an anonymous request on users', () => {
    return request(app.getHttpServer()).get('/users').expect(401);
  });

  it('rejects a wrong password', () => {
    return request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@example.com', password: 'wrong' })
      .expect(401);
  });

  it('returns the signed-in account', async () => {
    const response = await adminAgent.get('/auth/me').expect(200);
    expect(response.body).toEqual({
      id: ADMIN_ID,
      email: 'admin@example.com',
      role: 'admin',
    });
  });

  it('lets a reader list users', async () => {
    const response = await lecteurAgent.get('/users').expect(200);
    expect(response.body).toEqual({
      data: [
        {
          npi: 1,
          nom: 'DOE',
          prenom: 'John',
          numeroPiece: 10,
          email: 'john@example.com',
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
    });
  });

  it('paginates users', async () => {
    rows.push(
      { npi: 2, nom: 'DOE', prenom: 'Jane', numeroPiece: 11 },
      { npi: 3, nom: 'DOE', prenom: 'Jim', numeroPiece: 12 },
    );

    const response = await lecteurAgent
      .get('/users?page=2&limit=1')
      .expect(200);

    expect(response.body).toEqual({
      data: [{ npi: 2, nom: 'DOE', prenom: 'Jane', numeroPiece: 11 }],
      total: 3,
      page: 2,
      limit: 1,
    });

    await lecteurAgent.get('/users?page=4&limit=1').expect(200).expect({
      data: [],
      total: 3,
      page: 4,
      limit: 1,
    });
  });

  it('rejects invalid pagination parameters', async () => {
    await lecteurAgent.get('/users?page=0').expect(400);
    await lecteurAgent.get('/users?limit=0').expect(400);
    await lecteurAgent.get('/users?limit=101').expect(400);
    await lecteurAgent.get('/users?page=abc').expect(400);
    await lecteurAgent.get('/users?inconnu=1').expect(400);
  });

  it('lets an admin create, update and delete a user', async () => {
    await adminAgent
      .post('/users')
      .send({
        npi: 2,
        nom: 'doe',
        prenom: 'Jane',
        numeroPiece: 11,
        email: 'jane@example.com',
      })
      .expect(201)
      .expect(({ body }) => {
        expect(body.nom).toBe('DOE');
      });

    await adminAgent.patch('/users/2').send({ prenom: 'Janet' }).expect(200);

    await adminAgent.delete('/users/2').expect(204);

    await lecteurAgent.get('/users/2').expect(404);
  });

  it('refuses a duplicate npi', async () => {
    await adminAgent
      .post('/users')
      .send({ npi: 1, nom: 'DOE', prenom: 'Jim', numeroPiece: 12 })
      .expect(409);
  });

  it('forbids a reader from writing', async () => {
    await lecteurAgent
      .post('/users')
      .send({ npi: 3, nom: 'DOE', prenom: 'Jim', numeroPiece: 12 })
      .expect(403);

    await lecteurAgent.patch('/users/1').send({ prenom: 'Jim' }).expect(403);

    await lecteurAgent.delete('/users/1').expect(403);
  });
});
