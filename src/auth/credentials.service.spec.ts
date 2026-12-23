import { Test, TestingModule } from '@nestjs/testing';
import { PasswordHasher } from '@nestjs/authentication';
import { AccountRepository } from '../access/account.repository.js';
import { CredentialsService } from './credentials.service.js';

const account = {
  id: 'account-1',
  email: 'admin@example.com',
  passwordHash: 'hash',
  role: 'admin' as const,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const accounts = {
  findCredentials: vi.fn(),
  updatePasswordHash: vi.fn(),
};

const passwordHasher = {
  verify: vi.fn(),
  needsRehash: vi.fn(),
  hash: vi.fn(),
};

describe('CredentialsService', () => {
  let service: CredentialsService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CredentialsService,
        { provide: AccountRepository, useValue: accounts },
        { provide: PasswordHasher, useValue: passwordHasher },
      ],
    }).compile();

    service = module.get<CredentialsService>(CredentialsService);
  });

  it('rejects an unknown account', async () => {
    accounts.findCredentials.mockResolvedValue(null);
    passwordHasher.verify.mockResolvedValue(false);
    await expect(
      service.verify('unknown@example.com', 'secret'),
    ).resolves.toBeNull();
  });

  it('rejects a wrong password', async () => {
    accounts.findCredentials.mockResolvedValue({
      account,
      passwordHash: 'hash',
    });
    passwordHasher.verify.mockResolvedValue(false);
    await expect(
      service.verify('admin@example.com', 'wrong'),
    ).resolves.toBeNull();
  });

  it('returns the access user for a valid password', async () => {
    accounts.findCredentials.mockResolvedValue({
      account,
      passwordHash: 'hash',
    });
    passwordHasher.verify.mockResolvedValue(true);
    passwordHasher.needsRehash.mockReturnValue(false);

    await expect(
      service.verify('admin@example.com', 'secret'),
    ).resolves.toEqual({
      id: 'account-1',
      email: 'admin@example.com',
      role: 'admin',
    });
  });

  it('rehashes an outdated password hash', async () => {
    accounts.findCredentials.mockResolvedValue({
      account,
      passwordHash: 'hash',
    });
    passwordHasher.verify.mockResolvedValue(true);
    passwordHasher.needsRehash.mockReturnValue(true);
    passwordHasher.hash.mockResolvedValue('new-hash');

    await service.verify('admin@example.com', 'secret');

    expect(accounts.updatePasswordHash).toHaveBeenCalledWith(
      'account-1',
      'new-hash',
    );
  });
});
